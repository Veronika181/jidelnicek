import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored, profile, KEY } from './fixtures';
import type { Page } from '@playwright/test';

const H = [{ id: 'a', n: 'Protažení', i: '🧘', at: 1 }, { id: 'b', n: 'Čtení', i: '📖', at: 1 }];
const hello = (page: Page) => page.locator('#helloBox');
const level = async (page: Page) => (await page.locator('.grow').innerText()).match(/Úroveň (\d+) · (\d+)/)!.slice(1).map(Number);

test('úvodní karta pozdraví jménem podle hodiny a ukáže dnešek', async ({ page }) => {
  await openApp(page, { profile: { ...profile, meName: 'Emma' }, eaten: { '2027-01-06': { 0: true, 1: true } }, water: { '2027-01-06': 3 } });
  await expect(hello(page)).toContainText('Dobré ráno, Emmo!'); await expect(hello(page)).toContainText('Středa 6. ledna');
  await expect(hello(page)).toContainText('2 z 5 jídel'); await expect(hello(page)).toContainText('3 z 8');
  await page.clock.setFixedTime(new Date('2027-01-06T19:00:00+01:00')); await page.reload();
  await expect(hello(page)).toContainText('Dobrý večer');
  await page.locator('[data-pv="week"]').click(); await expect(page.locator('.hello')).toHaveCount(0);
  await page.locator('[data-pv="day"]').click(); await page.locator('[data-day="4"]').click(); await expect(page.locator('.hello')).toHaveCount(0);
});

test('před začátkem plánu karta funguje a o jídlech nemluví', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-01T21:00:00+01:00')); await openApp(page, { habits: H });
  await expect(hello(page)).toContainText('Pátek 1. ledna'); await expect(hello(page)).not.toContainText('jídel');
  await hello(page).locator('[data-habit="a"]').click(); await expect(hello(page)).toContainText('1 z 2 návyků');
});

test('body se počítají ze zápisů a za nic se neodečítají', async ({ page }) => {
  // 4. 1.: 5 jídel + voda 2 + cvičení 4 + učení 3 + návyk 1 = 15 bodů, 5. 1. prázdno, 6. 1.: půlka vody 1
  await openApp(page, { habits: H, eaten: { '2027-01-04': { 0: true, 1: true, 2: true, 3: true, 4: true } }, water: { '2027-01-04': 8, '2027-01-06': 4 }, workouts: [{ date: '2027-01-04', plan: 'A', ex: [] }], learnDays: { '2027-01-04': 1 }, habitLog: { '2027-01-04': { a: 5, b: -6 } } });
  await hello(page).locator('.treeb').click(); expect(await level(page)).toEqual([2, 16]);
  await expect(page.locator('.grow')).toContainText('chybí 14'); await expect(page.locator('.grow')).toContainText('Rozkvetlé dny: 1');
  await page.locator('[data-gday="2027-01-04"]').click();
  for (const t of ['15 bodů', 'Jídlo podle plánu (5×): 5', 'Voda splněná: 2', 'Cvičení: 4', 'Učení: 3', 'Návyky (1×): 1']) await expect(page.locator('#growInfo')).toContainText(t);
  await page.locator('[data-gday="2027-01-05"]').click(); await expect(page.locator('#growInfo')).toContainText('To nevadí');
  await expect(page.locator('.rhythm button')).toHaveCount(11 * 7 + 3); // po dnešek, budoucí dny nejdou klepnout
  await expect(page.locator('.rc.s4[data-gday]')).toHaveCount(1);
});

test('návyk: přidat z návrhu i vlastní, odkliknout zpětně, odebrat a vrátit', async ({ page }) => {
  await openApp(page);
  await hello(page).locator('[data-grow="add"]').click(); await expect(page.locator('#habNew')).toBeFocused();
  await page.locator('[data-habtip="Protažení"]').click(); await expect(page.locator('.grow [data-habit]')).toHaveCount(1); await expect(page.locator('[data-habtip="Protažení"]')).toHaveCount(0);
  await page.locator('#habNew').fill('<b>Kytky</b>'); await page.locator('#habNew').press('Enter');
  await expect(page.locator('.grow [data-habit]')).toHaveCount(2); await expect(page.locator('.grow')).toContainText('<b>Kytky</b>');
  await page.locator('#habNew').fill('protazeni'); await page.locator('#habNew').press('Enter'); await expect(page.locator('.grow [data-habit]')).toHaveCount(2);
  await page.locator('[data-gday="2027-01-05"]').click(); const chip = page.locator('.grow [data-habit]').first();
  await chip.click(); await expect(chip).toHaveAttribute('aria-pressed', 'true'); await expect(chip).toBeFocused();
  let s = await stored(page); const id = s.habits[0].id; expect(s.habitLog['2027-01-05'][id]).toBeGreaterThan(0); expect(s.habitLog['2027-01-06']).toBeUndefined();
  await page.keyboard.press('Escape'); const home = hello(page).locator('[data-habit]').first();
  await expect(home).toHaveAttribute('aria-pressed', 'false'); await home.click(); await expect(home).toHaveAttribute('aria-pressed', 'true'); await expect(home).toBeFocused();
  await hello(page).locator('.treeb').click(); await page.locator('[data-habdel]').first().click(); await expect(page.locator('.grow [data-habit]')).toHaveCount(1);
  expect(await level(page)).toEqual([1, 2]); // historie odebraného návyku se počítá dál
  await page.locator('[data-habtip="Protažení"]').click(); s = await stored(page); expect(s.habits).toHaveLength(2); expect(s.habits[0]).toMatchObject({ id, n: 'Protažení' });
  await expect(page.locator('.grow [data-habit]').first()).toHaveAttribute('aria-pressed', 'true');
});

test('učení se do rytmu zapíše až odpovědí, ne otevřením', async ({ page }) => {
  await openApp(page); await openTab(page, 'learn'); await page.locator('[data-lpart="study"]').click();
  await page.locator('#digest [data-dg]').click(); expect((await stored(page)).learnDays || {}).toEqual({});
  await page.locator('.mgopt [data-dgpick]').first().click(); expect((await stored(page)).learnDays).toEqual({ '2027-01-06': 1 });
});

test('dvě zařízení: odkliknutí i nové návyky se spojí, pozdější změna platí', async ({ page }) => {
  await openApp(page, { habits: H, habitLog: { '2027-01-06': { a: 100, b: 300 } }, learnDays: { '2027-01-05': 1 }, savedAt: 10 });
  await openTab(page, 'profile');
  const other = { app: 'jidelnicek', verze: 2, profile, savedAt: 20, habits: [{ ...H[0], off: 1, at: 9 }, { id: 'c', n: 'Angličtina', i: '⭐', at: 2 }], habitLog: { '2027-01-06': { a: -200, b: 50, c: 70 } }, learnDays: { '2027-01-06': 1 } };
  await page.locator('input[type="file"]').first().setInputFiles({ name: 'z.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(other)) });
  await expect.poll(async () => (await stored(page)).habits.length).toBe(3);
  const s = await stored(page); expect(s.habitLog['2027-01-06']).toEqual({ a: -200, b: 300, c: 70 }); expect(s.learnDays).toEqual({ '2027-01-05': 1, '2027-01-06': 1 });
  expect(s.habits.find((x: any) => x.id === 'a').off).toBe(1); expect(s.habits.find((x: any) => x.id === 'b').off).toBeUndefined();
});

test('poškozená data návyků appku neshodí', async ({ page }) => {
  await openApp(page, { habits: [null, 'x', { id: 1 }, { id: 2, n: ' Čtení ' }], habitLog: { zle: 1, '2027-01-06': { 2: 'x' }, '2027-01-05': null }, learnDays: [1] });
  await expect(hello(page).locator('[data-habit]')).toHaveCount(1); await hello(page).locator('.treeb').click(); expect(await level(page)).toEqual([1, 0]);
});

test('fialová noc jde zapnout, vydrží a je čitelná', async ({ page }) => {
  await openApp(page, { habits: H }); await openTab(page, 'profile'); await page.locator('#appcard [data-theme="moon"]').click(); await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-mood', 'moon'); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  for (const t of ['plan', 'shop', 'weight', 'gym', 'learn', 'profile']) {
    await openTab(page, t); await page.waitForTimeout(150);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze(); expect(r.violations.map(v => `${t} ${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  }
  await openTab(page, 'profile'); await page.locator('#appcard [data-theme="light"]').click(); await expect(page.locator('html')).not.toHaveAttribute('data-mood', 'moon');
});

for (const theme of ['light', 'dark', 'moon']) test(`strom a karta na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const habitLog: Record<string, object> = {}; for (let i = 10; i < 31; i++) habitLog[`2026-12-${i}`] = { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1 };
  await openApp(page, { theme, habitLog, habits: [...H, { id: 'c', n: 'Hodně dlouhý název návyku do 40 znaků ať', i: '⭐', at: 1 }] });
  const axe = async (sel: string) => { const { violations } = await new AxeBuilder({ page }).include(sel).withTags(['wcag2a', 'wcag2aa']).analyze(); expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]); };
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await axe('#helloBox');
  await hello(page).locator('.treeb').click(); expect((await level(page))[0]).toBeGreaterThan(5);
  expect(await page.locator('.grow .tf').count()).toBeGreaterThan(20);
  const out = await page.evaluate(() => { const s = document.querySelector('.grow .tree')!.getBoundingClientRect(); return [...document.querySelectorAll('.grow .tree circle')].filter(c => { const b = c.getBoundingClientRect(); return b.left < s.left - 1 || b.right > s.right + 1 || b.top < s.top - 1; }).length; });
  expect(out).toBe(0);
  expect(await page.evaluate(() => { const m = document.querySelector('#modal')!; return m.scrollWidth - m.clientWidth; })).toBeLessThanOrEqual(0); await axe('#modal');
});
