import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiShoppingBag, HiChevronRight, HiArrowRight } from 'react-icons/hi';
import { useMyOrders } from '../../../hooks/useOrders';
import dayjs from 'dayjs';

const STATUS_STYLES = {
  pending: { bg: 'bg-[#2a2110]', text: 'text-[#f0b429]', dot: '#f0b429' },
  confirmed: { bg: 'bg-[#eaf3ff]', text: 'text-[#0b5fd1]', dot: '#4da3ff' },
  processing: { bg: 'bg-[#eaf3ff]', text: 'text-[#0b5fd1]', dot: '#4da3ff' },
  shipped: { bg: 'bg-[#eaf3ff]', text: 'text-[#0b5fd1]', dot: '#4da3ff' },
  delivered: { bg: 'bg-[#e7f8f0]', text: 'text-[#0b7a4e]', dot: '#0b7a4e' },
  cancelled: { bg: 'bg-[#fdeced]', text: 'text-[#e01b23]', dot: '#ff5a5a' },
  return_requested: { bg: 'bg-[#2a2110]', text: 'text-[#f0b429]', dot: '#f0b429' },
  returned: { bg: 'bg-[#ffffff]', text: 'text-[#5b6270]', dot: '#7b8493' },
  refunded: { bg: 'bg-[#ffffff]', text: 'text-[#5b6270]', dot: '#7b8493' },
};

const ACTIVE_STATUSES = new Set(['pending', 'confirmed', 'processing', 'shipped']);
const HISTORY_STATUSES = new Set([
  'delivered', 'cancelled', 'returned', 'refunded', 'return_requested',
]);

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const PAYMENT_LABELS = {
  paid: { label: 'Paid', color: 'text-[#2fd08a]', bg: 'bg-[#2fd08a]' },
  pending: { label: 'Payment pending', color: 'text-[#f0b429]', bg: 'bg-[#f0b429]' },
  failed: { label: 'Payment failed', color: 'text-[#e01b23]', bg: 'bg-[#ff5a5a]' },
  refunded: { label: 'Refunded', color: 'text-[#5b6270]', bg: 'bg-[#f2f4f8]' },
};

function OrderCard({ order }) {
  const s = STATUS_STYLES[order.orderStatus] || STATUS_STYLES.pending;
  const p = PAYMENT_LABELS[order.paymentStatus] || PAYMENT_LABELS.pending;
  return (
    <Link
      to={`/orders/${order.orderNumber}`}
      className="block bg-[#ffffff] border border-[#e5e7eb] rounded-2xl p-5 hover:border-[#d1d5db] hover:shadow-md transition group"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono font-bold text-[#0a0a0f] text-[13px]">{order.orderNumber}</span>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${s.bg} ${s.text}`}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.dot }} />
            {order.orderStatus?.replace('_', ' ')}
          </span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${p.bg} ${p.color}`}>
            {p.label}
          </span>
        </div>
        <HiChevronRight className="w-5 h-5 text-[#6b7280] group-hover:text-[#1e88ff] transition" />
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex -space-x-2 shrink-0">
            {order.items?.slice(0, 4).map((item, i) => (
              <div
                key={i}
                className="w-10 h-10 rounded-xl border-2 border-[#d1d5db] overflow-hidden"
                style={{ background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 100%)' }}
              >
                <img
                  src={item.image || 'https://placehold.co/40/f7f8fa/6b7280?text=H'}
                  className="w-full h-full object-contain p-0.5"
                  alt=""
                />
              </div>
            ))}
            {order.items?.length > 4 && (
              <div className="w-10 h-10 rounded-xl bg-[#ffffff] border-2 border-[#d1d5db] flex items-center justify-center text-[10px] font-bold text-[#1e88ff]">
                +{order.items.length - 4}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-[#0a0a0f] truncate">
              {order.items?.[0]?.name}
              {order.items?.length > 1 && (
                <span className="font-normal text-[#6b7280]"> + {order.items.length - 1} more</span>
              )}
            </p>
            <p className="text-[11px] text-[#6b7280] mt-0.5">
              {dayjs(order.createdAt).format('DD MMM YYYY · h:mm A')}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[16px] font-bold text-[#1e88ff]">{fmt(order.total)}</p>
          <p className="text-[10px] text-[#6b7280] uppercase tracking-wider">
            {order.paymentMethod}
          </p>
        </div>
      </div>
    </Link>
  );
}

function EmptyState({ title, message }) {
  return (
    <div className="text-center py-16 rounded-2xl bg-[#ffffff] border border-[#e5e7eb]">
      <div
        className="inline-flex w-16 h-16 rounded-full items-center justify-center mb-4"
        style={{
          background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
        }}
      >
        <HiShoppingBag className="w-7 h-7 text-[#1e88ff]" />
      </div>
      <p className="text-[14px] font-semibold text-[#1e88ff] mb-1">{title}</p>
      <p className="text-[12px] text-[#0b5fd1]">{message}</p>
    </div>
  );
}

export default function OrdersPage() {
  const [tab, setTab] = useState('active');
  const { data, isLoading } = useMyOrders({ sort: '-createdAt' });
  const allOrders = (data?.data || []).filter((o) => o && o._id);

  const { active, history } = useMemo(() => {
    const active = [];
    const history = [];
    for (const o of allOrders) {
      if (ACTIVE_STATUSES.has(o.orderStatus)) active.push(o);
      else if (HISTORY_STATUSES.has(o.orderStatus)) history.push(o);
      else active.push(o); // unknown status → active by default
    }
    return { active, history };
  }, [allOrders]);

  const visible = tab === 'active' ? active : history;

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#1e88ff]" />
      </div>
    );
  }

  if (allOrders.length === 0) {
    return (
      <div className="bg-[#ffffff]">
        <div className="max-w-3xl mx-auto px-4 py-20 text-center">
          <div
            className="inline-flex w-24 h-24 rounded-full items-center justify-center mb-6"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 55%, #f7f8fa 100%)',
            }}
          >
            <HiShoppingBag className="w-12 h-12 text-[#1e88ff]" />
          </div>
          <h1
            className="text-[28px] lg:text-[36px] text-[#1e88ff] mb-3"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            No orders yet
          </h1>
          <p className="text-[14px] text-[#6b7280] mb-8">
            Your purchases will appear here once you start shopping.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full text-white font-semibold text-[13px] shadow-sm hover:shadow-md transition"
            style={{ background: 'linear-gradient(135deg, #1e88ff 0%, #0b5fd1 100%)' }}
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
        style={{ background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 40%, #ffffff 100%)' }}
      >
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8 text-center">
          <h1
            className="text-[32px] lg:text-[42px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            My Orders
          </h1>
          <p className="text-[13px] text-[#0b5fd1] mt-1">
            {allOrders.length} order{allOrders.length !== 1 ? 's' : ''} placed
          </p>
        </div>
      </section>

      <div className="max-w-[1000px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex rounded-full bg-[#ffffff] p-1 border border-[#e5e7eb]">
            <button
              onClick={() => setTab('active')}
              className={`px-6 py-2.5 rounded-full text-[13px] font-semibold transition ${
                tab === 'active'
                  ? 'bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white shadow-sm'
                  : 'text-[#1e88ff] hover:bg-[#eaf3ff]'
              }`}
            >
              Active <span className="ml-1.5 opacity-80">({active.length})</span>
            </button>
            <button
              onClick={() => setTab('history')}
              className={`px-6 py-2.5 rounded-full text-[13px] font-semibold transition ${
                tab === 'history'
                  ? 'bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white shadow-sm'
                  : 'text-[#1e88ff] hover:bg-[#eaf3ff]'
              }`}
            >
              History <span className="ml-1.5 opacity-80">({history.length})</span>
            </button>
          </div>
        </div>

        {/* Cards */}
        {visible.length === 0 ? (
          tab === 'active' ? (
            <EmptyState
              title="No active orders"
              message="When you place a new order, it'll appear here while it's in progress."
            />
          ) : (
            <EmptyState
              title="No past orders"
              message="Your delivered, cancelled, and returned orders will live here."
            />
          )
        ) : (
          <div className="space-y-4">
            {visible.map((order) => (
              <OrderCard key={order._id} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
