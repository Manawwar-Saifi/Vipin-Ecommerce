import { getClient, getCreds } from '../integrations/resolver.js';

/**
 * Stripe SDK accessor.
 *
 * Returns an initialized Stripe client from the admin-managed integrations
 * subsystem (DB record first, env fallback second). Returns null if no
 * credentials are configured anywhere — callers must handle this case.
 */
export async function getStripe() {
  return getClient('stripe');
}

/**
 * Returns the raw Stripe credentials (e.g. for webhook signature verification).
 */
export async function getStripeCreds() {
  const resolved = await getCreds('stripe');
  return resolved?.creds || null;
}
