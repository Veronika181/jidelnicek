import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, stored, profile, KEY } from './fixtures';

const at = (page: Page, d: string) => page.clock.setFixedTime(new Date(`${d}T09:00:00+01:00`));
const W = (...l: [string, number][]) => l.map(([date, kg]) => ({ date, kg }));
const cyc = (...l: string[]) => l.map(date => ({ date }));
const box = (page: Page) => page.locator('#cycle');

test('první den se zapíše, odhadne další a jde smazat i vrátit', async ({ page }) => {
  await openApp(page); await openTab(page, 'weight');
  await box(page).locator('summary').click();
  await page.locator('#cycDate').fill('2027-01-02');
  await box(page).getByRole('button', { name: 'Zapsat první den' }).click();
  await expect(box(page)).toContainText('5. den');
  await expect(box(page)).toContainText('kolem 30. 1.');
  await page.locator('#cycDate').fill('2027-01-05');
  await box(page).getByRole('button', { name: 'Zapsat první den' }).click();
  await expect(page.locator('#cycMsg')).toContainText('už máš zapsané');
  expect((await stored(page)).cycle).toEqual(cyc('2027-01-02'));
  await box(page).locator('[data-cycdel]').click();
  expect((await stored(page)).cycle).toEqual([]);
  await page.getByRole('button', { name: 'Zpět', exact: true }).click();
  await page.reload();
  expect((await stored(page)).cycle).toEqual(cyc('2027-01-02'));
});

test('když váha stoupne kolem menstruace, appka to vysvětlí', async ({ page }) => {
  await at(page, '2027-01-31');
  await openApp(page, { weights: W(['2027-01-24', 88], ['2027-01-31', 88.6]), cycle: cyc('2027-01-04') });
  await openTab(page, 'weight');
  await expect(page.locator('#waterNote')).toContainText('o 0,6 kg výš');
  await expect(page.locator('#waterNote')).toContainText('krátce před menstruací');
  await expect(page.locator('#sumcard')).toContainText('takže to může být jen voda');
  await expect(page.locator('.wlist [aria-label="kolem menstruace"]')).toHaveCount(1);
});

test('uprostřed cyklu a bez zápisu se na vodu nic nesvádí', async ({ page }) => {
  await at(page, '2027-01-17');
  await openApp(page, { weights: W(['2027-01-10', 88], ['2027-01-17', 88.6]), cycle: cyc('2027-01-04') });
  await openTab(page, 'weight');
  await expect(page.locator('#waterNote')).toHaveCount(0);
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)!); s.cycle = []; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await at(page, '2027-01-31'); await page.reload();
  await expect(page.locator('#waterNote')).toHaveCount(0);
  await expect(page.locator('.wlist [aria-label="kolem menstruace"]')).toHaveCount(0);
});

test('srovná váhu se stejnou částí minulého cyklu', async ({ page }) => {
  await at(page, '2027-02-07');
  await openApp(page, { weights: W(['2027-01-10', 89.5], ['2027-01-24', 87.5], ['2027-02-07', 87.8]), cycle: cyc('2027-01-07', '2027-02-04') });
  await openTab(page, 'weight'); await box(page).locator('summary').click();
  await expect(box(page)).toContainText('10. 1. 89,5 kg, 7. 2. 87,8 kg');
  await expect(box(page)).toContainText('o 1,7 kg míň');
});

test('po dlouhé době neodhaduje a poradí lékaře', async ({ page }) => {
  await at(page, '2027-04-20'); await openApp(page, { cycle: cyc('2027-01-07') });
  await openTab(page, 'weight'); await box(page).locator('summary').click();
  await expect(box(page)).toContainText('gynekolog');
  await expect(box(page)).not.toContainText('Další čekej');
});

test('poškozené datum appku nerozbije', async ({ page }) => {
  await openApp(page, { cycle: [{ date: '0002-01-01' }, null, { date: 'x' }, { date: '2027-01-02' }] });
  await openTab(page, 'weight');
  await expect(box(page)).toContainText('5. den');
});

test('data z mobilu a z počítače se spojí a smazané datum se nevrátí', async ({ page }) => {
  await openApp(page, { savedAt: 5, cycle: cyc('2027-01-02'), del: { 'y:2026-12-10': 5 } });
  await openTab(page, 'profile');
  await page.locator('#importFile').setInputFiles({ name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ profile, savedAt: 1, cycle: cyc('2026-11-08', '2026-12-10') })) });
  await expect.poll(async () => (await stored(page)).cycle.map((c: { date: string }) => c.date).sort()).toEqual(['2026-11-08', '2027-01-02']);
});
