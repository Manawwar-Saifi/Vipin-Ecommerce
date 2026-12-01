# Architecture — Harsh-Comm

## 1. System Overview

Harsh-Comm is a modular monolith e-commerce platform with a clear separation between the customer-facing storefront and the admin dashboard. The backend is an Express 5 REST API (`/api/v1`) backed by MongoDB (Mongoose). The frontend is React 19 + Vite with Tailwind CSS (storefront) and MUI (admin).

```
┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│   Storefront     │      │   Admin Dashboard│      │   Third-party    │
│  (React + Tailwind│     │   (React + MUI)  │      │   Services       │
│  rose/maroon)    │      │                  │      │  • Cloudinary    │
│                  │      │  • Dashboard     │      │  • SMTP          │
│  • HomePage      │      │  • Analytics     │      │  • Razorpay      │
│  • ProductList   │      │  • Products      │      │  • Stripe        │
│  • PDP           │      │  • Orders        │      │  • GoKwik (stub) │
│  • Cart Drawer   │      │  • Customers     │      │                  │
│  • Checkout      │      │  • Integrations  │◄────►│                  │
│  • Orders        │      │  • Settings      │      │                  │
│  • Wishlist      │      │                  │      │                  │
│  • Profile       │      │                  │      │                  │
└────────┬─────────┘      └────────┬─────────┘      └────────▲─────────┘
         │                         │                         │
         │   React Query + Axios   │                         │
         │   (JWT + refresh cookie)│                         │
         ▼                         ▼                         │
┌────────────────────────────────────────────────┐           │
│          Express 5 API   (/api/v1)             │           │
│                                                │           │
│  Each module = Controller → Service →          │           │
│                Repository → Model               │           │
│                                                │           │
│  Integration Resolver (live reload)            │───────────┘
│  Cron: abandoned cart / low stock / coupon     │
│  expiry (Asia/Kolkata)                         │
└──────────────────┬─────────────────────────────┘
                   │
                   ▼
          ┌──────────────────┐
          │     MongoDB      │
          │   23 collections │
          └──────────────────┘
```

## 2. Layered Architecture (Backend)

Every module follows `Controller → Service → Repository → Model`:

| Layer | Responsibility |
|-------|---------------|
| **Controller** | Thin HTTP layer — extracts input, calls service, sends `ApiResponse` |
| **Service** | Business logic — validation, orchestration, transaction boundaries |
| **Repository** | Pure Mongoose queries — no business logic |
| **Model** | Mongoose schema, indexes, virtuals, pre-save hooks |
| **Validation** | Zod schemas run via `validate()` middleware |
| **Middleware** | Auth (JWT), Authorize (RBAC/permissions), Validate, Error handler, Upload, Activity logger |

## 3. Request Lifecycle

1. **Client** sends HTTP request to Express app
2. **`app.js`** applies global middleware: CORS → JSON body → cookies → rate limiter → morgan (dev)
3. **Webhook routes** (Razorpay/Stripe) mount *before* `express.json()` to capture raw body for signature verification
4. **`routes.js`** mounts module routers under `/api/v1`
5. **Module middleware** (`auth`, `authorize`, `validate`) runs before the controller
6. **Controller** calls **Service**, which calls **Repository** → **Model** (MongoDB)
7. **`errorHandler`** (last middleware) catches errors and returns consistent `{success, statusCode, message, errors}` JSON
8. **Activity logger** wraps `res.json` to audit successful mutations (with secret redaction)

## 4. Authentication & Sessions

- **Access token**: JWT, 15-minute expiry, returned in response body, sent in `Authorization: Bearer` header
- **Refresh token**: JWT, 7-day expiry, stored in signed `httpOnly` cookie, rotated on every refresh
- **Silent refresh**: Axios interceptor catches 401, calls `/auth/refresh-token`, retries the failed request
- **Logout**: clears refresh token from DB and cookie

## 5. Authorization (RBAC)

| Role | Capabilities |
|------|-------------|
| `super_admin` | Full access, created only via seed script, cannot be deleted |
| `admin` | Full access, created by super_admin |
| `sub_admin` | Custom permissions assigned by admin |
| `editor` | Content-only permissions (products, categories, banners, pages) |
| `vendor` | Own store management |
| `customer` | Default shopper role |

`super_admin` and `admin` bypass all permission checks. `sub_admin`/`editor` are checked against `user.permissions[]`. `hasPermission()` and `hasAllPermissions()` middleware enforce granular access.

## 6. Admin-Controlled Integrations (Live Reload)

Instead of hardcoding third-party keys in `.env`, admins manage credentials in the dashboard. Changes take effect with **no server restart**.

**Flow:**
```
Admin saves PUT /api/v1/integrations/:provider
   → service.save() encrypts creds (AES-256-GCM) → upserts DB record
   → resolver.invalidate('providerId') drops cached creds + SDK client
   → Next getClient()/getCreds() rebuilds from fresh DB state
```

**Fallback chain:** DB (decrypted) → `.env` via `provider.fromEnv()` → `null` (unconfigured)

**Providers shipped:** Cloudinary, SMTP, Stripe, Razorpay, GoKwik (stub)

## 7. Database Design

23 MongoDB collections. Key design decisions:

- **Order items** snapshot product name, SKU, price, image at order time (historical preservation)
- **User** embeds addresses and preferences; refreshToken stored on user document
- **Cart** one per user, with `lastActivityAt` for abandonment tracking
- **Integration** stores `encryptedCreds {iv, tag, ct, keyVersion}` — plaintext never persisted
- **Indexes**: slugs (unique), SKUs (unique), orderNumber (unique), email (unique), status filters, text index on product name+description

## 8. Payments

| Gateway | Flow | Verification |
|---------|------|--------------|
| Razorpay | `rzp.orders.create()` → frontend modal → `confirmPayment` | HMAC-SHA256(`orderId\|paymentId`, `keySecret`) |
| Stripe | `stripe.paymentIntents.create()` → `stripe.confirmPayment()` → `confirmPayment` | `stripe.paymentIntents.retrieve()` asserts `status === 'succeeded'` |
| COD | Order created with `paymentStatus: pending` | Marked `paid` on delivery (order status → `delivered`) |

Webhooks mounted before `express.json()` for raw-body signature verification. Idempotent against synchronous `/confirm`.

## 9. Cron Jobs (node-cron, Asia/Kolkata)

| Job | Schedule | Action |
|-----|----------|--------|
| Abandoned cart reminder | `*/30 * * * *` | Email carts idle >24h with no reminder sent |
| Low stock alert | `0 9 * * *` | Log products at/below `lowStockThreshold` |
| Coupon expiry cleanup | `0 2 * * *` | Deactivate expired coupons |

All jobs non-throwing. Started from `server.js` after DB connect, guarded by `DISABLE_CRON` and `NODE_ENV !== 'test'`.

## 10. Email System

Nodemailer via admin-managed SMTP integration. Lazy singleton transporter fetched from the integrations resolver — admin-saved SMTP creds take effect on the next email with no restart.

8 templates sharing a rose/maroon HTML layout:
`welcome`, `passwordReset`, `passwordChanged`, `orderConfirmation`, `orderShipped`, `orderDelivered`, `orderCancelled`, `abandonedCart`.

Graceful no-op: when SMTP unconfigured, helpers return `{ok: false, skipped: true}` instead of throwing.

## 11. Frontend Architecture

- **React Router** with nested routes: storefront uses `MainLayout`, admin uses `AdminLayout` (MUI sidebar + ThemeProvider)
- **Zustand** (`authStore`): user, isAuthenticated, login/register/logout/checkAuth with refresh-token fallback
- **React Query 5**: server-state cache, 30s stale time, retry on failure
- **Axios** instance: base URL from `.env`, auto-attaches access token, `withCredentials: true`, 401 auto-refresh + retry queue
- **React Hook Form + Zod resolvers**: form validation
- **react-hot-toast**: toasts
- **Storefront theme**: rose/maroon (`#8a1b3a → #a82350`), Georgia display font, Inter body
- **Admin theme**: MUI Shopify-inspired B&W (`#1a1a1a` primary, `#f6f6f7` background)

## 12. Deployment Architecture

Two independent Vercel projects (monorepo):

- **Backend**: root directory `backend/`, framework `Other`, no build step, env vars set in Vercel dashboard
- **Frontend**: root directory `frontend/`, framework `Vite`, auto-build

MongoDB connection cached via `globalThis._mongoose` for serverless warm invocation reuse. Cron jobs migrated to Vercel Cron Jobs on Pro plan.

## 13. Security Architecture

- JWT access (15m) + httpOnly refresh cookie (7d), Secure + SameSite (None in prod, Lax in dev)
- bcryptjs password hashing (salt 12)
- Zod validation on all write endpoints
- Centralized error handler — no stack traces in production
- Activity logger redacts secret fields (`password`, `secret`, `token`, `apiKey`, etc.)
- AES-256-GCM encryption for integration credentials at rest
- CORS allow-list from `.env`, credentials enabled
- express-rate-limit (global, configurable window/max)

## 14. Testing

9 test suites in `backend/src/test/`, 369 assertions total:
`authTest`, `catalogTest`, `productTest`, `shoppingTest`, `orderTest`, `postOrderTest`, `contentTest`, `advancedTest`, `integrationTest`

Each spins up an HTTP client, seeds fresh data, runs endpoints, tears down the test DB. Payment/Cloudinary/SMTP keys mocked or skipped when unconfigured.
