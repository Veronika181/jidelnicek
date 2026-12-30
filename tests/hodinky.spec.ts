import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, stored } from './fixtures';

/** Napodobenina schránky: null = prohlížeč vložení nepovolí. */
const clip = async (page: Page, text: string | null) => {
  const set = (t: string | null) => {
    (window as any).__clip = t;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      readText: async () => { if ((window as any).__clip == null) throw new Error('ne'); return (window as any).__clip; },
      writeText: async (x: string) => { (window as any).__copied = x; } } });
  };
  await page.addInitScript(set, text);
};
const setClip = (page: Page, t: string) => page.evaluate(x => { (window as any).__clip = x; }, t);
const TXT = 'datum: 6. 1. 2027 21:00\nkroky: 8 432\ncvičení: 34\nenergie: 412,6 kcal';

test('text ze zkratky se přečte v různých podobách', async ({ page }) => {
  await openApp(page);
  const p = (t: string) => page.evaluate(x => (window as any).parseWatch(x), t);
  expect(await p(TXT)).toEqual({ date: '2027-01-06', steps: 8432, min: 34, kcal: 413 });
  expect(await p('Datum: 6. ledna 2027 v 21:00\nKroky: 8432 kroků')).toEqual({ date: '2027-01-06', steps: 8432 });
  expect(await p('datum: 2027-01-05\nkroky: 8,432')).toEqual({ date: '2027-01-05', steps: 8432 });
  expect(await p('kroky: 1200\n300\n50,5\ncvičení: ')).toEqual({ date: '', steps: 1551 });
  expect(await p('energie: 4184 kJ')).toEqual({ date: '', kcal: 1000 });
  expect(await p('datum: nesmysl\nkroky: 5')).toEqual({ date: false, steps: 5 });
  expect(await p('nákup: mléko, 2 rohlíky')).toBeNull();
});

test('údaje z hodinek se načtou, ukážou u dne a jdou vrátit', async ({ page }) => {
  await clip(page, TXT);
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page);
  await expect(page.locator('.tile', { hasText: '⌚' })).toHaveCount(0);
  await openTab(page, 'gym');
  await page.locator('[data-watch="load"]').click();
  await expect(page.locator('#watchMsg')).toContainText(/8\s432 kroků, cvičení 34 min, 413 kcal/);
  expect((await stored(page)).watch['2027-01-06']).toMatchObject({ s: 8432, m: 34, k: 413 });
  await page.locator('#watchHow summary').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await openTab(page, 'plan');
  await expect(page.locator('.tile', { hasText: '⌚' })).toContainText(/8\s432/);
  await page.locator('#toast button').click();
  expect((await stored(page)).watch).toEqual({});
});

test('stará, budoucí nebo cizí schránka nic nepokazí', async ({ page }) => {
  await clip(page, 'recept na koláč');
  await openApp(page, { weights: [{ date: '2027-01-06', kg: 90 }] });
  await openTab(page, 'gym');
  const go = () => page.locator('[data-watch="load"]').click(), msg = page.locator('#watchMsg');
  await go(); await expect(msg).toContainText('nejsou údaje z hodinek');
  await setClip(page, 'datum: 7. 1. 2027\nkroky: 100'); await go(); await expect(msg).toContainText('nesedí');
  await setClip(page, 'datum: 5. 1. 2027\nkroky: 5000\nváha: 89,4'); await go(); await expect(msg).toContainText('váha 89,4 kg');
  await setClip(page, 'datum: 6. 1. 2027\nváha: 70'); await go(); await expect(msg).toContainText('nechávám');
  const s = await stored(page);
  expect(Object.keys(s.watch)).toEqual(['2027-01-05']);
  expect(s.weights.find((w: any) => w.date === '2027-01-06').kg).toBe(90);
});

test('když prohlížeč vložení nepovolí, jde text vložit ručně', async ({ page }) => {
  await clip(page, null);
  await openApp(page);
  await openTab(page, 'gym');
  await page.locator('[data-watch="load"]').click();
  await page.locator('#watchTxt').fill(TXT);
  await page.locator('#watchForm button').click();
  expect((await stored(page)).watch['2027-01-06'].s).toBe(8432);
});

const img = async (page: Page) => Buffer.from(await page.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 800; c.height = 600; c.getContext('2d')!.fillRect(0, 0, 800, 600); return c.toDataURL('image/png').split(',')[1];
}), 'base64');

test('fotka jídla zůstane u jídla, je v deníku a jde smazat', async ({ page }) => {
  await openApp(page);
  await page.locator('[data-fphin="2"]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: await img(page) });
  const t = page.locator('[data-fph="2"] img');
  await expect(t).toHaveCount(1);
  await page.reload();
  await expect(t).toHaveCount(1);
  await page.locator('[data-day="3"]').click();
  await expect(page.locator('[data-fph] img')).toHaveCount(0);
  await page.locator('[data-day="2"]').click();
  await expect(t).toHaveCount(1);
  expect(JSON.stringify(await stored(page))).not.toMatch(/data:image|blob:/);
  await page.locator('button[data-fdiary]').click();
  await expect(page.locator('#diary figure')).toHaveCount(1);
  await page.locator('#diary [data-fopen]').click();
  await expect(page.locator('#foodPh img')).toBeVisible();
  page.once('dialog', d => d.accept());
  await page.locator('[data-fdel]').click();
  await expect(t).toHaveCount(0);
});

test('odhad z fotky se vloží s kaloriemi i bílkovinami', async ({ page }) => {
  await clip(page, 'Tady je to:\n**Odhad: Řízek s bramborem | 700–800 kcal | 40 g bílkovin**');
  await openApp(page);
  await page.locator('[data-alt="x"]').click();
  await page.locator('#guess summary').click();
  await page.locator('[data-m="guCopy"]').click();
  expect(await page.evaluate(() => (window as any).__copied)).toContain('Odhad:');
  await page.locator('[data-m="guPaste"]').click();
  await expect(page.locator('#alName')).toHaveValue('Řízek s bramborem');
  await expect(page.locator('#alKcal')).toHaveValue('750');
  await page.locator('[data-m="alSave"]').click();
  expect((await stored(page)).ate['2027-01-06'].x[0]).toMatchObject({ name: 'Řízek s bramborem', kcal: 750, b: 40 });
});

test('odhad jde vložit i do řádku a špatná schránka jen poradí', async ({ page }) => {
  await clip(page, 'nic');
  await openApp(page);
  await page.locator('[data-alt="x"]').click();
  await page.locator('#guess summary').click();
  await page.locator('[data-m="guPaste"]').click();
  await expect(page.locator('#alMsg')).toContainText('není odhad');
  await page.locator('#alSay').fill('Odhad: Svíčková | 1 050 kcal');
  await page.locator('[data-m="alSay"]').click();
  await expect(page.locator('#alKcal')).toHaveValue('1050');
});
