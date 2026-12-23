import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, profile, stored } from './fixtures';

const start = (page: Page) => page.locator('#p_planStart');
/** Prohlížeč hlásí změnu po každé číslici roku. Tady se to zopakuje stejně ve všech prohlížečích. */
const typed = (page: Page, value: string) => start(page).evaluate((el: HTMLInputElement, v) => {
  el.value = v; el.dispatchEvent(new Event('change', { bubbles: true }));
}, value);

test('rok začátku jde dopsat a rozepsaný se neuloží', async ({ page }) => {
  await openApp(page, { profile: { ...profile, planStart: '' } });
  await openTab(page, 'profile');
  await start(page).evaluate(el => { (el as any).__same = true; });
  for (const part of ['0002-01-04', '0020-01-04', '0202-01-04']) {
    await typed(page, part);
    expect(await start(page).evaluate(el => (el as any).__same), 'políčko se při psaní nesmí překreslit').toBe(true);
    expect((await stored(page)).profile.planStart).toBe('');
  }
  await typed(page, '2027-01-04');
  expect((await stored(page)).profile.planStart).toBe('2027-01-04');
  await openTab(page, 'plan');
  await expect(page.locator('.days .today')).toContainText('6. 1.');
});

test('nesmyslný rok se po odchodu z políčka vrátí na původní', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'profile');
  await start(page).focus();
  await typed(page, '0009-01-04');
  await start(page).blur();
  await expect(start(page)).toHaveValue('2027-01-04');
  await expect(page.getByText('Zadej celé datum s rokem 2026')).toBeVisible();
});

test('dřív uložený rok 0009 se vymaže a appka si řekne o nový', async ({ page }) => {
  await openApp(page, { profile: { ...profile, planStart: '0009-01-04' } });
  await expect(page.getByText('Nastav si v Profilu, kdy začíná Týden 1')).toBeVisible();
  await openTab(page, 'profile');
  await expect(start(page)).toHaveValue('');
});

test('vážení s rokem 0009 se neuloží', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'weight');
  await page.locator('#wdate').fill('0009-01-04');
  await page.locator('#wkg').fill('89');
  await page.locator('#wform button').click();
  expect((await stored(page)).weights ?? []).toEqual([]);
});

test('porce manžela v Profilu není, nákup s ní dál počítá', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'profile');
  await expect(page.getByText('Porce manžela')).toHaveCount(0);
  await openTab(page, 'shop');
  await expect(page.locator('.shop-item', { hasText: 'manžel' }).first()).toBeVisible();
});
