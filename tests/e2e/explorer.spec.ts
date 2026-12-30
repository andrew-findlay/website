import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/duckdb-wasm@*/dist/**', async (route) => {
    const name = basename(new URL(route.request().url()).pathname);
    const body = await readFile(join(process.cwd(), 'node_modules/@duckdb/duckdb-wasm/dist', name));
    await route.fulfill({ body, contentType: name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript' });
  });
});

const explorerSidebar = (page: Page) => page.getByRole('complementary');

async function openExplorer(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Data Explorer' }).click();
  await expect(explorerSidebar(page).getByRole('button').first()).toBeVisible();
}

test('source tables and models show definitions and only Code and Preview tabs', async ({ page }) => {
  await openExplorer(page);

  const sidebar = explorerSidebar(page);
  await sidebar.getByRole('button', { name: 'person', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Code', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Schema', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'SQL', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Code', exact: true }).click();
  await expect(page.locator('pre[aria-label="Definition"]')).toContainText(/CREATE TABLE\s+person/i);

  await sidebar.getByRole('button', { name: 'stg__profile.sql', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Code', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Schema', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'SQL', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Code', exact: true }).click();
  await expect(page.locator('pre[aria-label="Definition"]')).toContainText(/contact_methods/i);
  await expect(page.locator('pre[aria-label="Definition"]')).toContainText(/SELECT/i);
});

test('every Explorer entry previews at most 20 rows and reports empty results', async ({ page }) => {
  await openExplorer(page);

  const sidebar = explorerSidebar(page);
  const nodes = await sidebar.getByRole('button').all();
  expect(nodes).toHaveLength(32);
  let foundEmptyEntry = false;

  for (const node of nodes) {
    await node.click();
    await page.getByRole('button', { name: 'Preview', exact: true }).click();

    const rowSummary = page.getByText(/^\d+ rows ·/).last();
    await expect(rowSummary).toBeVisible();
    const summaryText = await rowSummary.innerText();
    const rowCount = Number(summaryText.match(/^(\d+) rows/)?.[1]);
    expect(rowCount).toBeLessThanOrEqual(20);

    const displayedRows = await page.getByRole('table').locator('tbody tr').count();
    expect(displayedRows).toBe(rowCount);
    if (rowCount === 0) foundEmptyEntry = true;
  }

  expect(foundEmptyEntry, 'at least one empty source/model preview should be represented as 0 rows').toBe(true);
});

test('rapid node switching leaves the final preview matched to the selected model', async ({ page }) => {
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
  await expect(page.getByRole('table')).toContainText('"kind"');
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

test('a failed DuckDB download can be retried successfully', async ({ page }) => {
  await page.clock.install();
  let failed = false;
  await page.route('**/duckdb-*.wasm', async (route) => {
    if (failed) return route.fallback();
    failed = true;
    await route.fulfill({ status: 503, body: 'unavailable' });
  });
  await openExplorer(page);
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect.poll(() => failed).toBe(true);
  // Simulate a worker hanging after a failed WASM fetch.
  await page.clock.fastForward(61_000);
  await page.getByRole('button', { name: 'Retry' }).click({ timeout: 5000 });
  await expect(page.getByText(/^1 rows ·/)).toBeVisible();
});
