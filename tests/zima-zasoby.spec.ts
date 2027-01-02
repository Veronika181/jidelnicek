import { test, expect, openApp } from './fixtures';

test('zimní Týden 2 jde koupit naráz s Týdnem 1: nic, co by dva týdny nevydrželo', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate(() => { const w = window as any, rec = new Map<string, any>(w.MORE_RECIPES.map((r: any) => [r.dish, r])), sw = w.SEASONS.zima.swap[1];
    return w.WEEKS[1].days.flatMap((d: any) => d.meals.flatMap((m: any) => (sw[m.dish] ? rec.get(sw[m.dish]) : m).items.map((i: any) => i[0]))).filter((n: string) => /^(Rajčata|Cherry|Ledový|Polníček|Rukola|Banán|Okurka sal|Cuketa|Avokádo|Hruška)/.test(n)); });
  expect(bad).toEqual([]);
});

test('zimní výměny míří na recepty, které v appce jsou', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => { const w = window as any, r = new Set(w.MORE_RECIPES.map((x: any) => x.dish)); return Object.entries<any>(w.SEASONS.zima.swap).flatMap(([i, m]) => Object.entries<string>(m).filter(([a, b]) => !r.has(b) || !w.WEEKS[+i].days.some((d: any) => d.meals.some((x: any) => x.dish === a))).map(x => x.join(' → '))); })).toEqual([]);
});
