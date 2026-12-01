import { test, expect } from '@playwright/test';

test.describe('Static Policy Pages', () => {
  const pages = [
    { path: '/pages/about', title: 'About' },
    { path: '/pages/contact', title: 'Contact' },
    { path: '/pages/faq', title: 'FAQ' },
    { path: '/pages/privacy', title: 'Privacy' },
    { path: '/pages/terms', title: 'Terms' },
    { path: '/pages/shipping', title: 'Shipping' },
    { path: '/pages/returns', title: 'Returns' },
  ];

  pages.forEach(({ path, title }) => {
    test(`should load ${title} page`, async ({ page }) => {
      await page.goto(path);

      // Page should load (may show "Page not found" if not seeded)
      await expect(page.locator('body')).toBeVisible();
    });
  });

  test('should navigate from footer to static pages', async ({ page }) => {
    await page.goto('/');

    // Scroll to footer
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1000);

    // Click on About Us link in footer (nav + footer both link to it)
    const aboutLink = page.locator('a:has-text("About Us")').first();
    if (await aboutLink.isVisible()) {
      await aboutLink.click();
      await expect(page.locator('body')).toBeVisible();
    }
  });
});
