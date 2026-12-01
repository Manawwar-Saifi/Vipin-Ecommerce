import ApiError from '../../utils/ApiError.js';
import Product from '../product/product.model.js';
import * as wishlistRepo from './wishlist.repository.js';
import * as cartService from '../cart/cart.service.js';

export const getWishlist = async (userId) => {
  const wishlist = await wishlistRepo.findByUser(userId);
  if (!wishlist) return { products: [] };
  return wishlist;
};

export const addToWishlist = async (userId, productId) => {
  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Product not found');

  const wishlist = await wishlistRepo.findOrCreate(userId);

  // Check if already in wishlist
  if (wishlist.products.some((p) => p.toString() === productId)) {
    throw ApiError.badRequest('Product already in wishlist');
  }

  wishlist.products.push(productId);
  await wishlistRepo.save(wishlist);
  return wishlistRepo.findByUser(userId);
};

export const removeFromWishlist = async (userId, productId) => {
  const wishlist = await wishlistRepo.findOrCreate(userId);

  const index = wishlist.products.findIndex((p) => p.toString() === productId);
  if (index === -1) throw ApiError.notFound('Product not in wishlist');

  wishlist.products.splice(index, 1);
  await wishlistRepo.save(wishlist);
  return wishlistRepo.findByUser(userId);
};

/** Move a product from wishlist to cart */
export const moveToCart = async (userId, productId) => {
  // Add to cart first
  await cartService.addToCart(userId, { product: productId, variant: null, quantity: 1 });

  // Then remove from wishlist
  const wishlist = await wishlistRepo.findOrCreate(userId);
  wishlist.products = wishlist.products.filter((p) => p.toString() !== productId);
  await wishlistRepo.save(wishlist);

  return wishlistRepo.findByUser(userId);
};
