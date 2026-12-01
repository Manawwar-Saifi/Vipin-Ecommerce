# Harsh-Ecomm: Full-Scale E-Commerce System Plan (Shopify-like)

## Context
Build a scalable, modular, production-grade eCommerce platform with analytics, similar to Shopify. Module-based architecture with Controller > Service > Repository pattern.

**Tech Stack**: Express 5 + MongoDB + Redis | React 19 + Vite + Tailwind + Zustand + React Query
**Font**: Inter (Google Fonts) — used globally across storefront and admin
**Admin Dashboard UI**: MUI (Material UI) — data tables, charts, forms, dialogs for admin panel

---

## Phase 0: Foundation (Day 1)

### Backend Setup
**Install**: `bcryptjs dotenv cors morgan cookie-parser express-rate-limit`

| File | Purpose |
|------|---------|
| `backend/src/shared/config/env.js` | Environment variable loader |
| `backend/src/shared/config/db.js` | MongoDB connection |
| `backend/src/shared/utils/ApiError.js` | Custom error class with status codes |
| `backend/src/shared/utils/ApiResponse.js` | Standard response wrapper {success, data, message} |
| `backend/src/shared/utils/asyncHandler.js` | Async error catcher for controllers |
| `backend/src/shared/middleware/errorHandler.js` | Global error middleware |
| `backend/src/app.js` | Express app with middleware chain |
| `backend/src/server.js` | DB connect + server start |
| `backend/.env` | Environment variables |

### Frontend Setup
**Install**: `tailwindcss @tailwindcss/vite react-router-dom axios @tanstack/react-query zustand react-hot-toast @fontsource/inter`

| File | Purpose |
|------|---------|
| `frontend/src/api/axios.js` | Axios instance with token interceptors |
| `frontend/src/store/authStore.js` | Zustand auth store |
| `frontend/src/lib/queryClient.js` | React Query client config |
| `frontend/src/layouts/MainLayout.jsx` | Header + footer layout |
| `frontend/src/layouts/AdminLayout.jsx` | Admin sidebar layout (MUI-based, added in Phase 8) |
| `frontend/src/App.jsx` | React Router setup |
| `frontend/src/index.css` | Tailwind directives + Inter font import (`@fontsource/inter`) |
| `frontend/vite.config.js` | Add Tailwind plugin |

### Font Setup (Inter)
- Install `@fontsource/inter` and import in `main.jsx`: `import '@fontsource/inter/400.css'` (+ 500, 600, 700 weights)
- Set in `index.css`: `body { font-family: 'Inter', sans-serif; }`
- Extend Tailwind config: `fontFamily: { sans: ['Inter', ...defaultTheme.fontFamily.sans] }`

### Verify
- Backend: `npm run dev` -> server connects to MongoDB, logs "Server running"
- Frontend: `npm run dev` -> Tailwind styles render, router works

---

## Phase 1: Authentication, User Profile & Addresses (Days 2-4)

### Backend
**Install**: `zod crypto`

#### Role & Permission System (RBAC)

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ROLE HIERARCHY                               │
├──────────────┬──────────────────────────────────────────────────────┤
│ super_admin  │ Full access. Created ONLY via seed script.           │
│              │ Can create/delete admins.                            │
├──────────────┼──────────────────────────────────────────────────────┤
│ admin        │ Full access. Created by super_admin.                 │
│              │ Can create sub_admin, editor. Cannot delete admins.  │
├──────────────┼──────────────────────────────────────────────────────┤
│ sub_admin    │ Partial access. Permissions assigned by admin.       │
│              │ e.g. manage orders + products but not users.         │
├──────────────┼──────────────────────────────────────────────────────┤
│ editor       │ Content only. Permissions assigned by admin.         │
│              │ e.g. edit products/pages but cannot delete.          │
├──────────────┼──────────────────────────────────────────────────────┤
│ vendor       │ Manages own store, products, orders.                 │
├──────────────┼──────────────────────────────────────────────────────┤
│ customer     │ Default. Shops, reviews, orders.                     │
└──────────────┴──────────────────────────────────────────────────────┘
```

#### Granular Permissions
Admin can assign any combination of these to sub_admin/editor:

| Module | Permissions |
|--------|------------|
| Products | `product:view`, `product:create`, `product:edit`, `product:delete` |
| Categories | `category:view`, `category:create`, `category:edit`, `category:delete` |
| Orders | `order:view`, `order:edit`, `order:delete` |
| Users | `user:view`, `user:edit`, `user:delete` |
| Coupons | `coupon:view`, `coupon:create`, `coupon:edit`, `coupon:delete` |
| Reviews | `review:view`, `review:moderate` |
| Banners | `banner:view`, `banner:create`, `banner:edit`, `banner:delete` |
| Pages | `page:view`, `page:create`, `page:edit`, `page:delete` |
| Analytics | `analytics:view` |
| Settings | `settings:view`, `settings:edit` |
| Vendors | `vendor:view`, `vendor:approve` |
| Returns | `return:view`, `return:manage` |
| Activity Log | `activity_log:view` |

#### Permission Presets (Quick role setup in admin dashboard)
| Preset | Permissions Included |
|--------|---------------------|
| **Editor** | view + create + edit on products, categories, banners, pages. View orders and reviews. No delete anywhere. |
| **Sub-Admin** | Everything except user management and settings. Has delete permissions. |
| **Custom** | Admin manually picks individual permissions from the list above. |

#### Admin Staff Management API
| Method | Route | Purpose | Who Can |
|--------|-------|---------|---------|
| POST | `/api/v1/users/staff` | Create sub_admin/editor with permissions | super_admin, admin |
| PUT | `/api/v1/users/staff/:id/permissions` | Update staff permissions | super_admin, admin |
| PUT | `/api/v1/users/staff/:id/role` | Change staff role | super_admin, admin |
| DELETE | `/api/v1/users/staff/:id` | Remove staff access (set to customer) | super_admin, admin |
| GET | `/api/v1/users/staff` | List all staff members | super_admin, admin |
| POST | `/api/v1/users/admin` | Create admin (full access) | super_admin ONLY |
| DELETE | `/api/v1/users/admin/:id` | Delete admin | super_admin ONLY |

#### Seed Script
`npm run seed:admin` — creates the initial super_admin account (already implemented in `src/shared/seed/adminSeed.js`)

#### User Model (Complete)
```js
{
  firstName: String,
  lastName: String,
  email: String,              // unique, lowercase, trimmed
  phone: String,
  password: String,           // bcrypt hashed
  avatar: String,             // Cloudinary URL
  role: enum['super_admin', 'admin', 'sub_admin', 'editor', 'vendor', 'customer'],
  permissions: [String],      // granular permissions for sub_admin/editor (e.g. ['product:edit', 'order:view'])
  isEmailVerified: Boolean,
  emailVerifyToken: String,
  emailVerifyExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  refreshToken: String,
  lastLogin: Date,
  isActive: Boolean,          // admin can deactivate accounts
  createdBy: ObjectId,        // which admin created this staff account
  addresses: [{
    fullName: String,
    phone: String,
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    postalCode: String,
    country: String,
    isDefault: Boolean,
    type: enum['home', 'work', 'other']
  }],
  preferences: {
    currency: String,         // default 'INR'
    language: String,
    emailNotifications: Boolean,
    pushNotifications: Boolean
  },
  createdAt, updatedAt
}
```

#### Auth Module Files
| File | Purpose |
|------|---------|
| `backend/src/modules/auth/auth.model.js` | User schema (above) |
| `backend/src/modules/auth/auth.validation.js` | Zod schemas for all auth endpoints |
| `backend/src/modules/auth/auth.repository.js` | DB queries: findByEmail, create, updateRefreshToken, findByResetToken |
| `backend/src/modules/auth/auth.service.js` | All auth business logic (below) |
| `backend/src/modules/auth/auth.controller.js` | Request handlers |
| `backend/src/modules/auth/auth.routes.js` | All auth routes (below) |
| `backend/src/shared/middleware/auth.js` | JWT verify middleware |
| `backend/src/shared/middleware/authorize.js` | Role + permission-based access (`authorize()`, `hasPermission()`, `hasAllPermissions()`) |
| `backend/src/shared/middleware/validate.js` | Zod validation middleware |
| `backend/src/shared/seed/adminSeed.js` | Super admin seed script |

#### Auth API Endpoints
| Method | Route | Purpose |
|--------|-------|---------|
| POST | `/api/auth/register` | Register with name, email, password -> sends verification email |
| POST | `/api/auth/login` | Login with email + password -> returns access token, sets refresh cookie |
| POST | `/api/auth/logout` | Clears refresh token from DB + cookie |
| POST | `/api/auth/refresh` | Refresh access token using httpOnly cookie |
| POST | `/api/auth/forgot-password` | Sends password reset link to email |
| POST | `/api/auth/reset-password/:token` | Set new password using reset token |
| GET | `/api/auth/verify-email/:token` | Verify email address from link |
| POST | `/api/auth/resend-verification` | Resend email verification link |
| POST | `/api/auth/change-password` | Change password (requires current password) |

**JWT Strategy**: Access token (15min) in response body + Refresh token (7 days) in httpOnly secure cookie
**Password Reset**: crypto.randomBytes token, hashed in DB, 10min expiry
**Email Verify**: crypto.randomBytes token, hashed in DB, 24hr expiry

#### User Profile Module Files
| File | Purpose |
|------|---------|
| `backend/src/modules/user/user.controller.js` | Profile + address handlers |
| `backend/src/modules/user/user.service.js` | Profile update, avatar upload, address CRUD |
| `backend/src/modules/user/user.repository.js` | User DB queries |
| `backend/src/modules/user/user.routes.js` | All user routes (below) |
| `backend/src/modules/user/user.validation.js` | Zod schemas for profile + address |

#### User Profile API Endpoints
| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/users/me` | Get current user profile |
| PUT | `/api/users/me` | Update profile (name, phone, avatar, preferences) |
| PUT | `/api/users/me/avatar` | Upload/update profile picture |
| DELETE | `/api/users/me` | Deactivate own account |
| GET | `/api/users/me/addresses` | Get all saved addresses |
| POST | `/api/users/me/addresses` | Add new address |
| PUT | `/api/users/me/addresses/:id` | Update address |
| DELETE | `/api/users/me/addresses/:id` | Delete address |
| PUT | `/api/users/me/addresses/:id/default` | Set address as default |
| GET | `/api/users/me/orders` | Get user's order history (shortcut) |

### Frontend
**Install**: `react-hook-form @hookform/resolvers zod`

| File | Purpose |
|------|---------|
| `frontend/src/modules/auth/pages/LoginPage.jsx` | Login form (email + password) |
| `frontend/src/modules/auth/pages/RegisterPage.jsx` | Register form (name, email, password, confirm) |
| `frontend/src/modules/auth/pages/ForgotPasswordPage.jsx` | Enter email to receive reset link |
| `frontend/src/modules/auth/pages/ResetPasswordPage.jsx` | New password form (from email link) |
| `frontend/src/modules/auth/pages/VerifyEmailPage.jsx` | Email verification confirmation |
| `frontend/src/modules/auth/components/AuthForm.jsx` | Shared form wrapper component |
| `frontend/src/modules/user/pages/ProfilePage.jsx` | View/edit profile, avatar upload |
| `frontend/src/modules/user/pages/AddressesPage.jsx` | Manage saved addresses |
| `frontend/src/modules/user/pages/AccountSettingsPage.jsx` | Change password, preferences, deactivate |
| `frontend/src/modules/user/components/AddressForm.jsx` | Add/edit address form |
| `frontend/src/modules/user/components/AddressCard.jsx` | Address display with edit/delete/default |
| `frontend/src/modules/user/components/AvatarUpload.jsx` | Profile picture upload |
| `frontend/src/hooks/useAuth.js` | React Query auth hooks |
| `frontend/src/hooks/useUser.js` | React Query profile/address hooks |
| `frontend/src/components/ProtectedRoute.jsx` | Route guard component |
| `frontend/src/api/userApi.js` | User profile API functions |

### Verify
- Register -> verification email sent -> click link -> email verified
- Login -> access + refresh tokens work
- Forgot password -> email received -> reset link -> new password -> login works
- Change password requires current password
- Profile update (name, phone, avatar) works
- Address CRUD: add, edit, delete, set default
- Protected routes redirect unauthenticated users
- Token refresh works silently on 401
- Deactivated accounts cannot login

---

## Phase 2: Products & Categories (Days 5-8)

### Backend
**Install**: `multer cloudinary slugify`

#### Category Model
```js
{
  name: String,
  slug: String,               // auto from name OR manually editable by admin
  parent: ObjectId (self-ref), // for hierarchy: Electronics > Phones > Smartphones
  image: String,              // category banner image
  icon: String,               // category icon
  description: String,
  isActive: Boolean,
  sortOrder: Number,
  metaTitle: String,          // SEO
  metaDescription: String,    // SEO
}
```

#### Product Model (Full Shopify-like Schema)
```js
{
  // --- Basic Info ---
  name: String,
  slug: String,                // URL-friendly, auto from name OR manually editable by admin
  description: String,         // rich text / HTML
  shortDescription: String,    // for cards & listings
  
  // --- Pricing (base level, overridden by variants if present) ---
  regularPrice: Number,        // MRP / original price
  salePrice: Number,           // current selling price
  costPrice: Number,           // purchase/manufacturing cost (admin only, for profit calc)
  discount: {
    type: enum['percentage', 'fixed'],
    value: Number,             // e.g. 20 (means 20% or flat 20)
    startDate: Date,           // sale schedule start
    endDate: Date,             // sale schedule end
  },
  taxable: Boolean,
  taxClass: String,            // e.g. 'standard', 'reduced', 'zero'
  
  // --- Media ---
  images: [{
    url: String,               // Cloudinary URL
    alt: String,               // alt text for SEO
    sortOrder: Number,
  }],
  
  // --- Organization ---
  category: ObjectId,
  brand: ObjectId,
  tags: [String],              // e.g. ['summer', 'bestseller', 'new-arrival']
  collections: [ObjectId],
  vendor: ObjectId,
  
  // --- Inventory (base level) ---
  sku: String,                 // Stock Keeping Unit (unique)
  barcode: String,             // UPC / EAN / ISBN
  stock: Number,
  lowStockThreshold: Number,   // alert when stock falls below
  stockStatus: enum['in_stock', 'out_of_stock', 'on_backorder'],
  trackInventory: Boolean,     // false = unlimited stock (digital goods)
  allowBackorder: Boolean,
  
  // --- Shipping ---
  isPhysical: Boolean,         // false for digital products
  weight: Number,
  weightUnit: enum['kg', 'g', 'lb', 'oz'],
  dimensions: {
    length: Number,
    width: Number,
    height: Number,
    unit: enum['cm', 'in'],
  },
  shippingClass: String,       // e.g. 'standard', 'heavy', 'fragile'
  
  // --- Variants ---
  hasVariants: Boolean,
  variantAttributes: [String], // e.g. ['Color', 'Size', 'Storage'] - defines which attributes create variants
  variants: [VariantSchema],   // see below
  
  // --- SEO ---
  metaTitle: String,
  metaDescription: String,
  metaKeywords: [String],
  
  // --- Status ---
  status: enum['draft', 'active', 'archived'],
  publishedAt: Date,
  isFeatured: Boolean,
  
  // --- Ratings (auto-calculated) ---
  ratings: RatingSchema,       // see below
  
  // --- Product Type ---
  type: enum['simple', 'variable', 'digital', 'grouped'],
  
  // --- Digital Product Fields ---
  downloadable: {
    fileUrl: String,
    downloadLimit: Number,     // -1 = unlimited
    downloadExpiry: Number,    // days after purchase
  },
  
  createdAt, updatedAt
}
```

#### Variant Schema (Each variant is independently editable)
```js
variants: [{
  name: String,              // auto-generated: "Red / 128GB"
  sku: String,               // unique SKU per variant
  barcode: String,           // variant-specific barcode
  attributes: [{             // e.g. [{key: "Color", value: "Red"}, {key: "Storage", value: "128GB"}]
    key: String,
    value: String
  }],
  regularPrice: Number,      // variant MRP (overrides product base)
  salePrice: Number,         // variant selling price
  costPrice: Number,         // variant cost for margin calc
  stock: Number,             // variant-level inventory
  lowStockThreshold: Number,
  images: [{                 // variant-specific images
    url: String,
    alt: String,
    sortOrder: Number,
  }],
  weight: Number,
  dimensions: { length, width, height },
  isActive: Boolean,
  sortOrder: Number,
}]
```
**Admin can**: Add/remove variants, edit each variant's price/stock/images independently, reorder variants, bulk update prices, generate SKU codes

#### Price Display Logic
```
If salePrice exists AND (no discount schedule OR within schedule dates):
  Show: salePrice (with regularPrice struck through)
  Show: "X% OFF" badge calculated from regularPrice vs salePrice
Else if discount is active (within date range):
  Show: calculated discounted price
  Show: regularPrice struck through
Else:
  Show: regularPrice only
  
Profit margin (admin only) = salePrice - costPrice
```

#### Rating Schema (Auto-calculated from reviews)
```js
ratings: {
  average: Number,           // 1-5, one decimal (e.g. 4.3)
  count: Number,             // total reviews
  distribution: {            // for bar chart
    1: Number, 2: Number, 3: Number, 4: Number, 5: Number
  }
}
```
Recalculated via aggregation pipeline on review create/update/delete.

| File | Purpose |
|------|---------|
| `backend/src/modules/category/category.model.js` | Category schema (above) |
| `backend/src/modules/category/category.*.js` | Controller, service, repository, routes, validation |
| `backend/src/modules/product/product.model.js` | Product + Variant schema (above) |
| `backend/src/modules/product/product.*.js` | Controller, service, repository, routes, validation |
| `backend/src/modules/product/relatedProducts.service.js` | Related products engine |
| `backend/src/shared/utils/QueryBuilder.js` | Reusable filter/sort/paginate/search utility |
| `backend/src/shared/config/cloudinary.js` | Cloudinary configuration |
| `backend/src/shared/middleware/upload.js` | Multer middleware for image uploads |

#### Product API Endpoints
| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/products` | List with filters, sort, search, pagination |
| GET | `/api/products/:slug` | Single product with variants, ratings |
| POST | `/api/products` | Create product (admin/vendor) |
| PUT | `/api/products/:id` | Update product (admin/vendor) |
| DELETE | `/api/products/:id` | Soft delete (set status=archived) |
| POST | `/api/products/:id/variants` | Add variant |
| PUT | `/api/products/:id/variants/:variantId` | Update variant (price, stock, images) |
| DELETE | `/api/products/:id/variants/:variantId` | Remove variant |
| PUT | `/api/products/:id/variants/bulk` | Bulk update variant prices/stock |
| POST | `/api/products/:id/images` | Upload product images |
| DELETE | `/api/products/:id/images/:imageId` | Remove image |
| PUT | `/api/products/:id/images/reorder` | Reorder images |
| GET | `/api/products/:id/related` | Get related products |
| PUT | `/api/products/:id/featured` | Toggle featured status |
| GET | `/api/products/featured` | Get featured products |
| GET | `/api/products/new-arrivals` | Recently published products |
| GET | `/api/products/best-sellers` | Top selling by order count |
| GET | `/api/products/deals` | Products with active discounts |

#### Category API Endpoints
| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/categories` | All categories (tree structure) |
| GET | `/api/categories/:slug` | Category with children |
| GET | `/api/categories/:slug/products` | Products in category |
| POST | `/api/categories` | Create (admin) |
| PUT | `/api/categories/:id` | Update (admin) |
| DELETE | `/api/categories/:id` | Delete (admin, moves children up) |

### Related Products Logic
| Strategy | How It Works |
|----------|-------------|
| Same Category | Products in the same category, sorted by rating |
| Shared Tags | Products sharing the most tags with current product |
| Frequently Bought Together | Based on order history (products often in same order) |
| Price Range Similar | Products within +/-30% price range |
**API**: `GET /api/products/:id/related?limit=8` returns mixed results from all strategies

**Product Features**: Text search index, category filtering, price range, brand filter, variant attribute filtering, sort by price/rating/newest/best-selling, pagination, related products, featured, deals

### Frontend

| File | Purpose |
|------|---------|
| `frontend/src/modules/product/pages/ProductListPage.jsx` | Product grid + filter sidebar |
| `frontend/src/modules/product/pages/ProductDetailPage.jsx` | Images, variants, reviews, related products, add-to-cart |
| `frontend/src/modules/product/components/ProductCard.jsx` | Product card for grid (shows variant price range) |
| `frontend/src/modules/product/components/FilterSidebar.jsx` | Category, price, rating, variant attribute filters |
| `frontend/src/modules/product/components/ProductImageGallery.jsx` | Image gallery - switches images on variant select |
| `frontend/src/modules/product/components/VariantSelector.jsx` | Interactive variant picker (color swatches, size buttons) - updates price/image/stock |
| `frontend/src/modules/product/components/RelatedProducts.jsx` | "You may also like" carousel |
| `frontend/src/modules/product/components/RatingDisplay.jsx` | Star average + distribution bar chart |
| `frontend/src/modules/product/components/PriceDisplay.jsx` | Shows variant price, compare price, discount % |
| `frontend/src/hooks/useProducts.js` | React Query product hooks |
| `frontend/src/api/productApi.js` | Product API functions |
| `frontend/src/api/categoryApi.js` | Category API functions |

### Verify
- Admin creates categories with hierarchy (Electronics > Phones > Smartphones)
- Admin creates products with multiple images (Cloudinary)
- Admin adds/edits/removes variants with individual prices, images, stock
- Product list: filters (including variant attributes), sort, pagination all work
- Product detail: variant selection updates price, image, stock availability
- Related products section shows relevant products
- Rating display shows average + star distribution bar

---

## Phase 3: Cart & Wishlist (Days 9-10)

### Backend

| File | Purpose |
|------|---------|
| `backend/src/modules/cart/cart.model.js` | user, items[{product, variant, quantity, price}] |
| `backend/src/modules/cart/cart.*.js` | Controller, service (add/update/remove/clear/merge), repository, routes |
| `backend/src/modules/wishlist/wishlist.model.js` | user, products[] |
| `backend/src/modules/wishlist/wishlist.*.js` | Controller, service, repository, routes |

### Frontend

| File | Purpose |
|------|---------|
| `frontend/src/store/cartStore.js` | Zustand store with localStorage persist (guest cart) |
| `frontend/src/modules/cart/pages/CartPage.jsx` | Cart items, quantity controls, subtotal |
| `frontend/src/modules/cart/components/CartItem.jsx` | Single cart item row |
| `frontend/src/modules/cart/components/CartSummary.jsx` | Subtotal, shipping estimate, total |
| `frontend/src/modules/wishlist/pages/WishlistPage.jsx` | Wishlist grid with move-to-cart |
| `frontend/src/hooks/useCart.js` | Cart hooks |
| `frontend/src/hooks/useWishlist.js` | Wishlist hooks |
| `frontend/src/api/cartApi.js` | Cart API |
| `frontend/src/api/wishlistApi.js` | Wishlist API |

### Cart Strategy
- **Guest**: localStorage via Zustand persist middleware
- **Authenticated**: MongoDB-backed cart
- **On login**: merge guest cart into DB cart (higher quantity wins, then clear localStorage)

### Verify
- Guest: add/remove items, persists on page refresh
- Logged-in: cart synced to server
- Login merges guest cart correctly
- Wishlist: add/remove, move to cart

---

## Phase 4: Checkout, Orders & Payments (Days 11-16)

### Backend
**Install**: `stripe razorpay nanoid`

#### Order Model (Full Schema)
```js
{
  orderNumber: String,        // auto-generated: "ORD-20260401-XXXX"
  user: ObjectId,
  
  // --- Items (price snapshot at time of order) ---
  items: [{
    product: ObjectId,
    variant: ObjectId,
    name: String,             // snapshot (product may change later)
    sku: String,
    image: String,
    quantity: Number,
    unitPrice: Number,        // salePrice at time of order
    regularPrice: Number,     // for showing savings
    totalPrice: Number,       // unitPrice * quantity
  }],
  
  // --- Shipping ---
  shippingAddress: {
    fullName, phone, addressLine1, addressLine2,
    city, state, postalCode, country
  },
  billingAddress: { ... },    // same structure, can differ
  shippingMethod: String,     // 'standard', 'express', 'overnight'
  trackingNumber: String,
  trackingUrl: String,
  estimatedDelivery: Date,
  
  // --- Pricing Breakdown ---
  subtotal: Number,           // sum of item totalPrices
  discount: Number,           // coupon discount amount
  shippingCost: Number,
  taxRate: Number,            // e.g. 18 (GST %)
  taxAmount: Number,
  total: Number,              // subtotal - discount + shipping + tax
  
  // --- Payment ---
  paymentMethod: enum['stripe', 'razorpay', 'cod'],
  paymentStatus: enum['pending', 'paid', 'failed', 'refunded', 'partially_refunded'],
  paymentId: String,          // Stripe/Razorpay payment ID
  paidAt: Date,
  
  // --- Coupon ---
  coupon: {
    code: String,
    type: String,
    value: Number,
    discountAmount: Number,   // actual discount applied
  },
  
  // --- Status ---
  orderStatus: enum['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded'],
  statusHistory: [{
    status: String,
    timestamp: Date,
    note: String,             // e.g. "Shipped via FedEx"
    updatedBy: ObjectId,      // admin/system
  }],
  
  // --- Notes ---
  customerNote: String,       // note from customer at checkout
  adminNotes: [{ note: String, createdBy: ObjectId, createdAt: Date }],
  
  // --- Refund ---
  refundAmount: Number,
  refundReason: String,
  refundedAt: Date,
  
  cancelReason: String,
  cancelledAt: Date,
  cancelledBy: enum['customer', 'admin', 'system'],
  
  createdAt, updatedAt
}
```

#### Coupon Model
```js
{
  code: String,               // unique, uppercase
  description: String,
  type: enum['percentage', 'fixed', 'free_shipping', 'buy_x_get_y'],
  value: Number,              // discount value
  minOrderAmount: Number,     // minimum cart value required
  maxDiscountAmount: Number,  // cap for percentage discounts
  usageLimit: Number,         // total uses allowed
  usageLimitPerUser: Number,  // per customer limit
  usedCount: Number,
  usedBy: [{ user: ObjectId, orderId: ObjectId, usedAt: Date }],
  applicableTo: {
    products: [ObjectId],     // specific products only (empty = all)
    categories: [ObjectId],   // specific categories only
    minQuantity: Number,      // min items in cart
  },
  startsAt: Date,
  expiresAt: Date,
  isActive: Boolean,
  createdBy: ObjectId,
}
```

#### Shipping Module
```js
// Shipping rates configuration
{
  name: String,               // 'Standard', 'Express', 'Overnight'
  description: String,
  baseRate: Number,
  perKgRate: Number,          // additional per kg
  freeAbove: Number,          // free shipping threshold
  estimatedDays: { min: Number, max: Number },
  isActive: Boolean,
  zones: [{ countries: [String], additionalRate: Number }],
}
```

#### Tax Calculation
```js
// Tax rules by region
{
  country: String,
  state: String,
  taxRate: Number,            // percentage (e.g. 18 for GST)
  taxName: String,            // 'GST', 'VAT', 'Sales Tax'
  isInclusive: Boolean,       // true = price includes tax
}
```

| File | Purpose |
|------|---------|
| `backend/src/modules/coupon/coupon.model.js` | Coupon schema (above) |
| `backend/src/modules/coupon/coupon.*.js` | Controller, service, repository, routes, validation |
| `backend/src/modules/order/order.model.js` | Order schema (above) |
| `backend/src/modules/order/order.*.js` | Controller, service, repository, routes, validation |
| `backend/src/modules/payment/payment.*.js` | Controller (create intent + webhook), service, routes |
| `backend/src/modules/shipping/shipping.model.js` | Shipping rates config |
| `backend/src/modules/shipping/shipping.*.js` | Controller, service (rate calculator), routes |
| `backend/src/modules/tax/tax.model.js` | Tax rules by region |
| `backend/src/modules/tax/tax.service.js` | Tax calculation engine |
| `backend/src/shared/config/stripe.js` | Stripe configuration |
| `backend/src/shared/config/razorpay.js` | Razorpay configuration |

#### Order API Endpoints
| Method | Route | Purpose |
|--------|-------|---------|
| POST | `/api/orders` | Place order (from cart) |
| GET | `/api/orders/my` | Customer's order history |
| GET | `/api/orders/my/:orderNumber` | Customer's single order detail |
| GET | `/api/orders` | All orders (admin) with filters |
| GET | `/api/orders/:id` | Single order detail (admin) |
| PUT | `/api/orders/:id/status` | Update order status (admin) |
| POST | `/api/orders/:id/cancel` | Cancel order (customer/admin) |
| POST | `/api/orders/:id/notes` | Add admin note |
| GET | `/api/orders/:id/invoice` | Generate invoice PDF |

**CRITICAL - Order Service**: Validates cart, snapshots prices, generates order number, decrements stock, calculates tax + shipping, applies coupon - ALL inside a MongoDB transaction

**IMPORTANT**: Mount Stripe webhook route (raw body) BEFORE express.json() in app.js

### Coupon Types
| Type | Example |
|------|---------|
| `percentage` | 20% off, max discount $50 |
| `fixed` | Flat $10 off |
| `free_shipping` | Free shipping on orders > $50 |
| `buy_x_get_y` | Buy 2 get 1 free (specific products) |

### Order Status Lifecycle
```
pending -> confirmed -> processing -> shipped -> delivered
pending -> cancelled (by customer within 1hr / admin anytime)
delivered -> return_requested -> returned -> refunded
Any status -> admin can add notes
```

### Frontend
**Install**: `@stripe/react-stripe-js @stripe/stripe-js`

| File | Purpose |
|------|---------|
| `frontend/src/modules/checkout/pages/CheckoutPage.jsx` | Multi-step checkout |
| `frontend/src/modules/checkout/components/AddressStep.jsx` | Select/add address |
| `frontend/src/modules/checkout/components/ShippingStep.jsx` | Shipping method selection |
| `frontend/src/modules/checkout/components/PaymentStep.jsx` | Stripe Elements |
| `frontend/src/modules/checkout/components/ReviewStep.jsx` | Order summary before confirm |
| `frontend/src/modules/checkout/components/CouponInput.jsx` | Apply coupon code |
| `frontend/src/modules/order/pages/OrdersPage.jsx` | Order history list |
| `frontend/src/modules/order/pages/OrderDetailPage.jsx` | Order detail + status timeline |
| `frontend/src/modules/order/components/OrderCard.jsx` | Order summary card |
| `frontend/src/modules/order/components/OrderTimeline.jsx` | Visual status timeline |
| `frontend/src/hooks/useOrders.js` | Order hooks |
| `frontend/src/hooks/useCoupons.js` | Coupon hooks |
| `frontend/src/api/orderApi.js` | Order API |
| `frontend/src/api/paymentApi.js` | Payment API |
| `frontend/src/api/couponApi.js` | Coupon API |

### Verify
- Full flow: cart -> address -> shipping -> payment -> order created
- Stripe payment succeeds, webhook updates order
- Coupon applies correct discount
- Stock decrements on order, restores on cancel
- Order history with status timeline

---

## Phase 5: Reviews & Ratings (Days 17-18)

### Backend

| File | Purpose |
|------|---------|
| `backend/src/modules/review/review.model.js` | user, product, order, rating(1-5), title, comment, images[], isVerifiedPurchase, helpfulCount, reportCount |
| `backend/src/modules/review/review.*.js` | Controller, service, repository, routes, validation |
| `backend/src/modules/review/review.service.js` | Verify purchase, recalc product ratings (avg + distribution), helpful vote, report |

### Review Model Details
```js
{
  user: ObjectId,
  product: ObjectId,
  order: ObjectId,           // which order this purchase was from
  rating: Number,            // 1-5
  title: String,
  comment: String,
  images: [String],          // review images (Cloudinary)
  isVerifiedPurchase: Boolean,
  helpfulVotes: [ObjectId],  // users who found this helpful
  reportedBy: [ObjectId],    // users who reported this review
  adminApproved: Boolean,    // moderation flag
  createdAt, updatedAt
}
```

**Constraints**: Compound unique index on (user, product) - one review per user per product

### Rating Recalculation (triggered on review create/update/delete)
```js
// Aggregation pipeline updates product.ratings
{ average: 4.3, count: 47, distribution: { 1: 2, 2: 3, 3: 5, 4: 15, 5: 22 } }
```

### Frontend

| File | Purpose |
|------|---------|
| `frontend/src/modules/product/components/ReviewSection.jsx` | Reviews list + summary + sort (newest/helpful/rating) |
| `frontend/src/modules/product/components/ReviewForm.jsx` | Write/edit review with image upload |
| `frontend/src/modules/product/components/StarRating.jsx` | Interactive star input component |
| `frontend/src/modules/product/components/RatingDistribution.jsx` | Horizontal bar chart showing 5/4/3/2/1 star counts |
| `frontend/src/modules/product/components/ReviewCard.jsx` | Single review with helpful button, report, images |
| `frontend/src/hooks/useReviews.js` | Review hooks |
| `frontend/src/api/reviewApi.js` | Review API |

### Verify
- Only purchasers can review (verified badge shown)
- Review with images upload works
- Product ratings auto-updates (average + distribution)
- Star distribution bar chart renders correctly
- "Helpful" vote increments count
- Sort reviews by newest / most helpful / highest rating

---

## Phase 6: Inventory & Email System (Days 19-20)

### Backend
**Install**: `nodemailer node-cron`

| File | Purpose |
|------|---------|
| `backend/src/modules/product/inventory.service.js` | Low stock detection + alerts, stock history tracking |
| `backend/src/shared/utils/email.js` | Nodemailer transporter + send helper |
| `backend/src/shared/templates/welcome.html` | Welcome email on registration |
| `backend/src/shared/templates/emailVerification.html` | Email verification link |
| `backend/src/shared/templates/passwordReset.html` | Reset password link |
| `backend/src/shared/templates/orderConfirmation.html` | Order placed with items + total |
| `backend/src/shared/templates/orderStatusUpdate.html` | Status change notification |
| `backend/src/shared/templates/shippingUpdate.html` | Shipped with tracking info |
| `backend/src/shared/templates/deliveryConfirmation.html` | Delivered notification |
| `backend/src/shared/templates/refundConfirmation.html` | Refund processed |
| `backend/src/shared/templates/lowStockAlert.html` | Admin alert for low stock |
| `backend/src/shared/templates/abandonedCart.html` | Reminder for incomplete checkout |
| `backend/src/shared/utils/cron.js` | Scheduled jobs (below) |

### Cron Jobs
| Job | Schedule | Purpose |
|-----|----------|---------|
| Low stock check | Daily 9 AM | Alert admin for products below threshold |
| Abandoned cart reminder | Every 6 hours | Email users with items in cart but no order (>24hrs) |
| Sale price scheduler | Every hour | Activate/deactivate scheduled discounts |
| Order auto-confirm | Every 30 min | Auto-confirm paid orders after 15 min |

### Verify
- All email templates render correctly with dynamic data
- Order confirmation email sent on purchase
- Low stock cron detects products below threshold
- Abandoned cart email sent after 24hrs

---

## Phase 7: Redis Caching (Day 21)

### Backend
**Install**: `ioredis`

| File | Purpose |
|------|---------|
| `backend/src/shared/config/redis.js` | Redis connection with graceful fallback |
| `backend/src/shared/middleware/cache.js` | Cache middleware (GET routes) |
| `backend/src/shared/utils/cacheInvalidate.js` | Pattern-based cache invalidation |

### Cache TTLs
| Resource | TTL | Invalidate On |
|----------|-----|---------------|
| Product list | 5 min | Product CUD |
| Single product | 10 min | Product update/delete |
| Categories | 30 min | Category CUD |
| Analytics | 15 min | New order |

### Verify
- First request hits DB, second hits Redis
- Product create invalidates list cache
- Redis down -> app still works (graceful fallback)

---

## Phase 8: Admin Panel & Analytics (Days 22-26)

### Backend

| File | Purpose |
|------|---------|
| `backend/src/modules/analytics/analytics.controller.js` | Analytics endpoints |
| `backend/src/modules/analytics/analytics.service.js` | MongoDB aggregation pipelines |
| `backend/src/modules/analytics/analytics.routes.js` | Analytics routes |

### Analytics API Endpoints
| Endpoint | Data |
|----------|------|
| `GET /api/analytics/overview` | Total revenue, orders, customers, avg order value |
| `GET /api/analytics/sales` | Revenue by day/week/month |
| `GET /api/analytics/orders` | Order count, avg value, status breakdown |
| `GET /api/analytics/customers` | New vs returning, top customers, lifetime value |
| `GET /api/analytics/products` | Top selling, low stock, category breakdown |

### Frontend (MUI-based Admin & Dashboard)
**Install**: `recharts @mui/material @mui/icons-material @mui/x-data-grid @mui/x-date-pickers @emotion/react @emotion/styled dayjs`

**MUI Theme Setup**: Create a custom MUI theme with Inter font and project colors in `frontend/src/lib/muiTheme.js`, wrap AdminLayout with `<ThemeProvider>`.

| File | Purpose |
|------|---------|
| `frontend/src/lib/muiTheme.js` | MUI theme config: Inter font, custom palette, component overrides |
| `frontend/src/modules/dashboard/pages/DashboardPage.jsx` | MUI Cards + Recharts, summary stats |
| `frontend/src/modules/dashboard/components/SummaryCards.jsx` | MUI Card components: revenue, orders, customers, avg order |
| `frontend/src/modules/dashboard/components/RevenueChart.jsx` | Recharts line/bar chart inside MUI Paper |
| `frontend/src/modules/dashboard/components/OrdersChart.jsx` | Orders over time chart |
| `frontend/src/modules/dashboard/components/TopProductsTable.jsx` | MUI DataGrid for top sellers |
| `frontend/src/modules/dashboard/components/CustomerInsights.jsx` | Customer stats with MUI chips/cards |
| `frontend/src/modules/dashboard/components/DateRangeFilter.jsx` | MUI X DatePicker for date range |
| `frontend/src/modules/admin/pages/AdminProductsPage.jsx` | MUI DataGrid with CRUD + variant management |
| `frontend/src/modules/admin/components/VariantEditor.jsx` | MUI Dialog: add/edit/remove variants with individual price, images, stock |
| `frontend/src/modules/admin/components/VariantImageUploader.jsx` | MUI upload zone for variant-specific images |
| `frontend/src/modules/admin/pages/AdminOrdersPage.jsx` | MUI DataGrid + status update select |
| `frontend/src/modules/admin/pages/AdminUsersPage.jsx` | MUI DataGrid — customer list, deactivate, view orders |
| `frontend/src/modules/admin/pages/AdminStaffPage.jsx` | Staff management — create sub_admin/editor, assign permissions |
| `frontend/src/modules/admin/components/PermissionEditor.jsx` | MUI checkbox grid — pick permissions per staff member |
| `frontend/src/modules/admin/components/RolePresetSelector.jsx` | Quick preset buttons (Editor / Sub-Admin / Custom) |
| `frontend/src/modules/admin/pages/AdminCouponsPage.jsx` | MUI form + DataGrid for coupon CRUD |
| `frontend/src/modules/admin/pages/AdminCategoriesPage.jsx` | MUI TreeView for category hierarchy |
| `frontend/src/modules/admin/pages/AdminInventoryPage.jsx` | MUI DataGrid with stock alerts (red/yellow/green) |
| `frontend/src/modules/admin/components/AdminSidebar.jsx` | MUI Drawer with navigation list |
| `frontend/src/layouts/AdminLayout.jsx` | MUI ThemeProvider + Drawer sidebar + AppBar |
| `frontend/src/hooks/useAnalytics.js` | Analytics hooks |
| `frontend/src/api/analyticsApi.js` | Analytics API |

### MUI Components Used
| Component | Where |
|-----------|-------|
| `DataGrid` (X) | All admin tables (products, orders, users, coupons, inventory) |
| `DatePicker` (X) | Analytics date range filter |
| `Card` | Dashboard summary cards |
| `Drawer` | Admin sidebar navigation |
| `AppBar` | Admin top bar |
| `Dialog` | Variant editor, confirm actions, forms |
| `TreeView` | Category hierarchy management |
| `Chip` | Status badges (order status, stock level) |
| `TextField/Select` | All admin forms |

### Verify
- Dashboard charts render with real data
- Date range filter updates all analytics
- Admin CRUD works for all entities
- Analytics matches actual order data

---

## Phase 9: Additional Modules (Days 27-32)

### 9A: Brand Module

#### Backend
| File | Purpose |
|------|---------|
| `backend/src/modules/brand/brand.model.js` | name, slug, logo, description, isActive |
| `backend/src/modules/brand/brand.*.js` | Controller, service, repository, routes, validation |

Update `product.model.js` to add `brand: ObjectId` reference

#### Frontend
| File | Purpose |
|------|---------|
| `frontend/src/modules/product/components/FilterSidebar.jsx` | Add brand filter |
| `frontend/src/api/brandApi.js` | Brand API |

---

### 9B: Tags & Collections Module

#### Backend
| File | Purpose |
|------|---------|
| `backend/src/modules/tag/tag.model.js` | name, slug, type(product/collection) |
| `backend/src/modules/tag/tag.*.js` | Controller, service, repository, routes |
| `backend/src/modules/collection/collection.model.js` | name, slug, description, image, products[], rules(auto/manual), isActive, sortOrder |
| `backend/src/modules/collection/collection.*.js` | Controller, service, repository, routes, validation |

**Auto Collections**: Rule-based (e.g. "all products with tag 'summer' and price < $50")
**Manual Collections**: Admin hand-picks products

#### Frontend
| File | Purpose |
|------|---------|
| `frontend/src/modules/product/pages/CollectionPage.jsx` | Collection landing page |
| `frontend/src/api/collectionApi.js` | Collection API |
| `frontend/src/api/tagApi.js` | Tag API |

---

### 9C: Notification Module

#### Backend
**Install**: `socket.io`

| File | Purpose |
|------|---------|
| `backend/src/modules/notification/notification.model.js` | user, type(order/promo/stock/system), title, message, isRead, metadata, createdAt |
| `backend/src/modules/notification/notification.*.js` | Controller, service, repository, routes |
| `backend/src/modules/notification/notification.gateway.js` | Socket.io real-time push |

**Notification Types**:
| Type | Trigger |
|------|---------|
| `order_confirmed` | Order status changes |
| `order_shipped` | Shipment created |
| `order_delivered` | Delivery confirmed |
| `price_drop` | Wishlist item price drops |
| `back_in_stock` | Wishlist item restocked |
| `promo` | New coupon/sale (admin broadcast) |
| `review_reply` | Admin replies to review |

#### Frontend
**Install**: `socket.io-client`

| File | Purpose |
|------|---------|
| `frontend/src/modules/notification/components/NotificationBell.jsx` | Header bell icon with unread count badge |
| `frontend/src/modules/notification/components/NotificationDropdown.jsx` | Dropdown list of notifications |
| `frontend/src/modules/notification/pages/NotificationsPage.jsx` | Full notification history |
| `frontend/src/hooks/useNotifications.js` | React Query + Socket.io hooks |
| `frontend/src/api/notificationApi.js` | Notification API |
| `frontend/src/lib/socket.js` | Socket.io client instance |

---

### 9D: Return & Refund Module

#### Backend
| File | Purpose |
|------|---------|
| `backend/src/modules/return/return.model.js` | order, user, items[], reason, status(requested/approved/rejected/completed), refundAmount, refundMethod, images[], adminNotes |
| `backend/src/modules/return/return.*.js` | Controller, service, repository, routes, validation |

**Return Flow**:
```
customer requests return (with reason + images)
  -> admin reviews -> approved/rejected
  -> if approved: item shipped back -> admin confirms receipt
  -> refund processed (original payment method or store credit)
  -> stock restored
```

#### Frontend
| File | Purpose |
|------|---------|
| `frontend/src/modules/order/components/ReturnRequestForm.jsx` | Request return with reason + image upload |
| `frontend/src/modules/order/pages/ReturnStatusPage.jsx` | Track return status |
| `frontend/src/modules/admin/pages/AdminReturnsPage.jsx` | Admin return management |
| `frontend/src/hooks/useReturns.js` | Return hooks |
| `frontend/src/api/returnApi.js` | Return API |

---

### 9E: Banner & Promotion Module

#### Backend
| File | Purpose |
|------|---------|
| `backend/src/modules/banner/banner.model.js` | title, image, link, position(hero/sidebar/popup), startDate, endDate, isActive, sortOrder |
| `backend/src/modules/banner/banner.*.js` | Controller, service, repository, routes, validation |

#### Frontend
| File | Purpose |
|------|---------|
| `frontend/src/modules/home/components/HeroBanner.jsx` | Homepage hero carousel |
| `frontend/src/modules/home/components/PromoBanner.jsx` | Promotional strip banners |
| `frontend/src/modules/admin/pages/AdminBannersPage.jsx` | Banner CRUD with image upload |
| `frontend/src/api/bannerApi.js` | Banner API |

---

### 9F: Vendor Module (Multi-vendor Support)

#### Backend
| File | Purpose |
|------|---------|
| `backend/src/modules/vendor/vendor.model.js` | user, storeName, storeSlug, logo, description, bankDetails, commission%, isApproved, rating |
| `backend/src/modules/vendor/vendor.*.js` | Controller, service, repository, routes, validation |

Update `product.model.js` to add `vendor: ObjectId` reference
Update `order.service.js` to split order items by vendor for commission calculation

#### Frontend
| File | Purpose |
|------|---------|
| `frontend/src/modules/vendor/pages/VendorStorePage.jsx` | Public vendor storefront |
| `frontend/src/modules/vendor/pages/VendorDashboardPage.jsx` | Vendor's own dashboard (their products, orders, earnings) |
| `frontend/src/modules/vendor/pages/VendorProductsPage.jsx` | Vendor manages their products |
| `frontend/src/modules/vendor/pages/VendorOrdersPage.jsx` | Vendor sees orders for their products |
| `frontend/src/modules/admin/pages/AdminVendorsPage.jsx` | Admin approves/manages vendors |
| `frontend/src/api/vendorApi.js` | Vendor API |

---

### 9G: Static Pages & SEO Module

#### Backend
| File | Purpose |
|------|---------|
| `backend/src/modules/page/page.model.js` | title, slug, content(HTML), metaTitle, metaDescription, isPublished, sortOrder |
| `backend/src/modules/page/page.*.js` | Controller, service, repository, routes, validation |

Pages: About Us, Contact Us, FAQ, Privacy Policy, Terms & Conditions, Shipping Policy, Refund Policy

#### Frontend
| File | Purpose |
|------|---------|
| `frontend/src/modules/page/pages/StaticPage.jsx` | Renders any static page by slug |
| `frontend/src/modules/admin/pages/AdminPagesPage.jsx` | Admin page editor (rich text) |
| `frontend/src/api/pageApi.js` | Page API |

---

### 9H: Activity Log Module

#### Backend
| File | Purpose |
|------|---------|
| `backend/src/modules/activityLog/activityLog.model.js` | user, action, entity(product/order/user), entityId, oldValue, newValue, ip, userAgent, createdAt |
| `backend/src/modules/activityLog/activityLog.*.js` | Controller, service, repository, routes |
| `backend/src/shared/middleware/activityLogger.js` | Middleware to auto-log admin actions |

Tracks: product create/edit/delete, order status changes, user role changes, coupon usage, login/logout

#### Frontend
| File | Purpose |
|------|---------|
| `frontend/src/modules/admin/pages/AdminActivityLogPage.jsx` | MUI DataGrid with filter by user/action/entity |

---

### 9I: Store Settings Module

#### Backend
| File | Purpose |
|------|---------|
| `backend/src/modules/settings/settings.model.js` | key-value store for global settings |
| `backend/src/modules/settings/settings.*.js` | Controller, service, repository, routes |

Settings: storeName, storeLogo, currency, timezone, defaultTaxRate, defaultShippingRate, maintenanceMode, socialLinks, contactEmail, contactPhone, footerText

#### Frontend
| File | Purpose |
|------|---------|
| `frontend/src/modules/admin/pages/AdminSettingsPage.jsx` | MUI form for store settings |
| `frontend/src/api/settingsApi.js` | Settings API |

### Verify (All Phase 9 modules)
- Brand filter works on product list
- Collections (auto + manual) show correct products
- Real-time notifications arrive via socket
- Return request flow works end-to-end
- Banners display on homepage, admin can CRUD
- Vendor can register, get approved, add products, see their orders
- Static pages render, admin can edit content
- Activity log captures admin actions
- Store settings update and reflect globally

---

## Phase 10: UX Polish (Days 33-34)

### Frontend

| File | Purpose |
|------|---------|
| `frontend/src/components/SearchBar.jsx` | Autocomplete with debounce |
| `frontend/src/components/Skeleton.jsx` | Loading skeleton components |
| `frontend/src/components/EmptyState.jsx` | Empty list states |
| `frontend/src/components/ErrorBoundary.jsx` | Error boundary |
| `frontend/src/components/Pagination.jsx` | Reusable pagination |
| `frontend/src/components/Modal.jsx` | Reusable modal |
| `frontend/src/components/ImageZoom.jsx` | Product image zoom on hover |
| `frontend/src/modules/home/pages/HomePage.jsx` | Landing page with hero, featured products, categories, deals |
| `frontend/src/modules/home/components/FeaturedProducts.jsx` | Trending/bestseller section |
| `frontend/src/modules/home/components/CategoryGrid.jsx` | Browse by category |
| `frontend/src/modules/home/components/DealCountdown.jsx` | Flash deal with countdown timer |
| Update all pages | Responsive design, loading states, transitions |

### Verify
- Search autocomplete with debounce
- All pages have loading skeletons
- Homepage renders hero, featured products, categories
- Deal countdown timer works
- Responsive on mobile/tablet/desktop

---

## Phase 11: Hardening & Deploy (Days 35-37)

### Backend
**Install**: `helmet compression`

| File | Purpose |
|------|---------|
| Update `app.js` | Add helmet, compression, rate limiting |
| `backend/Dockerfile` | Backend Docker image |
| `backend/.env.example` | Env template |
| `docker-compose.yml` (root) | Backend + MongoDB + Redis |

### Frontend

| File | Purpose |
|------|---------|
| `frontend/Dockerfile` | Frontend Docker image |
| `frontend/.env.example` | Env template |

### Verify
- Rate limiting blocks excessive requests
- Docker compose starts all services
- Full e2e flow in production build

---

## All Packages

### Backend
```bash
# Phase 0
npm i bcryptjs dotenv cors morgan cookie-parser express-rate-limit
# Phase 1
npm i zod
# Phase 2
npm i multer cloudinary slugify
# Phase 4
npm i stripe razorpay
# Phase 6
npm i nodemailer node-cron
# Phase 7
npm i ioredis
# Phase 9C
npm i socket.io
# Phase 11
npm i helmet compression
```

### Frontend
```bash
# Phase 0
npm i tailwindcss @tailwindcss/vite react-router-dom axios @tanstack/react-query zustand react-hot-toast @fontsource/inter
# Phase 1
npm i react-hook-form @hookform/resolvers zod
# Phase 4
npm i @stripe/react-stripe-js @stripe/stripe-js
# Phase 8 (MUI for Admin/Dashboard)
npm i recharts @mui/material @mui/icons-material @mui/x-data-grid @mui/x-date-pickers @emotion/react @emotion/styled dayjs
# Phase 9C
npm i socket.io-client
```

---

## Architecture Pattern (Every Module)

```
module/
  module.model.js       -> Mongoose schema + model
  module.validation.js  -> Zod schemas
  module.repository.js  -> DB queries only
  module.service.js     -> Business logic (calls repository)
  module.controller.js  -> Request/response (calls service)
  module.routes.js      -> Express routes
```

**Flow**: Route -> Validate -> Auth -> Controller -> Service -> Repository -> DB

---

## Complete Backend Modules Summary

| # | Module | Key Features |
|---|--------|-------------|
| 1 | **Auth** | Register, login, logout, refresh token, forgot password (email), reset password, email verification, change password |
| 2 | **User** | Profile CRUD, avatar upload, address CRUD (add/edit/delete/set default), preferences, account deactivation |
| 3 | **Category** | Hierarchical categories (parent-child), slug, image, SEO meta, sort order |
| 4 | **Product** | Full CRUD, regularPrice/salePrice/costPrice, SKU, barcode, discount scheduling, images with alt text, SEO meta, featured, status (draft/active/archived), product types (simple/variable/digital/grouped) |
| 5 | **Variant** | Per-variant SKU, regularPrice, salePrice, costPrice, stock, images, attributes (color/size/etc), weight, dimensions, bulk update |
| 6 | **Cart** | Guest (localStorage) + authenticated (DB), merge on login, variant-aware |
| 7 | **Wishlist** | Add/remove, move to cart, price drop notifications |
| 8 | **Order** | Auto order number, price snapshot, status lifecycle, status history with notes, tracking info, estimated delivery, customer notes, admin notes, invoice generation |
| 9 | **Payment** | Stripe + Razorpay + COD, payment intent, webhook verification, refund processing |
| 10 | **Coupon** | Percentage/fixed/free-shipping/buy-x-get-y, min order, max discount, per-user limit, product/category targeting, scheduled |
| 11 | **Shipping** | Multiple methods (standard/express/overnight), rate by weight + zone, free shipping threshold |
| 12 | **Tax** | Region-based rates, inclusive/exclusive, tax class support |
| 13 | **Review** | Verified purchase, rating 1-5, images, helpful votes, report, admin moderation, auto product rating recalc |
| 14 | **Inventory** | Stock tracking per variant, low stock alerts, stock history, backorder support |
| 15 | **Email** | Nodemailer with HTML templates (welcome, verify, reset, order confirm, shipping, delivery, refund, abandoned cart, low stock) |
| 16 | **Cron** | Low stock alerts, abandoned cart reminders, sale price scheduler, order auto-confirm |
| 17 | **Analytics** | Revenue, orders, customers, products — daily/weekly/monthly aggregations |
| 18 | **Brand** | Brand CRUD with logo, product association |
| 19 | **Tag** | Product tagging system |
| 20 | **Collection** | Auto (rule-based) + manual product collections |
| 21 | **Notification** | Real-time (Socket.io) + persistent, order/promo/stock/system types |
| 22 | **Return** | Return request with reason/images, admin approval, refund processing, stock restore |
| 23 | **Banner** | Hero/sidebar/popup banners, scheduled, sortable |
| 24 | **Vendor** | Multi-vendor: store profile, product management, order split, commission tracking |
| 25 | **Page** | Static pages (about, FAQ, policies), admin rich text editor |
| 26 | **Activity Log** | Auto-log all admin actions with old/new values, IP tracking |
| 27 | **Settings** | Global store config (name, logo, currency, tax, maintenance mode, social links) |
| 28 | **Cache** | Redis caching with TTL + pattern invalidation, graceful fallback |
