import mongoose from 'mongoose';
import ApiError from '../../utils/ApiError.js';
import { COUPON_TYPE } from '../../constants/index.js';
import Coupon from './coupon.model.js';
import Product from '../product/product.model.js';
import * as couponRepo from './coupon.repository.js';

/**
 * Coupon service — CRUD + validation + discount calculation.
 */

// ── CRUD ────────────────────────────────────────────────────────────

export const getAll = (queryParams) => couponRepo.findAll(queryParams);

export const getById = async (id) => {
  const coupon = await couponRepo.findById(id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  return coupon;
};

export const create = async (data, createdBy) => {
  // Check for duplicate code
  const existing = await couponRepo.findByCode(data.code);
  if (existing) throw ApiError.conflict('Coupon code already exists');

  return couponRepo.create({ ...data, createdBy });
};

export const update = async (id, data) => {
  const coupon = await couponRepo.findById(id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  return couponRepo.update(id, data);
};

export const remove = async (id) => {
  const coupon = await couponRepo.findById(id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  return couponRepo.remove(id);
};

// ── Validate & Apply ────────────────────────────────────────────────

/**
 * Validate a coupon code against a user's cart.
 * Returns the discount amount or throws with the reason it's invalid.
 *
 * @param {string} code - Coupon code
 * @param {number} cartTotal - Cart subtotal
 * @param {number} cartItemCount - Number of items in cart
 * @param {string} userId - User ID
 * @param {Array} cartItems - Cart items [{product, category, quantity}]
 * @returns {{ coupon, discountAmount }}
 */
export const validateAndCalculate = async (code, cartTotal, cartItemCount, userId, cartItems = []) => {
  const coupon = await couponRepo.findByCode(code);

  if (!coupon) throw ApiError.notFound('Invalid coupon code');
  if (!coupon.isActive) throw ApiError.badRequest('Coupon is no longer active');

  // Check date range
  const now = new Date();
  if (coupon.startsAt && now < new Date(coupon.startsAt)) {
    throw ApiError.badRequest('Coupon is not yet active');
  }
  if (coupon.expiresAt && now > new Date(coupon.expiresAt)) {
    throw ApiError.badRequest('Coupon has expired');
  }

  // Check global usage limit
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    throw ApiError.badRequest('Coupon usage limit reached');
  }

  // Check per-user usage limit
  const userUsageCount = coupon.usedBy.filter(
    (u) => u.user.toString() === userId.toString()
  ).length;
  if (userUsageCount >= coupon.usageLimitPerUser) {
    throw ApiError.badRequest('You have already used this coupon');
  }

  // Check minimum order amount
  if (coupon.minOrderAmount > 0 && cartTotal < coupon.minOrderAmount) {
    throw ApiError.badRequest(
      `Minimum order amount is ₹${coupon.minOrderAmount}. Your cart: ₹${cartTotal}`
    );
  }

  // Check minimum quantity
  if (coupon.applicableTo?.minQuantity > 0 && cartItemCount < coupon.applicableTo.minQuantity) {
    throw ApiError.badRequest(
      `Minimum ${coupon.applicableTo.minQuantity} items required`
    );
  }

  // Check product/category targeting (if specified).
  // Cart items usually have `product` populated, so normalise to an id string.
  const productIdOf = (item) => (item.product?._id ?? item.product)?.toString();
  const targetProductIds = (coupon.applicableTo?.products || []).map((p) => p.toString());
  const targetCategoryIds = (coupon.applicableTo?.categories || []).map((c) => c.toString());
  const isTargeted = targetProductIds.length > 0 || targetCategoryIds.length > 0;

  // Discountable amount: the whole cart, or only the eligible items if targeted
  let eligibleTotal = cartTotal;

  if (isTargeted) {
    // Look up categories from the DB (cart items don't carry them)
    const ids = [...new Set(cartItems.map(productIdOf).filter(Boolean))];
    const products = await Product.find({ _id: { $in: ids } }).select('category').lean();
    const categoryByProduct = new Map(products.map((p) => [p._id.toString(), p.category?.toString()]));

    const eligibleItems = cartItems.filter((item) => {
      const pid = productIdOf(item);
      return (
        targetProductIds.includes(pid) ||
        (targetCategoryIds.length > 0 && targetCategoryIds.includes(categoryByProduct.get(pid)))
      );
    });

    if (eligibleItems.length === 0) {
      throw ApiError.badRequest('Coupon is not applicable to items in your cart');
    }

    const hasPrices = eligibleItems.every((i) => typeof i.price === 'number');
    if (hasPrices) {
      eligibleTotal = Math.min(
        cartTotal,
        eligibleItems.reduce((sum, i) => sum + i.price * (i.quantity || 1), 0)
      );
    }
  }

  // Calculate discount
  let discountAmount = 0;

  switch (coupon.type) {
    case COUPON_TYPE.PERCENTAGE:
      discountAmount = (eligibleTotal * coupon.value) / 100;
      if (coupon.maxDiscountAmount) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
      }
      break;

    case COUPON_TYPE.FIXED:
      discountAmount = Math.min(coupon.value, eligibleTotal);
      break;

    case COUPON_TYPE.FREE_SHIPPING:
      discountAmount = 0; // Shipping cost is zeroed at order level
      break;

    case COUPON_TYPE.BUY_X_GET_Y:
      // Simple implementation: discount = value of cheapest item
      discountAmount = Math.min(coupon.value, eligibleTotal);
      break;

    default:
      discountAmount = 0;
  }

  discountAmount = Math.round(discountAmount * 100) / 100; // round to 2 decimals

  return { coupon, discountAmount };
};

/**
 * Atomically claim one use of a coupon for an order.
 *
 * The limits are re-checked inside the update itself, so two simultaneous
 * checkouts can't both take the last use. Throws if the coupon can no longer
 * be used.
 */
export const recordUsage = async (couponId, userId, orderId) => {
  const userObjectId = new mongoose.Types.ObjectId(String(userId));
  const result = await Coupon.updateOne(
    {
      _id: couponId,
      $expr: {
        $and: [
          {
            $or: [
              { $eq: [{ $ifNull: ['$usageLimit', null] }, null] },
              { $lt: ['$usedCount', '$usageLimit'] },
            ],
          },
          {
            $lt: [
              {
                $size: {
                  $filter: {
                    input: { $ifNull: ['$usedBy', []] },
                    cond: { $eq: ['$$this.user', userObjectId] },
                  },
                },
              },
              { $ifNull: ['$usageLimitPerUser', 1] },
            ],
          },
        ],
      },
    },
    {
      $inc: { usedCount: 1 },
      $push: { usedBy: { user: userObjectId, orderId, usedAt: new Date() } },
    }
  );

  if (result.modifiedCount === 0) {
    throw ApiError.badRequest('Coupon usage limit reached');
  }
};

/**
 * Give back a coupon use (order cancelled / order creation failed).
 * Only decrements if this order actually holds a use.
 */
export const releaseUsage = async (code, userId, orderId) => {
  await Coupon.updateOne(
    { code: String(code).toUpperCase(), 'usedBy.orderId': orderId },
    { $inc: { usedCount: -1 }, $pull: { usedBy: { orderId } } }
  );
};
