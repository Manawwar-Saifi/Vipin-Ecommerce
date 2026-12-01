import { registerProvider } from '../registry.js';

/**
 * GoKwik — smart-checkout / COD RTO prevention for Indian ecommerce.
 *
 * This is a STUB adapter that proves the registry is pluggable. When you're
 * ready to integrate GoKwik for real:
 *   1. Fill `buildClient` with the real SDK init.
 *   2. Fill `test` with a lightweight probe (e.g. fetch merchant profile).
 *   3. Wire the actual GoKwik hooks into your cart/checkout flow using
 *      `getClient('gokwik')` from the resolver.
 *
 * Once DB creds are saved, this provider becomes live without touching any
 * other code.
 */

registerProvider({
  id: 'gokwik',
  label: 'GoKwik (Smart Checkout)',
  category: 'checkout',
  fields: [
    { key: 'merchantId', label: 'Merchant ID', type: 'text', required: true, placeholder: 'mid_...' },
    { key: 'apiKey', label: 'API key', type: 'password', required: true, placeholder: '••••••••' },
    { key: 'environment', label: 'Environment', type: 'text', required: false, placeholder: 'sandbox | production' },
  ],
  secretFields: ['apiKey'],

  fromEnv() {
    return null; // No env fallback — GoKwik must be configured via the admin UI
  },

  validate(creds) {
    if (!creds?.merchantId) return 'merchantId is required';
    if (!creds?.apiKey) return 'apiKey is required';
    return null;
  },

  buildClient(creds) {
    // Stub: return the creds object itself so future code has something to
    // reach for until the real SDK is wired up.
    return { merchantId: creds.merchantId, environment: creds.environment || 'sandbox' };
  },

  async test() {
    return {
      ok: false,
      message: 'GoKwik integration is a placeholder — fill in providers/gokwik.js to activate',
    };
  },
});
