import { useState, Suspense } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import ErrorBoundary from '../components/ErrorBoundary';
import PageLoader from '../components/PageLoader';
import {
  HiShoppingCart, HiHeart, HiUser, HiSearch,
  HiMenu, HiX, HiChevronDown, HiLocationMarker, HiOfficeBuilding, HiLogout,
} from 'react-icons/hi';
import useAuthStore from '../store/authStore';
import useUIStore from '../store/uiStore';
import { useCart } from '../hooks/useCart';
import { useCategories } from '../hooks/useProducts';
import { useSearchSuggestions } from '../hooks/useProducts';
import CartDrawer from '../components/CartDrawer';

export default function MainLayout() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const { data: cart } = useCart();
  const { data: categories = [] } = useCategories();
  const navigate = useNavigate();
  const location = useLocation();

  const cartCount = cart?.totalItems || 0;
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { data: suggestions = [] } = useSearchSuggestions(searchQuery);
  const openCart = useUIStore((s) => s.openCart);
  const [pincode, setPincode] = useState(() => localStorage.getItem('pincode') || '');
  const [pincodeOpen, setPincodeOpen] = useState(false);
  const [pincodeInput, setPincodeInput] = useState('');

  const savePincode = (e) => {
    e.preventDefault();
    const clean = pincodeInput.trim();
    if (!/^\d{6}$/.test(clean)) return;
    localStorage.setItem('pincode', clean);
    setPincode(clean);
    setPincodeOpen(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setShowSearch(false);
    }
  };

  const topCategories = categories.slice(0, 8);
  const [activeTab, setActiveTab] = useState(location.pathname.startsWith('/products') ? 'all' : 'all');

  // Category pages are unrouted for now (kept in code for future use) —
  // map category slugs to the products list filter instead.
  const catLink = (slug) => {
    const cat = categories.find((c) => c.slug === slug);
    return cat?._id ? `/products?category=${cat._id}` : '/products';
  };

  const NAV_LINKS = [
    {
      label: 'Shop by Category',
      to: '/products',
      dropdown: 'categories',
    },
    { label: 'New Arrivals', to: '/products?sort=-createdAt' },
    { label: 'Best Sellers', to: '/products?sort=-soldCount' },
    {
      label: 'Use Cases',
      to: '/products?tag=tws',
      dropdown: 'items',
      items: [
        { label: 'All Earbuds', to: catLink('earbuds') },
        { label: 'Wireless TWS', to: '/products?tag=tws' },
        { label: 'Active Noise Cancellation', to: '/products?tag=anc' },
        { label: 'Gaming Earbuds', to: '/products?tag=gaming' },
        { label: 'Workout & Sports', to: '/products?tag=water-resistant' },
        { label: 'Wired Earphones', to: catLink('wired-earphones') },
        { label: 'Neckbands', to: catLink('neckbands') },
      ],
    },
    {
      label: 'Exclusive Collections',
      to: '/products?featured=true',
      dropdown: 'items',
      items: [
        { label: 'Featured Picks', to: '/products?featured=true' },
        { label: 'New Arrivals', to: '/products?sort=-createdAt' },
        { label: 'Best Sellers', to: '/products?sort=-soldCount' },
        { label: 'Bluetooth 5.3', to: '/products?tag=bluetooth-5.3' },
        { label: 'Trending Now', to: '/products?tag=new-arrival' },
        { label: 'Under ₹1499', to: '/products?maxPrice=1499' },
        { label: 'Under ₹2999', to: '/products?maxPrice=2999' },
      ],
    },
    {
      label: 'More',
      to: '/pages/about',
      dropdown: 'items',
      items: [
        { label: 'About Us', to: '/pages/about' },
        { label: 'Our Blog', to: '/pages/blog' },
        { label: 'Store Locator', to: '/pages/stores' },
        { label: 'FAQs & Support', to: '/pages/faq' },
        { label: 'Shipping & Returns', to: '/pages/shipping' },
        { label: 'Careers', to: '/pages/careers' },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#ffffff]">
      {/* Skip to content */}
      <a href="#main-content" id="skip-to-content" className="skip-link">
        Skip to main content
      </a>

      {/* ═══ Announcement Bar ═══ */}
      <div className="bg-[#eaf3ff] text-[#0b5fd1] text-center py-2 px-4 border-b border-[#cfe4ff]">
        <p className="text-[13px] font-semibold tracking-wide">
          FREE SHIPPING on orders above ₹2,000 &nbsp;·&nbsp; Use code <span className="font-bold">WELCOME10</span> for 10% off
        </p>
      </div>

      {/* ═══ Header ═══ */}
      <header className="bg-[#ffffff] sticky top-0 z-50 shadow-[0_1px_0_rgba(0,0,0,0.06)]">
        {/* ── Top Row: Logo + Pincode + Search + Icons ── */}
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
          <div className="flex items-center gap-3 lg:gap-5 h-[72px]">
            {/* Mobile hamburger */}
            <button
              className="lg:hidden text-[#4b5563] p-1"
              onClick={() => setMobileMenu(!mobileMenu)}
              aria-label="Menu"
            >
              {mobileMenu ? <HiX className="w-6 h-6" /> : <HiMenu className="w-6 h-6" />}
            </button>

            {/* Logo (name lives inside the image — no wordmark next to it) */}
            <Link to="/" className="shrink-0 flex items-center" aria-label="BudsWiser home">
              <img
                src="/budswiser-logo-1.webp"
                alt="BudsWiser"
                className="w-9 lg:w-[75px] rounded-sm"
              />
            </Link>

            {/* Pincode pill — desktop only */}
            <button
              type="button"
              onClick={() => setPincodeOpen(true)}
              className="hidden xl:flex items-center gap-2 border border-[#e5e7eb] bg-[#f7f8fa] hover:bg-[#eef0f3] transition rounded-full px-3.5 py-2 text-left"
            >
              <HiLocationMarker className="w-4 h-4 text-[#e01b23] shrink-0" />
              <div className="leading-tight">
                <div className="text-[11px] font-semibold text-[#0a0a0f]">Where to Deliver?</div>
                <div className="text-[10px] text-[#e01b23] font-medium">
                  {pincode ? `Deliver to ${pincode}` : 'Update Delivery Pincode'}
                </div>
              </div>
            </button>

            {/* Search bar — desktop */}
            <div className="hidden lg:flex flex-1 max-w-2xl relative group">
              <form onSubmit={(e) => { e.preventDefault(); handleSearch(e); }} className="w-full">
                <div className="flex w-full bg-[#ffffff] hover:bg-[#f7f8fa] focus-within:bg-white focus-within:border-[#1e88ff] border border-[#e5e7eb] rounded-full overflow-hidden transition">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowSuggestions(e.target.value.trim().length >= 2);
                    }}
                    onFocus={() => setShowSuggestions(searchQuery.trim().length >= 2)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                    placeholder='Search "Earbuds"'
                    className="flex-1 px-5 py-3 text-sm outline-none bg-transparent placeholder-[#9ca3af]"
                  />
                  <button type="submit" className="px-4 text-[#6b7280] hover:text-[#0a0a0f] transition">
                    <HiSearch className="w-5 h-5" />
                  </button>
                </div>
              </form>
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-50 mt-1 w-full bg-[#ffffff] border border-[#e5e7eb] rounded-xl shadow-xl max-h-64 overflow-y-auto">
                  {suggestions.map((s) => (
                    <Link
                      key={s.slug}
                      to={`/products/${s.slug}`}
                      onClick={() => setShowSuggestions(false)}
                      className="block px-5 py-3 text-[13px] text-[#4b5563] hover:bg-[#f2f4f8] hover:text-[#1e88ff] transition"
                    >
                      {s.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Right Icons — vertical stack (label below icon) */}
            <div className="flex items-center gap-0 lg:gap-1 ml-auto">
              {/* Mobile search toggle */}
              <button
                className="lg:hidden p-2 text-[#4b5563] hover:text-[#0a0a0f]"
                onClick={() => setShowSearch(!showSearch)}
                aria-label="Search"
              >
                <HiSearch className="w-5 h-5" />
              </button>

              {/* Stores */}
              <Link to="/pages/stores" className="hidden md:flex flex-col items-center justify-center gap-0.5 px-3 py-1 text-[#4b5563] hover:text-[#0a0a0f] transition">
                <HiOfficeBuilding className="w-[22px] h-[22px]" />
                <span className="text-[11px] font-medium">STORES</span>
              </Link>

              {/* Account */}
              {isAuthenticated ? (
                <Link to="/profile" className="hidden sm:flex flex-col items-center justify-center gap-0.5 px-3 py-1 text-[#4b5563] hover:text-[#0a0a0f] transition">
                  <HiUser className="w-[22px] h-[22px]" />
                  <span className="text-[11px] font-medium">{user?.firstName?.slice(0, 8).toUpperCase() || 'ACCOUNT'}</span>
                </Link>
              ) : (
                <Link to="/login" className="hidden sm:flex flex-col items-center justify-center gap-0.5 px-3 py-1 text-[#4b5563] hover:text-[#0a0a0f] transition">
                  <HiUser className="w-[22px] h-[22px]" />
                  <span className="text-[11px] font-medium">ACCOUNT</span>
                </Link>
              )}

              {/* Logout (desktop — the mobile menu has its own) */}
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={async () => { await logout(); navigate('/'); }}
                  className="hidden sm:flex flex-col items-center justify-center gap-0.5 px-3 py-1 text-[#4b5563] hover:text-[#e01b23] transition"
                  aria-label="Log out"
                >
                  <HiLogout className="w-[22px] h-[22px]" />
                  <span className="text-[11px] font-medium">LOGOUT</span>
                </button>
              )}

              {/* Wishlist */}
              <Link to={isAuthenticated ? '/wishlist' : '/login'} className="flex flex-col items-center justify-center gap-0.5 px-3 py-1 text-[#4b5563] hover:text-[#e01b23] transition">
                <HiHeart className="w-[22px] h-[22px]" />
                <span className="hidden sm:block text-[11px] font-medium">WISHLIST</span>
              </Link>

              {/* Cart */}
              <button
                type="button"
                onClick={() => openCart()}
                className="relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 text-[#4b5563] hover:text-[#0a0a0f] transition"
                aria-label="Open cart"
              >
                <div className="relative">
                  <HiShoppingCart className="w-[22px] h-[22px]" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 bg-[#e01b23] text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                      {cartCount}
                    </span>
                  )}
                </div>
                <span className="hidden sm:block text-[11px] font-medium">CART</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile Search (expandable) ── */}
        {showSearch && (
          <div className="lg:hidden border-t border-[#e5e7eb] px-4 py-3 bg-[#ffffff]">
            <form onSubmit={handleSearch} className="flex bg-[#ffffff] border border-[#e5e7eb] rounded-full overflow-hidden">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Search "Earbuds"'
                className="flex-1 px-4 py-2.5 text-sm outline-none bg-transparent placeholder-[#9ca3af]"
                autoFocus
              />
              <button type="submit" className="px-4 text-[#6b7280]">
                <HiSearch className="w-5 h-5" />
              </button>
            </form>
          </div>
        )}

        {/* ── Primary Category Nav — desktop ── */}
        <nav className="hidden lg:block">
          <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
            <div className="flex items-center justify-center gap-8 h-11">
              {NAV_LINKS.map((link) => (
                <div key={link.label} className="relative group h-full flex items-center">
                  <Link
                    to={link.to}
                    className="flex items-center gap-1 text-[13px] text-[#4b5563] hover:text-[#1e88ff] font-medium tracking-wide transition py-3"
                  >
                    {link.label}
                    {link.dropdown && (
                      <HiChevronDown className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-180" />
                    )}
                  </Link>

                  {/* Dropdown panel */}
                  {link.dropdown && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 z-50">
                      {/* arrow pointer */}
                      <div className="absolute top-[5px] left-1/2 -translate-x-1/2 w-3 h-3 bg-[#ffffff] border-l border-t border-[#e5e7eb] rotate-45" />
                      <div className="relative bg-[#ffffff] rounded-xl shadow-xl border border-[#e5e7eb] py-2 min-w-[200px]">
                        {link.dropdown === 'categories' ? (
                          <>
                            <Link
                              to="/products"
                              className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold text-[#0a0a0f] hover:bg-[#f2f4f8] hover:text-[#1e88ff] transition"
                            >
                              All Products
                            </Link>
                            {topCategories.length > 0 && (
                              <div className="border-t border-[#e5e7eb] mt-1 pt-1">
                                {topCategories.map((cat) => (
                                  <Link
                                    key={cat._id}
                                    to={`/products?category=${cat._id}`}
                                    className="block px-4 py-2.5 text-[13px] text-[#4b5563] hover:bg-[#f2f4f8] hover:text-[#1e88ff] transition"
                                  >
                                    {cat.name}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </>
                        ) : (
                          link.items?.map((item) => (
                            <Link
                              key={item.label}
                              to={item.to}
                              className="block px-4 py-2.5 text-[13px] text-[#4b5563] hover:bg-[#f2f4f8] hover:text-[#1e88ff] transition"
                            >
                              {item.label}
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {isAuthenticated && ['super_admin', 'admin', 'sub_admin', 'editor'].includes(user?.role) && (
                <Link to="/admin" className="text-[13px] text-[#0a0a0f] font-semibold hover:text-[#1e88ff] transition">
                  Dashboard
                </Link>
              )}
            </div>
          </div>
        </nav>

        {/* ── Category Pill Toggle ── */}
        <div className="hidden lg:block pb-4">
          <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
            <div className="flex justify-center">
              <div className="inline-flex rounded-full border border-[#e5e7eb] p-1 bg-[#ffffff]">
                <button
                  onClick={() => { setActiveTab('all'); navigate('/products'); }}
                  className={`px-10 py-2.5 rounded-full text-[13px] font-semibold tracking-wide transition ${
                    activeTab === 'all'
                      ? 'bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white shadow-sm'
                      : 'text-[#5b6270] hover:text-[#0a0a0f]'
                  }`}
                >
                  All Products
                </button>
                <button
                  onClick={() => { setActiveTab('featured'); navigate('/products?featured=true'); }}
                  className={`px-10 py-2.5 rounded-full text-[13px] font-semibold tracking-wide transition ${
                    activeTab === 'featured'
                      ? 'bg-gradient-to-r from-[#0b5fd1] to-[#1e88ff] text-white shadow-sm'
                      : 'text-[#5b6270] hover:text-[#0a0a0f]'
                  }`}
                >
                  Featured
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ═══ Pincode Dialog ═══ */}
      {pincodeOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center px-4"
          onClick={() => setPincodeOpen(false)}
        >
          <div
            className="bg-[#ffffff] rounded-xl shadow-xl max-w-sm w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 mb-4">
              <HiLocationMarker className="w-5 h-5 text-[#e01b23]" />
              <h3 className="text-base font-semibold text-[#0a0a0f]">Where to deliver?</h3>
            </div>
            <p className="text-xs text-[#6b7280] mb-4">
              Enter your 6-digit pincode to check delivery availability and estimated delivery time.
            </p>
            <form onSubmit={savePincode}>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={pincodeInput}
                onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter pincode"
                className="w-full border border-[#e5e7eb] rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[#1e88ff]"
                autoFocus
              />
              <div className="flex justify-end gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setPincodeOpen(false)}
                  className="px-4 py-2 text-sm text-[#5b6270] hover:text-[#0a0a0f]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pincodeInput.length !== 6}
                  className="px-4 py-2 text-sm bg-[#1e88ff] text-white rounded-lg hover:bg-[#0b5fd1] disabled:opacity-40"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══ Mobile Menu Drawer ═══ */}
      {mobileMenu && (
        <>
          {/* Overlay */}
          <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setMobileMenu(false)} />

          {/* Drawer */}
          <div className="fixed inset-y-0 left-0 w-72 bg-[#ffffff] z-50 lg:hidden overflow-y-auto shadow-xl">
            {/* Drawer header */}
            <div className="flex items-center justify-between px-4 h-14 border-b border-[#e5e7eb]">
              <span className="text-lg font-bold text-[#0a0a0f]">Menu</span>
              <button onClick={() => setMobileMenu(false)} className="p-1 text-[#6b7280]">
                <HiX className="w-5 h-5" />
              </button>
            </div>

            {/* Auth section */}
            <div className="px-4 py-4 border-b border-[#e5e7eb]">
              {isAuthenticated ? (
                <div>
                  <p className="text-sm font-semibold text-[#0a0a0f]">Hi, {user?.firstName}</p>
                  <p className="text-xs text-[#6b7280]">{user?.email}</p>
                </div>
              ) : (
                <div className="flex gap-3">
                  <Link to="/login" onClick={() => setMobileMenu(false)}
                    className="flex-1 text-center text-sm py-2.5 border border-[#e5e7eb] rounded-lg text-[#4b5563] font-medium">
                    Login
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenu(false)}
                    className="flex-1 text-center text-sm py-2.5 bg-[#1e88ff] rounded-lg text-white font-medium">
                    Register
                  </Link>
                </div>
              )}
            </div>

            {/* Categories */}
            <div className="px-4 py-3">
              <p className="text-[10px] font-bold text-[#6b7280] uppercase tracking-wider mb-2">Shop by Category</p>
              <div className="space-y-0.5">
                <Link to="/products" onClick={() => setMobileMenu(false)}
                  className="block py-2.5 text-sm text-[#0a0a0f] font-medium">
                  All Products
                </Link>
                {topCategories.map((cat) => (
                  <Link key={cat._id} to={`/products?category=${cat._id}`} onClick={() => setMobileMenu(false)}
                    className="block py-2.5 text-sm text-[#5b6270] hover:text-[#0a0a0f] border-t border-[#e5e7eb]">
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>

            {/* User links */}
            {isAuthenticated && (
              <div className="px-4 py-3 border-t border-[#e5e7eb]">
                <p className="text-[10px] font-bold text-[#6b7280] uppercase tracking-wider mb-2">My Account</p>
                <div className="space-y-0.5">
                  {[
                    { to: '/orders', label: 'My Orders' },
                    { to: '/wishlist', label: 'Wishlist' },
                    { to: '/profile', label: 'Profile' },
                    { to: '/addresses', label: 'Addresses' },
                  ].map(({ to, label }) => (
                    <Link key={to} to={to} onClick={() => setMobileMenu(false)}
                      className="block py-2.5 text-sm text-[#5b6270] hover:text-[#0a0a0f]">
                      {label}
                    </Link>
                  ))}
                  {['super_admin', 'admin', 'sub_admin', 'editor'].includes(user?.role) && (
                    <Link to="/admin" onClick={() => setMobileMenu(false)}
                      className="block py-2.5 text-sm text-[#0a0a0f] font-semibold">
                      Admin Dashboard
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* Logout */}
            {isAuthenticated && (
              <div className="px-4 py-4 border-t border-[#e5e7eb]">
                <button
                  onClick={() => { logout(); setMobileMenu(false); }}
                  className="w-full text-sm text-red-600 font-medium text-left py-2"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* ═══ Cart Drawer ═══ */}
      <CartDrawer />

      {/* ═══ Content ═══ */}
      <main id="main-content" className="flex-1" tabIndex={-1}>
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* ═══ Footer ═══ */}
      <footer className="bg-[#0a0a0f] text-[#dfe3ea] border-t-2 border-[#1e1e26]">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-12 py-12 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-16">

            {/* ── Quick links ─── */}
            <div>
              <h4 className="text-[18px] font-bold text-[#f2f4f8] mb-6">Quick links</h4>
              <ul className="space-y-4">
                {[
                  { label: 'Customer Reviews', to: '/products?sort=-ratings.average' },
                  { label: 'Our Blogs', to: '/pages/blog' },
                  { label: 'Store Locator', to: '/pages/stores' },
                  { label: 'About Us', to: '/pages/about' },
                  { label: 'Join Us', to: '/pages/careers' },
                  { label: 'Warranty & Repairs', to: '/pages/warranty' },
                ].map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="text-[14px] text-[#9aa3b2] hover:text-[#4da3ff] transition">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* ── Info ─── */}
            <div>
              <h4 className="text-[18px] font-bold text-[#f2f4f8] mb-6">Info</h4>
              <ul className="space-y-4">
                {[
                  { label: 'Shipping & Returns', to: '/pages/shipping' },
                  { label: 'Privacy Policy', to: '/pages/privacy' },
                  { label: 'International Shipping', to: '/pages/international' },
                  { label: 'FAQs & Support', to: '/pages/faq' },
                  { label: 'Terms of Service', to: '/pages/terms' },
                ].map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="text-[14px] text-[#9aa3b2] hover:text-[#4da3ff] transition">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* ── Contact us ─── */}
            <div>
              <h4 className="text-[18px] font-bold text-[#f2f4f8] mb-6">Contact us</h4>

              <p className="text-[13px] text-[#9aa3b2] mb-4">
                <span className="font-medium">BIS:</span> HM/C - 6290031216
              </p>

              <p className="text-[13px] text-[#9aa3b2] mb-3 leading-relaxed">
                For any suggestions, queries or complaints please contact us:
              </p>

              <p className="text-[13px] font-medium text-[#f2f4f8] mb-2">
                BudsWiser Audio Private Limited
              </p>

              <p className="text-[13px] text-[#9aa3b2] mb-5 leading-relaxed">
                Third Floor, Magnum Vista,<br />
                Raghuvanahalli, Bangalore 560062
              </p>

              <ul className="space-y-2.5 text-[13px]">
                <li>
                  <Link to="/pages/support" className="text-[#dfe3ea] hover:text-[#4da3ff] transition">
                    Raise a ticket
                  </Link>
                </li>
                <li>
                  <a href="tel:+919228837724" className="text-[#dfe3ea] hover:text-[#4da3ff] transition">
                    9228837724 <span className="text-[#7b8493]">(10 AM to 6:30 PM)</span>
                  </a>
                </li>
                <li>
                  <a href="#chat" className="text-[#dfe3ea] hover:text-[#4da3ff] transition">
                    Chat with us
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* ── Social row ─── */}
          <div className="mt-12 lg:mt-16 pt-10 border-t border-[#26262f]">

            {/* ── Social ─── */}
            <div>
              {/* Follow us */}
              <div>
                <h4 className="text-[17px] lg:text-[19px] font-semibold text-[#f2f4f8] mb-5">Follow us</h4>
                <div className="flex gap-3">
                  {[
                    { label: 'Facebook', href: 'https://facebook.com', path: 'M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z' },
                    { label: 'Instagram', href: 'https://instagram.com', path: 'M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4c0 3.2-2.6 5.8-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8C2 4.6 4.6 2 7.8 2zm-.2 2A3.6 3.6 0 004 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 003.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 110 2.5 1.25 1.25 0 010-2.5zM12 7a5 5 0 110 10 5 5 0 010-10zm0 2a3 3 0 100 6 3 3 0 000-6z' },
                    { label: 'YouTube', href: 'https://youtube.com', path: 'M10 15l5.19-3L10 9v6zm11.56-7.83c.13.47.22 1.1.28 1.9.07.8.1 1.49.1 2.09L22 12c0 2.19-.16 3.8-.44 4.83-.25.9-.83 1.48-1.73 1.73-.47.13-1.33.22-2.65.28-1.3.07-2.49.1-3.59.1L12 19c-4.19 0-6.8-.16-7.83-.44-.9-.25-1.48-.83-1.73-1.73-.13-.47-.22-1.1-.28-1.9-.07-.8-.1-1.49-.1-2.09L2 12c0-2.19.16-3.8.44-4.83.25-.9.83-1.48 1.73-1.73.47-.13 1.33-.22 2.65-.28 1.3-.07 2.49-.1 3.59-.1L12 5c4.19 0 6.8.16 7.83.44.9.25 1.48.83 1.73 1.73z' },
                    { label: 'LinkedIn', href: 'https://linkedin.com', path: 'M19 3a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14zM8.34 18V9.98H5.67V18h2.67zM7 8.84a1.55 1.55 0 100-3.1 1.55 1.55 0 000 3.1zM18.33 18v-4.4c0-2.35-1.26-3.45-2.94-3.45-1.35 0-1.96.74-2.3 1.26v-1.08h-2.67c.04.75 0 8.02 0 8.02h2.67v-4.48c0-.24.02-.48.09-.65.19-.48.62-.97 1.35-.97.96 0 1.34.73 1.34 1.8V18h2.67z' },
                  ].map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank" rel="noreferrer"
                      aria-label={s.label}
                      className="w-10 h-10 rounded-full border border-[#2a2a35] text-[#9aa3b2] flex items-center justify-center hover:border-[#1e88ff] hover:text-[#1e88ff] hover:bg-[#1e88ff]/10 transition"
                    >
                      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="currentColor">
                        <path d={s.path} />
                      </svg>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ── Copyright bottom bar ─── */}
          <div className="mt-10 pt-5 border-t border-[#26262f] flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[12px] text-[#7b8493]">
              &copy; {new Date().getFullYear()}, BudsWiser Audio
            </p>
            <div className="flex gap-5 text-[12px] text-[#9aa3b2]">
              <Link to="/pages/privacy" className="hover:text-[#1e88ff]">Privacy Policy</Link>
              <Link to="/pages/terms" className="hover:text-[#1e88ff]">Terms of Service</Link>
              <Link to="/pages/shipping" className="hover:text-[#1e88ff]">Shipping</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
