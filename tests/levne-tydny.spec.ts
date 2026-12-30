import { test, expect, openApp } from './fixtures';

test('kopr v appce není, ani v ručně upraveném týdnu', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => JSON.stringify([(window as any).WEEKS, (window as any).MORE_RECIPES, (window as any).RECIPES]))).not.toMatch(/kopr(?!iv)/i);
  await page.evaluate(() => {
    const k = 'jidelnicek-v1', s = JSON.parse(localStorage.getItem(k)!), wk = JSON.parse(JSON.stringify((window as any).WEEKS[0]));
    wk.days[2].meals[4].dish = 'Koprová omáčka s vejci a bramborem'; s.plans = { '0@zima': wk }; localStorage.setItem(k, JSON.stringify(s));
  });
  await page.reload();
  await expect(page.locator('#view')).toContainText('Čočkové karbanátky s jogurtem a bramborem');
  await expect(page.locator('#view')).not.toContainText('Koprová');
});

test('zimní týdny nemají drahé toasty se šunkou ani steak', async ({ page }) => {
  await openApp(page);
  const swap = await page.evaluate(() => (window as any).SEASONS.zima.swap);
  for (const to of Object.values(swap).flatMap((x: any) => Object.values(x)) as string[])
    expect(await page.evaluate(d => (window as any).MORE_RECIPES.some((r: any) => r.dish === d), to), to).toBe(true);
  for (const i of [0, 1, 2, 3]) {
    await page.locator('select').first().selectOption({ index: i });
    for (const d of [0, 2, 4, 6]) { await page.locator(`[data-day="${d}"]`).first().click(); await expect(page.locator('#view')).not.toContainText(/Zapečené? toasty? se šunkou|hovězí steak/); }
  }
});
