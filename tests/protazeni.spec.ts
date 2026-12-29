import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored, TODAY } from './fixtures';
import type { Page } from '@playwright/test';

const act = (page: Page, a: string) => page.locator(`#guide [data-gw="${a}"]`);
const at = (page: Page, s: number) => page.clock.setFixedTime(new Date(Date.parse(`${TODAY}T09:00:00+01:00`) + s * 1000));
const open = async (page: Page, data = {}, plan = 'A') => { await openApp(page, data); await openTab(page, 'gym'); await page.locator(`[data-gymsel="${plan}"]`).click(); };
const start = (page: Page) => page.locator('#todayGym [data-gwstart]:not([data-short])').click();
const done = { workouts: [{ date: TODAY, plan: 'A', ex: [{ n: 'Leg press', kg: 50, reps: [15, 15, 15] }] }] };

test('obsazený stroj: cvik jde odložit na konec a plán zůstane stejný', async ({ page }) => {
  await open(page); await start(page);
  await act(page, 'done').click(); await act(page, 'busy').click();
  await expect(act(page, 'swap')).toHaveCount(0); // rozcvičený cvik se už nevyměňuje
  await act(page, 'later').click();
  await expect(page.locator('#guide h2')).not.toHaveText('Leg press'); await expect(page.locator('#guide')).toContainText('Cvik 1 z 7');
  for (let i = 0; i < 6; i++) await act(page, 'next').click();
  await expect(page.locator('#guide h2')).toHaveText('Leg press'); await expect(page.locator('.gwsets .done')).toHaveCount(1);
  await act(page, 'busy').click(); await expect(act(page, 'later')).toHaveCount(0); await expect(page.locator('.gwbusy')).toContainText('poslední cvik');
  await act(page, 'save').click();
  expect((await stored(page)).train ?? null).toBeNull();
  await page.locator('[data-gymsel="A"]').click(); // po áčku appka nabízí béčko
  await expect(page.locator('.gx .gn b').first()).toHaveText('Leg press');
});

test('obsazený stroj: náhrada je na podobné svaly, jen pro dnešek a uloží se', async ({ page }) => {
  await open(page); await start(page);
  await page.locator('#gwNote').fill('sedačka 4');
  await act(page, 'busy').click();
  const l = await act(page, 'swap').allTextContents(); expect(l.length).toBeGreaterThan(0); expect(l.join()).not.toMatch(/gum|1,5 kg|kuchyň/);
  const name = await act(page, 'swap').first().getAttribute('data-n');
  await act(page, 'swap').first().click();
  await expect(page.locator('#guide h2')).toHaveText(name!); await expect(page.locator('#gwNote')).toHaveValue('');
  await act(page, 'done').click();
  for (let i = 0; i < 6; i++) await act(page, 'next').click();
  await act(page, 'save').click();
  const s = await stored(page);
  expect(s.workouts[0].ex.map((e: any) => e.n)).toEqual([name]); expect(s.gymNotes['Leg press']).toBe('sedačka 4');
  await page.locator('[data-gymsel="A"]').click(); // po áčku appka nabízí béčko
  await expect(page.locator('.gx .gn b').first()).toHaveText('Leg press');
});

test('zahřátí odpočítá 5 minut a po první sérii zmizí', async ({ page }) => {
  await open(page); await start(page);
  await act(page, 'warm').click();
  await expect(page.locator('.gwrest')).toContainText('zahřátí'); await expect(page.locator('.gwclock')).toHaveText('5:00');
  await at(page, 301); await expect(page.locator('.gwclock')).toHaveCount(0);
  await act(page, 'done').click();
  await expect(page.locator('.gwrest')).toContainText('pauza'); await expect(act(page, 'warm')).toHaveCount(0);
});

test('po třetí sérii ukáže, co bude potom', async ({ page }) => {
  await open(page); await start(page);
  for (let i = 0; i < 3; i++) await act(page, 'done').click();
  const t = await page.locator('#guide .center .muted').first().textContent();
  await act(page, 'next').click();
  expect(t).toBe('Potom: ' + await page.locator('#guide h2').textContent());
});

test('protažení: jen po tréninku, na svaly, které pracovaly, a po dokončení zmizí', async ({ page }) => {
  await open(page); await expect(page.locator('#stretchCard')).toHaveCount(0);
  await page.evaluate(([k, v]) => { const s = JSON.parse(localStorage.getItem(k)!); s.workouts = v; localStorage.setItem(k, JSON.stringify(s)); }, ['jidelnicek-v1', done.workouts] as any);
  await page.reload(); await openTab(page, 'gym');
  await page.locator('[data-ststart]').click();
  await expect(page.locator('#stretch h2')).toContainText(/Stehna|Zadek|Vnitřní/);
  await page.locator('[data-st="go"]').click(); await expect(page.locator('#stretch .gwclock')).toHaveText('0:30');
  await at(page, 31); await expect(page.locator('#stretch')).toContainText('✓ Hotovo');
  while (await page.locator('[data-st="next"]').count()) await page.locator('[data-st="next"]').click();
  await page.locator('[data-st="end"]').click();
  await expect(page.locator('#modal')).toBeHidden(); await expect(page.locator('#stretchCard')).toHaveCount(0);
  await page.reload(); await openTab(page, 'gym'); await expect(page.locator('#stretchCard')).toHaveCount(0);
});

test('po tréninku s trenérem nabídne protažení celého těla', async ({ page }) => {
  await open(page, { workouts: [{ date: TODAY, plan: 'T', ex: [] }] });
  await expect(page.locator('#stretchCard')).toContainText('5 cviků');
});

for (const scheme of ['light', 'dark'] as const) test(`nová okna ve fitku na 320 px (${scheme})`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme }); await page.setViewportSize({ width: 320, height: 640 });
  await open(page, done);
  const ok = async () => {
    expect(await page.evaluate(() => { const m = document.querySelector('#modal')!; return Math.max(document.documentElement.scrollWidth - innerWidth, m.scrollWidth - m.clientWidth); })).toBeLessThanOrEqual(0);
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => v.id + ': ' + v.nodes[0].html.slice(0, 90))).toEqual([]);
  };
  await ok(); await page.locator('[data-ststart]').click(); await page.locator('[data-st="go"]').click(); await ok(); await page.keyboard.press('Escape');
  await start(page); await act(page, 'busy').click(); await ok();
});
