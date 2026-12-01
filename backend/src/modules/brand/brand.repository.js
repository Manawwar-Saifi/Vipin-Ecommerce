import Brand from './brand.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';

export const findAll = (queryParams) => {
  const query = Brand.find();
  return new QueryBuilder(query, queryParams)
    .search(['name', 'description'])
    .filter()
    .sort()
    .paginate()
    .execute();
};

export const findById = (id) => Brand.findById(id);

export const findBySlug = (slug) => Brand.findOne({ slug });

export const create = (data) => Brand.create(data);

export const update = (id, data) =>
  Brand.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });

export const remove = (id) => Brand.findByIdAndDelete(id);
