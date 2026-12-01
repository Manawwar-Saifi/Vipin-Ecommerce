import ApiError from '../../utils/ApiError.js';
import generateSlug from '../../utils/generateSlug.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../../config/cloudinary.js';
import Category from './category.model.js';
import * as categoryRepo from './category.repository.js';

export const getAll = (queryParams) => categoryRepo.findAll(queryParams);

export const getById = async (id) => {
  const category = await categoryRepo.findById(id);
  if (!category) throw ApiError.notFound('Category not found');
  return category;
};

export const getBySlug = async (slug) => {
  const category = await categoryRepo.findBySlug(slug);
  if (!category) throw ApiError.notFound('Category not found');
  return category;
};

export const getTree = () => categoryRepo.findTree();

export const getChildren = (parentId) => categoryRepo.findChildren(parentId);

export const create = async (data, imageBuffer) => {
  // Generate or use custom slug
  data.slug = await generateSlug(data.name, data.slug, Category);

  // Upload image if provided
  if (imageBuffer) {
    const { url } = await uploadToCloudinary(imageBuffer, 'categories');
    data.image = url;
  }

  return categoryRepo.create(data);
};

export const update = async (id, data, imageBuffer) => {
  const existing = await categoryRepo.findById(id);
  if (!existing) throw ApiError.notFound('Category not found');

  // Prevent setting self as parent
  if (data.parent && data.parent === id) {
    throw ApiError.badRequest('Category cannot be its own parent');
  }

  // Regenerate slug if name or slug changed
  if (data.name || data.slug !== undefined) {
    data.slug = await generateSlug(
      data.name || existing.name,
      data.slug,
      Category,
      id
    );
  }

  // Upload new image if provided
  if (imageBuffer) {
    // Delete old image
    if (existing.image) {
      const publicId = existing.image.split('/').slice(-2).join('/').split('.')[0];
      await deleteFromCloudinary(publicId).catch(() => {});
    }
    const { url } = await uploadToCloudinary(imageBuffer, 'categories');
    data.image = url;
  }

  return categoryRepo.update(id, data);
};

export const remove = async (id) => {
  const category = await categoryRepo.findById(id);
  if (!category) throw ApiError.notFound('Category not found');

  // Move children to grandparent (or root if no grandparent)
  await categoryRepo.moveChildrenToGrandparent(id, category.parent);

  // Delete image from Cloudinary
  if (category.image) {
    const publicId = category.image.split('/').slice(-2).join('/').split('.')[0];
    await deleteFromCloudinary(publicId).catch(() => {});
  }

  return categoryRepo.remove(id);
};
