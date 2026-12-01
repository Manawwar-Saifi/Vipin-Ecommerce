import { PAGINATION } from '../constants/index.js';

/**
 * Reusable query builder for Mongoose.
 *
 * Turns URL query parameters into Mongoose filter, sort, select,
 * and pagination operations. Works with ANY model.
 *
 * @example
 *   // In a service:
 *   const { data, pagination } = await new QueryBuilder(Product.find(), req.query)
 *     .search(['name', 'description'])   // ?search=iphone
 *     .filter()                           // ?category=abc&status=active
 *     .priceRange()                       // ?minPrice=100&maxPrice=500
 *     .sort()                             // ?sort=price,-createdAt
 *     .limitFields()                      // ?fields=name,price,slug
 *     .paginate()                         // ?page=2&limit=20
 *     .execute();
 *
 * URL examples:
 *   GET /api/products?search=iphone&category=phones&minPrice=500&sort=-price&page=2&limit=10
 *   GET /api/products?fields=name,price,images&sort=createdAt
 *   GET /api/orders?status=delivered&sort=-createdAt
 */

class QueryBuilder {
  constructor(query, queryParams = {}) {
    this.query = query;             // Mongoose query (e.g. Product.find())
    this.queryParams = queryParams; // req.query
    this._pagination = {};          // filled by paginate()
  }

  // ── Text search across multiple fields ────────────────────────────
  /**
   * Searches by regex across specified fields.
   * URL: ?search=iphone
   */
  search(fields = []) {
    const { search } = this.queryParams;

    if (search && fields.length > 0) {
      const searchRegex = new RegExp(search, 'i');
      const orConditions = fields.map((field) => ({ [field]: searchRegex }));
      this.query = this.query.find({ $or: orConditions });
    }

    return this;
  }

  // ── Auto-filter by any field ──────────────────────────────────────
  /**
   * Filters by any query param that matches a model field.
   * Excludes reserved params (page, sort, limit, fields, search, minPrice, maxPrice).
   *
   * Supports MongoDB operators:
   *   ?price[gte]=100&price[lte]=500  →  { price: { $gte: 100, $lte: 500 } }
   *   ?status=active                  →  { status: 'active' }
   */
  filter() {
    const excluded = ['page', 'sort', 'limit', 'fields', 'search', 'minPrice', 'maxPrice'];
    const filterObj = { ...this.queryParams };

    excluded.forEach((key) => delete filterObj[key]);

    // Convert gte, gt, lte, lt to MongoDB $gte, $gt, $lte, $lt
    let filterStr = JSON.stringify(filterObj);
    filterStr = filterStr.replace(/\b(gte|gt|lte|lt)\b/g, (match) => `$${match}`);

    this.query = this.query.find(JSON.parse(filterStr));

    return this;
  }

  // ── Price range filter ────────────────────────────────────────────
  /**
   * URL: ?minPrice=100&maxPrice=500
   * Works on the `salePrice` field (or override the field name).
   */
  priceRange(field = 'salePrice') {
    const { minPrice, maxPrice } = this.queryParams;
    const priceFilter = {};

    if (minPrice) priceFilter.$gte = Number(minPrice);
    if (maxPrice) priceFilter.$lte = Number(maxPrice);

    if (Object.keys(priceFilter).length > 0) {
      this.query = this.query.find({ [field]: priceFilter });
    }

    return this;
  }

  // ── Sort ──────────────────────────────────────────────────────────
  /**
   * URL: ?sort=price,-createdAt   (comma-separated, minus = descending)
   * Default: newest first (-createdAt)
   */
  sort() {
    if (this.queryParams.sort) {
      const sortBy = this.queryParams.sort.split(',').join(' ');
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort('-createdAt');
    }

    return this;
  }

  // ── Field selection ───────────────────────────────────────────────
  /**
   * URL: ?fields=name,price,slug   (only return these fields)
   * Default: all fields except __v
   */
  limitFields() {
    if (this.queryParams.fields) {
      const fields = this.queryParams.fields.split(',').join(' ');
      this.query = this.query.select(fields);
    } else {
      this.query = this.query.select('-__v');
    }

    return this;
  }

  // ── Pagination ────────────────────────────────────────────────────
  /**
   * URL: ?page=2&limit=20
   * Default: page 1, limit 10, max 100
   */
  paginate() {
    const page = Math.max(1, parseInt(this.queryParams.page, 10) || PAGINATION.DEFAULT_PAGE);
    const limit = Math.min(
      parseInt(this.queryParams.limit, 10) || PAGINATION.DEFAULT_LIMIT,
      PAGINATION.MAX_LIMIT
    );
    const skip = (page - 1) * limit;

    this.query = this.query.skip(skip).limit(limit);
    this._pagination = { page, limit };

    return this;
  }

  // ── Execute and return data + pagination info ─────────────────────
  /**
   * Runs the query and returns both the data and pagination metadata.
   *
   * @returns {Promise<{ data: Array, pagination: Object }>}
   */
  async execute() {
    // We need the total count for pagination — clone the query's filter
    // conditions to run a separate countDocuments.
    const filter = this.query.getFilter();
    const model = this.query.model;

    const [data, total] = await Promise.all([
      this.query,
      model.countDocuments(filter),
    ]);

    const { page = PAGINATION.DEFAULT_PAGE, limit = PAGINATION.DEFAULT_LIMIT } = this._pagination;

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      },
    };
  }
}

export default QueryBuilder;
