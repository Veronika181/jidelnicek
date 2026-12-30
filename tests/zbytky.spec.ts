import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, stored } from './fixtures';

const OIL = 'Olivový olej';
const row = (p: Page, n: string) => p.locator('.shop-item', { has: p.locator(`[data-shop="${n}"]`) });
const week = async (p: Page, i: number) => { await p.locator('#weekSel, #week, select').first().selectOption({ index: i }); };
const at = (p: Page, d: string) => p.clock.setFixedTime(new Date(`${d}T09:00:00+01:00`));

test('co zbylo z odškrtnutého nákupu, se příští týden nekupuje', async ({ page }) => {
  await at(page, '2027-01-03');
  await openApp(page);
  await openTab(page, 'shop');
  await page.locator(`[data-shop="${OIL}"]`).check();
  await page.locator('[data-shop="Kuřecí prsa (syrová)"]').check();
  const s = await stored(page);
  const left = s.stock[OIL]['2027-01-11'];
  expect(left).toBeGreaterThan(200); expect(left).toBeLessThan(500);
  expect(s.stock['Kuřecí prsa (syrová)']['2027-01-11']).toBeGreaterThan(0); // zbytek balení masa jde do mrazáku
  await expect(row(page, OIL)).toBeVisible(); // v aktuálním týdnu zůstává v seznamu
  await week(page, 1);
  await expect(row(page, OIL)).toHaveCount(0);
  await expect(page.locator('#stockCard')).toContainText(OIL);
  await expect(row(page, 'Vejce')).not.toContainText('doma asi'); // jiné čerstvé se nepřenáší
});

test('zrušené zaškrtnutí zbytek zase smaže', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  await page.locator(`[data-shop="${OIL}"]`).check();
  await page.locator(`[data-shop="${OIL}"]`).uncheck();
  expect((await stored(page)).stock).toEqual({});
  await page.locator('#shopAll').click();
  expect(Object.keys((await stored(page)).stock).length).toBeGreaterThan(5);
  await page.locator('#shopAll').click();
  expect((await stored(page)).stock).toEqual({});
});

test('zásoba se po týdnech ujídá a dokoupí se jen chybějící', async ({ page }) => {
  await openApp(page, { stock: { [OIL]: { '2027-01-04': 5000 }, 'Ovesné vločky': { '2027-01-04': 100 } } });
  await openTab(page, 'shop');
  await expect(page.locator('#stockCard')).toContainText('doma asi 5 kg');
  await expect(row(page, 'Ovesné vločky')).toContainText('doma asi 100 g');
  await week(page, 2);
  const t = await page.locator('#stockCard .shop-item', { hasText: OIL }).innerText();
  expect(Number(t.match(/doma asi ([\d,]+) kg/)![1].replace(',', '.'))).toBeLessThan(5);
  await expect(row(page, 'Ovesné vločky')).not.toContainText('doma asi');
});

test('množství doma jde opravit a vrátit', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page, { stock: { [OIL]: { '2027-01-04': 5000 } } });
  await openTab(page, 'shop');
  page.once('dialog', d => d.accept('0'));
  await page.locator(`#stockCard [data-stock="${OIL}"]`).click();
  await expect(row(page, OIL)).toBeVisible();
  await page.getByRole('button', { name: 'Zpět', exact: true }).click();
  await expect(page.locator('#stockCard')).toContainText(OIL);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('čerstvé z druhého nákupu se neukáže jako zbytek', async ({ page }) => {
  await openApp(page, { stock: { [OIL]: { '2027-01-04': 5000 } } });
  await openTab(page, 'shop');
  await expect(page.locator('#late .shop-item').first()).toBeVisible();
  await expect(page.locator('#stockCard .shop-item')).toHaveCount(1);
});

test('maso z mrazáku se odečte, po třech měsících už ne', async ({ page }) => {
  const M = 'Kuřecí stehna bez kůže a kosti (syrová)';
  await openApp(page, { stock: { [M]: { '2027-01-04': 200 } } });
  await openTab(page, 'shop');
  await expect(row(page, M)).toContainText('v mrazáku asi 200 g');
  await page.evaluate(m => { const k = 'jidelnicek-v1', s = JSON.parse(localStorage.getItem(k)!); s.stock = { [m]: { '2026-09-28': 5000 } }; localStorage.setItem(k, JSON.stringify(s)); }, M);
  await page.reload();
  await expect(row(page, M)).toBeVisible();
  await expect(row(page, M)).not.toContainText('v mrazáku');
});

test('nákup řekne, kolik masa zamrazit na příště', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-03T09:00:00+01:00'));
  await openApp(page);
  await openTab(page, 'shop');
  await expect(page.locator('#freezeTip')).toContainText(/Navíc na příště zamraz:.*\d+ g/);
});
