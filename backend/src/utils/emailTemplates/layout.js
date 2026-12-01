/**
 * Shared email layout — BudsWiser dark/blue theme matching the storefront.
 * Every template passes its unique body content through `layout({ title, body })`.
 *
 * Keeping the HTML inline (no template engine) means zero build step and
 * it's easy to tweak the theme globally without touching every template.
 */

export default function layout({ title, body, appUrl = 'http://localhost:5173' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f2f4f8;font-family:Helvetica,Arial,sans-serif;color:#1a1a1a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f4f8;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 4px 24px rgba(30,136,255,0.10);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0a0a0f 0%,#0e1b2e 40%,#12121a 100%);padding:32px 32px 24px 32px;text-align:center;">
              <div style="font-family:Georgia,serif;font-style:italic;font-weight:600;font-size:32px;color:#ffffff;letter-spacing:-0.01em;">BUDSWISER</div>
              <div style="font-size:11px;font-weight:600;letter-spacing:0.25em;color:#9ec9ff;text-transform:uppercase;margin-top:4px;">Sound for every moment</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px;color:#1a1a1a;font-size:14px;line-height:1.6;">
              ${body}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f5f5f5;padding:24px 32px;text-align:center;border-top:2px solid #1e88ff;">
              <p style="margin:0 0 8px 0;font-size:11px;color:#6d7175;">
                Need help? <a href="${appUrl}/pages/support" style="color:#0b5fd1;text-decoration:none;">Contact us</a>
              </p>
              <p style="margin:0;font-size:10px;color:#8c9196;">
                &copy; ${new Date().getFullYear()} BudsWiser. All rights reserved.<br/>
                This email was sent to you as part of your account activity.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Helper: blue gradient CTA button.
 */
export function button({ href, label }) {
  return `<a href="${href}" style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#0b5fd1 0%,#1e88ff 100%);color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;border-radius:999px;box-shadow:0 2px 8px rgba(30,136,255,0.30);">${label}</a>`;
}

/**
 * Helper: currency formatter for ₹ amounts.
 */
export function fmt(n) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}
