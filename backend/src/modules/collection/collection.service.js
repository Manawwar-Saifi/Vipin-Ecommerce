import ApiError from '../../utils/ApiError.js';
import generateSlug from '../../utils/generateSlug.js';
import Product from '../product/product.model.js';
import Collection from './collection.model.js';
import * as collectionRepo from './collection.repository.js';

export const getAll = () => collectionRepo.findAll();
export const getActive = () => collectionRepo.findActive();

export const getById = async (id) => {
  const col = await collectionRepo.findById(id);
  if (!col) throw ApiError.notFound('Collection not found');
  return col;
};

export const getBySlug = async (slug) => {
  const col = await collectionRepo.findBySlug(slug);
  if (!col) throw ApiError.notFound('Collection not found');
  return col;
};

export const create = async (data, imageBuffer) => {
  data.slug = await generateSlug(data.name, data.slug, Collection);
  return collectionRepo.create(data);
};

export const update = async (id, data) => {
  const col = await collectionRepo.findById(id);
  if (!col) throw ApiError.notFound('Collection not found');
  if (data.name || data.slug !== undefined) {
    data.slug = await generateSlug(data.name || col.name, data.slug, Collection, id);
  }
  return collectionRepo.update(id, data);
};

export const remove = async (id) => {
  const col = await collectionRepo.findById(id);
  if (!col) throw ApiError.notFound('Collection not found');
  return collectionRepo.remove(id);
};

// ── Manual: add/remove product ──────────────────────────────────────
export const addProduct = async (collectionId, productId) => {
  const col = await collectionRepo.findById(collectionId);
  if (!col) throw ApiError.notFound('Collection not found');
  if (col.type !== 'manual') throw ApiError.badRequest('Can only add products to manual collections');
  if (col.products.some((p) => p._id?.toString() === productId || p.toString() === productId)) {
    throw ApiError.badRequest('Product already in collection');
  }
  col.products.push(productId);
  await collectionRepo.save(col);
  return collectionRepo.findById(collectionId);
};

export const removeProduct = async (collectionId, productId) => {
  const col = await collectionRepo.findById(collectionId);
  if (!col) throw ApiError.notFound('Collection not found');
  col.products = col.products.filter(
    (p) => (p._id?.toString() || p.toString()) !== productId
  );
  await collectionRepo.save(col);
  return collectionRepo.findById(collectionId);
};

// ── Auto: sync products based on rules ──────────────────────────────
/**
 * Build a MongoDB query from collection rules and populate products.
 * Rules example: [{ field: 'category', operator: 'equals', value: 'categoryId' }]
 */
export const syncAutoCollection = async (collectionId) => {
  const col = await collectionRepo.findById(collectionId);
  if (!col) throw ApiError.notFound('Collection not found');
  if (col.type !== 'auto') throw ApiError.badRequest('Can only sync auto collections');

  const filter = { status: 'active' };

  for (const rule of col.rules) {
    switch (rule.operator) {
      case 'equals': filter[rule.field] = rule.value; break;
      case 'notEquals': filter[rule.field] = { $ne: rule.value }; break;
      case 'contains': filter[rule.field] = { $regex: rule.value, $options: 'i' }; break;
      case 'in': filter[rule.field] = { $in: Array.isArray(rule.value) ? rule.value : [rule.value] }; break;
      case 'gt': filter[rule.field] = { $gt: rule.value }; break;
      case 'gte': filter[rule.field] = { $gte: rule.value }; break;
      case 'lt': filter[rule.field] = { $lt: rule.value }; break;
      case 'lte': filter[rule.field] = { $lte: rule.value }; break;
    }
  }

  const products = await Product.find(filter).select('_id');
  col.products = products.map((p) => p._id);
  await collectionRepo.save(col);
  return collectionRepo.findById(collectionId);
};
