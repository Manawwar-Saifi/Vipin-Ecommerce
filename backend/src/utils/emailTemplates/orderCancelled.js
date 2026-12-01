import layout, { fmt } from './layout.js';

export default function orderCancelledTemplate({ order, firstName, appUrl }) {
  const body = `
    <h1 style="margin:0 0 16px 0;font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:28px;color:#0b5fd1;">
      Order cancelled
    </h1>
    <p style="margin:0 0 16px 0;">Hi ${firstName},</p>
    <p style="margin:0 0 16px 0;">
      Your order <strong style="font-family:monospace;color:#0b5fd1;">${order.orderNumber}</strong>
      has been cancelled.
    </p>
    ${order.cancelReason ? `<p style="margin:0 0 16px 0;padding:12px 16px;background:#fdf0f2;border-left:3px solid #e01b23;border-radius:4px;font-size:12px;color:#0b5fd1;"><strong>Reason:</strong> ${order.cancelReason}</p>` : ''}
    <p style="margin:0 0 24px 0;">
      ${order.paymentStatus === 'paid'
        ? `A refund of <strong>${fmt(order.total)}</strong> will be processed to your original payment method within 5-7 business days.`
        : 'Since your payment wasn\'t captured, there\'s nothing for you to do — no charges were made.'}
    </p>
    <p style="margin:0;font-size:12px;color:#6d7175;">
      Have questions? Just reply to this email.
    </p>
  `;
  return {
    subject: `Order cancelled — ${order.orderNumber}`,
    html: layout({ title: 'Order cancelled', body, appUrl }),
    text: `Your order ${order.orderNumber} has been cancelled. ${order.paymentStatus === 'paid' ? 'Refund processing.' : ''}`,
  };
}
