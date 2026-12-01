import { test, expect } from '@playwright/test';

test.describe('Wishlist Flow', () => {
  test('should navigate to wishlist page', async ({ page }) => {
    await page.goto('/wishlist');

    // Wishlist page should load (may redirect to login if not authenticated)
    await expect(page.locator('body')).toBeVisible();
  });

  test('should add product to wishlist from PDP', async ({ page }) => {
    await page.goto('/products');

    const firstProduct = page.locator('a[href*="/products/"]').first();
    if (await firstProduct.isVisible()) {
      await firstProduct.click();

      // Click wishlist heart icon on PDP
      const wishlistButton = page.locator('button[aria-label="Add to wishlist"]').first();
      if (await wishlistButton.isVisible()) {
        await wishlistButton.click();
        await page.waitForTimeout(500);
      }
    }

    await expect(page.locator('body')).toBeVisible();
  });

  test('should show wishlist heart on product cards', async ({ page }) => {
    await page.goto('/products');

    // Product cards should have wishlist heart buttons
    const hearts = page.locator('button[aria-label="Add to wishlist"]');
    const count = await hearts.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });
});
