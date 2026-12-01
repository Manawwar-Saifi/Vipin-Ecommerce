import mongoose from 'mongoose';

/**
 * Analytics snapshot model — optional daily cache.
 * Most analytics are computed live via aggregation pipelines,
 * but daily snapshots can be stored here for performance.
 */

const analyticsSnapshotSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, unique: true, index: true },
    totalRevenue: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    totalCustomers: { type: Number, default: 0 },
    avgOrderValue: { type: Number, default: 0 },
    newCustomers: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { transform(doc, ret) { delete ret.__v; return ret; } } }
);

const AnalyticsSnapshot = mongoose.model('AnalyticsSnapshot', analyticsSnapshotSchema);
export default AnalyticsSnapshot;
