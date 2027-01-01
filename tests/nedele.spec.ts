import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';
import type { Page } from '@playwright/test';

const at = async (page: Page, day: string, data = {}) => {
  await openApp(page, data);
  await page.clock.setFixedTime(new Date(`${day}T09:00:00+01:00`));
  await page.reload(); await openTab(page, 'plan');
};
const MON = '2027-01-11';

test('v neděli vede krok za krokem a odškrtnuté zůstane', async ({ page }) => {
  await at(page, '2027-01-10');
  await page.locator('#sundayBanner [data-sunday]').click();
  const box = page.locator('.sunday');
  await expect(box).toContainText('od 11. 1.'); await expect(box).not.toContainText('..');
  for (const t of ['Objednat nákup', 'Po nákupu ukliď maso', 'Uvařit:', 'Do krabiček', 'V lednici nech']) await expect(box).toContainText(t);
  await page.locator('[data-sun="store"]').check();
  await expect(page.locator('[data-sun="store"]')).toBeFocused();
  await expect.poll(async () => (await stored(page)).sunday[MON]?.store).toBe(1);
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('#sundayBanner')).toContainText('Hotovo 1 z');
  await page.locator('#sundayBanner [data-sunday]').click();
  await expect(page.locator('[data-sun="store"]')).toBeChecked();
  for (const c of await page.locator('[data-sun]:not(:checked)').evaluateAll(a => a.map(x => (x as HTMLElement).dataset.sun))) await page.locator(`[data-sun="${c}"]`).check();
  await expect(box).toContainText('na pondělí máš připraveno');
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('#sundayBanner')).toHaveCount(0);
});

test('maso z mrazáku se vyndá a nekupuje, koupené se neplete s ním', async ({ page }) => {
  await at(page, '2027-01-10');
  await page.locator('#sundayBanner [data-sunday]').click();
  const keep = (await page.locator('.sunlist').innerText()).match(/V lednici nech: ([^\d]+) /)![1];
  const full = await page.evaluate(k => (window as any).FOODS.find((f: any) => f.n.toLowerCase().startsWith(k) && /syrov/.test(f.n)).n, keep);
  await page.evaluate(([d, n]) => { const s = JSON.parse(localStorage.getItem('jidelnicek-v1')!); s.fridge = { [d]: { [n]: 1 } }; localStorage.setItem('jidelnicek-v1', JSON.stringify(s)); }, [MON, full]);
  await page.reload(); await openTab(page, 'plan');
  await page.locator('#sundayBanner [data-sunday]').click();
  await expect(page.locator('.sunlist li').first()).toContainText('z mrazáku do lednice');
  await expect(page.locator('.sunlist li').first()).toContainText(keep);
  const store = page.locator('.sunlist li', { has: page.locator('[data-sun="store"]') });
  await expect(store).not.toContainText(keep);
});

test('tlačítka otevřou nákup správného týdne a postup', async ({ page }) => {
  await at(page, '2027-01-10');
  await page.locator('#sundayBanner [data-sunday]').click();
  await page.locator('[data-sunrec="0"]').click();
  await expect(page.locator('.sunday')).toHaveCount(0);
  await expect(page.locator('#modal h2').first()).not.toBeEmpty();
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.locator('#sundayBanner [data-sunday]').click();
  await page.locator('[data-sungo]').click();
  await expect(page.locator('body')).toHaveAttribute('data-tab', 'shop');
  expect((await stored(page)).week).toBe(1);
});

test('přes týden karta není, obrazovka jde otevřít z nabídky a před startem míří na první týden', async ({ page }) => {
  await at(page, '2027-01-12');
  await expect(page.locator('#sundayBanner')).toHaveCount(0);
  await page.locator('.moreacts summary').click(); await page.locator('.moreacts [data-sunday]').click();
  await expect(page.locator('.sunday')).toContainText('od 18. 1.');
  await at(page, '2027-01-02');
  await expect(page.locator('#sundayBanner')).toContainText('Zítra příprava');
});

for (const theme of ['light', 'dark']) test(`neděle na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await at(page, '2027-01-10', { theme });
  await page.locator('#sundayBanner [data-sunday]').click();
  await page.locator('[data-sun="store"]').check();
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).include('#modal').withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
});
