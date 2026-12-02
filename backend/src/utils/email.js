import env from '../config/env.js';
import { getClient, getCreds } from '../integrations/resolver.js';
import welcomeTemplate from './emailTemplates/welcome.js';
import passwordResetTemplate from './emailTemplates/passwordReset.js';
import passwordChangedTemplate from './emailTemplates/passwordChanged.js';
import verifyEmailTemplate from './emailTemplates/verifyEmail.js';
import orderConfirmationTemplate from './emailTemplates/orderConfirmation.js';
import orderShippedTemplate from './emailTemplates/orderShipped.js';
import orderDeliveredTemplate from './emailTemplates/orderDelivered.js';
import orderCancelledTemplate from './emailTemplates/orderCancelled.js';
import abandonedCartTemplate from './emailTemplates/abandonedCart.js';

/**
 * Email delivery via the admin-managed SMTP integration.
 *
 * Transport is a lazy singleton cached inside the resolver — the moment an
 * admin saves new SMTP credentials, the resolver's `invalidate('smtp')` drops
 * the cache and the next email build a fresh transporter with the new creds.
 *
 * All send functions are "safe" — if SMTP is unconfigured, they log a warning
 * and return { ok: false, skipped: true } instead of throwing. This ensures
 * auth/order flows never crash because email isn't set up yet.
 */

const APP_URL = env.appUrl || 'http://localhost:5173';

async function resolveTransport() {
  const transport = await getClient('smtp');
  const creds = await getCreds('smtp');
  return { transport, creds: creds?.creds || null };
}

/**
 * Send a raw email. Non-throwing — returns { ok, skipped?, error? }.
 *
 * @param {{to: string|string[], subject: string, html: string, text?: string}} payload
 */
export async function sendEmail({ to, subject, html, text }) {
  const { transport, creds } = await resolveTransport();
  if (!transport || !creds) {
    // eslint-disable-next-line no-console
    console.warn(`[email] SMTP not configured — skipped: "${subject}" to ${to}`);
    return { ok: false, skipped: true };
  }

  const from = creds.fromEmail && creds.fromName
    ? `"${creds.fromName}" <${creds.fromEmail}>`
    : creds.fromEmail || creds.user;

  try {
    const info = await transport.sendMail({
      from,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]+>/g, '').slice(0, 600),
    });
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`[email] Failed to send "${subject}" to ${to}:`, err.message);
    return { ok: false, error: err.message };
  }
}

// ── Shortcut helpers ─────────────────────────────────────────────────
// Each wraps its template and `sendEmail`. All non-throwing.

export async function sendWelcomeEmail(user) {
  const { subject, html, text } = welcomeTemplate({ firstName: user.firstName, appUrl: APP_URL });
  return sendEmail({ to: user.email, subject, html, text });
}

export async function sendPasswordResetEmail(user, token) {
  const resetUrl = `${APP_URL}/reset-password/${token}`;
  const { subject, html, text } = passwordResetTemplate({
    firstName: user.firstName,
    resetUrl,
    appUrl: APP_URL,
  });
  return sendEmail({ to: user.email, subject, html, text });
}

export async function sendVerificationEmail(user, token) {
  const verifyUrl = `${APP_URL}/verify-email/${token}`;
  const { subject, html, text } = verifyEmailTemplate({
    firstName: user.firstName,
    verifyUrl,
    appUrl: APP_URL,
  });
  return sendEmail({ to: user.email, subject, html, text });
}

export async function sendPasswordChangedEmail(user) {
  const { subject, html, text } = passwordChangedTemplate({ firstName: user.firstName, appUrl: APP_URL });
  return sendEmail({ to: user.email, subject, html, text });
}

export async function sendOrderConfirmationEmail(order, user) {
  const { subject, html, text } = orderConfirmationTemplate({
    order,
    firstName: user?.firstName || order.shippingAddress?.fullName?.split(' ')[0] || 'there',
    appUrl: APP_URL,
  });
  return sendEmail({ to: user?.email || order.shippingAddress?.email, subject, html, text });
}

export async function sendOrderShippedEmail(order, user) {
  const { subject, html, text } = orderShippedTemplate({
    order,
    firstName: user?.firstName || order.shippingAddress?.fullName?.split(' ')[0] || 'there',
    appUrl: APP_URL,
  });
  return sendEmail({ to: user?.email, subject, html, text });
}

export async function sendOrderDeliveredEmail(order, user) {
  const { subject, html, text } = orderDeliveredTemplate({
    order,
    firstName: user?.firstName || 'there',
    appUrl: APP_URL,
  });
  return sendEmail({ to: user?.email, subject, html, text });
}

export async function sendOrderCancelledEmail(order, user) {
  const { subject, html, text } = orderCancelledTemplate({
    order,
    firstName: user?.firstName || 'there',
    appUrl: APP_URL,
  });
  return sendEmail({ to: user?.email, subject, html, text });
}

export async function sendAbandonedCartEmail(cart, user) {
  const { subject, html, text } = abandonedCartTemplate({
    cart,
    firstName: user?.firstName || 'there',
    appUrl: APP_URL,
  });
  return sendEmail({ to: user?.email, subject, html, text });
}
