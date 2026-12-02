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

/** Escape a user string so it is matched literally inside a RegExp. */
export const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Query params never treated as field filters. */
const RESERVED_PARAMS = new Set(['page', 'sort', 'limit', 'fields', 'search', 'minPrice', 'maxPrice']);

/** Fields that must never be filtered/selected via the URL (secrets, hashes, tokens). */
const SENSITIVE_FIELD = /password|token|secret|otp/i;

const RANGE_OPS = new Set(['gte', 'gt', 'lte', 'lt']);

/** Take the first value if a param was repeated (?a=1&a=2 → ['1','2']). */
const firstString = (v) => (Array.isArray(v) ? v[0] : v);

class QueryBuilder {
  constructor(query, queryParams = {}) {
    this.query = query;             // Mongoose query (e.g. Product.find())
    this.queryParams = queryParams || {}; // req.query
    this._pagination = {};          // filled by paginate()
    // Conditions the route set itself (e.g. status: 'active' on the public
    // product list). URL params must never be able to override these.
    this._lockedKeys = new Set(Object.keys(query.getFilter?.() || {}));
  }

  // ── Text search across multiple fields ────────────────────────────
  /**
   * Searches (case-insensitive, literal substring) across specified fields.
   * URL: ?search=iphone
   */
  search(fields = []) {
    const raw = firstString(this.queryParams.search);

    if (raw && fields.length > 0) {
      // Escape so characters like "(" can't crash the query or cause ReDoS
      const searchRegex = new RegExp(escapeRegex(String(raw).slice(0, 100)), 'i');
      const orConditions = fields.map((field) => ({ [field]: searchRegex }));
      this.query = this.query.find({ $or: orConditions });
    }

    return this;
  }

  // ── Auto-filter by any field ──────────────────────────────────────
  /**
   * Filters by query params that match model fields.
   * Excludes reserved params (page, sort, limit, fields, search, minPrice, maxPrice),
   * fields the route already constrains, operator keys and sensitive fields.
   *
   * Supports range operators:
   *   ?price[gte]=100&price[lte]=500  →  { price: { $gte: 100, $lte: 500 } }
   *   ?status=active                  →  { status: 'active' }
   *   ?status=a&status=b              →  { status: { $in: ['a', 'b'] } }
   */
  filter() {
    const filterObj = {};

    for (const [key, value] of Object.entries(this.queryParams)) {
      if (RESERVED_PARAMS.has(key)) continue;

      // "price[gte]" (Express 5 "simple" parser keeps brackets in the key)
      const rangeMatch = key.match(/^([\w.]+)\[(\w+)\]$/);
      const field = rangeMatch ? rangeMatch[1] : key;

      if (!/^[\w.]+$/.test(field)) continue;        // no "$where", "$ne", etc.
      if (SENSITIVE_FIELD.test(field)) continue;    // no filtering on secrets
      if (this._lockedKeys.has(field)) continue;    // can't override the route's filter

      if (rangeMatch) {
        const op = rangeMatch[2];
        const num = Number(firstString(value));
        if (!RANGE_OPS.has(op) || Number.isNaN(num)) continue;
        filterObj[field] = { ...(filterObj[field] || {}), [`$${op}`]: num };
      } else if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        // Nested object from an extended parser: only allow range operators
        const ranges = {};
        for (const [op, v] of Object.entries(value)) {
          const num = Number(v);
          if (RANGE_OPS.has(op) && !Number.isNaN(num)) ranges[`$${op}`] = num;
        }
        if (Object.keys(ranges).length > 0) filterObj[field] = ranges;
      } else if (Array.isArray(value)) {
        filterObj[field] = { $in: value.map(String) };
      } else {
        filterObj[field] = String(value);
      }
    }

    if (Object.keys(filterObj).length > 0) {
      this.query = this.query.find(filterObj);
    }

    return this;
  }

  // ── Price range filter ────────────────────────────────────────────
  /**
   * URL: ?minPrice=100&maxPrice=500
   * Works on the `salePrice` field (or override the field name).
   */
  priceRange(field = 'salePrice') {
    const minPrice = Number(firstString(this.queryParams.minPrice));
    const maxPrice = Number(firstString(this.queryParams.maxPrice));
    const priceFilter = {};

    if (this.queryParams.minPrice && !Number.isNaN(minPrice)) priceFilter.$gte = minPrice;
    if (this.queryParams.maxPrice && !Number.isNaN(maxPrice)) priceFilter.$lte = maxPrice;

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
    const sortParam = firstString(this.queryParams.sort);
    const sortBy = sortParam
      ? String(sortParam)
          .split(',')
          .map((s) => s.trim())
          .filter((s) => /^-?[\w.]+$/.test(s) && !SENSITIVE_FIELD.test(s))
          .join(' ')
      : '';
    if (sortBy) {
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
    const fieldsParam = firstString(this.queryParams.fields);
    // Only plain inclusion of normal fields — no "+password" to unhide secrets
    const fields = fieldsParam
      ? String(fieldsParam)
          .split(',')
          .map((f) => f.trim())
          .filter((f) => /^[\w.]+$/.test(f) && !SENSITIVE_FIELD.test(f))
          .join(' ')
      : '';
    if (fields) {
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
