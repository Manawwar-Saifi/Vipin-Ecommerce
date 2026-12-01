import mongoose from 'mongoose';

/**
 * Settings schema — singleton document (one doc in collection).
 * Uses findOneAndUpdate with upsert to ensure only one exists.
 */

const settingsSchema = new mongoose.Schema(
  {
    storeName: { type: String, default: 'BudsWiser' },
    storeEmail: { type: String, default: '' },
    storePhone: { type: String, default: '' },
    storeLogo: { type: String, default: '' },
    currency: { type: String, default: 'INR' },
    currencySymbol: { type: String, default: '₹' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    defaultTaxRate: { type: Number, default: 18 },
    freeShippingThreshold: { type: Number, default: 0 },
    maintenanceMode: { type: Boolean, default: false },
    socialLinks: {
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' },
      twitter: { type: String, default: '' },
      youtube: { type: String, default: '' },
    },
    seoDefaults: {
      metaTitle: { type: String, default: '' },
      metaDescription: { type: String, default: '' },
    },
    footerText: { type: String, default: '' },
    contactAddress: { type: String, default: '' },
    // ── COD Advance ─────────────────────────────────────────
    codAdvanceEnabled: { type: Boolean, default: false },
    codAdvanceAmount: { type: Number, default: 100, min: 0 },
  },
  { timestamps: true, toJSON: { transform(doc, ret) { delete ret.__v; return ret; } } }
);

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
