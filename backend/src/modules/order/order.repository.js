import Order from './order.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';

const POPULATE = [
  { path: 'user', select: 'firstName lastName email phone' },
];

export const findAll = (queryParams) => {
  const query = Order.find().populate(POPULATE);
  return new QueryBuilder(query, queryParams)
    .search(['orderNumber'])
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
