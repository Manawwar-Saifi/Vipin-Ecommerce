import layout, { button } from './layout.js';

export default function orderDeliveredTemplate({ order, firstName, appUrl }) {
  const body = `
    <h1 style="margin:0 0 16px 0;font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:28px;color:#0b5fd1;">
      Your order has arrived 🎉
    </h1>
    <p style="margin:0 0 16px 0;">Hi ${firstName},</p>
    <p style="margin:0 0 24px 0;">
      We hope you love your new audio gear from order
      <strong style="font-family:monospace;color:#0b5fd1;">${order.orderNumber}</strong>.
    </p>
    <p style="margin:0 0 24px 0;">
      Would you mind sharing a quick review? Your feedback helps other customers find their perfect pair.
    </p>
    <p style="text-align:center;margin:24px 0;">
      ${button({ href: `${appUrl}/orders/${order.orderNumber}#review`, label: 'Leave a review →' })}
    </p>
    <p style="margin:0;font-size:12px;color:#6d7175;">
      Not happy? You have 15 days to return any item — just reply to this email.
    </p>
  `;
  return {
    subject: `Your order has arrived — ${order.orderNumber}`,
    html: layout({ title: 'Order delivered', body, appUrl }),
    text: `Your order ${order.orderNumber} has arrived! Leave a review: ${appUrl}/orders/${order.orderNumber}`,
  };
}
