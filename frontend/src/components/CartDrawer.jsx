import { Link } from 'react-router-dom';
import { HiX, HiTrash, HiShoppingCart, HiArrowRight } from 'react-icons/hi';
import { useCart, useUpdateQuantity, useRemoveItem } from '../hooks/useCart';
import useUIStore from '../store/uiStore';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/**
 * Slide-in cart drawer. State lives in the global UI store, so any
 * component can pop the drawer open by calling `useUIStore.openCart()`.
 *
 * - Header cart icon → opens drawer
 * - Add-to-cart anywhere (HomePage / PDP / Wishlist) → auto-opens via
 *   `useQuickAddToCart` hook
 */
export default function CartDrawer() {
  const open = useUIStore((s) => s.cartOpen);
  const onClose = useUIStore((s) => s.closeCart);
  const { data: cart, isLoading } = useCart();
  const updateQty = useUpdateQuantity();
  const removeItem = useRemoveItem();

  const items = cart?.items || [];
  const totalPrice = cart?.totalPrice || 0;
  const totalItems = cart?.totalItems || 0;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/40 z-[90] transition-opacity ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden
      />

      {/* Drawer */}
      <aside
        className={`fixed inset-y-0 right-0 w-full sm:w-[440px] bg-[#ffffff] z-[100] shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-hidden={!open}
      >
        {/* Header */}
        <header className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] shrink-0">
          <div>
            <h3
              className="text-[22px] text-[#1e88ff] leading-tight"
              style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontWeight: 600, fontStyle: 'italic' }}
            >
              Your Cart
            </h3>
            <p className="text-[11px] text-[#6b7280]">
              {totalItems} item{totalItems !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6b7280] hover:bg-[#f2f4f8] hover:text-[#1e88ff] transition"
            aria-label="Close cart"
          >
            <HiX className="w-5 h-5" />
          </button>
        </header>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-[#ffffff] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10">
              <div
                className="inline-flex w-20 h-20 rounded-full items-center justify-center mb-4"
                style={{
                  background:
                    'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
                }}
              >
                <HiShoppingCart className="w-10 h-10 text-[#1e88ff]" />
              </div>
              <p className="text-[15px] font-semibold text-[#1e88ff] mb-1">Your cart is empty</p>
              <p className="text-[12px] text-[#6b7280] mb-5">Discover earbuds tuned for every beat</p>
              <Link
                to="/products"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full text-white text-[12px] font-semibold shadow-sm hover:shadow-md transition"
                style={{
                  background:
                    'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)',
                }}
              >
                Shop now <HiArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const product = item.product;
                const image = product?.images?.[0]?.url || 'https://placehold.co/100x100/f7f8fa/6b7280?text=H';
                const name = product?.name || 'Product';

                return (
                  <div
                    key={item._id}
                    className="flex gap-3 p-3 rounded-xl border border-[#e5e7eb] hover:border-[#d1d5db] transition"
                  >
                    <Link
                      to={`/products/${product?.slug}`}
                      onClick={onClose}
                      className="shrink-0 w-16 h-16 rounded-lg overflow-hidden"
                      style={{
                        background:
                          'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 100%)',
                      }}
                    >
                      <img src={image} alt={name} className="w-full h-full object-contain p-1" />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/products/${product?.slug}`}
                        onClick={onClose}
                        className="block text-[12px] font-semibold text-[#0a0a0f] hover:text-[#1e88ff] line-clamp-2 transition leading-snug"
                      >
                        {name}
                      </Link>
                      {item.variant?.name && (
                        <p className="text-[10px] text-[#6b7280] mt-0.5">{item.variant.name}</p>
                      )}
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center border border-[#e5e7eb] rounded-full overflow-hidden">
                          <button
                            onClick={() => {
                              if (item.quantity <= 1) removeItem.mutate(item._id);
                              else updateQty.mutate({ itemId: item._id, quantity: item.quantity - 1 });
                            }}
                            className="w-6 h-6 flex items-center justify-center text-[#1e88ff] hover:bg-[#f2f4f8] text-[12px]"
                          >−</button>
                          <span className="px-2 text-[11px] font-semibold min-w-[28px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQty.mutate({ itemId: item._id, quantity: item.quantity + 1 })}
                            className="w-6 h-6 flex items-center justify-center text-[#1e88ff] hover:bg-[#f2f4f8] text-[12px]"
                          >+</button>
                        </div>
                        <p className="text-[13px] font-bold text-[#0a0a0f]">
                          {fmt(item.price * item.quantity)}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => removeItem.mutate(item._id)}
                      className="self-start p-1 text-[#6b7280] hover:text-[#e01b23] rounded transition"
                      aria-label="Remove"
                    >
                      <HiTrash className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <footer className="border-t border-[#e5e7eb] px-5 py-4 bg-[#ffffff]/40 shrink-0">
            <div className="flex justify-between items-baseline mb-3">
              <span className="text-[13px] font-semibold text-[#4b5563]">Subtotal</span>
              <span className="text-[22px] font-bold text-[#1e88ff]">{fmt(totalPrice)}</span>
            </div>
            <p className="text-[10px] text-[#6b7280] mb-4">Shipping and taxes calculated at checkout</p>

            <div className="flex gap-2">
              <Link
                to="/cart"
                onClick={onClose}
                className="flex-1 py-3 rounded-full border border-[#e5e7eb] bg-[#ffffff] text-[#1e88ff] text-[12px] font-semibold text-center hover:bg-[#f2f4f8] transition"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={onClose}
                className="flex-1 py-3 rounded-full text-white text-[12px] font-semibold text-center bg-[#0a0a0f] hover:bg-[#1e88ff] transition"
              >
                Checkout →
              </Link>
            </div>
          </footer>
        )}
      </aside>
    </>
  );
}
