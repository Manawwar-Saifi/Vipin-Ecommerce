import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as notifService from './notification.service.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const result = await notifService.getMyNotifications(req.user._id, limit);
  res.status(200).json(ApiResponse.ok(result, 'Notifications fetched'));
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await notifService.getUnreadCount(req.user._id);
  res.status(200).json(ApiResponse.ok({ count }, 'Unread count'));
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notif = await notifService.markAsRead(req.params.id, req.user._id);
  res.status(200).json(ApiResponse.ok(notif, 'Marked as read'));
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await notifService.markAllAsRead(req.user._id);
  res.status(200).json(ApiResponse.ok(null, 'All marked as read'));
});

export const remove = asyncHandler(async (req, res) => {
  await notifService.remove(req.params.id, req.user._id);
  res.status(200).json(ApiResponse.ok(null, 'Notification deleted'));
});
