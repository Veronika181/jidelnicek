import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, profile } from './fixtures';

const at = (page: Page, d: string) => page.clock.setFixedTime(new Date(`${d}T09:00:00+01:00`));
const ALL = { 0: true, 1: true, 2: true, 3: true, 4: true };
const days = (from: string, n: number, v: unknown) => Object.fromEntries([...Array(n)].map((_, i) => [new Date(Date.parse(from + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10), v]));
/** Vymyšlené dva měsíce: v lednu 20 dní celých a 8 částečných, v únoru všechno. */
const data = {
  profile: { ...profile, gymDays: '4', trainerDays: '2' },
  weights: [{ date: '2027-01-04', kg: 90 }, { date: '2027-01-31', kg: 87 }, { date: '2027-02-28', kg: 85 }],
  measures: [{ date: '2027-01-04', pas: 100, boky: 110 }, { date: '2027-01-30', pas: 97, boky: 109 }],
  eaten: { ...days('2027-01-04', 20, ALL), ...days('2027-01-24', 8, { 0: true }), ...days('2027-02-01', 28, ALL) },
  water: { ...days('2027-01-04', 28, 4), ...days('2027-02-01', 28, 8) },
  workouts: [{ date: '2027-01-06', plan: 'T', ex: [] }, { date: '2027-01-08', plan: 'A', ex: [{ n: 'Leg press', kg: 40, reps: [15, 15, 15] }] }, { date: '2027-02-05', plan: 'A', ex: [{ n: 'Leg press', kg: 50, reps: [15, 15, 15] }] }, { date: '2027-01-10', plan: 'D', ex: [] }],
};
const card = (page: Page) => page.locator('#monthcard');
const stat = (page: Page, l: string) => card(page).locator('.stat', { hasText: l }).locator('.v');

test('před startem jen řekne, kdy se začne plnit', async ({ page }) => {
  await at(page, '2026-12-29'); await openApp(page); await openTab(page, 'weight');
  await expect(card(page)).toContainText('První bude leden');
  await expect(card(page).locator('.stat')).toHaveCount(0);
});

test('začátkem února ukáže celý leden se správnými součty', async ({ page }) => {
  await at(page, '2027-02-03'); await openApp(page, data); await openTab(page, 'weight');
  await expect(card(page)).toContainText('Leden 2027');
  await expect(stat(page, 'váha, teď')).toHaveText('−3 kg');
  await expect(stat(page, 'pas')).toHaveText('−3 cm');
  await expect(stat(page, 'dní celých')).toHaveText('20/28');
  await expect(stat(page, 'jídel podle plánu')).toHaveText('77 %'); // 108 ze 140
  await expect(stat(page, 'tréninky ve fitku')).toHaveText('2/8');
  await expect(stat(page, 'cvičení doma')).toHaveText('1');
  await expect(stat(page, 'sklenic vody')).toHaveText('4');
  await expect(card(page).locator('.md-full')).toHaveCount(20);
  await expect(card(page).locator('.md-part')).toHaveCount(8);
  await expect(card(page).locator('.md-x')).toHaveCount(3); // 1.–3. ledna je před startem
  await expect(card(page)).toContainText('Naplánuj si tréninky');
  await expect(card(page).locator('[data-monthnav="-1"]')).toBeDisabled();
});

test('další měsíc: srovnání s minulým, rekordy a šipky', async ({ page }) => {
  await at(page, '2027-03-02'); await openApp(page, data); await openTab(page, 'weight');
  await expect(card(page)).toContainText('Únor 2027');
  await expect(stat(page, 'váha, teď')).toHaveText('−2 kg');
  await expect(card(page)).toContainText('váha −3 kg → −2 kg');
  await expect(card(page)).toContainText('jídla podle plánu 77 % → 100 %');
  await expect(card(page)).toContainText('Leg press 50 kg');
  await card(page).locator('[data-monthnav="1"]').click();
  await expect(card(page)).toContainText('Březen 2027 (probíhá)');
  await expect(card(page).locator('[data-monthnav="1"]')).toBeDisabled();
  await expect(card(page).locator('[data-monthnav="-1"]')).toBeFocused();
  await card(page).locator('[data-monthnav="-1"]').click();
  await expect(card(page)).toContainText('Únor 2027');
});

test('pauza a nedokončený dnešek výsledek nekazí', async ({ page }) => {
  await at(page, '2027-01-20');
  await openApp(page, { ...data, eaten: { ...days('2027-01-04', 7, ALL), ...days('2027-01-15', 5, ALL), '2027-01-20': { 0: true } }, pauses: [{ id: 'p1', from: '2027-01-11', to: '2027-01-14', at: 1 }] });
  await openTab(page, 'weight');
  await expect(stat(page, 'dní celých')).toHaveText('12/12');
  await expect(card(page).locator('.md-off')).toHaveCount(4);
  await expect(card(page)).toContainText('(probíhá)');
});

test('vytiskne se jen zvolený měsíc', async ({ page }) => {
  await at(page, '2027-02-03'); await openApp(page, data);
  await page.evaluate(() => { window.print = () => {}; });
  await openTab(page, 'weight');
  await card(page).locator('[data-monthprint]').click();
  await expect(page.locator('#report h1')).toHaveText('Leden 2027');
  await expect(page.locator('#report .mcal')).toHaveCount(1);
  await expect(page.locator('#report button')).toHaveCount(0);
});
