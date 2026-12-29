import { test, expect, openApp, openTab, stored, profile, allRecipes } from './fixtures';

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

  test('Po a Út, St a Čt, Pá a So je všechno jídlo stejné, neděle je jiná', async ({ page }) => {
    await openApp(page);
    const weeks = await page.evaluate(() => (window as any).WEEKS.map((w: any) => w.days.map((d: any) => d.meals.map((m: any) => [m.dish, m.items]))));
    for (const w of weeks) {
      for (const first of [0, 2, 4]) expect(w[first + 1]).toEqual(w[first]);
      expect(w[6]).not.toEqual(w[5]);
      for (const d of w) expect(new Set(d.map((m: any) => m[0])).size).toBe(5);
    }
  });

  test('v žádném období není ke snídani a svačinám víc než jedno jogurtové jídlo denně', async ({ page }) => {
    await openApp(page);
    const bad = await page.evaluate(() => {
      const w = window as any, rec = new Map<string, any>(w.MORE_RECIPES.map((r: any) => [r.dish, r]));
      const milk = (items: any[]) => items.some(([n, g]) => g >= 50 && /skyr|jogurt|tvaroh|cottage|kefír/i.test(n));
      return Object.entries<any>(w.SEASONS).flatMap(([s, S]) => w.WEEKS.flatMap((wk: any, i: number) => wk.days
        .filter((d: any) => [0, 1, 3].filter(mi => { const m = d.meals[mi], to = (S.swap[i] || {})[m.dish]; return milk(to ? rec.get(to).items : m.items); }).length > 1)
        .map((d: any) => `${s} T${i + 1} ${d.day}`)));
    });
    expect(bad).toEqual([]);
  });

  test('výměna jídla platí pro oba stejné dny, neděle zůstane', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'recipes');
    await allRecipes(page);
    await page.getByText('Kuřecí noky se špenátem').first().click();
    await page.locator('#insDay').selectOption('3');
    await page.locator('#insMeal').selectOption('4');
    await page.locator('#insGo').click();
    await expect(page.getByText('Vloženo na oba dny: Kuřecí noky se špenátem')).toBeVisible();
    const days = Object.values<any>((await stored(page)).plans)[0].days;
    expect(days.map((d: any) => d.meals[4].dish === 'Kuřecí noky se špenátem')).toEqual([false, false, true, true, false, false, false]);
  });

  test('obědy a večeře se ve všech týdnech vaří na dva dny', async ({ page }) => {
    await openApp(page);
    const cooked = await page.evaluate(() => (window as any).WEEKS.map((w: any) => w.days.map((d: any) => [d.meals[2].dish, d.meals[4].dish])));
    expect(cooked).toHaveLength(4);
    for (const week of cooked) {
      for (const first of [0, 2, 4]) expect(week[first + 1]).toEqual(week[first]);
      expect(new Set(week.flat()).size).toBe(8);
    }
    // středa vaří dvojnásobek, čtvrtek jen ohřívá
    await expect(page.getByText('uvařit 4', { exact: true })).toBeVisible();
    await page.locator('[data-day="3"]').first().click();
    await expect(page.getByText('📦 4', { exact: true })).toBeVisible();
  });

  test('každý oběd na dva dny radí vařit předem a rýži nenechat dva dny v lednici', async ({ page }) => {
    await openApp(page);
    const bad: string[] = [];
    // zima, jaro, léto, podzim: výměny podle období mají vlastní poznámky
    for (const d of ['2027-01-04', '2027-04-05', '2027-07-05', '2027-10-04']) {
      await page.clock.setFixedTime(new Date(`${d}T09:00:00+02:00`));
      await page.evaluate(([k, p]) => localStorage.setItem(k, JSON.stringify({ profile: { ...JSON.parse(p), planStart: JSON.parse(p).start } })), ['jidelnicek-v1', JSON.stringify({ ...profile, start: d })] as const);
      await page.reload();
      for (const w of ['0', '1', '2', '3']) {
        await page.locator('#weekSel').selectOption(w);
        for (const day of [0, 2, 4]) {
          await page.locator(`[data-day="${day}"]`).first().click();
          const lunch = page.locator('.meal').nth(2), t = await lunch.innerText();
          if (!/Uvař už/.test(t)) bad.push(`${d} T${+w + 1} den ${day}: chybí vaření předem`);
          if (/jen na dnešek/.test(t)) bad.push(`${d} T${+w + 1} den ${day}: jen na dnešek`);
          if (/rýže/i.test(await lunch.locator('.items').innerHTML()) && !/rýži na druhý den/.test(t)) bad.push(`${d} T${+w + 1} den ${day}: rýže`);
        }
      }
    }
    expect(bad).toEqual([]);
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
