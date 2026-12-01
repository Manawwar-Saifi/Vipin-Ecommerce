import { test, expect } from '@playwright/test';

test('homepage loads successfully', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/BudsWiser/);
  await expect(page.locator('h1')).toBeVisible();
});

test('navigation links work', async ({ page }) => {
  await page.goto('/');
  await page.click('text=Shop');
  await expect(page).toHaveURL(/\/products/);
});

test('product list page loads', async ({ page }) => {
  await page.goto('/products');
  await expect(page.locator('h1')).toBeVisible();
});
