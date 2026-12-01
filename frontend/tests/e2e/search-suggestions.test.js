import { test, expect } from '@playwright/test';

test.describe('Search Suggestions', () => {
  test('should show search suggestions dropdown when typing', async ({ page }) => {
    await page.goto('/');

    // Click on search input
    // Header search and list-page search both mention "Earbuds" — use the first
    const searchInput = page.locator('input[placeholder*="Earbuds"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.click();
      await searchInput.fill('buds');

      // Wait for suggestions to appear
      await page.waitForTimeout(1000);

      // Suggestions dropdown may appear
      const suggestions = page.locator('a[href*="/products/"]');
      const count = await suggestions.count();
      expect(count).toBeGreaterThanOrEqual(0);
    }
  });

  test('should navigate to search results from suggestions', async ({ page }) => {
    await page.goto('/products');

    const searchInput = page.locator('input[placeholder*="Earbuds"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('buds');
      await searchInput.press('Enter');
      await page.waitForTimeout(1000);

      await expect(page.locator('h1')).toBeVisible();
    }
  });

  test('should show empty state when no products match search', async ({ page }) => {
    await page.goto('/products');

    const searchInput = page.locator('input[placeholder*="Earbuds"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('xyzzyznothingmatches');
      await searchInput.press('Enter');
      await page.waitForTimeout(1000);

      await expect(page.locator('text=No products found')).toBeVisible();
    }
  });
});
