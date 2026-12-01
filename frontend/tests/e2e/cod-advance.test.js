import { test, expect } from '@playwright/test';

test.describe('COD Advance Flow', () => {
  let seq = 0;
  const uniqueEmail = () => `e2e.cod.${Date.now()}.${seq++}@example.com`;

  test('should place COD order without advance when disabled', async ({ page }) => {
    // Seed the guest cart via the homepage quick-add
    await page.goto('/');
    await page.locator('button:has-text("Add to Cart"):visible').first().click();
    await page.waitForTimeout(400);

    await page.goto('/checkout');

    // Fill guest checkout form
    await page.fill('input[placeholder="Ravi"]', 'E2E');
    await page.fill('input[placeholder="Sharma"]', 'User');
    await page.fill('input[placeholder="you@example.com"]', uniqueEmail());
    await page.fill('input[placeholder="9876543210"]', '9876543210');
    await page.fill('input[placeholder="Min 8 characters"]', 'TestPass123!');
    await page.fill('input[placeholder="Repeat password"]', 'TestPass123!');
    await page.fill('input[placeholder="House no, Street, Area"]', '123 Test Street');
    await page.fill('input[placeholder="Bangalore"]', 'Bangalore');
    await page.fill('input[placeholder="Karnataka"]', 'Karnataka');
    await page.fill('input[placeholder="560001"]', '560001');

    await page.click('button:has-text("Continue to Payment →")');

    // Select COD
    await page.click('label:has-text("Cash on Delivery")');

    // Review order
    await page.click('button:has-text("Review Order →")');

    // Place order - if COD advance is disabled, should go directly to thank-you
    await page.click('button:has-text("Place Order →")');

    await page.waitForURL(/\/thank-you\//, { timeout: 15000 });
    await expect(page.locator('text=Thank you!')).toBeVisible();
  });

  test('should show COD advance settings in admin', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[placeholder="you@example.com"]', 'admin@budswiser.com');
    await page.fill('input[placeholder="Enter your password"]', 'Admin@123456');
    await page.click('button:has-text("Sign in")');
    // Wait for the login round-trip before navigating away
    await expect(page).toHaveURL('/');

    await page.goto('/admin/settings');

    // COD Advance section should be visible
    await expect(page.locator('text=COD Advance').first()).toBeVisible();
    await expect(page.locator('text=Enable COD Advance Payment')).toBeVisible();
  });
});
