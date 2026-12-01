import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  HiStar, HiShoppingCart, HiHeart, HiChevronLeft,
  HiBadgeCheck, HiShieldCheck, HiRefresh, HiTruck, HiX,
} from 'react-icons/hi';
import { useProductBySlug, useRelated } from '../../../hooks/useProducts';
import useQuickAddToCart from '../../../hooks/useQuickAddToCart';
import useAuthStore from '../../../store/authStore';
import { useRecentlyViewedStore } from '../../../store/recentlyViewedStore';
import ProductCard from '../components/ProductCard';
import ReviewSection from '../components/ReviewSection';
import toast from 'react-hot-toast';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { data: product, isLoading } = useProductBySlug(slug);
  const { data: related = [] } = useRelated(product?._id);
  const addToCart = useQuickAddToCart();
  const { isAuthenticated } = useAuthStore();
  const addRecentlyViewed = useRecentlyViewedStore((s) => s.add);
  const recentlyViewedItems = useRecentlyViewedStore((s) => s.items);

  // Track recently viewed when product loads
  useEffect(() => {
    if (product) {
      addRecentlyViewed(product);
    }
  }, [product, addRecentlyViewed]);

  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomImage, setZoomImage] = useState('');

  if (isLoading) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="aspect-square bg-[#ffffff] rounded-3xl animate-pulse" />
          <div className="space-y-4">
            <div className="h-4 bg-[#ffffff] rounded w-1/4" />
            <div className="h-10 bg-[#ffffff] rounded w-3/4" />
            <div className="h-6 bg-[#ffffff] rounded w-1/3" />
            <div className="h-24 bg-[#ffffff] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 py-20 text-center">
        <p className="text-[#6b7280] text-lg mb-4">Product not found</p>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[13px] font-semibold shadow hover:shadow-md transition"
        >
          Browse products
        </Link>
      </div>
    );
  }

  const variant = selectedVariant ? product.variants?.find((v) => v._id === selectedVariant) : null;
  const currentPrice = variant?.salePrice ?? variant?.regularPrice ?? product.salePrice ?? product.regularPrice;
  const currentRegular = variant?.regularPrice ?? product.regularPrice;
  const hasDiscount = currentPrice < currentRegular;
  const discountPct = hasDiscount
    ? Math.round(((currentRegular - currentPrice) / currentRegular) * 100)
    : 0;
  const savings = hasDiscount ? currentRegular - currentPrice : 0;
  const currentStock = variant?.stock ?? product.stock;
  const inStock = product.trackInventory ? currentStock > 0 : true;

  const images = (variant?.images?.length > 0 ? variant.images : product.images) || [];
  const mainImage = images[selectedImage]?.url || 'https://placehold.co/600x600/f7f8fa/6b7280?text=BudsWiser';

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast.error('Please login to add to cart');
      return;
    }
    addToCart.mutate(
      { productId: product._id, variant: selectedVariant || null, quantity },
      {
        onError: (err) => toast.error(err?.response?.data?.message || 'Failed to add'),
      }
    );
  };

  const variantGroups = {};
  product.variants?.forEach((v) => {
    v.attributes?.forEach((attr) => {
      if (!variantGroups[attr.key]) variantGroups[attr.key] = new Set();
      variantGroups[attr.key].add(attr.value);
    });
  });

  return (
    <>
    <div className="bg-[#ffffff]">
      <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        {/* Breadcrumb */}
        <Link
          to="/products"
          className="inline-flex items-center gap-1 text-[12px] text-[#6b7280] hover:text-[#1e88ff] font-medium mb-6 transition"
        >
          <HiChevronLeft className="w-4 h-4" /> Back to shop
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-14">
          {/* ── Images ────────────────────────────────────── */}
          <div>
            <div
              className="relative aspect-square rounded-3xl overflow-hidden shadow-sm"
              style={{
                background:
                  'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
              }}
            >
              <img
                src={mainImage}
                alt={product.name}
                className="w-full h-full object-contain p-8 lg:p-12 drop-shadow-lg cursor-zoom-in hover:scale-105 transition"
                onClick={() => { setZoomImage(mainImage); setZoomOpen(true); }}
              />
              {hasDiscount && (
                <span className="absolute top-5 left-5 px-3 py-1.5 text-[11px] font-bold bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white rounded-full shadow">
                  {discountPct}% OFF
                </span>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex gap-3 mt-4 overflow-x-auto pb-2">
                {images.map((img, i) => (
                  <button
                    key={img._id || i}
                    onClick={() => setSelectedImage(i)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 flex-shrink-0 transition ${
                      i === selectedImage
                        ? 'border-[#1e88ff] shadow-md'
                        : 'border-[#e5e7eb] hover:border-[#d1d5db]'
                    }`}
                    style={{
                      background:
                        'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 100%)',
                    }}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-contain p-1.5" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Info ──────────────────────────────────────── */}
          <div>
            {product.category?.name && (
              <p className="text-[11px] text-[#1e88ff] uppercase tracking-[0.2em] font-semibold mb-2">
                {product.brand?.name && `${product.brand.name} · `}{product.category.name}
              </p>
            )}

            <h1
              className="text-[26px] lg:text-[34px] text-[#0a0a0f] leading-tight mb-3"
              style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontWeight: 600, letterSpacing: '-0.01em' }}
            >
              {product.name}
            </h1>

            {/* Rating */}
            {product.ratings?.count > 0 && (
              <div className="flex items-center gap-2 mb-5">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <HiStar
                      key={star}
                      className={`w-[18px] h-[18px] ${
                        star <= Math.round(product.ratings.average) ? 'text-[#f5a623]' : 'text-[#0a0a0f]'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[13px] font-semibold text-[#0a0a0f]">
                  {product.ratings.average.toFixed(1)}
                </span>
                <span className="text-[12px] text-[#6b7280]">
                  ({product.ratings.count} review{product.ratings.count !== 1 ? 's' : ''})
                </span>
              </div>
            )}

            {/* Price block */}
            <div className="mb-6">
              <div className="flex items-baseline gap-3">
                <span className="text-[30px] lg:text-[34px] font-bold text-[#0a0a0f]">{fmt(currentPrice)}</span>
                {hasDiscount && (
                  <>
                    <span className="text-[16px] text-[#6b7280] line-through">{fmt(currentRegular)}</span>
                    <span className="px-2 py-0.5 bg-[#e7f8f0] text-[#0b7a4e] rounded-full text-[11px] font-bold">
                      {discountPct}% OFF
                    </span>
                  </>
                )}
              </div>
              {hasDiscount && (
                <p className="text-[12px] text-[#2fd08a] font-semibold mt-1">
                  You save ₹{savings.toLocaleString('en-IN')}
                </p>
              )}
              <p className="text-[11px] text-[#6b7280] mt-1">Inclusive of all taxes</p>
            </div>

            {/* Short description */}
            {product.shortDescription && (
              <p className="text-[13px] text-[#5b6270] mb-6 leading-relaxed">{product.shortDescription}</p>
            )}

            {/* Variants */}
            {product.hasVariants && product.variants?.length > 0 && (
              <div className="space-y-4 mb-6">
                {Object.entries(variantGroups).map(([key, values]) => (
                  <div key={key}>
                    <p className="text-[11px] font-bold text-[#6b7280] uppercase tracking-[0.15em] mb-2">
                      {key}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {[...values].map((val) => {
                        const matchingVariant = product.variants.find((v) =>
                          v.attributes.some((a) => a.key === key && a.value === val)
                        );
                        const isSelected = selectedVariant === matchingVariant?._id;
                        const isAvailable = matchingVariant?.isActive && (matchingVariant?.stock > 0 || !product.trackInventory);
                        return (
                          <button
                            key={val}
                            onClick={() => {
                              setSelectedVariant(isSelected ? null : matchingVariant?._id);
                              setSelectedImage(0);
                            }}
                            disabled={!isAvailable}
                            className={`px-4 py-2 text-[12px] rounded-full border font-medium transition ${
                              isSelected
                                ? 'border-[#1e88ff] bg-[#f2f4f8] text-[#1e88ff] shadow-sm'
                                : isAvailable
                                  ? 'border-[#e5e7eb] hover:border-[#d1d5db] text-[#4b5563]'
                                  : 'border-[#e5e7eb] text-[#5f6673] cursor-not-allowed line-through'
                            }`}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Stock status */}
            <div className="mb-6">
              {inStock ? (
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[#0b7a4e] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0b7a4e]" />
                  In Stock {product.trackInventory && `(${currentStock} available)`}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[12px] text-[#e01b23] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#e01b23]" />
                  Out of Stock
                </span>
              )}
            </div>

            {/* Quantity + Add to Cart */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center border border-[#e5e7eb] rounded-full overflow-hidden">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-4 py-2.5 text-[#1e88ff] hover:bg-[#f2f4f8] transition"
                >−</button>
                <span className="px-4 py-2.5 text-[13px] font-semibold border-x border-[#e5e7eb] min-w-[52px] text-center">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-4 py-2.5 text-[#1e88ff] hover:bg-[#f2f4f8] transition"
                >+</button>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={!inStock || addToCart.isPending}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-full text-white font-semibold text-[13px] bg-[#0a0a0f] hover:bg-[#1e88ff] shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <HiShoppingCart className="w-[18px] h-[18px]" />
                {addToCart.isPending ? 'Adding...' : 'Add to Cart'}
              </button>

              <button
                className="p-3 rounded-full border border-[#e5e7eb] text-[#e01b23] hover:bg-[#f2f4f8] transition"
                aria-label="Add to wishlist"
              >
                <HiHeart className="w-5 h-5" />
              </button>
            </div>

            {/* Trust icons */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-4 border-y border-[#e5e7eb] mb-6">
              {[
                { icon: HiBadgeCheck, label: '1-Yr Brand Warranty' },
                { icon: HiShieldCheck, label: '6-Mo Warranty' },
                { icon: HiTruck, label: 'Free Shipping' },
                { icon: HiRefresh, label: '15-Day Return' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-1.5">
                  <Icon className="w-4 h-4 text-[#1e88ff] shrink-0" />
                  <span className="text-[11px] font-medium text-[#4b5563]">{label}</span>
                </div>
              ))}
            </div>

            {/* SKU & Tags */}
            <div className="space-y-2 text-[12px] text-[#6b7280]">
              {product.sku && (
                <p>
                  <span className="font-semibold text-[#5b6270]">SKU:</span>{' '}
                  <span className="text-[#4b5563] font-mono">{variant?.sku || product.sku}</span>
                </p>
              )}
              {product.tags?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[#5b6270]">Tags:</span>
                  {product.tags.map((t) => (
                    <Link
                      key={t}
                      to={`/products?tag=${t}`}
                      className="inline-block px-2.5 py-0.5 bg-[#ffffff] hover:bg-[#f2f4f8] rounded-full text-[11px] text-[#1e88ff] transition"
                    >
                      {t}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <div className="mt-14 pt-10 border-t border-[#e5e7eb]">
            <h2
              className="text-[22px] text-[#0a0a0f] mb-4"
              style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontWeight: 600, fontStyle: 'italic' }}
            >
              Description
            </h2>
            <div
              className="prose prose-gray max-w-none text-[14px] text-[#4b5563] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: product.description }}
            />
          </div>
        )}

        {/* Reviews */}
        <ReviewSection productId={product._id} ratings={product.ratings} />

        {/* Related Products */}
        {related.length > 0 && (
          <div className="mt-16 pt-10 border-t border-[#e5e7eb]">
            <h2
              className="text-center text-[22px] lg:text-[26px] text-[#0a0a0f] mb-8"
              style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontWeight: 600, fontStyle: 'italic' }}
            >
              You may also like
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {related.slice(0, 4).map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </div>
        )}

        {/* Recently Viewed */}
        <div className="mt-16 pt-10 border-t border-[#e5e7eb]">
          <h2
            className="text-center text-[22px] lg:text-[26px] text-[#0a0a0f] mb-8"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontWeight: 600, fontStyle: 'italic' }}
          >
            Recently Viewed
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {recentlyViewedItems.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </div>
      </div>
    </div>

    {/* Image Zoom Modal */}
    {zoomOpen && (
      <div
        className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
        onClick={() => setZoomOpen(false)}
      >
        <div
          className="relative bg-[#ffffff] rounded-xl shadow-2xl max-w-4xl max-h-[90vh] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => setZoomOpen(false)}
            className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-[#f7f8fa] text-[#4b5563] flex items-center justify-center hover:bg-[#e5e7eb] transition"
          >
            <HiX className="w-5 h-5" />
          </button>
          <img
            src={zoomImage}
            alt="Zoom"
            className="w-full h-full object-contain max-h-[80vh] p-4"
          />
        </div>
      </div>
    )}
    </>
  );
}

