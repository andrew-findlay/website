import { expect, test, type Page } from '@playwright/test';

const explorerSidebar = (page: Page) => page.getByRole('navigation', { name: 'Tables and models' });

async function openExplorer(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Data Explorer' }).click();
  await expect(explorerSidebar(page).getByRole('button').first()).toBeVisible();
}

test('every Explorer entry loads its definition and up to 20 preview rows', async ({ page }) => {
  const snapshotRequests: string[] = [];
  const forbiddenRequests: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (/\/assets\/[^/]+-[^/]+\.json(?:\?|$)/.test(url)) snapshotRequests.push(url);
    if (/duckdb|monaco|worker|\/seeds\/|\.csv(?:\?|$)/i.test(url)) forbiddenRequests.push(url);
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Experience Log/i })).toBeVisible();
  expect(snapshotRequests).toHaveLength(0);
  await page.getByRole('button', { name: 'Data Explorer' }).click();
  const sidebar = explorerSidebar(page);
  await expect(page.getByRole('button', { name: /^(schema|sql)$/i })).toHaveCount(0);
  const entries = await sidebar.getByRole('button').all();
  expect(entries).toHaveLength(30);

  for (const entry of entries) {
    await entry.click();
    const title = (await entry.innerText()).trim();
    const isModel = title.endsWith('.sql');
    const relationName = isModel ? title.slice(0, -4) : title;

    await expect(page.locator('pre[aria-label="Definition"]')).toContainText(/\S/);
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    const rowSummary = page.getByText(/^\d+ rows ·/).last();
    await expect(rowSummary).toBeVisible();
    const rowCount = Number((await rowSummary.innerText()).match(/^(\d+) rows/)?.[1]);
    expect(rowCount).toBeGreaterThan(0);
    expect(rowCount).toBeLessThanOrEqual(20);
    await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(rowCount);

    expect(snapshotRequests.some((url) => url.includes(`/${relationName}-`)), `fetches asset for ${relationName}`).toBe(true);
  }

  expect(snapshotRequests.length).toBeGreaterThanOrEqual(30);
  expect(forbiddenRequests).toEqual([]);
});

test('rapid node switching keeps the preview matched to the selected model', async ({ page }) => {
  await openExplorer(page);
  const sidebar = explorerSidebar(page);
  await sidebar.getByRole('button', { name: 'person', exact: true }).click();
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await sidebar.getByRole('button', { name: 'role', exact: true }).click();
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await sidebar.getByRole('button', { name: 'stg__profile.sql', exact: true }).click();
  await page.getByRole('button', { name: 'Preview', exact: true }).click();

  await expect(page.getByRole('table').getByRole('columnheader', { name: /contact_methods/i })).toBeVisible();
  await expect(page.getByRole('table').getByRole('columnheader', { name: /^title/i })).toHaveCount(0);
  await expect(page.getByRole('table')).toContainText('kind');
  await expect(page.getByRole('table')).not.toContainText('[object Object]');
});

test('Explorer remains usable at a 390px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openExplorer(page);

  const sidebar = explorerSidebar(page);
  await sidebar.getByRole('button', { name: 'stg__profile.sql', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Code', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();

  const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(documentWidth).toBeLessThanOrEqual(390);
});

test('a failed snapshot asset can be retried successfully', async ({ page }) => {
  let failed = false;
  await page.route('**/assets/person-*.json', async (route) => {
    if (!failed) {
      failed = true;
      await route.fulfill({ status: 503, body: 'unavailable' });
      return;
    }
    await route.fallback();
  });

  await openExplorer(page);
  await explorerSidebar(page).getByRole('button', { name: 'person', exact: true }).click();
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByText(/^\d+ rows ·/).last()).toBeVisible();
});
