import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as brandService from './brand.service.js';

export const getAll = asyncHandler(async (req, res) => {
  const result = await brandService.getAll(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Brands fetched'));
});

export const getById = asyncHandler(async (req, res) => {
  const brand = await brandService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(brand, 'Brand fetched'));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const brand = await brandService.getBySlug(req.params.slug);
  res.status(200).json(ApiResponse.ok(brand, 'Brand fetched'));
});

export const create = asyncHandler(async (req, res) => {
  const logoBuffer = req.file?.buffer || null;
  const brand = await brandService.create(req.body, logoBuffer);
  res.status(201).json(ApiResponse.created(brand, 'Brand created'));
});

export const update = asyncHandler(async (req, res) => {
  const logoBuffer = req.file?.buffer || null;
  const brand = await brandService.update(req.params.id, req.body, logoBuffer);
  res.status(200).json(ApiResponse.ok(brand, 'Brand updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await brandService.remove(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Brand deleted'));
});
