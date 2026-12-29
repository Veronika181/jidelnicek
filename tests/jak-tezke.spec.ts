import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, profile, stored } from './fixtures';

const act = (page: Page, a: string) => page.locator(`#guide [data-gw="${a}"]`);
const rec = (reps: number[], f?: number, n = 'Leg press', kg = 40) => ({ workouts: [{ date: '2027-01-01', plan: 'A', ex: [{ n, kg, reps, ...(f ? { f } : {}) }] }] });
async function open(page: Page, state = {}) {
  await openApp(page, { profile, ...state });
  await openTab(page, 'gym');
  await page.locator('[data-gymsel="A"]').click();
}

// [opakování, jak těžké, čekaná váha, čekaná opakování]
for (const [reps, f, kg, next] of [[15, 0, 45, 12], [15, 2, 45, 12], [15, 3, 40, 15], [12, 1, 45, 12], [12, 0, 40, 13], [12, 3, 40, 12], [8, 3, 35, 12]]) {
  test(`po ${reps} opakováních (${['bez hodnocení', 'lehké', 'akorát', 'těžké'][f]}) navrhne ${kg} kg`, async ({ page }) => {
    await open(page, rec([reps, reps, reps], f));
    const tip = page.locator('.gx').first().locator('.gtip'); // rada a průvodce musí říkat totéž
    await expect(tip).toContainText(`${kg} kg`);
    await page.locator('#todayGym [data-gwstart]:not([data-short])').click();
    await expect(page.locator('#gwKg')).toHaveText(`${kg} kg`);
    await expect(page.locator('#gwReps')).toHaveText(`${next}`);
  });
}

test('v průvodci se uloží, co vybere, a jde to zrušit', async ({ page }) => {
  await open(page);
  await page.locator('#todayGym [data-gwstart]:not([data-short])').click();
  await expect(act(page, 'f3')).toHaveCount(0);
  for (let i = 0; i < 3; i++) await act(page, 'done').click();
  await act(page, 'f1').click();
  await expect(act(page, 'f1')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#modal .gfeel')).toContainText('přidáme váhu');
  await act(page, 'f3').click();
  await expect(act(page, 'f1')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#modal .gfeel')).toContainText('nic nepřidám');
  await act(page, 'undo').click();
  await act(page, 'done').click();
  await expect(act(page, 'f3')).toHaveAttribute('aria-pressed', 'false');
  await act(page, 'f3').click();
  for (let i = 0; i < 6; i++) await act(page, 'next').click();
  await act(page, 'save').click();
  expect((await stored(page)).workouts[0].ex).toEqual([{ n: 'Leg press', kg: 20, reps: [15, 15, 15], f: 3 }]);
});

test('při ručním zápisu se uloží a příště je vidět', async ({ page }) => {
  await open(page);
  await page.locator('[data-gkg="0"]').fill('30');
  await page.locator('[data-gfeel="0"]').selectOption('2');
  await page.locator('[data-gymsave]').click();
  expect((await stored(page)).workouts[0].ex[0].f).toBe(2);
  await page.locator('[data-gymsel="A"]').click();
  await expect(page.locator('.gx').first()).toContainText('akorát');
});
