import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';

const NEW = ['Přitahování gumy k obličeji', 'Vytáčení ramen ven s gumou', 'Chůze s gumou nad koleny', 'Držení gumy proti otočení (sekundy)'];
const open = async (page: Page, state = {}) => { await openApp(page, state); await openTab(page, 'gym'); };
const home = async (page: Page, state = {}) => { await open(page, state); if (await page.locator('[data-gymopen]').count()) await page.locator('[data-gymopen]').first().click(); await page.locator('[data-gymsel="D"]').click(); };
const start = async (page: Page, id: string) => page.locator(`#routines [data-rt="${id}"]`).evaluate((b: HTMLElement) => b.click());

for (const id of ['valec-nohy', 'valec-zada']) test(`${id} má kroky, varování a videa`, async ({ page }) => {
  await open(page); await start(page, id);
  await expect(page.locator('#rout')).toContainText('Nejezdi po bedrech'); await expect(page.locator('#rout .rtvid a')).toHaveCount(2);
  let n = 1; while ((await page.locator('[data-rta="next"]').innerText()).includes('Další')) { await page.locator('[data-rta="next"]').click(); n++; }
  expect(n).toBe(id === 'valec-nohy' ? 6 : 5);
});

test('válec se spustí z karty na konci tréninku a nic nezapíše', async ({ page }) => {
  await home(page); await page.locator('#roller summary').click(); await page.locator('#roller [data-rt="valec-nohy"]').click();
  await expect(page.locator('#rout h2')).toContainText('Lýtka'); await page.locator('[data-rta="go"]').click(); await expect(page.locator('.gwclock')).toBeVisible();
  expect((await stored(page)).workouts ?? []).toEqual([]);
});

test('ramena a ruce trvají asi 10 minut', async ({ page }) => {
  await open(page); await expect(page.locator('#routines [data-rt="k-ramena"]')).toContainText('10 min');
  await start(page, 'k-ramena'); await expect(page.locator('#rout')).toContainText('Kolo 1 z 2'); await expect(page.locator('#rout .rtvid a')).toHaveCount(2);
});

test('nové cviky s gumou mají obrázek, video, návod i místa, která zatíží', async ({ page }) => {
  await open(page);
  const bad = await page.evaluate(names => { const w = window as any; return names.filter(n => !w.GYM_INFO[n]?.pic || !/^[\w-]{11}$/.test(w.GYM_INFO[n]?.video?.[0]) || w.GYM_HOWTO[n]?.length !== 3 || !w.GYM_HARDER[n] || w.PAIN_EX[n] == null || !w.GYM_HOME.includes(n)); }, NEW);
  expect(bad).toEqual([]);
});

test('trénink Záda proti sezení jde vybrat a má 6 cviků', async ({ page }) => {
  await home(page); await page.locator('[data-homekey="D6"]').click(); await expect(page.locator('.gx')).toHaveCount(6); await expect(page.locator('#todayGym')).toContainText(NEW[0]);
});

for (const theme of ['light', 'dark']) test(`válec i trénink na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await home(page, { theme }); await page.locator('[data-homekey="D6"]').click(); await page.addStyleTag({ content: '#roller *, #rout *, .gx * { letter-spacing: .6px; }' });
  await page.locator('#roller summary').click(); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator('#roller [data-rt="valec-zada"]').click(); expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).include('#rout').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => v.id)).toEqual([]);
});
