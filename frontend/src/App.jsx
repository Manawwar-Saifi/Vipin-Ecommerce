import { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';

import queryClient from './lib/queryClient';
import useAuthStore from './store/authStore';
import { SESSION_HINT_KEY } from './lib/session';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import PageLoader from './components/PageLoader';

// Auth pages
const LoginPage = lazy(() => import('./modules/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('./modules/auth/pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./modules/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./modules/auth/pages/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('./modules/auth/pages/VerifyEmailPage'));

// User pages
const ProfilePage = lazy(() => import('./modules/user/pages/ProfilePage'));
const AddressesPage = lazy(() => import('./modules/user/pages/AddressesPage'));
const ChangePasswordPage = lazy(() => import('./modules/user/pages/ChangePasswordPage'));

// Product pages
const ProductListPage = lazy(() => import('./modules/product/pages/ProductListPage'));
const ProductDetailPage = lazy(() => import('./modules/product/pages/ProductDetailPage'));

// Cart page
const CartPage = lazy(() => import('./modules/cart/pages/CartPage'));

// Storefront pages
const HomePage = lazy(() => import('./modules/home/pages/HomePage'));
const WishlistPage = lazy(() => import('./modules/wishlist/pages/WishlistPage'));
const CheckoutPage = lazy(() => import('./modules/checkout/pages/CheckoutPage'));
const OrdersPage = lazy(() => import('./modules/order/pages/OrdersPage'));
const OrderDetailPage = lazy(() => import('./modules/order/pages/OrderDetailPage'));
const StaticPage = lazy(() => import('./modules/page/pages/StaticPage'));

// Admin pages
import AdminLayout from './layouts/AdminLayout';
const DashboardPage = lazy(() => import('./modules/dashboard/pages/DashboardPage'));
const AdminProductsPage = lazy(() => import('./modules/admin/pages/AdminProductsPage'));
const AdminProductEditPage = lazy(() => import('./modules/admin/pages/AdminProductEditPage'));
const AdminIntegrationsPage = lazy(() => import('./modules/admin/pages/AdminIntegrationsPage'));
// Category pages unrouted for now (kept for future use) — re-enable together with the route below:
// import CategoryPage from './modules/product/pages/CategoryPage';
const ThankYouPage = lazy(() => import('./modules/order/pages/ThankYouPage'));
const AdminOrdersPage = lazy(() => import('./modules/admin/pages/AdminOrdersPage'));
const AdminOrderDetailPage = lazy(() => import('./modules/admin/pages/AdminOrderDetailPage'));
const AdminUsersPage = lazy(() => import('./modules/admin/pages/AdminUsersPage'));
const AdminAnalyticsPage = lazy(() => import('./modules/admin/pages/AdminAnalyticsPage'));
const AdminCouponsPage = lazy(() => import('./modules/admin/pages/AdminCouponsPage'));
const AdminCategoriesPage = lazy(() => import('./modules/admin/pages/AdminCategoriesPage'));
const AdminBannersPage = lazy(() => import('./modules/admin/pages/AdminBannersPage'));
const AdminPagesPage = lazy(() => import('./modules/admin/pages/AdminPagesPage'));
const AdminSettingsPage = lazy(() => import('./modules/admin/pages/AdminSettingsPage'));
const AdminBrandsPage = lazy(() => import('./modules/admin/pages/AdminBrandsPage'));
const AdminTagsPage = lazy(() => import('./modules/admin/pages/AdminTagsPage'));
const AdminCollectionsPage = lazy(() => import('./modules/admin/pages/AdminCollectionsPage'));
const AdminShippingPage = lazy(() => import('./modules/admin/pages/AdminShippingPage'));
const AdminTaxPage = lazy(() => import('./modules/admin/pages/AdminTaxPage'));
const AdminProfilePage = lazy(() => import('./modules/admin/pages/AdminProfilePage'));
const AdminReviewsPage = lazy(() => import('./modules/admin/pages/AdminReviewsPage'));
const AdminReturnsPage = lazy(() => import('./modules/admin/pages/AdminReturnsPage'));
const AdminVendorsPage = lazy(() => import('./modules/admin/pages/AdminVendorsPage'));
const AdminActivityLogPage = lazy(() => import('./modules/admin/pages/AdminActivityLogPage'));
const AdminReportsPage = lazy(() => import('./modules/admin/pages/AdminReportsPage'));

// ── Utility pages ───────────────────────────────────────────────────
function NotFound() {
  return (
    <div
      className="min-h-[80vh] flex items-center justify-center px-4 py-20 text-center"
      style={{
        background:
          'radial-gradient(ellipse at top, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
      }}
    >
      <div>
        <p className="text-[11px] font-semibold tracking-[0.25em] text-[#1e88ff] uppercase mb-2">
          Lost in our store?
        </p>
        <h1
          className="text-[120px] lg:text-[180px] leading-none mb-2"
          style={{
            fontFamily: 'Georgia, "Playfair Display", serif',
            fontStyle: 'italic',
            fontWeight: 600,
            background: 'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 50%, #e01b23 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          404
        </h1>
        <h2
          className="text-[26px] lg:text-[34px] text-[#1e88ff] mb-3"
          style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
        >
          Page not found
        </h2>
        <p className="text-[14px] text-[#5b6270] max-w-md mx-auto mb-8">
          The page you're looking for doesn't exist or has been moved. Let's get you back to something beautiful.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href="/"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full text-white font-semibold text-[13px] shadow-sm hover:shadow-md transition"
            style={{
              background: 'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)',
            }}
          >
            Back to home
          </a>
          <a
            href="/products"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#ffffff] border border-[#e5e7eb] text-[#1e88ff] font-semibold text-[13px] hover:bg-[#f2f4f8] transition"
          >
            Browse products
          </a>
        </div>
      </div>
    </div>
  );
}

// ── App ─────────────────────────────────────────────────────────────
export default function App() {
  const { checkAuth, isLoading } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Keep tabs in step: tokens live in memory per tab, so a logout (or login)
  // in another tab is only visible through the shared localStorage hint.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== SESSION_HINT_KEY) return;
      const { isAuthenticated, clearSession } = useAuthStore.getState();
      if (e.newValue === null && isAuthenticated) clearSession();
      if (e.newValue === '1' && !isAuthenticated) checkAuth();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [checkAuth]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#ffffff]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ErrorBoundary>
        <Suspense fallback={<PageLoader fullScreen />}>
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
            <Route path="/products" element={<ProductListPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            {/* Category pages removed from routing for now (home is the primary
                show/buy surface). Keep the code for future use — re-enable: */}
            {/* <Route path="/category/:slug" element={<CategoryPage />} /> */}

            {/* Static pages (About, Contact, FAQ, Privacy, Terms, Shipping, Returns) */}
            <Route path="/pages/:slug" element={<StaticPage />} />

            {/* Open to guests — cart and checkout handle auth internally */}
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/thank-you/:orderNumber" element={<ProtectedRoute><ThankYouPage /></ProtectedRoute>} />
            <Route path="/wishlist" element={<ProtectedRoute><WishlistPage /></ProtectedRoute>} />
            <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
            <Route path="/orders/:orderNumber" element={<ProtectedRoute><OrderDetailPage /></ProtectedRoute>} />

            {/* Protected: User */}
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/addresses" element={<ProtectedRoute><AddressesPage /></ProtectedRoute>} />
            <Route path="/change-password" element={<ProtectedRoute><ChangePasswordPage /></ProtectedRoute>} />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin Dashboard — separate layout with MUI sidebar */}
          <Route path="/admin" element={
            <ProtectedRoute roles={['super_admin', 'admin', 'sub_admin', 'editor']}>
              <AdminLayout />
            </ProtectedRoute>
          }>
            <Route index element={<DashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/new" element={<AdminProductEditPage />} />
            <Route path="products/:id/edit" element={<AdminProductEditPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:id" element={<AdminOrderDetailPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="analytics" element={<AdminAnalyticsPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="banners" element={<AdminBannersPage />} />
            <Route path="pages" element={<AdminPagesPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="integrations" element={<AdminIntegrationsPage />} />
            <Route path="brands" element={<AdminBrandsPage />} />
            <Route path="tags" element={<AdminTagsPage />} />
            <Route path="collections" element={<AdminCollectionsPage />} />
            <Route path="shipping" element={<AdminShippingPage />} />
            <Route path="tax" element={<AdminTaxPage />} />
            <Route path="profile" element={<AdminProfilePage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="returns" element={<AdminReturnsPage />} />
            <Route path="vendors" element={<AdminVendorsPage />} />
            <Route path="activity-log" element={<AdminActivityLogPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
          </Route>
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
      <Toaster position="top-right" toastOptions={{
        duration: 3000,
        style: { fontFamily: 'Inter, sans-serif', fontSize: '14px' },
      }} />
    </QueryClientProvider>
  );
}
