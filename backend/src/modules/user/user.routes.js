import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import validate from '../../middleware/validate.js';
import upload from '../../middleware/upload.js';
import { ROLES } from '../../constants/index.js';
import {
  updateProfileSchema,
  addAddressSchema,
  updateAddressSchema,
  addressIdParamSchema,
  createStaffSchema,
  updateStaffPermissionsSchema,
  updateStaffRoleSchema,
  createAdminSchema,
  userIdParamSchema,
} from './user.validation.js';
import {
  getProfile,
  updateProfile,
  updateAvatar,
  deactivateAccount,
  getAddresses,
  addAddress,
  updateAddress,
  removeAddress,
  setDefaultAddress,
  getStaff,
  getCustomers,
  createStaff,
  updateStaffPermissions,
  updateStaffRole,
  removeStaff,
  createAdmin,
  deleteAdmin,
} from './user.controller.js';

const router = Router();

/**
 * User routes — /api/v1/users
 *
 * All routes require authentication.
 *
 * Profile (any authenticated user):
 *   GET    /me                          — Get own profile
 *   PUT    /me                          — Update own profile
 *   PUT    /me/avatar                   — Upload/update avatar
 *   DELETE /me                          — Deactivate own account
 *
 * Addresses (any authenticated user):
 *   GET    /me/addresses                — Get all addresses
 *   POST   /me/addresses                — Add new address
 *   PUT    /me/addresses/:addressId     — Update address
 *   DELETE /me/addresses/:addressId     — Delete address
 *   PUT    /me/addresses/:addressId/default — Set as default
 *
 * Staff Management (admin + super_admin):
 *   GET    /staff                       — List all staff
 *   POST   /staff                       — Create sub_admin/editor
 *   PUT    /staff/:id/permissions       — Update staff permissions
 *   PUT    /staff/:id/role              — Change staff role
 *   DELETE /staff/:id                   — Remove staff access
 *
 * Customers (admin + super_admin):
 *   GET    /customers                   — List all customers
 *
 * Admin Management (super_admin only):
 *   POST   /admin                       — Create admin
 *   DELETE /admin/:id                   — Delete admin
 */

// All routes require authentication
router.use(auth);

// ── Profile ─────────────────────────────────────────────────────────
router.get('/me', getProfile);
router.put('/me', validate(updateProfileSchema), updateProfile);
router.put('/me/avatar', upload.single('avatar'), updateAvatar);
router.delete('/me', deactivateAccount);

// ── Addresses ───────────────────────────────────────────────────────
router.get('/me/addresses', getAddresses);
router.post('/me/addresses', validate(addAddressSchema), addAddress);
router.put('/me/addresses/:addressId', validate(updateAddressSchema), updateAddress);
router.delete('/me/addresses/:addressId', validate(addressIdParamSchema), removeAddress);
router.put('/me/addresses/:addressId/default', validate(addressIdParamSchema), setDefaultAddress);

// ── Staff Management (admin + super_admin) ──────────────────────────
router.get('/staff', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), getStaff);
router.post('/staff', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), validate(createStaffSchema), createStaff);
router.put('/staff/:id/permissions', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), validate(updateStaffPermissionsSchema), updateStaffPermissions);
router.put('/staff/:id/role', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), validate(updateStaffRoleSchema), updateStaffRole);
router.delete('/staff/:id', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), validate(userIdParamSchema), removeStaff);

// ── Customers (admin + super_admin) ─────────────────────────────────
router.get('/customers', authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), getCustomers);

// ── Admin Management (super_admin only) ─────────────────────────────
router.post('/admin', authorize(ROLES.SUPER_ADMIN), validate(createAdminSchema), createAdmin);
router.delete('/admin/:id', authorize(ROLES.SUPER_ADMIN), validate(userIdParamSchema), deleteAdmin);

export default router;
