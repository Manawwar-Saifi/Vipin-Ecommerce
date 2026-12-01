import { Link } from 'react-router-dom';
import { HiStar, HiOutlineHeart } from 'react-icons/hi';

export default function ProductCard({ product }) {
  const image = product.images?.[0]?.url || 'https://placehold.co/400x400/f7f8fa/6b7280?text=BudsWiser';
  const hoverImage = product.images?.[1]?.url || null;
  const rating = product.ratings?.average || 0;
  const reviewCount = product.ratings?.count || 0;
  const hasDiscount = product.salePrice && product.salePrice < product.regularPrice;
  const currentPrice = hasDiscount ? product.salePrice : product.regularPrice;
  const discountPct = hasDiscount
    ? Math.round(((product.regularPrice - product.salePrice) / product.regularPrice) * 100)
    : 0;
  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  return (
    <div className="group">
      <Link
        to={`/products/${product.slug}`}
        className="block relative rounded-2xl overflow-hidden bg-[#ffffff] border border-[#e5e7eb] hover:border-[#d1d5db] hover:shadow-md transition"
      >
        {/* Image area */}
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
          {hoverImage && (
            <img
              src={hoverImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-0 scale-105 group-hover:opacity-100 group-hover:scale-100 transition-all duration-700 ease-out"
              aria-hidden
            />
          )}

          {/* Featured ribbon */}
          {product.isFeatured && !hasDiscount && (
            <span className="absolute top-3 left-3 z-10 px-2 py-1 text-[10px] font-bold bg-gradient-to-r from-[#0b5fd1] to-[#e01b23] text-white rounded-full uppercase tracking-wider shadow-sm">
              Featured
            </span>
          )}

          {/* Discount badge */}
          {hasDiscount && (
            <span className="absolute top-3 left-3 z-10 px-2.5 py-1 text-[10px] font-bold bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white rounded-full shadow-sm">
              {discountPct}% OFF
            </span>
          )}

          {/* Wishlist heart */}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); }}
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-[#ffffff]/95 backdrop-blur-sm flex items-center justify-center text-[#e01b23] shadow-sm hover:bg-[#f2f4f8] transition"
            aria-label="Add to wishlist"
          >
            <HiOutlineHeart className="w-4 h-4" />
          </button>
        </div>
      </Link>

      {/* Body */}
      <div className="pt-3 px-1">
        {/* Price */}
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-[15px] font-bold text-[#0a0a0f]">{fmt(currentPrice)}</span>
          {hasDiscount && (
            <span className="text-[12px] text-[#6b7280] line-through">{fmt(product.regularPrice)}</span>
          )}
        </div>

        {/* Name */}
        <Link to={`/products/${product.slug}`} className="block">
          <h3 className="text-[13px] text-[#4b5563] line-clamp-1 hover:text-[#1e88ff] transition">
            {product.name}
          </h3>
        </Link>

        {/* Rating */}
        {reviewCount > 0 && (
          <div className="flex items-center gap-1 mt-1.5">
            <HiStar className="w-3.5 h-3.5 text-[#f5a623]" />
            <span className="text-[11px] font-medium text-[#4b5563]">{rating.toFixed(1)}</span>
            <span className="text-[11px] text-[#6b7280]">({reviewCount})</span>
          </div>
        )}
      </div>
    </div>
  );
}
