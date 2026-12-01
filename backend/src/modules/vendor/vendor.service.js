import ApiError from '../../utils/ApiError.js';
import { ROLES } from '../../constants/index.js';
import generateSlug from '../../utils/generateSlug.js';
import User from '../auth/auth.model.js';
import Vendor from './vendor.model.js';
import * as vendorRepo from './vendor.repository.js';

// ── Customer: apply as vendor ───────────────────────────────────────
export const apply = async (userId, data) => {
  const existing = await vendorRepo.findByUser(userId);
  if (existing) throw ApiError.conflict('You already have a vendor application');

  data.user = userId;
  data.storeSlug = await generateSlug(data.storeName, data.storeSlug, Vendor);

  return vendorRepo.create(data);
};

// ── Vendor: get own profile ─────────────────────────────────────────
export const getMyVendorProfile = async (userId) => {
  const vendor = await vendorRepo.findByUser(userId);
  if (!vendor) throw ApiError.notFound('Vendor profile not found');
  return vendor;
};

// ── Vendor: update own profile ──────────────────────────────────────
export const updateMyProfile = async (userId, data) => {
  const vendor = await vendorRepo.findByUser(userId);
  if (!vendor) throw ApiError.notFound('Vendor profile not found');

  if (data.storeName || data.storeSlug !== undefined) {
    data.storeSlug = await generateSlug(
      data.storeName || vendor.storeName, data.storeSlug, Vendor, vendor._id
    );
  }

  return vendorRepo.update(vendor._id, data);
};

// ── Public: get vendor store ────────────────────────────────────────
export const getBySlug = async (slug) => {
  const vendor = await vendorRepo.findBySlug(slug);
  if (!vendor || vendor.status !== 'approved') throw ApiError.notFound('Store not found');
  return vendor;
};

// ── Admin: list all vendors ─────────────────────────────────────────
export const getAll = (queryParams) => vendorRepo.findAll(queryParams);

export const getById = async (id) => {
  const vendor = await vendorRepo.findById(id);
  if (!vendor) throw ApiError.notFound('Vendor not found');
  return vendor;
};

// ── Admin: approve / reject / suspend ───────────────────────────────
export const adminUpdate = async (vendorId, data) => {
  const vendor = await vendorRepo.findById(vendorId);
  if (!vendor) throw ApiError.notFound('Vendor not found');

  // On approval: set user role to vendor
  if (data.status === 'approved' && vendor.status !== 'approved') {
    await User.findByIdAndUpdate(vendor.user._id || vendor.user, { role: ROLES.VENDOR });
  }

  // On suspension/rejection: revert user role to customer
  if ((data.status === 'suspended' || data.status === 'rejected') && vendor.status === 'approved') {
    await User.findByIdAndUpdate(vendor.user._id || vendor.user, { role: ROLES.CUSTOMER });
  }

  return vendorRepo.update(vendorId, data);
};
