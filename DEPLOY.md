# Deploying Harsh-Comm to Vercel

This project is set up to deploy as **two separate Vercel projects** — one for
the React storefront and one for the Express backend. They live in the same
repo (monorepo style) but are treated as independent projects with their own
build, env vars, and URL.

---

## 1. Prerequisites

- A [Vercel](https://vercel.com) account (Hobby tier works for testing,
  Pro recommended for production because of higher function durations and
  unlimited cron jobs).
- A **MongoDB Atlas** cluster (or any externally-reachable MongoDB instance —
  not localhost). Create one for free at
  [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas).
- (Optional but recommended) Cloudinary, SMTP (e.g. Gmail App Password,
  Resend, SendGrid), Razorpay/Stripe accounts. These can also be configured
  later via the admin Integrations UI without redeploying.

---

## 2. Deploy the backend

### 2.1 Create the Vercel project

1. Push the repo to GitHub.
2. In Vercel, **Add New → Project → Import Git Repository**.
3. Pick the repo. On the project setup screen:
   - **Root Directory**: `backend`
   - **Framework preset**: `Other` (Vercel auto-detects via `vercel.json`)
   - **Build Command**: leave blank (no build step needed)
   - **Output Directory**: leave blank
4. Click **Deploy** (it will fail the first time because env vars are missing
   — that's fine, we set them next).

### 2.2 Set the backend environment variables

In **Project → Settings → Environment Variables**, add these for the
**Production** environment:

| Variable | Required | Example / How to generate |
|---|---|---|
| `NODE_ENV` | ✅ | `production` |
| `MONGO_URI` | ✅ | `mongodb+srv://user:pass@cluster.mongodb.net/harsh-comm` |
| `JWT_ACCESS_SECRET` | ✅ | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_REFRESH_SECRET` | ✅ | (same generator, different value) |
| `JWT_ACCESS_EXPIRY` |   | `15m` |
| `JWT_REFRESH_EXPIRY` |   | `7d` |
| `COOKIE_SECRET` | ✅ | (same generator) |
| `INTEGRATIONS_ENCRYPTION_KEY` | ✅ | (same generator — 64 hex chars) |
| `PREVIOUS_ENCRYPTION_KEY` |   | leave blank for first deploy |
| `APP_URL` | ✅ | `https://your-frontend.vercel.app` (used in email links) |
| `CORS_ORIGINS` | ✅ | `https://your-frontend.vercel.app` (comma-separated, no trailing slash) |
| `CRON_SECRET` | ✅ | (same generator — Vercel uses this for cron auth) |
| `DISABLE_CRON` |   | leave blank — Vercel cron is wired separately |
| `RATE_LIMIT_WINDOW_MS` |   | `900000` |
| `RATE_LIMIT_MAX` |   | `100` |
| `CLOUDINARY_CLOUD_NAME` |   | optional fallback |
| `CLOUDINARY_API_KEY` |   | optional fallback |
| `CLOUDINARY_API_SECRET` |   | optional fallback |
| `STRIPE_SECRET_KEY` |   | optional fallback |
| `STRIPE_WEBHOOK_SECRET` |   | optional fallback |
| `RAZORPAY_KEY_ID` |   | optional fallback |
| `RAZORPAY_KEY_SECRET` |   | optional fallback |
| `RAZORPAY_WEBHOOK_SECRET` |   | optional fallback |
| `SMTP_HOST` |   | optional fallback (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` |   | optional fallback (e.g. `587`) |
| `SMTP_USER` |   | optional fallback |
| `SMTP_PASS` |   | optional fallback |

> The "optional fallback" rows can be left empty if you plan to manage them
> via **Admin → Integrations** in the dashboard — that's the recommended
> path. They're listed here in case you want bootstrap defaults that the
> resolver picks up before you've saved any DB records.

### 2.3 Whitelist Vercel IPs in MongoDB Atlas

Atlas blocks all IPs by default. **Project → Network Access → Add IP Address**
→ enter `0.0.0.0/0` (allow from anywhere) for simplicity. For tighter
security, use a [Vercel + Atlas peering](https://www.mongodb.com/docs/atlas/security-vpc-peering/)
or fixed egress IPs (paid tier).

### 2.4 Redeploy

Trigger a redeploy after setting env vars. The deploy logs should show:

```
✓ MongoDB connected: cluster0-shard-...
[integrations] Loaded 5 provider adapters: cloudinary, smtp, stripe, razorpay, gokwik
```

The Lambda is now warm. Check `https://your-backend.vercel.app/api/v1/health`
— should return `{ status: 'ok', timestamp: '...' }`.

---

## 3. Deploy the frontend

### 3.1 Create the Vercel project

1. **Add New → Project → Import Git Repository** (same repo).
2. Project setup:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - Vercel auto-detects everything from `frontend/vercel.json`.

### 3.2 Set the frontend environment variables

| Variable | Required | Value |
|---|---|---|
| `VITE_API_URL` | ✅ | `https://your-backend.vercel.app/api/v1` |
| `VITE_STRIPE_PUBLISHABLE_KEY` |   | `pk_test_...` (only if using Stripe Elements client-side) |
| `VITE_RAZORPAY_KEY_ID` |   | optional — backend returns it via `/payments/create-intent` |

### 3.3 Deploy

Click **Deploy**. The first build takes ~1 min.

After it goes live, update the backend's `CORS_ORIGINS` and `APP_URL` to
match the actual frontend domain, then redeploy the backend. The two have
to know about each other.

---

## 4. Wire up the integrations after first deploy

Log in to the deployed admin panel as super-admin. Go to **Admin →
Integrations** and save credentials for:

1. **Cloudinary** — image uploads will work after this.
2. **SMTP** — emails (welcome, order confirmation, password reset) will work
   after this. Hit "Test connection" to verify.
3. **Razorpay** and/or **Stripe** — payment checkout flows.

The admin form encrypts secrets with AES-256-GCM before they hit MongoDB.
Saved keys take effect **immediately** — no Vercel redeploy needed.

---

## 5. Register payment webhooks

Both gateways need a public URL to call when payments complete:

**Razorpay dashboard** → Settings → Webhooks → Add:
- URL: `https://your-backend.vercel.app/api/v1/payments/webhook/razorpay`
- Active events: `payment.captured`, `order.paid`
- Secret: paste into `RAZORPAY_WEBHOOK_SECRET` in Vercel env (or Admin →
  Integrations → Razorpay → "Webhook secret").

**Stripe dashboard** → Developers → Webhooks → Add:
- URL: `https://your-backend.vercel.app/api/v1/payments/webhook/stripe`
- Events: `payment_intent.succeeded`
- Copy the signing secret → `STRIPE_WEBHOOK_SECRET` (or via Integrations UI).

---

## 6. Verify the deploy

Walk through this end-to-end smoke test:

1. **Backend health**: `GET https://your-backend.vercel.app/api/v1/health` → 200.
2. **Frontend loads**: `https://your-frontend.vercel.app` → home page renders.
3. **Auth flow**: register a test user → welcome email arrives (if SMTP is set).
4. **Image upload**: log in as admin → go to Products → upload an image → it
   appears in Cloudinary with a `https://res.cloudinary.com/.../products/...` URL.
5. **Checkout flow**: as a customer, add a product → cart drawer opens →
   checkout → COD order completes → thank-you page shows → order email arrives.
6. **Cron** (Vercel Pro only): wait for `*/30 * * *` to fire, or trigger
   manually:
   ```bash
   curl -H "Authorization: Bearer $CRON_SECRET" \
     https://your-backend.vercel.app/api/cron/abandoned-cart
   ```

---

## 7. Known limitations on Vercel

These are real serverless constraints — adjust your expectations or pick a
different host (Render, Railway, Fly.io) for the backend if any of these
matter to you:

- **Function execution limit**: 10s on Hobby, 60s on Pro, 300s on Enterprise.
  Most API requests finish in under 500ms; the cron jobs can be slow if
  thousands of carts are abandoned at once.
- **Cron jobs only run on Pro+**: Hobby is limited to 1 invocation/day per
  schedule with a 60s execution cap.
- **Cold starts**: ~500-1500ms for the first request after idle. Mongo
  connection caching mitigates the worst of it.
- **Body size**: 4.5MB on Hobby, 100MB on Pro. The current `express.json`
  limit of 10MB is configured for traditional hosting — if you hit the
  Hobby ceiling on image uploads, lower it in `app.js`.
- **No background tasks**: any code after `res.send()` may not run. Keep
  email sends and other side-effects synchronous-await'd inside the request.
  (We already do this — `sendOrderConfirmationEmail` is awaited inside
  `placeOrder` flows.)
- **In-memory rate limiter**: `express-rate-limit`'s default in-memory store
  is per-Lambda-instance, so a determined attacker could fan out across
  cold starts. For real protection use Redis-backed or Vercel WAF rules.

---

## 8. Going live (production checklist)

- [ ] Real `MONGO_URI` pointing to a production-grade Atlas cluster.
- [ ] All four 64-char secrets generated freshly (not the dev defaults).
- [ ] `NODE_ENV=production` set in Vercel.
- [ ] `CORS_ORIGINS` is exactly the frontend domain — no wildcards, no http.
- [ ] Cloudinary, SMTP, Razorpay, Stripe credentials saved (Admin →
      Integrations) and "Test connection" passes for each.
- [ ] Razorpay + Stripe webhooks registered with the live signing secrets.
- [ ] `npm run seed:admin` was run **once** locally against the production
      Atlas cluster (or via Vercel Function Console) to create the super
      admin. Change the password immediately on first login.
- [ ] `CRON_SECRET` set and Vercel Pro plan active (or accept that crons
      only run once a day on Hobby).
- [ ] Custom domain configured for both projects + auto-HTTPS via Vercel.
- [ ] Privacy policy and Terms of Service pages filled out (Admin → Pages).
- [ ] Spot-check the Lighthouse score on the home page; the `2.1MB` JS
      bundle is large but acceptable for a first launch.
