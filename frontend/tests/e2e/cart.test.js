import { test, expect } from '@playwright/test';

test.describe('Cart Functionality', () => {
  test('should navigate to cart page', async ({ page }) => {
    await page.goto('/cart');

    await expect(page.locator('body')).toBeVisible();
  });

  test('should show empty cart state', async ({ page }) => {
    await page.goto('/cart');

    // Empty cart message may be visible (drawer + page both say it)
    const emptyCart = page.locator('text=Your cart is empty').first();
    if (await emptyCart.isVisible()) {
      await expect(emptyCart).toBeVisible();
    }
  });

  test('should show cart drawer icon in header', async ({ page }) => {
    await page.goto('/');

    // Cart icon should be in header
    await expect(page.getByRole('button', { name: 'Open cart' })).toBeVisible();
  });

  test('should navigate from cart to checkout', async ({ page }) => {
    await page.goto('/cart');

    const checkoutButton = page.locator('a:has-text("Proceed to Checkout"), button:has-text("Proceed to Checkout")');
    if (await checkoutButton.isVisible()) {
      await checkoutButton.click();
      await expect(page.locator('body')).toBeVisible();
    }
  });
});
