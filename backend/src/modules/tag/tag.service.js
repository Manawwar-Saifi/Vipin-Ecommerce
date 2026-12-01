import ApiError from '../../utils/ApiError.js';
import generateSlug from '../../utils/generateSlug.js';
import Tag from './tag.model.js';
import * as tagRepo from './tag.repository.js';

export const getAll = (queryParams) => tagRepo.findAll(queryParams);

export const getById = async (id) => {
  const tag = await tagRepo.findById(id);
  if (!tag) throw ApiError.notFound('Tag not found');
  return tag;
};

export const create = async (data) => {
  data.slug = await generateSlug(data.name, data.slug, Tag);
  return tagRepo.create(data);
};

export const update = async (id, data) => {
  const existing = await tagRepo.findById(id);
  if (!existing) throw ApiError.notFound('Tag not found');

  if (data.name || data.slug !== undefined) {
    data.slug = await generateSlug(data.name || existing.name, data.slug, Tag, id);
  }

  return tagRepo.update(id, data);
};

export const remove = async (id) => {
  const tag = await tagRepo.findById(id);
  if (!tag) throw ApiError.notFound('Tag not found');
  return tagRepo.remove(id);
};
