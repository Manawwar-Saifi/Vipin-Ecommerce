import Order from './order.model.js';
import User from '../auth/auth.model.js';
import QueryBuilder, { escapeRegex } from '../../utils/QueryBuilder.js';

const POPULATE = [
  { path: 'user', select: 'firstName lastName email phone' },
];

/**
 * Admin order search: order number, the name/phone on the shipping address,
 * or the customer's name/email/phone.
 */
async function searchFilter(rawSearch) {
  const term = String(Array.isArray(rawSearch) ? rawSearch[0] : rawSearch || '').trim().slice(0, 100);
  if (!term) return {};
  const re = new RegExp(escapeRegex(term), 'i');
  const customers = await User.find({
    $or: [{ firstName: re }, { lastName: re }, { email: re }, { phone: re }],
  }).select('_id').limit(500).lean();
  return {
    $or: [
      { orderNumber: re },
      { 'shippingAddress.fullName': re },
      { 'shippingAddress.phone': re },
      ...(customers.length ? [{ user: { $in: customers.map((c) => c._id) } }] : []),
    ],
  };
}

export const findAll = async (queryParams) => {
  const { search, ...rest } = queryParams;
  const query = Order.find(await searchFilter(search)).populate(POPULATE);
  return new QueryBuilder(query, rest)
    .filter()
    .sort()
    .paginate()
    .execute();
};

export const findByUser = (userId, queryParams) => {
  const query = Order.find({ user: userId });
  return new QueryBuilder(query, queryParams)
    .sort()
    .paginate()
    .execute();
};

export const findById = (id) => Order.findById(id).populate(POPULATE);

export const findByOrderNumber = (orderNumber) =>
  Order.findOne({ orderNumber }).populate(POPULATE);

export const create = (data) => Order.create(data);

export const update = (id, data) =>
  Order.findByIdAndUpdate(id, data, { returnDocument: 'after' }).populate(POPULATE);

export const save = (order) => order.save();
