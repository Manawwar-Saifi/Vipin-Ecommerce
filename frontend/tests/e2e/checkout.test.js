import { test, expect } from '@playwright/test';

test.describe('Checkout Flow', () => {
  let seq = 0;
  const uniqueEmail = () => `e2e.checkout.${Date.now()}.${seq++}@example.com`;

  // Seed the guest cart via the homepage quick-add, then open checkout.
  async function seedGuestCart(page) {
    await page.goto('/');
    const quickAdd = page.locator('button:has-text("Add to Cart"):visible').first();
    await quickAdd.click();
    await page.waitForTimeout(400);
  }

  async function fillGuestInfo(page, email) {
    await page.fill('input[placeholder="Ravi"]', 'E2E');
    await page.fill('input[placeholder="Sharma"]', 'User');
    await page.fill('input[placeholder="you@example.com"]', email);
    await page.fill('input[placeholder="9876543210"]', '9876543210');
    await page.fill('input[placeholder="Min 8 characters"]', 'TestPass123!');
    await page.fill('input[placeholder="Repeat password"]', 'TestPass123!');
    await page.fill('input[placeholder="House no, Street, Area"]', '123 Test Street');
    await page.fill('input[placeholder="Bangalore"]', 'Bangalore');
    await page.fill('input[placeholder="Karnataka"]', 'Karnataka');
    await page.fill('input[placeholder="560001"]', '560001');

    await page.click('button:has-text("Continue to Payment →")');
  }

  test('should navigate to cart page', async ({ page }) => {
    await page.goto('/cart');

    // Cart page should load (empty or with items)
    await expect(page.locator('body')).toBeVisible();
  });

  test('should navigate to checkout page', async ({ page }) => {
    await page.goto('/checkout');

    // Checkout should load (may redirect to login if cart empty)
    await expect(page.locator('body')).toBeVisible();
  });

  test('should complete guest checkout with COD', async ({ page }) => {
    await seedGuestCart(page);
    await page.goto('/checkout');

    // Fill guest checkout form
    await fillGuestInfo(page, uniqueEmail());

    // Select COD payment method
    await page.click('label:has-text("Cash on Delivery")');

    // Review order
    await page.click('button:has-text("Review Order →")');

    // Place order
    await page.click('button:has-text("Place Order →")');

    // Should redirect to thank-you page
    await page.waitForURL(/\/thank-you\//, { timeout: 15000 });
    await expect(page.locator('text=Thank you!')).toBeVisible();

    // Order confirmation copy
    await expect(page.locator('text=Order Confirmed')).toBeVisible();
    await expect(page.locator('text=Your order has been placed successfully')).toBeVisible();
  });
});
