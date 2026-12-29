import { test, expect, openApp, openTab, allRecipes } from './fixtures';

const minutes = (t: string) => Number(t.match(/(\d+) h/)?.[1] ?? 0) * 60 + Number(t.match(/(\d+) min/)?.[1] ?? 0);
const show = async (page: any, dish: string) => {
  await openTab(page, 'recipes');
  await page.locator('#rsearch').fill(dish);
  await allRecipes(page);
  await page.locator(`[data-openrec="${dish}"]`).click();
};

test.describe('Sous-vide', () => {
  test('časy nejsou kratší než tabulka pro pasterizaci', async ({ page }) => {
    await openApp(page);
    const sv = await page.evaluate(() => (window as any).SOUSVIDE);
    // Public Health Ontario, tabulka 1: minuty podle teploty a tloušťky
    const min: Record<number, Record<string, number>> = {
      60: { '1,5 cm': 73, '2,5 cm': 101, '3,5 cm': 129 },
      63: { '3,5 cm': 98, '4,5 cm': 128, '6,5 cm': 211 },
      65: { '1,5 cm': 38, '2,5 cm': 63, '3,5 cm': 86, '4,5 cm': 113 },
    };
    for (const [food, r] of Object.entries<any>(sv)) {
      expect(r.t, food).toBeGreaterThanOrEqual(60);
      for (const [size, time] of r.times) {
        // stehna mají 74 °C, porovnávají se s přísnější hodnotou pro 66 °C
        const need = r.t === 74 ? 81 : r.long ? { 65: 17 * 60, 74: 12 * 60 }[r.t as 65 | 74] : min[r.t][size];
        expect(need, `${food} ${size}`).toBeGreaterThan(0);
        expect(minutes(time), `${food} ${size}`).toBeGreaterThanOrEqual(need);
      }
    }
  });

  test('filtr ukáže nové recepty i jídla z plánu, mleté maso ne', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'recipes');
    await page.locator('[data-rf="🌡️ Sous-vide"]').click();
    await allRecipes(page);
    const names = await page.locator('[data-openrec]').evaluateAll(b => b.map(x => (x as HTMLElement).dataset.openrec!));
    expect(names.filter(n => /sous-vide/i.test(n))).toHaveLength(24);
    expect(names).toContain('Pečená kuřecí stehna s batáty a brokolicí');
    expect(names).toContain('Pečený losos s batáty a fazolkami');
    expect(names.filter(n => /boloň|karbanát|burger|řízek|chilli/i.test(n))).toEqual([]);
  });

  test('jídlo z plánu nabídne sous-vide jako druhou možnost', async ({ page }) => {
    await openApp(page);
    await show(page, 'Pečená kuřecí stehna s batáty a brokolicí');
    const sv = page.locator('#modal .sv');
    await expect(sv).not.toHaveAttribute('open', '');
    await sv.locator('summary').click();
    await expect(sv).toContainText('74 °C');
    await expect(sv).toContainText('do 3 dnů');
  });

  test('u kuřete v omáčce radí přidat maso až nakonec', async ({ page }) => {
    await openApp(page);
    await show(page, 'Kuře na paprice s rýží');
    await page.locator('#modal .sv summary').click();
    await expect(page.locator('#modal .sv')).toContainText('přidej úplně nakonec');
  });

  test('sous-vide recept má tabulku rovnou otevřenou a nepřetéká na úzkém telefonu', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openApp(page);
    await show(page, 'Sous-vide losos s bramborem a jogurtovou omáčkou');
    await expect(page.locator('#modal .svtable')).toBeVisible();
    await expect(page.locator('#modal .svtable tr')).toHaveCount(4);
    for (const t of ['1 h 15 min', '1 h 45 min', '2 h 15 min']) await expect(page.locator('#modal .svtable').getByText(t)).toBeVisible();
    expect(await page.locator('#modal').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  });

  test('boloňská sous-vide nenabízí', async ({ page }) => {
    await openApp(page);
    await show(page, 'Celozrnné špagety s boloňskou omáčkou');
    await expect(page.locator('#modal .steps').first()).toBeVisible();
    await expect(page.locator('#modal .sv')).toHaveCount(0);
  });

  test('nové recepty mají rozumné kalorie a dost bílkovin', async ({ page }) => {
    await openApp(page);
    const r = await page.evaluate(() => {
      const w = window as any, food = Object.fromEntries(w.FOODS.map((f: any) => [f.n, f]));
      const sum = (x: any, k: string) => x.items.reduce((a: number, [n, g]: any) => a + food[n][k] * g / 100, 0);
      return w.MORE_RECIPES.filter((x: any) => /sous-vide/i.test(x.dish)).map((x: any) => [x.dish, sum(x, 'kcal'), sum(x, 'b')]);
    });
    for (const [dish, kcal, b] of r) {
      expect.soft(kcal, dish).toBeGreaterThan(330); expect.soft(kcal, dish).toBeLessThan(560);
      expect.soft(b, dish).toBeGreaterThan(28);
    }
  });
});

test('v každém lednovém týdnu jsou aspoň dva sous-vide obědy a každý je jiný', async ({ page }) => {
  await openApp(page);
  const weeks = await page.evaluate(() => (window as any).WEEKS.map((w: any) => [...new Set(w.days.map((d: any) => d.meals[2].dish).filter((x: string) => /sous-vide/i.test(x)))]));
  for (const w of weeks) expect(w.length).toBeGreaterThanOrEqual(2);
  expect(new Set(weeks.flat()).size).toBe(weeks.flat().length);
});

test('sous-vide oběd řekne, kdy vložit sáček, a druhý den už ne', async ({ page }) => {
  await openApp(page);
  const lunch = page.locator('.meal').nth(2);
  await expect(lunch).toContainText('Na 12:00 vlož maso v 10:40 (65 °C, 2,5 cm, 1 h 10 min)');
  await expect(lunch).toContainText('do vody s ledem');
  await page.locator('[data-day="3"]').first().click();
  await expect(lunch).toContainText('Maso máš hotové v sáčku');
  await expect(lunch).not.toContainText('Na 12:00');
});
