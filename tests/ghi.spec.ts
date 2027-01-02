import { test, expect, openApp, openTab, stored } from './fixtures';
const GHI = 'Ghí (přepuštěné máslo)', OIL = 'Olivový olej';

test('ghí je u opékaných jídel, v nákupu i v postupu', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(([g, o]) => { const w = window as any, l = [...w.WEEKS.flatMap((x: any) => x.days.flatMap((d: any) => d.meals)), ...w.MORE_RECIPES].filter((m: any) => m.items); const has = (m: any, n: string) => m.items.some((i: any) => i[0] === n);
    return { both: l.filter((m: any) => has(m, g) && has(m, o)).map((m: any) => m.dish), text: l.filter((m: any) => /ghí/i.test((m.steps || []).join()) && !has(m, g)).map((m: any) => m.dish), weeks: w.WEEKS.map((x: any) => x.days.some((d: any) => d.meals.some((m: any) => has(m, g)))) }; }, [GHI, OIL]);
  expect(r).toEqual({ both: [], text: [], weeks: [true, true, true, true] });
  const wed = page.locator('.meal', { hasText: 'Sous-vide kuřecí kari' }).first(); await expect(wed).toContainText('Ghí');
  await openTab(page, 'shop'); await expect(page.locator('#view')).toContainText('Ghí');
});

test('týden s upravenými porcemi dostane ghí jednou, vlastní změna pak vydrží', async ({ page }) => {
  const meal = (dish: string, g: number) => ({ meal: 'Oběd', dish, note: '', items: [['Kuřecí prsa (syrová)', 155], [OIL, g]] });
  const day = (n: string) => ({ day: n, meals: [meal('Kuřecí noky s brokolicí', 4), meal('Těstovinový salát s tuňákem', 6)] });
  await openApp(page, { plans: { 0: { name: 'Týden 1', days: ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'].map(day) } } });
  const inp = page.locator('input.food').nth(1); await expect(inp).toHaveValue(GHI); await expect(page.locator('input.food').nth(3)).toHaveValue(OIL);
  // v mobilu je políčko schované, dokud se jídlo neotevře
  await inp.evaluate((e: HTMLInputElement, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, OIL); await expect.poll(async () => (await stored(page)).plans[0].days[2].meals[0].items[1]).toEqual([OIL, 4]);
  await page.reload(); await expect(page.locator('input.food').nth(1)).toHaveValue(OIL);
});

test('druhá vlna: kdo už první ghí dostal, tomu se vlastní návrat k oleji nepřepíše', async ({ page }) => {
  const m = (dish: string) => ({ meal: 'Oběd', dish, note: '', items: [['Kuřecí prsa (syrová)', 155], [OIL, 4]] });
  await openApp(page, { ghi: 1, plans: { 0: { name: 'Týden 1', days: ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'].map(day => ({ day, meals: [m('Kuřecí noky s brokolicí'), m('Kuřecí prsa s rýží a brokolicí')] })) } } });
  await expect(page.locator('input.food').nth(1)).toHaveValue(OIL); await expect(page.locator('input.food').nth(3)).toHaveValue(GHI);
});
