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

test('pomeranč v jídelníčku není v žádném období, v zimě jsou místo něj mandarinky', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => { const w = window as any; return Object.entries<any>(w.SEASONS).map(([s, x]) => [s, w.WEEKS.flatMap((wk: any, i: number) => wk.days.flatMap((d: any) => d.meals.map((m: any) => x.swap[i]?.[m.dish] || m.dish))).filter((d: string) => /Pomeran|Mandarin/.test(d))]); });
  const by = Object.fromEntries(r as any) as Record<string, string[]>;
  expect(Object.values(by).flat().filter(d => /Pomeran/.test(d))).toEqual([]); expect(by.zima).toContain('Mandarinky s ořechy');
});
