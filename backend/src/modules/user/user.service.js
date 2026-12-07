import ApiError from '../../utils/ApiError.js';
import { ROLES, ALL_PERMISSIONS } from '../../constants/index.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../../config/cloudinary.js';
import * as userRepo from './user.repository.js';
import { findByEmail, clearSessions } from '../auth/auth.repository.js';

/**
 * User service — business logic for profile, addresses, and staff management.
 */

// ── Profile ─────────────────────────────────────────────────────────

export const getProfile = async (userId) => {
  const user = await userRepo.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  return user;
};

export const updateProfile = async (userId, data) => {
  const user = await userRepo.updateProfile(userId, data);
  if (!user) throw ApiError.notFound('User not found');
  return user;
};

export const updateAvatar = async (userId, fileBuffer) => {
  const user = await userRepo.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  // Delete old avatar from Cloudinary if exists
  if (user.avatar) {
    const publicId = user.avatar.split('/').pop().split('.')[0];
    await deleteFromCloudinary(`avatars/${publicId}`).catch(() => {});
  }

  // Upload new avatar
  const { url } = await uploadToCloudinary(fileBuffer, 'avatars');

  const updatedUser = await userRepo.updateProfile(userId, { avatar: url });
  return updatedUser;
};

export const deactivateAccount = async (userId) => {
  const user = await userRepo.deactivateUser(userId);
  if (!user) throw ApiError.notFound('User not found');
  await clearSessions(userId); // sign the account out everywhere
  return user;
};

// ── Addresses ───────────────────────────────────────────────────────

export const getAddresses = async (userId) => {
  const user = await userRepo.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  return user.addresses;
};

export const addAddress = async (userId, addressData) => {
  return userRepo.addAddress(userId, addressData);
};

export const updateAddress = async (userId, addressId, addressData) => {
  const address = await userRepo.updateAddress(userId, addressId, addressData);
  if (!address) throw ApiError.notFound('Address not found');
  return address;
};

export const removeAddress = async (userId, addressId) => {
  const result = await userRepo.removeAddress(userId, addressId);
  if (!result) throw ApiError.notFound('Address not found');
};

export const setDefaultAddress = async (userId, addressId) => {
  const address = await userRepo.setDefaultAddress(userId, addressId);
  if (!address) throw ApiError.notFound('Address not found');
  return address;
};

// ── Staff Management (Admin) ────────────────────────────────────────

export const getStaff = async (queryParams) => {
  return userRepo.findAllStaff(queryParams);
};

export const getCustomers = async (queryParams) => {
  return userRepo.findAllCustomers(queryParams);
};

export const createStaff = async (data, createdBy) => {
  // Check if email already exists
  const existing = await findByEmail(data.email);
  if (existing) throw ApiError.conflict('Email already registered');

  const staffUser = await userRepo.createStaffUser({
    ...data,
    isEmailVerified: true, // staff accounts are pre-verified
    createdBy,
  });

  return staffUser;
};

export const updateStaffPermissions = async (staffId, permissions) => {
  const staff = await userRepo.findById(staffId);
  if (!staff) throw ApiError.notFound('Staff member not found');

  // Only sub_admin and editor can have permissions updated
  if (![ROLES.SUB_ADMIN, ROLES.EDITOR].includes(staff.role)) {
    throw ApiError.badRequest('Can only update permissions for sub_admin or editor roles');
  }

  return userRepo.updatePermissions(staffId, permissions);
};

export const updateStaffRole = async (staffId, role) => {
  const staff = await userRepo.findById(staffId);
  if (!staff) throw ApiError.notFound('Staff member not found');

  // Cannot change super_admin or admin roles through this endpoint
  if ([ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(staff.role)) {
    throw ApiError.forbidden('Cannot change admin role through this endpoint');
  }
  // …nor turn a customer into staff (create a staff account for that)
  if (![ROLES.SUB_ADMIN, ROLES.EDITOR].includes(staff.role)) {
    throw ApiError.badRequest('Can only change the role of sub_admin or editor staff');
  }

  return userRepo.updateRole(staffId, role);
};

export const removeStaff = async (staffId, requestingUser) => {
  const staff = await userRepo.findById(staffId);
  if (!staff) throw ApiError.notFound('Staff member not found');

  // Cannot demote super_admin
  if (staff.role === ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden('Cannot remove super admin access');
  }

  // Only super_admin can demote admins
  if (staff.role === ROLES.ADMIN && requestingUser.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden('Only super admin can remove admin access');
  }

  const updated = await userRepo.removeStaffAccess(staffId);
  await clearSessions(staffId); // end their open admin sessions now
  return updated;
};

// ── Admin: Create Admin (super_admin only) ──────────────────────────

export const createAdmin = async (data, createdBy) => {
  const existing = await findByEmail(data.email);
  if (existing) throw ApiError.conflict('Email already registered');

  const admin = await userRepo.createStaffUser({
    ...data,
    role: ROLES.ADMIN,
    permissions: ALL_PERMISSIONS,
    isEmailVerified: true,
    createdBy,
  });

  return admin;
};

export const deleteAdmin = async (adminId, requestingUser) => {
  const admin = await userRepo.findById(adminId);
  if (!admin) throw ApiError.notFound('Admin not found');

  if (admin.role !== ROLES.ADMIN) {
    throw ApiError.badRequest('User is not an admin');
  }

  // Cannot delete yourself
  if (admin._id.toString() === requestingUser._id.toString()) {
    throw ApiError.badRequest('Cannot delete your own admin account');
  }

  const updated = await userRepo.removeStaffAccess(adminId);
  await clearSessions(adminId); // end their open admin sessions now
  return updated;
};
