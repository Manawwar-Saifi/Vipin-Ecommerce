import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as pageService from './page.service.js';

export const getPublished = asyncHandler(async (req, res) => {
  const pages = await pageService.getPublished();
  res.status(200).json(ApiResponse.ok(pages, 'Pages fetched'));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const page = await pageService.getBySlug(req.params.slug);
  res.status(200).json(ApiResponse.ok(page, 'Page fetched'));
});

export const getAll = asyncHandler(async (req, res) => {
  const pages = await pageService.getAll();
  res.status(200).json(ApiResponse.ok(pages, 'All pages fetched'));
});

export const getById = asyncHandler(async (req, res) => {
  const page = await pageService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(page, 'Page fetched'));
});

export const create = asyncHandler(async (req, res) => {
  const page = await pageService.create(req.body);
  res.status(201).json(ApiResponse.created(page, 'Page created'));
});

export const update = asyncHandler(async (req, res) => {
  const page = await pageService.update(req.params.id, req.body);
  res.status(200).json(ApiResponse.ok(page, 'Page updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await pageService.remove(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Page deleted'));
});
