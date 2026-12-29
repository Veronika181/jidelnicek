import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored, profile } from './fixtures';

const P = { ...profile, planStart: '2027-01-04', gymDays: '4', trainerDays: '2', walkDays: '0', homeDays: '6' };
const at = async (page: Page, day: string, state = {}) => { await page.clock.setFixedTime(new Date(`${day}T09:00:00+01:00`)); await openApp(page, { profile: P, ...state }); };
const open = async (page: Page) => { await page.locator('.moreacts summary').click(); await page.locator('.moreacts [data-fuel]').click(); };
const tile = (page: Page, k: string) => page.locator(`[data-tile="${k}"]`);
const dishes = (page: Page, i: number) => page.locator('.meal .dish').nth(i).innerText();

test('fitko ráno: před ním večeře z předchozího dne, po něm dnešní snídaně', async ({ page }) => {
  await at(page, '2027-01-06'); const br = await dishes(page, 0);
  await tile(page, 'gym').click(); await expect(page.locator('.fuelbox .after')).toContainText(br);
  await page.locator('[data-day="1"]').click(); const din = await dishes(page, 4); await page.locator('[data-day="2"]').click(); if (!(await page.locator('.fuelbox').count())) await tile(page, 'gym').click();
  await expect(page.locator('.fuelbox li').first()).toContainText(din);
});

test('změna času přepočítá týden, uloží se a zůstane', async ({ page }) => {
  await at(page, '2027-01-06'); await open(page);
  await expect(page.locator('#fuel .fuelday')).toHaveCount(4); await expect(page.locator('#fuelRun')).toContainText('Večeře');
  await page.locator('[data-fueltime="gym.o"]').click(); expect((await stored(page)).fuel.gym).toBe('o');
  await expect(page.locator('#fuel .fuelday').first()).toContainText('2–3 hodiny předem'); await expect(page.locator('[data-fueltime="gym.o"]')).toBeFocused();
  await page.locator('[data-fueltime="run.r"]').click(); await expect(page.locator('#fuelRun')).toContainText('Krátký běh zvládneš i bez jídla');
});

test('den s během má kartu s jídlem, dřív ne', async ({ page }) => {
  await at(page, '2027-04-12', { walks: [{ id: 1, date: '2027-04-08', min: 22, kind: 'beh', run: 1 }] });
  const d = await page.locator('.run-tile').count() ? 0 : 3; // dny běhu vybírá appka podle týdne
  if (d) await page.locator(`[data-day="${d}"]`).click();
  await tile(page, 'fuel').click(); await expect(page.locator('.gymtip')).toContainText(/běh/); await expect(page.locator('.fuelbox .after')).toContainText('Večeře');
});
test('před začátkem běhání karta běhu není', async ({ page }) => { await at(page, '2027-01-04'); await expect(page.locator('.planbar')).toBeVisible(); await expect(tile(page, 'fuel')).toHaveCount(0); });

test('tisk a cesta z karty Běh', async ({ page }) => {
  await at(page, '2027-01-06'); await page.evaluate(() => { window.print = () => {}; }); await openTab(page, 'gym');
  await page.locator('#run details').first().evaluate((d: HTMLDetailsElement) => { d.open = true; d.querySelectorAll('details').forEach(x => { x.open = true; }); }); await page.locator('#run [data-fuel]').click();
  await page.locator('[data-fuelprint]').click(); await expect(page.locator('#report h1')).toContainText('Jídlo kolem pohybu');
});

test('první kroky běhu jsou opravdu krátké', async ({ page }) => {
  await at(page, '2027-04-05'); await openTab(page, 'gym'); await page.locator('#run details').first().evaluate((d: HTMLDetailsElement) => { d.open = true; });
  await expect(page.locator('#run')).toContainText('Krok 1 z 14: 6× běh 15 vteřin'); await expect(page.locator('#run')).toContainText('asi 25 metrů');
  await page.locator('[data-runstep="2"]').click(); await expect(page.locator('#run')).toContainText('8× běh 20 vteřin');
});

for (const theme of ['light', 'dark']) test(`jídlo kolem pohybu na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await at(page, '2027-01-06', { theme }); await open(page); await page.addStyleTag({ content: '#fuel * { letter-spacing: .6px; }' });
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).include('#fuel').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => v.id)).toEqual([]);
});
