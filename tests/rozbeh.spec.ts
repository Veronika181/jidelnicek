import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored, profile } from './fixtures';

const gym = async (page: Page, day: string, state = {}) => { await page.clock.setFixedTime(new Date(`${day}T09:00:00+02:00`)); await openApp(page, state); await openTab(page, 'gym'); };
const run = (id: number, step: number, f?: number) => ({ id, date: '2027-04-02', min: 28, kind: 'beh', run: step, ...(f ? { f } : {}) });
const open = (page: Page) => page.locator('#run summary').first().click();

test('příprava ukáže, co dělat tenhle týden, tempo a vhodné dny', async ({ page }) => {
  await gym(page, '2027-02-03', { profile: { ...profile, gymDays: '4', trainerDays: '2', walkDays: '0' } }); await open(page);
  await expect(page.locator('.runprep .now')).toContainText('5.–8. týden (teď)');
  await expect(page.locator('.tempo')).toContainText('6 až 7 km/h');
  await expect(page.locator('#run')).toContainText('nejvíc hodí Po a So');
});

test('před startem není zvýrazněný žádný týden a bez pevných dnů rada nespadne', async ({ page }) => {
  await gym(page, '2026-12-30'); await open(page);
  await expect(page.locator('.runprep li')).toHaveCount(3); await expect(page.locator('.runprep .now')).toHaveCount(0);
  await expect(page.locator('#run')).toContainText('nejvíc hodí');
});

test('těžký nebo bolavý běh se nepočítá a appka poradí', async ({ page }) => {
  await gym(page, '2027-04-05', { walks: [run(1, 1), run(2, 1, 3)] });
  await expect(page.locator('#run')).toContainText('Krok 1 z 12'); await expect(page.locator('#run')).toContainText('Minule to bylo moc');
  await expect(page.locator('#run')).toContainText('Hotovo 1×');
});

test('hlas vede během, jde vypnout zvlášť a na konci se zapíše, jak to šlo', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as any; w.said = [];
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [], cancel() {}, speak(u: any) { w.said.push(u.text); } } });
    w.SpeechSynthesisUtterance = function (this: any, t: string) { this.text = t; };
  });
  const last = () => page.evaluate(() => (window as any).said.at(-1)), skip = page.locator('[data-run="skip"]');
  await gym(page, '2027-04-05', { walks: [run(1, 1)] }); await page.locator('[data-runstart]').click();
  expect(await last()).toContain('Pět minut svižné chůze');
  await skip.click(); expect(await last()).toBe('Běh 1 z 8. 30 vteřin. Krátké kroky, dopadej lehce pod tělo.');
  await skip.click(); expect(await last()).toBe('Přejdi do chůze. 2 minuty.');
  await page.locator('[data-run="voice"]').click(); const n = await page.evaluate(() => (window as any).said.length);
  while (await skip.count()) await skip.click();
  expect(await page.evaluate(() => (window as any).said.length)).toBe(n);
  await page.locator('[data-run="f4"]').click(); await page.locator('[data-run="save"]').click();
  const s = await stored(page); expect(s.walks.at(-1)).toMatchObject({ kind: 'beh', run: 1, f: 4 }); expect(s.voice.run).toBe(false); expect(s.belt?.mute).toBeFalsy();
  await expect(page.locator('#run')).toContainText('aspoň 3 dny jen chůzi');
});

for (const theme of ['light', 'dark']) test(`běh na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await gym(page, '2027-02-03', { theme }); await open(page);
  await page.addStyleTag({ content: '#run * { letter-spacing: .6px; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).include('#run').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
});
