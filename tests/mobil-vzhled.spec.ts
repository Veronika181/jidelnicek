import { test, expect, openApp, openTab } from './fixtures';

const y = async (l: import('@playwright/test').Locator) => (await l.boundingBox())!.y;
const profile = { weight: '90', height: '170', age: '35', goal: '75', act: 1.3, deficit: 600, prot: 1.7, fatPct: 30, planStart: '2027-01-04' };

for (const width of [320, 390]) test(`mobil ${width} px: zápis váhy, chůze a dny jsou v jedné řadě`, async ({ page }) => {
  await page.setViewportSize({ width, height: 700 });
  await openApp(page, { profile });
  await openTab(page, 'weight');
  expect(Math.abs(await y(page.locator('#wdate')) - await y(page.locator('#wform .btn')))).toBeLessThan(6);
  await openTab(page, 'gym');
  const q = page.locator('.quickwalk .chip');
  expect(Math.abs(await y(q.first()) - await y(q.last()))).toBeLessThan(3);
  await openTab(page, 'profile');
  const d = page.locator('.gdays').first().locator('.chip');
  await expect(d).toHaveCount(7);
  expect(Math.abs(await y(d.first()) - await y(d.last()))).toBeLessThan(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('nákup nikdy nenapíše jednotku bez čísla', async ({ page }) => {
  await openApp(page, { profile });
  await openTab(page, 'shop');
  for (const w of ['0', '1', '2', '3']) {
    await page.locator('#weekSel').selectOption(w);
    const q = await page.locator('.shop-item.buy .q b').allInnerTexts();
    expect(q.length).toBeGreaterThan(20);
    expect(q.filter(x => /× (kg|g|l|ml|ks)\b/.test(x))).toEqual([]);
  }
});
