# API Reference — Harsh-Comm

Base path: `/api/v1`

Auth columns: **Public** (no token), **Protected** (valid access token), **Admin** (permission check via `hasPermission`).

All responses follow the envelope shape:

```json
// Success
{ "success": true, "statusCode": 200, "message": "...", "data": null }

// Error
{ "success": false, "statusCode": 400, "message": "Validation failed",
  "errors": [{ "field": "body.email", "message": "Invalid email address" }] }
```

---

## 1. Auth — `/api/v1/auth`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | Public | Register new account. Sends verification email. Returns access token + sets refresh cookie. |
| POST | `/login` | Public | Login with email + password. Returns access token + sets refresh cookie. |
| POST | `/refresh-token` | Public (cookie) | Rotate access token using signed httpOnly refresh cookie. |
| POST | `/logout` | Protected | Clear refresh token from DB + cookie. |
| POST | `/forgot-password` | Public | Send password reset email (always returns success to avoid email enumeration). |
| POST | `/reset-password/:token` | Public | Set new password using reset token (10 min expiry). |
| GET | `/verify-email/:token` | Public | Verify email from verification link (24 hr expiry). |
| POST | `/resend-verification` | Public | Resend email verification link. |
| PUT | `/change-password` | Protected | Change password (requires current password). |
| GET | `/me` | Protected | Get current user profile. |

---

## 2. Users — `/api/v1/users`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/me` | Protected | Current user profile (alias for auth/me). |
| PUT | `/me` | Protected | Update profile (name, phone, preferences). |
| PUT | `/me/avatar` | Protected | Upload/update profile picture (Cloudinary). |
| DELETE | `/me` | Protected | Deactivate own account. |
| GET | `/me/addresses` | Protected | List saved addresses. |
| POST | `/me/addresses` | Protected | Add new address. |
| PUT | `/me/addresses/:id` | Protected | Update address. |
| DELETE | `/me/addresses/:id` | Protected | Delete address. |
| PUT | `/me/addresses/:id/default` | Protected | Set address as default. |
| GET | `/me/orders` | Protected | Shortcut to user's order history. |
| GET | `/customers` | Admin | List customers with `totalOrders`, `totalSpent`, `lastOrderAt`. |
| POST | `/staff` | Admin | Create sub_admin/editor with permissions. |
| PUT | `/staff/:id/permissions` | Admin | Update staff permissions. |
| PUT | `/staff/:id/role` | Admin | Change staff role. |
| DELETE | `/staff/:id` | Admin | Remove staff access (set to customer). |
| GET | `/staff` | Admin | List all staff members. |
| POST | `/admin` | super_admin | Create admin (full access). |
| DELETE | `/admin/:id` | super_admin | Delete admin. |

---

## 3. Products — `/api/v1/products`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List with search, filter, sort, paginate. |
| GET | `/featured` | Public | Featured products. |
| GET | `/new-arrivals` | Public | Recently published products. |
| GET | `/best-sellers` | Public | Top selling by order count. |
| GET | `/deals` | Public | Products with active discounts. |
| GET | `/:slug` | Public | Single product with variants, ratings, related. |
| GET | `/:id/related` | Public | Related products. |
| POST | `/` | Admin | Create product. |
| PUT | `/:id` | Admin | Update product. |
| DELETE | `/:id` | super_admin | Hard delete; admin soft-deletes (status=archived). |
| POST | `/:id/variants` | Admin | Add variant. |
| PUT | `/:id/variants/:variantId` | Admin | Update variant (price, stock, images). |
| DELETE | `/:id/variants/:variantId` | Admin | Remove variant. |
| PUT | `/:id/variants/bulk` | Admin | Bulk update variant prices/stock. |
| POST | `/:id/images` | Admin | Upload product images. |
| DELETE | `/:id/images/:imageId` | Admin | Remove image. |
| PUT | `/:id/images/reorder` | Admin | Reorder images. |
| PUT | `/:id/featured` | Admin | Toggle featured status. |

---

## 4. Categories — `/api/v1/categories`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | All categories (tree structure). |
| GET | `/:slug` | Public | Category with children. |
| GET | `/:slug/products` | Public | Products in category. |
| POST | `/` | Admin | Create category. |
| PUT | `/:id` | Admin | Update category. |
| DELETE | `/:id` | Admin | Delete (moves children up). |

---

## 5. Brands — `/api/v1/brands`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List brands. |
| GET | `/:slug` | Public | Brand by slug. |
| POST | `/` | Admin | Create brand. |
| PUT | `/:id` | Admin | Update brand. |
| DELETE | `/:id` | Admin | Delete brand. |

---

## 6. Tags — `/api/v1/tags`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List tags. |
| POST | `/` | Admin | Create tag. |
| PUT | `/:id` | Admin | Update tag. |
| DELETE | `/:id` | Admin | Delete tag. |

---

## 7. Collections — `/api/v1/collections`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List collections (rule-based or manual). |
| GET | `/:slug` | Public | Collection with products. |
| POST | `/` | Admin | Create collection. |
| PUT | `/:id` | Admin | Update collection. |
| DELETE | `/:id` | Admin | Delete collection. |

---

## 8. Cart — `/api/v1/cart`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Protected | Get cart (or guest cart client-side). |
| POST | `/add` | Protected | Add item to cart. |
| PUT | `/update-quantity` | Protected | Update item quantity. |
| DELETE | `/remove/:itemId` | Protected | Remove cart item. |
| DELETE | `/clear` | Protected | Clear cart. |
| POST | `/merge-guest` | Protected | Merge guest cart on login. |
| POST | `/validate` | Protected | Validate cart before checkout. |

---

## 9. Wishlist — `/api/v1/wishlist`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Protected | Get wishlist. |
| POST | `/add` | Protected | Add product to wishlist. |
| DELETE | `/remove/:productId` | Protected | Remove from wishlist. |
| POST | `/move-to-cart` | Protected | Move wishlist item to cart. |

---

## 10. Orders — `/api/v1/orders`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | Protected | Place order (from cart). Transactional: validates stock, snapshots prices, reserves stock, clears cart. |
| GET | `/my` | Protected | Customer's order history with pagination. |
| GET | `/my/:orderNumber` | Protected | Customer's single order detail (ownership checked). |
| GET | `/` | Admin | All orders with filters (status, date, payment). |
| GET | `/:id` | Admin | Single order detail. |
| PUT | `/:id/status` | Admin (`order:edit`) | Update order status (validated transitions). |
| POST | `/:id/cancel` | Protected | Cancel order (customer, pending/confirmed only). |
| POST | `/:id/notes` | Admin | Add admin note to order. |
| GET | `/:id/invoice` | Admin | Printable invoice (A4, rose-themed). |

---

## 11. Payments — `/api/v1/payments`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/create-intent` | Protected | Create Razorpay order or Stripe payment intent. Returns public checkout details only. |
| POST | `/confirm` | Protected | Confirm payment (verify Razorpay HMAC or Stripe intent status). Marks order paid + confirmed. |
| GET | `/order/:id` | Protected | Get payment record for order. |
| POST | `/webhook/razorpay` | Public (raw body) | Razorpay webhook — HMAC-SHA256 verification. Idempotent. |
| POST | `/webhook/stripe` | Public (raw body) | Stripe webhook — `stripe.webhooks.constructEvent`. Idempotent. |

---

## 12. Coupons — `/api/v1/coupons`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/validate` | Protected | Validate coupon code + calculate discount. |
| GET | `/` | Admin | List coupons. |
| POST | `/` | Admin | Create coupon (percentage/fixed/free_shipping/bxgy). |
| PUT | `/:id` | Admin | Update coupon. |
| DELETE | `/:id` | Admin | Delete coupon. |
| POST | `/:id/record-usage` | Admin | Record coupon usage against an order. |

---

## 13. Shipping — `/api/v1/shipping`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List shipping methods/zones. |
| POST | `/calculate` | Public | Calculate shipping cost for address/weight. |
| POST | `/` | Admin | Create shipping method. |
| PUT | `/:id` | Admin | Update shipping method. |
| DELETE | `/:id` | Admin | Delete shipping method. |

---

## 14. Reviews — `/api/v1/reviews`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/product/:productId` | Public | Product reviews with pagination. |
| POST | `/` | Protected | Create review (verified purchase enforced). |
| PUT | `/:id` | Protected | Update own review. |
| DELETE | `/:id` | Protected | Delete own review. |
| POST | `/:id/helpful` | Protected | Mark review helpful. |
| PUT | `/:id/moderate` | Admin (`review:moderate`) | Approve/reject review. |

---

## 15. Returns — `/api/v1/returns`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/request` | Protected | Request return (with reason + images). |
| GET | `/my` | Protected | Customer's return requests. |
| GET | `/` | Admin | All returns. |
| PUT | `/:id/status` | Admin (`return:manage`) | Approve/reject/process return. |

---

## 16. Notifications — `/api/v1/notifications`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Protected | List notifications. |
| GET | `/unread-count` | Protected | Unread notification count. |
| PUT | `/:id/read` | Protected | Mark notification read. |
| PUT | `/read-all` | Protected | Mark all notifications read. |

---

## 17. Banners — `/api/v1/banners`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | Public banners by position. |
| GET | `/:id` | Public | Single banner. |
| POST | `/` | Admin | Create banner (with image upload). |
| PUT | `/:id` | Admin | Update banner. |
| DELETE | `/:id` | Admin | Delete banner. |

---

## 18. Pages — `/api/v1/pages`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/:slug` | Public | Static page by slug (About, Contact, FAQ, etc.). |
| GET | `/` | Public | List published pages. |
| POST | `/` | Admin | Create page (rich text content). |
| PUT | `/:id` | Admin | Update page. |
| DELETE | `/:id` | Admin | Delete page. |

---

## 19. Settings — `/api/v1/settings`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | Store settings (name, currency, tax, social links, SEO). |
| PUT | `/` | Admin (`settings:edit`) | Update store settings (singleton upsert). |

---

## 20. Vendors — `/api/v1/vendors`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/apply` | Protected | Vendor application. |
| GET | `/profile` | Protected | Vendor's own profile. |
| GET | `/` | Admin | List vendors. |
| PUT | `/:id/approve` | Admin (`vendor:approve`) | Approve/reject vendor. |

---

## 21. Uploads — `/api/v1/uploads`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/image` | Protected | Generic image upload to Cloudinary (folder param). |

---

## 22. Activity Log — `/api/v1/activity-log`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Admin (`activity_log:view`) | List audit logs with filters (user, action, entity). |

---

## 23. Analytics — `/api/v1/analytics`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/overview` | Admin (`analytics:view`) | Total revenue, orders, customers, AOV. |
| GET | `/sales` | Admin | Revenue by day/week/month. |
| GET | `/orders` | Admin | Order count, avg value, status breakdown. |
| GET | `/customers` | Admin | New vs returning, top customers, LTV. |
| GET | `/products` | Admin | Top selling, low stock, category breakdown. |
| GET | `/revenue-by-payment` | Admin | Revenue by payment method. |

---

## 24. Integrations — `/api/v1/integrations`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Admin (`settings:view`) | List all providers with status (masked creds, source, last test). |
| GET | `/:providerId` | Admin (`settings:view`) | Get single provider config (masked secret fields). |
| PUT | `/:providerId` | Admin (`settings:edit`) | Save credentials (AES-256-GCM encrypted, live reload via cache invalidation). |
| POST | `/:providerId/test` | Admin (`settings:edit`) | Test connection (runs provider `test()` probe). |

Providers: `cloudinary`, `smtp`, `stripe`, `razorpay`, `gokwik`.

---

## 25. Health — `/api/v1/health`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/health` | Public | Returns `{ status: 'ok', timestamp }`. |

---

## 26. Error Codes

| Code | Meaning |
|------|---------|
| 400 | Bad request / validation failed |
| 401 | Unauthorized (missing or invalid token) |
| 403 | Forbidden (insufficient role/permission) |
| 404 | Not found |
| 409 | Conflict (e.g. email already exists) |
| 429 | Too many requests |
| 500 | Internal server error |
