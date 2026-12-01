# Security — Harsh-Comm

## 1. Authentication & Sessions

| Control | Implementation |
|---------|---------------|
| Access token | JWT, 15-minute expiry, returned in response body |
| Refresh token | JWT, 7-day expiry, signed `httpOnly` cookie |
| Cookie flags | `httpOnly: true`, `secure: true` in production, `sameSite: 'none'` in production / `'lax'` in development |
| Refresh-token rotation | New refresh token issued on every refresh; old one cleared from DB |
| Token revocation | Logout clears refresh token from DB and cookie; deactivated accounts (`isActive: false`) rejected on login |
| Password reset | `crypto.randomBytes(32)` token, SHA-256 hashed in DB, 10-minute expiry, single-use |
| Email verification | `crypto.randomBytes(32)` token, SHA-256 hashed in DB, 24-hour expiry |

## 2. Password Security

| Control | Implementation |
|---------|---------------|
| Hashing algorithm | bcryptjs with salt factor 12 |
| Minimum length | 8 characters |
| Complexity | Must contain ≥1 uppercase, ≥1 lowercase, ≥1 number |
| Password never logged | `select: false` on schema; stripped in `toJSON` transform |

> **Note:** `new-context.md` specifies Argon2id. The current implementation uses bcryptjs. This is a known gap — see the implementation plan.

## 3. Authorization (RBAC)

- 6 roles: `super_admin`, `admin`, `sub_admin`, `editor`, `vendor`, `customer`
- 30+ granular permissions (`product:edit`, `order:delete`, `settings:edit`, etc.)
- `super_admin` and `admin` have all permissions automatically
- `sub_admin`/`editor` checked against `user.permissions[]`
- Server-side authorization on every protected operation via `authorize()` / `hasPermission()` / `hasAllPermissions()`
- Ownership checks: customers can only access their own orders, addresses, profile

## 4. Transport & Cookies

- CORS allow-list from `.env` (no wildcards in production)
- `credentials: true` for refresh-token cookie
- Refresh token cookie is `httpOnly` — inaccessible to JavaScript (XSS mitigation)
- CSRF protection: **not yet implemented** (known gap — see implementation plan)

## 5. Input Validation

- Zod validation on every write endpoint (body, params, query)
- `validate()` middleware replaces request data with parsed/cleaned values
- Field-level error responses with `field` + `message`
- No raw query construction — Mongoose ODM prevents NoSQL injection
- Mass assignment protection: Zod schemas whitelist allowed fields

## 6. File Upload Security

- Multer memory storage (files never touch disk)
- MIME type allow-list: `image/jpeg`, `image/png`, `image/webp`, `image/gif`
- Max file size: 5 MB
- Max file count: 10
- Images uploaded to Cloudinary (not local storage)

## 7. Error Handling

- Centralized `errorHandler` middleware (mounted last in `app.js`)
- Consistent JSON error shape: `{success, statusCode, message, errors, stack?}`
- Stack traces **stripped in production** (`env.isDev` gate)
- Mongoose errors mapped to appropriate HTTP codes (CastError → 400, ValidationError → 400, duplicate key → 409)
- JWT errors mapped to 401
- Multer errors mapped to 400

## 8. Secrets Management

- Integration credentials (Cloudinary, SMTP, Stripe, Razorpay) encrypted at rest with **AES-256-GCM**
- Master key from `INTEGRATIONS_ENCRYPTION_KEY` env var (32 bytes, required at startup)
- Per-record random 12-byte IV + auth tag, stored as base64
- Key rotation support via `PREVIOUS_ENCRYPTION_KEY`
- Masked reads: `GET /integrations/:providerId` returns `••••••` for secret fields
- Partial save merge: masked fields left as-is preserve existing values
- Activity logger auto-redacts fields matching `password`, `secret`, `token`, `apiKey`, `webhookSecret`, etc.

## 9. Payment Security

- Razorpay: HMAC-SHA256(`orderId\|paymentId`, `keySecret`) verified server-side
- Stripe: `stripe.webhooks.constructEvent` with webhook secret
- Webhooks mounted **before** `express.json()` to capture raw body for signature verification
- Webhooks idempotent against synchronous `/confirm` (replay = no-op)
- Never trust frontend success callback — payment confirmed only after server-side verification
- Secret keys never exposed to frontend; only public keyId / clientSecret returned

## 10. Rate Limiting

- `express-rate-limit` globally on `/api` (default 100 req / 15 min per IP)
- Configurable via `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX`
- **Gap:** no auth-specific rate limits on login/register/forgot-password (in implementation plan)

## 11. Security Headers

- **Gap:** Helmet not yet implemented (in implementation plan)
- CORS provides origin restriction
- No `X-Content-Type-Options`, `X-Frame-Options`, `Content-Security-Policy` yet

## 12. Audit Logging

- `activityLogger` middleware wraps `res.json` on successful (2xx) responses
- Captures: user, action, entity, entityId, description, IP, user agent, old/new values
- Secret fields automatically redacted before writing to audit log
- Fire-and-forget — never blocks the response

## 13. Known Gaps & Remediation

| Gap | Severity | Planned Fix |
|-----|----------|-------------|
| Argon2id instead of bcryptjs | Medium | Migrate password hashing to Argon2id |
| CSRF protection missing | High | Add CSRF middleware for cookie-auth state-changing requests |
| Helmet security headers missing | Medium | Add Helmet middleware (CSP, X-Frame-Options, etc.) |
| Auth-specific rate limiting | Medium | Separate stricter limits for `/auth/login`, `/auth/register`, `/auth/forgot-password` |
| Structured logging (Pino) | Low | Replace console.log with Pino |
| Dependency vulnerability scanning | Low | Add `npm audit` to CI |

## 14. JWT Revocation Limitations

- Access tokens are stateless and valid until expiry (15 min) — cannot be individually revoked
- Refresh tokens are stored in DB and can be cleared (logout, deactivation)
- Compromised access token remains valid until expiry; mitigate with short expiry

## 15. Production Checklist

- [ ] Generate fresh 64-char secrets for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`, `INTEGRATIONS_ENCRYPTION_KEY`
- [ ] Set `NODE_ENV=production`
- [ ] Set `CORS_ORIGINS` to production domain only (no wildcards, no http)
- [ ] Set `APP_URL` to production domain (used in email links)
- [ ] Rotate any credentials committed to version control (e.g. `harsh.txt`)
- [ ] Enable Helmet + CSRF + auth rate limiting
- [ ] Run `npm audit` and fix vulnerabilities
- [ ] Configure MongoDB Atlas IP whitelist or VPC peering
