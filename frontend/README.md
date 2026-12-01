# Harsh-Comm Frontend

React 19 storefront + MUI admin dashboard for the Harsh-Comm e-commerce platform.

## Tech Stack

- **Framework**: React 19 + Vite 8
- **Styling**: Tailwind CSS (storefront) + Material UI (admin dashboard)
- **State**: Zustand (auth) + React Query (server state)
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts
- **Font**: Inter (400/500/600/700)
- **Icons**: React Icons (HeroIcons)

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api/v1` |
| `VITE_STRIPE_PUBLIC_KEY` | Stripe publishable key (optional) | — |
| `VITE_RAZORPAY_KEY_ID` | Razorpay key ID (optional) | — |

## Storefront Pages

| Route | Page | Auth |
|-------|------|------|
| `/` | Homepage (hero, featured, deals, categories) | No |
| `/products` | Product list + search + filters + pagination | No |
| `/products/:slug` | Product detail + variants + reviews | No |
| `/cart` | Shopping cart | Yes |
| `/checkout` | 3-step checkout (address > payment > review) | Yes |
| `/wishlist` | Wishlist with move-to-cart | Yes |
| `/orders` | Order history | Yes |
| `/orders/:number` | Order detail + status timeline | Yes |
| `/login` | Login form | No |
| `/register` | Registration form | No |
| `/forgot-password` | Request password reset | No |
| `/reset-password/:token` | Set new password | No |
| `/profile` | Profile edit + avatar upload | Yes |
| `/addresses` | Address CRUD | Yes |
| `/change-password` | Change password | Yes |

## Admin Dashboard Pages (MUI)

| Route | Page | Components |
|-------|------|-----------|
| `/admin` | Dashboard | Summary Cards + Recharts (Area, Bar) |
| `/admin/products` | Products | DataGrid + search + stock badges |
| `/admin/categories` | Categories | Tree view + CRUD dialog |
| `/admin/orders` | Orders | DataGrid + status update dialog |
| `/admin/users` | Users | Tabs (Customers/Staff) + create staff + permissions |
| `/admin/coupons` | Coupons | DataGrid + create/edit dialog |
| `/admin/banners` | Banners | Card grid + scheduling |
| `/admin/pages` | Pages | DataGrid + HTML editor |
| `/admin/settings` | Settings | 4-section form (General, Regional, Social, SEO) |

## Architecture

```
src/
├── api/           Axios instance + API functions per module
├── store/         Zustand (auth store)
├── hooks/         React Query hooks (products, cart, orders, reviews, wishlist, user)
├── components/    Shared: Button, FormField, Alert, PriceDisplay, Pagination, ProtectedRoute
├── layouts/       MainLayout (Tailwind), AdminLayout (MUI sidebar + appbar)
├── lib/           queryClient, muiTheme
└── modules/       Feature modules
    ├── auth/      Login, Register, Forgot/Reset Password
    ├── user/      Profile, Addresses, Change Password
    ├── home/      Homepage
    ├── product/   List, Detail, ReviewSection, ProductCard, FilterSidebar
    ├── cart/      CartPage
    ├── checkout/  CheckoutPage (3-step)
    ├── order/     OrdersPage, OrderDetailPage
    ├── wishlist/  WishlistPage
    ├── dashboard/ DashboardPage (Recharts)
    └── admin/     Products, Categories, Orders, Users, Coupons, Banners, Pages, Settings
```

## Key Features

- **Auto token refresh**: 401 triggers silent refresh + queued retry
- **Protected routes**: Auth + role-based access with redirect
- **Server-side pagination**: Products, orders, users from backend
- **Skeleton loading**: Grid and card loading states
- **Client-side validation**: Zod rules matching backend
- **Toast notifications**: react-hot-toast for all actions
- **Responsive**: Mobile-first Tailwind breakpoints
