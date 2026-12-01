import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as activityLogService from './activityLog.service.js';

export const getAll = asyncHandler(async (req, res) => {
  const result = await activityLogService.getAll(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Activity logs fetched'));
});
