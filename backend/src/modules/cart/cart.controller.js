import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as cartService from './cart.service.js';

export const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  res.status(200).json(ApiResponse.ok(cart, 'Cart fetched'));
});

export const addToCart = asyncHandler(async (req, res) => {
  const cart = await cartService.addToCart(req.user._id, req.body);
  res.status(200).json(ApiResponse.ok(cart, 'Item added to cart'));
});

export const updateQuantity = asyncHandler(async (req, res) => {
  const cart = await cartService.updateQuantity(req.user._id, req.params.itemId, req.body.quantity);
  res.status(200).json(ApiResponse.ok(cart, 'Quantity updated'));
});

export const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.user._id, req.params.itemId);
  res.status(200).json(ApiResponse.ok(cart, 'Item removed'));
});

export const clearCart = asyncHandler(async (req, res) => {
  await cartService.clearCart(req.user._id);
  res.status(200).json(ApiResponse.ok(null, 'Cart cleared'));
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
  const cart = await cartService.mergeGuestCart(req.user._id, req.body.items);
  res.status(200).json(ApiResponse.ok(cart, 'Guest cart merged'));
});

export const validateCart = asyncHandler(async (req, res) => {
  const cart = await cartService.validateCart(req.user._id);
  res.status(200).json(ApiResponse.ok(cart, 'Cart validated'));
});
