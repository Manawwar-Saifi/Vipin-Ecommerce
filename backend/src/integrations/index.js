/**
 * Integrations bootstrap.
 *
 * Importing this file loads every provider adapter, which triggers each one
 * to call `registerProvider()` on import. Call `initIntegrations()` from
 * server.js after the DB has connected — right now it's a no-op but it's
 * reserved as the hook for future warm-up (pre-caching credentials, pinging
 * providers, etc.).
 */

import './providers/cloudinary.js';
import './providers/smtp.js';
import './providers/stripe.js';
import './providers/razorpay.js';
import './providers/gokwik.js';

import { listProviders } from './registry.js';

export async function initIntegrations() {
  // eslint-disable-next-line no-console
  console.log(
    `[integrations] Loaded ${listProviders().length} provider adapters:`,
    listProviders().map((p) => p.id).join(', ')
  );
}

export { listProviders };
