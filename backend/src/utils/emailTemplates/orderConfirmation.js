import layout, { button, fmt } from './layout.js';

export default function orderConfirmationTemplate({ order, firstName, appUrl }) {
  const itemRows = (order.items || [])
    .map((item) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #f0f0f0;">
          <strong style="font-size:13px;color:#1a1a1a;">${item.name}</strong>
          ${item.sku ? `<div style="font-size:11px;color:#8c9196;font-family:monospace;">SKU: ${item.sku}</div>` : ''}
          <div style="font-size:11px;color:#6d7175;">Qty ${item.quantity} × ${fmt(item.unitPrice)}</div>
        </td>
        <td align="right" style="padding:12px 0;border-bottom:1px solid #f0f0f0;font-weight:700;font-size:13px;">
          ${fmt(item.totalPrice)}
        </td>
      </tr>
    `)
    .join('');

  const body = `
    <h1 style="margin:0 0 8px 0;font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:28px;color:#0b5fd1;">
      Thank you, ${firstName}!
    </h1>
    <p style="margin:0 0 24px 0;font-size:13px;color:#6d7175;">
      Your order has been placed successfully.
    </p>

    <div style="background:#fff5f6;border:1px solid #f4c2c6;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.2em;color:#0b5fd1;">Order Number</div>
      <div style="font-family:monospace;font-size:18px;font-weight:700;color:#1a1a1a;margin-top:4px;">${order.orderNumber}</div>
    </div>

    <h2 style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.15em;color:#6d7175;margin:0 0 12px 0;">Items</h2>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;">
      ${itemRows}
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      <tr><td style="padding:4px 0;color:#6d7175;font-size:13px;">Subtotal</td><td align="right" style="font-size:13px;">${fmt(order.subtotal)}</td></tr>
      ${order.discount > 0 ? `<tr><td style="padding:4px 0;color:#008060;font-size:13px;font-weight:600;">Discount</td><td align="right" style="color:#008060;font-size:13px;font-weight:600;">−${fmt(order.discount)}</td></tr>` : ''}
      <tr><td style="padding:4px 0;color:#6d7175;font-size:13px;">Shipping</td><td align="right" style="font-size:13px;">${fmt(order.shippingCost)}</td></tr>
      <tr><td style="padding:4px 0;color:#6d7175;font-size:13px;">Tax</td><td align="right" style="font-size:13px;">${fmt(order.taxAmount)}</td></tr>
      <tr><td style="padding:12px 0 4px 0;border-top:2px solid #0b5fd1;font-weight:700;font-size:15px;">Total</td><td align="right" style="padding:12px 0 4px 0;border-top:2px solid #0b5fd1;font-weight:700;font-size:18px;color:#0b5fd1;">${fmt(order.total)}</td></tr>
    </table>

    <p style="margin:24px 0 16px 0;font-size:13px;color:#6d7175;">
      <strong>Payment:</strong> ${order.paymentMethod?.toUpperCase()} · <span style="color:${order.paymentStatus === 'paid' ? '#008060' : '#b98900'};text-transform:capitalize;">${order.paymentStatus}</span>
    </p>

    <p style="text-align:center;margin:24px 0;">
      ${button({ href: `${appUrl}/orders/${order.orderNumber}`, label: 'View Order →' })}
    </p>

    <p style="margin:24px 0 0 0;font-size:12px;color:#6d7175;">
      We'll email you again when your order ships. Thanks for choosing BudsWiser.
    </p>
  `;
  return {
    subject: `Order confirmed — ${order.orderNumber}`,
    html: layout({ title: 'Order confirmed', body, appUrl }),
    text: `Thank you ${firstName}! Order ${order.orderNumber} placed. Total: ${fmt(order.total)}. View: ${appUrl}/orders/${order.orderNumber}`,
  };
}
