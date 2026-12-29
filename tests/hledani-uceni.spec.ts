import { test, expect, openApp, openTab } from './fixtures';
import type { Page } from '@playwright/test';

const open = async (page: Page) => { await openApp(page); await openTab(page, 'learn'); };

test('hledání najde téma bez háčků i v jiném tvaru a otevře ho u správného odstavce', async ({ page }) => {
  await open(page);
  await page.locator('#lq').fill('zelezo');
  await expect(page.locator('#lfound')).toContainText('Hemové železo');
  await expect(page.locator('#view .lseg')).toBeHidden();
  await expect(page.locator('#lfound mark').first()).toHaveText(/želez/i);
  await page.locator('#lfound [data-fh="Železo"]').click();
  const h = page.locator('#learn .smore h4', { hasText: /^Železo$/ });
  await expect(h).toBeInViewport();
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('#lq')).toHaveValue('zelezo');
  await expect(page.locator('#lfound h3').first()).toBeVisible();
  await page.locator('#lq').fill('');
  await expect(page.locator('#view .lseg')).toBeVisible();
  await expect(page.locator('#lfound')).toBeEmpty();
});

test('hledání otevře lekci, sval i ústní otázku a otázka ukáže odpověď', async ({ page }) => {
  await open(page);
  for (const [q, sel] of [['bricho', '[data-lesson="bricho"]'], ['hrudnik', '[data-muscle="hrudnik"]'], ['legislativa doplňky', '[data-eo="u8c"]']]) {
    await page.locator('#lq').fill(q);
    await page.locator('#lfound ' + sel).first().click();
    await expect(page.locator('#learn h2')).toBeVisible();
    await page.getByRole('button', { name: 'Zavřít' }).click();
  }
  await page.locator('#lq').fill('butyrátem');
  await page.locator('#lfound details.case summary').first().click();
  await expect(page.locator('#lfound details.case p').first()).toBeVisible();
});

test('hledání zvládne nesmysl, značky a úzký displej', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  for (const q of ['<img src=x>', '((', '"\'&', 'xyzqw']) {
    await page.locator('#lq').fill(q);
    await expect(page.locator('#lfound')).toContainText('Nic jsem nenašla');
  }
  await page.locator('#lq').fill('cukrovka');
  await expect(page.locator('#lfound')).toContainText('cukrovce');
  await page.locator('#lq').fill('vitamin C');
  await expect(page.locator('#lfound [data-fh="Vitamin C"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
