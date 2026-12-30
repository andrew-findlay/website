import { expect, test } from '@playwright/test';

test('navigates the dashboard, selects a model, and downloads the PDF', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: /Experience Log/i })).toBeVisible();

  await page.getByRole('button', { name: 'Data Explorer' }).click();
  await expect(page.getByRole('button', { name: /stg__profile\.sql/i })).toBeVisible();

  await page.getByRole('button', { name: /stg__profile\.sql/i }).click();
  await expect(page.getByText('stg__profile.sql')).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^code$/i })).toBeVisible();

  await page.getByRole('button', { name: 'Export' }).click();
  const pdfLink = page.getByRole('link', { name: 'PDF CV' });
  await expect(pdfLink).toBeVisible();
  const href = await pdfLink.getAttribute('href');
  expect(href).toBeTruthy();
  const response = await page.request.get(new URL(href!, page.url()).toString());
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toMatch(/^application\/pdf\b/i);
  expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
});
