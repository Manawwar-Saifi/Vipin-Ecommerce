import layout, { button } from './layout.js';

export default function verifyEmailTemplate({ firstName, verifyUrl, appUrl }) {
  const body = `
    <h1 style="margin:0 0 16px 0;font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:28px;color:#0b5fd1;">
      Verify your email
    </h1>
    <p style="margin:0 0 16px 0;">Hi ${firstName || 'there'},</p>
    <p style="margin:0 0 24px 0;">
      Please confirm this is your email address by clicking the button below.
      This link will expire in <strong>24 hours</strong>.
    </p>
    <p style="text-align:center;margin:0 0 24px 0;">
      ${button({ href: verifyUrl, label: 'Verify Email' })}
    </p>
    <p style="margin:0 0 16px 0;font-size:12px;color:#6d7175;">
      If the button doesn't work, copy and paste this link into your browser:<br/>
      <a href="${verifyUrl}" style="color:#0b5fd1;word-break:break-all;">${verifyUrl}</a>
    </p>
    <p style="margin:0;font-size:12px;color:#6d7175;">
      If you didn't create an account, you can safely ignore this email.
    </p>
  `;
  return {
    subject: 'Verify your BudsWiser email',
    html: layout({ title: 'Verify your email', body, appUrl }),
    text: `Hi ${firstName || 'there'}, verify your email: ${verifyUrl} (valid for 24 hours)`,
  };
}
