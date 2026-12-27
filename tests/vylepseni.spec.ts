import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored, TODAY } from './fixtures';
import type { Page } from '@playwright/test';

const day = (n: number) => { const d = new Date(`${TODAY}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const exam = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'learn'); await page.locator('.seg [data-lpart="exam"]').click(); };
/** Náhradní hlas: věty si zapíše a konec věty ohlásí až na povel. */
const fakeSpeech = (page: Page) => page.addInitScript(() => {
  const w = window as any; w.said = []; w.cur = null;
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speaking: false, getVoices: () => [], cancel() { w.cur = null; }, speak(u: any) { w.cur = u; w.said.push(u.text); } } });
  w.SpeechSynthesisUtterance = function (this: any, t: string) { this.text = t; };
  w.sayEnd = () => { const u = w.cur; w.cur = null; u.onend(); };
});
const gymWeeks = (n: number, extra = {}) => Array.from({ length: n }, (_, i) => ({ date: day(-7 * (i + 1)), plan: 'A', ex: [{ n: 'Leg press', kg: 50, reps: [15, 15, 15] }], ...extra }));

test.describe('Poslech', () => {
  test('čte po odstavcích, jde zastavit, přeskočit a po zavření mlčí', async ({ page }) => {
    await fakeSpeech(page); await exam(page);
    await page.locator('[data-play="week"]').click();
    const said = () => page.evaluate(() => (window as any).said as string[]);
    await expect(page.locator('.player h2')).toHaveText('Rozdělení živin');
    expect(await said()).toEqual(['Rozdělení živin']);
    await page.evaluate(() => (window as any).sayEnd());
    await expect(page.locator('.player .now')).toHaveCount(1);
    expect((await said()).length).toBe(2);
    await page.locator('[data-pl="toggle"]').click();
    await expect(page.locator('[data-pl="toggle"]')).toContainText('Pokračovat');
    expect(await page.evaluate(() => (window as any).cur)).toBeNull();
    await page.locator('[data-pl="toggle"]').click();
    expect((await said())[2]).toBe((await said())[1]);
    await page.locator('[data-pl="next"]').click();
    expect((await said())[3]).not.toBe((await said())[2]);
    await page.locator('[data-pl="rate"][data-r="1.25"]').click();
    expect(await page.evaluate(() => (window as any).cur.rate)).toBe(1.25);
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal')).not.toBeVisible();
    await expect.poll(() => page.evaluate(() => (window as any).cur)).toBeNull();
  });
  test('dojde až na konec a pak se zastaví; značky a zkratky čte slovy', async ({ page }) => {
    await fakeSpeech(page); await exam(page);
    await page.locator('[data-play="week"]').click();
    for (let i = 0; i < 80 && await page.evaluate(() => !!(window as any).cur); i++) await page.evaluate(() => (window as any).sayEnd());
    await expect(page.locator('[data-pl="toggle"]')).toContainText('Znovu');
    const all = await page.evaluate(() => (window as any).said as string[]);
    expect(all.length).toBeGreaterThan(15);
    expect(all.filter(t => /<|>|%|→|\d kcal|\d g\b|g\/kg/.test(t))).toEqual([]);
  });
});

test('ústní nanečisto: tři otázky z různých částí, odškrtání bodů a výsledek', async ({ page }) => {
  await exam(page);
  await page.locator('[data-mock]').click();
  for (let q = 0; q < 3; q++) {
    await expect(page.locator('#learn')).toContainText(`Otázka ${q + 1} z 3`);
    await expect(page.locator('#omtime')).toContainText('zbývá 3:00');
    await page.locator('[data-mock="done"]').click();
    const boxes = page.locator('[data-omsaid]'), n = q < 2 ? 6 : 2;
    await expect(boxes).toHaveCount(6);
    for (let i = 0; i < n; i++) await boxes.nth(i).check();
    await page.locator('[data-mock="next"]').click();
  }
  await expect(page.locator('#learn')).toContainText('78 %');
  await expect(page.locator('#learn details[open] li')).toHaveCount(4);
  const s = (await stored(page)).study;
  expect(s.oral).toBe(78);
  const u = Object.keys(s).filter(k => k.startsWith('u'));
  expect(u.map(k => s[k]).sort()).toEqual([0, 1, 1]);
  await page.keyboard.press('Escape');
  await expect(page.locator('#view')).toContainText('Nejlepší výsledek: 78 %');
});

test.describe('Rekordy', () => {
  test('překonání starého záznamu se oslaví a zapíše, první zápis ne', async ({ page }) => {
    await openApp(page, { workouts: gymWeeks(1) }); await openTab(page, 'gym');
    await page.locator('[data-gymsel="A"]').click();
    await expect(page.locator('#records')).toContainText('50 kg');
    await expect(page.locator('#records .pill')).toHaveCount(0);
    const row = (n: string) => page.locator('.gx').filter({ hasText: n }).first();
    await row('Leg press').locator('[data-gkg]').fill('60');
    await row('Zakopávání').locator('[data-gkg]').fill('20');
    await page.locator('[data-gymsave]').click();
    await expect(page.locator('#toast, .show').filter({ hasText: 'Rekord' })).toContainText('Leg press 60 kg');
    await expect(page.locator('#records tr').filter({ hasText: 'Leg press' })).toContainText('nový');
    await expect(page.locator('#records tr').filter({ hasText: 'Zakopávání' }).locator('.pill')).toHaveCount(0);
  });
});

test.describe('Lehčí týden', () => {
  test('nabídne se až po šesti týdnech v kuse a jde odmítnout', async ({ page }) => {
    await openApp(page, { workouts: gymWeeks(5) }); await openTab(page, 'gym');
    await expect(page.locator('#light')).toHaveCount(0);
    await page.evaluate(w => { const s = JSON.parse(localStorage.getItem('jidelnicek-v1')!); s.workouts = w; localStorage.setItem('jidelnicek-v1', JSON.stringify(s)); }, gymWeeks(6));
    await page.reload(); await openTab(page, 'gym');
    await expect(page.locator('#light')).toContainText('6 týdnů');
    await page.locator('[data-light="no"]').click();
    await expect(page.locator('#light')).toHaveCount(0);
  });
  test('ubere váhu a série a příští týden naváže na původní váhu', async ({ page }) => {
    await openApp(page, { workouts: gymWeeks(6) }); await openTab(page, 'gym');
    await page.locator('[data-light="on"]').click();
    await page.locator('[data-gymsel="A"]').click();
    const leg = page.locator('.gx').filter({ hasText: 'Leg press' }).first();
    await expect(leg.locator('[data-grep]')).toHaveCount(2);
    await expect(leg).toContainText('Lehčí týden: stačí 2 série po 12');
    await page.locator('[data-gymsave]').click();
    const w = (await stored(page)).workouts.at(-1);
    expect(w.light).toBe(true);
    expect(w.ex[0].kg).toBeLessThanOrEqual(35); expect(w.ex[0].kg).toBeGreaterThanOrEqual(25);
    expect(w.ex[0].reps).toEqual([12, 12]);
    await page.locator('[data-light="off"]').click();
    await page.locator('[data-gymsel="A"]').click();
    await expect(leg).toContainText('minule 50 kg');
    await expect(leg.locator('[data-grep]')).toHaveCount(3);
  });
});

test.describe('Rychlá záchrana', () => {
  test('všechna jídla mají známé suroviny, postup a do 10 minut', async ({ page }) => {
    await openApp(page);
    expect(await page.evaluate(() => { const w = window as any; return w.RESCUE.filter((r: any) => r.min > 10 || !r.steps.length || r.items.some(([n]: any) => !w.FOODS.some((f: any) => f.n === n))).map((r: any) => r.dish); })).toEqual([]);
  });
  test('vymění jen dnešní jídlo, drží kalorie, zítra upozorní a jde vrátit', async ({ page }) => {
    await openApp(page, { day: 2 });
    const lunch = page.locator('.meal.mk-obed'), before = await lunch.locator('.dish').textContent();
    const kcal = async () => parseInt((await lunch.locator('.kc').textContent())!.replace(/\s/g, ''));
    const k0 = await kcal();
    await lunch.locator('[data-rescue]').click();
    await page.locator('#rescue summary').first().click();
    await expect(page.locator('#rescue details[open] .ingr li').nth(1)).toBeVisible();
    await expect(page.locator('#rescue details[open] .ingr')).toHaveText(/manžel.*\d+\sg/s);
    await page.locator('#rescue details[open] [data-resc]').click();
    await expect(lunch.locator('.dish')).toContainText('Rychl');
    await expect(lunch.locator('[data-rescue]')).toHaveCount(0);
    expect(Math.abs(await kcal() - k0)).toBeLessThan(k0 * .06);
    await page.locator('[data-day="3"]').click();
    await expect(lunch.locator('.dish')).toHaveText(before!);
    await expect(lunch.locator('.note')).toContainText('uvař to až dnes');
    await page.locator('[data-day="2"]').click();
    await page.getByRole('button', { name: 'Zpět', exact: true }).click();
    await expect(lunch.locator('.dish')).toHaveText(before!);
  });
  test('u snídaně, u minulého dne a u snědeného jídla se nenabízí', async ({ page }) => {
    await openApp(page, { day: 2 });
    await expect(page.locator('[data-rescue]')).toHaveCount(2);
    await page.locator('.meal.mk-obed [data-eat]').click();
    await expect(page.locator('[data-rescue]')).toHaveCount(1);
    await page.locator('[data-day="0"]').click();
    await expect(page.locator('[data-rescue]')).toHaveCount(0);
  });
});

test('zbytky: najde recepty, seřadí je a zbytky si pamatuje', async ({ page }) => {
  await openApp(page); await openTab(page, 'recipes');
  await page.locator('[data-leftopen]').click();
  await page.locator('#leftIn').fill('paprika'); await page.keyboard.press('Enter');
  await page.getByRole('button', { name: '+ šunka' }).click();
  const rows = page.locator('#left .llist li');
  await expect(rows.first()).toContainText('✓'); await expect(rows.first()).toContainText('paprika'); await expect(rows.first()).toContainText('šunka');
  await page.locator('#leftIn').fill('xyzq'); await page.keyboard.press('Enter');
  await expect(page.locator('#left')).toContainText('Tohle tu není');
  expect((await stored(page)).left).toHaveLength(2);
  await page.reload(); await openTab(page, 'recipes'); await page.locator('[data-leftopen]').click();
  await expect(page.locator('#left [data-left="del"]')).toHaveCount(2);
  for (let i = 0; i < 3; i++) { await rows.nth(i).locator('button').click(); await expect(page.locator('#modalBody .steps, #modalBody .muted').first()).toBeVisible(); await expect(page.locator('#rcBox')).toBeVisible(); await page.keyboard.press('Escape'); await page.locator('[data-leftopen]').click(); }
  await page.locator('[data-left="clear"]').click();
  await expect(rows).toHaveCount(0);
});

for (const scheme of ['light', 'dark'] as const) test(`nová okna nepřetékají na 320 px a jsou přístupná (${scheme})`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme }); await page.setViewportSize({ width: 320, height: 640 });
  await fakeSpeech(page); await openApp(page, { day: 2, workouts: gymWeeks(6), left: ['Paprika', 'Vejce'] });
  const ok = async () => {
    expect(await page.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('#modal')].map(m => m.scrollWidth - m.clientWidth)))).toBeLessThanOrEqual(0);
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => v.id + ': ' + v.nodes[0].html.slice(0, 90))).toEqual([]);
  };
  await page.locator('[data-rescue]').first().click(); await page.locator('#rescue summary').first().click(); await ok(); await page.keyboard.press('Escape');
  await openTab(page, 'recipes'); await page.locator('[data-leftopen]').click(); await ok(); await page.keyboard.press('Escape');
  await openTab(page, 'gym'); await ok();
  await openTab(page, 'learn'); await page.locator('.seg [data-lpart="exam"]').click(); await ok();
  await page.locator('[data-play="week"]').click(); await page.evaluate(() => (window as any).sayEnd()); await ok(); await page.keyboard.press('Escape');
  await page.locator('[data-mock]').click(); await page.locator('[data-mock="done"]').click(); await ok();
});
