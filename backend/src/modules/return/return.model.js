import mongoose from 'mongoose';
import { RETURN_STATUS } from '../../constants/index.js';

const returnSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        variant: { type: mongoose.Schema.Types.ObjectId, default: null },
        quantity: { type: Number, required: true, min: 1 },
        reason: { type: String, default: '' },
      },
    ],
    reason: { type: String, required: [true, 'Return reason is required'], maxlength: 1000 },
    status: {
      type: String,
      enum: Object.values(RETURN_STATUS),
      default: RETURN_STATUS.REQUESTED,
      index: true,
    },
    refundAmount: { type: Number, default: 0 },
    refundMethod: { type: String, default: 'original_payment' },
    images: [{ type: String }],
    adminNotes: [
      {
        note: String,
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    statusHistory: [
      {
        status: String,
        timestamp: { type: Date, default: Date.now },
        note: { type: String, default: '' },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { transform(doc, ret) { delete ret.__v; return ret; } },
  }
);

const Return = mongoose.model('Return', returnSchema);

export default Return;
