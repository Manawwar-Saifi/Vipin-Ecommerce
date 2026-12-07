import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import env from '../../config/env.js';
import { ROLES, ADDRESS_TYPE } from '../../constants/index.js';

/**
 * Generate a CSRF token for double-submit protection on state-changing
 * requests. Returned alongside the access token so the SPA can echo it
 * back in the X-CSRF-Token header.
 */
function generateCsrfToken() {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * User Schema — the most critical model in the system.
 *
 * Used by: auth, user, cart, wishlist, order, review, return,
 * notification, vendor, activityLog, analytics — almost everything.
 *
 * Roles: super_admin, admin, sub_admin, editor, vendor, customer
 */

// ── Address sub-schema (embedded) ───────────────────────────────────
const addressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    addressLine1: { type: String, required: true, trim: true },
    addressLine2: { type: String, default: '', trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
    type: {
      type: String,
      enum: Object.values(ADDRESS_TYPE),
      default: ADDRESS_TYPE.HOME,
    },
  },
  { _id: true } // each address gets its own _id for CRUD
);

// ── Preferences sub-schema (embedded) ───────────────────────────────
const preferencesSchema = new mongoose.Schema(
  {
    currency: { type: String, default: 'INR' },
    language: { type: String, default: 'en' },
    emailNotifications: { type: Boolean, default: true },
    pushNotifications: { type: Boolean, default: true },
  },
  { _id: false }
);

// ── User schema ─────────────────────────────────────────────────────
const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      maxlength: [50, 'First name cannot exceed 50 characters'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      maxlength: [50, 'Last name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // never returned in queries by default
    },
    avatar: {
      type: String,
      default: '',
    },

    // ── Role & Permissions ────────────────────────────────────────
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.CUSTOMER,
    },
    permissions: {
      type: [String],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // ── Email verification ────────────────────────────────────────
    isEmailVerified: { type: Boolean, default: false },
    emailVerifyToken: { type: String, select: false },
    emailVerifyExpires: { type: Date, select: false },

    // ── Password reset ────────────────────────────────────────────
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },

    // ── Login sessions (one per signed-in device, newest MAX_SESSIONS kept) ──
    // Only SHA-256 hashes of refresh tokens are stored. On rotation the old
    // hash moves to prevHash so a tab that refreshed a moment too late is
    // still accepted briefly, and a token reused after that is treated as
    // stolen (see auth.service refreshToken).
    sessions: {
      type: [
        {
          _id: false,
          hash: { type: String, required: true },
          prevHash: { type: String, default: null },
          rotatedAt: { type: Date, default: null },
          createdAt: { type: Date, default: Date.now },
          expiresAt: { type: Date, required: true },
          userAgent: { type: String, default: '' },
        },
      ],
      default: [],
      select: false,
    },

    // ── Account status ────────────────────────────────────────────
    lastLogin: { type: Date, default: null },
    isActive: { type: Boolean, default: true },

    // ── Brute-force protection (see auth.service login) ───────────
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, default: null, select: false },

    // ── Password hashing version ─────────────────────────────────────
    // Tracks which algorithm hashed the password: 'argon2id' or 'bcrypt'
    passwordVersion: { type: String, enum: ['argon2id', 'bcrypt'], default: 'argon2id' },

    // ── Addresses (embedded array) ────────────────────────────────
    addresses: [addressSchema],

    // ── Preferences (embedded object) ─────────────────────────────
    preferences: {
      type: preferencesSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    toJSON: {
      // Remove sensitive fields when converting to JSON
      transform(doc, ret) {
        delete ret.password;
        delete ret.refreshToken; // legacy single-session field
        delete ret.sessions;
        delete ret.emailVerifyToken;
        delete ret.emailVerifyExpires;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        delete ret.failedLoginAttempts;
        delete ret.lockUntil;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// ── Indexes ─────────────────────────────────────────────────────────
// email index already created by `unique: true` on the field
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ 'sessions.hash': 1 });
userSchema.index({ 'sessions.prevHash': 1 });

// ── Pre-save: hash password ─────────────────────────────────────────
userSchema.pre('save', async function () {
  // Only hash if password is new or modified
  if (!this.isModified('password')) return;

  // Use Argon2id by default (per new-context.md security requirement)
  this.passwordVersion = 'argon2id';
  this.password = await argon2.hash(this.password, {
    type: argon2.argon2id,
    memoryCost: 65536, // 64 MiB
    timeCost: 3,
    parallelism: 4,
  });
});

// ── Instance methods ────────────────────────────────────────────────

/** Compare plain text password with hashed password (supports argon2id + bcrypt) */
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (this.passwordVersion === 'bcrypt') {
    // Legacy bcrypt hash — verify and re-hash with argon2id on next save
    const isMatch = await bcrypt.compare(candidatePassword, this.password);
    if (isMatch) {
      // Upgrade to argon2id: set the PLAINTEXT password and let the pre-save
      // hook hash it (hashing here too would double-hash, and hashing the old
      // bcrypt hash would lock the user out).
      this.password = candidatePassword;
      await this.save();
    }
    return isMatch;
  }

  // Default: argon2id
  try {
    return await argon2.verify(this.password, candidatePassword);
  } catch {
    return false;
  }
};

/** Generate short-lived access token (15min default) with embedded CSRF claim */
userSchema.methods.generateAccessToken = function () {
  const csrf = generateCsrfToken();
  this._csrfToken = csrf; // stash so the service can return it
  return {
    token: jwt.sign(
      {
        id: this._id,
        email: this.email,
        role: this.role,
        csrf,
      },
      env.jwt.accessSecret,
      { expiresIn: env.jwt.accessExpiry }
    ),
    csrf,
  };
};

/** Generate long-lived refresh token (7 days default) */
userSchema.methods.generateRefreshToken = function () {
  return jwt.sign(
    // jti makes every token unique — two logins in the same second would
    // otherwise produce identical tokens (and identical session hashes)
    { id: this._id, jti: crypto.randomUUID() },
    env.jwt.refreshSecret,
    { expiresIn: env.jwt.refreshExpiry }
  );
};

/** Generate email verification token (24hr expiry) */
userSchema.methods.generateEmailVerifyToken = function () {
  const token = crypto.randomBytes(32).toString('hex');

  // Store hashed version in DB (don't store raw token)
  this.emailVerifyToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
  this.emailVerifyExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

  return token; // return raw token (sent via email)
};

/** Generate password reset token (10min expiry) */
userSchema.methods.generatePasswordResetToken = function () {
  const token = crypto.randomBytes(32).toString('hex');

  // Store hashed version in DB
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

  return token; // return raw token (sent via email)
};

/** Get user's full name */
userSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

const User = mongoose.model('User', userSchema);

export default User;
