import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as returnService from './return.service.js';

export const requestReturn = asyncHandler(async (req, res) => {
  const ret = await returnService.requestReturn(req.user._id, req.body);
  res.status(201).json(ApiResponse.created(ret, 'Return request submitted'));
});

export const getMyReturns = asyncHandler(async (req, res) => {
  const returns = await returnService.getMyReturns(req.user._id);
  res.status(200).json(ApiResponse.ok(returns, 'My returns fetched'));
});

export const getAll = asyncHandler(async (req, res) => {
  const result = await returnService.getAll(req.query);
  res.status(200).json(ApiResponse.ok(result, 'All returns fetched'));
});

export const getById = asyncHandler(async (req, res) => {
  const ret = await returnService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(ret, 'Return fetched'));
});

export const updateStatus = asyncHandler(async (req, res) => {
  const ret = await returnService.updateStatus(req.params.id, req.body, req.user._id);
  res.status(200).json(ApiResponse.ok(ret, 'Return status updated'));
});
