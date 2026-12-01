import mongoose from 'mongoose';

/**
 * Report schema — tracks generated reports for audit/history.
 */
const reportSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['orders', 'products', 'customers', 'coupons', 'inventory', 'sales'],
      required: true,
      index: true,
    },
    format: {
      type: String,
      enum: ['csv', 'json'],
      default: 'csv',
    },
    filters: { type: mongoose.Schema.Types.Mixed, default: {} },
    rowCount: { type: Number, default: 0 },
    fileUrl: { type: String, default: '' },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true, toJSON: { transform(doc, ret) { delete ret.__v; return ret; } } }
);

const Report = mongoose.model('Report', reportSchema);
export default Report;
