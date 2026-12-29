import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, profile } from './fixtures';

const open = async (page: Page, day: string, state = {}) => {
  await page.clock.setFixedTime(new Date(`${day}T09:00:00+01:00`)); await openApp(page, state); await openTab(page, 'gym'); await page.locator('#supCard [data-sup]').click();
};
const row = (page: Page, n: string) => page.locator('#sup details').filter({ has: page.locator('summary b', { hasText: new RegExp(`^${n}$`) }) });

test('v zimě doporučí vitamin D, v létě ne', async ({ page }) => {
  await open(page, '2027-01-06'); await expect(row(page, 'Vitamin D').locator('.pill')).toHaveText('✓ Ano');
  await row(page, 'Vitamin D').locator('summary').click(); await expect(row(page, 'Vitamin D')).toContainText('400 až 600 IU');
});
test('v červenci vitamin D není potřeba', async ({ page }) => { await open(page, '2027-07-07'); await expect(row(page, 'Vitamin D').locator('.pill')).toHaveText('Teď ne'); });

test('bílkoviny počítá z jídelníčku a cíle', async ({ page }) => {
  await open(page, '2027-01-06'); await row(page, 'Protein v prášku').locator('summary').click();
  const t = (await row(page, 'Protein v prášku').innerText()).match(/(\d+) g bílkovin denně, tvůj cíl je (\d+) g/)!; expect(+t[1]).toBeGreaterThan(60);
  await expect(row(page, 'Protein v prášku').locator('.pill')).toHaveText(+t[2] - +t[1] > 10 ? 'Když chceš' : 'Nepotřebuješ');
});

test('když bílkoviny chybí, řekne kolik', async ({ page }) => {
  await open(page, '2027-01-06', { profile: { ...profile, prot: 2.6 } }); await row(page, 'Protein v prášku').locator('summary').click();
  await expect(row(page, 'Protein v prášku')).toContainText(/Chybí asi \d+ g/); await expect(row(page, 'Protein v prášku').locator('.pill')).toHaveText('Když chceš');
});

test('rada na dnešek se řídí tréninkem', async ({ page }) => {
  await open(page, '2027-01-06', { profile: { ...profile, trainerDays: '2', gymDays: '4' } }); await expect(page.locator('#sup .note')).toContainText('Dnes cvičíš');
});
test('v den volna to řekne taky a jde otevřít z jídelníčku', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-07T09:00:00+01:00')); await openApp(page, { profile: { ...profile, trainerDays: '2', gymDays: '4' } });
  await page.locator('.moreacts summary').click(); await page.locator('.moreacts [data-sup]').click(); await expect(page.locator('#sup .note')).toContainText('Dnes necvičíš');
});

for (const theme of ['light', 'dark']) test(`doplňky na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await open(page, '2027-01-06', { theme }); await page.addStyleTag({ content: '#sup * { letter-spacing: .6px; }' });
  await page.locator('#sup details').evaluateAll(l => l.forEach((d: any) => { d.open = true; }));
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).include('#modal').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
});
