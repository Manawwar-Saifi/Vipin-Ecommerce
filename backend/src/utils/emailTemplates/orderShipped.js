import layout, { button } from './layout.js';

export default function orderShippedTemplate({ order, firstName, appUrl }) {
  const body = `
    <h1 style="margin:0 0 16px 0;font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:28px;color:#0b5fd1;">
      Your order is on the way! 🚚
    </h1>
    <p style="margin:0 0 16px 0;">Hi ${firstName},</p>
    <p style="margin:0 0 24px 0;">
      Good news — your order <strong style="font-family:monospace;color:#0b5fd1;">${order.orderNumber}</strong>
      has just been handed to our courier and is on its way to you.
    </p>
    ${order.trackingNumber ? `
      <div style="background:#fff5f6;border:1px solid #f4c2c6;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.2em;color:#0b5fd1;">Tracking number</div>
        <div style="font-family:monospace;font-size:16px;font-weight:700;color:#1a1a1a;margin-top:4px;">${order.trackingNumber}</div>
      </div>
    ` : ''}
    <p style="text-align:center;margin:24px 0;">
      ${button({ href: `${appUrl}/orders/${order.orderNumber}`, label: 'Track my order →' })}
    </p>
    <p style="margin:0;font-size:12px;color:#6d7175;">
      Expected delivery: ${order.estimatedDelivery ? new Date(order.estimatedDelivery).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'within 5-7 business days'}.
    </p>
  `;
  return {
    subject: `Your order is shipped — ${order.orderNumber}`,
    html: layout({ title: 'Order shipped', body, appUrl }),
    text: `Your order ${order.orderNumber} has shipped! Track it: ${appUrl}/orders/${order.orderNumber}`,
  };
}
