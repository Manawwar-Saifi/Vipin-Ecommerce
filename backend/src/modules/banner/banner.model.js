import mongoose from 'mongoose';
import { BANNER_POSITION } from '../../constants/index.js';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 200 },
    image: { type: String, default: '' },
    publicId: { type: String, default: '' },
    link: { type: String, default: '' },
    position: { type: String, enum: Object.values(BANNER_POSITION), required: true, index: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { transform(doc, ret) { delete ret.__v; return ret; } } }
);

const Banner = mongoose.model('Banner', bannerSchema);
export default Banner;
