import ApiError from '../../utils/ApiError.js';
import generateSlug from '../../utils/generateSlug.js';
import Page from './page.model.js';
import * as pageRepo from './page.repository.js';

export const getAll = () => pageRepo.findAll();
export const getPublished = () => pageRepo.findPublished();

export const getById = async (id) => {
  const page = await pageRepo.findById(id);
  if (!page) throw ApiError.notFound('Page not found');
  return page;
};

export const getBySlug = async (slug) => {
  const page = await pageRepo.findBySlug(slug);
  if (!page) throw ApiError.notFound('Page not found');
  return page;
};

export const create = async (data) => {
  data.slug = await generateSlug(data.title, data.slug, Page);
  return pageRepo.create(data);
};

export const update = async (id, data) => {
  const page = await pageRepo.findById(id);
  if (!page) throw ApiError.notFound('Page not found');
  if (data.title || data.slug !== undefined) {
    data.slug = await generateSlug(data.title || page.title, data.slug, Page, id);
  }
  return pageRepo.update(id, data);
};

export const remove = async (id) => {
  const page = await pageRepo.findById(id);
  if (!page) throw ApiError.notFound('Page not found');
  return pageRepo.remove(id);
};
