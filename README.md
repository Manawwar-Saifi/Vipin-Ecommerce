# Harsh-Comm

A production-grade, Shopify-inspired e-commerce platform built end-to-end —
23 backend modules, a rose/maroon themed storefront, a Material-UI admin
dashboard, two live payment gateways, an email system, cron jobs, and an
admin-controlled integrations subsystem where API keys for Cloudinary, SMTP,
Razorpay, Stripe, and future services (GoKwik, visitor tracking, etc.) can
be managed from the dashboard with **live-reload and no server restart**.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Feature Overview](#feature-overview)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Admin-Controlled Integrations](#admin-controlled-integrations)
- [Payment Gateways](#payment-gateways-razorpay--stripe)
- [Email System](#email-system)
- [Cron Jobs](#cron-jobs)
- [Role & Permission System](#role--permission-system)
- [API Endpoints](#api-endpoints)
- [Frontend Routes](#frontend-routes)
- [Design System](#design-system)
- [Testing](#testing)
- [Database Collections](#database-collections)
- [Deployment Notes](#deployment-notes)
- [Roadmap](#roadmap)

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| **Runtime** | Node.js (ES Modules) | ≥ 20 |
| **Web framework** | Express | 5.x |
| **Database** | MongoDB via Mongoose | 9.x |
| **Validation** | Zod | 4.x |
| **Auth** | JSON Web Tokens + httpOnly refresh cookie | - |
| **Password hashing** | bcryptjs | 3.x |
| **Media storage** | Cloudinary (admin-managed) | 2.x |
| **File uploads** | Multer (memory storage) | 2.x |
| **Email** | Nodemailer (admin-managed SMTP) | 8.x |
| **Payments** | Razorpay SDK + Stripe SDK | 2.x / 22.x |
| **Cron** | node-cron | 4.x |
| **Rate limiting** | express-rate-limit | 8.x |
| **Frontend framework** | React 19 + Vite 8 | - |
| **Admin UI** | MUI 7 + MUI X DataGrid 8 + MUI X Date Pickers | - |
| **Storefront UI** | Tailwind CSS 4 + custom rose/maroon theme | - |
| **State** | Zustand (auth) + React Query 5 (server cache) | - |
| **Forms** | React Hook Form + Zod resolvers | - |
| **Charts** | Recharts 3 | - |
| **Icons** | react-icons + @mui/icons-material | - |
| **Toasts** | react-hot-toast | - |
| **Date** | dayjs | - |
| **Font** | Inter (Google Fonts via @fontsource/inter) + Georgia serif (display) | - |

---

## Feature Overview

### Storefront (customer-facing)

- **Home page** with 14+ merchandising sections inspired by GIVA:
  - Festive hero banner with "Shubh Akshaya Tritiya" style headline + dual offer badges
  - Circular category tiles (8 categories auto-pulled from DB)
  - Trust bar (925 Silver · 6-Month Warranty · Lifetime Plating · 15-Day Return)
  - "Shop by Recipient" (Him / Her) full-card clickable banners
  - Festive promo trio (tall + stacked cards)
  - "Shubh Prices, Stunning Picks" pill band (Under ₹1499 / ₹1999)
  - "Shop by Colour" (Pure 925 Silver / Gold Plated / Rose Gold / Oxidised)
  - "New Launch" strip with maroon-accent category blobs
  - "Best styles, now for less!" horizontal product scroller (pulls top-discounted products)
  - "Pick Your …" horizontal scroller (dynamic category-driven heading)
  - Themed promo trio (Fragrances / Valentine / Bestsellers)
  - "Shop by Bond" 6-tile relationship grid (Wife / Husband / Mother / Sister / Brothers / Friends)
  - "Latest Collections" horizontal scroller with 3 themed collection cards
  - "All Yours Collection" full-width rose banner with cursive title + scattered hearts
  - "Shop by Motif" (Infinity / Knots / Water Drops / Leaves / Bubbles / Moon & Stars)
  - "Customer Stories" testimonials with protruding product thumbs
- **Product list page** with hero strip, search pill, rose-themed filter sidebar (mobile drawer), sort dropdown, skeleton loader, rose-themed empty state, pagination.
- **Product detail page** (PDP) with rose-glow image stage, large price + savings calculation, variant pill picker, quantity stepper, gradient Add-to-Cart, wishlist button, trust icons, SKU/tags, rich description, reviews, related products.
- **Cross-fade hover effect** on every product card — primary `images[0]` fades out while `images[1]` fades in with a 700ms cross-fade + zoom. Falls back gracefully to a single-image zoom when a product has only one image.
- **Slide-in cart drawer** opens from the header cart icon — quantity stepper, remove, subtotal, "View Cart" / "Checkout" actions — all backed by the same `useCart` mutations.
- **Cart page** with rose hero, item cards (rose-glow product thumbs, quantity stepper, line total), sticky maroon-bordered order summary.
- **Multi-step checkout** (Address → Shipping & Payment → Review) with gradient step indicator, themed address/shipping/payment cards, coupon box, sticky order summary. Supports Razorpay, Stripe, and COD — see [Payment Gateways](#payment-gateways-razorpay--stripe).
- **Order confirmation** — the Order Detail page shows a celebratory "Thank you!" hero + sparkle icon when an order is less than 5 minutes old; otherwise it renders as a normal detail view.
- **Order history** with status chips and stacked product thumbs.
- **Order detail page** with gradient timeline (pending → confirmed → processing → shipped → delivered), price breakdown, shipping address, tracking number, cancel dialog.
- **Wishlist page** with the same product card design + move-to-cart button.
- **User profile** with gradient avatar, editable personal info, 4 quick-link cards (Orders / Wishlist / Addresses / Change Password).
- **Addresses CRUD** with default-address toggle.
- **Change password page** with lock icon hero and themed form.
- **Auth pages** (Login, Register, Forgot Password, Reset Password) with rose radial gradient backgrounds, Georgia italic headings, themed form cards, success/error alerts.
- **404 page** with giant gradient "404", friendly copy, and dual CTA (Back to home / Browse products).

### Admin dashboard

- **Dashboard home** with KPI cards (revenue, orders, customers, AOV) and a sparkline.
- **Analytics page** with 7 live queries: revenue trend (area chart), order status (pie), top products (bar), top categories (horizontal bar), customer growth (line), revenue by payment method (stat cards).
- **Products** (MUI DataGrid): list, search, tabs by status, edit/delete icons, full-page edit with variants and image uploads. Variant system supports per-variant SKU, price, stock, attribute key/value, and **Cloudinary image upload** with live thumbnail.
- **Categories** hierarchical tree with inline add subcategory / edit / delete + null-safe rendering.
- **Customers** tab enriched with `totalOrders`, `totalSpent` (only paid orders), `lastOrderAt`, and email verification badge — computed via a single `$lookup` aggregation per page.
- **Staff** tab with permission picker modal.
- **Orders** with status update flow, order detail with Shopify-style timeline, printable invoice (single-page rose-themed A4 invoice with company letterhead).
- **Coupons** with type/value/min-order/usage limit/expiry + admin-friendly chip UI.
- **Banners** (card grid), **Pages** (DataGrid + dialog CMS).
- **Store Settings** (name, logo, currency, tax default, social links, SEO, maintenance mode).
- **Integrations page** — see [Admin-Controlled Integrations](#admin-controlled-integrations).

### Infrastructure

- **JWT auth** with access token (15 min) + httpOnly refresh cookie (7 d), silent refresh via axios interceptor.
- **6 roles** with 30+ granular permissions (see [Role & Permission System](#role--permission-system)).
- **Zod validation** on every write endpoint (bodies, params, query).
- **Central error handler** returning `{success, statusCode, message, errors}`.
- **`ApiError` + `ApiResponse`** helpers for consistent shapes.
- **`QueryBuilder`** utility supporting search/filter/sort/paginate on any list endpoint.
- **Soft delete** for products (archived status) + hard delete (super admin only).
- **Activity log** with middleware that auto-redacts secrets.
- **Rate limiting** (15 min window, 100 req/IP by default).
- **CORS** allow-list from `.env`.

---

## Architecture

```
┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│   Storefront     │      │   Admin Dashboard│      │   Third-party    │
│  (React + Tailwind│     │   (React + MUI)  │      │   Services       │
│  rose/maroon)    │      │                  │      │                  │
│                  │      │                  │      │  • Cloudinary    │
│  • HomePage      │      │  • Dashboard     │      │  • SMTP          │
│  • ProductList   │      │  • Analytics     │      │  • Razorpay      │
│  • PDP           │      │  • Products      │      │  • Stripe        │
│  • Cart Drawer   │      │  • Orders        │      │  • GoKwik (stub) │
│  • Checkout      │      │  • Customers     │      │                  │
│  • Orders        │      │  • Integrations  │◄────►│                  │
│  • Wishlist      │      │  • Settings      │      │                  │
│  • Profile       │      │                  │      │                  │
└────────┬─────────┘      └────────┬─────────┘      └────────▲─────────┘
         │                         │                         │
         │   React Query + Axios   │                         │
         │   (JWT + refresh cookie)│                         │
         ▼                         ▼                         │
┌────────────────────────────────────────────────┐           │
│          Express 5 API   (/api/v1)             │           │
│                                                │           │
│  ┌──────────┬──────────┬──────────┬──────────┐ │           │
│  │  auth    │  user    │ product  │ category │ │           │
│  │ brand    │  tag     │  cart    │ wishlist │ │           │
│  │ coupon   │ shipping │   tax    │  order   │ │           │
│  │ payment  │ review   │  return  │notificat.│ │           │
│  │ banner   │  page    │collection│ settings │ │           │
│  │ vendor   │activity  │analytics │ upload   │ │           │
│  │ integra. │                                │ │           │
│  └──────────┴──────────┴──────────┴──────────┘ │           │
│                                                │           │
│  Each module = Controller → Service →          │           │
│                Repository → Model               │           │
│                                                │           │
│  ┌────────────────────────────────────────┐    │           │
│  │ Integration Resolver (live reload)      │────┼───────────┘
│  │   DB creds → env fallback               │    │
│  │   AES-256-GCM encrypted at rest         │    │
│  │   Provider registry (pluggable)         │    │
│  └────────────────────────────────────────┘    │
│                                                │
│  ┌────────────────────────────────────────┐    │
│  │  Cron: abandoned cart / low stock /     │    │
│  │        coupon expiry (Asia/Kolkata)     │    │
│  └────────────────────────────────────────┘    │
└──────────────────┬─────────────────────────────┘
                   │
                   ▼
         ┌──────────────────┐
         │     MongoDB      │
         │   22 collections │
         └──────────────────┘
```

---

## Project Structure

```
Harsh-comm/
├── README.md
├── PLAN.md
├── backend/
│   ├── app.js                  ← Express app (CORS, webhooks, routes, errors)
│   ├── server.js               ← Entry: connectDB → initIntegrations → start → cron
│   ├── .env                    ← Environment (see below)
│   ├── .env.example            ← Template
│   └── src/
│       ├── config/
│       │   ├── env.js          ← Central config, frozen singleton
│       │   ├── db.js           ← Mongoose connect
│       │   ├── cloudinary.js   ← Lazy getter via integrations resolver
│       │   ├── stripe.js       ← Lazy async getClient('stripe')
│       │   ├── razorpay.js     ← Lazy async getClient('razorpay')
│       │   └── redis.js        ← Stub (future caching)
│       ├── constants/
│       │   └── index.js        ← Roles, statuses, enums, permission list
│       ├── middleware/
│       │   ├── auth.js         ← JWT verify + attach req.user
│       │   ├── authorize.js    ← hasPermission / requireRole
│       │   ├── validate.js     ← Zod schema runner
│       │   ├── errorHandler.js ← Global error catcher
│       │   ├── upload.js       ← Multer (memory)
│       │   ├── activityLogger.js ← Res.json interceptor + secret redaction
│       │   └── cache.js        ← Stub
│       ├── utils/
│       │   ├── ApiError.js
│       │   ├── ApiResponse.js
│       │   ├── asyncHandler.js
│       │   ├── QueryBuilder.js
│       │   ├── generateSlug.js
│       │   ├── email.js        ← Nodemailer with 8 helpers (lazy via resolver)
│       │   ├── emailTemplates/
│       │   │   ├── layout.js       ← Shared rose/maroon HTML shell
│       │   │   ├── welcome.js
│       │   │   ├── passwordReset.js
│       │   │   ├── passwordChanged.js
│       │   │   ├── orderConfirmation.js
│       │   │   ├── orderShipped.js
│       │   │   ├── orderDelivered.js
│       │   │   ├── orderCancelled.js
│       │   │   └── abandonedCart.js
│       │   └── cron.js         ← node-cron jobs (abandoned/lowstock/coupon)
│       ├── integrations/       ← ⭐ Admin-controlled integrations subsystem
│       │   ├── encryption.js   ← AES-256-GCM with master key + rotation
│       │   ├── registry.js     ← Pluggable provider registry
│       │   ├── resolver.js     ← DB→env fallback + singleton cache + invalidate
│       │   ├── index.js        ← Boot hook (initIntegrations)
│       │   └── providers/
│       │       ├── cloudinary.js
│       │       ├── smtp.js
│       │       ├── stripe.js
│       │       ├── razorpay.js
│       │       └── gokwik.js   ← Stub (proves pluggability)
│       ├── seed/
│       │   └── adminSeed.js    ← Creates super_admin account
│       ├── test/               ← 9 test suites (369 assertions total)
│       │   ├── authTest.js
│       │   ├── catalogTest.js
│       │   ├── productTest.js
│       │   ├── shoppingTest.js
│       │   ├── orderTest.js
│       │   ├── postOrderTest.js
│       │   ├── contentTest.js
│       │   ├── advancedTest.js
│       │   └── integrationTest.js
│       ├── modules/
│       │   ├── auth/
│       │   ├── user/
│       │   ├── upload/         ← Generic image upload (variants etc.)
│       │   ├── integrations/   ← ⭐ CRUD API for integrations
│       │   │   ├── integration.model.js       ← Encrypted cred store
│       │   │   ├── integration.repository.js
│       │   │   ├── integration.service.js     ← encrypt/decrypt/merge/test
│       │   │   ├── integration.controller.js
│       │   │   ├── integration.routes.js
│       │   │   └── integration.validation.js
│       │   ├── product/        ← variants + inventory + related
│       │   ├── category/       ← hierarchical tree
│       │   ├── brand/
│       │   ├── tag/
│       │   ├── cart/           ← lastActivityAt + abandonment tracking
│       │   ├── wishlist/
│       │   ├── coupon/
│       │   ├── shipping/
│       │   ├── tax/
│       │   ├── order/          ← place, status flow, email hooks
│       │   ├── payment/        ← Razorpay + Stripe + COD, webhooks
│       │   ├── review/
│       │   ├── return/
│       │   ├── notification/
│       │   ├── banner/
│       │   ├── page/
│       │   ├── collection/
│       │   ├── settings/
│       │   ├── vendor/
│       │   ├── activityLog/
│       │   └── analytics/
│       └── routes.js           ← Central route mounting
│
└── frontend/
    ├── index.html              ← Loads Razorpay checkout.js
    ├── .env.example
    └── src/
        ├── App.jsx             ← Router + 404 page
        ├── main.jsx
        ├── index.css           ← Tailwind + Inter font + print styles + datagrid tweaks
        ├── api/                ← Axios instance + API wrappers
        │   ├── axios.js        ← Auth interceptor, refresh-on-401
        │   ├── authApi.js
        │   ├── productApi.js
        │   ├── cartApi.js
        │   ├── orderApi.js
        │   ├── wishlistApi.js
        │   ├── userApi.js
        │   ├── reviewApi.js
        │   ├── couponApi.js
        │   ├── shippingApi.js
        │   ├── paymentApi.js   ← create-intent + confirm
        │   ├── uploadApi.js    ← generic image upload
        │   ├── integrationsApi.js  ← ⭐
        │   └── adminApi.js     ← All admin endpoints
        ├── store/
        │   └── authStore.js    ← Zustand + localStorage + checkAuth
        ├── hooks/
        │   ├── useCart.js
        │   ├── useOrders.js
        │   ├── useProducts.js
        │   ├── useUser.js
        │   └── useWishlist.js
        ├── components/
        │   ├── Button.jsx          ← 6 variants, rose-themed
        │   ├── FormField.jsx
        │   ├── PasswordField.jsx
        │   ├── Alert.jsx
        │   ├── PriceDisplay.jsx
        │   ├── Pagination.jsx
        │   ├── ConfirmDialog.jsx
        │   ├── CartDrawer.jsx      ← ⭐ Slide-in cart
        │   └── ProtectedRoute.jsx
        ├── layouts/
        │   ├── MainLayout.jsx      ← Storefront header + pincode + footer + cart drawer
        │   └── AdminLayout.jsx     ← MUI sidebar + AppBar + Integrations link
        ├── lib/
        │   ├── queryClient.js
        │   └── muiTheme.js         ← Shopify-inspired B&W MUI theme (admin)
        └── modules/
            ├── home/pages/HomePage.jsx                 ← 14+ merchandising sections
            ├── product/
            │   ├── pages/ProductListPage.jsx
            │   ├── pages/ProductDetailPage.jsx
            │   └── components/{ProductCard,FilterSidebar,ReviewSection}.jsx
            ├── cart/pages/CartPage.jsx
            ├── checkout/pages/CheckoutPage.jsx         ← Razorpay + Stripe + COD
            ├── wishlist/pages/WishlistPage.jsx
            ├── order/pages/{OrdersPage,OrderDetailPage}.jsx
            ├── user/pages/{ProfilePage,AddressesPage,ChangePasswordPage}.jsx
            ├── auth/pages/{Login,Register,ForgotPassword,ResetPassword}Page.jsx
            ├── dashboard/pages/DashboardPage.jsx       ← Admin home (KPIs + charts)
            └── admin/
                ├── pages/
                │   ├── AdminProductsPage.jsx
                │   ├── AdminProductEditPage.jsx        ← Variants + Cloudinary upload
                │   ├── AdminCategoriesPage.jsx
                │   ├── AdminOrdersPage.jsx
                │   ├── AdminOrderDetailPage.jsx        ← Printable invoice
                │   ├── AdminUsersPage.jsx              ← Enriched customer stats
                │   ├── AdminAnalyticsPage.jsx
                │   ├── AdminCouponsPage.jsx
                │   ├── AdminBannersPage.jsx
                │   ├── AdminPagesPage.jsx
                │   ├── AdminSettingsPage.jsx
                │   └── AdminIntegrationsPage.jsx       ← ⭐ Pluggable provider UI
                └── components/
                    └── IntegrationProviderForm.jsx     ← ⭐ Dynamic form
```

---

## Quick Start

### Prerequisites

- **Node.js 20+** (ES modules)
- **MongoDB 6+** running locally or a connection string
- **Cloudinary account** (optional — can be added later via admin UI)
- **SMTP credentials** (optional — can be added later via admin UI)

### Install

```bash
# Clone and install
git clone <repo>
cd Harsh-comm

# Backend
cd backend
npm install
cp .env.example .env
# Fill in required env vars (see Environment Variables section)

# Frontend
cd ../frontend
npm install
cp .env.example .env
```

### Seed the super admin

```bash
cd backend
npm run seed:admin
# → admin@harshcomm.com / Admin@123456
```

### Run in development

```bash
# Terminal 1 — backend
cd backend
npm run dev
# Server runs on http://localhost:5000
# You should see:
#   ✓ Server running on port 5000 [development]
#   [integrations] Loaded 5 provider adapters: cloudinary, smtp, stripe, razorpay, gokwik
#   [cron] started 3 scheduled job(s)

# Terminal 2 — frontend
cd frontend
npm run dev
# Storefront: http://localhost:5173
# Admin:     http://localhost:5173/admin (log in with super admin)
```

### Build for production

```bash
# Frontend
cd frontend
npm run build
# Output in frontend/dist/

# Backend
cd ../backend
npm start
# Or use a process manager: pm2 start server.js --name harsh-comm
```

---

## Environment Variables

All backend config lives in `backend/.env`. **The server refuses to start** if
any `required()` variable is missing — fail-fast is the intent.

```env
# ── Server ─────────────────────────────────────────────────────
NODE_ENV=development
PORT=5000

# ── Database ───────────────────────────────────────────────────
MONGO_URI=mongodb://localhost:27017/harsh-comm

# ── JWT ────────────────────────────────────────────────────────
JWT_ACCESS_SECRET=<64+ random chars>
JWT_REFRESH_SECRET=<64+ random chars>
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# ── Cookie ─────────────────────────────────────────────────────
COOKIE_SECRET=<64+ random chars>

# ── Integrations master key (REQUIRED) ─────────────────────────
# AES-256-GCM key. Generate with:
#   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
INTEGRATIONS_ENCRYPTION_KEY=<64 hex chars>
# Optional: set during a key rotation window so old records still decrypt
PREVIOUS_ENCRYPTION_KEY=

# ── Public app URL (used in email links) ───────────────────────
APP_URL=http://localhost:5173

# ── Cron — set to 'true' to disable all scheduled jobs ─────────
DISABLE_CRON=false

# ── Cloudinary (optional — can be set later via admin UI) ──────
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# ── SMTP (optional — can be set later via admin UI) ────────────
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

# ── Stripe (optional) ──────────────────────────────────────────
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# ── Razorpay (optional) ────────────────────────────────────────
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

# ── CORS ───────────────────────────────────────────────────────
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# ── Rate limiting ──────────────────────────────────────────────
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100

# ── Redis (optional, unused for now) ───────────────────────────
REDIS_URL=redis://localhost:6379
```

**Frontend `frontend/.env`:**

```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...     # only if using Stripe from the client
VITE_RAZORPAY_KEY_ID=                       # optional — backend returns it too
```

---

## Admin-Controlled Integrations

**This is the headline feature.** Instead of hardcoding every third-party API
key in `.env`, the admin manages them in the dashboard. Changes take effect
instantly with **no server restart**.

### How it works

```
┌─────────────────────────┐
│  Admin Integrations Page│   ← PUT /api/v1/integrations/cloudinary
│  (Cloudinary tab, form) │       { enabled: true, creds: {...} }
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│ integration.service     │
│  1. encrypt(creds)      │   ← AES-256-GCM with master key
│  2. upsert DB record    │
│  3. resolver.invalidate │   ← drops cached SDK client
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│  Next getCloudinary()   │
│  request pulls fresh    │
│  creds from resolver    │
│  → DB (decrypt)         │
│  → env fallback         │
│  → null (unconfigured)  │
└─────────────────────────┘
```

### Security

- **AES-256-GCM** encryption at rest. Master key is a 32-byte hex string in
  `INTEGRATIONS_ENCRYPTION_KEY` env var, required at startup.
- **Per-record random IV** (12 bytes) + auth tag, stored alongside the
  ciphertext as base64 strings.
- **Key rotation** via `PREVIOUS_ENCRYPTION_KEY` — decryption tries both keys,
  so you can roll the master key without downtime.
- **Masked reads**: `GET /api/v1/integrations/cloudinary` returns
  `{apiSecret: "••••••"}` — the plaintext never leaves the server.
- **Partial save merge**: if the admin leaves a secret field as `••••••`, the
  service keeps the existing value and only updates the fields that changed.
- **Activity log redaction**: the `activityLogger` middleware auto-redacts any
  field containing `password`, `secret`, `token`, `apiKey`, etc. before
  writing to the audit log.

### Provider registry (pluggable)

Each provider is a self-registering adapter under
`backend/src/integrations/providers/`. The adapter contract:

```js
registerProvider({
  id: 'cloudinary',             // unique id
  label: 'Cloudinary',          // UI label
  category: 'media',            // media | email | payment | checkout | analytics
  fields: [                     // dynamic form schema
    { key: 'cloudName', label: 'Cloud name', type: 'text', required: true },
    { key: 'apiKey',    label: 'API key',    type: 'text', required: true },
    { key: 'apiSecret', label: 'API secret', type: 'password', required: true },
  ],
  secretFields: ['apiSecret'],  // keys masked in API responses
  fromEnv() { ... },            // env fallback mapping
  validate(creds) { ... },      // return error message or null
  buildClient(creds) { ... },   // return an SDK instance
  async test(creds) { ... },    // return { ok, message } after a real probe
});
```

Adding a new provider (e.g. **GoKwik** for real when you're ready) is **one
file** in `providers/` plus one import in `integrations/index.js`. The admin
UI auto-discovers it via `GET /api/v1/integrations`.

### 5 providers shipped today

| Provider | Category | Status | Env fallback | Test probe |
|---|---|---|---|---|
| **Cloudinary** | media | Live | ✅ | Uploads a 1×1 PNG, then deletes it |
| **SMTP** | email | Live | ✅ | `transporter.verify()` |
| **Stripe** | payment | Live | ✅ | `stripe.balance.retrieve()` |
| **Razorpay** | payment | Live | ✅ | `rzp.payments.all({count:1})` |
| **GoKwik** | checkout | Stub (placeholder) | ❌ | Returns "placeholder" message |

### Admin UI

`/admin/integrations` shows a two-column layout:
- **Left sidebar**: provider list grouped by category, each with a "configured" dot.
- **Right panel**: dynamic form built from the active provider's `fields` metadata. Includes an Enabled toggle, **Test Connection** button (runs the adapter's `test()` and shows result inline), and **Save Changes** button.
- Each card shows a source chip: **Admin-managed** (DB), **From .env** (fallback), or **Not configured**.

---

## Payment Gateways (Razorpay + Stripe)

Both gateways are wired end-to-end with the admin-controlled integrations
subsystem. COD also works out of the box.

### Flow

```
User clicks "Pay Now"
      ▼
placeOrder() creates the order with paymentStatus=pending
      ▼
POST /api/v1/payments/create-intent (non-COD only)
      │
      ├─ Razorpay: rzp.orders.create() → returns { rzpOrderId, keyId, amount }
      │           → frontend opens window.Razorpay checkout modal
      │           → on success: POST /confirm with razorpay_order_id, payment_id, signature
      │           → server verifies HMAC-SHA256(orderId|paymentId, keySecret)
      │
      └─ Stripe:   stripe.paymentIntents.create() → returns { clientSecret }
                  → frontend stripe.confirmPayment()
                  → server retrieves intent and asserts status === 'succeeded'
      ▼
Order.paymentStatus = 'paid', orderStatus = 'confirmed'
      ▼
sendOrderConfirmationEmail (fire-and-forget)
      ▼
Redirect → /orders/:orderNumber (celebration hero appears)
```

### Webhooks

Mounted in `app.js` **before** `express.json()` so the raw body is available
for signature verification:

| Route | Verification | Handled events |
|---|---|---|
| `POST /api/v1/payments/webhook/razorpay` | HMAC-SHA256 against `x-razorpay-signature` using `webhookSecret` (falls back to `keySecret`) | `payment.captured`, `order.paid` |
| `POST /api/v1/payments/webhook/stripe` | `stripe.webhooks.constructEvent` using `webhookSecret` | `payment_intent.succeeded` |

Both are idempotent against the synchronous `/confirm` endpoint — replaying a
webhook on an already-paid order is a no-op.

### Where to set the creds

Either in `.env`:

```env
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

…or (preferred) via the admin UI at **Admin → Integrations → Razorpay / Stripe**.
DB-saved keys take precedence; env is the fallback.

---

## Email System

### Nodemailer via the SMTP provider

`backend/src/utils/email.js` exposes a single `sendEmail({ to, subject, html, text })`
plus 8 shortcut helpers. The transporter is a **lazy singleton** fetched
from the integrations resolver, so admin-saved SMTP creds take effect on the
very next email with no restart.

**Graceful no-op:** when SMTP isn't configured, helpers log a warning and
return `{ ok: false, skipped: true }` instead of throwing. Auth and order
flows never crash because the email didn't go out.

### Templates

All 8 templates live in `backend/src/utils/emailTemplates/` and share
`layout.js` — a rose/maroon themed HTML shell with a pink-gradient header and
a grey footer. Each template exports a function returning `{ subject, html, text }`.

| Template | Trigger | Delivery |
|---|---|---|
| `welcome` | `POST /auth/register` success | Fire-and-forget |
| `passwordReset` | `POST /auth/forgot-password` | Awaited (so SMTP failures surface) |
| `passwordChanged` | `POST /auth/reset-password` + `/auth/change-password` | Fire-and-forget |
| `orderConfirmation` | `POST /orders` (place order) | Fire-and-forget |
| `orderShipped` | Admin `PUT /orders/:id/status` → shipped | Fire-and-forget |
| `orderDelivered` | Admin status → delivered | Fire-and-forget |
| `orderCancelled` | `DELETE /orders/:id` (customer cancel) | Fire-and-forget |
| `abandonedCart` | Cron: carts idle > 24h | Fire-and-forget |

---

## Cron Jobs

`backend/src/utils/cron.js` schedules three jobs via `node-cron`, all in
`Asia/Kolkata` timezone. Started from `server.js` **after DB connect**, guarded
by `DISABLE_CRON=true` and `NODE_ENV !== 'test'`. Each job is non-throwing
and has a manually-triggerable export.

| Job | Schedule | What it does |
|---|---|---|
| **Abandoned cart reminder** | `*/30 * * * *` (every 30 min) | Find carts where `lastActivityAt > 24h ago` and `reminderSentAt === null`. Send one email, stamp `reminderSentAt`, never re-send. |
| **Low stock alert** | `0 9 * * *` (daily 9 AM) | Query products where `trackInventory && stock ≤ lowStockThreshold`. Logs results (future: email super admin summary). |
| **Coupon expiry cleanup** | `0 2 * * *` (daily 2 AM) | Deactivate coupons with `expiresAt < now && isActive === true`. |

For manual testing during development:

```js
import { jobs } from './src/utils/cron.js';
await jobs.abandonedCart();
await jobs.lowStock();
await jobs.couponExpiry();
```

---

## Role & Permission System

### 6 roles

```
super_admin  →  Full access. One seeded instance only — cannot be deleted.
admin        →  Full access. Created by super_admin.
sub_admin    →  Custom permissions from the 30+ list. Created by admin.
editor       →  Content-only custom permissions. Created by admin.
vendor       →  Own store management (vendor module).
customer     →  Default role on register. Can shop, review, order, return.
```

### 30+ permissions

```
product:view     product:create   product:edit    product:delete
category:view    category:create  category:edit   category:delete
order:view       order:edit       order:delete
coupon:view      coupon:create    coupon:edit     coupon:delete
review:view      review:moderate
banner:view      banner:create    banner:edit     banner:delete
page:view        page:create      page:edit       page:delete
analytics:view   settings:view    settings:edit
return:view      return:manage    vendor:view     vendor:approve
activity_log:view
```

The `hasPermission('product:edit')` middleware checks both the role
(super_admin/admin bypass) and the user's `permissions` array.

---

## API Endpoints

Every module exposes a REST API under `/api/v1`. Auth column: **Public**,
**Protected** (any logged-in user), **Admin** (`hasPermission` check).

| Module | Endpoints | Auth |
|---|---|---|
| **Auth** | register, login, logout, refresh, me, forgot-password, reset-password, verify-email, resend-verification | Public + Protected |
| **Users** | profile, update-profile, avatar, addresses CRUD, customers list, staff list + CRUD, permissions update | Protected + Admin |
| **Products** | list, search, featured, new-arrivals, best-sellers, deals, slug, by-id, related, admin/all, CRUD, variants CRUD (incl. bulk), images CRUD, featured toggle, hard-delete | Public + Admin |
| **Categories** | tree, list, slug, CRUD | Public + Admin |
| **Brands** | list, slug, CRUD | Public + Admin |
| **Tags** | list, CRUD | Public + Admin |
| **Cart** | get, add, update-qty, remove, clear, merge-guest, validate | Protected |
| **Wishlist** | get, add, remove, move-to-cart | Protected |
| **Coupons** | validate (customer), CRUD, record-usage (admin) | Protected + Admin |
| **Shipping** | public list, CRUD, calculate | Public + Admin |
| **Orders** | place, my-orders, my-order-by-number, cancel, admin list, status update, admin-note, get-by-id | Protected + Admin |
| **Payments** | `POST /create-intent`, `POST /confirm`, `GET /order/:id`, **`POST /webhook/razorpay`** (raw body), **`POST /webhook/stripe`** (raw body) | Protected + public webhooks |
| **Reviews** | product reviews, create, update, delete, helpful, admin moderate | Public + Protected + Admin |
| **Returns** | request, my-returns, admin status flow | Protected + Admin |
| **Notifications** | list, unread count, mark-read, mark-all-read | Protected |
| **Banners** | public list by position, CRUD | Public + Admin |
| **Pages** | public by slug, CRUD | Public + Admin |
| **Collections** | public list, CRUD + rule-based sync | Public + Admin |
| **Settings** | get (public), update (admin) | Public + Admin |
| **Vendors** | apply, profile, admin approve/reject | Protected + Admin |
| **Uploads** | `POST /image` (generic Cloudinary upload with folder param) | Protected |
| **Activity Log** | list (admin) | Admin |
| **Analytics** | overview, sales, orders, top-products, top-categories, customers, revenue-by-payment | Admin |
| **Integrations** ⭐ | list, get, save (PUT), test (POST) | Admin (`settings:view/edit`) |

---

## Frontend Routes

### Storefront (uses `MainLayout`)

| Route | Page | Auth |
|---|---|---|
| `/` | HomePage (14 merchandising sections) | No |
| `/products` | Product list + filters + search | No |
| `/products/:slug` | Product detail + reviews + related | No |
| `/login` | Login | No |
| `/register` | Register | No |
| `/forgot-password` | Password reset request | No |
| `/reset-password/:token` | Password reset form | No |
| `/cart` | Full cart page | Yes |
| `/checkout` | 3-step checkout | Yes |
| `/wishlist` | Wishlist grid | Yes |
| `/orders` | Order history | Yes |
| `/orders/:orderNumber` | Order detail + celebration hero for new orders | Yes |
| `/profile` | Profile + quick links | Yes |
| `/addresses` | Address CRUD | Yes |
| `/change-password` | Change password | Yes |
| `*` | Gradient 404 page | No |

### Admin (uses `AdminLayout`)

| Route | Page | Permission |
|---|---|---|
| `/admin` | Dashboard (KPI cards + revenue chart) | any admin |
| `/admin/analytics` | Full analytics page | `analytics:view` |
| `/admin/products` | Product DataGrid | `product:view` |
| `/admin/products/new` | New product (full-page editor) | `product:create` |
| `/admin/products/:id/edit` | Edit product + variants + Cloudinary upload | `product:edit` |
| `/admin/categories` | Category tree | `category:view` |
| `/admin/orders` | Order management | `order:view` |
| `/admin/orders/:id` | Order detail + printable invoice | `order:view` |
| `/admin/users` | Customers + Staff tabs | `customer:view` / staff mgmt |
| `/admin/coupons` | Coupon CRUD | `coupon:view` |
| `/admin/banners` | Banner card grid | `banner:view` |
| `/admin/pages` | CMS pages | `page:view` |
| `/admin/integrations` ⭐ | Pluggable provider config | `settings:view` |
| `/admin/settings` | Store settings | `settings:view` |

---

## Design System

### Storefront theme (rose / maroon / cream)

```
Primary maroon gradient  #8a1b3a → #a82350     (buttons, headings)
Dark maroon              #6e132e                (hover states)
Rose pink                #d72c4a                (accents, heart icons)
Cream backgrounds        #fde1e4, #fef3f5, #fff6f0
Gold accents             #e6c478, #b8941f, #d4a017
Success green            #008060 (bg #e3f8ef)
Amber yellow             #fef3c7, #fde68a, #fcd34d  (testimonial cards)

Display font             Georgia (italic) / "Playfair Display"
Body font                Inter 400-700 via @fontsource/inter
```

All storefront pages use this palette. Hero strips use a radial gradient
`#fde1e4 → #fef3f5 → #fff6f0` for a consistent "welcome mat" feel. Product
cards have a cross-fade hover effect (primary → secondary image).

### Admin theme (B&W Shopify-inspired)

The admin dashboard uses a separate MUI theme (`src/lib/muiTheme.js`) with:

- **Primary**: `#1a1a1a` (near-black)
- **Background default**: `#f6f6f7`
- **Paper**: `#ffffff`
- **Font**: Inter at 12px/14px/16px
- **DataGrid**: 12px rows, compact 48px row height
- **Sidebar**: dark (`#1a1a1a`) drawer with square active indicator
- **Print styles**: single-page A4 invoice with hidden chrome

### Shared components

| Component | Variants | Used by |
|---|---|---|
| `Button` | primary, secondary, soft, danger, ghost, dark | Every form |
| `FormField` | text input with label + error + rose focus ring | Auth, addresses, checkout |
| `PasswordField` | eye toggle + rose focus | Auth, change password |
| `Alert` | success / error / info / warning | All forms |
| `PriceDisplay` | sm / md / lg with struck-through MRP | PDP, cards |
| `Pagination` | circular pill buttons with gradient active | Product list, admin tables |
| `ConfirmDialog` | destructive variant with warning icon | Every delete |
| `CartDrawer` | Slide-in side cart | Main layout |

---

## Testing

```bash
cd backend

# Unit tests (per module)
npm run test:auth           # 40 assertions
npm run test:catalog        # 40 assertions
npm run test:product        # 42 assertions
npm run test:shopping       # 37 assertions
npm run test:order          # 36 assertions
npm run test:postorder      # 40 assertions
npm run test:content        # 35 assertions
npm run test:advanced       # 37 assertions

# Full end-to-end flow
npm run test:integration    # 62 assertions

# Total: 369 assertions, 0 failures
```

Each test file spins up a local HTTP client, seeds fresh data, runs through
the module's endpoints, and teardown the test database. Tests do **not**
require Cloudinary/SMTP/payment keys — those are mocked or skipped when
unconfigured.

### Smoke test for the integrations subsystem

```bash
cd backend
node -e "
import('./src/integrations/index.js').then(async (mod) => {
  await mod.initIntegrations();
  const { encrypt, decrypt } = await import('./src/integrations/encryption.js');
  const { listProviders } = await import('./src/integrations/registry.js');
  const roundtrip = decrypt(encrypt({ apiSecret: 'top-secret' }));
  console.log('encryption ok:', JSON.stringify(roundtrip));
  console.log('providers:', listProviders().map(p => p.id).join(', '));
});
"
```

Expected output:

```
[integrations] Loaded 5 provider adapters: cloudinary, smtp, stripe, razorpay, gokwik
encryption ok: {"apiSecret":"top-secret"}
providers: cloudinary, smtp, stripe, razorpay, gokwik
```

---

## Database Collections

22 MongoDB collections, all defined in `backend/src/modules/*/`.

| # | Collection | Key fields | Indexes |
|---|---|---|---|
| 1 | **User** | email, password (hashed), role, permissions, addresses, phone, avatar | email (unique), role, isActive |
| 2 | **Category** | name, slug, parent (self-ref), image, sortOrder | slug (unique), parent |
| 3 | **Brand** | name, slug, logo | slug (unique) |
| 4 | **Tag** | name, slug | slug (unique) |
| 5 | **Product** | name, slug, sku, pricing, variants[], images[], category, brand, ratings{}, soldCount, status | slug (unique), sku, text(name+description), (category,brand,status,salePrice) |
| 6 | **Cart** | user, items[], **lastActivityAt**, **abandoned**, **reminderSentAt** | user (unique), lastActivityAt |
| 7 | **Wishlist** | user, products[] | user (unique) |
| 8 | **Coupon** | code, type, value, limits, expiresAt, isActive, usedBy[] | code (unique), isActive |
| 9 | **Shipping** | method, zones[], rates | - |
| 10 | **Tax** | rate, country, state | - |
| 11 | **Order** | orderNumber, user, items[], addresses{}, statusHistory[], payment info, total | orderNumber (unique), user, paymentStatus |
| 12 | **Payment** | order, user, method, status, paymentId, metadata | order, user, (metadata.rzpOrderId) |
| 13 | **Review** | user, product, order, rating, comment, verifiedPurchase | (user,product) unique compound |
| 14 | **Return** | order, items[], status flow, reason | order, status |
| 15 | **Notification** | user, type, title, message, isRead, metadata | (user,isRead) |
| 16 | **Banner** | title, image, position, startDate, endDate | position, isActive |
| 17 | **Page** | title, slug, content (HTML), isPublished | slug (unique) |
| 18 | **Collection** | name, slug, rules{}, products[] | slug (unique) |
| 19 | **Settings** | singleton: storeName, currency, socialLinks, SEO | - |
| 20 | **Vendor** | user, storeSlug, approvedAt, bankDetails | user (unique), storeSlug (unique) |
| 21 | **ActivityLog** | user, action, entity, entityId, description, ip, userAgent, diffs | (user,createdAt), action, entity |
| 22 | **Analytics** | date, revenue, orders, customers (daily snapshot) | date |
| 23 | **Integration** ⭐ | providerId, enabled, encryptedCreds{iv,tag,ct,keyVersion}, updatedBy, lastTestStatus | providerId (unique) |

---

## Deployment Notes

### Production checklist

- [ ] Generate real secrets for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`, `INTEGRATIONS_ENCRYPTION_KEY` (use `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` for each).
- [ ] Set `NODE_ENV=production`.
- [ ] Set `APP_URL` to your real domain (used in email links).
- [ ] Set `CORS_ORIGINS` to include only your production domains.
- [ ] Point `MONGO_URI` at a managed cluster (Atlas, etc.).
- [ ] Save Cloudinary + SMTP + Razorpay + Stripe creds via **Admin → Integrations** (or keep them in `.env` as fallback).
- [ ] Register Razorpay webhook at `https://api.yourdomain.com/api/v1/payments/webhook/razorpay` with `webhookSecret`.
- [ ] Register Stripe webhook at `https://api.yourdomain.com/api/v1/payments/webhook/stripe` with `whsec_...`.
- [ ] Run `npm run seed:admin` once, then change the default password.
- [ ] Confirm cron timezone matches your business (`Asia/Kolkata` by default).
- [ ] Set up process manager (PM2 recommended) with `pm2 start server.js --name harsh-comm`.
- [ ] Put NGINX in front for HTTPS + gzip.

### Rotating the integrations master key

1. Generate a new key: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
2. Move the current `INTEGRATIONS_ENCRYPTION_KEY` → `PREVIOUS_ENCRYPTION_KEY`.
3. Set `INTEGRATIONS_ENCRYPTION_KEY` to the new key.
4. Restart. Existing records still decrypt via the fallback. New saves use the new key.
5. Re-save each integration once (via the admin UI) to re-encrypt it with the new key.
6. After all records are re-encrypted, unset `PREVIOUS_ENCRYPTION_KEY` and restart.

---

## Roadmap

### Shipped ✅

- 23 backend modules, 100+ API endpoints, 369 test assertions
- JWT auth + 6 roles + 30+ permissions
- Cloudinary media, Razorpay + Stripe payments with webhooks
- Nodemailer SMTP + 8 transactional email templates wired into auth/order flows
- Cron jobs: abandoned cart, low stock, coupon expiry
- Admin-controlled integrations with AES-256-GCM encryption + live reload
- Rose/maroon storefront with 14 merchandising sections, cart drawer, variable products, variant image uploads
- MUI admin dashboard with analytics, DataGrids, printable invoices, integrations UI

### Next up 🔜

- **GoKwik smart checkout** (COD RTO prevention) — fill the existing stub in `src/integrations/providers/gokwik.js`
- **Visitor tracking** — new provider adapter (Google Analytics 4 / Meta Pixel / Clarity) + lightweight session collection
- **WhatsApp Business API** — order updates, abandoned cart nudges
- **SMS OTP** — MSG91 / Twilio adapters
- **Email campaign builder** — Mailchimp / Klaviyo connector
- **Redis caching** — fill the `config/redis.js` + `middleware/cache.js` stubs
- **Multi-currency** — storefront currency picker + conversion
- **Multi-language (i18n)** — react-i18next with DB-backed string bundles
- **Delivery partner integrations** — Shiprocket / Delhivery tracking
- **Recommendation engine** — "You may also like" via collaborative filtering
- **Elasticsearch** — full-text search replacing the current text index
- **Marketplace mode** — full vendor dashboards (already has the data model)
- **Subscriptions** — recurring billing via Stripe Subscriptions

Every item above slots into the existing integration registry pattern —
add one adapter file, one import line, and it shows up in the admin UI.

---

## License

Private project. All rights reserved.

---

## Credits

Designed and built by Harsh Kumar. Inspired by GIVA, Shopify, and countless
late nights pairing with Claude Code.
