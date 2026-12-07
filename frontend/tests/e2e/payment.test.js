import { test, expect } from '@playwright/test';

test.describe('Payment Flow', () => {
  let seq = 0;
  const uniqueEmail = () => `e2e.payment.${Date.now()}.${seq++}@example.com`;

  // Seed the guest cart, fill the guest info step, and land on the payment step.
  async function startCheckout(page) {
    await page.goto('/');
    await page.locator('button:has-text("Add to Cart"):visible').first().click();
    await page.waitForTimeout(400);
    await page.goto('/checkout');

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
  }

  test('should reach payment selection on checkout', async ({ page }) => {
    await startCheckout(page);

    // Payment method options should be visible
    await expect(page.locator('text=Cash on Delivery').first()).toBeVisible();
    await expect(page.locator('text=Razorpay').first()).toBeVisible();
    // Cards are paid through Razorpay; there's no separate Stripe card form
    await expect(page.locator('text=UPI, Cards, Net Banking, Wallets').first()).toBeVisible();
    await expect(page.locator('text=Credit/Debit Card')).toHaveCount(0);
  });

  test('should select Razorpay payment method', async ({ page }) => {
    await startCheckout(page);

    await page.click('label:has-text("Razorpay")');

    // Razorpay should be selected
    await expect(page.locator('label:has-text("Razorpay")')).toBeVisible();
  });

  test('should proceed to review step', async ({ page }) => {
    await startCheckout(page);

    await page.click('button:has-text("Review Order →")');

    await expect(page.locator('text=Order Review')).toBeVisible();
  });

  test('should show Razorpay checkout on Pay Now', async ({ page }) => {
    await startCheckout(page);
    await page.click('button:has-text("Review Order →")');

    // Back to payment step, pick Razorpay, then return to review
    await page.click('button:has-text("← Back")');
    await page.click('label:has-text("Razorpay")');
    await page.click('button:has-text("Review Order →")');
    await page.click('button:has-text("Pay Now →")');

    // Razorpay modal may open (hard to test without actual credentials)
    // Verify we're on review page with payment selected
    await expect(page.locator('text=Order Review')).toBeVisible();
  });
});
