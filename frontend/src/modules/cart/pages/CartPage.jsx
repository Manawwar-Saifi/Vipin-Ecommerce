import { Link } from 'react-router-dom';
import { HiTrash, HiShoppingCart, HiArrowRight } from 'react-icons/hi';
import { useCart, useUpdateQuantity, useRemoveItem, useClearCart } from '../../../hooks/useCart';
import Button from '../../../components/Button';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function CartPage() {
  const { data: cart, isLoading } = useCart();
  const updateQty = useUpdateQuantity();
  const removeItem = useRemoveItem();
  const clearCart = useClearCart();

  const items = cart?.items || [];
  const totalPrice = cart?.totalPrice || 0;
  const totalItems = cart?.totalItems || 0;

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-[#ffffff] rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-[#ffffff]">
        <div className="max-w-3xl mx-auto px-4 py-20 text-center">
          <div
            className="inline-flex w-24 h-24 rounded-full items-center justify-center mb-6"
            style={{
              background:
                'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
            }}
          >
            <HiShoppingCart className="w-12 h-12 text-[#1e88ff]" />
          </div>
          <h1
            className="text-[28px] lg:text-[36px] text-[#1e88ff] mb-3"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Your cart is empty
          </h1>
          <p className="text-[14px] text-[#6b7280] mb-8">
            Looks like you haven't added anything yet — let's find something beautiful.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-white font-semibold text-[13px] shadow-sm hover:shadow-md transition"
            style={{
              background:
                'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)',
            }}
          >
            Start Shopping <HiArrowRight className="w-4 h-4" />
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
        style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
        }}
      >
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8 text-center">
          <h1
            className="text-[32px] lg:text-[42px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Your Cart
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-1">
            {totalItems} item{totalItems !== 1 ? 's' : ''} ready for you
          </p>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        <div className="flex items-center justify-between mb-6">
          <p className="text-[13px] text-[#6b7280]">
            {totalItems} item{totalItems !== 1 ? 's' : ''} in cart
          </p>
          <button
            onClick={() => { if (confirm('Clear entire cart?')) clearCart.mutate(); }}
            className="text-[12px] text-[#e01b23] hover:text-[#0b5fd1] font-semibold"
          >
            Clear All
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const product = item.product;
              const image = product?.images?.[0]?.url || 'https://placehold.co/120x120/f7f8fa/6b7280?text=BudsWiser';
              const name = product?.name || 'Product';
              const hasDiscount = product?.salePrice && product.salePrice < product.regularPrice;

              return (
                <div
                  key={item._id}
                  className="flex gap-4 bg-[#ffffff] border border-[#e5e7eb] rounded-2xl p-4 hover:border-[#d1d5db] hover:shadow-sm transition"
                >
                  {/* Image */}
                  <Link
                    to={`/products/${product?.slug}`}
                    className="shrink-0 w-24 h-24 rounded-xl overflow-hidden"
                    style={{
                      background:
                        'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 100%)',
                    }}
                  >
                    <img src={image} alt={name} className="w-full h-full object-contain p-1.5" />
                  </Link>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
                    <Link
                      to={`/products/${product?.slug}`}
                      className="font-semibold text-[#0a0a0f] text-[13px] hover:text-[#1e88ff] line-clamp-2 transition"
                    >
                      {name}
                    </Link>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[14px] font-bold text-[#0a0a0f]">{fmt(item.price)}</span>
                      {hasDiscount && (
                        <span className="text-[11px] text-[#6b7280] line-through">{fmt(product.regularPrice)}</span>
                      )}
                    </div>
                    {item.variant && (
                      <p className="text-[11px] text-[#6b7280]">Variant: {item.variant.name}</p>
                    )}
                  </div>

                  {/* Quantity + Remove */}
                  <div className="flex flex-col items-end justify-between">
                    <button
                      onClick={() => removeItem.mutate(item._id)}
                      className="p-1.5 text-[#6b7280] hover:text-[#e01b23] rounded-full transition"
                      aria-label="Remove item"
                    >
                      <HiTrash className="w-4 h-4" />
                    </button>

                    <div className="flex items-center border border-[#e5e7eb] rounded-full overflow-hidden">
                      <button
                        onClick={() => {
                          if (item.quantity <= 1) removeItem.mutate(item._id);
                          else updateQty.mutate({ itemId: item._id, quantity: item.quantity - 1 });
                        }}
                        className="px-2.5 py-1 text-[#1e88ff] hover:bg-[#f2f4f8] text-[13px] transition"
                      >−</button>
                      <span className="px-3 py-1 text-[12px] font-semibold border-x border-[#e5e7eb] min-w-[36px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQty.mutate({ itemId: item._id, quantity: item.quantity + 1 })}
                        className="px-2.5 py-1 text-[#1e88ff] hover:bg-[#f2f4f8] text-[13px] transition"
                      >+</button>
                    </div>

                    <p className="text-[13px] font-bold text-[#0a0a0f]">
                      {fmt(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-6 sticky top-32 shadow-sm">
              <h2
                className="text-[20px] text-[#0a0a0f] mb-5"
                style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontWeight: 600, fontStyle: 'italic' }}
              >
                Order Summary
              </h2>

              <div className="space-y-3 mb-5 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Subtotal ({totalItems} items)</span>
                  <span className="font-semibold text-[#0a0a0f]">{fmt(totalPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Shipping</span>
                  <span className="text-[#6b7280]">Calculated at checkout</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Tax</span>
                  <span className="text-[#6b7280]">Calculated at checkout</span>
                </div>
              </div>

              <div className="border-t border-[#e5e7eb] pt-4 mb-5">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold text-[#0a0a0f] text-[13px]">Estimated Total</span>
                  <span className="text-[22px] font-bold text-[#1e88ff]">{fmt(totalPrice)}</span>
                </div>
                <p className="text-[10px] text-[#6b7280] mt-1">Inclusive of all taxes</p>
              </div>

              <Link to="/checkout" className="block">
                <Button size="full" variant="primary">
                  Proceed to Checkout →
                </Button>
              </Link>

              <Link
                to="/products"
                className="block mt-3 text-center text-[12px] text-[#6b7280] hover:text-[#1e88ff] transition"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
