import { z } from 'zod';
import { ROLES, ADDRESS_TYPE, ALL_PERMISSIONS } from '../../constants/index.js';

// Staff/admin accounts control the whole store — require a strong password
const STAFF_PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/;
const STAFF_PASSWORD_MESSAGE =
  'Staff passwords need at least 12 characters, with upper & lower case letters, a number and a symbol';

/**
 * Zod validation schemas for user endpoints.
 *
 * Covers: profile update, address CRUD, staff management.
 */

// ── Update Profile ──────────────────────────────────────────────────
export const updateProfileSchema = z.object({
  body: z.object({
    firstName: z
      .string()
      .min(2, 'First name must be at least 2 characters')
      .max(50)
      .trim()
      .optional(),
    lastName: z
      .string()
      .min(2, 'Last name must be at least 2 characters')
      .max(50)
      .trim()
      .optional(),
    phone: z.string().max(20).trim().optional(),
    preferences: z
      .object({
        currency: z.string().max(5).optional(),
        language: z.string().max(10).optional(),
        emailNotifications: z.boolean().optional(),
        pushNotifications: z.boolean().optional(),
      })
      .optional(),
  }),
});

// ── Address ─────────────────────────────────────────────────────────
const addressBody = {
  fullName: z.string({ required_error: 'Full name is required' }).min(2).max(100).trim(),
  phone: z.string({ required_error: 'Phone is required' }).min(5).max(20).trim(),
  addressLine1: z.string({ required_error: 'Address line 1 is required' }).min(3).max(200).trim(),
  addressLine2: z.string().max(200).trim().optional().default(''),
  city: z.string({ required_error: 'City is required' }).min(2).max(100).trim(),
  state: z.string({ required_error: 'State is required' }).min(2).max(100).trim(),
  postalCode: z.string({ required_error: 'Postal code is required' }).min(3).max(20).trim(),
  country: z.string({ required_error: 'Country is required' }).min(2).max(100).trim(),
  isDefault: z.boolean().optional().default(false),
  type: z.enum(Object.values(ADDRESS_TYPE)).optional().default(ADDRESS_TYPE.HOME),
};

export const addAddressSchema = z.object({
  body: z.object(addressBody),
});

export const updateAddressSchema = z.object({
  params: z.object({
    addressId: z.string({ required_error: 'Address ID is required' }),
  }),
  body: z.object({
    fullName: z.string().min(2).max(100).trim().optional(),
    phone: z.string().min(5).max(20).trim().optional(),
    addressLine1: z.string().min(3).max(200).trim().optional(),
    addressLine2: z.string().max(200).trim().optional(),
    city: z.string().min(2).max(100).trim().optional(),
    state: z.string().min(2).max(100).trim().optional(),
    postalCode: z.string().min(3).max(20).trim().optional(),
    country: z.string().min(2).max(100).trim().optional(),
    isDefault: z.boolean().optional(),
    type: z.enum(Object.values(ADDRESS_TYPE)).optional(),
  }),
});

export const addressIdParamSchema = z.object({
  params: z.object({
    addressId: z.string({ required_error: 'Address ID is required' }),
  }),
});

// ── Admin: Create Staff ─────────────────────────────────────────────
const staffRoles = [ROLES.SUB_ADMIN, ROLES.EDITOR];

export const createStaffSchema = z.object({
  body: z.object({
    firstName: z.string({ required_error: 'First name is required' }).min(2).max(50).trim(),
    lastName: z.string({ required_error: 'Last name is required' }).min(2).max(50).trim(),
    email: z.string({ required_error: 'Email is required' }).email().toLowerCase().trim(),
    password: z
      .string({ required_error: 'Password is required' })
      .regex(STAFF_PASSWORD_RULE, STAFF_PASSWORD_MESSAGE),
    role: z.enum(staffRoles, { required_error: 'Role must be sub_admin or editor' }),
    permissions: z
      .array(z.enum(ALL_PERMISSIONS))
      .min(1, 'At least one permission is required'),
  }),
});

// ── Admin: Update Staff Permissions ─────────────────────────────────
export const updateStaffPermissionsSchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'Staff ID is required' }),
  }),
  body: z.object({
    permissions: z
      .array(z.enum(ALL_PERMISSIONS))
      .min(1, 'At least one permission is required'),
  }),
});

// ── Admin: Update Staff Role ────────────────────────────────────────
export const updateStaffRoleSchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'Staff ID is required' }),
  }),
  body: z.object({
    role: z.enum(staffRoles, { required_error: 'Role must be sub_admin or editor' }),
  }),
});

// ── Admin: Create Admin (super_admin only) ──────────────────────────
export const createAdminSchema = z.object({
  body: z.object({
    firstName: z.string({ required_error: 'First name is required' }).min(2).max(50).trim(),
    lastName: z.string({ required_error: 'Last name is required' }).min(2).max(50).trim(),
    email: z.string({ required_error: 'Email is required' }).email().toLowerCase().trim(),
    password: z
      .string({ required_error: 'Password is required' })
      .regex(STAFF_PASSWORD_RULE, STAFF_PASSWORD_MESSAGE),
  }),
});

// ── Param: User ID ──────────────────────────────────────────────────
export const userIdParamSchema = z.object({
  params: z.object({
    id: z.string({ required_error: 'User ID is required' }),
  }),
});
