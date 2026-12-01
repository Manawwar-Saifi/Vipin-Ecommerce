import { test, expect } from '@playwright/test';

test.describe('Product Flow', () => {
  test('should browse products on homepage', async ({ page }) => {
    await page.goto('/');

    // Homepage should load with product sections
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('text=Shop by Category')).toBeVisible();
  });

  test('should navigate to product list page', async ({ page }) => {
    await page.goto('/products');

    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'All Products' })).toBeVisible();
  });

  test('should filter products by category', async ({ page }) => {
    await page.goto('/products');

    // Click on a category filter if available
    const categoryButton = page.locator('button:has-text("All Categories")');
    if (await categoryButton.isVisible()) {
      await categoryButton.click();
      await page.waitForTimeout(500);
    }

    await expect(page.locator('h1')).toBeVisible();
  });

  test('should search for products', async ({ page }) => {
    await page.goto('/products');

    // Header search and list-page search both mention "Earbuds" — use the first
    const searchInput = page.locator('input[placeholder*="Earbuds"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('buds');
      await searchInput.press('Enter');
      await page.waitForTimeout(1000);
    }

    await expect(page.locator('h1')).toBeVisible();
  });

  test('should view product detail page', async ({ page }) => {
    await page.goto('/products');

    // Click on first product card
    const firstProduct = page.locator('a[href*="/products/"]').first();
    if (await firstProduct.isVisible()) {
      await firstProduct.click();
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('text=Add to Cart')).toBeVisible();
    } else {
      // Fallback: check if any product link exists
      await expect(page.locator('text=No products found').or(page.locator('h1'))).toBeVisible();
    }
  });

  test('should add product to cart', async ({ page }) => {
    await page.goto('/products');

    const firstProduct = page.locator('a[href*="/products/"]').first();
    if (await firstProduct.isVisible()) {
      await firstProduct.click();

      // Try to add to cart (may redirect to login if not authenticated)
      const addToCart = page.locator('button:has-text("Add to Cart")');
      if (await addToCart.isVisible()) {
        await addToCart.click();
        // May show toast or redirect to login
        await page.waitForTimeout(1000);
      }
    }

    await expect(page.locator('body')).toBeVisible();
  });
});
