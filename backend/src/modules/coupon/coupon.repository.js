import Coupon from './coupon.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';

export const findAll = (queryParams) => {
  const query = Coupon.find();
  return new QueryBuilder(query, queryParams)
    .search(['code', 'description'])
    .filter()
    .sort()
    .paginate()
    .execute();
};

export const findById = (id) => Coupon.findById(id);

export const findByCode = (code) => Coupon.findOne({ code: code.toUpperCase() });

export const create = (data) => Coupon.create(data);

export const update = (id, data) =>
  Coupon.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });

export const remove = (id) => Coupon.findByIdAndDelete(id);

export const save = (coupon) => coupon.save();
