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

  if (variantId) {
    const variant = product.variants.id(variantId);
    if (!variant) throw ApiError.notFound('Variant not found');

    if (variant.stock < quantity && !product.allowBackorder) {
      throw ApiError.badRequest(`Insufficient stock for variant "${variant.name}". Available: ${variant.stock}`);
    }

    variant.stock = Math.max(0, variant.stock - quantity);
  } else {
    if (product.stock < quantity && !product.allowBackorder) {
      throw ApiError.badRequest(`Insufficient stock for "${product.name}". Available: ${product.stock}`);
    }

    product.stock = Math.max(0, product.stock - quantity);
  }

  await product.save({ session });
};

/**
 * Release stock (increment) when order is cancelled.
 */
export const releaseStock = async (productId, variantId, quantity, session = null) => {
  const product = await Product.findById(productId).session(session);
  if (!product) return;

  if (!product.trackInventory) return;

  if (variantId) {
    const variant = product.variants.id(variantId);
    if (variant) {
      variant.stock += quantity;
    }
  } else {
    product.stock += quantity;
  }

  await product.save({ session });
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
