import { test, expect, openApp, openTab, stored, allRecipes } from './fixtures';

const filter = async (page: any) => { await openTab(page, 'recipes'); await page.locator('[data-rf="🍟 Fritéza"]').click(); };
const names = async (page: any) => (await allRecipes(page), page.locator('[data-openrec]')).evaluateAll((b: any[]) => b.map(x => x.dataset.openrec));

test('recepty do fritézy mají platné suroviny, kalorie, bílkoviny a bezpečnou teplotu masa', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate(() => {
    const w = window as any, F = Object.fromEntries(w.FOODS.map((f: any) => [f.n, f])), out: string[] = [], air = w.MORE_RECIPES.filter((r: any) => r.air);
    if (air.length !== 14) out.push(`receptů ${air.length}`);
    for (const r of air) {
      const s = (k: string) => r.items.reduce((a: number, [n, g]: any) => a + F[n][k] * g / 100, 0);
      if (r.meal !== 'Svačina' && (s('kcal') < 380 || s('kcal') > 560 || s('b') < 27)) out.push(`${r.dish}: ${s('kcal')} kcal, ${s('b')} g`);
      if (!r.items.some(([n]: any) => w.AIRFRY[n])) out.push(`${r.dish}: bez času`);
      if (/játr|žampion|houb/i.test(JSON.stringify(r))) out.push(r.dish);
    }
    const core: any = { 'Kuřecí': 74, 'Krůtí': 74, 'Hovězí mleté': 71, 'Vepřová': 63, 'Losos': 63, 'Treska': 63 };
    for (const [n, a] of Object.entries<any>(w.AIRFRY)) {
      if (!F[n]) out.push(n);
      const need = Object.entries(core).find(([k]) => n.startsWith(k));
      if (need && !(a.core >= (need[1] as number))) out.push(`${n}: teplota uvnitř`);
    }
    for (const [, , a] of w.AIRFRY_DISH) if (a && /Karbanátky|Kuře/.test(a.name) && a.core < 74) out.push(a.name);
    return out;
  });
  expect(bad).toEqual([]);
});

test('dokud fritézu nemám, recepty jsou jen ve svém filtru a do nového týdne nejdou', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'recipes');
  expect((await names(page)).filter((n: string) => /fritéz/.test(n))).toEqual([]);
  await filter(page);
  expect(await names(page)).toHaveLength(14);
  await allRecipes(page);
  await page.locator('[data-openrec="Losos z fritézy s bramborem a brokolicí"]').click();
  await expect(page.locator('#modal .air')).toHaveAttribute('open', '');
  await expect(page.locator('#modal .airtable')).toContainText('uvnitř aspoň 63 °C');
  await expect(page.locator('#modal .sv:not(.air)')).toHaveCount(0);
});

test('po zapnutí se objeví všude, i jako druhý postup u jídel z plánu', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page);
  const dish = 'Pečená kuřecí stehna s batáty a brokolicí', open = async () => { await openTab(page, 'recipes'); await page.locator('[data-rf="Vše"]').click(); await page.locator('#rsearch').fill(dish); await page.locator(`[data-openrec="${dish}"]`).click(); };
  await open();
  await expect(page.locator('#modal .air')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.locator('#rsearch').fill('');
  await filter(page);
  await page.locator('#airfryer').check();
  const n = await names(page);
  expect(n).toContain(dish);
  expect(n.filter((x: string) => !/fritéz/.test(x) && /kari|boloň|rizoto|chilli|sous-vide/i.test(x))).toEqual([]);
  expect((await stored(page)).profile.airfryer).toBe(true);
  await page.reload();
  await open();
  await page.locator('#modal .air summary').click();
  await expect(page.locator('#modal .airtable')).toContainText('190 °C');
  expect(await page.locator('#modal').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  await page.keyboard.press('Escape');
  await page.locator('#rsearch').fill('fritéz');
  expect(await names(page)).toHaveLength(14);
});
