import { test, expect, openApp, openTab, stored, profile } from './fixtures';
import type { Page } from '@playwright/test';

// Vymyšlená osoba z fixtures: výdej podle vzorce 2 125 kcal, cíl 1 530 kcal.
const all = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1 };
const day = (i: number) => new Date(Date.UTC(2027, 0, 4 + i)).toISOString().slice(0, 10); // 0 = 4. 1. 2027
const eatenDays = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [day(i), all]));
const weekly = (kgs: number[]) => kgs.map((kg, i) => ({ date: day(i * 7), kg }));

/** Pátý týden, pondělí 1. 2. 2027, záložka s váhou. */
async function openWeek5(page: Page, kgs: number[], extra: Record<string, unknown> = {}) {
  await page.clock.setFixedTime(new Date('2027-02-01T09:00:00+01:00'));
  await openApp(page, { weights: weekly(kgs), eaten: eatenDays(28), ...extra });
  await openTab(page, 'weight');
}
const calib = (page: Page) => page.locator('#calib');
const goalOf = async (page: Page) => (await stored(page)).fitKcal;

test.describe('Cíl podle skutečného hubnutí', () => {
  test('bez dost vážení jen řekne, co chybí', async ({ page }) => {
    await openWeek5(page, [90, 89.5]);
    await expect(calib(page)).toContainText('starší než 14 dní');
    await expect(calib(page).locator('button')).toHaveCount(0);
  });

  test('první týden se nepočítá', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-25T09:00:00+01:00'));
    await openApp(page, { weights: weekly([90, 88, 87.5, 87]), eaten: eatenDays(21) });
    await openTab(page, 'weight');
    await expect(calib(page)).toContainText('aspoň 1 vážení');
  });

  test('bez zapsaného jídla nic nenavrhne', async ({ page }) => {
    await openWeek5(page, [90, 89, 89, 89, 89], { eaten: eatenDays(12) });
    await expect(calib(page)).toContainText('5 z 21 dní');
    await expect(calib(page).locator('button')).toHaveCount(0);
  });

  test('když váha stojí, navrhne nižší cíl, upraví porce a jde vrátit', async ({ page }) => {
    await openWeek5(page, [90, 89, 89, 89, 89]);
    await expect(calib(page)).toContainText('váha stojí');
    const btn = calib(page).locator('[data-calib]');
    const adj = Number(await btn.getAttribute('data-calib'));
    expect(adj).toBeLessThan(0);
    expect(adj).toBeGreaterThanOrEqual(-150);
    await btn.click();
    const s = await stored(page);
    expect(s.profile.tdeeAdj).toBe(adj);
    expect(s.fitKcal).toBeGreaterThanOrEqual(1400);
    expect(s.fitAt).toBe('2027-02-01');
    // hned po změně nesmí navrhovat další snížení
    await expect(calib(page).locator('button')).toHaveCount(0);
    await page.locator('#toast button').click();
    const back = await stored(page);
    expect(back.profile.tdeeAdj).toBe(0);
    expect(back.fitKcal).toBe(0);
    expect(back.plans).toEqual({});
  });

  test('když hubneš rychleji, navrhne víc jídla', async ({ page }) => {
    await openWeek5(page, [90, 88.6, 87.2, 85.8, 84.4]);
    await expect(calib(page)).toContainText('Hubneš rychleji');
    const before = Number(await calib(page).locator('[data-calib]').getAttribute('data-calib'));
    expect(before).toBeGreaterThan(0);
    await calib(page).locator('[data-calib]').click();
    expect(await goalOf(page)).toBeGreaterThan(1400);
  });

  test('pod 1 400 kcal cíl nesníží a poradí chůzi', async ({ page }) => {
    await openWeek5(page, [70, 69, 69, 69, 69], { profile: { ...profile, weight: '70', height: '165', goal: '62' } });
    await expect(calib(page)).toContainText('níž už nejdu');
    await expect(calib(page).locator('button')).toHaveCount(0);
  });

  test('úprava jde zrušit v Profilu', async ({ page }) => {
    await openApp(page, { profile: { ...profile, tdeeAdj: -100 } });
    await openTab(page, 'profile');
    await expect(page.locator('#tg')).toContainText('−100 kcal');
    await page.locator('#tg [data-calib="0"]').click();
    expect((await stored(page)).profile.tdeeAdj).toBe(0);
    await expect(page.locator('#tg')).not.toContainText('Zrušit úpravu');
  });
});

test.describe('Tempo hubnutí', () => {
  test('na hranici 1 400 kcal počítá se skutečným deficitem', async ({ page }) => {
    // vzorec: 10×70 + 6,25×165 − 5×35 − 161 = 1 395,25; ×1,3 = 1 814; −1 400 = 414 kcal → 0,4 kg
    await openApp(page, { profile: { ...profile, weight: '70', height: '165', goal: '62' } });
    await openTab(page, 'profile');
    await expect(page.locator('#tg')).toContainText('Tempo 0,4 kg za týden');
    await expect(page.locator('#tg')).toContainText('cíl nejde');
  });

  test('nad hranicí platí zadaný deficit', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'profile');
    await expect(page.locator('#tg')).toContainText('Tempo 0,5 kg za týden');
    await expect(page.locator('#tg')).not.toContainText('cíl nejde');
  });

  test('výdej pod hranicí neukáže nesmyslný počet týdnů', async ({ page }) => {
    await openApp(page, { profile: { ...profile, weight: '46', height: '150', age: '60', goal: '44', act: 1.2 } });
    await openTab(page, 'profile');
    await expect(page.locator('#tg')).toContainText('Tempo 0 kg za týden');
    await expect(page.locator('#tg')).not.toContainText(/Infinity|NaN|∞|-\d/);
  });
});

test.describe('Týdenní cíl chůze', () => {
  test('bez vlastního cíle platí tabulka pro pás', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'gym');
    await expect(page.locator('#walkGoal')).toContainText('cíl 50 min');
    await page.locator('[data-quickwalk="30"]').click();
    await expect(page.locator('#walkGoal')).toContainText('zbývá 20 min');
    await page.locator('[data-quickwalk="20"]').click();
    await expect(page.locator('#walkGoal')).toContainText('cíl splněný');
  });

  test('vlastní cíl z Profilu a odhad úbytku', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'profile');
    await page.locator('#p_walkGoal').fill('600');
    await openTab(page, 'gym');
    await expect(page.locator('#walkGoal')).toContainText('cíl 600 min');
    await expect(page.locator('#walkGoal')).toContainText('130–190 g');
  });
});
