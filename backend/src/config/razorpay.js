import { getClient, getCreds } from '../integrations/resolver.js';

/**
 * Razorpay SDK accessor.
 *
 * Returns an initialized Razorpay client from the admin-managed integrations
 * subsystem (DB record first, env fallback second). Returns null if no
 * credentials are configured anywhere.
 */
export async function getRazorpay() {
  return getClient('razorpay');
}

/**
 * Returns the raw Razorpay credentials (keyId, keySecret, webhookSecret).
 * Used for webhook signature verification and the checkout client-side keyId.
 */
export async function getRazorpayCreds() {
  const resolved = await getCreds('razorpay');
  return resolved?.creds || null;
}
