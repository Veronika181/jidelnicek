import { test, expect, openApp, openTab, allRecipes } from './fixtures';

test('nové recepty mají postup, známé suroviny a rozumné hodnoty', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate(() => {
    const w = window as any, F = Object.fromEntries(w.FOODS.map((f: any) => [f.n, f])), out: string[] = [];
    const lim: any = { 'Snídaně': [330, 430, 18], 'Svačina': [100, 220, 4], 'Oběd / večeře': [380, 560, 24] };
    for (const r of w.MORE_RECIPES.filter((x: any) => x.fresh)) {
      if (r.steps.length < 2 || r.items.some(([n]: any) => !F[n])) { out.push(r.dish); continue; }
      const s = (k: string) => r.items.reduce((a: number, [n, g]: any) => a + F[n][k] * g / 100, 0), [lo, hi, b] = lim[r.meal];
      if (s('kcal') < lo || s('kcal') > hi || s('b') < b) out.push(`${r.dish}: ${Math.round(s('kcal'))} kcal, ${Math.round(s('b'))} g`);
      if (/játr|žampion|houb/i.test(JSON.stringify(r)) || r.items.some(([n, g]: any) => /šunk/i.test(n) && g > 80)) out.push(`${r.dish}: nechtěná surovina`);
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('filtr Nové ukáže poslední várku a polévka nenabízí sous-vide', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'recipes');
  await page.locator('[data-rf="Nové"]').click();
  await allRecipes(page);
  await expect(page.locator('[data-openrec]')).toHaveCount(78);
  await page.locator('[data-openrec="Kuřecí vývar s nudlemi a zeleninou"]').click();
  await expect(page.locator('#modal .steps').first()).toBeVisible();
  await expect(page.locator('#modal .sv')).toHaveCount(0);
});
