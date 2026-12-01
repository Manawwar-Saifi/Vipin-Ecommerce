import ApiError from '../../utils/ApiError.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../../config/cloudinary.js';
import * as bannerRepo from './banner.repository.js';

export const getAll = () => bannerRepo.findAll();
export const getActive = (position) => bannerRepo.findActive(position);

export const getById = async (id) => {
  const banner = await bannerRepo.findById(id);
  if (!banner) throw ApiError.notFound('Banner not found');
  return banner;
};

export const create = async (data, imageBuffer) => {
  if (imageBuffer) {
    const { url, publicId } = await uploadToCloudinary(imageBuffer, 'banners');
    data.image = url;
    data.publicId = publicId;
  }
  return bannerRepo.create(data);
};

export const update = async (id, data, imageBuffer) => {
  const banner = await bannerRepo.findById(id);
  if (!banner) throw ApiError.notFound('Banner not found');

  if (imageBuffer) {
    if (banner.publicId) await deleteFromCloudinary(banner.publicId).catch(() => {});
    const { url, publicId } = await uploadToCloudinary(imageBuffer, 'banners');
    data.image = url;
    data.publicId = publicId;
  }

  return bannerRepo.update(id, data);
};

export const remove = async (id) => {
  const banner = await bannerRepo.findById(id);
  if (!banner) throw ApiError.notFound('Banner not found');
  if (banner.publicId) await deleteFromCloudinary(banner.publicId).catch(() => {});
  return bannerRepo.remove(id);
};
