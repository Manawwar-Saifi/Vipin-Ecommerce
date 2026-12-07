import mongoose from 'mongoose';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHOD } from '../../constants/index.js';

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variant: { type: mongoose.Schema.Types.ObjectId, default: null },
    name: { type: String, required: true },        // snapshot
    sku: { type: String, default: '' },
    image: { type: String, default: '' },           // snapshot
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },    // sale price at order time
    regularPrice: { type: Number, default: 0 },     // for showing savings
    totalPrice: { type: Number, required: true },   // unitPrice * quantity
  },
  { _id: false }
);

const addressEmbedSchema = new mongoose.Schema(
  {
    fullName: String,
    phone: String,
    addressLine1: String,
    addressLine2: { type: String, default: '' },
    city: String,
    state: String,
    postalCode: String,
    country: String,
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    note: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: [orderItemSchema],

    shippingAddress: addressEmbedSchema,
    billingAddress: addressEmbedSchema,

    shippingMethod: { type: String, default: 'standard' },
    trackingNumber: { type: String, default: '' },
    trackingUrl: { type: String, default: '' },
    estimatedDelivery: { type: Date, default: null },

    // ── Tracking Events ────────────────────────────────────────────
    // Distinguishes manually-entered tracking from carrier-supplied events.
    // source: 'manual' (admin entered) | 'carrier' (shipping API webhook)
    trackingEvents: [
      {
        status: { type: String, required: true }, // e.g. 'picked_up', 'in_transit', 'out_for_delivery', 'delivered'
        description: { type: String, default: '' },
        timestamp: { type: Date, default: Date.now },
        location: { type: String, default: '' },
        source: {
          type: String,
          enum: ['manual', 'carrier'],
          default: 'manual',
        },
        carrier: { type: String, default: '' },
        trackingId: { type: String, default: '' },
      },
    ],

    // Pricing breakdown
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    shippingCost: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    total: { type: Number, required: true },

    // Payment
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHOD),
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.PENDING,
    },
    paymentId: { type: String, default: '' },
    paidAt: { type: Date, default: null },

    // COD Advance
    codAdvance: {
      amount: { type: Number, default: 0 },
      paid: { type: Boolean, default: false },
      paidAt: { type: Date, default: null },
      paymentId: { type: String, default: '' }, // Razorpay payment ID for advance
    },

    // Coupon
    coupon: {
      code: { type: String, default: '' },
      type: { type: String, default: '' },
      value: { type: Number, default: 0 },
      discountAmount: { type: Number, default: 0 },
    },

    // Status
    orderStatus: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PENDING,
      index: true,
    },
    statusHistory: [statusHistorySchema],

    // Notes
    customerNote: { type: String, default: '' },
    adminNotes: [
      {
        note: String,
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        createdAt: { type: Date, default: Date.now },
      },
    ],

    // Cancellation / Refund
    // Gateway refunds, one entry per attempt (see payment/refund.service.js).
    // refundAmount below = sum of entries that aren't 'failed'.
    refunds: [
      {
        key: { type: String, required: true },        // our idempotency key
        provider: { type: String, default: '' },      // razorpay | stripe
        paymentId: { type: String, default: '' },     // gateway payment refunded
        target: { type: String, enum: ['full', 'cod_advance'], default: 'full' },
        amount: { type: Number, required: true },     // rupees
        amountPaise: { type: Number, required: true },
        status: { type: String, enum: ['pending', 'processed', 'failed'], default: 'pending' },
        gatewayRefundId: { type: String, default: '' },
        reason: { type: String, default: '' },
        error: { type: String, default: '' },
        source: {
          type: String,
          enum: ['cancellation', 'return', 'late_payment', 'manual'],
          default: 'manual',
        },
        initiatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    refundAmount: { type: Number, default: 0 },
    refundReason: { type: String, default: '' },
    refundedAt: { type: Date, default: null },
    cancelReason: { type: String, default: '' },
    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: String, enum: ['customer', 'admin', 'system', ''], default: '' },
  },
  {
    timestamps: true,
    toJSON: { transform(doc, ret) { delete ret.__v; return ret; } },
  }
);

orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1 });

const Order = mongoose.model('Order', orderSchema);

export default Order;
