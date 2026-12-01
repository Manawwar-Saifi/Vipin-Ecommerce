import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as userService from './user.service.js';

/**
 * User controller — handles HTTP for profile, addresses, and staff management.
 */

// ── Profile ─────────────────────────────────────────────────────────

export const getProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user._id);
  res.status(200).json(ApiResponse.ok(user, 'Profile fetched'));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, req.body);
  res.status(200).json(ApiResponse.ok(user, 'Profile updated'));
});

export const updateAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image file provided' });
  }
  const user = await userService.updateAvatar(req.user._id, req.file.buffer);
  res.status(200).json(ApiResponse.ok(user, 'Avatar updated'));
});

export const deactivateAccount = asyncHandler(async (req, res) => {
  await userService.deactivateAccount(req.user._id);
  res.status(200).json(ApiResponse.ok(null, 'Account deactivated'));
});

// ── Addresses ───────────────────────────────────────────────────────

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await userService.getAddresses(req.user._id);
  res.status(200).json(ApiResponse.ok(addresses, 'Addresses fetched'));
});

export const addAddress = asyncHandler(async (req, res) => {
  const address = await userService.addAddress(req.user._id, req.body);
  res.status(201).json(ApiResponse.created(address, 'Address added'));
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await userService.updateAddress(
    req.user._id,
    req.params.addressId,
    req.body
  );
  res.status(200).json(ApiResponse.ok(address, 'Address updated'));
});

export const removeAddress = asyncHandler(async (req, res) => {
  await userService.removeAddress(req.user._id, req.params.addressId);
  res.status(200).json(ApiResponse.ok(null, 'Address removed'));
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
  const address = await userService.setDefaultAddress(
    req.user._id,
    req.params.addressId
  );
  res.status(200).json(ApiResponse.ok(address, 'Default address updated'));
});

// ── Staff Management (Admin) ────────────────────────────────────────

export const getStaff = asyncHandler(async (req, res) => {
  const result = await userService.getStaff(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Staff list fetched'));
});

export const getCustomers = asyncHandler(async (req, res) => {
  const result = await userService.getCustomers(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Customer list fetched'));
});

export const createStaff = asyncHandler(async (req, res) => {
  const staff = await userService.createStaff(req.body, req.user._id);
  res.status(201).json(ApiResponse.created(staff, 'Staff member created'));
});

export const updateStaffPermissions = asyncHandler(async (req, res) => {
  const staff = await userService.updateStaffPermissions(
    req.params.id,
    req.body.permissions,
    req.user
  );
  res.status(200).json(ApiResponse.ok(staff, 'Permissions updated'));
});

export const updateStaffRole = asyncHandler(async (req, res) => {
  const staff = await userService.updateStaffRole(
    req.params.id,
    req.body.role,
    req.user
  );
  res.status(200).json(ApiResponse.ok(staff, 'Role updated'));
});

export const removeStaff = asyncHandler(async (req, res) => {
  await userService.removeStaff(req.params.id, req.user);
  res.status(200).json(ApiResponse.ok(null, 'Staff access removed'));
});

// ── Admin: Create/Delete Admin (super_admin only) ───────────────────

export const createAdmin = asyncHandler(async (req, res) => {
  const admin = await userService.createAdmin(req.body, req.user._id);
  res.status(201).json(ApiResponse.created(admin, 'Admin created'));
});

export const deleteAdmin = asyncHandler(async (req, res) => {
  await userService.deleteAdmin(req.params.id, req.user);
  res.status(200).json(ApiResponse.ok(null, 'Admin access removed'));
});
