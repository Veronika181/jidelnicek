import { test, expect, openApp, openTab } from './fixtures';

test('v žádném období není víc než 200 g šunky týdně a ryba je aspoň dvakrát', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate(() => {
    const w = window as any, rec = new Map<string, any>(w.MORE_RECIPES.map((r: any) => [r.dish, r])), out: string[] = [];
    for (const [s, S] of Object.entries<any>(w.SEASONS)) w.WEEKS.forEach((wk: any, i: number) => {
      const days = wk.days.map((d: any) => d.meals.flatMap((m: any) => { const to = (S.swap[i] || {})[m.dish]; return to ? rec.get(to).items : m.items; }));
      const ham = days.flat().filter(([n]: any) => /šunk/i.test(n)).reduce((a: number, x: any) => a + x[1], 0), fish = days.filter((d: any) => d.some(([n]: any) => /Losos|Treska|Tuňák/.test(n))).length;
      if (ham > 200 || fish < 2) out.push(`${s} T${i + 1}: šunka ${ham} g, ryba ${fish}×`);
      for (const k of Object.keys(S.swap[i] || {})) if (!wk.days.some((d: any) => d.meals.some((m: any) => m.dish === k))) out.push(`${s} T${i + 1}: výměna ${k} nic nemění`);
    });
    return out;
  });
  expect(bad).toEqual([]);
});

test('vláknina: známé potraviny, součet dne a cíl 25 g', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => { const w = window as any, k = new Set(w.FOODS.map((f: any) => f.n)); return Object.entries<any>(w.FIBER).filter(([n, v]) => !k.has(n) || !(v > 0 && v < 40)).map(x => x[0]); })).toEqual([]);
  const want = await page.evaluate(() => { const w = window as any, F = Object.fromEntries(w.FOODS.map((f: any) => [f.n, f])); return Math.round(w.WEEKS[0].days[2].meals.flatMap((m: any) => { const to = w.SEASONS.zima.swap[0][m.dish]; return to ? w.MORE_RECIPES.find((r: any) => r.dish === to).items : m.items; }).reduce((a: number, [n, g]: any) => a + F[n].v * g / 100, 0)); });
  expect(want).toBeGreaterThanOrEqual(20);
  await expect(page.locator('.macro', { hasText: 'Vláknina' })).toContainText(`${want} / 25 g`);
});

test('velikost manželovy porce změní nákup a zůstane po obnovení', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page);
  await openTab(page, 'shop');
  const row = page.locator('.shop-item', { has: page.locator('[data-shop="Hovězí mleté libové (syrové)"]') }).locator('.gr').first();
  await expect(row).toContainText('já 240 g + manžel 360 g');
  await page.locator('[data-hussize="1.25"]').click();
  await expect(row).toContainText('já 240 g + manžel 300 g');
  await page.reload();
  await expect(page.locator('[data-hussize="1.25"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
