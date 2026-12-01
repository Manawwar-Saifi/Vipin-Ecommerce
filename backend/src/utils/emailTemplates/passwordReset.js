import layout, { button } from './layout.js';

export default function passwordResetTemplate({ firstName, resetUrl, appUrl }) {
  const body = `
    <h1 style="margin:0 0 16px 0;font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:28px;color:#0b5fd1;">
      Reset your password
    </h1>
    <p style="margin:0 0 16px 0;">Hi ${firstName || 'there'},</p>
    <p style="margin:0 0 24px 0;">
      We received a request to reset your password. Click the button below to choose a new one.
      This link will expire in <strong>10 minutes</strong>.
    </p>
    <p style="text-align:center;margin:0 0 24px 0;">
      ${button({ href: resetUrl, label: 'Reset Password' })}
    </p>
    <p style="margin:0 0 16px 0;font-size:12px;color:#6d7175;">
      If the button doesn't work, copy and paste this link into your browser:<br/>
      <a href="${resetUrl}" style="color:#0b5fd1;word-break:break-all;">${resetUrl}</a>
    </p>
    <p style="margin:0;font-size:12px;color:#6d7175;">
      If you didn't request this, you can safely ignore this email — your password won't change.
    </p>
  `;
  return {
    subject: 'Reset your BudsWiser password',
    html: layout({ title: 'Reset your password', body, appUrl }),
    text: `Hi ${firstName || 'there'}, reset your password: ${resetUrl} (valid for 10 minutes)`,
  };
}
