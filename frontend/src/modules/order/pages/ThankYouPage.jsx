import { useParams, Link } from 'react-router-dom';
import {
  HiSparkles, HiCheckCircle, HiLocationMarker, HiMail, HiArrowRight,
} from 'react-icons/hi';
import { useMyOrder } from '../../../hooks/useOrders';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/**
 * Order confirmation / thank-you page.
 *
 * Shown right after a successful checkout. Loads the order via
 * useMyOrder(orderNumber) (the same hook OrderDetailPage uses), then
 * renders a clean celebration with a summary + CTA to the order detail.
 *
 * On error or unknown order, sends the user back to /orders.
 */
export default function ThankYouPage() {
  const { orderNumber } = useParams();
  const { data: order, isLoading } = useMyOrder(orderNumber);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-[#ffffff]">
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <p className="text-[15px] text-[#6b7280] mb-4">Order not found.</p>
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[13px] font-semibold shadow hover:shadow-md transition"
          >
            View my orders
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = order.paymentStatus === 'paid';
  const itemCount = order.items?.length || 0;

  return (
    <div className="bg-[#ffffff]">
      {/* Hero — full celebratory header */}
      <section
        className="py-14 lg:py-20 relative overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at top, #ffffff 0%, #ffffff 40%, #ffffff 100%)',
        }}
      >
        {/* Decorative blobs */}
        <div
          aria-hidden
          className="absolute -top-20 -right-20 w-80 h-80 rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #ffffff 0%, transparent 70%)' }}
        />
        <div
          aria-hidden
          className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #eaf3ff 0%, transparent 70%)' }}
        />

        <div className="relative max-w-2xl mx-auto px-4 lg:px-8 text-center">
          <div
            className="inline-flex w-20 h-20 rounded-full items-center justify-center mb-6 shadow-xl"
            style={{
              background:
                'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)',
            }}
          >
            <HiSparkles className="w-10 h-10 text-white" />
          </div>

          <p className="text-[11px] font-semibold tracking-[0.25em] text-[#1e88ff] uppercase mb-2">
            Order Confirmed
          </p>
          <h1
            className="text-[44px] lg:text-[64px] text-[#1e88ff] leading-[0.95] mb-3"
            style={{
              fontFamily: 'Georgia, "Playfair Display", serif',
              fontStyle: 'italic',
              fontWeight: 600,
              letterSpacing: '-0.01em',
            }}
          >
            Thank you!
          </h1>
          <p className="text-[14px] lg:text-[16px] text-[#0b5fd1] max-w-md mx-auto">
            Your order has been placed successfully. We've sent a confirmation
            email with all the details.
          </p>
        </div>
      </section>

      {/* Order summary card */}
      <section className="py-10 lg:py-14">
        <div className="max-w-2xl mx-auto px-4 lg:px-8">
          <div className="rounded-3xl border border-[#e5e7eb] bg-[#ffffff] shadow-sm overflow-hidden">
            {/* Order number */}
            <div
              className="px-6 lg:px-8 py-5 border-b border-[#e5e7eb] flex items-center justify-between gap-3 flex-wrap"
              style={{ background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 100%)' }}
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#1e88ff]">
                  Order Number
                </p>
                <p className="font-mono text-[16px] font-bold text-[#0a0a0f] mt-0.5">
                  {order.orderNumber}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  isPaid ? 'bg-[#e7f8f0] text-[#0b7a4e]' : 'bg-[#fef3e0] text-[#b45309]'
                }`}
              >
                <HiCheckCircle className="w-3.5 h-3.5" />
                {isPaid ? 'Paid' : 'Payment pending'}
              </span>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-3 divide-x divide-[#e5e7eb] text-center">
              <div className="p-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">Items</p>
                <p className="text-[18px] font-bold text-[#0a0a0f] mt-1">{itemCount}</p>
              </div>
              <div className="p-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">Payment</p>
                <p className="text-[14px] font-bold text-[#0a0a0f] mt-1 uppercase">{order.paymentMethod}</p>
              </div>
              <div className="p-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">Total</p>
                <p className="text-[18px] font-bold text-[#1e88ff] mt-1">{fmt(order.total)}</p>
              </div>
            </div>

            {/* Items */}
            <div className="px-6 lg:px-8 py-5 border-t border-[#e5e7eb]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6b7280] mb-3">
                What's in this order
              </p>
              <div className="space-y-3">
                {order.items?.slice(0, 4).map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl overflow-hidden shrink-0"
                      style={{ background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 100%)' }}
                    >
                      <img
                        src={item.image || 'https://placehold.co/48/f7f8fa/6b7280?text=H'}
                        alt=""
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-[#0a0a0f] line-clamp-1">{item.name}</p>
                      <p className="text-[11px] text-[#6b7280]">Qty {item.quantity}</p>
                    </div>
                    <p className="text-[13px] font-bold text-[#0a0a0f]">{fmt(item.totalPrice)}</p>
                  </div>
                ))}
                {itemCount > 4 && (
                  <p className="text-[12px] text-[#6b7280] italic">
                    + {itemCount - 4} more item{itemCount - 4 !== 1 ? 's' : ''}
                  </p>
                )}
              </div>
            </div>

            {/* Shipping */}
            <div className="px-6 lg:px-8 py-5 border-t border-[#e5e7eb]">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6b7280] mb-2 flex items-center gap-1.5">
                <HiLocationMarker className="w-3.5 h-3.5" /> Shipping to
              </p>
              <p className="text-[13px] font-semibold text-[#0a0a0f]">
                {order.shippingAddress?.fullName}
              </p>
              <p className="text-[12px] text-[#5b6270] leading-relaxed">
                {order.shippingAddress?.addressLine1}
                {order.shippingAddress?.addressLine2 && `, ${order.shippingAddress.addressLine2}`}
                <br />
                {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}
              </p>
            </div>

            {/* Email confirmation note */}
            <div className="px-6 lg:px-8 py-4 border-t border-[#e5e7eb] bg-[#ffffff] flex items-start gap-2">
              <HiMail className="w-4 h-4 text-[#1e88ff] shrink-0 mt-0.5" />
              <p className="text-[12px] text-[#0b5fd1]">
                A confirmation email has been sent. We'll let you know when your order ships.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
            <Link
              to={`/orders/${order.orderNumber}`}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full text-white font-semibold text-[13px] shadow-sm hover:shadow-md transition"
              style={{
                background: 'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)',
              }}
            >
              Track your order <HiArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/products"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#ffffff] border border-[#e5e7eb] text-[#1e88ff] font-semibold text-[13px] hover:bg-[#f2f4f8] transition"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
