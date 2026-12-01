import mongoose from 'mongoose';
import { NOTIFICATION_TYPE } from '../../constants/index.js';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPE),
      required: true,
    },
    title: { type: String, required: true, maxlength: 200 },
    message: { type: String, required: true, maxlength: 1000 },
    isRead: { type: Boolean, default: false, index: true },
    metadata: {
      orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
      link: { type: String, default: '' },
    },
  },
  {
    timestamps: true,
    toJSON: { transform(doc, ret) { delete ret.__v; return ret; } },
  }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
