import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as productService from './product.service.js';

// ── List / Search ───────────────────────────────────────────────────

/** Admin: all products including draft/archived */
export const getAll = asyncHandler(async (req, res) => {
  const result = await productService.getAll(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Products fetched'));
});

/** Public: active products only */
export const getActive = asyncHandler(async (req, res) => {
  const result = await productService.getActive(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Products fetched'));
});

export const getFeatured = asyncHandler(async (req, res) => {
  const products = await productService.getFeatured(parseInt(req.query.limit) || 10);
  res.status(200).json(ApiResponse.ok(products, 'Featured products'));
});

export const getNewArrivals = asyncHandler(async (req, res) => {
  const products = await productService.getNewArrivals(parseInt(req.query.limit) || 10);
  res.status(200).json(ApiResponse.ok(products, 'New arrivals'));
});

export const getBestSellers = asyncHandler(async (req, res) => {
  const products = await productService.getBestSellers(parseInt(req.query.limit) || 10);
  res.status(200).json(ApiResponse.ok(products, 'Best sellers'));
});

export const getDeals = asyncHandler(async (req, res) => {
  const products = await productService.getDeals(parseInt(req.query.limit) || 10);
  res.status(200).json(ApiResponse.ok(products, 'Deals'));
});

export const getSuggestions = asyncHandler(async (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 2) {
    return res.status(200).json(ApiResponse.ok([], 'No suggestions'));
  }
  const products = await productService.getSuggestions(q.trim(), parseInt(req.query.limit) || 8);
  res.status(200).json(ApiResponse.ok(products, 'Suggestions fetched'));
});

// ── Single ──────────────────────────────────────────────────────────

export const getById = asyncHandler(async (req, res) => {
  const product = await productService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(product, 'Product fetched'));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const product = await productService.getBySlug(req.params.slug);
  res.status(200).json(ApiResponse.ok(product, 'Product fetched'));
});

export const getRelated = asyncHandler(async (req, res) => {
  const products = await productService.getRelated(
    req.params.id,
    parseInt(req.query.limit) || 8
  );
  res.status(200).json(ApiResponse.ok(products, 'Related products'));
});

// ── CRUD ────────────────────────────────────────────────────────────

export const create = asyncHandler(async (req, res) => {
  const product = await productService.create(req.body);
  res.status(201).json(ApiResponse.created(product, 'Product created'));
});

export const update = asyncHandler(async (req, res) => {
  const product = await productService.update(req.params.id, req.body);
  res.status(200).json(ApiResponse.ok(product, 'Product updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await productService.remove(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Product archived'));
});

export const hardDelete = asyncHandler(async (req, res) => {
  await productService.hardDelete(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Product permanently deleted'));
});

export const toggleFeatured = asyncHandler(async (req, res) => {
  const product = await productService.toggleFeatured(req.params.id);
  res.status(200).json(ApiResponse.ok(product, 'Featured status toggled'));
});

// ── Images ──────────────────────────────────────────────────────────

export const addImages = asyncHandler(async (req, res) => {
  if (!req.files?.length) {
    return res.status(400).json({ success: false, message: 'No images provided' });
  }
  const buffers = req.files.map((f) => f.buffer);
  const product = await productService.addImages(req.params.id, buffers);
  res.status(200).json(ApiResponse.ok(product.images, 'Images uploaded'));
});

export const removeImage = asyncHandler(async (req, res) => {
  const product = await productService.removeImage(req.params.id, req.params.imageId);
  res.status(200).json(ApiResponse.ok(product.images, 'Image removed'));
});

export const reorderImages = asyncHandler(async (req, res) => {
  const product = await productService.reorderImages(req.params.id, req.body.imageIds);
  res.status(200).json(ApiResponse.ok(product.images, 'Images reordered'));
});

// ── Variants ────────────────────────────────────────────────────────

export const addVariant = asyncHandler(async (req, res) => {
  const variant = await productService.addVariant(req.params.id, req.body);
  res.status(201).json(ApiResponse.created(variant, 'Variant added'));
});

export const updateVariant = asyncHandler(async (req, res) => {
  const variant = await productService.updateVariant(
    req.params.id, req.params.variantId, req.body
  );
  res.status(200).json(ApiResponse.ok(variant, 'Variant updated'));
});

export const removeVariant = asyncHandler(async (req, res) => {
  await productService.removeVariant(req.params.id, req.params.variantId);
  res.status(200).json(ApiResponse.ok(null, 'Variant removed'));
});

export const bulkUpdateVariants = asyncHandler(async (req, res) => {
  const product = await productService.bulkUpdateVariants(req.params.id, req.body.variants);
  res.status(200).json(ApiResponse.ok(product.variants, 'Variants updated'));
});
