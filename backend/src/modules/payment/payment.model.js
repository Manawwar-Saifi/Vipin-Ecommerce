import mongoose from 'mongoose';
import { PAYMENT_METHOD, PAYMENT_STATUS } from '../../constants/index.js';

const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    method: { type: String, enum: Object.values(PAYMENT_METHOD), required: true },
    status: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.PENDING },
    paymentId: { type: String, default: '' },    // provider transaction ID
    refundId: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }, // raw provider response
  },
  {
    timestamps: true,
    toJSON: { transform(doc, ret) { delete ret.__v; return ret; } },
  }
);

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
