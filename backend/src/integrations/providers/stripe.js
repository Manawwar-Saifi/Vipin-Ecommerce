import Stripe from 'stripe';
import env from '../../config/env.js';
import { registerProvider } from '../registry.js';

registerProvider({
  id: 'stripe',
  label: 'Stripe',
  category: 'payment',
  fields: [
    { key: 'secretKey', label: 'Secret key', type: 'password', required: true, placeholder: 'sk_test_...' },
    { key: 'webhookSecret', label: 'Webhook signing secret', type: 'password', required: false, placeholder: 'whsec_...' },
    { key: 'publishableKey', label: 'Publishable key (optional)', type: 'text', required: false, placeholder: 'pk_test_...' },
  ],
  secretFields: ['secretKey', 'webhookSecret'],

  fromEnv() {
    const { secretKey, webhookSecret } = env.stripe;
    if (!secretKey) return null;
    return { secretKey, webhookSecret, publishableKey: '' };
  },

  validate(creds) {
    if (!creds?.secretKey) return 'secretKey is required';
    return null;
  },

  buildClient(creds) {
    return new Stripe(creds.secretKey, { apiVersion: '2024-06-20' });
  },

  async test(creds) {
    try {
      const stripe = new Stripe(creds.secretKey, { apiVersion: '2024-06-20' });
      const balance = await stripe.balance.retrieve();
      const ledger = balance.available?.[0]?.currency?.toUpperCase() || 'OK';
      return { ok: true, message: `Connected — balance ledger in ${ledger}` };
    } catch (err) {
      return { ok: false, message: err.message || 'Stripe test failed' };
    }
  },
});
