import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as couponService from './coupon.service.js';
import * as cartService from '../cart/cart.service.js';

export const getAll = asyncHandler(async (req, res) => {
  const result = await couponService.getAll(req.query);
  res.status(200).json(ApiResponse.ok(result, 'Coupons fetched'));
});

export const getById = asyncHandler(async (req, res) => {
  const coupon = await couponService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(coupon, 'Coupon fetched'));
});

export const create = asyncHandler(async (req, res) => {
  const coupon = await couponService.create(req.body, req.user._id);
  res.status(201).json(ApiResponse.created(coupon, 'Coupon created'));
});

export const update = asyncHandler(async (req, res) => {
  const coupon = await couponService.update(req.params.id, req.body);
  res.status(200).json(ApiResponse.ok(coupon, 'Coupon updated'));
});

export const remove = asyncHandler(async (req, res) => {
  await couponService.remove(req.params.id);
  res.status(200).json(ApiResponse.ok(null, 'Coupon deleted'));
});

/** Validate a coupon against user's current cart */
export const validateCoupon = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  const cartTotal = cart.totalPrice || 0;
  const cartItemCount = cart.totalItems || 0;

  const { coupon, discountAmount } = await couponService.validateAndCalculate(
    req.body.code,
    cartTotal,
    cartItemCount,
    req.user._id,
    cart.items || []
  );

  res.status(200).json(
    ApiResponse.ok(
      {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        discountAmount,
        cartTotal,
        newTotal: cartTotal - discountAmount,
      },
      'Coupon is valid'
    )
  );
});
