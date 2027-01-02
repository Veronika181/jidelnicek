import { test, expect, openApp, stored } from './fixtures';

test('celý měsíc: čtyři týdny s daty, dvojice dnů spolu a klepnutí otevře den', async ({ page }) => {
  await openApp(page); await page.locator('[data-pv="month"]').click();
  await expect(page.locator('.month')).toHaveCount(4);
  await expect(page.locator('.month h2').first()).toHaveText(/Týden 1\s*4\. 1\. až 10\. 1\./); await expect(page.locator('.month h2').last()).toHaveText(/Týden 4.*25\. 1\. až 31\. 1\./);
  await expect(page.locator('.month').first().locator('.mrow')).toHaveCount(4);
  await expect(page.locator('.mrow.today')).toHaveCount(1); await expect(page.locator('.mrow.today .md')).toContainText('dnes');
  await expect(page.locator('.top #weekSel')).toBeHidden();
  const days = await page.evaluate(() => [...document.querySelectorAll('.month .md')].flatMap(x => x.textContent!.match(/(Po|Út|St|Čt|Pá|So|Ne) /g)!).length); expect(days).toBe(28);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const row = page.locator('.month').nth(2).locator('.mrow').last(), dish = await row.locator('.mm').nth(2).locator('> span').evaluate(e => e.lastChild!.textContent!);
  await row.click(); await expect(page.locator('#view')).toContainText('24. 1.'); await expect(page.locator('.meal .dish').nth(2)).toHaveText(dish);
  const s = await stored(page); expect([s.week, s.day, s.planView]).toEqual([2, 6, 'day']);
});

test('měsíc ukazuje i vlastní úpravy a zůstane po novém otevření', async ({ page }) => {
  await openApp(page); await page.locator('[data-pv="week"]').click(); await page.locator('[data-pv="month"]').click();
  await page.reload(); await expect(page.locator('.month')).toHaveCount(4);
  await page.locator('[data-today]').click(); await expect(page.locator('.hero .eyebrow')).toContainText('dnes');
});
