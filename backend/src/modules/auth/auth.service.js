import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import env from '../../config/env.js';
import ApiError from '../../utils/ApiError.js';
import * as authRepo from './auth.repository.js';
import {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendPasswordChangedEmail,
  sendVerificationEmail,
} from '../../utils/email.js';

/**
 * Auth service — all authentication business logic.
 *
 * Handles: register, login, token refresh, logout,
 * forgot/reset password, email verification, change password.
 */

// Account lockout: after this many wrong passwords in a row the account is
// locked for LOGIN_LOCK_MINUTES (on top of the per-IP auth rate limit).
const MAX_LOGIN_ATTEMPTS = Number(process.env.MAX_LOGIN_ATTEMPTS) || 5;
const LOGIN_LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES) || 15;

const STAFF_PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/;

// ── Register ────────────────────────────────────────────────────────
export const register = async ({ firstName, lastName, email, password, phone }) => {
  // Check if email already exists
  const existingUser = await authRepo.findByEmail(email);
  if (existingUser) {
    throw ApiError.conflict('Email already registered');
  }

  // Create user (password is hashed by pre-save hook in model)
  const user = await authRepo.create({
    firstName,
    lastName,
    email,
    password,
    phone: phone || '',
  });

  // Generate email verification token
  const verifyToken = user.generateEmailVerifyToken();
  await authRepo.save(user);

  // Fire-and-forget welcome + verification emails (non-blocking — won't fail register)
  sendWelcomeEmail(user).catch((err) =>
    console.error('[auth] welcome email failed:', err.message)
  );
  sendVerificationEmail(user, verifyToken).catch((err) =>
    console.error('[auth] verification email failed:', err.message)
  );

  // Generate auth tokens (includes CSRF claim)
  const { token: accessToken, csrf } = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  // Save refresh token to DB
  await authRepo.updateRefreshToken(user._id, refreshToken);

  return {
    user,
    accessToken,
    refreshToken,
    csrf,
    emailVerifyToken: verifyToken, // included for dev/testing
  };
};

// ── Login ───────────────────────────────────────────────────────────
export const login = async ({ email, password }) => {
  // Find user with password field included
  const user = await authRepo.findByEmail(email);
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  // Locked after repeated failures — refuse before even checking the password
  if (user.lockUntil && user.lockUntil > new Date()) {
    const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
    throw ApiError.tooMany(
      `Too many failed login attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'}`
    );
  }

  // Compare password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    const locked = await authRepo.recordFailedLogin(
      user._id, MAX_LOGIN_ATTEMPTS, LOGIN_LOCK_MINUTES * 60 * 1000
    );
    if (locked) {
      throw ApiError.tooMany(
        `Too many failed login attempts. Try again in ${LOGIN_LOCK_MINUTES} minutes`
      );
    }
    throw ApiError.unauthorized('Invalid email or password');
  }

  // Only reveal "deactivated" to someone who knows the password
  if (!user.isActive) {
    throw ApiError.unauthorized('Account has been deactivated. Contact support');
  }

  if (user.failedLoginAttempts || user.lockUntil) {
    await authRepo.resetFailedLogins(user._id);
  }

  // Generate tokens (includes CSRF claim)
  const { token: accessToken, csrf } = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  // Save refresh token + update last login
  await authRepo.updateRefreshToken(user._id, refreshToken);
  await authRepo.updateLastLogin(user._id);

  return { user, accessToken, refreshToken, csrf };
};

// ── Refresh Token ───────────────────────────────────────────────────
export const refreshToken = async (token) => {
  if (!token) {
    throw ApiError.unauthorized('Refresh token is required');
  }

  // Verify signature + expiry before touching the DB
  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.refreshSecret);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  // Find user by refresh token (must be the CURRENT one — rotated tokens fail)
  const user = await authRepo.findByRefreshToken(token);
  if (!user || user._id.toString() !== String(decoded.id)) {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  // Check if account is active
  if (!user.isActive) {
    throw ApiError.unauthorized('Account has been deactivated');
  }

  // Generate new token pair (includes CSRF claim)
  const { token: accessToken, csrf } = user.generateAccessToken();
  const newRefreshToken = user.generateRefreshToken();

  // Rotate refresh token in DB
  await authRepo.updateRefreshToken(user._id, newRefreshToken);

  return { accessToken, refreshToken: newRefreshToken, csrf };
};

// ── Logout ──────────────────────────────────────────────────────────
export const logout = async (userId) => {
  await authRepo.clearRefreshToken(userId);
};

// ── Forgot Password ─────────────────────────────────────────────────
export const forgotPassword = async (email) => {
  const user = await authRepo.findByEmail(email);
  if (!user) {
    // Don't reveal if email exists — always return success message
    return;
  }

  // Generate reset token
  const resetToken = user.generatePasswordResetToken();
  await authRepo.save(user);

  // Send password reset email — await to surface SMTP errors cleanly
  await sendPasswordResetEmail(user, resetToken);

  return resetToken; // included for dev/testing
};

// ── Reset Password ──────────────────────────────────────────────────
export const resetPassword = async (token, newPassword) => {
  // Hash the raw token to compare with DB
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  // Find user with valid (non-expired) reset token
  const user = await authRepo.findByPasswordResetToken(hashedToken);
  if (!user) {
    throw ApiError.badRequest('Invalid or expired reset token');
  }

  // Set new password and clear reset fields
  user.password = newPassword; // pre-save hook will hash it
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await authRepo.save(user);

  // Sign out every existing session — whoever had the old password is out
  await authRepo.clearRefreshToken(user._id);
  // Proven owner of the inbox — lift any brute-force lock
  await authRepo.resetFailedLogins(user._id);

  // Confirm the reset via email (fire-and-forget)
  sendPasswordChangedEmail(user).catch((err) =>
    console.error('[auth] password-changed email failed:', err.message)
  );
};

// ── Change Password ─────────────────────────────────────────────────
export const changePassword = async (userId, currentPassword, newPassword) => {
  // Get user with password field
  const user = await authRepo.findByIdWithPassword(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  // Verify current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  if (newPassword === currentPassword) {
    throw ApiError.badRequest('New password must be different from the current password');
  }

  // Staff accounts control the whole store — require a stronger password
  if (user.role !== 'customer' && !STAFF_PASSWORD_RULE.test(newPassword)) {
    throw ApiError.badRequest(
      'Staff passwords need at least 12 characters, with upper & lower case letters, a number and a symbol'
    );
  }

  // Set new password (pre-save hook hashes it)
  user.password = newPassword;
  await authRepo.save(user);

  // Rotate the refresh token: every OTHER session is signed out, and the
  // caller gets a fresh token so the current session continues.
  const newRefreshToken = user.generateRefreshToken();
  await authRepo.updateRefreshToken(user._id, newRefreshToken);

  // Notify the user their password was changed (fire-and-forget)
  sendPasswordChangedEmail(user).catch((err) =>
    console.error('[auth] password-changed email failed:', err.message)
  );

  return { refreshToken: newRefreshToken };
};

// ── Verify Email ────────────────────────────────────────────────────
export const verifyEmail = async (token) => {
  // Hash the raw token to compare with DB
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  const user = await authRepo.findByEmailVerifyToken(hashedToken);
  if (!user) {
    throw ApiError.badRequest('Invalid or expired verification token');
  }

  // Mark email as verified and clear verify fields
  user.isEmailVerified = true;
  user.emailVerifyToken = undefined;
  user.emailVerifyExpires = undefined;
  await authRepo.save(user);

  return user;
};

// ── Resend Verification ─────────────────────────────────────────────
export const resendVerification = async (email) => {
  const user = await authRepo.findByEmail(email);

  // Same response whether or not the account exists / is verified, so this
  // endpoint can't be used to discover which emails are registered.
  if (!user || user.isEmailVerified) return;

  // Generate new verification token
  const verifyToken = user.generateEmailVerifyToken();
  await authRepo.save(user);

  sendVerificationEmail(user, verifyToken).catch((err) =>
    console.error('[auth] verification email failed:', err.message)
  );
};

// ── Get Current User ────────────────────────────────────────────────
export const getMe = async (userId) => {
  const user = await authRepo.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  return user;
};
