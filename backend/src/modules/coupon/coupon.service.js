import ApiError from '../../utils/ApiError.js';
import { COUPON_TYPE } from '../../constants/index.js';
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

  // Check product/category targeting (if specified)
  if (coupon.applicableTo?.products?.length > 0) {
    const targetIds = coupon.applicableTo.products.map((p) => p.toString());
    const hasTargetProduct = cartItems.some((item) =>
      targetIds.includes(item.product?.toString())
    );
    if (!hasTargetProduct) {
      throw ApiError.badRequest('Coupon is not applicable to items in your cart');
    }
  }

  if (coupon.applicableTo?.categories?.length > 0) {
    const targetCatIds = coupon.applicableTo.categories.map((c) => c.toString());
    const hasTargetCategory = cartItems.some((item) =>
      targetCatIds.includes(item.category?.toString())
    );
    if (!hasTargetCategory) {
      throw ApiError.badRequest('Coupon is not applicable to categories in your cart');
    }
  }

  // Calculate discount
  let discountAmount = 0;

  switch (coupon.type) {
    case COUPON_TYPE.PERCENTAGE:
      discountAmount = (cartTotal * coupon.value) / 100;
      if (coupon.maxDiscountAmount) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
      }
      break;

    case COUPON_TYPE.FIXED:
      discountAmount = Math.min(coupon.value, cartTotal);
      break;

    case COUPON_TYPE.FREE_SHIPPING:
      discountAmount = 0; // Shipping cost is zeroed at order level
      break;

    case COUPON_TYPE.BUY_X_GET_Y:
      // Simple implementation: discount = value of cheapest item
      discountAmount = Math.min(coupon.value, cartTotal);
      break;

    default:
      discountAmount = 0;
  }

  discountAmount = Math.round(discountAmount * 100) / 100; // round to 2 decimals

  return { coupon, discountAmount };
};

/**
 * Record coupon usage after order is placed.
 */
export const recordUsage = async (couponId, userId, orderId) => {
  const coupon = await couponRepo.findById(couponId);
  if (!coupon) return;

  coupon.usedCount += 1;
  coupon.usedBy.push({ user: userId, orderId, usedAt: new Date() });
  await couponRepo.save(coupon);
};
