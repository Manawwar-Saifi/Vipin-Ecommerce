import mongoose from 'mongoose';
import { PRODUCT_STATUS, PRODUCT_TYPE, DISCOUNT_TYPE, STOCK } from '../../constants/index.js';

/**
 * Product schema — the core of the e-commerce system.
 *
 * Supports: simple/variable/digital/grouped products,
 * variants with independent pricing/stock/images,
 * Shopify-like pricing (regular/sale/cost), ratings, SEO.
 */

// ── Image sub-schema ────────────────────────────────────────────────
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: true }
);

// ── Variant attribute sub-schema ────────────────────────────────────
const attributeSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    value: { type: String, required: true },
  },
  { _id: false }
);

// ── Variant sub-schema ──────────────────────────────────────────────
const variantSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    sku: { type: String, default: '' },
    barcode: { type: String, default: '' },
    attributes: [attributeSchema],
    regularPrice: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, default: null, min: 0 },
    costPrice: { type: Number, default: null, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: STOCK.LOW_THRESHOLD },
    images: [imageSchema],
    weight: { type: Number, default: 0 },
    dimensions: {
      length: { type: Number, default: 0 },
      width: { type: Number, default: 0 },
      height: { type: Number, default: 0 },
    },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: true }
);

// Auto-generate variant name from attributes
variantSchema.pre('validate', function () {
  if (this.attributes?.length > 0 && !this.name) {
    this.name = this.attributes.map((a) => a.value).join(' / ');
  }
});

// ── Discount sub-schema ─────────────────────────────────────────────
const discountSchema = new mongoose.Schema(
  {
    type: { type: String, enum: Object.values(DISCOUNT_TYPE), default: DISCOUNT_TYPE.PERCENTAGE },
    value: { type: Number, default: 0, min: 0 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
  },
  { _id: false }
);

// ── Rating sub-schema ───────────────────────────────────────────────
const ratingSchema = new mongoose.Schema(
  {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 },
    distribution: {
      1: { type: Number, default: 0 },
      2: { type: Number, default: 0 },
      3: { type: Number, default: 0 },
      4: { type: Number, default: 0 },
      5: { type: Number, default: 0 },
    },
  },
  { _id: false }
);

// ── Product schema ──────────────────────────────────────────────────
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: { type: String, default: '' },
    shortDescription: {
      type: String,
      default: '',
      maxlength: [500, 'Short description cannot exceed 500 characters'],
    },

    // ── Pricing ───────────────────────────────────────────────────
    regularPrice: { type: Number, required: [true, 'Price is required'], min: 0 },
    salePrice: { type: Number, default: null, min: 0 },
    costPrice: { type: Number, default: null, min: 0 },
    discount: { type: discountSchema, default: () => ({}) },
    taxable: { type: Boolean, default: true },
    taxClass: { type: String, default: 'standard' },

    // ── Media ─────────────────────────────────────────────────────
    images: [imageSchema],

    // ── Organization ──────────────────────────────────────────────
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', index: true },
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', index: true },
    tags: [{ type: String, trim: true }],
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // ── Inventory ─────────────────────────────────────────────────
    sku: { type: String, default: '', trim: true, index: true },
    barcode: { type: String, default: '' },
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: STOCK.LOW_THRESHOLD },
    trackInventory: { type: Boolean, default: true },
    allowBackorder: { type: Boolean, default: false },

    // ── Shipping ──────────────────────────────────────────────────
    isPhysical: { type: Boolean, default: true },
    weight: { type: Number, default: 0 },
    weightUnit: { type: String, enum: ['kg', 'g', 'lb', 'oz'], default: 'kg' },
    dimensions: {
      length: { type: Number, default: 0 },
      width: { type: Number, default: 0 },
      height: { type: Number, default: 0 },
      unit: { type: String, enum: ['cm', 'in'], default: 'cm' },
    },
    shippingClass: { type: String, default: 'standard' },

    // ── Variants ──────────────────────────────────────────────────
    hasVariants: { type: Boolean, default: false },
    variantAttributes: [{ type: String }],
    variants: [variantSchema],

    // ── SEO ───────────────────────────────────────────────────────
    metaTitle: { type: String, default: '', maxlength: 70 },
    metaDescription: { type: String, default: '', maxlength: 160 },
    metaKeywords: [{ type: String }],

    // ── Status ────────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(PRODUCT_STATUS),
      default: PRODUCT_STATUS.DRAFT,
      index: true,
    },
    publishedAt: { type: Date, default: null },
    isFeatured: { type: Boolean, default: false, index: true },

    // ── Ratings ───────────────────────────────────────────────────
    ratings: { type: ratingSchema, default: () => ({}) },

    // ── Type ──────────────────────────────────────────────────────
    type: {
      type: String,
      enum: Object.values(PRODUCT_TYPE),
      default: PRODUCT_TYPE.SIMPLE,
    },

    // ── Digital product ───────────────────────────────────────────
    downloadable: {
      fileUrl: { type: String, default: '' },
      downloadLimit: { type: Number, default: -1 },
      downloadExpiry: { type: Number, default: 0 },
    },

    // ── Stats ─────────────────────────────────────────────────────
    soldCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// ── Indexes ─────────────────────────────────────────────────────────
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ category: 1, status: 1, salePrice: 1 });
productSchema.index({ tags: 1 });
productSchema.index({ 'ratings.average': -1 });
productSchema.index({ soldCount: -1 });
productSchema.index({ createdAt: -1 });

// ── Virtuals ────────────────────────────────────────────────────────
productSchema.virtual('effectivePrice').get(function () {
  return this.salePrice ?? this.regularPrice;
});

productSchema.virtual('discountPercentage').get(function () {
  if (!this.salePrice || this.salePrice >= this.regularPrice) return 0;
  return Math.round(((this.regularPrice - this.salePrice) / this.regularPrice) * 100);
});

productSchema.virtual('inStock').get(function () {
  if (!this.trackInventory) return true;
  if (this.hasVariants) return this.variants.some((v) => v.isActive && v.stock > 0);
  return this.stock > 0 || this.allowBackorder;
});

// Auto-set publishedAt when status changes to active
productSchema.pre('save', function () {
  if (this.isModified('status') && this.status === PRODUCT_STATUS.ACTIVE && !this.publishedAt) {
    this.publishedAt = new Date();
  }
});

const Product = mongoose.model('Product', productSchema);

export default Product;
