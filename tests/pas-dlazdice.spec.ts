import { test, expect, openApp, stored } from './fixtures';

const at = async (page: any, day: string, extra = {}) => { await page.clock.setFixedTime(new Date(`${day}T13:00:00+01:00`)); await openApp(page, { profile: { planStart: '2027-01-04', gymDays: '4', trainerDays: '2' }, ...extra }); };
const tile = (page: any) => page.locator('.belt-tile');
const finish = async (page: any) => { while (await page.locator('[data-run="skip"]').count()) await page.locator('[data-run="skip"]').click(); await page.locator('[data-run="save"]').click(); };

test('chůze na pásu se spustí a zapíše přímo z hlavní stránky', async ({ page }) => {
  await at(page, '2027-01-05');
  await expect(tile(page)).toContainText('▶ 10 min');
  await tile(page).click();
  await expect(page.locator('#runner')).toContainText('Chůze 10 minut');
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(tile(page)).toContainText('pokračovat');
  await tile(page).click(); await finish(page);
  expect((await stored(page)).walks).toMatchObject([{ min: 10, kind: 'pas', date: '2027-01-05' }]);
  await expect(tile(page)).toContainText('✓ dnes splněno');
  await tile(page).click();
  await expect(page.locator('#belt')).toBeInViewport();
});

test('po pohodových kouscích nabídne svižnější trénink a pak je hotovo', async ({ page }) => {
  await at(page, '2027-02-15', { walks: [{ id: 1, date: '2027-02-15', min: 20, kind: 'pas' }] });
  await expect(tile(page)).toContainText('máš 20 z 40');
  await tile(page).click(); await finish(page);
  await expect(tile(page)).toContainText('Střídavá chůze');
  await tile(page).click(); await finish(page);
  await expect(tile(page)).toContainText('✓ dnes splněno');
});

test('dlaždice není před startem, o volném dni ani u jiného dne', async ({ page }) => {
  await at(page, '2027-01-03'); await expect(tile(page)).toHaveCount(0);
  await at(page, '2027-01-10'); await expect(tile(page)).toHaveCount(0);
  await at(page, '2027-01-05'); await expect(tile(page)).toHaveCount(1);
  await page.locator('[data-day="3"]').first().click(); await expect(tile(page)).toHaveCount(0);
});

test('na 320 px nic nepřetéká', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await at(page, '2027-02-15', { walks: [{ id: 1, date: '2027-02-15', min: 20, kind: 'pas' }] });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await tile(page).locator('small').evaluate((e: HTMLElement) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
});

test('v pauze dlaždice není', async ({ page }) => {
  await at(page, '2027-01-05', { pauses: [{ id: 'a', from: '2027-01-05', to: '', at: 1 }] });
  await expect(page.locator('.hero').first()).toBeVisible(); await expect(tile(page)).toHaveCount(0);
});
