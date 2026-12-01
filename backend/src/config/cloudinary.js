import { v2 as cloudinary } from 'cloudinary';
import ApiError from '../utils/ApiError.js';
import { getClient } from '../integrations/resolver.js';

/**
 * Cloudinary — admin-managed via the integrations subsystem.
 *
 * The resolver returns credentials from either the admin-saved DB record or
 * the env.js fallback, in that order. The provider adapter's `buildClient`
 * mutates the global cloudinary config and returns the SDK singleton.
 *
 * Public API (unchanged):
 *   - getCloudinary() — returns the SDK instance (or throws if unconfigured)
 *   - uploadToCloudinary(buffer, folder) — same signature as before
 *   - deleteFromCloudinary(publicId) — same signature as before
 *
 * All 8 existing call sites keep working without any edits.
 */

/**
 * Resolve the Cloudinary SDK from the integrations registry.
 * Throws a clean 503 if no creds are available anywhere.
 */
export async function getCloudinary() {
  const client = await getClient('cloudinary');
  if (!client) {
    throw ApiError.internal(
      'Cloudinary is not configured. Set credentials in Admin → Integrations → Cloudinary (or CLOUDINARY_* env vars).'
    );
  }
  return client;
}

/**
 * Upload a file buffer to Cloudinary.
 *
 * @param {Buffer} fileBuffer - The file buffer from Multer
 * @param {string} folder - Cloudinary folder name (e.g. 'products', 'avatars')
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export async function uploadToCloudinary(fileBuffer, folder = 'budswiser') {
  await getCloudinary(); // ensures global config is current
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(fileBuffer);
  });
}

/**
 * Delete an image from Cloudinary by its public ID.
 *
 * @param {string} publicId - The Cloudinary public ID
 * @returns {Promise<boolean>}
 */
export async function deleteFromCloudinary(publicId) {
  await getCloudinary();
  const result = await cloudinary.uploader.destroy(publicId);
  return result.result === 'ok';
}

export { cloudinary };
