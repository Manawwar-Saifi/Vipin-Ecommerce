import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as authService from './auth.service.js';
import env from '../../config/env.js';

/**
 * Auth controller — thin layer that handles HTTP request/response.
 *
 * Business logic lives in auth.service.js.
 * This file only: extracts input → calls service → sends response.
 */

// Cookie options for refresh token.
//
// Production (Vercel-style cross-origin between frontend & backend):
//   - secure: true (HTTPS only — required for sameSite=none)
//   - sameSite: 'none' (allows cross-site cookie on credentialed XHR)
// Development (same-origin via Vite proxy):
//   - secure: false
//   - sameSite: 'lax'
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  signed: true,
};

// Same attributes minus maxAge — clearCookie must match how it was set
const CLEAR_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'none' : 'lax',
  signed: true,
};

/** Recorded on each session so a user can recognise their devices */
const deviceOf = (req) => ({ userAgent: req.get('user-agent') || '' });

// ── Register ────────────────────────────────────────────────────────
export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken, csrf } = await authService.register(req.body, deviceOf(req));

  // Set refresh token in httpOnly cookie
  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);

  res.status(201).json(
    ApiResponse.created(
      {
        user,
        accessToken,
        csrf,
      },
      'Registration successful. Please verify your email'
    )
  );
});

// ── Login ───────────────────────────────────────────────────────────
export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken, csrf } = await authService.login(req.body, deviceOf(req));

  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);

  res.status(200).json(
    ApiResponse.ok(
      {
        user,
        accessToken,
        csrf,
      },
      'Login successful'
    )
  );
});

// ── Refresh Token ───────────────────────────────────────────────────
export const refreshToken = asyncHandler(async (req, res) => {
  // Get refresh token from signed cookie
  const token = req.signedCookies.refreshToken;

  const { accessToken, refreshToken: newRefreshToken, csrf } =
    await authService.refreshToken(token);

  // Rotate the cookie — unless this was a grace-window refresh, where the
  // browser already holds the newer token from a parallel request
  if (newRefreshToken) {
    res.cookie('refreshToken', newRefreshToken, REFRESH_COOKIE_OPTIONS);
  }

  res.status(200).json(
    ApiResponse.ok({ accessToken, csrf }, 'Token refreshed')
  );
});

// ── Logout ──────────────────────────────────────────────────────────
export const logout = asyncHandler(async (req, res) => {
  // Ends only this device's session; other devices stay signed in
  await authService.logout(req.user._id, req.signedCookies.refreshToken);

  res.clearCookie('refreshToken', CLEAR_COOKIE_OPTIONS);
  res.status(200).json(ApiResponse.ok(null, 'Logged out successfully'));
});

// ── Logout everywhere ───────────────────────────────────────────────
export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.user._id);

  res.clearCookie('refreshToken', CLEAR_COOKIE_OPTIONS);
  res.status(200).json(ApiResponse.ok(null, 'Signed out on all devices'));
});

// ── Forgot Password ─────────────────────────────────────────────────
export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);

  // Always return success (don't reveal if email exists)
  res.status(200).json(
    ApiResponse.ok(null, 'If an account exists with that email, a reset link has been sent')
  );
});

// ── Reset Password ──────────────────────────────────────────────────
export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.params.token, req.body.password);

  res.status(200).json(
    ApiResponse.ok(null, 'Password reset successful. Please login with your new password')
  );
});

// ── Change Password ─────────────────────────────────────────────────
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const { refreshToken } = await authService.changePassword(
    req.user._id, currentPassword, newPassword, deviceOf(req)
  );
  // Keep this session alive with the rotated refresh token (others are revoked)
  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);

  res.status(200).json(ApiResponse.ok(null, 'Password changed successfully'));
});

// ── Verify Email ────────────────────────────────────────────────────
export const verifyEmail = asyncHandler(async (req, res) => {
  await authService.verifyEmail(req.params.token);

  res.status(200).json(ApiResponse.ok(null, 'Email verified successfully'));
});

// ── Resend Verification ─────────────────────────────────────────────
export const resendVerification = asyncHandler(async (req, res) => {
  await authService.resendVerification(req.body.email);

  res.status(200).json(
    ApiResponse.ok(null, 'If that account exists and is unverified, a verification email has been sent')
  );
});

// ── Get Me (Current User) ───────────────────────────────────────────
export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user._id);

  res.status(200).json(ApiResponse.ok(user, 'User profile fetched'));
});
