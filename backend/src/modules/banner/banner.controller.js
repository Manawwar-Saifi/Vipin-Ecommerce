import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as bannerService from './banner.service.js';

export const getActive = asyncHandler(async (req, res) => {
  const banners = await bannerService.getActive(req.query.position);
  res.status(200).json(ApiResponse.ok(banners, 'Banners fetched'));
});

export const getAll = asyncHandler(async (req, res) => {
  const banners = await bannerService.getAll();
  res.status(200).json(ApiResponse.ok(banners, 'All banners fetched'));
});

export const getById = asyncHandler(async (req, res) => {
  const banner = await bannerService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(banner, 'Banner fetched'));
});

export const create = asyncHandler(async (req, res) => {
  const banner = await bannerService.create(req.body, req.file?.buffer);
  res.status(201).json(ApiResponse.created(banner, 'Banner created'));
});

export const update = asyncHandler(async (req, res) => {
  const banner = await bannerService.update(req.params.id, req.body, req.file?.buffer);
  res.status(200).json(ApiResponse.ok(banner, 'Banner updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await bannerService.remove(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Banner deleted'));
});
