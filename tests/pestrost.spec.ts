import { test, expect } from '@playwright/test';
import { openApp } from './fixtures';

test('každý týden má tučnou rybu, luštěniny a listovou zeleninu, v každém období', async ({ page }) => {
  await openApp(page);
  const out = await page.evaluate(() => {
    const w = window as any, bad: string[] = [], REC = Object.fromEntries(w.MORE_RECIPES.map((r: any) => [r.dish, r.items]));
    for (const [k, s] of Object.entries<any>(w.SEASONS)) w.WEEKS.forEach((week: any, i: number) => {
      const days = week.days.map((d: any) => d.meals.flatMap((m: any) => { const to = s.swap[i]?.[m.dish]; return (to ? REC[to] : m.items).map((x: any) => x[0]); }));
      const n = (re: RegExp) => days.filter((d: string[]) => d.some(x => re.test(x))).length;
      if (n(/^Losos/) < 1) bad.push(`${k} T${i + 1}: tučná ryba`);
      if (n(/čočka|fazole|Cizrna|Hummus/) < 2) bad.push(`${k} T${i + 1}: luštěniny`);
      if (n(/^(Polníček|Brokolice|Rukola|Ledový salát)/) < 2) bad.push(`${k} T${i + 1}: zelená zelenina`);
      if (n(/^Špenát/)) bad.push(`${k} T${i + 1}: špenát`);
    });
    return bad;
  });
  expect(out).toEqual([]);
});
