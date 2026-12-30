import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, stored } from './fixtures';

const clip = (page: Page, t: string | null) => page.addInitScript(x => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => { if (x == null) throw new Error('ne'); return x; } } });
}, t);
const LINE = 'Tady to je:\nJídelníček: váha 91,5; výška 171; věk 36; cílová váha 74; pohyb 1,3; deficit 600; začátek 4. 1. 2027; jméno muže Petr; váha muže 80; výška muže 180; věk muže 40; pohyb muže 1,4; cíl muže -500; výška muže 999; blbost 3\nHotovo.';

test('řádek z chatu ukáže změny, uloží je a nic jiného nezmění', async ({ page }) => {
  await clip(page, LINE);
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page, { walks: [{ id: 1, date: '2027-01-05', min: 20 }] });
  await openTab(page, 'profile');
  await page.locator('[data-setup]').click();
  const box = page.locator('#setupBox');
  await expect(box).toContainText('91,5 kg'); await expect(box).toContainText('Zhubnout'); await expect(box).toContainText('výška muže 999; blbost 3');
  expect((await stored(page)).profile.husKcal).toBeFalsy(); // zatím jen náhled
  expect(await page.evaluate(() => { const m = document.querySelector('#modal')!; return m.scrollWidth - m.clientWidth; })).toBeLessThanOrEqual(0);
  await page.locator('[data-setupok]').click();
  const s = await stored(page);
  expect(s.profile).toMatchObject({ weight: '91.5', height: '171', age: '36', goal: '74', husName: 'Petr', husCm: '180', husKcal: '1920', planStart: '2027-01-04' });
  expect(s.walks).toHaveLength(1);
  await page.locator('#toast button').click();
  expect((await stored(page)).profile.height).toBe('170');
});

test('když už jsou vážení, nová váha se zapíše k dnešku', async ({ page }) => {
  await clip(page, 'Jídelníček: váha 89');
  await openApp(page, { weights: [{ date: '2027-01-04', kg: 90 }] });
  await openTab(page, 'profile');
  await page.locator('[data-setup]').click(); await page.locator('[data-setupok]').click();
  expect((await stored(page)).weights.map((w: any) => [w.date, w.kg])).toEqual([['2027-01-04', 90], ['2027-01-06', 89]]);
});

test('cizí text nebo zakázaná schránka jen poradí, ruční vložení funguje', async ({ page }) => {
  await clip(page, null);
  await openApp(page);
  await openTab(page, 'profile');
  await page.locator('[data-setup]').click();
  await page.locator('#setupTxt').fill('nákup: mléko'); await page.locator('[data-setupread]').click();
  await expect(page.locator('#setupBox')).toContainText('nastavení není');
  await page.locator('#setupTxt').fill('Jídelníček: věk 41'); await page.locator('[data-setupread]').click();
  await page.locator('[data-setupok]').click();
  expect((await stored(page)).profile.age).toBe('41');
});
