import ApiError from '../../utils/ApiError.js';
import Product from '../product/product.model.js';
import * as cartRepo from './cart.repository.js';

/**
 * Cart service — add/update/remove items, merge guest cart, validate stock.
 *
 * Every mutation bumps `lastActivityAt` and clears the `abandoned` /
 * `reminderSentAt` flags so the abandoned-cart cron job can safely pick up
 * carts that have been idle for > 24h.
 */

/**
 * Mark the cart as "just touched". Called from every mutation.
 * Does NOT save — the caller is expected to `save()` right after.
 */
function touchCart(cart) {
  cart.lastActivityAt = new Date();
  cart.abandoned = false;
  cart.reminderSentAt = null;
}

/** Get user's cart with populated product details */
export const getCart = async (userId) => {
  const cart = await cartRepo.findByUser(userId);
  if (!cart) return { items: [], totalPrice: 0, totalItems: 0 };
  return cart;
};

/** Add item to cart (or increment quantity if already exists) */
export const addToCart = async (userId, { product: productId, variant: variantId, quantity }) => {
  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Product not found');
  if (product.status !== 'active') throw ApiError.badRequest('Product is not available');

  // Determine price and check stock
  let price;
  if (variantId) {
    const variant = product.variants.id(variantId);
    if (!variant || !variant.isActive) throw ApiError.notFound('Variant not found');
    if (product.trackInventory && variant.stock < quantity) {
      throw ApiError.badRequest(`Only ${variant.stock} units available`);
    }
    price = variant.salePrice ?? variant.regularPrice;
  } else {
    if (product.trackInventory && product.stock < quantity) {
      throw ApiError.badRequest(`Only ${product.stock} units available`);
    }
    price = product.salePrice ?? product.regularPrice;
  }

  const cart = await cartRepo.findOrCreate(userId);

  // Check if item already exists in cart
  const existingIndex = cart.items.findIndex(
    (item) =>
      item.product.toString() === productId &&
      (item.variant?.toString() || null) === (variantId || null)
  );

  if (existingIndex >= 0) {
    cart.items[existingIndex].quantity += quantity;
    cart.items[existingIndex].price = price; // refresh price
  } else {
    cart.items.push({ product: productId, variant: variantId, quantity, price });
  }

  touchCart(cart);
  await cartRepo.save(cart);
  return cartRepo.findByUser(userId); // return populated
};

/** Update quantity of a cart item */
export const updateQuantity = async (userId, itemId, quantity) => {
  const cart = await cartRepo.findOrCreate(userId);
  const item = cart.items.id(itemId);
  if (!item) throw ApiError.notFound('Cart item not found');

  // Check stock
  const product = await Product.findById(item.product);
  if (product?.trackInventory) {
    const available = item.variant
      ? product.variants.id(item.variant)?.stock ?? 0
      : product.stock;
    if (quantity > available && !product.allowBackorder) {
      throw ApiError.badRequest(`Only ${available} units available`);
    }
  }

  item.quantity = quantity;
  touchCart(cart);
  await cartRepo.save(cart);
  return cartRepo.findByUser(userId);
};

/** Remove an item from cart */
export const removeItem = async (userId, itemId) => {
  const cart = await cartRepo.findOrCreate(userId);
  const item = cart.items.id(itemId);
  if (!item) throw ApiError.notFound('Cart item not found');

  cart.items.pull(itemId);
  touchCart(cart);
  await cartRepo.save(cart);
  return cartRepo.findByUser(userId);
};

/** Clear entire cart */
export const clearCart = async (userId) => {
  return cartRepo.clearCart(userId);
};

/**
 * Merge guest cart into user's DB cart on login.
 * Strategy: higher quantity wins, prices refresh from current product data.
 */
export const mergeGuestCart = async (userId, guestItems) => {
  const cart = await cartRepo.findOrCreate(userId);

  for (const guestItem of guestItems) {
    const product = await Product.findById(guestItem.product);
    if (!product || product.status !== 'active') continue;

    let price;
    if (guestItem.variant) {
      const variant = product.variants.id(guestItem.variant);
      if (!variant || !variant.isActive) continue;
      price = variant.salePrice ?? variant.regularPrice;
    } else {
      price = product.salePrice ?? product.regularPrice;
    }

    const existingIndex = cart.items.findIndex(
      (item) =>
        item.product.toString() === guestItem.product &&
        (item.variant?.toString() || null) === (guestItem.variant || null)
    );

    if (existingIndex >= 0) {
      // Higher quantity wins
      cart.items[existingIndex].quantity = Math.max(
        cart.items[existingIndex].quantity,
        guestItem.quantity
      );
      cart.items[existingIndex].price = price;
    } else {
      cart.items.push({
        product: guestItem.product,
        variant: guestItem.variant || null,
        quantity: guestItem.quantity,
        price,
      });
    }
  }

  touchCart(cart);
  await cartRepo.save(cart);
  return cartRepo.findByUser(userId);
};

/**
 * Validate all cart items before checkout.
 * Checks: product active, stock available, refreshes prices.
 * Returns validated cart or throws with invalid items.
 */
export const validateCart = async (userId) => {
  const cart = await cartRepo.findByUser(userId);
  if (!cart || cart.items.length === 0) {
    throw ApiError.badRequest('Cart is empty');
  }

  const errors = [];

  for (const item of cart.items) {
    const product = await Product.findById(item.product);

    if (!product || product.status !== 'active') {
      errors.push({ item: item._id, message: 'Product no longer available' });
      continue;
    }

    if (item.variant) {
      const variant = product.variants.id(item.variant);
      if (!variant || !variant.isActive) {
        errors.push({ item: item._id, message: 'Variant no longer available' });
        continue;
      }
      if (product.trackInventory && variant.stock < item.quantity) {
        errors.push({ item: item._id, message: `Only ${variant.stock} in stock` });
      }
      item.price = variant.salePrice ?? variant.regularPrice;
    } else {
      if (product.trackInventory && product.stock < item.quantity) {
        errors.push({ item: item._id, message: `Only ${product.stock} in stock` });
      }
      item.price = product.salePrice ?? product.regularPrice;
    }
  }

  if (errors.length > 0) {
    await cartRepo.save(cart); // save refreshed prices
    throw ApiError.badRequest('Some cart items have issues', errors);
  }

  await cartRepo.save(cart);
  return cart;
};
