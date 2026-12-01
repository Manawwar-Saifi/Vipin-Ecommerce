import { Link } from 'react-router-dom';
import {
  HiArrowRight, HiBadgeCheck, HiShieldCheck, HiSparkles, HiRefresh,
  HiStar, HiHeart, HiOutlineHeart,
} from 'react-icons/hi';
import { useFeatured, useNewArrivals, useDeals, useCategories } from '../../../hooks/useProducts';
import useQuickAddToCart from '../../../hooks/useQuickAddToCart';
import toast from 'react-hot-toast';

function PickCard({ product, onAddToCart, adding }) {
  const image = product.images?.[0]?.url || 'https://placehold.co/400x400/f7f8fa/6b7280?text=No+Image';
  const hoverImage = product.images?.[1]?.url || null;
  const hasDiscount = product.salePrice && product.salePrice < product.regularPrice;
  const currentPrice = hasDiscount ? product.salePrice : product.regularPrice;
  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  return (
    <div className="flex-shrink-0 w-[180px] lg:w-[210px]">
      <Link
        to={`/products/${product.slug}`}
        className="group relative block rounded-xl overflow-hidden bg-[#ffffff] border border-[#e5e7eb] hover:border-[#d1d5db] hover:shadow-md transition"
      >
        {/* Image with hover cross-fade */}
        <div className="relative aspect-square bg-[#ffffff] overflow-hidden">
          <img
            src={image}
            alt={product.name}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
              hoverImage
                ? 'opacity-100 group-hover:opacity-0 group-hover:scale-110'
                : 'group-hover:scale-110'
            }`}
          />
          {hoverImage && (
            <img
              src={hoverImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-0 scale-105 group-hover:opacity-100 group-hover:scale-100 transition-all duration-700 ease-out"
              aria-hidden
            />
          )}

          {/* Wishlist heart */}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); }}
            className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-[#ffffff]/90 backdrop-blur-sm flex items-center justify-center text-[#e01b23] shadow-sm hover:bg-[#fdeced] transition"
            aria-label="Add to wishlist"
          >
            <HiOutlineHeart className="w-4 h-4" />
          </button>
        </div>
      </Link>

      {/* Body */}
      <div className="pt-3 px-1">
        <div className="flex items-baseline gap-1.5 mb-1">
          <span className="text-[14px] font-bold text-[#0a0a0f]">{fmt(currentPrice)}</span>
          {hasDiscount && (
            <span className="text-[11px] text-[#6b7280] line-through">{fmt(product.regularPrice)}</span>
          )}
        </div>
        <Link to={`/products/${product.slug}`} className="block">
          <p className="text-[12px] text-[#4b5563] line-clamp-1 hover:text-[#1e88ff] hover:underline transition">
            {product.name}
          </p>
        </Link>
        <button
          type="button"
          onClick={onAddToCart}
          disabled={adding}
          className="mt-2 w-full py-2 rounded-lg text-[12px] font-semibold text-white bg-[#0a0a0f] hover:bg-[#1e88ff] transition disabled:opacity-60"
        >
          {adding ? 'Adding...' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}

function BestStyleCard({ product, onAddToCart, adding }) {
  const image = product.images?.[0]?.url || 'https://placehold.co/400x400/f7f8fa/6b7280?text=No+Image';
  const hoverImage = product.images?.[1]?.url || null;
  const rating = product.ratings?.average || 0;
  const reviewCount = product.ratings?.count || 0;
  const hasDiscount = product.salePrice && product.salePrice < product.regularPrice;
  const currentPrice = hasDiscount ? product.salePrice : product.regularPrice;
  const isBestseller = (product.soldCount || 0) > 50 || product.isFeatured;
  const isPriceDrop = hasDiscount && ((product.regularPrice - product.salePrice) / product.regularPrice) >= 0.3;
  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  return (
    <div className="flex-shrink-0 w-[200px] lg:w-[220px]">
      <Link
        to={`/products/${product.slug}`}
        className="group relative block rounded-xl overflow-hidden bg-[#ffffff] border border-[#e5e7eb] hover:border-[#d1d5db] hover:shadow-md transition"
      >
        {/* Image */}
        <div className="relative aspect-square bg-[#ffffff] overflow-hidden">
          {/* Primary image */}
          <img
            src={image}
            alt={product.name}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
              hoverImage
                ? 'opacity-100 group-hover:opacity-0 group-hover:scale-110'
                : 'group-hover:scale-110'
            }`}
          />
          {/* Hover image (cross-fade + slight zoom) */}
          {hoverImage && (
            <img
              src={hoverImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-0 scale-105 group-hover:opacity-100 group-hover:scale-100 transition-all duration-700 ease-out"
              aria-hidden
            />
          )}

          {/* Bestseller ribbon */}
          {isBestseller && (
            <div
              className="absolute top-2 left-0 text-white text-[10px] font-semibold px-3 py-1 tracking-wide"
              style={{
                background: 'linear-gradient(90deg, #e01b23 0%, #e01b23 100%)',
                clipPath: 'polygon(0 0, 100% 0, 92% 50%, 100% 100%, 0 100%)',
                paddingRight: '14px',
              }}
            >
              Bestseller
            </div>
          )}

          {/* Wishlist heart */}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); }}
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#ffffff]/90 backdrop-blur-sm flex items-center justify-center text-[#e01b23] shadow-sm hover:bg-[#fdeced] transition"
            aria-label="Add to wishlist"
          >
            <HiOutlineHeart className="w-4 h-4" />
          </button>

          {/* Rating pill — bottom-left */}
          {reviewCount > 0 && (
            <div className="absolute bottom-2 left-2 inline-flex items-center gap-1 bg-[#ffffff]/95 backdrop-blur-sm px-1.5 py-0.5 rounded text-[10px] font-semibold text-[#0a0a0f] shadow-sm">
              <span>{rating.toFixed(1)}</span>
              <HiStar className="w-3 h-3 text-[#f5a623]" />
              <span className="text-[#6b7280]">|</span>
              <span className="text-[#5b6270]">{reviewCount}</span>
            </div>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="pt-3 px-1">
        {/* Price */}
        <div className="flex items-baseline gap-1.5 mb-1">
          <span className="text-[14px] font-bold text-[#0a0a0f]">{fmt(currentPrice)}</span>
          {hasDiscount && (
            <span className="text-[11px] text-[#6b7280] line-through">{fmt(product.regularPrice)}</span>
          )}
        </div>

        {/* Name */}
        <Link to={`/products/${product.slug}`} className="block">
          <p className="text-[12px] text-[#4b5563] line-clamp-1 hover:text-[#1e88ff] transition">
            {product.name}
          </p>
        </Link>

        {/* Price drop tag */}
        {isPriceDrop && (
          <p className="text-[11px] font-bold text-[#e01b23] mt-1 tracking-wide">PRICE DROP!</p>
        )}

        {/* Add to cart */}
        <button
          type="button"
          onClick={onAddToCart}
          disabled={adding}
          className="mt-2 w-full py-2 rounded-lg text-[12px] font-semibold text-white bg-[#0a0a0f] hover:bg-[#1e88ff] border border-transparent transition disabled:opacity-60"
        >
          {adding ? 'Adding...' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { data: featured = [] } = useFeatured(4);
  const { data: newArrivals = [] } = useNewArrivals(8);
  const { data: deals = [] } = useDeals(10);
  const { data: categories = [] } = useCategories();
  const addToCart = useQuickAddToCart();

  const handleQuickAdd = (product) => {
    addToCart.mutate(
      // `product` (full object) feeds the guest cart; `productId` feeds the server cart.
      { productId: product._id, product, quantity: 1 },
      {
        onError: (err) => toast.error(err?.response?.data?.message || 'Failed to add'),
      }
    );
  };

  const topCategories = categories.slice(0, 8);

  // Category pages are unrouted for now (kept in code for future use) —
  // map category slugs to the products list filter (backend expects an ObjectId).
  const catLink = (slug) => {
    const cat = categories.find((c) => c.slug === slug);
    return cat?._id ? `/products?category=${cat._id}` : '/products';
  };

  return (
    <div>
      {/* ── Hero: Festive Banner ─────────────────────────────── */}
      <section
        className="relative overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at top left, #fdeced 0%, #ffffff 40%, #ffffff 100%)',
        }}
      >
        {/* Decorative blobs */}
        <div
          aria-hidden
          className="absolute -top-16 -right-16 w-72 h-72 rounded-full blur-3xl opacity-40"
          style={{ background: 'radial-gradient(circle, #ffffff 0%, transparent 70%)' }}
        />
        <div
          aria-hidden
          className="absolute -bottom-16 -left-16 w-72 h-72 rounded-full blur-3xl opacity-40"
          style={{ background: 'radial-gradient(circle, #eaf3ff 0%, transparent 70%)' }}
        />

        <div className="relative max-w-[1400px] mx-auto px-4 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-6 lg:gap-10">
            {/* Left product shot */}
            <div className="hidden lg:flex justify-start">
              <div
                className="w-60 h-60 rounded-full flex items-center justify-center shadow-[0_20px_60px_-20px_rgba(180,60,90,0.25)]"
                style={{
                  background:
                    'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
                }}
              >
                <img
                  src={featured[0]?.images?.[0]?.url || 'https://placehold.co/200x200/f7f8fa/6b7280?text=BUDSWISER'}
                  alt=""
                  className="w-44 h-44 object-contain drop-shadow-lg"
                />
              </div>
            </div>

            {/* Center copy + offer badges */}
            <div className="text-center">
              <p className="text-[13px] font-semibold tracking-[0.25em] text-[#1e88ff] uppercase">
                BudsWiser
              </p>
              <h1
                className="text-[54px] lg:text-[84px] font-bold leading-[0.95] text-[#1e88ff] mb-1"
                style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', letterSpacing: '-0.01em' }}
              >
                Sound Sale
              </h1>
              <p className="text-[13px] text-[#0b5fd1] mb-5 tracking-wide">
                Festive savings across the entire audio collection
              </p>

              <div className="flex items-center justify-center gap-3 lg:gap-5">
                <Link
                  to="/products?coupon=BUDS200"
                  className="w-24 h-24 lg:w-28 lg:h-28 rounded-full flex flex-col items-center justify-center text-white shadow-lg hover:scale-105 transition"
                  style={{
                    background:
                      'radial-gradient(circle at 30% 30%, #0b5fd1 0%, #1e88ff 70%)',
                  }}
                >
                  <span className="text-[9px] font-bold tracking-widest uppercase">FLAT</span>
                  <span className="text-2xl lg:text-3xl font-bold leading-none">₹200</span>
                  <span className="text-[10px] font-semibold">OFF</span>
                  <span className="text-[8px] opacity-80 mt-0.5">CODE: BUDS200</span>
                </Link>
                <Link
                  to="/products?coupon=WELCOME10"
                  className="w-24 h-24 lg:w-28 lg:h-28 rounded-full flex flex-col items-center justify-center text-white shadow-lg hover:scale-105 transition"
                  style={{
                    background:
                      'radial-gradient(circle at 30% 30%, #b31414 0%, #e01b23 70%)',
                  }}
                >
                  <span className="text-[9px] font-bold tracking-widest uppercase">FLAT</span>
                  <span className="text-2xl lg:text-3xl font-bold leading-none">10%</span>
                  <span className="text-[10px] font-semibold">OFF</span>
                  <span className="text-[8px] opacity-80 mt-0.5">CODE: WELCOME10</span>
                </Link>
              </div>
            </div>

            {/* Right decorative shot */}
            <div className="hidden lg:flex justify-end">
              <div
                className="w-60 h-60 rounded-full flex items-center justify-center shadow-[0_20px_60px_-20px_rgba(180,60,90,0.25)]"
                style={{
                  background:
                    'radial-gradient(circle at 70% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
                }}
              >
                <img
                  src={featured[1]?.images?.[0]?.url || 'https://placehold.co/200x200/f7f8fa/6b7280?text=SALE'}
                  alt=""
                  className="w-44 h-44 object-contain drop-shadow-lg"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Category Circles ─────────────────────────────────── */}
      {topCategories.length > 0 && (
        <section
          className="py-8 lg:py-10"
          style={{
            background:
              'linear-gradient(180deg, #ffffff 0%, #ffffff 100%)',
          }}
        >
          <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
            <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-5 lg:gap-4">
              {topCategories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/products?category=${cat._id}`}
                  className="group flex flex-col items-center text-center"
                >
                  <div
                    className="w-20 h-20 lg:w-[88px] lg:h-[88px] rounded-full flex items-center justify-center overflow-hidden mb-2 transition group-hover:shadow-[0_8px_24px_-8px_rgba(138,27,58,0.25)]"
                    style={{
                      background:
                        'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
                    }}
                  >
                    {cat.image || cat.icon ? (
                      <img
                        src={cat.image || cat.icon}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl font-bold text-[#1e88ff]" style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
                        {cat.name?.[0]}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] font-medium text-[#0a0a0f] group-hover:text-[#1e88ff] transition">
                    {cat.name}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Trust Bar ────────────────────────────────────────── */}
      <section className="border-y border-[#e5e7eb] bg-[#ffffff]">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-0 text-center md:divide-x md:divide-[#e5e7eb]">
            {[
              { icon: HiBadgeCheck, label: 'Genuine Products' },
              { icon: HiShieldCheck, label: '1-Year Warranty' },
              { icon: HiSparkles, label: 'Tuned Acoustics' },
              { icon: HiRefresh, label: 'Easy 15 Days Return' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center justify-center gap-2 px-2 md:px-4">
                <Icon className="w-[18px] h-[18px] text-[#1e88ff] shrink-0" />
                <span className="text-[12px] md:text-[13px] font-medium text-[#4b5563]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Shop by Use-Case ────────────────────────────────── */}
      <section className="py-10 lg:py-14 bg-[#ffffff]">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
          <h2 className="text-center text-[15px] lg:text-[17px] font-semibold text-[#0a0a0f] tracking-wide mb-6">
            Shop by Use-Case
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6">
            {/* Shop for Gaming */}
            <Link
              to="/products?tag=gaming"
              className="group relative block rounded-3xl overflow-hidden h-[180px] lg:h-[220px] shadow-sm hover:shadow-md transition"
              style={{
                background:
                  'linear-gradient(105deg, #eaf3ff 0%, #eaf3ff 55%, #dcebff 100%)',
              }}
            >
              {/* Decorative glow */}
              <div
                aria-hidden
                className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[65%] opacity-60"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(30,136,255,0.35) 0%, transparent 60%)',
                }}
              />
              <svg
                aria-hidden
                className="absolute left-[28%] top-1/2 -translate-y-1/2 w-40 h-40 text-[#0b5fd1]/50"
                viewBox="0 0 100 100" fill="none"
              >
                <circle cx="50" cy="50" r="8" fill="currentColor" />
                {[0, 72, 144, 216, 288].map((angle) => (
                  <ellipse
                    key={angle}
                    cx="50" cy="28" rx="8" ry="16" fill="currentColor"
                    transform={`rotate(${angle} 50 50)`}
                  />
                ))}
              </svg>

              {/* Blue accent bar on the left */}
              <div
                aria-hidden
                className="absolute inset-y-4 left-0 w-14 lg:w-20 rounded-r-full"
                style={{
                  background:
                    'linear-gradient(135deg, #1e88ff 0%, #0a4fb0 100%)',
                }}
              />

              {/* CTA pill */}
              <div className="absolute left-6 lg:left-10 top-1/2 -translate-y-1/2 z-10">
                <span
                  className="inline-flex items-center gap-2 px-5 lg:px-7 py-3 rounded-full text-white text-[12px] lg:text-[13px] font-semibold tracking-[0.15em] uppercase shadow-md group-hover:shadow-lg transition"
                  style={{
                    background:
                      'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)',
                  }}
                >
                  Shop for Gaming <HiArrowRight className="w-4 h-4" />
                </span>
              </div>

              {/* Model image */}
              <img
                src="/img/home-1542751371-adc38448a05e-400.jpg"
                alt="Shop gaming earbuds"
                className="absolute right-4 lg:right-8 bottom-0 h-[95%] object-cover object-top rounded-2xl shadow-xl"
                style={{ maxWidth: '45%' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </Link>

            {/* Shop for Workouts */}
            <Link
              to="/products?tag=water-resistant"
              className="group relative block rounded-3xl overflow-hidden h-[180px] lg:h-[220px] shadow-sm hover:shadow-md transition"
              style={{
                background:
                  'linear-gradient(285deg, #eaf3ff 0%, #eaf3ff 55%, #dcebff 100%)',
              }}
            >
              {/* Decorative glow */}
              <div
                aria-hidden
                className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[65%] opacity-60"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(224,27,35,0.30) 0%, transparent 60%)',
                }}
              />
              <svg
                aria-hidden
                className="absolute right-[28%] top-1/2 -translate-y-1/2 w-40 h-40 text-[#0b5fd1]/50"
                viewBox="0 0 100 100" fill="none"
              >
                <circle cx="50" cy="50" r="8" fill="currentColor" />
                {[0, 72, 144, 216, 288].map((angle) => (
                  <ellipse
                    key={angle}
                    cx="50" cy="28" rx="8" ry="16" fill="currentColor"
                    transform={`rotate(${angle} 50 50)`}
                  />
                ))}
              </svg>

              {/* Blue accent bar on the right */}
              <div
                aria-hidden
                className="absolute inset-y-4 right-0 w-14 lg:w-20 rounded-l-full"
                style={{
                  background:
                    'linear-gradient(225deg, #1e88ff 0%, #0a4fb0 100%)',
                }}
              />

              {/* CTA pill */}
              <div className="absolute right-6 lg:right-10 top-1/2 -translate-y-1/2 z-10">
                <span
                  className="inline-flex items-center gap-2 px-5 lg:px-7 py-3 rounded-full text-white text-[12px] lg:text-[13px] font-semibold tracking-[0.15em] uppercase shadow-md group-hover:shadow-lg transition"
                  style={{
                    background:
                      'linear-gradient(225deg, #1e88ff 0%, #0b5fd1 100%)',
                  }}
                >
                  Shop for Workouts <HiArrowRight className="w-4 h-4" />
                </span>
              </div>

              {/* Model image */}
              <img
                src="/img/home-1517836357463-d25dfeac3438-400.jpg"
                alt="Shop sports earbuds"
                className="absolute left-4 lg:left-8 bottom-0 h-[95%] object-cover object-top rounded-2xl shadow-xl"
                style={{ maxWidth: '45%' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Festive Promo Trio ───────────────────────────────── */}
      <section className="py-8 lg:py-12 bg-[#ffffff]">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5 md:grid-rows-2 md:h-[360px] lg:h-[420px]">

            {/* ── LEFT: Tall Festive Audio Sale ───────────── */}
            <Link
              to="/products?coupon=BUDS200"
              className="group relative block rounded-3xl overflow-hidden md:row-span-2 shadow-sm hover:shadow-md transition"
              style={{
                background:
                  'linear-gradient(135deg, #eaf3ff 0%, #eaf3ff 45%, #dcebff 100%)',
              }}
            >
              {/* Decorative radial glow */}
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 30% 40%, rgba(255,255,255,0.18) 0%, transparent 55%)',
                }}
              />

              {/* Sound-wave motif (decorative) */}
              <svg
                aria-hidden
                className="absolute top-6 right-6 w-14 h-14 text-[#1e88ff]/70"
                viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
              >
                <path d="M14 26v12M24 18v28M34 12v40M44 20v24M54 26v12" />
              </svg>

              {/* Model image */}
              <img
                src="/img/home-1511671782779-c97d3d27a1d4-500.jpg"
                alt=""
                className="absolute left-0 bottom-0 h-[95%] object-cover object-top"
                style={{ maxWidth: '55%' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />

              {/* Copy block (bottom-right) */}
              <div className="absolute bottom-8 right-8 text-right z-10">
                <h3
                  className="text-[38px] lg:text-[52px] leading-[0.95] text-[#1e88ff] mb-1"
                  style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', letterSpacing: '-0.01em', fontWeight: 600 }}
                >
                  Festive<br />Audio Sale
                </h3>
                <p className="text-[14px] lg:text-[16px] font-semibold text-[#1e88ff] mb-4 tracking-wide">Special</p>
                <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#ffffff] text-[#1e88ff] text-[12px] font-semibold shadow-md group-hover:shadow-lg transition">
                  Explore now <HiArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>

            {/* ── TOP RIGHT: Explore All (pink) ──────────────── */}
            <Link
              to="/products"
              className="group relative block rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition"
              style={{
                background:
                  'linear-gradient(105deg, #ffffff 0%, #ffffff 50%, #ffffff 100%)',
              }}
            >
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 30% 30%, rgba(255,255,255,0.16) 0%, transparent 60%)',
                }}
              />

              {/* Copy */}
              <div className="absolute left-7 top-1/2 -translate-y-1/2 z-10">
                <h3 className="text-[22px] lg:text-[26px] font-bold text-[#1e88ff] leading-tight mb-1">
                  Explore All
                </h3>
                <p className="text-[12px] lg:text-[13px] text-[#0b5fd1] mb-3 max-w-[180px] leading-snug">
                  All things BudsWiser<br />&amp; Audio Awaits
                </p>
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1e88ff] text-white text-[11px] font-semibold shadow group-hover:bg-[#0a4fb0] transition">
                  Shop now <HiArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* Product image */}
              <div
                className="absolute right-4 top-1/2 -translate-y-1/2 w-32 h-32 lg:w-36 lg:h-36 rounded-full flex items-center justify-center overflow-hidden"
                style={{
                  background:
                    'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
                }}
              >
                <img
                  src={featured[2]?.images?.[0]?.url || 'https://placehold.co/140x140/f7f8fa/6b7280?text=Buds'}
                  alt=""
                  className="w-24 h-24 lg:w-28 lg:h-28 object-contain drop-shadow-md"
                />
              </div>
            </Link>

            {/* ── BOTTOM RIGHT: Top Sellers (blue) ───── */}
            <Link
              to="/products?tag=bestseller"
              className="group relative block rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition"
              style={{
                background:
                  'linear-gradient(285deg, #eaf3ff 0%, #eaf3ff 55%, #dcebff 100%)',
              }}
            >
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 70% 30%, rgba(255,255,255,0.16) 0%, transparent 60%)',
                }}
              />

              {/* Product image (left) */}
              <div
                className="absolute left-4 top-1/2 -translate-y-1/2 w-32 h-32 lg:w-36 lg:h-36 rounded-full flex items-center justify-center overflow-hidden"
                style={{
                  background:
                    'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #eaf3ff 55%, #dcebff 100%)',
                }}
              >
                <img
                  src={featured[3]?.images?.[0]?.url || 'https://placehold.co/140x140/f7f8fa/6b7280?text=Audio'}
                  alt=""
                  className="w-24 h-24 lg:w-28 lg:h-28 object-contain drop-shadow-md"
                />
              </div>

              {/* Copy (right) */}
              <div className="absolute right-7 top-1/2 -translate-y-1/2 z-10 text-right">
                <h3 className="text-[22px] lg:text-[26px] font-bold text-[#1e88ff] leading-tight mb-1">
                  Top Sellers
                </h3>
                <p className="text-[12px] lg:text-[13px] text-[#0b5fd1] mb-3">
                  Earbuds&nbsp;·&nbsp;Headphones&nbsp;·&nbsp;Speakers
                </p>
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1e88ff] text-white text-[11px] font-semibold shadow group-hover:bg-[#0a4fb0] transition">
                  Explore now <HiArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Find Your Sound ──────────────────────────────── */}
      <section className="py-10 lg:py-14 bg-[#ffffff]">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
          <h2 className="text-center text-[15px] lg:text-[17px] font-semibold text-[#0a0a0f] tracking-wide mb-6 lg:mb-8">
            Find Your Sound
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lg:gap-6">
            {[
              {
                label: 'TWS Earbuds',
                badge: 'Bluetooth 5.3',
                badgeColor: '#7b8493',
                to: catLink('tws-earbuds'),
                bg: 'linear-gradient(135deg, #ffffff 0%, #f7f8fa 60%, #f7f8fa 100%)',
                fallbackInitial: 'T',
                fallbackColor: '#9aa3b2',
              },
              {
                label: 'ANC Earbuds',
                badge: 'Hybrid ANC',
                badgeColor: '#4da3ff',
                to: '/products?tag=anc',
                bg: 'linear-gradient(135deg, #eaf3ff 0%, #dcebff 55%, #dcebff 100%)',
                fallbackInitial: 'A',
                fallbackColor: '#4da3ff',
              },
              {
                label: 'Gaming Earbuds',
                badge: 'Low Latency',
                badgeColor: '#9aa3b2',
                to: catLink('gaming-earbuds'),
                bg: 'linear-gradient(135deg, #ffffff 0%, #f7f8fa 55%, #f7f8fa 100%)',
                fallbackInitial: 'G',
                fallbackColor: '#4da3ff',
              },
              {
                label: 'Headphones',
                badge: 'Over-Ear Audio',
                badgeColor: '#9aa3b2',
                to: catLink('headphones'),
                bg: 'linear-gradient(135deg, #f7f8fa 0%, #f7f8fa 55%, #f7f8fa 100%)',
                fallbackInitial: 'H',
                fallbackColor: '#9aa3b2',
              },
            ].map((c, i) => (
              <Link
                key={c.label}
                to={c.to}
                className="group flex flex-col"
              >
                <div
                  className="relative aspect-square rounded-2xl overflow-hidden shadow-sm group-hover:shadow-md transition"
                  style={{ background: c.bg }}
                >
                  {/* Subtle white sheen */}
                  <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(ellipse at 35% 25%, rgba(255,255,255,0.16) 0%, transparent 55%)',
                    }}
                  />

                  {/* Badge chip (top-left) */}
                  <span
                    className="absolute top-3 left-3 inline-flex items-center gap-1 bg-[#ffffff]/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] lg:text-[11px] font-semibold shadow-sm"
                    style={{ color: c.badgeColor }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: c.badgeColor }}
                    />
                    {c.badge}
                  </span>

                  {/* Product image — pulls from featured if available */}
                  {featured[i]?.images?.[0]?.url ? (
                    <img
                      src={featured[i].images[0].url}
                      alt={c.label}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span
                        className="text-[90px] lg:text-[120px] font-bold opacity-20"
                        style={{ fontFamily: 'Georgia, serif', color: c.fallbackColor }}
                      >
                        {c.fallbackInitial}
                      </span>
                    </div>
                  )}
                </div>

                {/* Label below card */}
                <p className="text-center mt-3 text-[13px] lg:text-[14px] font-medium text-[#0a0a0f] group-hover:text-[#1e88ff] transition">
                  {c.label}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Best Styles (horizontal scroller) ────────────────── */}
      {deals.length > 0 && (
        <section className="py-10 lg:py-14 bg-[#ffffff]">
          <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
            <h2 className="text-center text-[17px] lg:text-[20px] font-semibold text-[#0a0a0f] mb-6 lg:mb-8">
              Best deals, now for less!
            </h2>

            <div className="relative">
              <div
                className="flex gap-4 lg:gap-5 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth"
                style={{ scrollbarWidth: 'thin' }}
              >
                {deals.map((product) => (
                  <div key={product._id} className="snap-start">
                    <BestStyleCard
                      product={product}
                      adding={addToCart.isPending}
                      onAddToCart={(e) => { e.preventDefault(); handleQuickAdd(product); }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="text-center mt-6">
              <Link
                to="/products?sort=-discount.value"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1e88ff] hover:underline"
              >
                View all deals <HiArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Pick Your {Category} ─────────────────────────────── */}
      {newArrivals.length > 0 && (
        <section className="py-10 lg:py-14 bg-[#ffffff]">
          <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
            <h2 className="text-center text-[17px] lg:text-[20px] font-semibold text-[#0a0a0f] mb-6 lg:mb-8">
              Pick Your {topCategories[0]?.name || 'Favourite'}
            </h2>

            <div
              className="flex gap-4 lg:gap-5 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth"
              style={{ scrollbarWidth: 'thin' }}
            >
              {newArrivals.map((product) => (
                <div key={product._id} className="snap-start">
                  <PickCard
                    product={product}
                    adding={addToCart.isPending}
                    onAddToCart={(e) => { e.preventDefault(); handleQuickAdd(product); }}
                  />
                </div>
              ))}
            </div>

            <div className="text-center mt-6">
              <Link
                to={topCategories[0]?._id ? `/products?category=${topCategories[0]._id}` : '/products'}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1e88ff] hover:underline"
              >
                View all <HiArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Themed Promo Trio (Headphones / ANC / Bestsellers) ─── */}
      <section className="py-8 lg:py-12 bg-[#ffffff]">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5 md:grid-rows-2 md:h-[380px] lg:h-[440px]">

            {/* ── TOP LEFT: Studio Headphones ─────────────── */}
            <Link
              to={catLink('headphones')}
              className="group relative block rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition"
              style={{
                background:
                  'linear-gradient(105deg, #eaf3ff 0%, #eaf3ff 55%, #dcebff 100%)',
              }}
            >
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 30% 30%, rgba(255,255,255,0.16) 0%, transparent 55%)',
                }}
              />

              {/* Copy block — left */}
              <div className="absolute left-6 lg:left-8 top-1/2 -translate-y-1/2 z-10">
                <p
                  className="text-[14px] lg:text-[16px] text-[#0a0a0f] mb-0 italic"
                  style={{ fontFamily: 'Georgia, "Playfair Display", serif' }}
                >
                  Studio-grade
                </p>
                <h3
                  className="text-[26px] lg:text-[34px] font-bold text-[#1e88ff] leading-tight mb-3 italic"
                  style={{ fontFamily: 'Georgia, "Playfair Display", serif', letterSpacing: '-0.01em' }}
                >
                  Headphones
                </h3>
                <span className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#ffffff] text-[#1e88ff] text-[12px] font-semibold shadow group-hover:shadow-md transition">
                  Explore now <HiArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* Model image — right */}
              <img
                src="/img/home-1505740420928-5e560c06d30e-400.jpg"
                alt=""
                className="absolute right-0 top-0 h-full object-cover object-left"
                style={{ maxWidth: '55%' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </Link>

            {/* ── BOTTOM LEFT: ANC Essentials ──────────────── */}
            <Link
              to="/products?tag=anc"
              className="group relative block rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition"
              style={{
                background:
                  'linear-gradient(105deg, #ffffff 0%, #ffffff 50%, #ffffff 100%)',
              }}
            >
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 70% 30%, rgba(255,255,255,0.16) 0%, transparent 55%)',
                }}
              />

              {/* Sound-wave motif on the left */}
              <svg
                aria-hidden
                className="absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 w-24 h-24 lg:w-28 lg:h-28 text-[#1e88ff]/15"
                viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
              >
                <path d="M8 26v12M20 16v32M32 8v48M44 16v32M56 26v12" />
              </svg>

              {/* Small product accent pill on the left */}
              <div
                className="absolute left-6 lg:left-10 top-1/2 -translate-y-1/2 w-20 h-20 lg:w-24 lg:h-24 rounded-full flex items-center justify-center overflow-hidden"
                style={{
                  background:
                    'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #ffffff 100%)',
                }}
              >
                <img
                  src={featured[0]?.images?.[0]?.url || 'https://placehold.co/90x90/f7f8fa/6b7280?text=ANC'}
                  alt=""
                  className="w-14 h-14 lg:w-16 lg:h-16 object-contain drop-shadow-md"
                />
              </div>

              {/* Copy block — right-aligned */}
              <div className="absolute right-6 lg:right-8 top-1/2 -translate-y-1/2 z-10 text-right">
                <p
                  className="text-[22px] lg:text-[28px] text-[#1e88ff] leading-tight mb-1"
                  style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
                >
                  Tune out<br />
                  <span className="text-[12px] lg:text-[13px] not-italic font-medium tracking-widest uppercase text-[#0b5fd1]">
                    the whole world
                  </span>
                </p>
                <p className="text-[11px] lg:text-[12px] text-[#0b5fd1] mt-2 max-w-[200px] ml-auto leading-snug">
                  Hybrid ANC earbuds that hush<br />every <em>distraction</em> around you
                </p>
                <span className="inline-flex items-center gap-1.5 px-4 py-2 mt-3 rounded-full bg-[#1e88ff] text-white text-[11px] font-semibold shadow group-hover:bg-[#0a4fb0] transition">
                  Shop now <HiArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>

            {/* ── RIGHT: Bestsellers (tall) ─────────────────── */}
            <Link
              to="/products?sort=-soldCount"
              className="group relative block rounded-3xl overflow-hidden md:row-span-2 shadow-sm hover:shadow-md transition"
              style={{
                background:
                  'linear-gradient(135deg, #ffffff 0%, #ffffff 45%, #f7f8fa 100%)',
              }}
            >
              <div
                aria-hidden
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at 70% 30%, rgba(255,255,255,0.16) 0%, transparent 55%)',
                }}
              />

              {/* Lotus decoration */}
              <svg
                aria-hidden
                className="absolute bottom-6 left-6 w-20 h-20 text-[#1e88ff]/20"
                viewBox="0 0 64 64" fill="currentColor"
              >
                <circle cx="32" cy="40" r="6" />
                {[0, 60, 120, 180, 240, 300].map((angle) => (
                  <ellipse
                    key={angle}
                    cx="32" cy="22" rx="7" ry="14" fill="currentColor"
                    transform={`rotate(${angle} 32 40)`}
                    opacity="0.9"
                  />
                ))}
              </svg>

              {/* Copy block */}
              <div className="absolute left-8 lg:left-10 top-10 lg:top-14 z-10">
                <h3
                  className="text-[32px] lg:text-[44px] font-bold text-[#1e88ff] leading-tight mb-1 italic"
                  style={{ fontFamily: 'Georgia, "Playfair Display", serif', letterSpacing: '-0.01em' }}
                >
                  Bestsellers
                </h3>
                <p className="text-[13px] lg:text-[14px] text-[#0b5fd1] mb-5">
                  most loved audio picks
                </p>
                <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#ffffff] text-[#1e88ff] text-[12px] font-semibold shadow group-hover:shadow-md transition">
                  Shop now <HiArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* Product tile visual */}
              <div className="absolute right-6 lg:right-10 bottom-6 lg:bottom-10">
                <div
                  className="relative w-40 h-40 lg:w-52 lg:h-52 rounded-2xl flex items-center justify-center shadow-xl"
                  style={{
                    background:
                      'linear-gradient(135deg, #1e88ff 0%, #0a4fb0 100%)',
                  }}
                >
                  {/* Product inside */}
                  <div className="relative w-24 h-24 lg:w-32 lg:h-32 bg-[#ffffff] rounded-xl flex items-center justify-center shadow-lg">
                    <img
                      src={featured[1]?.images?.[0]?.url || 'https://placehold.co/100x100/f7f8fa/6b7280?text=Buds'}
                      alt=""
                      className="w-16 h-16 lg:w-24 lg:h-24 object-contain"
                    />
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Shop the Range (grid) ─────────────────────────── */}
      <section className="py-10 lg:py-14 bg-[#ffffff]">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
          <h2 className="text-center text-[17px] lg:text-[20px] font-semibold text-[#0a0a0f] mb-6 lg:mb-8">
            Shop the Range
          </h2>

          <div className="grid grid-cols-3 md:grid-cols-6 gap-4 lg:gap-5">
            {[
              {
                label: 'TWS Earbuds',
                to: catLink('tws-earbuds'),
                img: '/img/home-1590658268037-6bf12165a8df-400.jpg',
                bg: 'linear-gradient(135deg, #eaf3ff 0%, #dcebff 100%)',
              },
              {
                label: 'Gaming',
                to: catLink('gaming-earbuds'),
                img: '/img/home-1511512578047-dfb367046420-400.jpg',
                bg: 'linear-gradient(135deg, #ffffff 0%, #f7f8fa 100%)',
              },
              {
                label: 'Sports',
                to: catLink('sports-earbuds'),
                img: '/img/home-1571019613454-1cb2f99b2d8b-400.jpg',
                bg: 'linear-gradient(135deg, #eaf3ff 0%, #dcebff 100%)',
              },
              {
                label: 'Headphones',
                to: catLink('headphones'),
                img: '/img/home-1484704849700-f032a568e944-400.jpg',
                bg: 'linear-gradient(135deg, #ffffff 0%, #f7f8fa 100%)',
              },
              {
                label: 'Neckbands',
                to: catLink('neckbands'),
                img: '/img/home-1546435770-a3e426bf472b-400.jpg',
                bg: 'linear-gradient(135deg, #ffffff 0%, #f7f8fa 100%)',
              },
              {
                label: 'Speakers',
                to: catLink('speakers'),
                img: '/img/home-1608043152269-423dbba4e7e1-400.jpg',
                bg: 'linear-gradient(135deg, #ffffff 0%, #f7f8fa 100%)',
              },
            ].map((b) => (
              <Link
                key={b.label}
                to={b.to}
                className="group flex flex-col items-center text-center"
              >
                <div
                  className="relative w-full aspect-square rounded-2xl overflow-hidden shadow-sm border border-[#e5e7eb] group-hover:shadow-md group-hover:border-[#d1d5db] transition"
                  style={{ background: b.bg }}
                >
                  {/* Subtle highlight */}
                  <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(ellipse at 35% 25%, rgba(255,255,255,0.16) 0%, transparent 55%)',
                    }}
                  />
                  {/* Image */}
                  <img
                    src={b.img}
                    alt={b.label}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>

                {/* Label */}
                <p className="mt-3 text-[13px] lg:text-[14px] font-medium text-[#0a0a0f] group-hover:text-[#1e88ff] transition">
                  {b.label}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── All Yours Collection Banner ──────────────────────── */}
      <section className="py-8 lg:py-12">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
          <Link
            to="/products?tag=new-arrival"
            className="group relative block rounded-3xl overflow-hidden h-[180px] md:h-[220px] lg:h-[260px] shadow-sm hover:shadow-lg transition"
            style={{
              background:
                'linear-gradient(135deg, #0b5fd1 0%, #0b5fd1 50%, #b31414 100%)',
            }}
          >
            {/* Radial highlights */}
            <div
              aria-hidden
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 35% 40%, rgba(255,255,255,0.22) 0%, transparent 55%)',
              }}
            />
            <div
              aria-hidden
              className="absolute -top-20 -right-20 w-80 h-80 rounded-full opacity-30 blur-3xl"
              style={{ background: 'radial-gradient(circle, #ffffff 0%, transparent 70%)' }}
            />

            {/* Scattered music notes */}
            {[
              { top: '18%', left: '48%', size: 18, rot: -15, color: '#0b5fd1' },
              { top: '55%', left: '56%', size: 14, rot: 10, color: '#b31414' },
              { top: '30%', left: '62%', size: 22, rot: 20, color: '#0b5fd1' },
              { top: '68%', left: '52%', size: 16, rot: -5, color: '#0b5fd1' },
              { top: '22%', left: '88%', size: 20, rot: 8, color: '#0b5fd1' },
              { top: '72%', left: '84%', size: 14, rot: -12, color: '#b31414' },
            ].map((h, i) => (
              <svg
                key={i}
                aria-hidden
                className="absolute"
                style={{
                  top: h.top,
                  left: h.left,
                  width: h.size,
                  height: h.size,
                  color: h.color,
                  transform: `rotate(${h.rot}deg)`,
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.15))',
                }}
                viewBox="0 0 24 24" fill="currentColor"
              >
                <path d="M9 18V5l12-2v13" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            ))}

            {/* Listener photo — left (luminosity-blended so it takes the banner's brand colors) */}
            <div
              className="absolute inset-y-0 left-0 overflow-hidden"
              style={{ width: '40%' }}
            >
              <img
                src="/img/home-1608156639585-b3a032ef9689-500.jpg"
                alt=""
                className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition duration-500"
                style={{
                  mixBlendMode: 'luminosity',
                  filter: 'brightness(0.55) contrast(1.12)',
                  maskImage: 'linear-gradient(to right, black 55%, transparent 98%)',
                  WebkitMaskImage: 'linear-gradient(to right, black 55%, transparent 98%)',
                }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </div>

            {/* Copy block — right */}
            <div className="absolute right-6 lg:right-16 top-1/2 -translate-y-1/2 z-10 text-center">
              {/* Script title */}
              <h3
                className="text-[44px] md:text-[60px] lg:text-[84px] leading-[0.9] text-white mb-2"
                style={{
                  fontFamily: '"Brush Script MT", "Lucida Handwriting", cursive',
                  fontStyle: 'italic',
                  textShadow: '0 3px 10px rgba(0,0,0,0.45)',
                  letterSpacing: '-0.01em',
                }}
              >
                All ears
              </h3>

              {/* Collection pill */}
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="h-px w-8 lg:w-12 bg-[#ffffff]/60" />
                <span className="inline-flex items-center px-3 lg:px-4 py-1 rounded-full bg-[#ffffff] text-[#1e88ff] text-[10px] lg:text-[11px] font-bold uppercase tracking-[0.2em] shadow">
                  Collection
                </span>
                <span className="h-px w-8 lg:w-12 bg-[#ffffff]/60" />
              </div>

              {/* Tagline */}
              <p
                className="text-[14px] lg:text-[18px] font-semibold text-white tracking-wide inline-flex items-center gap-1.5"
                style={{ textShadow: '0 2px 6px rgba(0,0,0,0.4)' }}
              >
                Feel the beat, made real
                <svg className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-white inline-block" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9 18V5l12-2v13" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* ── Customer Stories ─────────────────────────────────── */}
      <section className="py-10 lg:py-14 bg-[#ffffff]">
        <div className="max-w-[1400px] mx-auto px-4 lg:px-8">
          <h2 className="text-center text-[22px] lg:text-[28px] font-semibold text-[#0a0a0f] mb-8 lg:mb-10">
            Customer Stories
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {[
              {
                name: 'Virda',
                text: 'The ANC on these is unreal — my morning commute has never been this quiet. Battery lasts me the whole week.',
                productImg: featured[0]?.images?.[0]?.url || 'https://placehold.co/120x120/f7f8fa/6b7280?text=ANC',
              },
              {
                name: 'Neha',
                text: 'Never thought ordering earbuds online would be this easy — delivered in two days and the sound is crystal clear.',
                productImg: featured[1]?.images?.[0]?.url || 'https://placehold.co/120x120/f7f8fa/6b7280?text=TWS',
              },
              {
                name: 'Priya',
                text: 'Bought the gaming pair for my brother and he is obsessed. Zero lag, punchy bass — I am hooked on BudsWiser now.',
                productImg: featured[2]?.images?.[0]?.url || 'https://placehold.co/120x120/f7f8fa/6b7280?text=Buds',
              },
            ].map((story) => (
              <div key={story.name} className="relative pb-14">
                {/* Card */}
                <div
                  className="rounded-2xl px-6 lg:px-8 py-8 lg:py-10 text-center shadow-sm"
                  style={{
                    background:
                      'linear-gradient(135deg, #eaf3ff 0%, #101d31 55%, #16233a 100%)',
                  }}
                >
                  <h3 className="text-[26px] lg:text-[32px] font-semibold text-[#0a0a0f] mb-4">
                    {story.name}
                  </h3>
                  <p className="text-[13px] lg:text-[14px] text-[#0a0a0f] leading-relaxed max-w-[90%] mx-auto">
                    {story.text}
                  </p>
                </div>

                {/* Circular product image — protrudes over bottom edge */}
                <div
                  className="absolute left-1/2 -translate-x-1/2 bottom-0 w-20 h-20 lg:w-24 lg:h-24 rounded-full border-4 border-[#d1d5db] shadow-lg overflow-hidden flex items-center justify-center"
                  style={{
                    background:
                      'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
                  }}
                >
                  <img
                    src={story.productImg}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Footer strip */}
          <Link
            to="/pages/about"
            className="block mt-10 lg:mt-12 py-4 lg:py-5 text-center rounded-xl hover:brightness-105 transition"
            style={{
              background:
                'linear-gradient(90deg, #ffffff 0%, #ffffff 50%, #ffffff 100%)',
            }}
          >
            <span className="text-[14px] lg:text-[15px] font-semibold text-[#1e88ff] tracking-wide inline-flex items-center gap-2">
              Know More about BudsWiser <HiArrowRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
      </section>

    </div>
  );
}
