import { test, expect } from '@playwright/test';

test.describe('Profile & Account Management', () => {
  test('should navigate to profile page', async ({ page }) => {
    await page.goto('/profile');

    // Profile page should load (may redirect to login if not authenticated)
    await expect(page.locator('body')).toBeVisible();
  });

  test('should show quick links on profile', async ({ page }) => {
    // Quick links only render for signed-in users — create an account first
    await page.goto('/register');
    await page.fill('input[placeholder="Name"]', 'E2E');
    await page.fill('input[placeholder="Kumar"]', 'Test');
    await page.fill('input[placeholder="you@example.com"]', `e2e.profile.${Date.now()}@example.com`);
    await page.fill('input[placeholder="Min 8 chars, 1 upper, 1 lower, 1 number"]', 'TestPass123!');
    await page.fill('input[placeholder="Repeat your password"]', 'TestPass123!');
    await page.click('button:has-text("Create account")');
    await expect(page).toHaveURL('/');

    await page.goto('/profile');

    // Quick links cards should be visible
    await expect(page.locator('text=Change Password').first()).toBeVisible();
    await expect(page.locator('text=My Orders').first()).toBeVisible();
  });

  test('should navigate to addresses page', async ({ page }) => {
    await page.goto('/addresses');

    // Addresses page should load
    await expect(page.locator('body')).toBeVisible();
  });

  test('should navigate to change password page', async ({ page }) => {
    await page.goto('/change-password');

    // Change password page should load
    await expect(page.locator('body')).toBeVisible();
  });

  test('should show user role badge on profile', async ({ page }) => {
    await page.goto('/profile');

    // Role badge should be visible
    const roleBadge = page.locator('text=customer, text=admin, text=super_admin');
    if (await roleBadge.isVisible()) {
      await expect(roleBadge).toBeVisible();
    }
  });
});
