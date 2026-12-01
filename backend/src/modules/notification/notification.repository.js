import Notification from './notification.model.js';

export const findByUser = (userId, limit = 20) =>
  Notification.find({ user: userId }).sort('-createdAt').limit(limit);

export const countUnread = (userId) =>
  Notification.countDocuments({ user: userId, isRead: false });

export const findById = (id) => Notification.findById(id);

export const create = (data) => Notification.create(data);

export const markAsRead = (id) =>
  Notification.findByIdAndUpdate(id, { isRead: true }, { returnDocument: 'after' });

export const markAllAsRead = (userId) =>
  Notification.updateMany({ user: userId, isRead: false }, { isRead: true });

export const remove = (id) => Notification.findByIdAndDelete(id);
