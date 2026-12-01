import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as categoryService from './category.service.js';

export const getAll = asyncHandler(async (req, res) => {
  const result = await categoryService.getAll(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Categories fetched'));
});

export const getTree = asyncHandler(async (req, res) => {
  const tree = await categoryService.getTree();
  res.status(200).json(ApiResponse.ok(tree, 'Category tree fetched'));
});

export const getById = asyncHandler(async (req, res) => {
  const category = await categoryService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(category, 'Category fetched'));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const category = await categoryService.getBySlug(req.params.slug);
  res.status(200).json(ApiResponse.ok(category, 'Category fetched'));
});

export const getChildren = asyncHandler(async (req, res) => {
  const children = await categoryService.getChildren(req.params.id);
  res.status(200).json(ApiResponse.ok(children, 'Subcategories fetched'));
});

export const create = asyncHandler(async (req, res) => {
  const imageBuffer = req.file?.buffer || null;
  const category = await categoryService.create(req.body, imageBuffer);
  res.status(201).json(ApiResponse.created(category, 'Category created'));
});

export const update = asyncHandler(async (req, res) => {
  const imageBuffer = req.file?.buffer || null;
  const category = await categoryService.update(req.params.id, req.body, imageBuffer);
  res.status(200).json(ApiResponse.ok(category, 'Category updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await categoryService.remove(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Category deleted'));
});
