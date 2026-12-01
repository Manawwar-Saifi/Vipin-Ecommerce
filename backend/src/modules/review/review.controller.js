import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as reviewService from './review.service.js';

export const getByProduct = asyncHandler(async (req, res) => {
  const result = await reviewService.getByProduct(req.params.productId, req.query);
  res.status(200).json(ApiResponse.ok(result, 'Reviews fetched'));
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.getMyReviews(req.user._id);
  res.status(200).json(ApiResponse.ok(reviews, 'My reviews fetched'));
});

export const create = asyncHandler(async (req, res) => {
  const review = await reviewService.create(req.user._id, req.body);
  res.status(201).json(ApiResponse.created(review, 'Review submitted'));
});

export const update = asyncHandler(async (req, res) => {
  const review = await reviewService.update(req.user._id, req.params.id, req.body);
  res.status(200).json(ApiResponse.ok(review, 'Review updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await reviewService.remove(req.params.id, req.user._id);
  res.status(200).json(ApiResponse.ok(null, 'Review deleted'));
});

export const markHelpful = asyncHandler(async (req, res) => {
  const review = await reviewService.markHelpful(req.params.id, req.user._id);
  res.status(200).json(ApiResponse.ok(review, 'Helpful vote toggled'));
});

export const report = asyncHandler(async (req, res) => {
  await reviewService.report(req.params.id, req.user._id);
  res.status(200).json(ApiResponse.ok(null, 'Review reported'));
});

// Admin
export const getAllForAdmin = asyncHandler(async (req, res) => {
  const result = await reviewService.getAllForAdmin(req.query);
  res.status(200).json(ApiResponse.ok(result, 'All reviews fetched'));
});

export const moderate = asyncHandler(async (req, res) => {
  const review = await reviewService.moderate(req.params.id, req.body.approved);
  res.status(200).json(ApiResponse.ok(review, 'Review moderated'));
});

export const adminDelete = asyncHandler(async (req, res) => {
  await reviewService.remove(req.params.id, req.user._id, true);
  res.status(200).json(ApiResponse.ok(null, 'Review deleted by admin'));
});
