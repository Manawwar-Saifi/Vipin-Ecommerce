import crypto from 'crypto';
import ApiError from '../../utils/ApiError.js';
import * as authRepo from './auth.repository.js';
import {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendPasswordChangedEmail,
} from '../../utils/email.js';

/**
 * Auth service — all authentication business logic.
 *
 * Handles: register, login, token refresh, logout,
 * forgot/reset password, email verification, change password.
 */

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

  // Fire-and-forget welcome email (non-blocking — won't fail register)
  sendWelcomeEmail(user).catch((err) =>
    console.error('[auth] welcome email failed:', err.message)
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

  // Check if account is active
  if (!user.isActive) {
    throw ApiError.unauthorized('Account has been deactivated. Contact support');
  }

  // Compare password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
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

  // Find user by refresh token
  const user = await authRepo.findByRefreshToken(token);
  if (!user) {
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

  // Set new password (pre-save hook hashes it)
  user.password = newPassword;
  await authRepo.save(user);

  // Notify the user their password was changed (fire-and-forget)
  sendPasswordChangedEmail(user).catch((err) =>
    console.error('[auth] password-changed email failed:', err.message)
  );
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
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  if (user.isEmailVerified) {
    throw ApiError.badRequest('Email is already verified');
  }

  // Generate new verification token
  const verifyToken = user.generateEmailVerifyToken();
  await authRepo.save(user);

  // TODO: Send verification email
  console.log(`📧 Resend verify token for ${email}: ${verifyToken}`);

  return verifyToken;
};

// ── Get Current User ────────────────────────────────────────────────
export const getMe = async (userId) => {
  const user = await authRepo.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  return user;
};
