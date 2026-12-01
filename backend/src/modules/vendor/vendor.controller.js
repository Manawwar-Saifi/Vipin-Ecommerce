import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as vendorService from './vendor.service.js';

export const apply = asyncHandler(async (req, res) => {
  const vendor = await vendorService.apply(req.user._id, req.body);
  res.status(201).json(ApiResponse.created(vendor, 'Vendor application submitted'));
});

export const getMyProfile = asyncHandler(async (req, res) => {
  const vendor = await vendorService.getMyVendorProfile(req.user._id);
  res.status(200).json(ApiResponse.ok(vendor, 'Vendor profile fetched'));
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const vendor = await vendorService.updateMyProfile(req.user._id, req.body);
  res.status(200).json(ApiResponse.ok(vendor, 'Vendor profile updated'));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const vendor = await vendorService.getBySlug(req.params.slug);
  res.status(200).json(ApiResponse.ok(vendor, 'Vendor store fetched'));
});

// Admin
export const getAll = asyncHandler(async (req, res) => {
  const result = await vendorService.getAll(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Vendors fetched'));
});

export const getById = asyncHandler(async (req, res) => {
  const vendor = await vendorService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(vendor, 'Vendor fetched'));
});

export const adminUpdate = asyncHandler(async (req, res) => {
  const vendor = await vendorService.adminUpdate(req.params.id, req.body);
  res.status(200).json(ApiResponse.ok(vendor, 'Vendor updated'));
});
