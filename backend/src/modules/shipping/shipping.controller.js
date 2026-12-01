import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as shippingService from './shipping.service.js';

export const getAll = asyncHandler(async (req, res) => {
  const methods = await shippingService.getAll();
  res.status(200).json(ApiResponse.ok(methods, 'Shipping methods fetched'));
});

export const getActive = asyncHandler(async (req, res) => {
  const methods = await shippingService.getActive();
  res.status(200).json(ApiResponse.ok(methods, 'Active shipping methods'));
});

export const getById = asyncHandler(async (req, res) => {
  const method = await shippingService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(method, 'Shipping method fetched'));
});

export const create = asyncHandler(async (req, res) => {
  const method = await shippingService.create(req.body);
  res.status(201).json(ApiResponse.created(method, 'Shipping method created'));
});

export const update = asyncHandler(async (req, res) => {
  const method = await shippingService.update(req.params.id, req.body);
  res.status(200).json(ApiResponse.ok(method, 'Shipping method updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await shippingService.remove(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Shipping method deleted'));
});
