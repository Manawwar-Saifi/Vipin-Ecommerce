import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as collectionService from './collection.service.js';

export const getActive = asyncHandler(async (req, res) => {
  const collections = await collectionService.getActive();
  res.status(200).json(ApiResponse.ok(collections, 'Collections fetched'));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const col = await collectionService.getBySlug(req.params.slug);
  res.status(200).json(ApiResponse.ok(col, 'Collection fetched'));
});

export const getAll = asyncHandler(async (req, res) => {
  const collections = await collectionService.getAll();
  res.status(200).json(ApiResponse.ok(collections, 'All collections'));
});

export const getById = asyncHandler(async (req, res) => {
  const col = await collectionService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(col, 'Collection fetched'));
});

export const create = asyncHandler(async (req, res) => {
  const col = await collectionService.create(req.body);
  res.status(201).json(ApiResponse.created(col, 'Collection created'));
});

export const update = asyncHandler(async (req, res) => {
  const col = await collectionService.update(req.params.id, req.body);
  res.status(200).json(ApiResponse.ok(col, 'Collection updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await collectionService.remove(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Collection deleted'));
});

export const addProduct = asyncHandler(async (req, res) => {
  const col = await collectionService.addProduct(req.params.id, req.body.product);
  res.status(200).json(ApiResponse.ok(col, 'Product added to collection'));
});

export const removeProduct = asyncHandler(async (req, res) => {
  const col = await collectionService.removeProduct(req.params.id, req.params.productId);
  res.status(200).json(ApiResponse.ok(col, 'Product removed from collection'));
});

export const syncAuto = asyncHandler(async (req, res) => {
  const col = await collectionService.syncAutoCollection(req.params.id);
  res.status(200).json(ApiResponse.ok(col, 'Auto collection synced'));
});
