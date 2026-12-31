import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, stored } from './fixtures';

const T = 'Týden 1 Čt oběd: Segedínský guláš nalehko s bramborem | Z kousků vepřového, dus 60 až 90 minut.\nTýden 1 Po Út večeře: Nesmysl s ničím\nDoma týden 1: Květák; Kuřecí prsa; Lesní ovoce; Dračí maso';
const paste = async (page: Page, t: string) => {
  await openTab(page, 'profile');
  await page.evaluate(x => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => x } }), t);
  await page.locator('[data-setup]').click();
};

test('jídla a zásoby z chatu přepíšou týden 1 a nákup', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page, { eaten: { '2027-01-04': { 0: true } } });
  await paste(page, T);
  const box = page.locator('#setupBox');
  await expect(box).toContainText('1. týden, čt oběd'); await expect(box).toContainText('Segedínský guláš');
  await expect(box).toContainText('Nesmysl s ničím; Dračí maso'); await expect(box).toContainText('nekoupí se:');
  expect(await page.evaluate(() => { const m = document.querySelector('#modal')!; return m.scrollWidth - m.clientWidth; })).toBeLessThanOrEqual(0);
  await page.locator('[data-setupok]').click();
  const s = await stored(page), d = Object.values<any>(s.plans)[0].days;
  expect(d[3].meals[2].dish).toBe('Segedínský guláš nalehko s bramborem'); expect(d[3].meals[2].note).toContain('60 až 90 minut');
  expect(d[2].meals[2].dish).not.toContain('Segedín'); expect(s.eaten['2027-01-04']['0']).toBe(true);
  expect(Object.keys(s.fridge['2027-01-04'])).toHaveLength(3);
  await openTab(page, 'shop');
  for (const n of ['Květák', 'Kuřecí prsa (syrová)', 'Lesní ovoce (mražené)']) await expect(page.locator(`[data-shop="${n}"]`)).toHaveCount(0);
  await expect(page.locator('#stockCard')).toContainText('máš doma dost');
  await expect(page.locator('[data-shop="Kysané zelí"]')).toHaveCount(1);
  await page.locator('select').first().selectOption({ index: 1 });
  await expect(page.locator('[data-shop="Kuřecí prsa (syrová)"]')).toHaveCount(1); // platí jen pro týden 1
});

test('zásobu, která doma není, jde vrátit do nákupu', async ({ page }) => {
  await openApp(page, { fridge: { '2027-01-04': { 'Kuřecí prsa (syrová)': 1, 'Květák': 1 } } });
  await openTab(page, 'shop');
  for (const n of ['Kuřecí prsa (syrová)', 'Květák']) {
    page.once('dialog', x => x.accept('0'));
    await page.locator(`#stockCard [data-stock="${n}"]`).click();
    await expect(page.locator(`[data-shop="${n}"]`)).toHaveCount(1);
  }
  await page.reload();
  expect((await stored(page)).fridge['2027-01-04']).toEqual({});
});
