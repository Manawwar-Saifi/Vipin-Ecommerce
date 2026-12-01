import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    storeName: { type: String, required: [true, 'Store name is required'], trim: true, maxlength: 200 },
    storeSlug: { type: String, unique: true, lowercase: true, trim: true, index: true },
    logo: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 1000 },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
      index: true,
    },
    bankDetails: {
      accountHolder: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      bankName: { type: String, default: '' },
    },
    commissionPercentage: { type: Number, default: 10, min: 0, max: 100 },
    totalEarnings: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
  },
  { timestamps: true, toJSON: { transform(doc, ret) { delete ret.__v; return ret; } } }
);

const Vendor = mongoose.model('Vendor', vendorSchema);
export default Vendor;
