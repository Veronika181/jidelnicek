import { test, expect, openApp, openTab, stored, profile } from './fixtures';
import type { Page } from '@playwright/test';

/** Vymyšlená osoba z fixtures, Týden 1 začíná v pondělí 4. 1. 2027. */
async function openOn(page: Page, date: string, data: Record<string, unknown> = {}) {
  await page.clock.setFixedTime(new Date(`${date}T09:00:00+01:00`));
  await openApp(page, data);
  await openTab(page, 'plan');
}
const card = (page: Page) => page.locator('#startCard');

test.describe('Než začneš', () => {
  test('odpočítá dny a vede přípravou', async ({ page }) => {
    await openOn(page, '2026-12-29');
    await expect(card(page)).toContainText('Začínáš za 6 dní');
    await expect(card(page).locator('li').first()).toHaveClass('done');
    await card(page).locator('[data-scale]').click();
    await expect(card(page).locator('li').nth(1)).toHaveClass('done');
    await card(page).locator('[data-startshop]').click();
    expect((await stored(page)).tab).toBe('shop');
    expect((await stored(page)).week).toBe(0);
  });

  test('bez Profilu nejdou porce přizpůsobit', async ({ page }) => {
    await openOn(page, '2027-01-03', { profile: { ...profile, weight: '' } });
    await expect(card(page)).toContainText('Začínáš za 1 den');
    await expect(card(page).locator('[data-scale]')).toHaveCount(0);
    await card(page).locator('[data-go="profile"]').click();
    await expect(page.locator('#p_weight')).toBeVisible();
  });

  test('staré vážení se jako start nepočítá, čerstvé ano', async ({ page }) => {
    await openOn(page, '2027-01-04', { weights: [{ date: '2026-12-20', kg: 90 }] });
    await expect(card(page)).toContainText('Dnes začínáš');
    await expect(card(page).locator('li').last()).not.toHaveClass('done');
    await page.locator('#qwkg').fill('89.5');
    await page.locator('#qwform button').first().click();
    await expect(card(page).locator('li').last()).toHaveClass('done');
  });

  test('druhý den po startu zmizí', async ({ page }) => {
    await openOn(page, '2027-01-05');
    await expect(card(page)).toHaveCount(0);
  });

  test('na úzkém telefonu nepřetéká', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openOn(page, '2026-12-29');
    await expect(card(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

test('týden v kostce hodnotí cíl chůze', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-12T09:00:00+01:00'));
  await openApp(page, { walks: [{ id: 1, date: '2027-01-05', min: 30, kind: 'pas' }] });
  await openTab(page, 'weight');
  await expect(page.locator('#sumcard')).toContainText('Chůze: 30 z 50 minut');
});
