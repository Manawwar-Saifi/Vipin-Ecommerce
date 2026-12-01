import Report from './report.model.js';
import Order from '../order/order.model.js';
import Product from '../product/product.model.js';
import User from '../auth/auth.model.js';
import Coupon from '../coupon/coupon.model.js';

export const create = (data) => Report.create(data);

export const findAll = (queryParams) => {
  const { page = 1, limit = 20, type, sort = '-createdAt' } = queryParams;
  const filter = {};
  if (type) filter.type = type;
  const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

  return Promise.all([
    Report.find(filter).sort(sort).skip(skip).limit(parseInt(limit, 10)).populate('generatedBy', 'firstName lastName email role'),
    Report.countDocuments(filter),
  ]);
};

export const findById = (id) => Report.findById(id).populate('generatedBy', 'firstName lastName email role');

// ── Data fetchers for CSV export ───────────────────────────────────

export const fetchOrdersForExport = async (filters = {}) => {
  const { startDate, endDate, status, paymentMethod } = filters;
  const query = {};
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }
  if (status) query.orderStatus = status;
  if (paymentMethod) query.paymentMethod = paymentMethod;

  return Order.find(query)
    .populate('user', 'firstName lastName email')
    .sort('-createdAt')
    .lean();
};

export const fetchProductsForExport = async (filters = {}) => {
  const { status, category } = filters;
  const query = {};
  if (status) query.status = status;
  if (category) query.category = category;

  return Product.find(query)
    .populate('category', 'name')
    .populate('brand', 'name')
    .sort('-createdAt')
    .lean();
};

export const fetchCustomersForExport = async (filters = {}) => {
  const { role, isActive } = filters;
  const query = {};
  if (role) query.role = role;
  if (isActive !== undefined) query.isActive = isActive === 'true';

  return User.find(query)
    .select('firstName lastName email phone role isActive isEmailVerified createdAt lastLogin addresses')
    .sort('-createdAt')
    .lean();
};

export const fetchCouponsForExport = async (filters = {}) => {
  const { isActive } = filters;
  const query = {};
  if (isActive !== undefined) query.isActive = isActive === 'true';

  return Coupon.find(query).sort('-createdAt').lean();
};

export const fetchInventoryForExport = async () => {
  return Product.find({
    status: 'active',
    trackInventory: true,
  })
    .select('name sku stock lowStockThreshold allowBackorder variants')
    .populate('category', 'name')
    .sort('stock')
    .lean();
};
