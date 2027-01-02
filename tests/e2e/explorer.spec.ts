import { expect, test, type Page } from '@playwright/test';

const explorerSidebar = (page: Page) => page.getByRole('navigation', { name: 'Tables and models' });

async function openExplorer(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Data Explorer' }).click();
  await page.getByRole('button', { name: /Browse all 30/ }).click();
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
  await expect(page.getByRole('heading', { name: /^Experience$/i })).toBeVisible();
  expect(snapshotRequests).toHaveLength(0);
  await page.getByRole('button', { name: 'Data Explorer' }).click();
  await page.getByRole('button', { name: /Browse all 30/ }).click();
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

test('the CV overview loads only the chosen input and restores keyboard focus', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', r => { if (r.url().endsWith('.json')) requests.push(r.url()); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Data Explorer' }).click();
  const map = page.getByRole('group', { name: 'Inputs to the CV model' });
  await expect(map.getByRole('button')).toHaveCount(7);
  expect(requests).toHaveLength(0);
  for (const [label, relation] of Object.entries({
    Profile: 'mart__profile', Experience: 'mart__timeline', Skills: 'mart__skills',
    Education: 'mart__education', Certifications: 'certification', Projects: 'mart__projects',
    'My CV': 'mart__cv'
  })) {
    const input = map.getByRole('button', { name: label, exact: true });
    await input.press('Enter');
    const back = page.getByRole('button', { name: /Back to diagram/ });
    await expect(back).toBeFocused();
    if (relation === 'mart__cv') await expect(page.getByLabel('Definition')).toContainText('mart__profile');
    else await expect(page.getByRole('table')).toBeVisible();
    expect(requests.at(-1)).toContain('/' + relation + '-');
    await back.press('Enter');
    await expect(input).toBeFocused();
  }
  expect(requests).toHaveLength(7);
});

test('the dashboard shortcut opens the diagram on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
  const profileName = await page.getByRole('heading', { level: 1 }).innerText();
  await page.getByRole('button', { name: 'Explore the data model' }).click();
  await expect(page.getByRole('heading', { name: profileName.replace(/\s+/g, ' ').replace(/\.$/, '').trim() })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
