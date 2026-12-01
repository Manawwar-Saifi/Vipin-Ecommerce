import Product from './product.model.js';
import { PRODUCT_STATUS } from '../../constants/index.js';

/**
 * Related products service — finds products related to a given product.
 *
 * Strategies: same category, shared tags, similar price range.
 * Returns a mixed result set, excluding the source product.
 */

export const getRelated = async (productId, limit = 8) => {
  const product = await Product.findById(productId);
  if (!product) return [];

  const excludeFilter = {
    _id: { $ne: productId },
    status: PRODUCT_STATUS.ACTIVE,
  };

  // Strategy 1: Same category (highest priority)
  let sameCategoryProducts = [];
  if (product.category) {
    sameCategoryProducts = await Product.find({
      ...excludeFilter,
      category: product.category,
    })
      .select('name slug images regularPrice salePrice ratings')
      .sort('-ratings.average')
      .limit(limit)
      .lean();
  }

  // Strategy 2: Shared tags
  let sharedTagProducts = [];
  if (product.tags?.length > 0) {
    sharedTagProducts = await Product.find({
      ...excludeFilter,
      tags: { $in: product.tags },
      _id: { $nin: sameCategoryProducts.map((p) => p._id) },
    })
      .select('name slug images regularPrice salePrice ratings')
      .sort('-ratings.average')
      .limit(limit)
      .lean();
  }

  // Strategy 3: Similar price range (+/- 30%)
  const priceRef = product.salePrice || product.regularPrice;
  const minPrice = priceRef * 0.7;
  const maxPrice = priceRef * 1.3;
  const existingIds = [
    ...sameCategoryProducts.map((p) => p._id),
    ...sharedTagProducts.map((p) => p._id),
  ];

  let priceRangeProducts = [];
  if (existingIds.length < limit) {
    priceRangeProducts = await Product.find({
      ...excludeFilter,
      _id: { $nin: existingIds },
      $or: [
        { salePrice: { $gte: minPrice, $lte: maxPrice } },
        { regularPrice: { $gte: minPrice, $lte: maxPrice } },
      ],
    })
      .select('name slug images regularPrice salePrice ratings')
      .sort('-ratings.average')
      .limit(limit)
      .lean();
  }

  // Merge and deduplicate, respecting limit
  const seen = new Set();
  const merged = [];

  for (const product of [...sameCategoryProducts, ...sharedTagProducts, ...priceRangeProducts]) {
    const id = product._id.toString();
    if (!seen.has(id)) {
      seen.add(id);
      merged.push(product);
      if (merged.length >= limit) break;
    }
  }

  return merged;
};
