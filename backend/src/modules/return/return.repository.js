import Return from './return.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';

const POPULATE = [
  { path: 'order', select: 'orderNumber total paymentMethod' },
  { path: 'user', select: 'firstName lastName email' },
  { path: 'items.product', select: 'name slug images' },
];

export const findAll = (queryParams) => {
  const query = Return.find().populate(POPULATE);
  return new QueryBuilder(query, queryParams).filter().sort().paginate().execute();
};

export const findByUser = (userId) =>
  Return.find({ user: userId }).populate(POPULATE).sort('-createdAt');

export const findById = (id) => Return.findById(id).populate(POPULATE);

export const findByOrder = (orderId) => Return.findOne({ order: orderId });

export const create = (data) => Return.create(data);

export const save = (ret) => ret.save();
