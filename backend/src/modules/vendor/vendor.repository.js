import Vendor from './vendor.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';

const POPULATE = { path: 'user', select: 'firstName lastName email phone avatar' };

export const findAll = (queryParams) => {
  const query = Vendor.find().populate(POPULATE);
  return new QueryBuilder(query, queryParams).search(['storeName']).filter().sort().paginate().execute();
};

export const findById = (id) => Vendor.findById(id).populate(POPULATE);
export const findByUser = (userId) => Vendor.findOne({ user: userId }).populate(POPULATE);
export const findBySlug = (slug) => Vendor.findOne({ storeSlug: slug }).populate(POPULATE);
export const create = (data) => Vendor.create(data);
export const update = (id, data) => Vendor.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }).populate(POPULATE);
export const save = (vendor) => vendor.save();
