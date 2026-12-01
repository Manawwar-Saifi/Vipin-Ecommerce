# Harsh-Comm Backend

Shopify-like e-commerce platform backend built with Node.js, Express 5, and MongoDB.

## Tech Stack

- **Runtime**: Node.js (ES Modules)
- **Framework**: Express 5
- **Database**: MongoDB (Mongoose 9)
- **Auth**: JWT (access + refresh tokens)
- **Validation**: Zod
- **File Upload**: Multer + Cloudinary
- **Architecture**: Module-based (Controller → Service → Repository)

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment file and fill in values
cp .env.example .env

# Seed super admin account
npm run seed:admin

# Start development server
npm run dev

# Run tests
npm run test:auth
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with nodemon (auto-reload) |
| `npm start` | Start in production mode |
| `npm run seed:admin` | Create super_admin account |
| `npm run test:auth` | Auth + User module tests (40 assertions) |
| `npm run test:catalog` | Category + Brand + Tag tests (40 assertions) |
| `npm run test:product` | Product module tests (42 assertions) |
| `npm run test:shopping` | Cart + Wishlist + Coupon tests (37 assertions) |
| `npm run test:order` | Shipping + Order + Payment tests (36 assertions) |
| `npm run test:postorder` | Review + Return + Notification tests (40 assertions) |
| `npm run test:content` | Banner + Page + Collection + Settings tests (35 assertions) |
| `npm run test:advanced` | Vendor + ActivityLog + Analytics tests (37 assertions) |
| `npm run test:integration` | Full end-to-end integration test (62 assertions) |

**Total: 369 assertions across 9 test suites, 0 failures.**

## API Base URL

```
http://localhost:5000/api/v1
```

## Health Check

```
GET /api/v1/health
→ { "status": "ok", "timestamp": "..." }
```

---

## Auth Endpoints

All auth routes: `/api/v1/auth`

### Register

```
POST /api/v1/auth/register
Content-Type: application/json

{
  "firstName": "Harsh",
  "lastName": "Kumar",
  "email": "harsh@example.com",
  "password": "Test@1234",
  "phone": "+91-9999999999"    // optional
}

→ 201 {
  "success": true,
  "data": {
    "user": { "firstName", "lastName", "email", "role": "customer", ... },
    "accessToken": "eyJhbG..."
  },
  "message": "Registration successful. Please verify your email"
}
```

**Password rules**: Min 8 chars, at least 1 uppercase, 1 lowercase, 1 number.

### Login

```
POST /api/v1/auth/login

{
  "email": "harsh@example.com",
  "password": "Test@1234"
}

→ 200 {
  "data": {
    "user": { ... },
    "accessToken": "eyJhbG..."
  }
}
```

Refresh token is set as an httpOnly signed cookie automatically.

### Refresh Token

```
POST /api/v1/auth/refresh-token

(no body — reads refresh token from cookie)

→ 200 { "data": { "accessToken": "eyJhbG..." } }
```

### Logout (Auth required)

```
POST /api/v1/auth/logout
Authorization: Bearer <accessToken>

→ 200 { "message": "Logged out successfully" }
```

### Forgot Password

```
POST /api/v1/auth/forgot-password

{ "email": "harsh@example.com" }

→ 200 { "message": "If an account exists with that email, a reset link has been sent" }
```

Always returns 200 (security — don't reveal if email exists). Token logged to console in dev mode.

### Reset Password

```
POST /api/v1/auth/reset-password/:token

{ "password": "NewPass@123" }

→ 200 { "message": "Password reset successful" }
```

### Change Password (Auth required)

```
PUT /api/v1/auth/change-password
Authorization: Bearer <accessToken>

{
  "currentPassword": "Test@1234",
  "newPassword": "NewPass@123"
}

→ 200 { "message": "Password changed successfully" }
```

### Verify Email

```
GET /api/v1/auth/verify-email/:token

→ 200 { "message": "Email verified successfully" }
```

### Resend Verification

```
POST /api/v1/auth/resend-verification

{ "email": "harsh@example.com" }

→ 200 { "message": "Verification email sent" }
```

### Get Current User (Auth required)

```
GET /api/v1/auth/me
Authorization: Bearer <accessToken>

→ 200 { "data": { "firstName", "lastName", "email", "role", "addresses", ... } }
```

---

## User Endpoints

All user routes: `/api/v1/users` (auth required for all)

### Profile

```
GET  /api/v1/users/me                    → Get profile
PUT  /api/v1/users/me                    → Update profile (firstName, lastName, phone, preferences)
PUT  /api/v1/users/me/avatar             → Upload avatar (multipart/form-data, field: "avatar")
DELETE /api/v1/users/me                  → Deactivate account
```

### Addresses

```
GET    /api/v1/users/me/addresses                    → Get all addresses
POST   /api/v1/users/me/addresses                    → Add address
PUT    /api/v1/users/me/addresses/:addressId          → Update address
DELETE /api/v1/users/me/addresses/:addressId          → Delete address
PUT    /api/v1/users/me/addresses/:addressId/default  → Set as default
```

**Add address body**:
```json
{
  "fullName": "Harsh Kumar",
  "phone": "+91-9999999999",
  "addressLine1": "123 Main St",
  "addressLine2": "",
  "city": "Mumbai",
  "state": "Maharashtra",
  "postalCode": "400001",
  "country": "India",
  "type": "home",
  "isDefault": false
}
```

First address is automatically set as default. Address types: `home`, `work`, `other`.

---

## Staff Management (Admin only)

Routes for `super_admin` and `admin` roles:

```
GET    /api/v1/users/staff                        → List all staff
POST   /api/v1/users/staff                        → Create sub_admin/editor
PUT    /api/v1/users/staff/:id/permissions         → Update permissions
PUT    /api/v1/users/staff/:id/role                → Change role
DELETE /api/v1/users/staff/:id                     → Remove staff access
GET    /api/v1/users/customers                     → List all customers
```

### Create Staff

```
POST /api/v1/users/staff
Authorization: Bearer <adminToken>

{
  "firstName": "Editor",
  "lastName": "User",
  "email": "editor@example.com",
  "password": "Test@1234",
  "role": "editor",
  "permissions": ["product:view", "product:create", "product:edit"]
}

→ 201 { "data": { "role": "editor", "permissions": [...], ... } }
```

### Admin Management (super_admin only)

```
POST   /api/v1/users/admin          → Create admin (full access)
DELETE /api/v1/users/admin/:id       → Delete admin
```

---

## Role Hierarchy

| Role | Access | Created By |
|------|--------|-----------|
| `super_admin` | Full access | Seed script only |
| `admin` | Full access | super_admin |
| `sub_admin` | Custom permissions | admin / super_admin |
| `editor` | Content permissions | admin / super_admin |
| `vendor` | Own store only | Self-register (future) |
| `customer` | Shop, review, order | Self-register |

## Available Permissions

```
product:view, product:create, product:edit, product:delete
category:view, category:create, category:edit, category:delete
order:view, order:edit, order:delete
user:view, user:edit, user:delete
coupon:view, coupon:create, coupon:edit, coupon:delete
review:view, review:moderate
banner:view, banner:create, banner:edit, banner:delete
page:view, page:create, page:edit, page:delete
analytics:view
settings:view, settings:edit
vendor:view, vendor:approve
return:view, return:manage
activity_log:view
```

---

## Category Endpoints

Routes: `/api/v1/categories`

### Public
```
GET  /categories                 → List all (supports ?search, ?page, ?limit, ?sort, ?isActive)
GET  /categories/tree            → Full hierarchical tree (nested children)
GET  /categories/slug/:slug      → Get by slug
GET  /categories/:id             → Get by ID
GET  /categories/:id/children    → Get direct children of a category
```

### Admin (requires `category:create/edit/delete` permission)
```
POST   /categories               → Create (multipart: image file + JSON body)
PUT    /categories/:id            → Update (multipart: image file + JSON body)
DELETE /categories/:id            → Delete (children move to grandparent)
```

**Create/Update body**:
```json
{
  "name": "Electronics",
  "slug": "",
  "description": "Electronic items",
  "parent": null,
  "icon": "laptop",
  "isActive": true,
  "sortOrder": 0,
  "metaTitle": "Shop Electronics",
  "metaDescription": "Best electronics online"
}
```

**Slug behavior**: If `slug` is empty or omitted → auto-generated from `name`. If provided → used as-is (sanitized). Editable anytime via PUT.

---

## Product Endpoints

Routes: `/api/v1/products`

### Public (active products only)
```
GET  /products                        → List active products (?search, ?page, ?limit, ?sort, ?category, ?brand, ?minPrice, ?maxPrice, ?tags)
GET  /products/featured               → Featured products (?limit)
GET  /products/new-arrivals           → Recently published (?limit)
GET  /products/best-sellers           → Top selling (?limit)
GET  /products/deals                  → Products with sale price < regular price (?limit)
GET  /products/slug/:slug             → Get by slug
GET  /products/:id                    → Get by ID
GET  /products/:id/related            → Related products (?limit, default 8)
```

### Admin (requires `product:create/edit/delete` permission)
```
GET    /products/admin/all            → All products including draft/archived
POST   /products                      → Create product
PUT    /products/:id                  → Update product
DELETE /products/:id                  → Soft delete (set status=archived)
DELETE /products/:id/permanent        → Hard delete (removes from DB + Cloudinary images)
PUT    /products/:id/featured         → Toggle featured status
```

### Images (requires `product:edit`)
```
POST   /products/:id/images           → Upload images (multipart, field: "images", max 10)
DELETE /products/:id/images/:imageId   → Remove image
PUT    /products/:id/images/reorder    → Reorder images { "imageIds": ["id1", "id2", ...] }
```

### Variants (requires `product:edit`)
```
POST   /products/:id/variants                 → Add variant
PUT    /products/:id/variants/:variantId       → Update variant
DELETE /products/:id/variants/:variantId       → Remove variant
PUT    /products/:id/variants/bulk             → Bulk update { "variants": [{ "_id", "stock", "salePrice" }] }
```

### Create Product Body
```json
{
  "name": "iPhone 16 Pro",
  "slug": "",
  "regularPrice": 129900,
  "salePrice": 119900,
  "costPrice": 95000,
  "category": "categoryId",
  "brand": "brandId",
  "tags": ["flagship", "new-arrival"],
  "sku": "IPH16PRO",
  "stock": 50,
  "description": "Full description...",
  "shortDescription": "Short summary",
  "status": "active",
  "type": "simple",
  "isFeatured": false,
  "trackInventory": true
}
```

### Add Variant Body
```json
{
  "attributes": [
    { "key": "Storage", "value": "256GB" },
    { "key": "Color", "value": "Natural Titanium" }
  ],
  "regularPrice": 129900,
  "salePrice": 119900,
  "sku": "IPH16PM-256-NAT",
  "stock": 25
}
```
Variant `name` is auto-generated from attributes: `"256GB / Natural Titanium"`.

### Product Types
| Type | Description |
|------|------------|
| `simple` | No variants, single price/stock |
| `variable` | Has variants with independent pricing/stock |
| `digital` | Non-physical, downloadable |
| `grouped` | Bundle of products |

### Pricing Logic
- `regularPrice` → MRP (required)
- `salePrice` → Current selling price (optional, shown with strikethrough on regularPrice)
- `costPrice` → Purchase cost (admin only, for profit margin calculation)
- Discount % auto-calculated: `(regular - sale) / regular * 100`

---

## Cart Endpoints

Routes: `/api/v1/cart` (all require auth)

```
GET    /cart                    → Get user's cart (populated products)
POST   /cart/add                → Add item { product, variant?, quantity }
PUT    /cart/items/:itemId      → Update quantity { quantity }
DELETE /cart/items/:itemId      → Remove item
DELETE /cart/clear              → Clear entire cart
POST   /cart/merge              → Merge guest cart on login { items: [{ product, variant?, quantity }] }
POST   /cart/validate           → Validate all items (stock check + price refresh) before checkout
```

Cart totals (`totalPrice`, `totalItems`) are auto-calculated virtuals.

---

## Wishlist Endpoints

Routes: `/api/v1/wishlist` (all require auth)

```
GET    /wishlist                        → Get wishlist (populated products)
POST   /wishlist/add                    → Add product { product }
DELETE /wishlist/:productId             → Remove product
POST   /wishlist/:productId/move-to-cart → Move to cart (removes from wishlist, adds to cart)
```

---

## Coupon Endpoints

Routes: `/api/v1/coupons`

### Customer (auth required)
```
POST  /coupons/validate         → Validate coupon against cart { code }
→ { code, type, value, discountAmount, cartTotal, newTotal }
```

### Admin (requires `coupon:create/edit/delete` permission)
```
GET    /coupons                 → List all coupons (?search, ?page, ?limit)
GET    /coupons/:id             → Get by ID
POST   /coupons                 → Create coupon
PUT    /coupons/:id             → Update coupon
DELETE /coupons/:id             → Delete coupon
```

### Create Coupon Body
```json
{
  "code": "SAVE20",
  "type": "percentage",
  "value": 20,
  "minOrderAmount": 5000,
  "maxDiscountAmount": 10000,
  "usageLimit": 100,
  "usageLimitPerUser": 1,
  "startsAt": "2026-04-01T00:00:00Z",
  "expiresAt": "2026-12-31T23:59:59Z",
  "applicableTo": {
    "products": [],
    "categories": [],
    "minQuantity": 0
  }
}
```

### Coupon Types
| Type | Behavior |
|------|----------|
| `percentage` | X% off cart total (capped by maxDiscountAmount) |
| `fixed` | Flat ₹X off |
| `free_shipping` | Zeroes shipping cost |
| `buy_x_get_y` | Discount = coupon value (simplified) |

---

## Brand Endpoints

Routes: `/api/v1/brands`

### Public
```
GET  /brands                     → List all (supports ?search, ?page, ?limit)
GET  /brands/slug/:slug          → Get by slug
GET  /brands/:id                 → Get by ID
```

### Admin (requires permission)
```
POST   /brands                   → Create (multipart: logo file + JSON body)
PUT    /brands/:id               → Update
DELETE /brands/:id               → Delete
```

**Body**: `{ "name", "slug", "description", "website", "isActive" }`

---

## Tag Endpoints

Routes: `/api/v1/tags`

### Public
```
GET  /tags                       → List all (supports ?search, ?page, ?limit)
GET  /tags/:id                   → Get by ID
```

### Admin (requires permission)
```
POST   /tags                     → Create
PUT    /tags/:id                 → Update
DELETE /tags/:id                 → Delete
```

**Body**: `{ "name", "slug", "isActive" }`

---

## Shipping Endpoints

Routes: `/api/v1/shipping`

### Public
```
GET  /shipping                → Active shipping methods (for checkout)
```

### Admin (requires `settings:view/edit`)
```
GET    /shipping/all          → All methods (including inactive)
GET    /shipping/:id          → Get by ID
POST   /shipping              → Create method { name, type, baseRate, perKgRate, freeAbove, estimatedDays }
PUT    /shipping/:id          → Update
DELETE /shipping/:id          → Delete
```

Types: `standard`, `express`, `overnight`. Free shipping auto-applied if order exceeds `freeAbove` threshold.

---

## Order Endpoints

Routes: `/api/v1/orders` (all require auth)

### Customer
```
POST   /orders                       → Place order (from cart)
GET    /orders/my                    → My orders (?page, ?limit, ?sort)
GET    /orders/my/:orderNumber       → My order by order number
POST   /orders/:id/cancel            → Cancel order { reason }
```

### Admin (requires `order:view/edit/delete`)
```
GET    /orders                       → All orders (?search, ?page, ?orderStatus, ?paymentStatus)
GET    /orders/:id                   → Order detail
PUT    /orders/:id/status            → Update status { status, note, trackingNumber? }
POST   /orders/:id/admin-cancel      → Admin cancel { reason }
POST   /orders/:id/notes             → Add admin note { note }
```

### Place Order Body
```json
{
  "shippingAddress": {
    "fullName": "Harsh Kumar", "phone": "+91-9999999999",
    "addressLine1": "123 Main St", "city": "Mumbai",
    "state": "Maharashtra", "postalCode": "400001", "country": "India"
  },
  "paymentMethod": "cod",
  "shippingMethod": "standard",
  "couponCode": "FLAT1000",
  "customerNote": "Please gift wrap"
}
```

### Order Lifecycle
```
pending → confirmed → processing → shipped → delivered
pending/confirmed → cancelled (customer or admin)
delivered → return_requested → returned → refunded
```

COD orders auto-mark as `paid` on delivery. Stock decrements on order, restores on cancel.

---

## Payment Endpoints

Routes: `/api/v1/payments` (all require auth)

```
POST  /payments/create-intent    → Create payment intent { orderId }
POST  /payments/confirm          → Confirm payment { orderId, paymentId, method }
GET   /payments/order/:id        → Get payment for order (admin)
```

Payment methods: `cod`, `stripe`, `razorpay`. Stripe/Razorpay configured via .env (returns clear error if not set).

---

## Review Endpoints

Routes: `/api/v1/reviews`

### Public
```
GET  /reviews/product/:productId    → Reviews for a product (?page, ?limit, ?sort)
```

### Customer (auth)
```
POST   /reviews                     → Create { product, rating(1-5), title?, comment? }
PUT    /reviews/:id                 → Update own review
DELETE /reviews/:id                 → Delete own review
POST   /reviews/:id/helpful         → Toggle helpful vote
POST   /reviews/:id/report          → Report review
GET    /reviews/my                  → My reviews
```

### Admin (`review:view/moderate`)
```
GET    /reviews/admin/all           → All reviews (?adminApproved, ?page)
PUT    /reviews/:id/moderate        → { approved: true/false }
DELETE /reviews/:id/admin           → Force delete
```

Verified purchase auto-detected. Product `ratings` auto-recalculated on every change.

---

## Return Endpoints

Routes: `/api/v1/returns` (all auth)

### Customer
```
POST  /returns       → { orderId, reason, items: [{ product, quantity }] }
GET   /returns/my    → My returns
```

### Admin (`return:view/manage`)
```
GET   /returns            → All (?status, ?page)
GET   /returns/:id        → Detail
PUT   /returns/:id/status → { status, note?, refundAmount? }
```

Flow: `requested → approved → shipped_back → received → completed`. Stock restored on completion.

---

## Notification Endpoints

Routes: `/api/v1/notifications` (all auth)

```
GET    /notifications               → My notifications (?limit=20)
GET    /notifications/unread-count  → Unread badge count
PUT    /notifications/:id/read      → Mark one as read
PUT    /notifications/read-all      → Mark all as read
DELETE /notifications/:id           → Delete
```

Types: `order`, `promo`, `stock`, `system`.

---

## Banner Endpoints

Routes: `/api/v1/banners`

```
GET  /banners                   → Active banners (public, ?position=hero|sidebar|popup)
GET  /banners/all               → All banners (admin)
POST /banners                   → Create (admin, multipart: image + body)
PUT  /banners/:id               → Update (admin)
DELETE /banners/:id             → Delete (admin)
```

Supports date scheduling (`startDate`/`endDate`). Positions: `hero`, `sidebar`, `popup`.

---

## Page Endpoints

Routes: `/api/v1/pages`

```
GET  /pages                     → Published pages (public)
GET  /pages/slug/:slug          → Page by slug (public)
GET  /pages/all                 → All pages including drafts (admin)
POST /pages                     → Create (admin) { title, slug?, content, isPublished }
PUT  /pages/:id                 → Update (admin)
DELETE /pages/:id               → Delete (admin)
```

---

## Collection Endpoints

Routes: `/api/v1/collections`

```
GET  /collections               → Active collections with products (public)
GET  /collections/slug/:slug    → By slug (public)
GET  /collections/all           → All (admin)
POST /collections               → Create { name, type: "manual"|"auto", rules? }
PUT  /collections/:id           → Update
DELETE /collections/:id         → Delete
POST /collections/:id/products        → Add product (manual only) { product }
DELETE /collections/:id/products/:pid → Remove product
POST /collections/:id/sync           → Sync auto collection (re-queries by rules)
```

Auto collection rules: `[{ field: "tags", operator: "in", value: ["flagship"] }]`

---

## Settings Endpoints

Routes: `/api/v1/settings`

```
GET  /settings                  → Get store settings (public — storefront needs it)
PUT  /settings                  → Update settings (admin, `settings:edit`)
```

Singleton document — auto-creates with defaults on first GET. Fields: `storeName`, `currency`, `defaultTaxRate`, `socialLinks`, `maintenanceMode`, etc.

---

## Vendor Endpoints

Routes: `/api/v1/vendors`

### Public
```
GET  /vendors/store/:slug       → View approved vendor store
```

### Customer (auth)
```
POST /vendors/apply             → Apply as vendor { storeName, description, bankDetails }
GET  /vendors/me                → Get own vendor profile
PUT  /vendors/me                → Update own profile
```

### Admin (`vendor:view/approve`)
```
GET  /vendors                   → List all vendors (?status, ?search, ?page)
GET  /vendors/:id               → Vendor detail
PUT  /vendors/:id               → Approve/reject/suspend { status, commissionPercentage }
```

On approval: user role auto-changes to `vendor`. On suspend: reverts to `customer`.

---

## Activity Log Endpoints

Routes: `/api/v1/activity-log` (admin, `activity_log:view`)

```
GET  /activity-log              → All logs (?user, ?action, ?entity, ?page, ?sort)
```

Log entries created by services: `{ user, action, entity, entityId, description, ip, userAgent }`. Actions: `create`, `update`, `delete`, `login`, `status_change`.

---

## Analytics Endpoints

Routes: `/api/v1/analytics` (admin, `analytics:view`)

All endpoints support `?startDate=2026-01-01&endDate=2026-12-31`.

```
GET  /analytics/overview            → { totalRevenue, totalOrders, avgOrderValue, totalCustomers, totalProducts }
GET  /analytics/sales               → Revenue over time (?period=daily|weekly|monthly)
GET  /analytics/orders              → Order status breakdown
GET  /analytics/top-products        → Top selling products (?limit=10)
GET  /analytics/top-categories      → Categories by product count
GET  /analytics/customers           → Customer growth (?period=daily|weekly|monthly)
GET  /analytics/revenue-by-payment  → Revenue by payment method (COD/Stripe/Razorpay)
```

---

## Error Response Format

All errors follow a consistent shape:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "body.email", "message": "Invalid email address" },
    { "field": "body.password", "message": "Password must be at least 8 characters" }
  ]
}
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / validation error |
| 401 | Unauthorized (no token / invalid token) |
| 403 | Forbidden (wrong role / missing permission) |
| 404 | Not found |
| 409 | Conflict (duplicate email, etc.) |
| 429 | Rate limited |
| 500 | Server error |

---

## Project Structure

```
backend/
├── app.js                    ← Express app setup
├── server.js                 ← Server entry point
├── .env                      ← Environment variables
├── src/
│   ├── config/               ← env, db, cloudinary, redis, stripe, razorpay
│   ├── constants/            ← All enums and magic values
│   ├── middleware/            ← auth, authorize, validate, errorHandler, upload
│   ├── utils/                ← ApiError, ApiResponse, asyncHandler, QueryBuilder
│   ├── seed/                 ← Admin seed script
│   ├── templates/            ← Email HTML templates
│   ├── test/                 ← Test scripts
│   ├── modules/
│   │   ├── auth/             ← model, validation, repository, service, controller, routes
│   │   ├── user/             ← validation, repository, service, controller, routes
│   │   ├── category/         ← Hierarchical tree + image upload
│   │   ├── brand/            ← CRUD + logo upload
│   │   ├── tag/              ← Lightweight product labels
│   │   ├── product/          ← Variants, pricing, inventory, related products
│   │   ├── cart/             ← Add/merge/validate, stock checks
│   │   ├── wishlist/         ← Product list + move-to-cart
│   │   ├── coupon/           ← 4 types, targeting, validation
│   │   ├── shipping/         ← Rate calculation by method/weight/zone
│   │   ├── tax/              ← Region-based tax (internal service)
│   │   ├── order/            ← Full checkout orchestration, status lifecycle
│   │   ├── payment/          ← COD + Stripe/Razorpay stubs
│   │   ├── review/           ← Verified purchase, rating aggregation
│   │   ├── return/           ← State machine, stock restore
│   │   ├── notification/     ← REST polling + Socket.io placeholder
│   │   ├── banner/           ← Hero/sidebar/popup with scheduling
│   │   ├── page/             ← Static CMS pages
│   │   ├── collection/       ← Manual + auto (rule-based) product groups
│   │   ├── settings/         ← Singleton store configuration
│   │   ├── vendor/           ← Apply/approve/suspend, role management
│   │   ├── activityLog/      ← Audit trail for admin actions
│   │   └── analytics/        ← MongoDB aggregation dashboards
│   └── routes.js             ← Centralized route registry
```

## Architecture Per Module

```
Route → validate(zodSchema) → auth → authorize/hasPermission → controller → service → repository → DB
```

- **Model**: Mongoose schema + indexes
- **Validation**: Zod schemas for request body/params/query
- **Repository**: DB queries only (no business logic)
- **Service**: Business logic (calls repository, throws ApiError on failures)
- **Controller**: HTTP layer (asyncHandler wrapper, ApiResponse returns)
- **Routes**: Wires middleware chain
