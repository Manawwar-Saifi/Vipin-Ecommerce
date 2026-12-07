import { test, expect } from '@playwright/test';

/**
 * Staff with limited permissions only see — and can only open — the admin
 * pages they're allowed to use.
 */
test.describe('Staff access', () => {
  const API = 'http://localhost:5173/api/v1'; // through the Vite proxy
  const adminEmail = 'admin@budswiser.com';
  const adminPassword = 'Admin@123456';
  const editorPassword = 'Editor@Pass1234';

  const csrfOf = (token) =>
    JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).csrf;

  /** Create an editor who may only view products, via the admin API */
  async function createProductViewer(request) {
    const login = await request.post(`${API}/auth/login`, {
      data: { email: adminEmail, password: adminPassword },
    });
    expect(login.ok()).toBeTruthy();
    const token = (await login.json()).data.accessToken;

    const email = `e2e.editor.${Date.now()}@example.com`;
    const res = await request.post(`${API}/users/staff`, {
      headers: { Authorization: `Bearer ${token}`, 'X-CSRF-Token': csrfOf(token) },
      data: {
        firstName: 'View', lastName: 'Only', email, password: editorPassword,
        role: 'editor', permissions: ['product:view'],
      },
    });
    expect(res.status()).toBe(201);
    return email;
  }

  async function signIn(page, email, password) {
    await page.goto('/login');
    await page.fill('input[placeholder="you@example.com"]', email);
    await page.fill('input[placeholder="Enter your password"]', password);
    await page.click('button:has-text("Sign in")');
    await expect(page).not.toHaveURL(/\/login/);
  }

  test('editor sees only permitted sections and is blocked elsewhere', async ({ page, request }) => {
    const email = await createProductViewer(request);
    await signIn(page, email, editorPassword);

    // No dashboard permission → /admin opens the first allowed page
    await page.goto('/admin');
    await expect(page).toHaveURL('/admin/products');

    const drawer = page.locator('.MuiDrawer-paper').first();
    await expect(drawer.getByRole('link', { name: 'Products', exact: true })).toBeVisible();
    for (const hidden of ['Orders', 'Customers', 'Settings', 'Integrations', 'Activity Log']) {
      await expect(drawer.getByRole('link', { name: hidden, exact: true })).toHaveCount(0);
    }

    // The top-bar search only offers lists they can open
    await expect(page.getByRole('combobox', { name: 'Search the admin panel' }))
      .toHaveAttribute('placeholder', 'Search products…');

    // Typing a forbidden URL shows a clear message instead of a broken page
    await page.goto('/admin/settings');
    await expect(page.getByText("You don't have access to this page")).toBeVisible();

    // Their own profile is always reachable
    await page.goto('/admin/profile');
    await expect(page.getByRole('heading', { name: 'My profile' })).toBeVisible();
  });

  test('super admin still sees every section', async ({ page }) => {
    await signIn(page, adminEmail, adminPassword);
    await page.goto('/admin');
    const drawer = page.locator('.MuiDrawer-paper').first();
    for (const name of ['Home', 'Orders', 'Customers', 'Settings', 'Activity Log']) {
      await expect(drawer.getByRole('link', { name, exact: true })).toBeVisible();
    }
  });
});
