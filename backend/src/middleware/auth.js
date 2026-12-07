import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';

/**
 * JWT authentication middleware.
 *
 * Protects routes by verifying the access token from the
 * Authorization header. On success, attaches the user to `req.user`.
 *
 * Usage:
 *   router.get('/profile', auth, getProfile);
 *   router.put('/cart', auth, updateCart);
 *
 * Token format:
 *   Authorization: Bearer <access_token>
 */

const auth = asyncHandler(async (req, res, next) => {
  // 1. Extract token from header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Access denied. No token provided');
  }

  const token = authHeader.split(' ')[1];

  // 2. Verify token
  const decoded = jwt.verify(token, env.jwt.accessSecret);

  // 3. Find user (lazy-load the model to avoid circular dependencies)
  const User = mongoose.model('User');
  // password and sessions are select:false already; -refreshToken also hides
  // the legacy single-session field still present on older documents
  const user = await User.findById(decoded.id).select('-refreshToken');

  if (!user) {
    throw ApiError.unauthorized('User not found. Token may be invalid');
  }

  // 4. Check if account is active
  if (!user.isActive) {
    throw ApiError.unauthorized('Account has been deactivated');
  }

  // 5. Attach user to request — available in all subsequent middleware/controllers
  req.user = user;
  next();
});

export default auth;
