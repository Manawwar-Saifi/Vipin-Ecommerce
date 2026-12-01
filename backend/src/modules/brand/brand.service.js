import ApiError from '../../utils/ApiError.js';
import generateSlug from '../../utils/generateSlug.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../../config/cloudinary.js';
import Brand from './brand.model.js';
import * as brandRepo from './brand.repository.js';

export const getAll = (queryParams) => brandRepo.findAll(queryParams);

export const getById = async (id) => {
  const brand = await brandRepo.findById(id);
  if (!brand) throw ApiError.notFound('Brand not found');
  return brand;
};

export const getBySlug = async (slug) => {
  const brand = await brandRepo.findBySlug(slug);
  if (!brand) throw ApiError.notFound('Brand not found');
  return brand;
};

export const create = async (data, logoBuffer) => {
  data.slug = await generateSlug(data.name, data.slug, Brand);

  if (logoBuffer) {
    const { url } = await uploadToCloudinary(logoBuffer, 'brands');
    data.logo = url;
  }

  return brandRepo.create(data);
};

export const update = async (id, data, logoBuffer) => {
  const existing = await brandRepo.findById(id);
  if (!existing) throw ApiError.notFound('Brand not found');

  if (data.name || data.slug !== undefined) {
    data.slug = await generateSlug(data.name || existing.name, data.slug, Brand, id);
  }

  if (logoBuffer) {
    if (existing.logo) {
      const publicId = existing.logo.split('/').slice(-2).join('/').split('.')[0];
      await deleteFromCloudinary(publicId).catch(() => {});
    }
    const { url } = await uploadToCloudinary(logoBuffer, 'brands');
    data.logo = url;
  }

  return brandRepo.update(id, data);
};

export const remove = async (id) => {
  const brand = await brandRepo.findById(id);
  if (!brand) throw ApiError.notFound('Brand not found');

  if (brand.logo) {
    const publicId = brand.logo.split('/').slice(-2).join('/').split('.')[0];
    await deleteFromCloudinary(publicId).catch(() => {});
  }

  return brandRepo.remove(id);
};
