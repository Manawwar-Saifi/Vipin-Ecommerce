import Category from './category.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';

export const findAll = (queryParams) => {
  const query = Category.find().populate('parent', 'name slug');
  return new QueryBuilder(query, queryParams)
    .search(['name', 'description'])
    .filter()
    .sort()
    .paginate()
    .execute();
};

export const findById = (id) =>
  Category.findById(id).populate('parent', 'name slug');

export const findBySlug = (slug) =>
  Category.findOne({ slug }).populate('parent', 'name slug');

/** Get all root categories (no parent) with their children */
export const findTree = async () => {
  const all = await Category.find({ isActive: true })
    .sort('sortOrder name')
    .lean();

  // Build tree from flat array
  const map = {};
  const roots = [];

  all.forEach((cat) => {
    map[cat._id.toString()] = { ...cat, children: [] };
  });

  all.forEach((cat) => {
    if (cat.parent) {
      const parentId = cat.parent.toString();
      if (map[parentId]) {
        map[parentId].children.push(map[cat._id.toString()]);
      }
    } else {
      roots.push(map[cat._id.toString()]);
    }
  });

  return roots;
};

/** Get direct children of a category */
export const findChildren = (parentId) =>
  Category.find({ parent: parentId, isActive: true }).sort('sortOrder name');

export const create = (data) => Category.create(data);

export const update = (id, data) =>
  Category.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });

export const remove = (id) => Category.findByIdAndDelete(id);

/** Move children up when deleting a parent category */
export const moveChildrenToGrandparent = (parentId, grandparentId) =>
  Category.updateMany({ parent: parentId }, { parent: grandparentId || null });
