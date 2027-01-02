import { expect, test } from '@playwright/test';

test('navigates the dashboard, selects a model, and downloads the PDF', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: /^Experience$/i })).toBeVisible();

  await page.getByRole('button', { name: 'Data Explorer' }).click();
  await page.getByRole('button', { name: /Browse all 30/ }).click();
  await expect(page.getByRole('button', { name: /stg__profile\.sql/i })).toBeVisible();

  await page.getByRole('button', { name: /stg__profile\.sql/i }).click();
  await expect(page.getByText('stg__profile.sql')).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^code$/i })).toBeVisible();

  const pdfLink = page.getByRole('link', { name: 'PDF CV' });
  await expect(pdfLink).toBeVisible();
  const href = await pdfLink.getAttribute('href');
  expect(href).toBeTruthy();
  const response = await page.request.get(new URL(href!, page.url()).toString());
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toMatch(/^application\/pdf\b/i);
  expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
});

test('keyboard navigation and reduced motion work at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /analytics/i);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg');
  const nav = page.getByRole('navigation', { name: 'Portfolio views' });
  for (const name of ['Home', 'Data Explorer']) {
    const button = nav.getByRole('button', { name });
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
  await expect(page.getByRole('link', { name: 'PDF CV' })).toBeVisible();
});

test('the deployment serves crawler and icon files with the expected security headers', async ({ request }) => {
  const page = await request.get('/');
  expect(page.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(page.headers()['permissions-policy']).toContain('camera=()');
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toContain('User-agent: *');
  const icon = await request.get('/favicon.svg');
  expect(icon.headers()['content-type']).toContain('image/svg+xml');
});

test('timeline and downloads work at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'SQL', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /Start Up Loans.*Performance Analyst/ }).press('Enter');
  const entry = page.locator('details[open]').filter({ hasText: 'Performance Analyst' });
  await expect(entry.locator('summary')).toBeFocused();
  await expect(entry).toContainText(/Aug 2014 – Sept? 2017/);
  for (const name of ['Plain PDF', 'Editorial PDF']) {
    const href = await page.getByRole('link', { name: new RegExp(name) }).getAttribute('href');
    const response = await page.request.get(new URL(href!, page.url()).toString());
    expect(response.ok()).toBeTruthy();
    expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
