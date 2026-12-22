import { test, expect, openApp } from './fixtures';

type Item = [string, number];
type Food = { n: string; kcal: number; b: number; s: number; t: number; pack: number; dep: string };

test.describe('Data jídelníčku', () => {
  test('každá surovina v plánu i receptech existuje mezi potravinami', async ({ page }) => {
    await openApp(page);
    const missing = await page.evaluate(() => {
      const w = window as any;
      const known = new Set(w.FOODS.map((f: any) => f.n));
      const items = [
        ...w.WEEKS.flatMap((x: any) => x.days.flatMap((d: any) => d.meals.flatMap((m: any) => m.items))),
        ...w.MORE_RECIPES.flatMap((r: any) => r.items),
      ];
      return [...new Set(items.map((i: any) => i[0]).filter((n: string) => !known.has(n)))];
    });
    expect(missing).toEqual([]);
  });

  test('každý den má 5 jídel a rozumný součet kalorií', async ({ page }) => {
    await openApp(page);
    const days = await page.evaluate(() => {
      const w = window as any;
      const food = Object.fromEntries((w.FOODS as Food[]).map(f => [f.n, f]));
      return w.WEEKS.flatMap((x: any) => x.days.map((d: any) => ({
        label: `${x.name} ${d.day}`,
        meals: d.meals.length,
        kcal: d.meals.flatMap((m: any) => m.items).reduce((a: number, [n, g]: Item) => a + food[n].kcal * g / 100, 0),
      })));
    });
    expect(days).toHaveLength(28);
    for (const d of days) {
      expect.soft(d.meals, d.label).toBe(5);
      expect.soft(d.kcal, d.label).toBeGreaterThan(1500);
      expect.soft(d.kcal, d.label).toBeLessThan(1700);
    }
  });

  test('potraviny ani recepty nejsou dvakrát', async ({ page }) => {
    await openApp(page);
    const dup = await page.evaluate(() => {
      const w = window as any;
      const twice = (a: string[]) => a.filter((x, i) => a.indexOf(x) !== i);
      return { foods: twice(w.FOODS.map((f: any) => f.n)), recipes: twice(w.MORE_RECIPES.map((r: any) => r.dish)) };
    });
    expect(dup).toEqual({ foods: [], recipes: [] });
  });
});
