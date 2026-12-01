import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as service from './integration.service.js';

export const list = asyncHandler(async (req, res) => {
  const items = await service.list();
  res.status(200).json(ApiResponse.ok(items, 'Integrations fetched'));
});

export const getOne = asyncHandler(async (req, res) => {
  const item = await service.get(req.params.providerId);
  res.status(200).json(ApiResponse.ok(item, 'Integration fetched'));
});

export const save = asyncHandler(async (req, res) => {
  const updated = await service.save(req.params.providerId, req.body, req.user?._id);
  res.status(200).json(ApiResponse.ok(updated, 'Integration saved'));
});

export const test = asyncHandler(async (req, res) => {
  const result = await service.test(req.params.providerId, req.body?.creds || null);
  res.status(200).json(ApiResponse.ok(result, 'Test complete'));
});
