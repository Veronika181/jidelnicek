import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored, profile } from './fixtures';

const P = { ...profile, gymDays: '4', trainerDays: '2', walkDays: '0', homeDays: '' };
const open = async (page: Page, day: string, state = {}) => {
  await page.clock.setFixedTime(new Date(`${day}T09:00:00+01:00`)); await openApp(page, { profile: P, ...state }); await openTab(page, 'gym'); await page.locator('[data-moveplan]').click();
};
const day = (page: Page, i: number) => page.locator('.mpweek tr').nth(i);

test('první týdny nic nepřidávají a pevné dny sedí', async ({ page }) => {
  await open(page, '2027-01-06');
  await expect(page.locator('.mpsteps .on')).toContainText('1.–2. týden · teď');
  await expect(day(page, 0)).toContainText('Procházka'); await expect(day(page, 2)).toContainText('Trenér'); await expect(day(page, 4)).toContainText('Posilovna');
  await expect(day(page, 5)).toContainText('Volno'); await expect(page.locator('.mpweek')).not.toContainText('Doma');
});

test('každá etapa má všech 5 částí a aspoň jeden den bez tréninku', async ({ page }) => {
  await open(page, '2027-01-06');
  for (let i = 0; i < 5; i++) {
    await page.locator(`[data-mp="${i}"]`).click(); await expect(page.locator('.mppart')).toHaveCount(5); await expect(page.locator('.mpweek tr')).toHaveCount(7);
    expect(await page.locator('.mpweek tr', { hasText: /Volno|Bez tréninku/ }).count()).toBeGreaterThan(0);
    await expect(page.locator('.mpweek tr', { hasText: '🏋️' })).toHaveCount(2);
  }
  await expect(page.locator('.mpweek tr', { hasText: '🏃' })).toHaveCount(2); await expect(page.locator('.mpweek')).not.toContainText('Procházka');
  await expect(page.locator('.mpweek')).not.toContainText('Svižná chůze');
});

test('kdo běhá, má na pásu jen pohodovou chůzi', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-04-07T09:00:00+02:00')); await openApp(page, { profile: P, walks: [{ id: 1, date: '2027-04-05', min: 28, kind: 'beh', run: 1 }] }); await openTab(page, 'gym');
  await expect(page.locator('#belt')).toContainText('jen pohodově'); await expect(page.locator('#belt .vid.now')).toHaveCount(0);
});

test('nastavení dnů uloží procházky i cvičení doma', async ({ page }) => {
  await open(page, '2027-02-03'); await expect(page.locator('.mpsteps .on')).toContainText('5.–8. týden · teď');
  await page.locator('[data-mpset]').click(); const p = (await stored(page)).profile;
  expect(p.walkDays.split(',')).toHaveLength(2); expect(p.homeDays.split(',')).toHaveLength(1); expect(['2', '4']).not.toContain(p.homeDays);
  await page.locator('[data-moveplan]').click(); await expect(page.locator('[data-mpset]')).toHaveCount(0);
});

test('Otevřít skočí na kartu a tisk se vejde na jednu stranu', async ({ page }) => {
  await open(page, '2027-01-06'); await page.evaluate(() => { window.print = () => {}; });
  await page.locator('[data-mpprint]').click(); await expect(page.locator('#report h1')).toContainText('Plán pohybu'); await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.locator('[data-mpgo="#run"]').click(); await expect(page.locator('#modal')).not.toBeVisible(); await expect(page.locator('#run details').first()).toHaveAttribute('open', '');
});

for (const theme of ['light', 'dark']) test(`plán na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await open(page, '2027-03-03', { theme }); await page.addStyleTag({ content: '#mplan * { letter-spacing: .6px; }' });
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).include('#modal').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
});
