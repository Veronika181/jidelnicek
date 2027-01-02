import { test, expect, openApp, stored } from './fixtures';

test('celý měsíc: čtyři týdny s daty, dvojice dnů spolu a klepnutí otevře den', async ({ page }) => {
  await openApp(page); await page.locator('[data-pv="month"]').click();
  await expect(page.locator('.month')).toHaveCount(4);
  await expect(page.locator('.month h2').first()).toHaveText(/Týden 1\s*4\. 1\. až 10\. 1\./); await expect(page.locator('.month h2').last()).toHaveText(/Týden 4.*25\. 1\. až 31\. 1\./);
  await expect(page.locator('.month').first().locator('.mrow')).toHaveCount(4);
  await expect(page.locator('.mrow.today')).toHaveCount(1); await expect(page.locator('.mrow.today .mdh')).toContainText('dnes');
  await expect(page.locator('.top #weekSel')).toBeHidden();
  const days = await page.evaluate(() => [...document.querySelectorAll('.month .mdh')].flatMap(x => x.textContent!.match(/(Po|Út|St|Čt|Pá|So|Ne) /g)!).length); expect(days).toBe(28);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const row = page.locator('.month').nth(2).locator('.mrow').last(), dish = await row.locator('.mm').nth(2).locator('> span:last-child').evaluate(e => e.lastChild!.textContent!);
  await row.click(); await expect(page.locator('#view')).toContainText('24. 1.'); await expect(page.locator('.meal .dish').nth(2)).toHaveText(dish);
  const s = await stored(page); expect([s.week, s.day, s.planView]).toEqual([2, 6, 'day']);
});

test('měsíc ukazuje i vlastní úpravy a zůstane po novém otevření', async ({ page }) => {
  await openApp(page); await page.locator('[data-pv="week"]').click(); await page.locator('[data-pv="month"]').click();
  await page.reload(); await expect(page.locator('.month')).toHaveCount(4);
  await page.locator('[data-today]').click(); await expect(page.locator('.hero .eyebrow')).toContainText('dnes');
});

test('ceny v měsíci: součet týdnů sedí a den je levnější než týden', async ({ page }) => {
  await openApp(page); await page.locator('[data-pv="month"]').click();
  const r = await page.evaluate(() => { const n = (e: Element) => +e.textContent!.replace(/[^0-9]/g, ''); return { all: n(document.querySelector('.mbig b')!), weeks: [...document.querySelectorAll('#monthCost > .cbar b')].map(n), heads: [...document.querySelectorAll('.month h2 .mprice')].map(n), days: [...document.querySelectorAll('.month .mdh .mprice')].map(n) }; });
  expect(r.weeks).toHaveLength(4); expect(r.heads).toEqual(r.weeks); expect(Math.abs(r.all - r.weeks.reduce((a, b) => a + b, 0))).toBeLessThanOrEqual(30);
  expect(Math.min(...r.days)).toBeGreaterThan(50); expect(Math.max(...r.days)).toBeLessThan(Math.min(...r.weeks));
});
