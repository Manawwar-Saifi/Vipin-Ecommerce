import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as settingsService from './settings.service.js';

export const get = asyncHandler(async (req, res) => {
  const settings = await settingsService.get();
  res.status(200).json(ApiResponse.ok(settings, 'Settings fetched'));
});

export const update = asyncHandler(async (req, res) => {
  const settings = await settingsService.update(req.body);
  res.status(200).json(ApiResponse.ok(settings, 'Settings updated'));
});
