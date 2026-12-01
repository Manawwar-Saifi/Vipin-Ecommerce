import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as wishlistService from './wishlist.service.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await wishlistService.getWishlist(req.user._id);
  res.status(200).json(ApiResponse.ok(wishlist, 'Wishlist fetched'));
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const wishlist = await wishlistService.addToWishlist(req.user._id, req.body.product);
  res.status(200).json(ApiResponse.ok(wishlist, 'Added to wishlist'));
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await wishlistService.removeFromWishlist(req.user._id, req.params.productId);
  res.status(200).json(ApiResponse.ok(wishlist, 'Removed from wishlist'));
});

export const moveToCart = asyncHandler(async (req, res) => {
  const wishlist = await wishlistService.moveToCart(req.user._id, req.params.productId);
  res.status(200).json(ApiResponse.ok(wishlist, 'Moved to cart'));
});
