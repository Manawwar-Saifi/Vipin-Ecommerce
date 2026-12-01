import Tag from './tag.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';

export const findAll = (queryParams) => {
  const query = Tag.find();
  return new QueryBuilder(query, queryParams)
    .search(['name'])
    .filter()
    .sort()
    .paginate()
    .execute();
};

export const findById = (id) => Tag.findById(id);

export const findBySlug = (slug) => Tag.findOne({ slug });

export const create = (data) => Tag.create(data);

export const update = (id, data) =>
  Tag.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });

export const remove = (id) => Tag.findByIdAndDelete(id);
