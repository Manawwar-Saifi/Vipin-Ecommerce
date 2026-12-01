import multer from 'multer';
import ApiError from '../utils/ApiError.js';
import { UPLOAD } from '../constants/index.js';

/**
 * Multer file upload middleware.
 *
 * Uses memory storage (files stored as buffers in memory)
 * which are then uploaded to Cloudinary in the controller/service.
 *
 * Usage:
 *   import upload from '../middleware/upload.js';
 *
 *   // Single file (e.g. avatar)
 *   router.put('/avatar', auth, upload.single('avatar'), updateAvatar);
 *
 *   // Multiple files (e.g. product images, max 10)
 *   router.post('/products', auth, upload.array('images', 10), createProduct);
 *
 *   // Multiple named fields
 *   router.post('/products', auth, upload.fields([
 *     { name: 'thumbnail', maxCount: 1 },
 *     { name: 'gallery', maxCount: 10 },
 *   ]), createProduct);
 */

// ── Storage: memory (buffer) ────────────────────────────────────────
const storage = multer.memoryStorage();

// ── File filter: only images ────────────────────────────────────────
function fileFilter(req, file, cb) {
  if (UPLOAD.ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      ApiError.badRequest(
        `Invalid file type: ${file.mimetype}. Allowed: ${UPLOAD.ALLOWED_TYPES.join(', ')}`
      ),
      false
    );
  }
}

// ── Create Multer instance ──────────────────────────────────────────
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: UPLOAD.MAX_FILE_SIZE,
    files: UPLOAD.MAX_FILES,
  },
});

export default upload;
