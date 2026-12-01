import mongoose from 'mongoose';

const ruleSchema = new mongoose.Schema(
  {
    field: { type: String, required: true },     // e.g. 'category', 'tags', 'salePrice', 'brand'
    operator: { type: String, required: true },  // e.g. 'equals', 'contains', 'lt', 'gt', 'in'
    value: { type: mongoose.Schema.Types.Mixed }, // any value to compare against
  },
  { _id: false }
);

const collectionSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 200 },
    slug: { type: String, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, default: '', maxlength: 500 },
    image: { type: String, default: '' },
    type: { type: String, enum: ['manual', 'auto'], default: 'manual' },
    products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],  // for manual collections
    rules: [ruleSchema],  // for auto collections
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { transform(doc, ret) { delete ret.__v; return ret; } } }
);

const Collection = mongoose.model('Collection', collectionSchema);
export default Collection;
