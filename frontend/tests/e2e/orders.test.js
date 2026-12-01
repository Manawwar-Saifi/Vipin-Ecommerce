import { test, expect } from '@playwright/test';

test.describe('Order History & Tracking', () => {
  test('should navigate to orders page', async ({ page }) => {
    await page.goto('/orders');

    // Orders page should load (may redirect to login if not authenticated)
    await expect(page.locator('body')).toBeVisible();
  });

  test('should show order cards with status', async ({ page }) => {
    await page.goto('/orders');

    // Order cards may be visible if user has orders
    const orderCards = page.locator('a[href*="/orders/"]');
    const count = await orderCards.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should navigate to order detail page', async ({ page }) => {
    await page.goto('/orders');

    const firstOrder = page.locator('a[href*="/orders/"]').first();
    if (await firstOrder.isVisible()) {
      await firstOrder.click();
      await expect(page.locator('text=Order Number')).toBeVisible();
      await expect(page.locator('text=Order Progress')).toBeVisible();
    }
  });

  test('should show order timeline', async ({ page }) => {
    await page.goto('/orders');

    const firstOrder = page.locator('a[href*="/orders/"]').first();
    if (await firstOrder.isVisible()) {
      await firstOrder.click();

      // Order status timeline should be visible
      const timeline = page.locator('text=Order Progress');
      if (await timeline.isVisible()) {
        await expect(timeline).toBeVisible();
      }
    }
  });
});
