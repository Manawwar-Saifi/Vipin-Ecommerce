import mongoose from 'mongoose';
import ApiError from '../../utils/ApiError.js';
import Product from '../product/product.model.js';
import Order from '../order/order.model.js';
import * as reviewRepo from './review.repository.js';

/** Recalculate and update product ratings after review changes */
async function recalculateRatings(productId) {
  const [stats] = await reviewRepo.aggregateRatings(
    new mongoose.Types.ObjectId(productId)
  );

  const ratings = stats
    ? {
        average: Math.round(stats.average * 10) / 10,
        count: stats.count,
        distribution: { 1: stats.r1, 2: stats.r2, 3: stats.r3, 4: stats.r4, 5: stats.r5 },
      }
    : { average: 0, count: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };

  await Product.findByIdAndUpdate(productId, { ratings });
}

// ── Get reviews for a product (public) ──────────────────────────────
export const getByProduct = (productId, queryParams) =>
  reviewRepo.findByProduct(productId, queryParams);

// ── Get user's reviews ──────────────────────────────────────────────
export const getMyReviews = (userId) => reviewRepo.findByUser(userId);

// ── Create review ───────────────────────────────────────────────────
export const create = async (userId, { product: productId, rating, title, comment }) => {
  // Check product exists
  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Product not found');

  // Check duplicate
  const existing = await reviewRepo.findByUserAndProduct(userId, productId);
  if (existing) throw ApiError.conflict('You have already reviewed this product');

  // Check if user purchased this product (verified purchase)
  const order = await Order.findOne({
    user: userId,
    'items.product': productId,
    orderStatus: 'delivered',
  });

  const review = await reviewRepo.create({
    user: userId,
    product: productId,
    order: order?._id || null,
    rating,
    title,
    comment,
    isVerifiedPurchase: !!order,
  });

  await recalculateRatings(productId);

  return review;
};

// ── Update review (own only) ────────────────────────────────────────
export const update = async (userId, reviewId, data) => {
  const review = await reviewRepo.findById(reviewId);
  if (!review) throw ApiError.notFound('Review not found');
  if (review.user._id.toString() !== userId.toString()) {
    throw ApiError.forbidden('You can only edit your own reviews');
  }

  const updated = await reviewRepo.update(reviewId, data);
  await recalculateRatings(review.product);

  return updated;
};

// ── Delete review (own or admin) ────────────────────────────────────
export const remove = async (reviewId, userId, isAdmin = false) => {
  const review = await reviewRepo.findById(reviewId);
  if (!review) throw ApiError.notFound('Review not found');

  if (!isAdmin && review.user._id.toString() !== userId.toString()) {
    throw ApiError.forbidden('You can only delete your own reviews');
  }

  const productId = review.product;
  await reviewRepo.remove(reviewId);
  await recalculateRatings(productId);
};

// ── Mark helpful ────────────────────────────────────────────────────
export const markHelpful = async (reviewId, userId) => {
  const review = await reviewRepo.findById(reviewId);
  if (!review) throw ApiError.notFound('Review not found');

  const alreadyVoted = review.helpfulVotes.some(
    (id) => id.toString() === userId.toString()
  );

  if (alreadyVoted) {
    // Toggle off
    review.helpfulVotes = review.helpfulVotes.filter(
      (id) => id.toString() !== userId.toString()
    );
  } else {
    review.helpfulVotes.push(userId);
  }

  await reviewRepo.save(review);
  return review;
};

// ── Report review ───────────────────────────────────────────────────
export const report = async (reviewId, userId) => {
  const review = await reviewRepo.findById(reviewId);
  if (!review) throw ApiError.notFound('Review not found');

  if (!review.reportedBy.some((id) => id.toString() === userId.toString())) {
    review.reportedBy.push(userId);
    await reviewRepo.save(review);
  }

  return review;
};

// ── Admin: moderate ─────────────────────────────────────────────────
export const getAllForAdmin = (queryParams) => reviewRepo.findAllForAdmin(queryParams);

export const moderate = async (reviewId, approved) => {
  const review = await reviewRepo.findById(reviewId);
  if (!review) throw ApiError.notFound('Review not found');

  review.adminApproved = approved;
  await reviewRepo.save(review);
  await recalculateRatings(review.product);

  return review;
};
