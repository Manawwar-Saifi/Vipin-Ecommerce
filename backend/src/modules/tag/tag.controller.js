import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as tagService from './tag.service.js';

export const getAll = asyncHandler(async (req, res) => {
  const result = await tagService.getAll(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Tags fetched'));
});

export const getById = asyncHandler(async (req, res) => {
  const tag = await tagService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(tag, 'Tag fetched'));
});

export const create = asyncHandler(async (req, res) => {
  const tag = await tagService.create(req.body);
  res.status(201).json(ApiResponse.created(tag, 'Tag created'));
});

export const update = asyncHandler(async (req, res) => {
  const tag = await tagService.update(req.params.id, req.body);
  res.status(200).json(ApiResponse.ok(tag, 'Tag updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await tagService.remove(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Tag deleted'));
});
