import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored, profile } from './fixtures';

const P = { ...profile, planStart: '2027-01-04', gymDays: '4', trainerDays: '2', walkDays: '0', homeDays: '6' };
const open = async (page: Page, day: string, state = {}) => { await page.clock.setFixedTime(new Date(`${day}T09:00:00+01:00`)); await openApp(page, { profile: P, ...state }); await openTab(page, 'gym'); };
const home = async (page: Page, day: string, state = {}) => { await open(page, day, state); await page.locator('[data-gymsel="D"]').click(); };

test('každá etapa má videa od Pamely, která appka zná', async ({ page }) => {
  await open(page, '2027-01-06'); await page.locator('[data-moveplan]').click();
  for (const [i, n] of [[0, 1], [1, 1], [2, 2], [3, 4], [4, 1]]) { await page.locator(`[data-mp="${i}"]`).click(); await expect(page.locator('#mpPam .vid a')).toHaveCount(n); }
  const bad = await page.evaluate(() => { const w = window as any, V = Object.values(w.VIDEOS).flat() as any[]; return w.MOVE_PLAN.flatMap((f: any) => f.pam.flat()).filter((id: string) => V.find(v => v[0] === id)?.[3] !== 'Pamela Reif'); });
  expect(bad).toEqual([]);
});

for (const [day, name] of [['2027-03-03', 'Zadek, šetrné ke kolenům'], ['2027-03-10', 'Nohy a zadek s přestávkami']]) test(`videa se střídají po týdnech (${day})`, async ({ page }) => {
  await home(page, day); await expect(page.locator('#pamTip summary')).toContainText(name); await expect(page.locator('#pamTip .vid')).toHaveCount(2);
});

test('video se dá na kartě Doma zapsat a karta zůstane otevřená', async ({ page }) => {
  await home(page, '2027-02-07'); await page.locator('#pamTip summary').click(); await page.locator('#pamTip [data-viddone]').first().click();
  expect((await stored(page)).workouts).toEqual([{ date: '2027-02-07', plan: 'D', ex: [], note: 'Celé tělo s přestávkami (Pamela Reif)' }]);
  await expect(page.locator('#pamTip')).toHaveAttribute('open', ''); await expect(page.locator('#pamTip')).toContainText('✓ 1×');
  await page.locator('#pamTip [data-viddone]').nth(1).click(); expect((await stored(page)).workouts).toHaveLength(2);
});

test('tisk etapy má i videa', async ({ page }) => {
  await open(page, '2027-02-03'); await page.evaluate(() => { window.print = () => {}; }); await page.locator('[data-moveplan]').click(); await page.locator('[data-mpprint]').click();
  await expect(page.locator('#report')).toContainText('Videa od Pamely: Celé tělo s přestávkami (11 min) a potom Břicho pro začátečníky (10 min)');
});

for (const theme of ['light', 'dark']) test(`videa se vejdou na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await home(page, '2027-03-03', { theme }); await page.addStyleTag({ content: '#pamTip *, #mpPam * { letter-spacing: .6px; }' });
  await page.locator('#pamTip summary').click(); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const axe = async (s: string) => (await new AxeBuilder({ page }).include(s).withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].target}`);
  expect(await axe('#pamTip')).toEqual([]); await page.locator('[data-moveplan]').click(); expect(await axe('#mpPam')).toEqual([]);
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
});
