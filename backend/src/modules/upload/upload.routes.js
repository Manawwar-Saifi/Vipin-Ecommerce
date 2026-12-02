import { Router } from 'express';
import auth from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import { ROLES } from '../../constants/index.js';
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
/** Check the file's magic bytes — the client-supplied MIME type can be faked. */
function looksLikeImage(buf) {
  if (!buf || buf.length < 12) return false;
  const hex = buf.subarray(0, 12).toString('hex');
  return (
    hex.startsWith('ffd8ff') ||                                   // JPEG
    hex.startsWith('89504e470d0a1a0a') ||                         // PNG
    hex.startsWith('474946383761') || hex.startsWith('474946383961') || // GIF87a/89a
    (hex.startsWith('52494646') && buf.subarray(8, 12).toString('ascii') === 'WEBP') // WEBP
  );
}

router.post(
  '/image',
  auth,
  // Staff only — customers have no reason to push files to our Cloudinary
  authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SUB_ADMIN, ROLES.EDITOR, ROLES.VENDOR),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw ApiError.badRequest('No file uploaded');
    if (!looksLikeImage(req.file.buffer)) {
      throw ApiError.badRequest('File is not a valid JPEG, PNG, GIF or WEBP image');
    }
    // Folder name is client-supplied: allow only a simple slug
    const requested = String(req.query.folder || 'uploads');
    const folder = /^[a-z0-9_-]{1,40}$/i.test(requested) ? requested : 'uploads';
    const result = await uploadToCloudinary(req.file.buffer, `budswiser/${folder}`);
    res.status(200).json(ApiResponse.ok(result, 'Image uploaded'));
  })
);

export default router;
