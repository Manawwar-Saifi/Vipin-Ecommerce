import layout, { button, fmt } from './layout.js';

export default function abandonedCartTemplate({ cart, firstName, appUrl }) {
  const itemRows = (cart.items || [])
    .slice(0, 4)
    .map((item) => {
      const product = item.product || {};
      const image = product.images?.[0]?.url || `${appUrl}/favicon.svg`;
      return `
        <tr>
          <td width="64" style="padding:12px 0;vertical-align:top;">
            <img src="${image}" alt="" width="56" height="56" style="border-radius:8px;background:#fdecef;object-fit:contain;" />
          </td>
          <td style="padding:12px 0 12px 12px;vertical-align:top;">
            <div style="font-size:13px;font-weight:600;color:#1a1a1a;">${product.name || 'Item'}</div>
            <div style="font-size:11px;color:#8c9196;">Qty ${item.quantity}</div>
          </td>
          <td align="right" style="padding:12px 0;vertical-align:top;font-size:13px;font-weight:700;">
            ${fmt(item.price * item.quantity)}
          </td>
        </tr>
      `;
    })
    .join('');

  const body = `
    <h1 style="margin:0 0 16px 0;font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:28px;color:#0b5fd1;">
      You left something beautiful behind
    </h1>
    <p style="margin:0 0 24px 0;">
      Hi ${firstName}, your cart is still waiting for you. Here's what you were eyeing:
    </p>

    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-bottom:24px;">
      ${itemRows}
    </table>

    <div style="background:#e4f0fe;border-radius:12px;padding:16px 20px;margin:24px 0;text-align:center;">
      <p style="margin:0 0 4px 0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.2em;color:#0b5fd1;">Come back soon</p>
      <p style="margin:0;font-size:14px;color:#0b5fd1;">
        Use code <strong style="background:#fff;padding:2px 8px;border-radius:4px;font-family:monospace;">COMEBACK10</strong>
        for <strong>10% off</strong> when you complete your order.
      </p>
    </div>

    <p style="text-align:center;margin:24px 0;">
      ${button({ href: `${appUrl}/cart`, label: 'Complete my order →' })}
    </p>
  `;
  return {
    subject: 'You left something behind at BudsWiser 💝',
    html: layout({ title: 'Your cart is waiting', body, appUrl }),
    text: `Hi ${firstName}, your BudsWiser cart is still waiting. Use COMEBACK10 for 10% off: ${appUrl}/cart`,
  };
}
