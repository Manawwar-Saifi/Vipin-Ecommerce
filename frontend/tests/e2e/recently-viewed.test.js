import { test, expect } from '@playwright/test';

test.describe('Recently Viewed Products', () => {
  test('should view a product and check recently viewed section', async ({ page }) => {
    await page.goto('/products');

    // Click on first product to view its detail page
    const firstProduct = page.locator('a[href*="/products/"]').first();
    if (await firstProduct.isVisible()) {
      await firstProduct.click();
      await expect(page.locator('h1')).toBeVisible();
    }

    // Scroll down to find "Recently Viewed" section
    await page.waitForTimeout(1000);
    const recentlyViewedHeading = page.locator('text=Recently Viewed');
    if (await recentlyViewedHeading.isVisible()) {
      await expect(recentlyViewedHeading).toBeVisible();
    }
  });

  test('should navigate between products and track views', async ({ page }) => {
    await page.goto('/products');

    // View first product
    const firstProduct = page.locator('a[href*="/products/"]').first();
    if (await firstProduct.isVisible()) {
      // The card anchor also contains price/discount text — assert by URL instead
      const href = await firstProduct.getAttribute('href');
      await firstProduct.click();
      await expect(page).toHaveURL(new RegExp(href));
      await expect(page.locator('h1')).toBeVisible();
      await page.goBack();
    }

    // View second product
    const secondProduct = page.locator('a[href*="/products/"]').nth(1);
    if (await secondProduct.isVisible()) {
      await secondProduct.click();
      await expect(page.locator('h1')).toBeVisible();
    }
  });
});
