import crypto from 'crypto';
import User from './auth.model.js';

/**
 * Auth repository — data access layer for User collection.
 *
 * Only DB queries here. No business logic.
 * The service layer calls these methods.
 */

/** Find user by email (includes password for auth checks) */
export const findByEmail = (email) => {
  return User.findOne({ email }).select('+password +failedLoginAttempts +lockUntil');
};

/**
 * Record a failed login atomically; lock the account once `maxAttempts` is
 * reached. Atomic so parallel guesses can't slip past the counter.
 */
export const recordFailedLogin = async (userId, maxAttempts, lockMs) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { failedLoginAttempts: 1 } },
    { returnDocument: 'after' }
  ).select('+failedLoginAttempts');
  if (user && user.failedLoginAttempts >= maxAttempts) {
    await User.updateOne(
      { _id: userId },
      { $set: { lockUntil: new Date(Date.now() + lockMs), failedLoginAttempts: 0 } }
    );
    return true; // now locked
  }
  return false;
};

/** Clear the failed-login counter and any lock after a successful login */
export const resetFailedLogins = (userId) => {
  return User.updateOne({ _id: userId }, { $set: { failedLoginAttempts: 0, lockUntil: null } });
};

/** Find user by ID */
export const findById = (id) => {
  return User.findById(id);
};

/** Find user by ID with password (for change password flow) */
export const findByIdWithPassword = (id) => {
  return User.findById(id).select('+password');
};

/**
 * Refresh tokens are stored as SHA-256 hashes, so a database leak doesn't
 * hand out usable sessions.
 */
export const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

// ── Login sessions (one entry per signed-in device) ─────────────────

/** Most devices a user can be signed in on at once; the oldest is dropped. */
export const MAX_SESSIONS = 5;

/** Find the user owning a CURRENT session token */
export const findBySessionToken = (token) => {
  return User.findOne({ 'sessions.hash': hashToken(token) }).select('+sessions');
};

/** Find the user whose session was rotated AWAY from this token */
export const findByRotatedSessionToken = (token) => {
  return User.findOne({ 'sessions.prevHash': hashToken(token) }).select('+sessions');
};

/**
 * Start a new session. Expired sessions are dropped and only the newest
 * MAX_SESSIONS are kept.
 */
export const addSession = async (userId, token, { expiresAt, userAgent = '' }) => {
  const now = new Date();
  await User.updateOne({ _id: userId }, { $pull: { sessions: { expiresAt: { $lte: now } } } });
  return User.updateOne(
    { _id: userId },
    {
      $push: {
        sessions: {
          $each: [{
            hash: hashToken(token),
            createdAt: now,
            expiresAt,
            userAgent: String(userAgent).slice(0, 200),
          }],
          $slice: -MAX_SESSIONS,
        },
      },
    }
  );
};

/**
 * Atomically swap a session's token for a new one. Returns false if the old
 * token was no longer current (another request rotated it first).
 */
export const rotateSession = async (userId, oldToken, newToken, expiresAt) => {
  const oldHash = hashToken(oldToken);
  const res = await User.updateOne(
    { _id: userId, 'sessions.hash': oldHash },
    {
      $set: {
        'sessions.$.hash': hashToken(newToken),
        'sessions.$.prevHash': oldHash,
        'sessions.$.rotatedAt': new Date(),
        'sessions.$.expiresAt': expiresAt,
      },
    }
  );
  return res.modifiedCount === 1;
};

/** End the session that this token (current or just-rotated) belongs to */
export const removeSession = (userId, token) => {
  const h = hashToken(token);
  return User.updateOne(
    { _id: userId },
    { $pull: { sessions: { $or: [{ hash: h }, { prevHash: h }] } } }
  );
};

/** End every session of a user (password reset, "sign out everywhere") */
export const clearSessions = (userId) => {
  return User.updateOne({ _id: userId }, { $set: { sessions: [] }, $unset: { refreshToken: 1 } });
};

/** Keep only the session for this token (after a password change) */
export const keepOnlySession = (userId, token, { expiresAt, userAgent = '' }) => {
  return User.updateOne(
    { _id: userId },
    {
      $set: {
        sessions: [{
          hash: hashToken(token),
          createdAt: new Date(),
          expiresAt,
          userAgent: String(userAgent).slice(0, 200),
        }],
      },
      $unset: { refreshToken: 1 },
    }
  );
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

/** Update last login timestamp */
export const updateLastLogin = (userId) => {
  return User.findByIdAndUpdate(userId, { lastLogin: new Date() }, { returnDocument: 'after' });
};

/** Save user document (for token generation that modifies fields) */
export const save = (user) => {
  return user.save();
};
