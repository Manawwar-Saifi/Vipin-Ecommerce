import Collection from './collection.model.js';

const POPULATE = { path: 'products', select: 'name slug images regularPrice salePrice ratings status' };

export const findAll = () => Collection.find().sort('sortOrder');
export const findActive = () => Collection.find({ isActive: true }).populate(POPULATE).sort('sortOrder');
export const findById = (id) => Collection.findById(id).populate(POPULATE);
export const findBySlug = (slug) => Collection.findOne({ slug }).populate(POPULATE);
export const create = (data) => Collection.create(data);
export const update = (id, data) => Collection.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }).populate(POPULATE);
export const remove = (id) => Collection.findByIdAndDelete(id);
export const save = (collection) => collection.save();
