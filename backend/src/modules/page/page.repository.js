import Page from './page.model.js';

export const findAll = () => Page.find().sort('sortOrder');
export const findPublished = () => Page.find({ isPublished: true }).sort('sortOrder');
export const findById = (id) => Page.findById(id);
// Public lookup — unpublished (draft) pages must not be reachable by slug
export const findBySlug = (slug) => Page.findOne({ slug, isPublished: true });
export const create = (data) => Page.create(data);
export const update = (id, data) => Page.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true });
export const remove = (id) => Page.findByIdAndDelete(id);
