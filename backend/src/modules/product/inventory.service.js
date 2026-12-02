import ApiError from '../../utils/ApiError.js';
import Product from './product.model.js';

/**
 * Inventory service — stock management for products and variants.
 *
 * Used by: order module (reserve on purchase, release on cancel).
 */

/**
 * Check if a product/variant has enough stock.
 * @returns {{ available: boolean, currentStock: number }}
 */
export const checkStock = async (productId, variantId, quantity) => {
  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Product not found');

  if (!product.trackInventory) {
    return { available: true, currentStock: Infinity };
  }

  if (variantId) {
    const variant = product.variants.id(variantId);
    if (!variant) throw ApiError.notFound('Variant not found');
    return {
      available: variant.stock >= quantity || product.allowBackorder,
      currentStock: variant.stock,
    };
  }

  return {
    available: product.stock >= quantity || product.allowBackorder,
    currentStock: product.stock,
  };
};

/**
 * Reserve stock (decrement) when order is placed.
 * Called inside a MongoDB transaction by order service.
 */
export const reserveStock = async (productId, variantId, quantity, session = null) => {
  const product = await Product.findById(productId).session(session);
  if (!product) throw ApiError.notFound('Product not found');

  if (!product.trackInventory) return;

  const variant = variantId ? product.variants.id(variantId) : null;
  if (variantId && !variant) throw ApiError.notFound('Variant not found');

  // Backorders allowed: overselling is acceptable by definition, floor at 0
  if (product.allowBackorder) {
    if (variant) variant.stock = Math.max(0, variant.stock - quantity);
    else product.stock = Math.max(0, product.stock - quantity);
    await product.save({ session });
    return;
  }

  // Atomic conditional decrement — only succeeds if enough stock remains at
  // write time, so two concurrent checkouts can't both take the last unit.
  const filter = variant
    ? { _id: productId, variants: { $elemMatch: { _id: variantId, stock: { $gte: quantity } } } }
    : { _id: productId, stock: { $gte: quantity } };
  const update = variant
    ? { $inc: { 'variants.$.stock': -quantity } }
    : { $inc: { stock: -quantity } };

  const result = await Product.updateOne(filter, update, { session });
  if (result.modifiedCount === 0) {
    const fresh = await Product.findById(productId).session(session);
    const available = variant
      ? fresh?.variants.id(variantId)?.stock ?? 0
      : fresh?.stock ?? 0;
    const label = variant ? `variant "${variant.name}"` : `"${product.name}"`;
    throw ApiError.badRequest(`Insufficient stock for ${label}. Available: ${available}`);
  }
};

/**
 * Release stock (increment) when order is cancelled.
 * Atomic $inc so it can't overwrite a concurrent reservation.
 */
export const releaseStock = async (productId, variantId, quantity, session = null) => {
  const product = await Product.findById(productId).select('trackInventory').session(session);
  if (!product || !product.trackInventory) return;

  if (variantId) {
    await Product.updateOne(
      { _id: productId, 'variants._id': variantId },
      { $inc: { 'variants.$.stock': quantity } },
      { session }
    );
  } else {
    await Product.updateOne({ _id: productId }, { $inc: { stock: quantity } }, { session });
  }
};

/**
 * Update stock directly (admin manual adjustment).
 */
export const updateStock = async (productId, variantId, newStock) => {
  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Product not found');

  if (variantId) {
    const variant = product.variants.id(variantId);
    if (!variant) throw ApiError.notFound('Variant not found');
    variant.stock = newStock;
  } else {
    product.stock = newStock;
  }

  await product.save();
  return product;
};

/**
 * Get all products with low stock.
 */
export const getLowStockProducts = async () => {
  return Product.find({
    trackInventory: true,
    status: 'active',
    $expr: { $lte: ['$stock', '$lowStockThreshold'] },
  }).select('name sku stock lowStockThreshold variants');
};
