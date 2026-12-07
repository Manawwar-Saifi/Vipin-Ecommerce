import { test, expect } from '@playwright/test';

/**
 * The admin top-bar search opens the matching list already filtered.
 */
test.describe('Admin search', () => {
  const API = 'http://localhost:5173/api/v1'; // through the Vite proxy

  async function signInAsAdmin(page) {
    await page.goto('/login');
    await page.fill('input[placeholder="you@example.com"]', 'admin@budswiser.com');
    await page.fill('input[placeholder="Enter your password"]', 'Admin@123456');
    await page.click('button:has-text("Sign in")');
    await expect(page).not.toHaveURL(/\/login/);
  }

  test('finds a customer from the top bar and searches the current list on Enter', async ({ page, request }) => {
    const stamp = Date.now();
    const email = `e2e.search.${stamp}@example.com`;
    const res = await request.post(`${API}/auth/register`, {
      data: { firstName: 'Findable', lastName: `Shopper${stamp}`, email, password: 'Shopper@Pass123' },
    });
    expect(res.status()).toBe(201);

    await signInAsAdmin(page);
    await page.goto('/admin/orders');

    const search = page.getByRole('combobox', { name: 'Search the admin panel' });
    await search.fill(email);
    // One option per list; the list you're on (orders) is offered first
    const options = page.getByRole('option');
    await expect(options).toHaveCount(3);
    await expect(options.first()).toContainText('Search orders for');
    await page.getByRole('option', { name: /Search customers for/ }).click();

    await expect(page).toHaveURL(`/admin/users?search=${encodeURIComponent(email)}`);
    await expect(page.getByPlaceholder('Search by name or email...')).toHaveValue(email);
    await expect(page.getByRole('gridcell', { name: email })).toBeVisible();
    await expect(search).toHaveValue('');

    // On the customers list, Enter searches customers again with the new term
    await search.fill('no-such-customer-xyz');
    await search.press('Enter');
    await expect(page).toHaveURL('/admin/users?search=no-such-customer-xyz');
    await expect(page.getByRole('gridcell', { name: email })).toHaveCount(0);
  });

  test('order list search comes from the URL', async ({ page }) => {
    await signInAsAdmin(page);
    await page.goto('/admin/orders?search=ORD-NOT-A-REAL-ORDER');
    await expect(page.getByPlaceholder('Order number, customer name, email or phone'))
      .toHaveValue('ORD-NOT-A-REAL-ORDER');
    await expect(page.getByText('No rows')).toBeVisible();
  });
});
