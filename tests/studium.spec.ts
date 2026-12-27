import { test, expect, openApp, openTab, stored } from './fixtures';
import type { Page } from '@playwright/test';

const open = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'learn'); await page.locator('[data-lpart="study"]').click(); };

test('studium má u každého tématu poznámky a otázky se třemi různými možnostmi', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate(() => (window as any).STUDY.flatMap((m: any) => [
    ...(m.notes.length < 5 || m.q.length !== 7 ? [m.id] : []),
    ...m.q.filter((q: any) => q.length !== 3 || new Set(q[1]).size !== 3 || !q[2]).map((q: any) => q[0])]));
  expect(bad).toEqual([]);
});

test('kvíz tématu uloží výsledky a chyby jdou zopakovat', async ({ page }) => {
  await open(page);
  await page.locator('[data-study="ziviny"]').click();
  await page.locator('[data-squiz]').click();
  for (let i = 0; i < 7; i++) {
    await page.locator(`[data-sans="${i ? 0 : 1}"]`).click(); // první schválně špatně
    if (!i) await expect(page.locator('#lres')).toContainText('Správně je:');
    await page.locator('[data-snext]').click();
  }
  await expect(page.locator('#learn')).toContainText('6 z 7 správně (86 %)');
  await expect(page.locator('#learn .snotes li')).toHaveCount(1);
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('[data-study="ziviny"]')).toContainText('6 / 7');
  await page.locator('[data-badq]').click();
  await page.locator('[data-sans="0"]').click();
  await page.locator('[data-snext]').click();
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('[data-study="ziviny"]')).toContainText('umím');
  await expect(page.locator('[data-badq]')).toHaveCount(0);
  await page.reload();
  expect(Object.values((await stored(page)).study)).toEqual([1, 1, 1, 1, 1, 1, 1]);
});

test('zkouška nanečisto má 24 otázek ze všech témat a pamatuje si nejlepší výsledek', async ({ page }) => {
  await open(page);
  await page.locator('[data-exam]').click();
  await expect(page.locator('#learn')).toContainText('otázka 1 z 24');
  for (let i = 0; i < 24; i++) { await page.locator('[data-sans="0"]').click(); await page.locator('[data-snext]').click(); }
  await expect(page.locator('#learn')).toContainText('Zkouška nanečisto by vyšla');
  const { study } = await stored(page);
  expect(study.exam).toBe(100);
  expect(new Set(Object.keys(study).filter(k => k !== 'exam').map(k => k.split('.')[0])).size).toBe(12);
});
