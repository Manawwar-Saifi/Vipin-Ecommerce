import { Router } from 'express';
import auth from '../../middleware/auth.js';
import validate from '../../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
} from './auth.validation.js';
import {
  register,
  login,
  refreshToken,
  logout,
  logoutAll,
  forgotPassword,
  resetPassword,
  changePassword,
  verifyEmail,
  resendVerification,
  getMe,
} from './auth.controller.js';

const router = Router();

/**
 * Auth routes — /api/v1/auth
 *
 * Public routes (no auth required):
 *   POST /register            — Create new account
 *   POST /login               — Login with email + password
 *   POST /refresh-token       — Get new access token using refresh cookie
 *   POST /forgot-password     — Request password reset email
 *   POST /reset-password/:token — Set new password from reset link
 *   GET  /verify-email/:token — Verify email from email link
 *   POST /resend-verification — Resend verification email
 *
 * Protected routes (auth required):
 *   POST /logout              — Logout this device
 *   POST /logout-all          — Logout every device
 *   PUT  /change-password     — Change password (needs current password)
 *   GET  /me                  — Get current user profile
 */

// ── Public ──────────────────────────────────────────────────────────
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh-token', refreshToken);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password/:token', validate(resetPasswordSchema), resetPassword);
router.get('/verify-email/:token', validate(verifyEmailSchema), verifyEmail);
router.post('/resend-verification', validate(resendVerificationSchema), resendVerification);

// ── Protected ───────────────────────────────────────────────────────
router.post('/logout', auth, logout);
router.post('/logout-all', auth, logoutAll);
router.put('/change-password', auth, validate(changePasswordSchema), changePassword);
router.get('/me', auth, getMe);

export default router;
