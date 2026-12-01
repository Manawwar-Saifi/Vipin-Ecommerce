import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';

import queryClient from './lib/queryClient';
import useAuthStore from './store/authStore';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';

// Auth pages
import LoginPage from './modules/auth/pages/LoginPage';
import RegisterPage from './modules/auth/pages/RegisterPage';
import ForgotPasswordPage from './modules/auth/pages/ForgotPasswordPage';
import ResetPasswordPage from './modules/auth/pages/ResetPasswordPage';

// User pages
import ProfilePage from './modules/user/pages/ProfilePage';
import AddressesPage from './modules/user/pages/AddressesPage';
import ChangePasswordPage from './modules/user/pages/ChangePasswordPage';

// Product pages
import ProductListPage from './modules/product/pages/ProductListPage';
import ProductDetailPage from './modules/product/pages/ProductDetailPage';

// Cart page
import CartPage from './modules/cart/pages/CartPage';

// Storefront pages
import HomePage from './modules/home/pages/HomePage';
import WishlistPage from './modules/wishlist/pages/WishlistPage';
import CheckoutPage from './modules/checkout/pages/CheckoutPage';
import OrdersPage from './modules/order/pages/OrdersPage';
import OrderDetailPage from './modules/order/pages/OrderDetailPage';
import StaticPage from './modules/page/pages/StaticPage';

// Admin pages
import AdminLayout from './layouts/AdminLayout';
import DashboardPage from './modules/dashboard/pages/DashboardPage';
import AdminProductsPage from './modules/admin/pages/AdminProductsPage';
import AdminProductEditPage from './modules/admin/pages/AdminProductEditPage';
import AdminIntegrationsPage from './modules/admin/pages/AdminIntegrationsPage';
// Category pages unrouted for now (kept for future use) — re-enable together with the route below:
// import CategoryPage from './modules/product/pages/CategoryPage';
import ThankYouPage from './modules/order/pages/ThankYouPage';
import AdminOrdersPage from './modules/admin/pages/AdminOrdersPage';
import AdminOrderDetailPage from './modules/admin/pages/AdminOrderDetailPage';
import AdminUsersPage from './modules/admin/pages/AdminUsersPage';
import AdminAnalyticsPage from './modules/admin/pages/AdminAnalyticsPage';
import AdminCouponsPage from './modules/admin/pages/AdminCouponsPage';
import AdminCategoriesPage from './modules/admin/pages/AdminCategoriesPage';
import AdminBannersPage from './modules/admin/pages/AdminBannersPage';
import AdminPagesPage from './modules/admin/pages/AdminPagesPage';
import AdminSettingsPage from './modules/admin/pages/AdminSettingsPage';
import AdminBrandsPage from './modules/admin/pages/AdminBrandsPage';
import AdminTagsPage from './modules/admin/pages/AdminTagsPage';
import AdminCollectionsPage from './modules/admin/pages/AdminCollectionsPage';
import AdminShippingPage from './modules/admin/pages/AdminShippingPage';
import AdminTaxPage from './modules/admin/pages/AdminTaxPage';
import AdminReviewsPage from './modules/admin/pages/AdminReviewsPage';
import AdminReturnsPage from './modules/admin/pages/AdminReturnsPage';
import AdminVendorsPage from './modules/admin/pages/AdminVendorsPage';
import AdminActivityLogPage from './modules/admin/pages/AdminActivityLogPage';
import AdminReportsPage from './modules/admin/pages/AdminReportsPage';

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
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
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
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="returns" element={<AdminReturnsPage />} />
            <Route path="vendors" element={<AdminVendorsPage />} />
            <Route path="activity-log" element={<AdminActivityLogPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" toastOptions={{
        duration: 3000,
        style: { fontFamily: 'Inter, sans-serif', fontSize: '14px' },
      }} />
    </QueryClientProvider>
  );
}
