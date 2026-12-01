import { test, expect } from '@playwright/test';

test.describe('Admin Flow', () => {
  const adminEmail = 'admin@budswiser.com';
  const adminPassword = 'Admin@123456';

  // Every test runs in a fresh context — log in before touching /admin.
  async function loginAsAdmin(page) {
    await page.goto('/login');
    await page.fill('input[placeholder="you@example.com"]', adminEmail);
    await page.fill('input[placeholder="Enter your password"]', adminPassword);
    await page.click('button:has-text("Sign in")');
    await expect(page).toHaveURL('/');
  }

  async function openAdminSection(page, linkName, url) {
    await loginAsAdmin(page);
    await page.goto('/admin');
    // Scope to the sidebar drawer and match the exact link label
    await page
      .locator('.MuiDrawer-paper')
      .getByRole('link', { name: linkName, exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(url);
  }

  test('should login as super admin', async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('should access admin dashboard', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin');

    // Admin dashboard should load (sidebar wordmark + dashboard widgets)
    await expect(page.locator('text=BudsWiser').first()).toBeVisible();
    await expect(page.locator('text=Top products')).toBeVisible();
  });

  test('should navigate to admin products page', async ({ page }) => {
    await openAdminSection(page, 'Products', '/admin/products');

    await expect(page.locator('text=Products').first()).toBeVisible();
  });

  test('should view admin orders page', async ({ page }) => {
    await openAdminSection(page, 'Orders', '/admin/orders');

    await expect(page.locator('text=Orders').first()).toBeVisible();
  });

  test('should access admin settings', async ({ page }) => {
    await openAdminSection(page, 'Settings', '/admin/settings');

    await expect(page.locator('text=Store Settings')).toBeVisible();
  });

  test('should access integrations page', async ({ page }) => {
    await openAdminSection(page, 'Integrations', '/admin/integrations');

    await expect(page.locator('text=Integrations').first()).toBeVisible();
  });

  test('should logout from admin', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin');

    // Click user avatar menu then logout
    await page.click('button[aria-label="user menu"]');
    await page.locator('text=Logout').first().click();

    await expect(page).toHaveURL('/login');
  });
});
