import mongoose from 'mongoose';
import User from '../auth/auth.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';
import { ROLES, PAYMENT_STATUS } from '../../constants/index.js';

/**
 * User repository — data access layer for profile, address, and staff queries.
 */

// ── Profile ─────────────────────────────────────────────────────────

export const findById = (id) => User.findById(id);

export const findByIdWithAddresses = (id) => User.findById(id).select('+addresses');

export const updateProfile = (id, data) =>
  User.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });

export const deactivateUser = (id) =>
  User.findByIdAndUpdate(id, { isActive: false }, { returnDocument: 'after' });

// ── Addresses ───────────────────────────────────────────────────────

export const addAddress = async (userId, addressData) => {
  const user = await User.findById(userId);

  // If this is set as default, unset all others
  if (addressData.isDefault) {
    user.addresses.forEach((addr) => { addr.isDefault = false; });
  }

  // If this is the first address, make it default
  if (user.addresses.length === 0) {
    addressData.isDefault = true;
  }

  user.addresses.push(addressData);
  await user.save();
  return user.addresses[user.addresses.length - 1]; // return the new address
};

export const updateAddress = async (userId, addressId, addressData) => {
  const user = await User.findById(userId);
  const address = user.addresses.id(addressId);

  if (!address) return null;

  // If setting as default, unset all others
  if (addressData.isDefault) {
    user.addresses.forEach((addr) => { addr.isDefault = false; });
  }

  Object.assign(address, addressData);
  await user.save();
  return address;
};

export const removeAddress = async (userId, addressId) => {
  const user = await User.findById(userId);
  const address = user.addresses.id(addressId);

  if (!address) return null;

  const wasDefault = address.isDefault;
  user.addresses.pull(addressId);

  // If we removed the default, make the first remaining address default
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  return true;
};

export const setDefaultAddress = async (userId, addressId) => {
  const user = await User.findById(userId);
  const address = user.addresses.id(addressId);

  if (!address) return null;

  user.addresses.forEach((addr) => { addr.isDefault = false; });
  address.isDefault = true;
  await user.save();
  return address;
};

// ── Staff Management (Admin) ────────────────────────────────────────

const STAFF_ROLES = [ROLES.ADMIN, ROLES.SUB_ADMIN, ROLES.EDITOR];

export const findAllStaff = (queryParams) => {
  const query = User.find({ role: { $in: STAFF_ROLES } });
  return new QueryBuilder(query, queryParams)
    .search(['firstName', 'lastName', 'email'])
    .filter()
    .sort()
    .paginate()
    .execute();
};

export const findAllCustomers = async (queryParams) => {
  // Run the standard paginated query first to get the page of customers
  const query = User.find({ role: ROLES.CUSTOMER });
  const result = await new QueryBuilder(query, queryParams)
    .search(['firstName', 'lastName', 'email'])
    .filter()
    .sort()
    .paginate()
    .execute();

  // Enrich each customer in the page with order count + total spent
  const ids = result.data.map((c) => c._id);
  if (ids.length === 0) return result;

  const stats = await mongoose.model('Order').aggregate([
    { $match: { user: { $in: ids } } },
    {
      $group: {
        _id: '$user',
        totalOrders: { $sum: 1 },
        totalSpent: {
          $sum: {
            $cond: [{ $eq: ['$paymentStatus', PAYMENT_STATUS.PAID] }, '$total', 0],
          },
        },
        lastOrderAt: { $max: '$createdAt' },
      },
    },
  ]);

  const statsMap = new Map(stats.map((s) => [s._id.toString(), s]));
  result.data = result.data.map((c) => {
    const obj = c.toObject ? c.toObject() : c;
    const s = statsMap.get(c._id.toString());
    return {
      ...obj,
      totalOrders: s?.totalOrders || 0,
      totalSpent: s?.totalSpent || 0,
      lastOrderAt: s?.lastOrderAt || null,
    };
  });

  return result;
};

export const createStaffUser = (data) => User.create(data);

export const updatePermissions = (id, permissions) =>
  User.findByIdAndUpdate(id, { permissions }, { returnDocument: 'after' });

export const updateRole = (id, role, permissions = []) =>
  User.findByIdAndUpdate(id, { role, permissions }, { returnDocument: 'after' });

export const removeStaffAccess = (id) =>
  User.findByIdAndUpdate(
    id,
    { role: ROLES.CUSTOMER, permissions: [] },
    { returnDocument: 'after' }
  );
