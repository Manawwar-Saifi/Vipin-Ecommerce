import crypto from 'crypto';
import mongoose from 'mongoose';
import argon2 from 'argon2';
import env from '../config/env.js';
import { ROLES, ALL_PERMISSIONS } from '../constants/index.js';

/**
 * Admin seed script.
 *
 * Creates the initial super_admin account if it doesn't exist.
 * Run once during first setup:
 *
 *   npm run seed:admin
 *
 * This is the ONLY way a super_admin gets created — it cannot be
 * done through the API. After this, the super_admin can create
 * admin, sub_admin, and editor accounts from the dashboard.
 *
 * ─── Role hierarchy ────────────────────────────────────────────
 *
 *   super_admin  →  Full access. Can create/delete admins.
 *                    Only created via this seed script.
 *
 *   admin        →  Full access. Created by super_admin.
 *                    Can create sub_admin, editor.
 *
 *   sub_admin    →  Partial access. Permissions assigned by admin.
 *                    e.g. can manage orders but not users.
 *
 *   editor       →  Content only. Permissions assigned by admin.
 *                    e.g. can edit products/pages but not delete.
 *
 *   vendor       →  Manages own store, products, orders.
 *
 *   customer     →  Default. Shops, reviews, orders.
 */

// ── Seed configuration ──────────────────────────────────────────────
// Credentials come from the environment. If no password is given, a strong
// random one is generated and printed ONCE — there is no shared default.
const generatedPassword = `Aa1!${crypto.randomBytes(12).toString('base64url')}`;
const ADMIN_CONFIG = {
  firstName: 'Super',
  lastName: 'Admin',
  email: process.env.SEED_ADMIN_EMAIL || 'admin@budswiser.com',
  password: process.env.SEED_ADMIN_PASSWORD || generatedPassword,
  phone: '+91-0000000000',
};

// ── User schema (inline to avoid circular deps) ─────────────────────
// This matches the auth.model.js schema that will be created in Phase 1.
// We define it inline here so the seed can run independently.

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, default: '' },
    password: { type: String, required: true, select: false },
    avatar: { type: String, default: '' },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.CUSTOMER,
    },
    permissions: {
      type: [String],
      default: [],
    },
    isEmailVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    passwordVersion: { type: String, enum: ['argon2id', 'bcrypt'], default: 'argon2id' },
  },
  { timestamps: true }
);

// ── Seed function ───────────────────────────────────────────────────
async function seedAdmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect(env.mongoUri);
    console.log('✓ Connected to MongoDB');

    // Get or create User model
    const User = mongoose.models.User || mongoose.model('User', userSchema);

    // Check if super_admin already exists
    const existingAdmin = await User.findOne({ role: ROLES.SUPER_ADMIN });

    if (existingAdmin) {
      console.log('');
      console.log('⚠ Super admin already exists:');
      console.log(`  Email: ${existingAdmin.email}`);
      console.log(`  Name:  ${existingAdmin.firstName} ${existingAdmin.lastName}`);
      console.log('');
      console.log('  No changes made. To reset, delete the user from DB first.');
      await mongoose.disconnect();
      process.exit(0);
    }

    // Hash password with Argon2id
    const hashedPassword = await argon2.hash(ADMIN_CONFIG.password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    // Create super_admin
    const admin = await User.create({
      firstName: ADMIN_CONFIG.firstName,
      lastName: ADMIN_CONFIG.lastName,
      email: ADMIN_CONFIG.email,
      phone: ADMIN_CONFIG.phone,
      password: hashedPassword,
      passwordVersion: 'argon2id',
      role: ROLES.SUPER_ADMIN,
      permissions: ALL_PERMISSIONS, // super_admin gets everything
      isEmailVerified: true,        // no need to verify seed account
      isActive: true,
    });

    console.log('');
    console.log('✓ Super admin created successfully!');
    console.log('');
    console.log('  ┌──────────────────────────────────────────┐');
    console.log(`  │  Email:    ${admin.email}       │`);
    console.log(
      process.env.SEED_ADMIN_PASSWORD
        ? '  │  Password: (from SEED_ADMIN_PASSWORD)          │'
        : `  │  Password: ${ADMIN_CONFIG.password}  (generated — save it now) │`
    );
    console.log(`  │  Role:     ${admin.role}                  │`);
    console.log('  └──────────────────────────────────────────┘');
    console.log('');
    console.log('  ⚠ IMPORTANT: Change the password after first login!');
    console.log('');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('✗ Seed failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seedAdmin();
