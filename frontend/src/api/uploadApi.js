import api from './axios';

/**
 * Upload a single image file to Cloudinary via the backend.
 *
 * @param {File} file - browser File object from <input type="file">
 * @param {string} folder - Cloudinary subfolder (e.g. "variants", "banners")
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export const uploadImageApi = async (file, folder = 'uploads') => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post(`/uploads/image?folder=${encodeURIComponent(folder)}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
};
