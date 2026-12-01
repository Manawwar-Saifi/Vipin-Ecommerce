import { Link } from 'react-router-dom';
import { HiHeart, HiShoppingCart, HiTrash, HiArrowRight } from 'react-icons/hi';
import { useWishlist, useRemoveFromWishlist, useMoveToCart } from '../../../hooks/useWishlist';
import useUIStore from '../../../store/uiStore';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function WishlistPage() {
  const { data: wishlist, isLoading } = useWishlist();
  const removeItem = useRemoveFromWishlist();
  const moveToCart = useMoveToCart();
  const openCart = useUIStore((s) => s.openCart);

  const handleMoveToCart = (productId) => {
    moveToCart.mutate(productId, {
      onSuccess: () => openCart(),
    });
  };

  const products = (wishlist?.products || []).filter((p) => p && p._id);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="bg-[#ffffff]">
        <div className="max-w-3xl mx-auto px-4 py-20 text-center">
          <div
            className="inline-flex w-24 h-24 rounded-full items-center justify-center mb-6"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
            }}
          >
            <HiHeart className="w-12 h-12 text-[#e01b23]" />
          </div>
          <h1
            className="text-[28px] lg:text-[36px] text-[#1e88ff] mb-3"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Your wishlist is empty
          </h1>
          <p className="text-[14px] text-[#6b7280] mb-8">
            Save pieces you love and come back to them later.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-white font-semibold text-[13px] shadow-sm hover:shadow-md transition"
            style={{ background: 'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)' }}
          >
            Browse Products <HiArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#ffffff]">
      {/* Hero strip */}
      <section
        className="py-10"
        style={{ background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 40%, #ffffff 100%)' }}
      >
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8 text-center">
          <HiHeart className="w-10 h-10 text-[#e01b23] mx-auto mb-2" />
          <h1
            className="text-[32px] lg:text-[42px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            My Wishlist
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-1">
            {products.length} piece{products.length !== 1 ? 's' : ''} you love
          </p>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {products.map((product) => {
            const image = product.images?.[0]?.url || 'https://placehold.co/400x400/f7f8fa/6b7280?text=BudsWiser';
            const hoverImage = product.images?.[1]?.url || null;
            const hasDiscount = product.salePrice && product.salePrice < product.regularPrice;
            const currentPrice = hasDiscount ? product.salePrice : product.regularPrice;
            const inactive = product.status !== 'active';

            return (
              <div key={product._id} className="group">
                <Link
                  to={`/products/${product.slug}`}
                  className="block relative rounded-2xl overflow-hidden bg-[#ffffff] border border-[#e5e7eb] hover:border-[#d1d5db] hover:shadow-md transition"
                >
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
                      />
                    )}
                    {inactive && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-sm">
                        <span className="text-white text-[12px] font-semibold bg-[#e01b23] px-3 py-1 rounded-full">
                          Unavailable
                        </span>
                      </div>
                    )}
                  </div>
                </Link>

                <div className="pt-3 px-1">
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-[14px] font-bold text-[#0a0a0f]">{fmt(currentPrice)}</span>
                    {hasDiscount && (
                      <span className="text-[11px] text-[#6b7280] line-through">{fmt(product.regularPrice)}</span>
                    )}
                  </div>
                  <Link to={`/products/${product.slug}`}>
                    <p className="text-[12px] text-[#4b5563] line-clamp-1 hover:text-[#1e88ff] transition">
                      {product.name}
                    </p>
                  </Link>

                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleMoveToCart(product._id)}
                      disabled={moveToCart.isPending || inactive}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-white text-[11px] font-semibold bg-[#0a0a0f] hover:bg-[#1e88ff] shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      <HiShoppingCart className="w-3.5 h-3.5" /> Move to Cart
                    </button>
                    <button
                      onClick={() => removeItem.mutate(product._id)}
                      className="p-2 rounded-full border border-[#e5e7eb] text-[#e01b23] hover:bg-[#f2f4f8] transition"
                      aria-label="Remove"
                    >
                      <HiTrash className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
