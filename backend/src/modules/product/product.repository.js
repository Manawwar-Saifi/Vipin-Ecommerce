import Product from './product.model.js';
import QueryBuilder from '../../utils/QueryBuilder.js';
import { PRODUCT_STATUS } from '../../constants/index.js';

const POPULATE_FIELDS = [
  { path: 'category', select: 'name slug' },
  { path: 'brand', select: 'name slug logo' },
];

// ── List / Search ───────────────────────────────────────────────────

export const findAll = (queryParams = {}, filter = {}) => {
  const { tag, featured, ...rest } = queryParams;
  const mongoFilter = { ...filter };

  // ?tag=gaming → match array membership on tags: [String]
  if (tag) mongoFilter.tags = tag;
  // ?featured=true → isFeatured boolean
  if (featured !== undefined && featured !== '') {
    mongoFilter.isFeatured = featured === 'true' || featured === true;
  }

  const query = Product.find(mongoFilter).populate(POPULATE_FIELDS);
  return new QueryBuilder(query, rest)
    .search(['name', 'description', 'shortDescription', 'sku', 'variants.sku'])
    .filter()
    .priceRange()
    .sort()
    .limitFields()
    .paginate()
    .execute();
};

export const findActive = (queryParams) =>
  findAll(queryParams, { status: PRODUCT_STATUS.ACTIVE });

export const findFeatured = (limit = 10) =>
  Product.find({ status: PRODUCT_STATUS.ACTIVE, isFeatured: true })
    .populate(POPULATE_FIELDS)
    .sort('-createdAt')
    .limit(limit);

export const findNewArrivals = (limit = 10) =>
  Product.find({ status: PRODUCT_STATUS.ACTIVE })
    .populate(POPULATE_FIELDS)
    .sort('-publishedAt')
    .limit(limit);

export const findBestSellers = (limit = 10) =>
  Product.find({ status: PRODUCT_STATUS.ACTIVE })
    .populate(POPULATE_FIELDS)
    .sort('-soldCount')
    .limit(limit);

export const findDeals = (limit = 10) =>
  Product.find({
    status: PRODUCT_STATUS.ACTIVE,
    salePrice: { $ne: null },
    $expr: { $lt: ['$salePrice', '$regularPrice'] },
  })
    .populate(POPULATE_FIELDS)
    .sort('-createdAt')
    .limit(limit);

// ── Single ──────────────────────────────────────────────────────────

export const findById = (id) =>
  Product.findById(id).populate(POPULATE_FIELDS);

export const findBySlug = (slug) =>
  Product.findOne({ slug }).populate(POPULATE_FIELDS);

// ── CRUD ────────────────────────────────────────────────────────────

export const create = (data) => Product.create(data);

export const update = (id, data) =>
  Product.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true })
    .populate(POPULATE_FIELDS);

export const remove = (id) => Product.findByIdAndDelete(id);

// ── Variants ────────────────────────────────────────────────────────

export const findProductForVariant = (id) => Product.findById(id);

export const saveProduct = (product) => product.save();

// ── Stats ───────────────────────────────────────────────────────────

export const incrementSoldCount = (id, quantity) =>
  Product.findByIdAndUpdate(id, { $inc: { soldCount: quantity } });

// ── Low Stock ───────────────────────────────────────────────────────

export const findLowStock = () =>
  Product.find({
    status: PRODUCT_STATUS.ACTIVE,
    trackInventory: true,
    $expr: { $lte: ['$stock', '$lowStockThreshold'] },
  }).select('name sku stock lowStockThreshold');

// ── Search Suggestions ──────────────────────────────────────────────

export const findSuggestions = (query, limit) =>
  Product.find(
    {
      status: PRODUCT_STATUS.ACTIVE,
      name: { $regex: query, $options: 'i' },
    },
    'name slug images salePrice regularPrice'
  )
    .sort('-soldCount')
    .limit(limit);
