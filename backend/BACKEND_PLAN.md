# Backend Foundation Plan

Everything that must exist BEFORE any module is implemented. This is the shared infrastructure layer — every module depends on it.

---

## Step 1: Environment & Config

### 1A: `.env` file
```env
NODE_ENV=development
PORT=5000

# MongoDB
MONGO_URI=mongodb://localhost:27017/harsh-comm

# JWT
JWT_ACCESS_SECRET=your-access-secret
JWT_REFRESH_SECRET=your-refresh-secret
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Razorpay
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

# Redis
REDIS_URL=redis://localhost:6379

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

# Client
CLIENT_URL=http://localhost:5173
```

### 1B: `src/shared/config/env.js`
Centralized env loader. Validates all required env vars at startup — app crashes immediately if any are missing (fail fast, don't discover missing keys at runtime).

```js
// Reads process.env, validates, and exports a frozen config object
// Uses dotenv to load .env
// Groups: db, jwt, cloudinary, stripe, razorpay, redis, smtp, app
```

### 1C: `src/shared/config/db.js`
MongoDB connection via Mongoose.
- Connect with retry logic (3 attempts)
- Log connection success/failure
- Handle disconnection events
- Export the connect function (called in server.js)

### 1D: `package.json` updates
```json
{
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}
```
**Install**: `dotenv nodemon`(dev)

---

## Step 2: Centralized Error Handling

### 2A: `src/shared/utils/ApiError.js`
Custom error class that every module throws. Express catches it in the global error handler.

```js
class ApiError extends Error {
  constructor(statusCode, message, errors = [], stack = '') {
    super(message);
    this.statusCode = statusCode;
    this.success = false;
    this.errors = errors;       // field-level validation errors
    this.data = null;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  // Factory methods for common errors
  static badRequest(msg, errors)    → new ApiError(400, msg, errors)
  static unauthorized(msg)          → new ApiError(401, msg)
  static forbidden(msg)             → new ApiError(403, msg)
  static notFound(msg)              → new ApiError(404, msg)
  static conflict(msg)              → new ApiError(409, msg)
  static tooMany(msg)               → new ApiError(429, msg)
  static internal(msg)              → new ApiError(500, msg)
}
```

**Usage in any module**:
```js
throw ApiError.notFound('Product not found');
throw ApiError.badRequest('Invalid email', [{ field: 'email', message: 'Must be valid email' }]);
```

### 2B: `src/shared/utils/ApiResponse.js`
Standard success response wrapper. Every controller uses this — no raw `res.json()`.

```js
class ApiResponse {
  constructor(statusCode, data, message = 'Success') {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
  }

  // Factory methods
  static ok(data, message)          → new ApiResponse(200, data, message)
  static created(data, message)     → new ApiResponse(201, data, message)
  static noContent()                → new ApiResponse(204, null)
}
```

**Usage in any controller**:
```js
res.status(200).json(ApiResponse.ok(products, 'Products fetched'));
res.status(201).json(ApiResponse.created(user, 'User registered'));
```

### 2C: `src/shared/utils/asyncHandler.js`
Wraps async controller functions so we never write try-catch in controllers. Express 5 handles async errors natively, but this keeps the pattern explicit.

```js
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
```

**Usage**:
```js
// Without asyncHandler — repetitive try-catch
const getProducts = async (req, res, next) => {
  try {
    const products = await productService.getAll();
    res.json(ApiResponse.ok(products));
  } catch (err) {
    next(err);
  }
};

// With asyncHandler — clean
const getProducts = asyncHandler(async (req, res) => {
  const products = await productService.getAll();
  res.json(ApiResponse.ok(products));
});
// If productService.getAll() throws, asyncHandler catches it and calls next(err) automatically
```

### 2D: `src/shared/middleware/errorHandler.js`
The SINGLE global error handler. Mounted last in app.js. Catches every error from every module.

```js
const errorHandler = (err, req, res, next) => {
  // 1. If it's our ApiError, use its statusCode and message directly
  // 2. If it's a Mongoose ValidationError → transform to 400 with field errors
  // 3. If it's a Mongoose CastError (bad ObjectId) → 400 "Invalid ID"
  // 4. If it's a MongoDB 11000 (duplicate key) → 409 "Already exists"
  // 5. If it's a JWT TokenExpiredError → 401 "Token expired"
  // 6. If it's a JWT JsonWebTokenError → 401 "Invalid token"
  // 7. If it's a Multer error (file too large) → 400 "File too large"
  // 8. Anything else → 500 "Internal server error" (log full error in dev, hide in prod)

  // Response shape (always consistent):
  // {
  //   success: false,
  //   statusCode: 400,
  //   message: "Validation failed",
  //   errors: [{ field: "email", message: "Email is required" }],  // optional
  //   stack: "..."  // only in development
  // }
};
```

**Why centralized**: Every module just `throw`s errors. No module handles its own error responses. One place to change error format = changes everywhere.

---

## Step 3: Authentication & Authorization Middleware

### 3A: `src/shared/middleware/auth.js` — JWT Verify
Protects any route. Extracts token from `Authorization: Bearer <token>` header, verifies it, attaches user to `req.user`.

```js
const auth = asyncHandler(async (req, res, next) => {
  // 1. Get token from Authorization header
  // 2. If no token → throw ApiError.unauthorized('Login required')
  // 3. Verify token with JWT_ACCESS_SECRET
  // 4. Find user by decoded id, exclude password
  // 5. If user not found or deactivated → throw ApiError.unauthorized('User not found')
  // 6. Attach user to req: req.user = user
  // 7. next()
});
```

**Usage**: `router.get('/profile', auth, getProfile)`

### 3B: `src/shared/middleware/authorize.js` — Role Check
Checks if authenticated user has the required role(s). Always used AFTER `auth` middleware.

```js
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden(`Role '${req.user.role}' not allowed`);
    }
    next();
  };
};
```

**Usage**:
```js
router.post('/products', auth, authorize('admin', 'vendor'), createProduct);
router.get('/users', auth, authorize('admin'), getAllUsers);
router.get('/profile', auth, getProfile);  // any authenticated user
```

### 3C: `src/shared/middleware/validate.js` — Zod Validation
Generic middleware that validates `req.body`, `req.params`, or `req.query` against any Zod schema. Reused by every module.

```js
const validate = (schema) => (req, res, next) => {
  // schema is a Zod object with optional keys: body, params, query
  // 1. Parse each present key against corresponding req property
  // 2. On success → replace req.body/params/query with parsed (cleaned) data → next()
  // 3. On ZodError → throw ApiError.badRequest('Validation failed', formatted errors)
};
```

**Usage in any module**:
```js
// auth.validation.js
const registerSchema = z.object({
  body: z.object({
    firstName: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
  })
});

// auth.routes.js
router.post('/register', validate(registerSchema), register);
```

### 3D: `src/shared/middleware/upload.js` — File Upload (Multer)
Configurable Multer middleware for image uploads. Used by product, category, brand, banner, user avatar, review images.

```js
// Multer config with memory storage (buffer → Cloudinary)
// File filter: only images (jpeg, png, webp, gif)
// Size limit: 5MB per file

const upload = multer({ storage, fileFilter, limits });

// Export helpers:
upload.single('image')          // single file
upload.array('images', 10)      // multiple files (max 10)
upload.fields([...])            // named fields
```

**Usage**:
```js
router.post('/products', auth, authorize('admin'), upload.array('images', 10), createProduct);
router.put('/users/me/avatar', auth, upload.single('avatar'), updateAvatar);
```

---

## Step 4: Shared Utilities

### 4A: `src/shared/config/cloudinary.js`
Configure and export Cloudinary instance. Used by upload flows.

```js
// cloudinary.config({ cloud_name, api_key, api_secret })
// Export helper: uploadToCloudinary(fileBuffer, folder) → { url, public_id }
// Export helper: deleteFromCloudinary(public_id) → boolean
```

### 4B: `src/shared/utils/QueryBuilder.js`
Reusable class that builds Mongoose queries from request query params. Used by every listing endpoint.

```js
class QueryBuilder {
  constructor(query, queryParams) {
    this.query = query;          // Mongoose query (e.g. Product.find())
    this.queryParams = queryParams; // req.query
  }

  // Chainable methods:
  search(fields)    → text search across given fields ($regex)
  filter()          → auto-filter by any model field (exclude page, sort, limit, fields, search)
  sort()            → ?sort=price,-createdAt  (default: -createdAt)
  limitFields()     → ?fields=name,price,slug  (field projection)
  paginate()        → ?page=2&limit=20  (default: page 1, limit 10)
  priceRange()      → ?minPrice=100&maxPrice=500
  
  // Returns: { query, pagination: { page, limit, total, pages } }
}
```

**Usage in any service**:
```js
const builder = new QueryBuilder(Product.find({ status: 'active' }), req.query)
  .search(['name', 'description'])
  .filter()
  .sort()
  .paginate();

const products = await builder.query;
const pagination = await builder.getPagination();
```

### 4C: `src/shared/constants/index.js`
All magic strings/numbers in one place.

```js
module.exports = {
  ROLES: { ADMIN: 'admin', VENDOR: 'vendor', CUSTOMER: 'customer' },

  ORDER_STATUS: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    PROCESSING: 'processing',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled',
    RETURN_REQUESTED: 'return_requested',
    RETURNED: 'returned',
    REFUNDED: 'refunded',
  },

  PAYMENT_STATUS: {
    PENDING: 'pending',
    PAID: 'paid',
    FAILED: 'failed',
    REFUNDED: 'refunded',
    PARTIALLY_REFUNDED: 'partially_refunded',
  },

  PRODUCT_STATUS: { DRAFT: 'draft', ACTIVE: 'active', ARCHIVED: 'archived' },
  PRODUCT_TYPE: { SIMPLE: 'simple', VARIABLE: 'variable', DIGITAL: 'digital', GROUPED: 'grouped' },
  DISCOUNT_TYPE: { PERCENTAGE: 'percentage', FIXED: 'fixed' },
  COUPON_TYPE: { PERCENTAGE: 'percentage', FIXED: 'fixed', FREE_SHIPPING: 'free_shipping', BUY_X_GET_Y: 'buy_x_get_y' },
  ADDRESS_TYPE: { HOME: 'home', WORK: 'work', OTHER: 'other' },
  SHIPPING_CLASS: { STANDARD: 'standard', EXPRESS: 'express', OVERNIGHT: 'overnight' },
  BANNER_POSITION: { HERO: 'hero', SIDEBAR: 'sidebar', POPUP: 'popup' },
  NOTIFICATION_TYPE: { ORDER: 'order', PROMO: 'promo', STOCK: 'stock', SYSTEM: 'system' },

  PAGINATION: { DEFAULT_PAGE: 1, DEFAULT_LIMIT: 10, MAX_LIMIT: 100 },
  UPLOAD: { MAX_FILE_SIZE: 5 * 1024 * 1024, MAX_FILES: 10, ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] },
  JWT: { ACCESS_EXPIRY: '15m', REFRESH_EXPIRY: '7d' },
  STOCK: { LOW_THRESHOLD: 10 },
};
```

**Usage**: `const { ROLES, ORDER_STATUS } = require('../shared/constants');`

---

## Step 5: Entry Points

### 5A: `app.js` (at backend root)
Express app setup. Mounts all middleware and routes. Does NOT start server.

```js
// 1. Imports
// 2. Stripe webhook route (raw body) — MUST be before express.json()
// 3. Global middleware:
//    - cors (CLIENT_URL origin, credentials: true)
//    - express.json({ limit: '10mb' })
//    - express.urlencoded({ extended: true })
//    - cookieParser()
//    - morgan('dev') in development
//    - rate limiter (100 req/15min per IP)
// 4. API routes (mounted at /api/v1):
//    - /api/v1/auth
//    - /api/v1/users
//    - /api/v1/products
//    - /api/v1/categories
//    - /api/v1/cart
//    - /api/v1/wishlist
//    - /api/v1/orders
//    - /api/v1/payments
//    - /api/v1/coupons
//    - /api/v1/reviews
//    - /api/v1/shipping
//    - /api/v1/analytics
//    - /api/v1/brands
//    - /api/v1/tags
//    - /api/v1/collections
//    - /api/v1/notifications
//    - /api/v1/returns
//    - /api/v1/banners
//    - /api/v1/vendors
//    - /api/v1/pages
//    - /api/v1/settings
//    - /api/v1/activity-log
// 5. 404 handler for unknown routes
// 6. Global error handler (LAST)
// 7. Export app
```

### 5B: `server.js` (at backend root)
Starts the server. Connects to DB first.

```js
// 1. Load env vars (dotenv)
// 2. Import app, db config
// 3. Connect to MongoDB
// 4. Start server on PORT
// 5. Handle unhandled promise rejections (graceful shutdown)
// 6. Handle uncaught exceptions (log + exit)
```

### 5C: `src/routes.js` (centralized route registry)
Single file that imports all module routes and mounts them. Keeps app.js clean.

```js
const router = require('express').Router();

router.use('/auth',          require('./modules/auth/auth.routes'));
router.use('/users',         require('./modules/user/user.routes'));
router.use('/products',      require('./modules/product/product.routes'));
router.use('/categories',    require('./modules/category/category.routes'));
router.use('/cart',           require('./modules/cart/cart.routes'));
router.use('/wishlist',       require('./modules/wishlist/wishlist.routes'));
router.use('/orders',         require('./modules/order/order.routes'));
router.use('/payments',       require('./modules/payment/payment.routes'));
router.use('/coupons',        require('./modules/coupon/coupon.routes'));
router.use('/reviews',        require('./modules/review/review.routes'));
router.use('/shipping',       require('./modules/shipping/shipping.routes'));
router.use('/analytics',      require('./modules/analytics/analytics.routes'));
router.use('/brands',         require('./modules/brand/brand.routes'));
router.use('/tags',            require('./modules/tag/tag.routes'));
router.use('/collections',    require('./modules/collection/collection.routes'));
router.use('/notifications',  require('./modules/notification/notification.routes'));
router.use('/returns',         require('./modules/return/return.routes'));
router.use('/banners',         require('./modules/banner/banner.routes'));
router.use('/vendors',         require('./modules/vendor/vendor.routes'));
router.use('/pages',           require('./modules/page/page.routes'));
router.use('/settings',        require('./modules/settings/settings.routes'));
router.use('/activity-log',    require('./modules/activityLog/activityLog.routes'));

module.exports = router;

// In app.js: app.use('/api/v1', require('./src/routes'));
```

---

## Step 6: How Everything Connects (Flow)

```
Request hits Express
  │
  ├── Global middleware (cors, json, cookie, morgan, rate-limit)
  │
  ├── Route matched? ──No──→ 404 handler → errorHandler
  │        │
  │       Yes
  │        │
  ├── validate(schema)         → Zod checks body/params/query
  │        │ fail? → throws ApiError.badRequest → errorHandler
  │        │
  ├── auth                     → JWT verify, attach req.user
  │        │ fail? → throws ApiError.unauthorized → errorHandler
  │        │
  ├── authorize('admin')       → Role check
  │        │ fail? → throws ApiError.forbidden → errorHandler
  │        │
  ├── upload.array('images')   → Multer processes files
  │        │ fail? → throws MulterError → errorHandler
  │        │
  ├── controller               → Wrapped in asyncHandler
  │        │
  │        ├── calls service   → Business logic
  │        │     │
  │        │     ├── calls repository → DB query
  │        │     │     │ fail? → throws → asyncHandler catches → errorHandler
  │        │     │
  │        │     ├── throws ApiError if business rule fails
  │        │
  │        ├── res.json(ApiResponse.ok(data))
  │
  └── errorHandler             → Catches ALL errors, sends consistent JSON
```

---

## Implementation Order

| # | What | Files | Depends On |
|---|------|-------|------------|
| 1 | Env & DB | `.env`, `config/env.js`, `config/db.js`, `server.js` | nothing |
| 2 | Error classes | `ApiError.js`, `ApiResponse.js`, `asyncHandler.js` | nothing |
| 3 | Error handler middleware | `errorHandler.js` | ApiError |
| 4 | Auth middleware | `auth.js`, `authorize.js` | ApiError, asyncHandler |
| 5 | Validation middleware | `validate.js` | ApiError |
| 6 | Upload middleware | `upload.js`, `config/cloudinary.js` | ApiError |
| 7 | QueryBuilder | `QueryBuilder.js` | nothing |
| 8 | Constants | `constants/index.js` | nothing |
| 9 | Route registry | `src/routes.js` | nothing (empty routes ok) |
| 10 | App setup | `app.js` | all above |
| 11 | Verify | Start server, hit unknown route → get proper 404 JSON | all above |

Steps 1-8 are independent and can be built in parallel. Step 9-10 wire everything together. Step 11 verifies.

---

## What This Gives Every Future Module

Once this foundation is done, writing any new module is just:

```js
// product.controller.js
const asyncHandler = require('../../shared/utils/asyncHandler');
const ApiResponse = require('../../shared/utils/ApiResponse');
const productService = require('./product.service');

exports.getProducts = asyncHandler(async (req, res) => {
  const result = await productService.getAll(req.query);
  res.json(ApiResponse.ok(result.data, 'Products fetched'));
});

// product.service.js
const ApiError = require('../../shared/utils/ApiError');
const Product = require('./product.model');

exports.getById = async (id) => {
  const product = await Product.findById(id);
  if (!product) throw ApiError.notFound('Product not found');
  return product;
};

// product.routes.js
const auth = require('../../shared/middleware/auth');
const { authorize, hasPermission } = require('../../shared/middleware/authorize');
const validate = require('../../shared/middleware/validate');
const { createProductSchema } = require('./product.validation');

router.get('/', getProducts);                                                              // public
router.post('/', auth, hasPermission('product:create'), validate(createProductSchema), createProduct);  // needs product:create permission
router.delete('/:id', auth, hasPermission('product:delete'), deleteProduct);               // needs product:delete permission
router.get('/admin/users', auth, authorize('super_admin', 'admin'), getAllUsers);           // role-locked to admin+
```

**Authorization options:**
- `authorize('admin', 'super_admin')` — lock to specific roles
- `hasPermission('product:delete')` — granular permission check (admin/super_admin auto-pass)
- `hasAllPermissions('order:edit', 'order:view')` — require multiple permissions

Zero boilerplate. No try-catch. No manual error formatting. Just throw and return.

---

# Collection Relationship Map (22 Collections)

## All Collections

| # | Collection | Key References To | Type |
|---|-----------|-------------------|------|
| 1 | **users** | User (createdBy: self-ref for staff) | Core |
| 2 | **categories** | Category (parent: self-ref for tree) | Catalog |
| 3 | **brands** | — | Catalog |
| 4 | **tags** | — | Catalog |
| 5 | **products** | Category, Brand, Vendor | Catalog |
| 6 | **carts** | User, Product | Shopping |
| 7 | **wishlists** | User, Product | Shopping |
| 8 | **coupons** | User, Product, Category, Order | Shopping |
| 9 | **shipping_rates** | — | Config |
| 10 | **tax_rules** | — | Config |
| 11 | **orders** | User, Product | Transaction |
| 12 | **payments** | Order, User | Transaction |
| 13 | **reviews** | User, Product, Order | Post-order |
| 14 | **returns** | Order, User, Product | Post-order |
| 15 | **notifications** | User, Order?, Product? | Post-order |
| 16 | **banners** | — | Content |
| 17 | **pages** | — | Content |
| 18 | **collections** | Product | Content |
| 19 | **settings** | — | Config (singleton) |
| 20 | **vendors** | User | Multi-vendor |
| 21 | **activity_logs** | User | Audit |
| 22 | **analytics** | Product, Category | Aggregation |

## Visual Relationship Diagram

```
                    ┌──────────┐
                    │   USER   │◄──────────────────────────────────┐
                    └────┬─────┘                                   │
                         │ (createdBy: self-ref for staff)         │
         ┌───────────────┼───────────────┬──────────────┐         │
         ▼               ▼               ▼              ▼         │
    ┌─────────┐    ┌──────────┐    ┌──────────┐   ┌──────────┐   │
    │  CART   │    │ WISHLIST │    │  VENDOR  │   │ACTIVITY  │   │
    │(1:1 usr)│    │(1:1 usr) │    │(1:1 usr) │   │  LOG     │   │
    └────┬────┘    └────┬─────┘    └──────────┘   └──────────┘   │
         │              │                                         │
         ▼              ▼                                         │
    ┌─────────────────────────┐    ┌──────────┐   ┌──────────┐   │
    │       PRODUCT           │◄───│  BRAND   │   │   TAG    │   │
    │                         │    └──────────┘   └──────────┘   │
    │  ├─ category → CATEGORY │                                   │
    │  ├─ brand → BRAND       │    ┌──────────┐                   │
    │  ├─ vendor → VENDOR     │◄───│COLLECTION│ (many-to-many)    │
    │  ├─ tags[] (strings)    │    └──────────┘                   │
    │  ├─ variants[] (embed)  │                                   │
    │  └─ ratings{} (embed)   │                                   │
    └────────┬────────────────┘                                   │
             │                                                    │
    ┌────────┼────────────┬─────────────┐                        │
    ▼        ▼            ▼             ▼                        │
┌───────┐┌───────┐ ┌──────────┐  ┌──────────┐                   │
│ ORDER ││REVIEW │ │  COUPON  │  │  BANNER  │ (standalone)       │
│       ││       │ │          │  └──────────┘                    │
│ user→U││user→U │ │target:   │  ┌──────────┐                   │
│items[]││prod→P │ │ prod,cat │  │   PAGE   │ (standalone)       │
│coupon{}││order→O│ │usedBy→U,O│  └──────────┘                   │
│status[]│└───────┘ └──────────┘                                  │
└───┬────┘                                                        │
    │                                                             │
    ├──────────────┬──────────────┐                               │
    ▼              ▼              ▼                               │
┌────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│PAYMENT │  │  RETURN  │  │NOTIFIC.  │  │ANALYTICS │            │
│order→O │  │ order→O  │  │ user→U   │  │(aggreg.) │            │
│user→U──┘  │ user→U───┘  │ order?→O │  └──────────┘            │
└────────┘  └──────────┘  └──────────┘                           │
                                                                  │
    ┌──────────┐         ┌──────────┐  ┌──────────┐              │
    │ CATEGORY │◄─self── │ SHIPPING │  │   TAX    │ (config)     │
    │parent→Cat│         └──────────┘  └──────────┘              │
    └──────────┘         ┌──────────┐                             │
                         │ SETTINGS │  (singleton)                │
                         └──────────┘                             │
```

## Embedded vs Referenced

| Embedded (inside parent doc) | Referenced (ObjectId → another collection) |
|------------------------------|---------------------------------------------|
| User.addresses[] | Product → Category |
| User.preferences{} | Product → Brand |
| Product.variants[] | Product → Vendor |
| Product.images[] | Cart.items[].product → Product |
| Product.ratings{} | Order.user → User |
| Product.discount{} | Order.items[].product → Product |
| Product.dimensions{} | Review → User, Product, Order |
| Order.items[] (price snapshot) | Return → Order, User |
| Order.shippingAddress{} | Coupon.applicableTo → Product, Category |
| Order.billingAddress{} | Notification.user → User |
| Order.coupon{} | Payment → Order, User |
| Order.statusHistory[] | Vendor.user → User |
| Order.adminNotes[] | Collection.products → Product |
| Coupon.usedBy[] | ActivityLog.user → User |
| Coupon.applicableTo{} | User.createdBy → User |
| Shipping.zones[] | Category.parent → Category |
| Return.items[] | |
| Notification.metadata{} | |
| Vendor.bankDetails{} | |
| Collection.rules{} | |

## Slug Strategy (All Slugged Collections)

Slugs are used for SEO-friendly URLs. By default auto-generated from name, but **always editable manually** by admin.

### How It Works

```js
// In model (pre-validate hook — runs before save)
// 1. If slug is provided by admin → use it as-is (sanitize only)
// 2. If slug is empty → auto-generate from name using slugify
// 3. If slug already exists in DB → append counter: "iphone-16" → "iphone-16-2"

productSchema.pre('validate', async function () {
  if (!this.slug || this.slug.trim() === '') {
    // Auto-generate from name
    this.slug = slugify(this.name, { lower: true, strict: true });
  } else {
    // Admin provided custom slug — just sanitize it
    this.slug = slugify(this.slug, { lower: true, strict: true });
  }

  // Handle duplicates — append counter if slug exists
  const existing = await this.constructor.findOne({
    slug: this.slug,
    _id: { $ne: this._id }, // exclude self on update
  });
  if (existing) {
    this.slug = `${this.slug}-${Date.now().toString(36)}`;
  }
});
```

### Collections That Use Slugs

| Collection | Auto-generated From | Editable? | URL Pattern |
|-----------|-------------------|-----------|-------------|
| **products** | `name` | Yes — admin can set custom slug | `/products/:slug` |
| **categories** | `name` | Yes — admin can set custom slug | `/categories/:slug` |
| **brands** | `name` | Yes — admin can set custom slug | `/brands/:slug` |
| **tags** | `name` | Yes — admin can set custom slug | `/tags/:slug` |
| **pages** | `title` | Yes — admin can set custom slug | `/pages/:slug` |
| **collections** | `name` | Yes — admin can set custom slug | `/collections/:slug` |
| **vendors** | `storeName` | Yes — vendor can set custom storeSlug | `/vendors/:storeSlug` |

### API Behavior

```
POST /api/v1/products
  body: { name: "iPhone 16 Pro", slug: "" }          → slug auto = "iphone-16-pro"
  body: { name: "iPhone 16 Pro", slug: "ip16pro" }   → slug = "ip16pro" (custom)
  body: { name: "iPhone 16 Pro" }                     → slug auto = "iphone-16-pro" (field absent)

PUT /api/v1/products/:id
  body: { slug: "new-custom-slug" }                   → slug updated to "new-custom-slug"
  body: { name: "iPhone 16 Pro Max" }                 → slug NOT changed (only changes if slug field sent)
  body: { slug: "" }                                  → slug re-generated from current name
```

### Validation (Zod)

```js
// In validation schemas — slug is always optional
slug: z.string()
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase, alphanumeric with hyphens only')
  .optional()
  .or(z.literal(''))  // allow empty string to trigger auto-generation
```

### Shared Helper: `src/utils/generateSlug.js`

Reusable function used by all slugged models to avoid duplicating the pre-validate logic:

```js
// generateSlug(name, slug, Model, excludeId)
// → Returns final slug (custom or auto-generated, with duplicate check)
```

This file will be created once and imported by every model that uses slugs.

---

## Key Indexes

| Collection | Index | Type |
|-----------|-------|------|
| users | email | unique |
| categories | slug | unique |
| categories | parent | regular |
| brands | slug | unique |
| tags | slug | unique |
| products | slug | unique |
| products | sku | unique |
| products | category, status, salePrice | compound |
| products | name, description | text (search) |
| carts | user | unique |
| wishlists | user | unique |
| orders | orderNumber | unique |
| orders | user | regular |
| coupons | code | unique |
| reviews | (user, product) | compound unique |
| notifications | user, isRead | compound |
| collections | slug | unique |
| pages | slug | unique |
| vendors | user | unique |
| vendors | storeSlug | unique |
| activity_logs | user, createdAt | compound |
| settings | key | unique |

---

# Module Implementation Order: 8 Batches

## BATCH 1: Auth + User
**Modules**: `auth`, `user`
**Why first**: Every module depends on User model + JWT authentication.

| File | What |
|------|------|
| auth/auth.model.js | User schema — the most critical file. All fields, pre-save hook for password hash, instance methods (comparePassword, generateAccessToken, generateRefreshToken) |
| auth/auth.validation.js | Zod: register, login, forgotPassword, resetPassword, changePassword |
| auth/auth.repository.js | findByEmail, findById, create, updateRefreshToken, updatePassword |
| auth/auth.service.js | register, login, refreshToken, logout, forgotPassword, resetPassword, changePassword |
| auth/auth.controller.js | asyncHandler + ApiResponse for all auth endpoints |
| auth/auth.routes.js | POST /register, /login, /refresh-token, /logout, /forgot-password, /reset-password, PUT /change-password, GET /me |
| user/user.validation.js | Zod: updateProfile, updateAddress, createStaff |
| user/user.repository.js | findAll (QueryBuilder), address CRUD, staff queries |
| user/user.service.js | Profile CRUD, avatar upload, address mgmt, staff mgmt (create sub_admin/editor with permissions) |
| user/user.controller.js | Profile + address + staff endpoints |
| user/user.routes.js | /me/*, /staff/*, /admin/* with role/permission guards |

**After batch**: Full auth flow + profile + address + staff management testable.

---

## BATCH 2: Category, Brand, Tag
**Modules**: `category`, `brand`, `tag`
**Why**: Simple CRUD, needed before Product.

All three follow identical 6-file pattern. Category has extra complexity: self-referencing parent for tree structure + `getTreeStructure()` method.

**After batch**: Admin can create catalog foundations.

---

## BATCH 3: Product
**Modules**: `product`
**Why alone**: Most complex single module. References category, brand.

7+ files including inventory.service.js and relatedProducts.service.js. Variant management, image upload/reorder, QueryBuilder for search/filter/sort/paginate.

**After batch**: Full product catalog is browsable + manageable.

---

## BATCH 4: Cart, Wishlist, Coupon
**Modules**: `cart`, `wishlist`, `coupon`
**Why together**: Pre-order shopping. All depend on Product.

Cart: one-per-user, stock validation, price recalculation.
Wishlist: simple product list, move-to-cart.
Coupon: types (percentage/fixed/free_shipping/buy_x_get_y), targeting, validation.

**After batch**: Shopping flow works up to checkout.

---

## BATCH 5: Shipping, Tax, Order, Payment
**Modules**: `shipping`, `tax`, `order`, `payment`
**Why together**: Tightly coupled. Order orchestrates all three.

Build order: shipping → tax → order → payment.
Order service is the most complex: cart validation → coupon → shipping → tax → stock reserve → create order → clear cart (MongoDB transaction).

**Install**: `stripe razorpay nanoid`

**After batch**: Full checkout-to-payment flow.

---

## BATCH 6: Review, Return, Notification
**Modules**: `review`, `return`, `notification`
**Why after orders**: Trigger after order events.

Review: verified purchase, rating recalculation, moderation.
Return: state machine (requested → approved → shipped_back → completed).
Notification: REST polling API, Socket.io placeholder.

**After batch**: Post-purchase features complete.

---

## BATCH 7: Banner, Page, Collection, Settings
**Modules**: `banner`, `page`, `collection`, `settings`
**Why here**: CMS/content modules. Low complexity.

Collection: manual (admin picks) + auto (rule-based queries).
Settings: singleton document pattern.

**After batch**: All storefront content manageable.

---

## BATCH 8: Vendor, ActivityLog, Analytics
**Modules**: `vendor`, `activityLog`, `analytics`
**Why last**: Cross-cutting, depend on everything.

Vendor: apply → approve, scoped views.
ActivityLog: audit trail middleware.
Analytics: MongoDB aggregation pipelines.

**After batch**: Backend is 100% complete. Ready for Admin Dashboard → Frontend.
