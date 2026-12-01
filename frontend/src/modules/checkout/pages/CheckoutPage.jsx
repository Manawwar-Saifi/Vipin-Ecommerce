import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  HiCheck, HiLocationMarker, HiCreditCard, HiClipboardCheck,
  HiUser, HiMail, HiPhone, HiLockClosed,
} from 'react-icons/hi';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadStripe } from '@stripe/stripe-js';
import { useCart } from '../../../hooks/useCart';
import { useAddresses } from '../../../hooks/useUser';
import { usePlaceOrder } from '../../../hooks/useOrders';
import { validateCouponApi } from '../../../api/couponApi';
import { getShippingMethodsApi } from '../../../api/shippingApi';
import {
  createPaymentIntentApi,
  confirmPaymentApi,
  createCODAdvanceIntentApi,
  confirmCODAdvanceApi,
} from '../../../api/paymentApi';
import { mergeCartApi } from '../../../api/cartApi';
import api from '../../../api/axios';
import Button from '../../../components/Button';
import useAuthStore from '../../../store/authStore';
import useGuestCartStore from '../../../store/guestCartStore';
import toast from 'react-hot-toast';

const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';
let stripePromise = null;
const getStripe = () => {
  if (!stripePromise && STRIPE_PUBLISHABLE_KEY) {
    stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);
  }
  return stripePromise;
};

const AUTH_STEPS = ['Address', 'Shipping & Payment', 'Review'];
const GUEST_STEPS = ['Your Info', 'Shipping & Payment', 'Review'];

const FIELD = 'w-full border border-[#e5e7eb] rounded-xl px-4 py-3 text-[13px] focus:border-[#1e88ff] focus:ring-2 focus:ring-[#1e88ff]/10 focus:outline-none';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { isAuthenticated } = useAuthStore();
  const authRegister = useAuthStore((s) => s.register);
  const guestCart = useGuestCartStore();
  const { data: cart } = useCart();
  const { data: addresses = [] } = useAddresses();
  const { data: shippingMethods = [] } = useQuery({
    queryKey: ['shippingMethods'],
    queryFn: () => getShippingMethodsApi().then((r) => r.data.data),
  });
  const placeOrder = usePlaceOrder();
  const [payProcessing, setPayProcessing] = useState(false);

  const STEPS = isAuthenticated ? AUTH_STEPS : GUEST_STEPS;

  const [step, setStep] = useState(0);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [couponCode, setCouponCode] = useState('');
  const [couponResult, setCouponResult] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [note, setNote] = useState('');

  // Guest-only info
  const [guestInfo, setGuestInfo] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    password: '', confirmPassword: '',
    addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', country: 'India',
  });
  const [guestErrors, setGuestErrors] = useState({});
  const [guestSubmitting, setGuestSubmitting] = useState(false);

  const items = cart?.items || [];
  const subtotal = cart?.totalPrice || 0;
  const discount = couponResult?.discountAmount || 0;

  // Auto-select default address (authenticated only)
  if (isAuthenticated && !selectedAddress && addresses.length > 0) {
    const def = addresses.find((a) => a.isDefault) || addresses[0];
    setSelectedAddress(def);
  }

  // ── Coupon ────────────────────────────────────────────────────────────────
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const { data } = await validateCouponApi(couponCode);
      setCouponResult(data.data);
      toast.success(`Coupon applied! ₹${data.data.discountAmount} off`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid coupon');
      setCouponResult(null);
    } finally {
      setCouponLoading(false);
    }
  };

  const goToOrder = (orderNumber) => {
    qc.invalidateQueries({ queryKey: ['cart'] });
    qc.invalidateQueries({ queryKey: ['myOrders'] });
    navigate(`/thank-you/${orderNumber}`, { replace: true });
  };

  // ── Payment helpers ────────────────────────────────────────────────────────
  const getShippingAddr = () =>
    isAuthenticated
      ? {
          fullName: selectedAddress.fullName,
          phone: selectedAddress.phone,
          addressLine1: selectedAddress.addressLine1,
          addressLine2: selectedAddress.addressLine2 || '',
          city: selectedAddress.city,
          state: selectedAddress.state,
          postalCode: selectedAddress.postalCode,
          country: selectedAddress.country,
        }
      : {
          fullName: `${guestInfo.firstName} ${guestInfo.lastName}`.trim(),
          phone: guestInfo.phone,
          addressLine1: guestInfo.addressLine1,
          addressLine2: guestInfo.addressLine2 || '',
          city: guestInfo.city,
          state: guestInfo.state,
          postalCode: guestInfo.postalCode,
          country: guestInfo.country,
        };

  const payWithRazorpay = (order, intent) =>
    new Promise((resolve, reject) => {
      if (typeof window.Razorpay === 'undefined') {
        return reject(new Error('Razorpay SDK failed to load'));
      }
      const addr = getShippingAddr();
      const rzp = new window.Razorpay({
        key: intent.keyId,
        amount: intent.amount,
        currency: intent.currency,
        order_id: intent.rzpOrderId,
        name: 'BudsWiser',
        description: `Order ${intent.orderNumber}`,
        prefill: { name: addr.fullName, contact: addr.phone },
        theme: { color: '#1e88ff' },
        handler: async (response) => {
          try {
            await confirmPaymentApi({
              orderId: order._id,
              method: 'razorpay',
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            resolve();
          } catch (err) { reject(err); }
        },
        modal: { ondismiss: () => reject(new Error('Payment cancelled')) },
      });
      rzp.open();
    });

  const payWithStripe = async (order, intent) => {
    const stripe = await getStripe();
    if (!stripe) throw new Error('Stripe is not configured');
    const { error, paymentIntent } = await stripe.confirmPayment({
      clientSecret: intent.clientSecret,
      confirmParams: { return_url: `${window.location.origin}/orders/${order.orderNumber}` },
      redirect: 'if_required',
    });
    if (error) throw new Error(error.message || 'Stripe payment failed');
    if (paymentIntent?.status !== 'succeeded') throw new Error('Payment not completed');
    await confirmPaymentApi({ orderId: order._id, method: 'stripe', stripeIntentId: paymentIntent.id });
  };

  // ── Razorpay for COD Advance (advance amount only) ─────────────────
  const payWithRazorpayAdvance = (order, intent) =>
    new Promise((resolve, reject) => {
      if (typeof window.Razorpay === 'undefined') {
        return reject(new Error('Razorpay SDK failed to load'));
      }
      const addr = getShippingAddr();
      const rzp = new window.Razorpay({
        key: intent.keyId,
        amount: intent.amount,
        currency: intent.currency,
        order_id: intent.rzpOrderId,
        name: 'BudsWiser',
        description: `COD Advance — Order ${intent.orderNumber}`,
        prefill: { name: addr.fullName, contact: addr.phone },
        theme: { color: '#1e88ff' },
        handler: async (response) => {
          try {
            await confirmCODAdvanceApi({
              orderId: order._id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            resolve();
          } catch (err) { reject(err); }
        },
        modal: { ondismiss: () => reject(new Error('Advance payment cancelled')) },
      });
      rzp.open();
    });

  // ── Guest step 0 validation + register ───────────────────────────────────
  const validateGuestInfo = () => {
    const errs = {};
    if (!guestInfo.firstName.trim()) errs.firstName = 'Required';
    if (!guestInfo.lastName.trim()) errs.lastName = 'Required';
    if (!guestInfo.email.trim() || !/\S+@\S+\.\S+/.test(guestInfo.email)) errs.email = 'Valid email required';
    if (!guestInfo.phone.trim() || !/^\d{10}$/.test(guestInfo.phone.replace(/\s/g, ''))) errs.phone = '10-digit phone required';
    if (!guestInfo.password || guestInfo.password.length < 8) errs.password = 'Minimum 8 characters';
    if (guestInfo.password !== guestInfo.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (!guestInfo.addressLine1.trim()) errs.addressLine1 = 'Required';
    if (!guestInfo.city.trim()) errs.city = 'Required';
    if (!guestInfo.state.trim()) errs.state = 'Required';
    if (!guestInfo.postalCode.trim() || !/^\d{6}$/.test(guestInfo.postalCode)) errs.postalCode = 'Valid 6-digit pincode required';
    return errs;
  };

  const handleGuestInfoContinue = async () => {
    const errs = validateGuestInfo();
    setGuestErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setStep(1);
  };

  // ── Place order (handles both auth and guest) ─────────────────────────────
  const handlePlaceOrder = async () => {
    setPayProcessing(true);
    try {
      // Guest: register account → auto-login (authStore.register sets token) → merge cart
      if (!isAuthenticated) {
        await authRegister({
          firstName: guestInfo.firstName,
          lastName: guestInfo.lastName,
          email: guestInfo.email,
          password: guestInfo.password,
          phone: guestInfo.phone,
        });

        // Merge guest cart items into the newly created server cart
        // Backend contract: { product, variant, quantity }
        const mergeItems = guestCart.items.map((i) => ({
          product: i.product._id,
          variant: i.variantId || null,
          quantity: i.quantity,
        }));
        if (mergeItems.length > 0) {
          await mergeCartApi(mergeItems);
          guestCart.clearCart();
          qc.invalidateQueries({ queryKey: ['cart'] });
        }
      } else {
        if (!selectedAddress) { toast.error('Select an address'); setPayProcessing(false); return; }
      }

      const res = await placeOrder.mutateAsync({
        shippingAddress: getShippingAddr(),
        shippingMethod,
        paymentMethod,
        couponCode: couponResult ? couponCode : '',
        customerNote: note,
      });
      const order = res.data.data;

      // ── COD Advance flow ──────────────────────────────────────────
      if (paymentMethod === 'cod') {
        const advanceAmount = order.codAdvance?.amount || 0;
        if (advanceAmount > 0 && !order.codAdvance?.paid) {
          const advanceIntent = await createCODAdvanceIntentApi(order._id);
          await payWithRazorpayAdvance(order, advanceIntent);
          toast.success('Advance payment successful. Balance due on delivery.');
        } else {
          toast.success('Order placed!');
        }
        return goToOrder(order.orderNumber);
      }

      const intentRes = await createPaymentIntentApi(order._id);
      const intent = intentRes.data.data;

      if (paymentMethod === 'razorpay') await payWithRazorpay(order, intent);
      else if (paymentMethod === 'stripe') await payWithStripe(order, intent);

      toast.success('Payment successful');
      goToOrder(order.orderNumber);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Something went wrong';
      toast.error(msg);
    } finally {
      setPayProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-[#ffffff]">
        <div className="max-w-3xl mx-auto px-4 py-20 text-center">
          <p className="text-[15px] text-[#6b7280] mb-5">Your cart is empty.</p>
          <Button onClick={() => navigate('/products')}>Start Shopping →</Button>
        </div>
      </div>
    );
  }

  const gf = (field) => ({
    value: guestInfo[field],
    onChange: (e) => {
      setGuestInfo((p) => ({ ...p, [field]: e.target.value }));
      if (guestErrors[field]) setGuestErrors((p) => ({ ...p, [field]: '' }));
    },
  });

  return (
    <div className="bg-[#ffffff]">
      {/* Hero strip */}
      <section
        className="py-8"
        style={{ background: 'linear-gradient(135deg, #ffffff 0%, #ffffff 40%, #ffffff 100%)' }}
      >
        <div className="max-w-[1200px] mx-auto px-4 lg:px-8 text-center">
          <h1
            className="text-[28px] lg:text-[38px] text-[#1e88ff] leading-tight"
            style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontStyle: 'italic', fontWeight: 600 }}
          >
            Checkout
          </h1>
          {!isAuthenticated && (
            <p className="text-[13px] text-[#6b7280] mt-2">
              Already have an account?{' '}
              <Link to="/login" className="text-[#1e88ff] font-semibold underline">Sign in</Link>
            </p>
          )}
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-8 lg:py-10">
        {/* Steps indicator */}
        <div className="flex items-center justify-center gap-2 sm:gap-5 mb-10">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-bold transition ${
                i <= step
                  ? 'bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white shadow-sm'
                  : 'bg-[#ffffff] text-[#9ca3af]'
              }`}>
                {i < step ? <HiCheck className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-[12px] sm:text-[13px] font-semibold hidden sm:inline ${
                i <= step ? 'text-[#1e88ff]' : 'text-[#6b7280]'
              }`}>
                {s}
              </span>
              {i < STEPS.length - 1 && <div className="w-8 sm:w-12 h-px bg-[#f7f8fa] mx-1 sm:mx-2" />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main column */}
          <div className="lg:col-span-2">

            {/* ══ STEP 0 — Guest: Contact + Address ══════════════════════════════ */}
            {!isAuthenticated && step === 0 && (
              <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-2xl p-6 shadow-sm space-y-5">
                <h2 className="text-[15px] font-semibold text-[#0a0a0f] flex items-center gap-2">
                  <HiUser className="w-5 h-5 text-[#1e88ff]" /> Contact Information
                </h2>

                {/* Name row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">
                      First Name *
                    </label>
                    <input className={FIELD} placeholder="Ravi" {...gf('firstName')} />
                    {guestErrors.firstName && <p className="text-[11px] text-red-500 mt-1">{guestErrors.firstName}</p>}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">
                      Last Name *
                    </label>
                    <input className={FIELD} placeholder="Sharma" {...gf('lastName')} />
                    {guestErrors.lastName && <p className="text-[11px] text-red-500 mt-1">{guestErrors.lastName}</p>}
                  </div>
                </div>

                {/* Email + Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">
                      <HiMail className="inline w-3.5 h-3.5 mr-1" /> Email *
                    </label>
                    <input className={FIELD} type="email" placeholder="you@example.com" {...gf('email')} />
                    {guestErrors.email && <p className="text-[11px] text-red-500 mt-1">{guestErrors.email}</p>}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">
                      <HiPhone className="inline w-3.5 h-3.5 mr-1" /> Phone *
                    </label>
                    <input className={FIELD} type="tel" inputMode="numeric" placeholder="9876543210" {...gf('phone')} />
                    {guestErrors.phone && <p className="text-[11px] text-red-500 mt-1">{guestErrors.phone}</p>}
                  </div>
                </div>

                {/* Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">
                      <HiLockClosed className="inline w-3.5 h-3.5 mr-1" /> Create Password *
                    </label>
                    <input className={FIELD} type="password" placeholder="Min 8 characters" {...gf('password')} />
                    {guestErrors.password && <p className="text-[11px] text-red-500 mt-1">{guestErrors.password}</p>}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">
                      Confirm Password *
                    </label>
                    <input className={FIELD} type="password" placeholder="Repeat password" {...gf('confirmPassword')} />
                    {guestErrors.confirmPassword && <p className="text-[11px] text-red-500 mt-1">{guestErrors.confirmPassword}</p>}
                  </div>
                </div>
                <p className="text-[11px] text-[#6b7280]">
                  We'll create a free account so you can track your order.
                </p>

                {/* Delivery Address */}
                <div className="pt-4 border-t border-[#e5e7eb]">
                  <h3 className="text-[14px] font-semibold text-[#0a0a0f] flex items-center gap-2 mb-4">
                    <HiLocationMarker className="w-4 h-4 text-[#1e88ff]" /> Delivery Address
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">Address Line 1 *</label>
                      <input className={FIELD} placeholder="House no, Street, Area" {...gf('addressLine1')} />
                      {guestErrors.addressLine1 && <p className="text-[11px] text-red-500 mt-1">{guestErrors.addressLine1}</p>}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">Address Line 2</label>
                      <input className={FIELD} placeholder="Landmark (optional)" {...gf('addressLine2')} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">City *</label>
                        <input className={FIELD} placeholder="Bangalore" {...gf('city')} />
                        {guestErrors.city && <p className="text-[11px] text-red-500 mt-1">{guestErrors.city}</p>}
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">State *</label>
                        <input className={FIELD} placeholder="Karnataka" {...gf('state')} />
                        {guestErrors.state && <p className="text-[11px] text-red-500 mt-1">{guestErrors.state}</p>}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">Pincode *</label>
                        <input className={FIELD} inputMode="numeric" maxLength={6} placeholder="560001" {...gf('postalCode')} />
                        {guestErrors.postalCode && <p className="text-[11px] text-red-500 mt-1">{guestErrors.postalCode}</p>}
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-1.5">Country</label>
                        <input className={FIELD} {...gf('country')} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button onClick={handleGuestInfoContinue} isLoading={guestSubmitting}>
                    Continue to Payment →
                  </Button>
                </div>
              </div>
            )}

            {/* ══ STEP 0 — Auth: Saved Addresses ═════════════════════════════════ */}
            {isAuthenticated && step === 0 && (
              <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-2xl p-6 shadow-sm">
                <h2 className="text-[15px] font-semibold text-[#0a0a0f] flex items-center gap-2 mb-5">
                  <HiLocationMarker className="w-5 h-5 text-[#1e88ff]" /> Shipping Address
                </h2>
                {addresses.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-[13px] text-[#6b7280] mb-3">No addresses saved</p>
                    <Link
                      to="/addresses"
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-[#1e88ff] to-[#0b5fd1] text-white text-[12px] font-semibold shadow hover:shadow-md transition"
                    >
                      Add an address
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {addresses.map((addr) => (
                      <label
                        key={addr._id}
                        className={`block border-2 rounded-2xl p-4 cursor-pointer transition ${
                          selectedAddress?._id === addr._id
                            ? 'border-[#1e88ff] bg-[#f2f4f8]'
                            : 'border-[#e5e7eb] hover:border-[#d1d5db]'
                        }`}
                      >
                        <input
                          type="radio" name="address" className="hidden"
                          checked={selectedAddress?._id === addr._id}
                          onChange={() => setSelectedAddress(addr)}
                        />
                        <div className="flex items-start gap-3">
                          <div className={`w-4 h-4 mt-1 rounded-full border-2 shrink-0 flex items-center justify-center ${
                            selectedAddress?._id === addr._id ? 'border-[#1e88ff]' : 'border-[#e5e7eb]'
                          }`}>
                            {selectedAddress?._id === addr._id && (
                              <div className="w-2 h-2 bg-[#1e88ff] rounded-full" />
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold text-[#0a0a0f] text-[13px]">
                              {addr.fullName}{' '}
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1e88ff] bg-[#f2f4f8] px-2 py-0.5 rounded-full">
                                {addr.type}
                              </span>
                            </p>
                            <p className="text-[12px] text-[#5b6270] mt-1">
                              {addr.addressLine1}, {addr.city}, {addr.state} {addr.postalCode}
                            </p>
                            <p className="text-[12px] text-[#6b7280] mt-0.5">{addr.phone}</p>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
                <div className="mt-6 flex justify-end">
                  <Button onClick={() => setStep(1)} disabled={!selectedAddress}>
                    Continue to Payment →
                  </Button>
                </div>
              </div>
            )}

            {/* ══ STEP 1 — Shipping + Payment ══════════════════════════════════ */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-2xl p-6 shadow-sm">
                  <h2 className="text-[15px] font-semibold text-[#0a0a0f] mb-5">Shipping Method</h2>
                  <div className="space-y-3">
                    {shippingMethods.length > 0 ? shippingMethods.map((m) => (
                      <label
                        key={m._id}
                        className={`flex items-center justify-between border-2 rounded-2xl p-4 cursor-pointer transition ${
                          shippingMethod === m.type
                            ? 'border-[#1e88ff] bg-[#f2f4f8]'
                            : 'border-[#e5e7eb] hover:border-[#d1d5db]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                            shippingMethod === m.type ? 'border-[#1e88ff]' : 'border-[#e5e7eb]'
                          }`}>
                            {shippingMethod === m.type && <div className="w-2 h-2 bg-[#1e88ff] rounded-full" />}
                          </div>
                          <input type="radio" name="shipping" value={m.type} className="hidden"
                            checked={shippingMethod === m.type} onChange={() => setShippingMethod(m.type)} />
                          <div>
                            <p className="font-semibold text-[13px] text-[#0a0a0f]">{m.name}</p>
                            <p className="text-[11px] text-[#6b7280]">{m.estimatedDays?.min}-{m.estimatedDays?.max} business days</p>
                          </div>
                        </div>
                        <span className="font-bold text-[13px] text-[#1e88ff]">
                          {m.baseRate === 0 ? 'FREE' : `₹${m.baseRate}`}
                        </span>
                      </label>
                    )) : (
                      <div className="border-2 border-[#1e88ff] bg-[#f2f4f8] rounded-2xl p-4">
                        <p className="font-semibold text-[13px] text-[#0a0a0f]">Standard Shipping</p>
                        <p className="text-[11px] text-[#6b7280]">5-7 business days</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-2xl p-6 shadow-sm">
                  <h2 className="text-[15px] font-semibold text-[#0a0a0f] flex items-center gap-2 mb-5">
                    <HiCreditCard className="w-5 h-5 text-[#1e88ff]" /> Payment Method
                  </h2>
                  <div className="space-y-3">
                    {[
                      { id: 'cod', label: 'Cash on Delivery', desc: 'Pay with cash when your order arrives' },
                      { id: 'razorpay', label: 'Razorpay', desc: 'UPI, Cards, Net Banking, Wallets' },
                      { id: 'stripe', label: 'Credit/Debit Card', desc: 'Powered by Stripe — Visa, Mastercard, Amex' },
                    ].map((m) => (
                      <label
                        key={m.id}
                        className={`flex items-center gap-3 border-2 rounded-2xl p-4 cursor-pointer transition ${
                          paymentMethod === m.id
                            ? 'border-[#1e88ff] bg-[#f2f4f8]'
                            : 'border-[#e5e7eb] hover:border-[#d1d5db]'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                          paymentMethod === m.id ? 'border-[#1e88ff]' : 'border-[#e5e7eb]'
                        }`}>
                          {paymentMethod === m.id && <div className="w-2 h-2 bg-[#1e88ff] rounded-full" />}
                        </div>
                        <input type="radio" name="payment" value={m.id} className="hidden"
                          checked={paymentMethod === m.id} onChange={() => setPaymentMethod(m.id)} />
                        <div>
                          <p className="font-semibold text-[13px] text-[#0a0a0f]">{m.label}</p>
                          <p className="text-[11px] text-[#6b7280]">{m.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button variant="secondary" onClick={() => setStep(0)}>← Back</Button>
                  <Button onClick={() => setStep(2)}>Review Order →</Button>
                </div>
              </div>
            )}

            {/* ══ STEP 2 — Review ════════════════════════════════════════════════ */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="bg-[#ffffff] border border-[#e5e7eb] rounded-2xl p-6 shadow-sm">
                  <h2 className="text-[15px] font-semibold text-[#0a0a0f] flex items-center gap-2 mb-5">
                    <HiClipboardCheck className="w-5 h-5 text-[#1e88ff]" /> Order Review
                  </h2>

                  {/* Address summary */}
                  <div className="mb-5 p-4 bg-[#ffffff] rounded-xl border border-[#e5e7eb]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1e88ff] mb-1">Shipping to</p>
                    {isAuthenticated ? (
                      <>
                        <p className="text-[13px] font-semibold text-[#0a0a0f]">{selectedAddress?.fullName}</p>
                        <p className="text-[12px] text-[#5b6270]">
                          {selectedAddress?.addressLine1}, {selectedAddress?.city} {selectedAddress?.postalCode}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[13px] font-semibold text-[#0a0a0f]">
                          {guestInfo.firstName} {guestInfo.lastName}
                        </p>
                        <p className="text-[12px] text-[#5b6270]">
                          {guestInfo.addressLine1}, {guestInfo.city}, {guestInfo.state} {guestInfo.postalCode}
                        </p>
                        <p className="text-[12px] text-[#6b7280] mt-0.5">{guestInfo.email}</p>
                      </>
                    )}
                  </div>

                  {/* Items */}
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div key={item._id} className="flex items-center gap-3 pb-3 border-b border-[#e5e7eb] last:border-0 last:pb-0">
                        <div
                          className="w-14 h-14 rounded-xl overflow-hidden shrink-0"
                          style={{ background: 'radial-gradient(circle at 30% 30%, #f0f6ff 0%, #ffffff 100%)' }}
                        >
                          <img
                            src={item.product?.images?.[0]?.url || 'https://placehold.co/56/f7f8fa/6b7280?text=H'}
                            alt=""
                            className="w-full h-full object-contain p-1"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#0a0a0f] text-[13px] line-clamp-1">{item.product?.name}</p>
                          <p className="text-[11px] text-[#6b7280]">Qty: {item.quantity}</p>
                        </div>
                        <p className="font-bold text-[13px] text-[#0a0a0f]">
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Note */}
                  <div className="mt-5">
                    <label className="block text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-2">
                      Order note (optional)
                    </label>
                    <textarea
                      placeholder="Gift message, delivery instructions..."
                      value={note} onChange={(e) => setNote(e.target.value)}
                      className="w-full px-4 py-3 border border-[#e5e7eb] rounded-xl text-[13px] focus:border-[#1e88ff] focus:ring-2 focus:ring-[#1e88ff]/10 focus:outline-none resize-none"
                      rows={3}
                    />
                  </div>

                  {!isAuthenticated && (
                    <div className="mt-4 p-3 bg-[#e7f8f0] border border-green-200 rounded-xl">
                      <p className="text-[12px] text-green-700">
                        ✓ A free account will be created with <strong>{guestInfo.email}</strong> so you can track your order.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-between">
                  <Button variant="secondary" onClick={() => setStep(1)} disabled={payProcessing}>← Back</Button>
                  <Button onClick={handlePlaceOrder} isLoading={placeOrder.isPending || payProcessing}>
                    {paymentMethod === 'cod' ? 'Place Order' : 'Pay Now'} →
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* ── Sidebar: Order Summary ─────────────────────────────────────────── */}
          <div className="lg:col-span-1">
            <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-6 sticky top-32 shadow-sm">
              <h3
                className="text-[20px] text-[#0a0a0f] mb-5"
                style={{ fontFamily: 'Georgia, "Playfair Display", serif', fontWeight: 600, fontStyle: 'italic' }}
              >
                Order Summary
              </h3>

              <div className="space-y-3 text-[13px] mb-4">
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Subtotal ({items.length} items)</span>
                  <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#2fd08a] font-semibold">
                    <span>Discount ({couponResult?.code})</span>
                    <span>−₹{discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Shipping</span>
                  <span className="text-[#6b7280]">Calculated</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Tax</span>
                  <span className="text-[#6b7280]">Calculated</span>
                </div>
              </div>

              <div className="border-t border-[#e5e7eb] pt-4 mb-5">
                <div className="flex justify-between items-baseline">
                  <span className="font-semibold text-[13px] text-[#0a0a0f]">Estimated Total</span>
                  <span className="text-[22px] font-bold text-[#1e88ff]">
                    ₹{(subtotal - discount).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Coupon */}
              <div className="pt-4 border-t border-[#e5e7eb]">
                <p className="text-[11px] font-bold text-[#6b7280] uppercase tracking-wider mb-2">
                  Have a coupon?
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="BUDS200"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="flex-1 px-3 py-2.5 border border-[#e5e7eb] rounded-full text-[12px] font-semibold focus:border-[#1e88ff] focus:ring-2 focus:ring-[#1e88ff]/10 focus:outline-none"
                  />
                  <Button size="sm" variant="primary" onClick={handleApplyCoupon} isLoading={couponLoading}>
                    Apply
                  </Button>
                </div>
                {couponResult && (
                  <p className="text-[11px] text-[#2fd08a] font-semibold mt-2">
                    ✓ {couponResult.code} applied — saved ₹{couponResult.discountAmount}
                  </p>
                )}
              </div>

              {/* Cart items preview */}
              <div className="mt-5 pt-4 border-t border-[#e5e7eb] space-y-3">
                {items.slice(0, 3).map((item) => (
                  <div key={item._id} className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#ffffff]">
                      <img
                        src={item.product?.images?.[0]?.url || 'https://placehold.co/40/f7f8fa/6b7280?text=H'}
                        alt=""
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-medium text-[#0a0a0f] line-clamp-1">{item.product?.name}</p>
                      <p className="text-[10px] text-[#6b7280]">×{item.quantity}</p>
                    </div>
                    <p className="text-[11px] font-bold text-[#0a0a0f]">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
                {items.length > 3 && (
                  <p className="text-[11px] text-[#6b7280] text-center">+{items.length - 3} more items</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
