import { test, expect } from '@playwright/test';

test.describe('404 Page', () => {
  test('should show 404 page for non-existent route', async ({ page }) => {
    await page.goto('/non-existent-page-xyz');

    // Should show 404 page
    await expect(page.locator('text=404')).toBeVisible();
    await expect(page.locator('text=Page not found')).toBeVisible();
  });

  test('should have back to home button on 404', async ({ page }) => {
    await page.goto('/non-existent-page-xyz');

    const backToHome = page.locator('a:has-text("Back to home")');
    await expect(backToHome).toBeVisible();
  });

  test('should navigate home from 404 page', async ({ page }) => {
    await page.goto('/non-existent-page-xyz');

    await page.click('a:has-text("Back to home")');
    await expect(page).toHaveURL('/');
  });
});
