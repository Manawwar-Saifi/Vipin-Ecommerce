import layout from './layout.js';

export default function passwordChangedTemplate({ firstName, appUrl }) {
  const body = `
    <h1 style="margin:0 0 16px 0;font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:28px;color:#0b5fd1;">
      Password changed
    </h1>
    <p style="margin:0 0 16px 0;">Hi ${firstName || 'there'},</p>
    <p style="margin:0 0 16px 0;">
      Your BudsWiser account password was just changed successfully. If this was you, no action is needed.
    </p>
    <p style="margin:0 0 24px 0;padding:16px;background:#fdf0f2;border-left:3px solid #e01b23;border-radius:4px;font-size:12px;color:#0b5fd1;">
      <strong>Didn't do this?</strong> Your account may be compromised. Please contact support immediately
      and reset your password using the "Forgot password" link on the login page.
    </p>
    <p style="margin:0;font-size:12px;color:#6d7175;">
      For your security, we don't include the new password in this email.
    </p>
  `;
  return {
    subject: 'Your BudsWiser password was changed',
    html: layout({ title: 'Password changed', body, appUrl }),
    text: `Hi ${firstName || 'there'}, your BudsWiser password was just changed. If this wasn't you, contact support immediately.`,
  };
}
