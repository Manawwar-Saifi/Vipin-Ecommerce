import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  HiChevronLeft, HiCheck, HiTruck, HiLocationMarker, HiCreditCard,
} from 'react-icons/hi';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useMyOrder, useCancelOrder } from '../../../hooks/useOrders';
import {
  createPaymentIntentApi,
  confirmPaymentApi,
  createCODAdvanceIntentApi,
  confirmCODAdvanceApi,
} from '../../../api/paymentApi';
import { openRazorpay } from '../../../lib/razorpay';
import dayjs from 'dayjs';

const TIMELINE_ORDER = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
const TIMELINE_ICONS = {
  pending: '📝',
  confirmed: '✅',
  processing: '📦',
  shipped: '🚚',
  delivered: '🎉',
};

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function OrderDetailPage() {
  const { orderNumber } = useParams();
  const { data: order, isLoading } = useMyOrder(orderNumber);
  const cancelOrder = useCancelOrder();
  const [cancelReason, setCancelReason] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const [paying, setPaying] = useState(false);
  const qc = useQueryClient();

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-[15px] text-[#6b7280] mb-4">Order not found</p>
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[13px] font-semibold shadow hover:shadow-md transition"
        >
          View my orders
        </Link>
      </div>
    );
  }

  // Paid online orders need a refund, so customers cancel those via support
  const paidOnline = order.paymentMethod !== 'cod' && order.paymentStatus === 'paid';
  const canCancel = ['pending', 'confirmed'].includes(order.orderStatus) && !paidOnline;
  const currentStepIndex = TIMELINE_ORDER.indexOf(order.orderStatus);
  const isCancelled = ['cancelled', 'return_requested', 'returned', 'refunded'].includes(order.orderStatus);

  // Unfinished payment (Razorpay dismissed/failed, or COD advance not paid)
  const needsOnlinePayment =
    order.orderStatus === 'pending' &&
    order.paymentMethod === 'razorpay' &&
    order.paymentStatus !== 'paid';
  const needsAdvance =
    order.orderStatus === 'pending' &&
    order.paymentMethod === 'cod' &&
    order.codAdvance?.amount > 0 &&
    !order.codAdvance?.paid;

  const handleCancel = () => {
    if (!cancelReason.trim()) return;
    cancelOrder.mutate({ id: order._id, reason: cancelReason });
    setShowCancel(false);
  };

  const handlePay = async () => {
    setPaying(true);
    try {
      const prefill = {
        name: order.shippingAddress?.fullName,
        contact: order.shippingAddress?.phone,
      };
      const toConfirm = (response) => ({
        orderId: order._id,
        razorpayOrderId: response.razorpay_order_id,
        razorpayPaymentId: response.razorpay_payment_id,
        razorpaySignature: response.razorpay_signature,
      });

      if (needsAdvance) {
        const intent = (await createCODAdvanceIntentApi(order._id)).data.data;
        await openRazorpay(intent, {
          description: `COD Advance — Order ${order.orderNumber}`,
          prefill,
          onPaid: (r) => confirmCODAdvanceApi(toConfirm(r)),
        });
        toast.success('Advance paid. The balance is due on delivery.');
      } else {
        const intent = (await createPaymentIntentApi(order._id)).data.data;
        await openRazorpay(intent, {
          description: `Order ${order.orderNumber}`,
          prefill,
          onPaid: (r) => confirmPaymentApi({ ...toConfirm(r), method: 'razorpay' }),
        });
        toast.success('Payment successful');
      }
      qc.invalidateQueries({ queryKey: ['myOrder', orderNumber] });
      qc.invalidateQueries({ queryKey: ['myOrders'] });
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="bg-[#ffffff]">
      <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1 text-[12px] text-[#6b7280] hover:text-[#1e88ff] font-medium mb-6 transition"
        >
          <HiChevronLeft className="w-4 h-4" /> Back to orders
        </Link>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#1e88ff] mb-1">
              Order Number
            </p>
            <h1 className="text-[22px] lg:text-[26px] font-bold text-[#0a0a0f] font-mono">
              {order.orderNumber}
            </h1>
            <p className="text-[12px] text-[#6b7280] mt-1">
              Placed on {dayjs(order.createdAt).format('DD MMM YYYY · h:mm A')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(needsOnlinePayment || needsAdvance) && (
              <button
                type="button"
                onClick={handlePay}
                disabled={paying}
                className="px-5 py-2 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[12px] font-semibold shadow hover:shadow-md transition disabled:opacity-60"
              >
                {paying ? 'Opening payment…' : needsAdvance ? `Pay advance ${fmt(order.codAdvance.amount)}` : `Pay now ${fmt(order.total)}`}
              </button>
            )}
            {canCancel && !showCancel && (
              <button
                type="button"
                onClick={() => setShowCancel(true)}
                className="px-4 py-2 rounded-full border border-[#e5e7eb] text-[#e01b23] text-[12px] font-semibold hover:bg-[#f2f4f8] transition"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>
        {paidOnline && ['pending', 'confirmed'].includes(order.orderStatus) && (
          <p className="-mt-5 mb-6 text-[12px] text-[#6b7280]">
            Need to cancel this paid order? Please contact support so we can refund you.
          </p>
        )}

        {/* Cancel dialog */}
        {showCancel && (
          <div className="bg-[#fdeced] border border-[#e5e7eb] rounded-2xl p-5 mb-6">
            <p className="text-[13px] font-semibold text-[#e01b23] mb-3">Why are you cancelling?</p>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Enter reason..."
              className="w-full px-4 py-2.5 border border-[#e5e7eb] rounded-xl text-[13px] mb-3 focus:outline-none focus:border-[#e01b23] bg-[#ffffff]"
            />
            <div className="flex gap-2">
              <button
                onClick={handleCancel}
                disabled={cancelOrder.isPending}
                className="px-5 py-2 rounded-full bg-[#e01b23] text-white text-[12px] font-semibold hover:bg-[#b31414] transition disabled:opacity-60"
              >
                {cancelOrder.isPending ? 'Cancelling…' : 'Confirm Cancel'}
              </button>
              <button
                onClick={() => setShowCancel(false)}
                className="px-5 py-2 text-[12px] text-[#6b7280] hover:text-[#4b5563] font-semibold"
              >
                Nevermind
              </button>
            </div>
          </div>
        )}

        {/* Status Timeline */}
        {!isCancelled && (
          <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-6 mb-6 shadow-sm">
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-[#6b7280] mb-6">Order Progress</h2>
            <div className="flex items-start justify-between">
              {TIMELINE_ORDER.map((status, i) => {
                const done = i <= currentStepIndex;
                return (
                  <div key={status} className="flex items-start flex-1">
                    <div className="flex flex-col items-center flex-1">
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center text-[18px] shadow-sm transition ${
                          done
                            ? 'bg-gradient-to-br from-[#1e88ff] to-[#0b5fd1] text-white'
                            : 'bg-[#ffffff] text-[#9ca3af]'
                        }`}
                      >
                        {done ? <HiCheck className="w-5 h-5" /> : TIMELINE_ICONS[status]}
                      </div>
                      <span className={`text-[11px] mt-2 capitalize font-semibold ${
                        done ? 'text-[#1e88ff]' : 'text-[#6b7280]'
                      }`}>
                        {status}
                      </span>
                    </div>
                    {i < TIMELINE_ORDER.length - 1 && (
                      <div className={`flex-1 h-0.5 mt-[22px] mx-1 ${
                        i < currentStepIndex
                          ? 'bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1]'
                          : 'bg-[#ffffff]'
                      }`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {isCancelled && (
          <div className="rounded-2xl border border-[#e5e7eb] bg-[#5c2026] px-5 py-4 mb-6 text-[13px] text-[#e01b23]">
            <p className="font-semibold capitalize">Order {order.orderStatus.replace('_', ' ')}</p>
            {order.cancelReason && (
              <p className="text-[12px] mt-1 text-[#1e88ff]">Reason: {order.cancelReason}</p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Items */}
          <div className="lg:col-span-2 bg-[#ffffff] border border-[#e5e7eb] rounded-2xl p-6 shadow-sm">
            <h2 className="text-[15px] font-semibold text-[#0a0a0f] mb-4">
              Items ({order.items?.length})
            </h2>
            <div className="space-y-4">
              {order.items?.map((item, i) => (
                <div key={i} className="flex items-center gap-4 pb-4 border-b border-[#e5e7eb] last:border-0 last:pb-0">
                  <div
                    className="w-16 h-16 rounded-xl overflow-hidden shrink-0"
                    style={{
                      background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 100%)',
                    }}
                  >
                    <img
                      src={item.image || 'https://placehold.co/64/f7f8fa/6b7280?text=H'}
                      alt=""
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[13px] text-[#0a0a0f] line-clamp-1">{item.name}</p>
                    {item.sku && (
                      <p className="text-[10px] text-[#6b7280] font-mono">SKU: {item.sku}</p>
                    )}
                    <p className="text-[11px] text-[#6b7280] mt-0.5">
                      Qty {item.quantity} × {fmt(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-bold text-[14px] text-[#0a0a0f]">{fmt(item.totalPrice)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Price breakdown */}
            <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-6 shadow-sm">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#6b7280] mb-4 flex items-center gap-1.5">
                <HiCreditCard className="w-4 h-4 text-[#1e88ff]" /> Price Breakdown
              </h3>
              <div className="space-y-2.5 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Subtotal</span>
                  <span className="font-semibold">{fmt(order.subtotal)}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-[#2fd08a] font-semibold">
                    <span>Discount {order.coupon?.code && `(${order.coupon.code})`}</span>
                    <span>−{fmt(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Shipping</span>
                  <span>{fmt(order.shippingCost)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Tax ({order.taxRate || 0}%)</span>
                  <span>{fmt(order.taxAmount)}</span>
                </div>
                <div className="border-t border-[#e5e7eb] pt-3 mt-2 flex justify-between items-baseline">
                  <span className="font-semibold text-[14px]">Total</span>
                  <span className="text-[20px] font-bold text-[#1e88ff]">{fmt(order.total)}</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-[#e5e7eb] text-[12px]">
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Payment</span>
                  <span className="uppercase font-semibold text-[#4b5563]">{order.paymentMethod}</span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[#6b7280]">Status</span>
                  <span className={`capitalize font-semibold ${
                    order.paymentStatus === 'paid' ? 'text-[#2fd08a]' : 'text-[#f0b429]'
                  }`}>
                    {order.paymentStatus}
                  </span>
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-6 shadow-sm">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#6b7280] mb-3 flex items-center gap-1.5">
                <HiLocationMarker className="w-4 h-4 text-[#1e88ff]" /> Shipping Address
              </h3>
              <div className="text-[12px] text-[#5b6270] space-y-0.5 leading-relaxed">
                <p className="font-semibold text-[13px] text-[#0a0a0f]">{order.shippingAddress?.fullName}</p>
                <p>{order.shippingAddress?.addressLine1}</p>
                {order.shippingAddress?.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
                <p>
                  {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}
                </p>
                <p>{order.shippingAddress?.country}</p>
                <p className="pt-2 text-[11px]">📞 {order.shippingAddress?.phone}</p>
              </div>
              {order.trackingNumber && (
                <div className="mt-4 pt-4 border-t border-[#e5e7eb] text-[12px]">
                  <p className="text-[11px] font-semibold text-[#6b7280] flex items-center gap-1">
                    <HiTruck className="w-3.5 h-3.5" /> Tracking
                  </p>
                  <p className="font-mono font-semibold text-[#0a0a0f] mt-1">{order.trackingNumber}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
