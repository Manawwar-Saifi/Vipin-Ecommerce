import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box, Paper, Typography, Button, Chip, Divider, IconButton,
  Avatar, Select, MenuItem, FormControl, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Print as PrintIcon,
  LocalShipping as ShipIcon,
  Payment as PaymentIcon,
  Person as CustomerIcon,
  LocationOn as AddressIcon,
  Edit as EditIcon,
  CheckCircle as CheckIcon,
  Undo as RefundIcon,
} from '@mui/icons-material';
import { useState } from 'react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import * as adminApi from '../../../api/adminApi';
import ConfirmDialog from '../../../components/ConfirmDialog';
import useAuthStore from '../../../store/authStore';
import { can } from '../../../lib/permissions';

const STATUS_STYLES = {
  pending: { bg: '#2a2110', color: '#b45309', dot: '#f0b429' },
  confirmed: { bg: '#eaf3ff', color: '#0b5fd1', dot: '#4da3ff' },
  processing: { bg: '#eaf3ff', color: '#0b5fd1', dot: '#4da3ff' },
  shipped: { bg: '#eaf3ff', color: '#0b5fd1', dot: '#4da3ff' },
  delivered: { bg: '#e7f8f0', color: '#0b7a4e', dot: '#2fd08a' },
  cancelled: { bg: '#fdeced', color: '#c01821', dot: '#ff5a5a' },
  return_requested: { bg: '#2a2110', color: '#b45309', dot: '#f0b429' },
  returned: { bg: '#f2f4f8', color: '#5b6270', dot: '#7b8493' },
  refunded: { bg: '#f2f4f8', color: '#5b6270', dot: '#7b8493' },
};

const PAYMENT_STYLES = {
  paid: { bg: '#e7f8f0', color: '#0b7a4e', label: 'Paid' },
  pending: { bg: '#2a2110', color: '#b45309', label: 'Payment pending' },
  failed: { bg: '#fdeced', color: '#c01821', label: 'Payment failed' },
  partially_refunded: { bg: '#fff4e5', color: '#b45309', label: 'Partly refunded' },
  refunded: { bg: '#f2f4f8', color: '#5b6270', label: 'Refunded' },
};

const REFUND_STATUS_STYLES = {
  processed: { bg: '#e7f8f0', color: '#0b7a4e', label: 'Refunded' },
  pending: { bg: '#fff4e5', color: '#b45309', label: 'In progress' },
  failed: { bg: '#fdeced', color: '#c01821', label: 'Failed' },
};

const REFUND_SOURCES = {
  cancellation: 'Order cancelled',
  return: 'Return completed',
  late_payment: 'Paid after cancellation',
  manual: 'Manual refund',
};

/**
 * What can still go back through Razorpay/Stripe for this order — mirrors
 * gatewayPaymentOf / refundableAmount in backend refund.service.js. The
 * backend re-checks it; this only decides whether to offer the button.
 */
function refundInfo(order) {
  const settled = ['paid', 'partially_refunded', 'refunded'];
  let provider = null;
  let paid = 0;
  if (['razorpay', 'stripe'].includes(order.paymentMethod) && order.paymentId && settled.includes(order.paymentStatus)) {
    provider = order.paymentMethod;
    paid = order.total;
  } else if (order.paymentMethod === 'cod' && order.codAdvance?.paid && order.codAdvance.paymentId) {
    provider = 'razorpay';
    paid = order.codAdvance.amount;
  }
  const claimedPaise = (order.refunds || [])
    .filter((r) => r.status !== 'failed')
    .reduce((sum, r) => sum + (r.amountPaise || 0), 0);
  const leftPaise = Math.max(0, Math.round(paid * 100) - claimedPaise);
  return { provider, left: leftPaise / 100 };
}

const NEXT_STATUSES = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['return_requested'],
};

function StatusBadge({ status, type = 'order' }) {
  const styles = type === 'payment' ? PAYMENT_STYLES : STATUS_STYLES;
  const s = styles[status] || styles.pending;
  return (
    <Box sx={{
      display: 'inline-flex', alignItems: 'center', gap: 0.6,
      px: 1, py: 0.4, borderRadius: 10, bgcolor: s.bg,
    }}>
      {type === 'order' && <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: s.dot }} />}
      <Typography sx={{ fontSize: '12px', fontWeight: 500, color: s.color, textTransform: 'capitalize' }}>
        {s.label || status?.replace('_', ' ')}
      </Typography>
    </Box>
  );
}

function SectionCard({ title, icon: Icon, action, children }) {
  return (
    <Paper sx={{ mb: 2 }}>
      <Box sx={{ px: 2.5, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e5e7eb' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {Icon && <Icon sx={{ fontSize: 16, color: '#5b6270' }} />}
          <Typography sx={{ fontSize: '13px', fontWeight: 600 }}>{title}</Typography>
        </Box>
        {action}
      </Box>
      <Box sx={{ p: 2.5 }}>{children}</Box>
    </Paper>
  );
}

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [pendingStatus, setPendingStatus] = useState(null);
  const [tracking, setTracking] = useState({ trackingNumber: '', trackingUrl: '' });
  const [refundForm, setRefundForm] = useState(null); // { amount, reason } while the dialog is open
  const user = useAuthStore((s) => s.user);

  const { data: order, isLoading } = useQuery({
    queryKey: ['admin', 'order', id],
    queryFn: () => adminApi.getOrderApi(id).then((r) => r.data.data),
  });

  const updateStatus = useMutation({
    // Cancelling goes through the same endpoint; the backend runs the full
    // cancel flow (stock + coupon release, refund flag).
    mutationFn: ({ status, trackingNumber, trackingUrl }) =>
      adminApi.updateOrderStatusApi(id, {
        status,
        ...(trackingNumber && { trackingNumber: trackingNumber.trim() }),
        ...(trackingUrl && { trackingUrl: trackingUrl.trim() }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'order', id] });
      qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
      toast.success('Status updated');
      setPendingStatus(null);
      setTracking({ trackingNumber: '', trackingUrl: '' });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const refund = useMutation({
    mutationFn: ({ amount, reason }) =>
      adminApi.refundOrderApi(id, { amount: Number(amount), reason: reason.trim() }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'order', id] });
      qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
      // A gateway failure still comes back as 200 — the entry shows the error
      if (res.data?.data?.refund?.status === 'failed') toast.error(res.data.message);
      else toast.success(res.data?.message || 'Refund sent');
      setRefundForm(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Refund failed'),
  });

  if (isLoading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography sx={{ fontSize: '13px', color: '#6b7280' }}>Loading order...</Typography>
      </Box>
    );
  }

  if (!order) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography sx={{ fontSize: '14px' }}>Order not found</Typography>
      </Box>
    );
  }

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
  const handlePrint = () => window.print();
  const nextStatuses = NEXT_STATUSES[order.orderStatus] || [];
  const refundable = refundInfo(order);
  // Refunds use the same permission as cancelling (backend: order:delete)
  const canRefund = can(user, 'order:delete') && refundable.left > 0;
  const refunds = order.refunds || [];
  const openRefund = (amount = refundable.left, reason = '') =>
    setRefundForm({ amount: String(Math.min(amount, refundable.left)), reason });
  const refundAmountValue = Number(refundForm?.amount);
  const refundFormValid = refundForm
    && refundAmountValue > 0
    && refundAmountValue <= refundable.left
    && refundForm.reason.trim().length >= 3;

  return (
    <>
    <Box className="no-print">
      {/* Header */}
      <Box sx={{ mb: 2 }}>
        <Button
          startIcon={<BackIcon sx={{ fontSize: 16 }} />}
          onClick={() => navigate('/admin/orders')}
          sx={{ fontSize: '12px', color: '#5b6270', mb: 1 }}
        >
          Orders
        </Button>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography sx={{ fontSize: '1.25rem', fontWeight: 600 }}>{order.orderNumber}</Typography>
            <StatusBadge status={order.orderStatus} type="order" />
            <StatusBadge status={order.paymentStatus} type="payment" />
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined" size="small" startIcon={<PrintIcon sx={{ fontSize: 14 }} />}
              onClick={handlePrint}
              sx={{ fontSize: '12px', py: 0.5 }}
            >
              Print
            </Button>
            {nextStatuses.length > 0 && (
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <Select
                  value=""
                  displayEmpty
                  onChange={(e) => setPendingStatus(e.target.value)}
                  sx={{ fontSize: '12px', '& .MuiSelect-select': { py: 0.7 } }}
                >
                  <MenuItem value="" disabled sx={{ fontSize: '12px' }}>
                    Update status
                  </MenuItem>
                  {nextStatuses.map((s) => (
                    <MenuItem key={s} value={s} sx={{ fontSize: '12px', textTransform: 'capitalize' }}>
                      Mark as {s.replace('_', ' ')}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </Box>
        </Box>
        <Typography sx={{ fontSize: '12px', color: '#6b7280', mt: 0.5 }}>
          {dayjs(order.createdAt).format('MMM D, YYYY [at] h:mm A')}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', gap: 2.5, flexDirection: { xs: 'column', lg: 'row' } }}>
        {/* ── Main Column ───────────────────────────────────── */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {/* Items Card */}
          <SectionCard title={`Items (${order.items?.length || 0})`} icon={ShipIcon}>
            <Box sx={{ '& > div + div': { borderTop: '1px solid #e5e7eb', pt: 1.5, mt: 1.5 } }}>
              {order.items?.map((item, i) => (
                <Box key={i} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                  <Box sx={{
                    width: 48, height: 48, borderRadius: 1,
                    border: '1px solid #e5e7eb', overflow: 'hidden', flexShrink: 0,
                  }}>
                    <img src={item.image || 'https://placehold.co/48/f7f8fa/6b7280'}
                      alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: '13px', fontWeight: 500 }}>{item.name}</Typography>
                    {item.sku && (
                      <Typography sx={{ fontSize: '11px', color: '#6b7280', fontFamily: 'monospace' }}>
                        SKU: {item.sku}
                      </Typography>
                    )}
                    <Typography sx={{ fontSize: '11px', color: '#5b6270', mt: 0.3 }}>
                      {fmt(item.unitPrice)} × {item.quantity}
                    </Typography>
                  </Box>
                  <Typography sx={{ fontSize: '13px', fontWeight: 600 }}>{fmt(item.totalPrice)}</Typography>
                </Box>
              ))}
            </Box>
          </SectionCard>

          {/* Payment Summary */}
          <SectionCard title="Payment summary" icon={PaymentIcon}>
            <Box sx={{ '& > div': { display: 'flex', justifyContent: 'space-between', py: 0.6, fontSize: '13px' } }}>
              <Box>
                <Typography sx={{ fontSize: '13px', color: '#5b6270' }}>Subtotal ({order.items?.length} items)</Typography>
                <Typography sx={{ fontSize: '13px' }}>{fmt(order.subtotal)}</Typography>
              </Box>
              {order.discount > 0 && (
                <Box>
                  <Typography sx={{ fontSize: '13px', color: '#0b7a4e' }}>
                    Discount {order.coupon?.code && `(${order.coupon.code})`}
                  </Typography>
                  <Typography sx={{ fontSize: '13px', color: '#0b7a4e' }}>−{fmt(order.discount)}</Typography>
                </Box>
              )}
              <Box>
                <Typography sx={{ fontSize: '13px', color: '#5b6270' }}>
                  Shipping {order.shippingMethod && `(${order.shippingMethod})`}
                </Typography>
                <Typography sx={{ fontSize: '13px' }}>{fmt(order.shippingCost)}</Typography>
              </Box>
              <Box>
                <Typography sx={{ fontSize: '13px', color: '#5b6270' }}>Tax ({order.taxRate || 0}%)</Typography>
                <Typography sx={{ fontSize: '13px' }}>{fmt(order.taxAmount)}</Typography>
              </Box>
              <Divider sx={{ my: 0.5 }} />
              <Box>
                <Typography sx={{ fontSize: '14px', fontWeight: 700 }}>Total</Typography>
                <Typography sx={{ fontSize: '14px', fontWeight: 700 }}>{fmt(order.total)}</Typography>
              </Box>
            </Box>
            <Box sx={{ mt: 1.5, pt: 1.5, borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography sx={{ fontSize: '11px', color: '#5b6270', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                  Payment Method
                </Typography>
                <Typography sx={{ fontSize: '13px', fontWeight: 500, textTransform: 'uppercase', mt: 0.3 }}>
                  {order.paymentMethod}
                </Typography>
              </Box>
              <StatusBadge status={order.paymentStatus} type="payment" />
            </Box>
            {order.refundAmount > 0 && (
              <Box sx={{ mt: 1, display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontSize: '13px', color: '#5b6270' }}>Refunded</Typography>
                <Typography sx={{ fontSize: '13px', fontWeight: 600 }}>−{fmt(order.refundAmount)}</Typography>
              </Box>
            )}
          </SectionCard>

          {/* Refunds */}
          {(refunds.length > 0 || canRefund) && (
            <SectionCard
              title="Refunds"
              icon={RefundIcon}
              action={canRefund && (
                <Button size="small" variant="outlined" onClick={() => openRefund()}
                  sx={{ fontSize: '12px', py: 0.3 }}>
                  Refund
                </Button>
              )}
            >
              {refunds.length === 0 ? (
                <Typography sx={{ fontSize: '12px', color: '#6b7280' }}>
                  No refunds yet. Up to {fmt(refundable.left)} can go back to the customer
                  through {refundable.provider === 'stripe' ? 'Stripe' : 'Razorpay'}.
                </Typography>
              ) : (
                <Box sx={{ '& > div + div': { borderTop: '1px solid #e5e7eb', pt: 1.5, mt: 1.5 } }}>
                  {refunds.map((r) => {
                    const s = REFUND_STATUS_STYLES[r.status] || REFUND_STATUS_STYLES.pending;
                    return (
                      <Box key={r.key}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography sx={{ fontSize: '13px', fontWeight: 600 }}>{fmt(r.amount)}</Typography>
                            <Box sx={{ px: 1, py: 0.2, borderRadius: 10, bgcolor: s.bg }}>
                              <Typography sx={{ fontSize: '11px', fontWeight: 500, color: s.color }}>{s.label}</Typography>
                            </Box>
                          </Box>
                          {r.status === 'failed' && canRefund && (
                            <Button size="small" onClick={() => openRefund(r.amount, r.reason || '')}
                              sx={{ fontSize: '11px', py: 0.2 }}>
                              Retry
                            </Button>
                          )}
                        </Box>
                        <Typography sx={{ fontSize: '11px', color: '#6b7280', mt: 0.3 }}>
                          {REFUND_SOURCES[r.source] || r.source}
                          {r.target === 'cod_advance' && ' · COD advance'}
                          {' · '}{r.provider === 'stripe' ? 'Stripe' : 'Razorpay'}
                          {' · '}{dayjs(r.createdAt).format('MMM D, YYYY h:mm A')}
                        </Typography>
                        {r.reason && (
                          <Typography sx={{ fontSize: '12px', color: '#5b6270', mt: 0.3 }}>{r.reason}</Typography>
                        )}
                        {r.gatewayRefundId && (
                          <Typography sx={{ fontSize: '11px', color: '#6b7280', fontFamily: 'monospace', mt: 0.3 }}>
                            {r.gatewayRefundId}
                          </Typography>
                        )}
                        {r.status === 'failed' && r.error && (
                          <Typography sx={{ fontSize: '12px', color: '#c01821', mt: 0.3 }}>{r.error}</Typography>
                        )}
                      </Box>
                    );
                  })}
                </Box>
              )}
            </SectionCard>
          )}

          {/* Status Timeline */}
          <SectionCard title="Order timeline" icon={CheckIcon}>
            <Box>
              {order.statusHistory?.length > 0 ? order.statusHistory.map((entry, i) => (
                <Box key={i} sx={{ display: 'flex', gap: 1.5, mb: 1.5, '&:last-child': { mb: 0 } }}>
                  <Box sx={{
                    width: 24, height: 24, borderRadius: '50%',
                    bgcolor: '#f7f8fa', color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <CheckIcon sx={{ fontSize: 14 }} />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontSize: '13px', fontWeight: 500, textTransform: 'capitalize' }}>
                      {entry.status?.replace('_', ' ')}
                    </Typography>
                    <Typography sx={{ fontSize: '11px', color: '#6b7280' }}>
                      {dayjs(entry.timestamp).format('MMM D, YYYY [at] h:mm A')}
                    </Typography>
                    {entry.note && (
                      <Typography sx={{ fontSize: '12px', color: '#5b6270', mt: 0.3 }}>
                        {entry.note}
                      </Typography>
                    )}
                  </Box>
                </Box>
              )) : (
                <Typography sx={{ fontSize: '12px', color: '#6b7280' }}>No timeline events yet</Typography>
              )}
            </Box>
          </SectionCard>
        </Box>

        {/* ── Sidebar ───────────────────────────────────────── */}
        <Box sx={{ width: { xs: '100%', lg: 300 }, flexShrink: 0 }}>
          {/* Customer */}
          <SectionCard title="Customer" icon={CustomerIcon}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: '#f7f8fa', fontSize: '12px' }}>
                {order.user?.firstName?.[0]}{order.user?.lastName?.[0]}
              </Avatar>
              <Box>
                <Typography sx={{ fontSize: '13px', fontWeight: 500 }}>
                  {order.user?.firstName} {order.user?.lastName}
                </Typography>
                <Typography sx={{ fontSize: '11px', color: '#6b7280' }}>
                  {order.user?.email}
                </Typography>
              </Box>
            </Box>
            {order.user?.phone && (
              <Typography sx={{ fontSize: '12px', color: '#5b6270', mt: 1 }}>
                📞 {order.user.phone}
              </Typography>
            )}
          </SectionCard>

          {/* Shipping Address */}
          <SectionCard title="Shipping address" icon={AddressIcon}>
            <Box sx={{ fontSize: '12px', color: '#0a0a0f', lineHeight: 1.6 }}>
              <Typography sx={{ fontSize: '13px', fontWeight: 500 }}>{order.shippingAddress?.fullName}</Typography>
              <Typography sx={{ fontSize: '12px', color: '#5b6270' }}>{order.shippingAddress?.phone}</Typography>
              <Typography sx={{ fontSize: '12px', color: '#5b6270', mt: 0.5 }}>
                {order.shippingAddress?.addressLine1}
                {order.shippingAddress?.addressLine2 && <><br />{order.shippingAddress.addressLine2}</>}
                <br />
                {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}
                <br />
                {order.shippingAddress?.country}
              </Typography>
            </Box>
          </SectionCard>

          {/* Billing Address */}
          {order.billingAddress && JSON.stringify(order.billingAddress) !== JSON.stringify(order.shippingAddress) && (
            <SectionCard title="Billing address">
              <Box sx={{ fontSize: '12px', color: '#0a0a0f', lineHeight: 1.6 }}>
                <Typography sx={{ fontSize: '13px', fontWeight: 500 }}>{order.billingAddress.fullName}</Typography>
                <Typography sx={{ fontSize: '12px', color: '#5b6270', mt: 0.5 }}>
                  {order.billingAddress.addressLine1}<br />
                  {order.billingAddress.city}, {order.billingAddress.state} {order.billingAddress.postalCode}
                </Typography>
              </Box>
            </SectionCard>
          )}

          {/* Tracking */}
          {order.trackingNumber && (
            <SectionCard title="Shipping" icon={ShipIcon}>
              <Typography sx={{ fontSize: '12px', color: '#5b6270' }}>Tracking number</Typography>
              <Typography sx={{ fontSize: '13px', fontFamily: 'monospace', fontWeight: 500 }}>
                {order.trackingNumber}
              </Typography>
              {order.estimatedDelivery && (
                <Typography sx={{ fontSize: '11px', color: '#6b7280', mt: 1 }}>
                  Est. delivery: {dayjs(order.estimatedDelivery).format('MMM D, YYYY')}
                </Typography>
              )}
            </SectionCard>
          )}

          {/* Customer note */}
          {order.customerNote && (
            <SectionCard title="Customer note">
              <Typography sx={{ fontSize: '12px', color: '#0a0a0f', fontStyle: 'italic' }}>
                "{order.customerNote}"
              </Typography>
            </SectionCard>
          )}
        </Box>
      </Box>

      <ConfirmDialog
        open={!!pendingStatus}
        title={pendingStatus === 'cancelled' ? 'Cancel order?' : 'Update order status?'}
        message={
          pendingStatus === 'cancelled'
            ? `Order ${order.orderNumber} will be cancelled and stock will be restored. This cannot be undone.`
            : pendingStatus === 'shipped'
              ? (
                <Box>
                  <Typography sx={{ fontSize: '13px', mb: 2 }}>
                    Mark order {order.orderNumber} as shipped? The customer is emailed the tracking details.
                  </Typography>
                  <TextField fullWidth size="small" label="Tracking number" sx={{ mb: 1.5 }}
                    value={tracking.trackingNumber}
                    onChange={(e) => setTracking((t) => ({ ...t, trackingNumber: e.target.value }))} />
                  <TextField fullWidth size="small" label="Tracking URL (optional)"
                    value={tracking.trackingUrl}
                    onChange={(e) => setTracking((t) => ({ ...t, trackingUrl: e.target.value }))} />
                </Box>
              )
              : `Mark order ${order.orderNumber} as ${pendingStatus?.replace('_', ' ')}?`
        }
        confirmLabel={pendingStatus === 'cancelled' ? 'Cancel order' : 'Update'}
        destructive={pendingStatus === 'cancelled'}
        loading={updateStatus.isPending}
        onConfirm={() => updateStatus.mutate({ status: pendingStatus, ...tracking })}
        onClose={() => setPendingStatus(null)}
      />

      <Dialog open={!!refundForm} onClose={() => !refund.isPending && setRefundForm(null)} maxWidth="xs" fullWidth
        slotProps={{ paper: { sx: { borderRadius: 2 } } }}>
        <DialogTitle sx={{ fontSize: '15px', fontWeight: 600, pb: 1 }}>Refund order {order.orderNumber}</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: '13px', color: '#5b6270', mb: 2 }}>
            The money goes back to the customer&apos;s original payment method through{' '}
            {refundable.provider === 'stripe' ? 'Stripe' : 'Razorpay'}. Up to {fmt(refundable.left)} can be refunded.
          </Typography>
          <TextField fullWidth size="small" type="number" label="Amount (₹)" sx={{ mb: 1.5 }}
            value={refundForm?.amount ?? ''}
            onChange={(e) => setRefundForm((f) => ({ ...f, amount: e.target.value }))}
            error={!!refundForm?.amount && (refundAmountValue <= 0 || refundAmountValue > refundable.left)}
            helperText={refundAmountValue > refundable.left ? `At most ${fmt(refundable.left)}` : ' '}
            slotProps={{ htmlInput: { min: 0, max: refundable.left, step: '0.01' } }} />
          <TextField fullWidth size="small" label="Reason" multiline minRows={2}
            value={refundForm?.reason ?? ''}
            onChange={(e) => setRefundForm((f) => ({ ...f, reason: e.target.value }))}
            helperText="Saved on the order and sent to the gateway"
            slotProps={{ htmlInput: { maxLength: 300 } }} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setRefundForm(null)} disabled={refund.isPending} sx={{ fontSize: '13px' }}>
            Cancel
          </Button>
          <Button variant="contained" color="error" disabled={!refundFormValid || refund.isPending}
            onClick={() => refund.mutate(refundForm)} sx={{ fontSize: '13px' }}>
            {refund.isPending ? 'Refunding…' : `Refund ${fmt(refundAmountValue || 0)}`}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>

    {/* ── PRINT-ONLY INVOICE ─────────────────────────────────────── */}
    <div className="print-only" style={{ color: '#000', fontFamily: 'Inter, sans-serif' }}>
      {/* Letterhead */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: 12, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>BUDSWISER</div>
          <div style={{ fontSize: 10, color: '#555', marginTop: 2 }}>Premium online store</div>
          <div style={{ fontSize: 9, color: '#666', marginTop: 6, lineHeight: 1.5 }}>
            BudsWiser Pvt. Ltd.<br />
            123 Commerce Street, Mumbai 400001<br />
            Maharashtra, India<br />
            support@budswiser.com · +91 98765 43210
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 16, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Invoice</div>
          <div style={{ fontSize: 11, marginTop: 4 }}><strong>{order.orderNumber}</strong></div>
          <div style={{ fontSize: 10, color: '#555' }}>Date: {dayjs(order.createdAt).format('DD MMM YYYY')}</div>
          <div style={{ fontSize: 10, color: '#555', marginTop: 2 }}>Status: <strong style={{ textTransform: 'capitalize' }}>{order.orderStatus?.replace('_', ' ')}</strong></div>
          <div style={{ fontSize: 10, color: '#555' }}>Payment: <strong style={{ textTransform: 'capitalize' }}>{order.paymentStatus}</strong></div>
        </div>
      </div>

      {/* Bill To / Ship To */}
      <div style={{ display: 'flex', gap: 24, marginBottom: 16 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#666', marginBottom: 4 }}>Bill To</div>
          <div style={{ fontSize: 11, fontWeight: 600 }}>
            {order.user?.firstName} {order.user?.lastName}
          </div>
          <div style={{ fontSize: 10, color: '#444' }}>{order.user?.email}</div>
          {order.user?.phone && <div style={{ fontSize: 10, color: '#444' }}>{order.user.phone}</div>}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#666', marginBottom: 4 }}>Ship To</div>
          <div style={{ fontSize: 11, fontWeight: 600 }}>{order.shippingAddress?.fullName}</div>
          <div style={{ fontSize: 10, color: '#444', lineHeight: 1.5 }}>
            {order.shippingAddress?.addressLine1}
            {order.shippingAddress?.addressLine2 && <>, {order.shippingAddress.addressLine2}</>}<br />
            {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}<br />
            {order.shippingAddress?.country}
            {order.shippingAddress?.phone && <><br />{order.shippingAddress.phone}</>}
          </div>
        </div>
      </div>

      {/* Items table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 12, fontSize: 10 }}>
        <thead>
          <tr style={{ borderBottom: '1.5px solid #000' }}>
            <th style={{ textAlign: 'left', padding: '6px 4px', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.05em' }}>#</th>
            <th style={{ textAlign: 'left', padding: '6px 4px', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Item</th>
            <th style={{ textAlign: 'left', padding: '6px 4px', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.05em' }}>SKU</th>
            <th style={{ textAlign: 'right', padding: '6px 4px', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Qty</th>
            <th style={{ textAlign: 'right', padding: '6px 4px', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Price</th>
            <th style={{ textAlign: 'right', padding: '6px 4px', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {order.items?.map((item, i) => (
            <tr key={i} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '6px 4px', verticalAlign: 'top' }}>{i + 1}</td>
              <td style={{ padding: '6px 4px', verticalAlign: 'top' }}>{item.name}</td>
              <td style={{ padding: '6px 4px', verticalAlign: 'top', fontFamily: 'monospace', fontSize: 9 }}>{item.sku || '—'}</td>
              <td style={{ padding: '6px 4px', verticalAlign: 'top', textAlign: 'right' }}>{item.quantity}</td>
              <td style={{ padding: '6px 4px', verticalAlign: 'top', textAlign: 'right' }}>{fmt(item.unitPrice)}</td>
              <td style={{ padding: '6px 4px', verticalAlign: 'top', textAlign: 'right', fontWeight: 600 }}>{fmt(item.totalPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <table style={{ fontSize: 10, minWidth: 240 }}>
          <tbody>
            <tr>
              <td style={{ padding: '3px 8px', color: '#555' }}>Subtotal</td>
              <td style={{ padding: '3px 8px', textAlign: 'right' }}>{fmt(order.subtotal)}</td>
            </tr>
            {order.discount > 0 && (
              <tr>
                <td style={{ padding: '3px 8px', color: '#555' }}>
                  Discount {order.coupon?.code && `(${order.coupon.code})`}
                </td>
                <td style={{ padding: '3px 8px', textAlign: 'right' }}>−{fmt(order.discount)}</td>
              </tr>
            )}
            <tr>
              <td style={{ padding: '3px 8px', color: '#555' }}>Shipping</td>
              <td style={{ padding: '3px 8px', textAlign: 'right' }}>{fmt(order.shippingCost)}</td>
            </tr>
            <tr>
              <td style={{ padding: '3px 8px', color: '#555' }}>Tax ({order.taxRate || 0}%)</td>
              <td style={{ padding: '3px 8px', textAlign: 'right' }}>{fmt(order.taxAmount)}</td>
            </tr>
            <tr style={{ borderTop: '1.5px solid #000' }}>
              <td style={{ padding: '6px 8px', fontWeight: 700, fontSize: 12 }}>Total</td>
              <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700, fontSize: 12 }}>{fmt(order.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Payment + footer */}
      <div style={{ marginTop: 16, paddingTop: 10, borderTop: '1px solid #ddd', fontSize: 10, color: '#444' }}>
        <div><strong>Payment method:</strong> {order.paymentMethod?.toUpperCase()}</div>
        {order.trackingNumber && (
          <div style={{ marginTop: 2 }}><strong>Tracking:</strong> <span style={{ fontFamily: 'monospace' }}>{order.trackingNumber}</span></div>
        )}
      </div>
      <div style={{ marginTop: 24, textAlign: 'center', fontSize: 9, color: '#888' }}>
        Thank you for shopping with BudsWiser. For any queries, contact support@budswiser.com
      </div>
    </div>
    </>
  );
}
