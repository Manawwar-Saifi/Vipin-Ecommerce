import Order from '../order/order.model.js';
import User from '../auth/auth.model.js';
import Product from '../product/product.model.js';
/**
 * Analytics repository — raw MongoDB aggregation queries.
 */

function dateFilter(startDate, endDate) {
  const filter = {};
  if (startDate) filter.$gte = new Date(startDate);
  if (endDate) filter.$lte = new Date(endDate);
  return Object.keys(filter).length > 0 ? { createdAt: filter } : {};
}

// ── Overview stats ──────────────────────────────────────────────────
export const getOverview = async (startDate, endDate) => {
  const match = { paymentStatus: 'paid', ...dateFilter(startDate, endDate) };

  const [orderStats] = await Order.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$total' },
        totalOrders: { $sum: 1 },
        avgOrderValue: { $avg: '$total' },
      },
    },
  ]);

  const totalCustomers = await User.countDocuments({ role: 'customer', ...dateFilter(startDate, endDate) });
  const totalProducts = await Product.countDocuments({ status: 'active' });

  return {
    totalRevenue: orderStats?.totalRevenue || 0,
    totalOrders: orderStats?.totalOrders || 0,
    avgOrderValue: Math.round((orderStats?.avgOrderValue || 0) * 100) / 100,
    totalCustomers,
    totalProducts,
  };
};

// ── Sales over time ─────────────────────────────────────────────────
export const getSalesOverTime = async (startDate, endDate, period = 'daily') => {
  const match = { ...dateFilter(startDate, endDate), paymentStatus: 'paid' };

  const dateFormat = {
    daily: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
    weekly: { $dateToString: { format: '%Y-W%V', date: '$createdAt' } },
    monthly: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
  };

  return Order.aggregate([
    { $match: match },
    {
      $group: {
        _id: dateFormat[period] || dateFormat.daily,
        revenue: { $sum: '$total' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
};

// ── Order status breakdown ──────────────────────────────────────────
export const getOrderStatusBreakdown = async (startDate, endDate) => {
  const match = dateFilter(startDate, endDate);

  return Order.aggregate([
    { $match: match },
    { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
};

// ── Top products by revenue ─────────────────────────────────────────
export const getTopProducts = async (limit = 10, startDate, endDate) => {
  const match = { ...dateFilter(startDate, endDate), paymentStatus: 'paid' };

  return Order.aggregate([
    { $match: match },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        name: { $first: '$items.name' },
        totalSold: { $sum: '$items.quantity' },
        totalRevenue: { $sum: '$items.totalPrice' },
      },
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: limit },
  ]);
};

// ── Top categories ──────────────────────────────────────────────────
export const getTopCategories = async (limit = 10) => {
  return Product.aggregate([
    { $match: { status: 'active' } },
    { $group: { _id: '$category', count: { $sum: 1 }, avgPrice: { $avg: '$salePrice' } } },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    { $project: { name: '$category.name', count: 1, avgPrice: { $round: ['$avgPrice', 2] } } },
    { $sort: { count: -1 } },
    { $limit: limit },
  ]);
};

// ── Customer growth ─────────────────────────────────────────────────
export const getCustomerGrowth = async (startDate, endDate, period = 'daily') => {
  const match = { role: 'customer', ...dateFilter(startDate, endDate) };

  const dateFormat = {
    daily: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
    weekly: { $dateToString: { format: '%Y-W%V', date: '$createdAt' } },
    monthly: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
  };

  return User.aggregate([
    { $match: match },
    { $group: { _id: dateFormat[period] || dateFormat.daily, newCustomers: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
};

// ── Revenue by payment method ───────────────────────────────────────
export const getRevenueByPaymentMethod = async (startDate, endDate) => {
  const match = { ...dateFilter(startDate, endDate), paymentStatus: 'paid' };

  return Order.aggregate([
    { $match: match },
    { $group: { _id: '$paymentMethod', revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
    { $sort: { revenue: -1 } },
  ]);
};
