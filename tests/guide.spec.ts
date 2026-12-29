import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, profile, stored } from './fixtures';

const open = async (page: Page, state = {}, plan = 'A') => {
  await openApp(page, { profile, ...state });
  await openTab(page, 'gym');
  await page.locator(`[data-gymsel="${plan}"]`).click();
};
const act = (page: Page, a: string) => page.locator(`#guide [data-gw="${a}"]`);
const start = (page: Page) => page.locator('#todayGym [data-gwstart]:not([data-short])').click();

test.describe('Průvodce tréninkem', () => {
  test('série, pauza, uložení a návrat přes Zpět', async ({ page }) => {
    await open(page);
    await start(page);
    await expect(page.locator('#guide h2')).toHaveText('Leg press');
    await expect(page.locator('#gwKg')).toHaveText('20 kg');
    await act(page, 'kg+').click();
    await expect(page.locator('#gwKg')).toHaveText('25 kg');
    await act(page, 'r+').click();
    await act(page, 'done').click();
    await expect(page.locator('.gwclock')).toHaveText(/1:(30|2\d)/);
    await act(page, 'skip').click();
    await expect(page.locator('.gwclock')).toHaveCount(0);
    await act(page, 'done').click();
    await act(page, 'done').click();
    await expect(page.locator('#guide')).toContainText('Hotovo, výborně');
    for (let i = 0; i < 6; i++) await act(page, 'next').click();
    await act(page, 'save').click();
    await expect(page.locator('#modal')).toBeHidden();
    // cviky bez hotové série se neukládají
    expect((await stored(page)).workouts.map((w: any) => [w.plan, w.ex])).toEqual([['A', [{ n: 'Leg press', kg: 25, reps: [16, 16, 16] }]]]);
    await page.getByRole('button', { name: 'Zpět', exact: true }).click();
    expect((await stored(page)).workouts).toHaveLength(0);
    await expect(page.locator('#todayGym [data-gwstart]:not([data-short])')).toContainText('Pokračovat');
  });

  test('rozdělaný trénink přežije zavření appky a jde zahodit', async ({ page }) => {
    await open(page);
    await start(page);
    await act(page, 'done').click();
    await page.reload();
    await openTab(page, 'gym');
    await expect(page.locator('#todayGym [data-gwstart]:not([data-short])')).toContainText('Pokračovat: Trénink A (cvik 1 z 7)');
    await start(page);
    await expect(page.locator('.gwsets .done')).toHaveCount(1);
    page.once('dialog', d => d.accept());
    await act(page, 'drop').click();
    await expect(page.locator('#todayGym [data-gwstart]:not([data-short])')).toContainText('Začít trénink');
    expect((await stored(page)).workouts ?? []).toHaveLength(0);
  });

  test('pauza i odpočet sekund samy doběhnou', async ({ page }) => {
    const at = (s: number) => page.clock.setFixedTime(new Date(Date.parse('2027-01-06T09:00:00+01:00') + s * 1000));
    await open(page);
    await start(page);
    await act(page, 'done').click();
    await at(60);
    await expect(page.locator('.gwclock')).toHaveText('0:30');
    await at(91);
    await expect(page.locator('.gwclock')).toHaveCount(0);
    for (let i = 0; i < 6; i++) await act(page, 'next').click();
    await act(page, 'hold').click();
    await expect(page.locator('.gwclock')).toHaveText('0:20');
    await at(112);
    await expect(page.locator('.gwsets .done')).toHaveText(['✓ 20 s']);
  });

  test('na telefonu je tlačítko hotové série vidět bez posouvání', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    // širší písmo, než má počítač s Windows: v telefonu se řádky můžou zalomit dřív
    await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.body.style.letterSpacing = '.06em'; }));
    await open(page);
    await start(page);
    await expect(act(page, 'done')).toBeInViewport({ ratio: 1 });
    await act(page, 'done').click();
    await page.locator('#modal').evaluate(m => { m.scrollTop = 0; });
    await expect(page.locator('.gwclock')).toBeInViewport({ ratio: 1 });
    await expect(act(page, 'done')).toBeInViewport({ ratio: 1 });
  });

  test('prázdný trénink se neuloží', async ({ page }) => {
    await open(page);
    await start(page);
    for (let i = 0; i < 6; i++) await act(page, 'next').click();
    await act(page, 'save').click();
    await expect(page.locator('#guide')).toBeVisible();
    expect((await stored(page)).workouts ?? []).toHaveLength(0);
  });

  test('nastavení stroje zůstane a vypíše se jako text', async ({ page }) => {
    await open(page);
    await start(page);
    await page.locator('#gwNote').fill('sedačka <b>4</b>');
    await act(page, 'next').click();
    await page.getByRole('button', { name: 'Zavřít' }).click();
    await expect(page.locator('.gx').first().locator('.gnote')).toContainText('sedačka <b>4</b>');
    expect((await stored(page)).gymNotes['Leg press']).toBe('sedačka <b>4</b>');
  });

  for (const [name, kg, reps, date, want] of [
    ['přidat', 30, [15, 15, 15], '2027-01-01', ['35 kg', '12']],
    ['zůstat', 30, [15, 12, 11], '2027-01-01', ['30 kg', '12']],
    ['ubrat', 30, [8, 7, 6], '2027-01-01', ['25 kg', '12']],
    ['po pauze', 50, [12, 12, 12], '2026-12-01', ['40 kg', '12']],
  ] as const) {
    test(`předvyplní stejnou váhu, jakou radí: ${name}`, async ({ page }) => {
      await open(page, { workouts: [{ date, plan: 'A', ex: [{ n: 'Leg press', kg, reps }] }] });
      await start(page);
      await expect(page.locator('#gwKg')).toHaveText(want[0]);
      await expect(page.locator('#gwReps')).toHaveText(want[1]);
      await expect(page.locator('#guide .gtip')).toContainText(want[0]);
    });
  }

  test('průvodce nemá vážné chyby přístupnosti a nepřetéká', async ({ page }) => {
    await open(page);
    await start(page);
    await act(page, 'done').click();
    const r = await new AxeBuilder({ page }).include('#modal').analyze();
    expect(r.violations.filter(v => ['serious', 'critical'].includes(v.impact ?? '')).map(v => v.id)).toEqual([]);
    expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  });
});

test.describe('Doma a můj týden', () => {
  test('cvičení doma se nepočítá do dvou tréninků ve fitku', async ({ page }) => {
    await open(page, {}, 'D');
    await expect(page.locator('.gx')).toHaveCount(6);
    await start(page);
    await act(page, 'done').click();
    for (let i = 0; i < 5; i++) await act(page, 'next').click();
    await act(page, 'save').click();
    await expect(page.locator('.hero .big').first()).toContainText('0 / 2');
    expect((await stored(page)).workouts[0].plan).toBe('D');
  });

  test('dny přidám klepnutím, dny fitka jsou zamčené', async ({ page }) => {
    await open(page, { profile: { ...profile, gymDays: '4', trainerDays: '2', walkDays: '0' } });
    await expect(page.locator('[data-mday="4"]')).toBeDisabled();
    await expect(page.locator('[data-mday="2"]')).toContainText('trenér');
    const sat = page.locator('[data-mday="5"]');
    await sat.click();
    await expect(sat).toContainText('chůze');
    await sat.click();
    await expect(sat).toContainText('doma');
    expect((await stored(page)).profile).toMatchObject({ walkDays: '0', homeDays: '5' });
    await sat.click();
    await expect(sat).toContainText('volno');
    expect((await stored(page)).profile).toMatchObject({ walkDays: '0', homeDays: '' });
  });
});

test.describe('Doma s gumou a činkami', () => {
  test('domácí trénink procvičí celé tělo a má návod na válec', async ({ page }) => {
    await open(page, {}, 'D');
    await expect(page.locator('.gbody')).toContainText('Procvičíš celé tělo');
    await page.locator('#roller summary').click();
    await expect(page.locator('#roller')).toContainText('Nejezdi po bedrech');
  });

  test('u gumy se nepíše váha a pauza je 45 sekund', async ({ page }) => {
    await open(page, {}, 'D');
    await expect(page.locator('[data-gkg]')).toHaveCount(1); // jen činky
    await start(page);
    await expect(page.locator('#guide h2')).toHaveText('Dřep s gumou nad koleny');
    await expect(page.locator('#gwKg')).toHaveCount(0);
    await expect(page.locator('#gwReps')).toHaveText('15');
    await act(page, 'done').click();
    await expect(page.locator('.gwclock')).toHaveText(/0:4\d/);
    for (let i = 0; i < 4; i++) await act(page, 'next').click();
    await expect(page.locator('#gwKg')).toHaveText('1,5 kg');
  });

  const n = 'Tlaky nad hlavu s činkami 1,5 kg', band = 'Veslování s gumou vsedě';
  const done = (date: string) => ({ workouts: [{ date, plan: 'D', ex: [{ n, kg: 1.5, reps: [15, 15, 15] }, { n: band, kg: 0, reps: [15, 15, 15] }] }] });
  const tipOf = (page: Page, x: string) => page.locator('.gx', { hasText: x }).locator('.gtip');

  test('s lehkými činkami neradí přidat váhu', async ({ page }) => {
    const tip = (x: string) => tipOf(page, x);
    await open(page, done('2027-01-01'), 'D');
    await expect(tip(n)).toContainText('Výborně! Dolů jdi na 3 vteřiny.');
    await expect(tip(band)).toContainText('silnější gumu');
    await expect(page.locator('.gx', { hasText: band })).not.toContainText('kg');
  });

  test('po dlouhé pauze začne s méně opakováními, ne s menší činkou', async ({ page }) => {
    await open(page, done('2026-12-01'), 'D');
    await expect(tipOf(page, n)).toContainText('stačí 10 opakování');
  });

  test('bez napsané váhy se uloží činky 1,5 kg', async ({ page }) => {
    await open(page, {}, 'D');
    await page.locator('[data-grep="4.0"]').fill('12');
    await page.locator('[data-gymsave]').click();
    expect((await stored(page)).workouts[0].ex).toEqual([{ n, kg: 1.5, reps: [12, 15, 15] }]);
  });

  test('nabídka doma má jen domácí cviky a ve fitku gumy nejsou', async ({ page }) => {
    await open(page, {}, 'D');
    await page.locator('[data-gadd=""]').click();
    await expect(page.locator('[data-pick="Biceps s činkami 1,5 kg"]')).toBeVisible();
    await expect(page.locator('[data-pick="Leg press"]')).toHaveCount(0);
    await open(page);
    await page.locator('[data-gadd=""]').click();
    await expect(page.locator('[data-pick="Biceps s činkami 1,5 kg"]')).toHaveCount(0);
    await expect(page.locator('[data-pick="Vstávání ze židle"]')).toBeVisible();
  });
});

test.describe('Cvičení podle videa', () => {
  test('video se zapíše jednou za den a nepočítá se do fitka', async ({ page }) => {
    await open(page, {}, 'D');
    await page.locator('[data-homemode="video"]').click();
    const first = page.locator('#todayGym .vid').first();
    await expect(first.locator('a')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=40e8lHzT5sI');
    await first.locator('[data-viddone]').click();
    await expect(first).toContainText('✓ 1×');
    await first.locator('[data-viddone]').click();
    const w = (await stored(page)).workouts;
    expect(w).toEqual([{ date: w[0].date, plan: 'D', ex: [], note: 'Celé tělo ve stoje (Zuzana Hoferica)' }]);
    await expect(page.locator('.hero .big').first()).toContainText('0 / 2');
    await expect(page.locator('.wnote')).toContainText('Celé tělo ve stoje');
    const r = await new AxeBuilder({ page }).include('#todayGym').analyze();
    expect(r.violations.filter(v => ['serious', 'critical'].includes(v.impact ?? '')).map(v => v.id)).toEqual([]);
    await page.locator('[data-homemode="own"]').click();
    await expect(page.locator('.gx')).toHaveCount(6);
  });

  test('videa mají platné a neopakované odkazy', async ({ page }) => {
    await openApp(page);
    const ids = await page.evaluate(() => Object.values((window as any).VIDEOS).flat().map((v: any) => v[0]));
    expect(ids.every((x: string) => /^[\w-]{11}$/.test(x))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
