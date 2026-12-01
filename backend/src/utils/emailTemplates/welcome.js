import layout, { button } from './layout.js';

export default function welcomeTemplate({ firstName, appUrl }) {
  const body = `
    <h1 style="margin:0 0 16px 0;font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:28px;color:#0b5fd1;">
      Welcome, ${firstName}!
    </h1>
    <p style="margin:0 0 16px 0;">
      Thank you for joining BudsWiser — we're thrilled to have you.
    </p>
    <p style="margin:0 0 24px 0;">
      Discover earbuds, headphones and speakers tuned for every beat. As a welcome treat, enjoy
      <strong style="color:#0b5fd1;">10% off</strong> your first order with code
      <strong style="background:#e4f0fe;color:#0b5fd1;padding:2px 8px;border-radius:4px;font-family:monospace;">WELCOME10</strong>.
    </p>
    <p style="text-align:center;margin:0 0 24px 0;">
      ${button({ href: `${appUrl}/products`, label: 'Start Shopping →' })}
    </p>
    <p style="margin:0;font-size:12px;color:#6d7175;">
      Have questions? Just reply to this email — we read every one.
    </p>
  `;
  return {
    subject: 'Welcome to BudsWiser ✨',
    html: layout({ title: 'Welcome to BudsWiser', body, appUrl }),
    text: `Welcome, ${firstName}! Thank you for joining BudsWiser. Enjoy 10% off your first order with code WELCOME10. Start shopping: ${appUrl}/products`,
  };
}
