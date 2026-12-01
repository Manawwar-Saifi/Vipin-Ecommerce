import mongoose from 'mongoose';
import { SHIPPING_CLASS } from '../../constants/index.js';

const shippingSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Shipping method name is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: Object.values(SHIPPING_CLASS),
      required: true,
      unique: true,
    },
    description: { type: String, default: '' },
    baseRate: { type: Number, required: true, min: 0 },
    perKgRate: { type: Number, default: 0, min: 0 },
    freeAbove: { type: Number, default: 0, min: 0 },
    estimatedDays: {
      min: { type: Number, default: 3 },
      max: { type: Number, default: 7 },
    },
    isActive: { type: Boolean, default: true },
    zones: [
      {
        countries: [{ type: String }],
        additionalRate: { type: Number, default: 0 },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { transform(doc, ret) { delete ret.__v; return ret; } },
  }
);

const Shipping = mongoose.model('Shipping', shippingSchema);

export default Shipping;
