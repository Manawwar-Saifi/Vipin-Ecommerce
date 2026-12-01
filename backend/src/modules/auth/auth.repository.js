import User from './auth.model.js';

/**
 * Auth repository — data access layer for User collection.
 *
 * Only DB queries here. No business logic.
 * The service layer calls these methods.
 */

/** Find user by email (includes password for auth checks) */
export const findByEmail = (email) => {
  return User.findOne({ email }).select('+password +refreshToken');
};

/** Find user by ID */
export const findById = (id) => {
  return User.findById(id);
};

/** Find user by ID with password (for change password flow) */
export const findByIdWithPassword = (id) => {
  return User.findById(id).select('+password');
};

/** Find user by refresh token */
export const findByRefreshToken = (refreshToken) => {
  return User.findOne({ refreshToken }).select('+refreshToken');
};

/** Find user by hashed password reset token */
export const findByPasswordResetToken = (hashedToken) => {
  return User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpires');
};

/** Find user by hashed email verify token */
export const findByEmailVerifyToken = (hashedToken) => {
  return User.findOne({
    emailVerifyToken: hashedToken,
    emailVerifyExpires: { $gt: Date.now() },
  }).select('+emailVerifyToken +emailVerifyExpires');
};

/** Create a new user */
export const create = (userData) => {
  return User.create(userData);
};

/** Update refresh token for a user */
export const updateRefreshToken = (userId, refreshToken) => {
  return User.findByIdAndUpdate(userId, { refreshToken }, { returnDocument: 'after' });
};

/** Clear refresh token (logout) */
export const clearRefreshToken = (userId) => {
  return User.findByIdAndUpdate(userId, { refreshToken: null }, { returnDocument: 'after' });
};

/** Update last login timestamp */
export const updateLastLogin = (userId) => {
  return User.findByIdAndUpdate(userId, { lastLogin: new Date() }, { returnDocument: 'after' });
};

/** Save user document (for token generation that modifies fields) */
export const save = (user) => {
  return user.save();
};
