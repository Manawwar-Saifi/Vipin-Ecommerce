/**
 * Razorpay Checkout helpers.
 *
 * The checkout.js script is loaded on demand (only when a customer is about to
 * pay) instead of render-blocking every page from index.html.
 */

const SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let loadPromise = null;

/** Load Razorpay's checkout.js once. Resolves when `window.Razorpay` is ready. */
export function loadRazorpay() {
  if (typeof window !== 'undefined' && window.Razorpay) return Promise.resolve();
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loadPromise = null; // allow a retry
      reject(new Error('Could not load the payment gateway. Check your connection and try again.'));
    };
    document.body.appendChild(script);
  });
  return loadPromise;
}

/**
 * Open the Razorpay modal for a server-created Razorpay order.
 *
 * @param {object} intent   - { keyId, amount, currency, rzpOrderId, orderNumber } from the backend
 * @param {object} options  - { description, prefill, onPaid(response) → Promise }
 * @returns {Promise} resolves after onPaid succeeds; rejects on failure/dismiss
 */
export async function openRazorpay(intent, { description, prefill = {}, onPaid }) {
  await loadRazorpay();

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };

    const rzp = new window.Razorpay({
      key: intent.keyId,
      amount: intent.amount,
      currency: intent.currency,
      order_id: intent.rzpOrderId,
      name: 'BudsWiser',
      description,
      prefill,
      theme: { color: '#1e88ff' },
      handler: async (response) => {
        try {
          await onPaid(response);
          finish(resolve);
        } catch (err) {
          finish(reject, err);
        }
      },
      modal: {
        ondismiss: () => finish(reject, new Error('Payment was cancelled')),
      },
    });

    // A failed attempt (card declined, etc.). Razorpay keeps the modal open so
    // the customer can try another method; we only record the reason.
    rzp.on('payment.failed', (resp) => {
      rzp.__lastError = resp?.error?.description || 'Payment failed';
    });

    rzp.open();
  });
}
