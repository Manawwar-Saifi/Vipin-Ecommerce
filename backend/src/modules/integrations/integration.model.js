import mongoose from 'mongoose';

/**
 * Integration — one document per provider (Cloudinary, SMTP, Stripe, ...).
 *
 * `encryptedCreds` holds the AES-256-GCM encrypted payload as produced by
 * `src/integrations/encryption.js` — shape { iv, tag, ct, keyVersion }.
 * The plaintext secrets NEVER hit this schema.
 */

const encryptedCredsSchema = new mongoose.Schema(
  {
    iv: { type: String, required: true },
    tag: { type: String, required: true },
    ct: { type: String, required: true },
    keyVersion: { type: Number, default: 1 },
  },
  { _id: false }
);

const integrationSchema = new mongoose.Schema(
  {
    providerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      lowercase: true,
    },
    enabled: { type: Boolean, default: true },
    encryptedCreds: { type: encryptedCredsSchema, required: true },
    lastTestedAt: { type: Date, default: null },
    lastTestStatus: {
      type: String,
      enum: ['ok', 'failed', null],
      default: null,
    },
    lastTestMessage: { type: String, default: '' },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        // Never expose encrypted payload via JSON
        delete ret.encryptedCreds;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Integration = mongoose.model('Integration', integrationSchema);

export default Integration;
