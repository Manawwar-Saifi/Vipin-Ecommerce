import Razorpay from 'razorpay';
import env from '../../config/env.js';
import { registerProvider } from '../registry.js';

registerProvider({
  id: 'razorpay',
  label: 'Razorpay',
  category: 'payment',
  fields: [
    { key: 'keyId', label: 'Key ID', type: 'text', required: true, placeholder: 'rzp_test_...' },
    { key: 'keySecret', label: 'Key secret', type: 'password', required: true, placeholder: '••••••••' },
    { key: 'webhookSecret', label: 'Webhook secret', type: 'password', required: false, placeholder: '••••••••' },
  ],
  secretFields: ['keySecret', 'webhookSecret'],

  fromEnv() {
    const { keyId, keySecret, webhookSecret } = env.razorpay;
    if (!keyId || !keySecret) return null;
    return { keyId, keySecret, webhookSecret };
  },

  validate(creds) {
    if (!creds?.keyId) return 'keyId is required';
    if (!creds?.keySecret) return 'keySecret is required';
    return null;
  },

  buildClient(creds) {
    return new Razorpay({ key_id: creds.keyId, key_secret: creds.keySecret });
  },

  async test(creds) {
    try {
      const rzp = new Razorpay({ key_id: creds.keyId, key_secret: creds.keySecret });
      const res = await rzp.payments.all({ count: 1 });
      return {
        ok: true,
        message: `Connected — ${res.count ?? res.items?.length ?? 0} recent payment(s) visible`,
      };
    } catch (err) {
      return { ok: false, message: err?.error?.description || err.message || 'Razorpay test failed' };
    }
  },
});
