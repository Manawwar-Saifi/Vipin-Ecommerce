import mongoose from 'mongoose';

const taxSchema = new mongoose.Schema(
  {
    country: { type: String, required: true, trim: true },
    state: { type: String, default: '', trim: true },
    taxRate: { type: Number, required: true, min: 0 },
    taxName: { type: String, default: 'GST' },
    isInclusive: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { transform(doc, ret) { delete ret.__v; return ret; } },
  }
);

taxSchema.index({ country: 1, state: 1 }, { unique: true });

const Tax = mongoose.model('Tax', taxSchema);

export default Tax;
