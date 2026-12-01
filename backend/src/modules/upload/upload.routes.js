import { Router } from 'express';
import auth from '../../middleware/auth.js';
import upload from '../../middleware/upload.js';
import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import ApiError from '../../utils/ApiError.js';
import { uploadToCloudinary } from '../../config/cloudinary.js';

const router = Router();

/**
 * Generic image upload — used by admin forms that need to attach an image
 * before the parent record exists (e.g. product variants, banners, etc.).
 *
 * POST /api/v1/uploads/image
 *   multipart/form-data: file=<image>
 *   query: ?folder=variants  (optional, defaults to "uploads")
 *
 * Returns: { url, publicId }
 */
router.post(
  '/image',
  auth,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw ApiError.badRequest('No file uploaded');
    const folder = req.query.folder || 'uploads';
    const result = await uploadToCloudinary(req.file.buffer, `budswiser/${folder}`);
    res.status(200).json(ApiResponse.ok(result, 'Image uploaded'));
  })
);

export default router;
