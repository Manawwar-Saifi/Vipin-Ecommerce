import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  const password = 'TestPass123!';
  let seq = 0;
  // Unique per test — each Playwright test runs in its own fresh context,
  // so tests must not rely on state left behind by earlier tests.
  const uniqueEmail = () => `e2e.user.${Date.now()}.${seq++}@example.com`;

  async function registerNewUser(page, email) {
    await page.goto('/register');

    await page.fill('input[placeholder="Name"]', 'E2E');
    await page.fill('input[placeholder="Kumar"]', 'Test');
    await page.fill('input[placeholder="you@example.com"]', email);
    await page.fill('input[placeholder="Min 8 chars, 1 upper, 1 lower, 1 number"]', password);
    await page.fill('input[placeholder="Repeat your password"]', password);

    await page.click('button:has-text("Create account")');

    // Successful registration signs the user in and redirects home
    await expect(page).toHaveURL('/');
  }

  test('should register a new user', async ({ page }) => {
    await registerNewUser(page, uniqueEmail());

    // Storefront header visible after redirect to home
    // (a cart-drawer header also exists — match the first/main one)
    await expect(page.locator('header').first()).toBeVisible();
  });

  test('should login with registered credentials', async ({ page }) => {
    const email = uniqueEmail();
    await registerNewUser(page, email);

    // Drop the session: the refresh cookie restores it on reload, and the
    // hint tells the app to try — clear both to become a guest again
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.removeItem('bw_has_session'));
    await page.goto('/login');

    await page.fill('input[placeholder="you@example.com"]', email);
    await page.fill('input[placeholder="Enter your password"]', password);

    await page.click('button:has-text("Sign in")');

    // Should redirect to home after successful login
    await expect(page).toHaveURL('/');
  });

  test('should stay signed in after a reload, with no token in storage', async ({ page }) => {
    await registerNewUser(page, uniqueEmail());

    // A full reload wipes the in-memory access token; the httpOnly refresh
    // cookie must bring the session back
    await page.reload();
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: 'My Account' })).toBeVisible();

    // No JWT may be readable from page storage
    const storedJwts = await page.evaluate(() =>
      [...Object.values(localStorage), ...Object.values(sessionStorage)]
        .filter((v) => typeof v === 'string' && v.startsWith('eyJ')).length
    );
    expect(storedJwts).toBe(0);
  });

  test('should access protected profile page after login', async ({ page }) => {
    await registerNewUser(page, uniqueEmail());

    await page.goto('/profile');

    await expect(page.getByRole('heading', { name: 'My Account' })).toBeVisible();
  });

  test('should logout successfully', async ({ page }) => {
    await registerNewUser(page, uniqueEmail());

    // The Logout button lives in the mobile menu — switch to a phone-width
    // viewport so the hamburger (lg:hidden) becomes visible.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('button[aria-label="Menu"]');
    // Exact name: the (hidden at this width) desktop button is "Log out"
    await page.getByRole('button', { name: 'Logout', exact: true }).click();

    // Should redirect to home after logout
    await expect(page).toHaveURL('/');

    // Session is gone: reopening the menu shows no account section
    await page.click('button[aria-label="Menu"]');
    await expect(page.locator('text=My Account')).toHaveCount(0);
  });

  test('should redirect to login when accessing protected route after logout', async ({ page }) => {
    await page.goto('/profile');

    // Should redirect to login since user is logged out
    await expect(page).toHaveURL('/login');
  });
});
