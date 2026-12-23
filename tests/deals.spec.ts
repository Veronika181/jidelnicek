import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, stored } from './fixtures';

const url = 'https://www.rohlik.cz/123-kureci-prsa';
const CHICKEN = 'Kuřecí prsa (syrová)';
const load = (page: Page, data: unknown) => page.locator('#dealsFile').setInputFiles({ name: 'akce.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
const deals = {
  app: 'jidelnicek-akce',
  prices: { [CHICKEN]: 220, Vejce: 80 },
  sale: { [CHICKEN]: { p: 150, until: '2027-01-10', shop: 'Rohlík', name: 'Kuřecí prsní řízky', url } },
};
/** V mobilu jsou odkazy schované pod šipkou. */
const openRow = async (page: Page, name: string) => { const b = page.locator(`[data-more="${name}"]`); if (await b.isVisible()) await b.click(); };
const item = (page: Page, name: string) => page.locator('.shop-item', { has: page.locator(`[data-shop="${name}"]`) });

test('přehled akcí vyplní ceny, slevu i odkaz na výrobek a jde vrátit', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  await load(page, deals);
  await expect(page.getByText('Načteno 1 akce.')).toBeVisible();
  await expect(page.locator('.saleitem.on')).toContainText('v akci · Rohlík do 10. 1.');
  await expect(page.locator('#shopPrice')).toContainText('s akcemi −');
  await openRow(page, CHICKEN);
  await expect(item(page, CHICKEN).getByRole('link', { name: 'Akce' })).toHaveAttribute('href', url);
  expect((await stored(page)).shopPrices).toEqual(deals.prices);
  await page.getByRole('button', { name: 'Zpět', exact: true }).click();
  await expect(page.locator('.saleitem.on')).toHaveCount(0);
  expect((await stored(page)).shopPrices).toEqual({});
});

test('vlastní cena má přednost před cenou z přehledu', async ({ page }) => {
  await openApp(page, { prices: { Vejce: 50 } });
  await openTab(page, 'shop');
  const before = await item(page, 'Vejce').locator('[data-price]').textContent();
  await load(page, { ...deals, sale: {} });
  await expect(page.getByText('žádná akce teď neplatí')).toBeVisible();
  await expect(item(page, 'Vejce').locator('[data-price]')).toHaveText(before!);
});

test('prošlé akce, neznámé potraviny a cizí odkazy se nenačtou', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  await load(page, {
    app: 'jidelnicek-akce', prices: { Vejce: 'zdarma', constructor: 5 },
    sale: {
      Vejce: { p: 10, until: '2027-01-05' }, Nesmysl: { p: 10, until: '2027-01-10' },
      [CHICKEN]: { p: -5, until: '2027-01-10', url: 'javascript:alert(1)', shop: '<img src=x onerror="window.__xss=1">' },
    },
  });
  await expect(page.getByText('Načteno 1 akce.')).toBeVisible();
  const s = await stored(page);
  expect(Object.keys(s.sale)).toEqual([CHICKEN]);
  expect(s.sale[CHICKEN]).toMatchObject({ p: null, url: '' });
  expect(s.shopPrices).toEqual({});
  expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
});

test('bez přehledu vede Akce na slevy na Rohlíku', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  await openRow(page, CHICKEN);
  const href = await item(page, CHICKEN).getByRole('link', { name: 'Akce' }).getAttribute('href');
  expect(decodeURIComponent(href!)).toBe('https://www.rohlik.cz/hledat/sales/sales?q=Kuřecí prsa&companyId=1');
});
