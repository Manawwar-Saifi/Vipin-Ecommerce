import ApiError from '../../utils/ApiError.js';
import * as notifRepo from './notification.repository.js';

/**
 * Notification service — create and manage user notifications.
 *
 * Called by other services (order, review, return) to push notifications.
 * Currently REST polling. Socket.io can be added via gateway.js later.
 */

// ── Create notification (called internally by other services) ───────
export const create = async ({ userId, type, title, message, metadata = {} }) => {
  return notifRepo.create({
    user: userId,
    type,
    title,
    message,
    metadata,
  });
};

// ── Batch create (same notification to multiple users) ──────────────
export const createBulk = async (userIds, { type, title, message, metadata = {} }) => {
  const notifications = userIds.map((userId) => ({
    user: userId,
    type,
    title,
    message,
    metadata,
  }));
  return notifRepo.create(notifications); // Mongoose create accepts array
};

// ── Get user's notifications ────────────────────────────────────────
export const getMyNotifications = async (userId, limit) => {
  const [notifications, unreadCount] = await Promise.all([
    notifRepo.findByUser(userId, limit),
    notifRepo.countUnread(userId),
  ]);
  return { notifications, unreadCount };
};

// ── Get unread count ────────────────────────────────────────────────
export const getUnreadCount = (userId) => notifRepo.countUnread(userId);

// ── Mark as read ────────────────────────────────────────────────────
export const markAsRead = async (notifId, userId) => {
  const notif = await notifRepo.findById(notifId);
  if (!notif) throw ApiError.notFound('Notification not found');
  if (notif.user.toString() !== userId.toString()) {
    throw ApiError.forbidden('Not your notification');
  }
  return notifRepo.markAsRead(notifId);
};

// ── Mark all as read ────────────────────────────────────────────────
export const markAllAsRead = (userId) => notifRepo.markAllAsRead(userId);

// ── Delete ──────────────────────────────────────────────────────────
export const remove = async (notifId, userId) => {
  const notif = await notifRepo.findById(notifId);
  if (!notif) throw ApiError.notFound('Notification not found');
  if (notif.user.toString() !== userId.toString()) {
    throw ApiError.forbidden('Not your notification');
  }
  return notifRepo.remove(notifId);
};
