import ApiError from '../../utils/ApiError.js';
import generateSlug from '../../utils/generateSlug.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../../config/cloudinary.js';
import { PRODUCT_STATUS } from '../../constants/index.js';
import Product from './product.model.js';
import * as productRepo from './product.repository.js';
import * as relatedService from './relatedProducts.service.js';

// ── List / Search ───────────────────────────────────────────────────

/** All products (admin — includes draft/archived) */
export const getAll = (queryParams) => productRepo.findAll(queryParams);

/** Active products only (public storefront) */
export const getActive = (queryParams) => productRepo.findActive(queryParams);

export const getFeatured = (limit) => productRepo.findFeatured(limit);
export const getNewArrivals = (limit) => productRepo.findNewArrivals(limit);
export const getBestSellers = (limit) => productRepo.findBestSellers(limit);
export const getDeals = (limit) => productRepo.findDeals(limit);

/** Search suggestions — returns matching product names + slugs for autocomplete */
export const getSuggestions = async (query, limit) => {
  return productRepo.findSuggestions(query, limit);
};

// ── Single ──────────────────────────────────────────────────────────

export const getById = async (id) => {
  const product = await productRepo.findById(id);
  if (!product) throw ApiError.notFound('Product not found');
  return product;
};

export const getBySlug = async (slug) => {
  const product = await productRepo.findBySlug(slug);
  if (!product) throw ApiError.notFound('Product not found');
  return product;
};

export const getRelated = (productId, limit) =>
  relatedService.getRelated(productId, limit);

// ── Create ──────────────────────────────────────────────────────────

export const create = async (data) => {
  data.slug = await generateSlug(data.name, data.slug, Product);
  const product = await productRepo.create(data);
  // Re-fetch with populated refs
  return productRepo.findById(product._id);
};

// ── Update ──────────────────────────────────────────────────────────

export const update = async (id, data) => {
  const existing = await productRepo.findById(id);
  if (!existing) throw ApiError.notFound('Product not found');

  if (data.name || data.slug !== undefined) {
    data.slug = await generateSlug(data.name || existing.name, data.slug, Product, id);
  }

  return productRepo.update(id, data);
};

// ── Delete (soft → archived) ────────────────────────────────────────

export const remove = async (id) => {
  const product = await productRepo.findById(id);
  if (!product) throw ApiError.notFound('Product not found');

  // Soft delete — set status to archived
  return productRepo.update(id, { status: PRODUCT_STATUS.ARCHIVED });
};

// ── Hard Delete (admin) ─────────────────────────────────────────────

export const hardDelete = async (id) => {
  const product = await productRepo.findById(id);
  if (!product) throw ApiError.notFound('Product not found');

  // Delete all images from Cloudinary
  for (const img of product.images) {
    if (img.publicId) await deleteFromCloudinary(img.publicId).catch(() => {});
  }
  for (const variant of product.variants) {
    for (const img of variant.images) {
      if (img.publicId) await deleteFromCloudinary(img.publicId).catch(() => {});
    }
  }

  return productRepo.remove(id);
};

// ── Toggle Featured ─────────────────────────────────────────────────

export const toggleFeatured = async (id) => {
  const product = await productRepo.findById(id);
  if (!product) throw ApiError.notFound('Product not found');
  return productRepo.update(id, { isFeatured: !product.isFeatured });
};

// ── Images ──────────────────────────────────────────────────────────

export const addImages = async (id, fileBuffers) => {
  const product = await productRepo.findProductForVariant(id);
  if (!product) throw ApiError.notFound('Product not found');

  const startOrder = product.images.length;

  for (let i = 0; i < fileBuffers.length; i++) {
    const { url, publicId } = await uploadToCloudinary(fileBuffers[i], 'products');
    product.images.push({ url, publicId, alt: '', sortOrder: startOrder + i });
  }

  await productRepo.saveProduct(product);
  return product;
};

export const removeImage = async (productId, imageId) => {
  const product = await productRepo.findProductForVariant(productId);
  if (!product) throw ApiError.notFound('Product not found');

  const image = product.images.id(imageId);
  if (!image) throw ApiError.notFound('Image not found');

  if (image.publicId) {
    await deleteFromCloudinary(image.publicId).catch(() => {});
  }

  product.images.pull(imageId);
  await productRepo.saveProduct(product);
  return product;
};

export const reorderImages = async (productId, imageIds) => {
  const product = await productRepo.findProductForVariant(productId);
  if (!product) throw ApiError.notFound('Product not found');

  imageIds.forEach((imgId, index) => {
    const image = product.images.id(imgId);
    if (image) image.sortOrder = index;
  });

  product.images.sort((a, b) => a.sortOrder - b.sortOrder);
  await productRepo.saveProduct(product);
  return product;
};

// ── Variants ────────────────────────────────────────────────────────

export const addVariant = async (productId, variantData) => {
  const product = await productRepo.findProductForVariant(productId);
  if (!product) throw ApiError.notFound('Product not found');

  product.variants.push(variantData);
  product.hasVariants = true;

  if (product.variantAttributes.length === 0 && variantData.attributes?.length > 0) {
    product.variantAttributes = variantData.attributes.map((a) => a.key);
  }

  await productRepo.saveProduct(product);
  return product.variants[product.variants.length - 1];
};

export const updateVariant = async (productId, variantId, variantData) => {
  const product = await productRepo.findProductForVariant(productId);
  if (!product) throw ApiError.notFound('Product not found');

  const variant = product.variants.id(variantId);
  if (!variant) throw ApiError.notFound('Variant not found');

  Object.assign(variant, variantData);
  await productRepo.saveProduct(product);
  return variant;
};

export const removeVariant = async (productId, variantId) => {
  const product = await productRepo.findProductForVariant(productId);
  if (!product) throw ApiError.notFound('Product not found');

  const variant = product.variants.id(variantId);
  if (!variant) throw ApiError.notFound('Variant not found');

  // Delete variant images from Cloudinary
  for (const img of variant.images) {
    if (img.publicId) await deleteFromCloudinary(img.publicId).catch(() => {});
  }

  product.variants.pull(variantId);
  if (product.variants.length === 0) {
    product.hasVariants = false;
    product.variantAttributes = [];
  }

  await productRepo.saveProduct(product);
  return product;
};

export const bulkUpdateVariants = async (productId, updates) => {
  const product = await productRepo.findProductForVariant(productId);
  if (!product) throw ApiError.notFound('Product not found');

  for (const update of updates) {
    const variant = product.variants.id(update._id);
    if (variant) {
      if (update.regularPrice !== undefined) variant.regularPrice = update.regularPrice;
      if (update.salePrice !== undefined) variant.salePrice = update.salePrice;
      if (update.stock !== undefined) variant.stock = update.stock;
      if (update.isActive !== undefined) variant.isActive = update.isActive;
    }
  }

  await productRepo.saveProduct(product);
  return product;
};
