import { test, expect, openApp, stored } from './fixtures';
const S = 'Tvarohová svačinka s paprikou', T = 'Toast se sýrem a rajčaty', C = 'Šunka, sýr a cherry rajčata';

test('v zimním Týdnu 1 se svačina neopakuje třikrát a kontrola týdne ji nehlásí', async ({ page }) => {
  await openApp(page); await page.locator('[data-pv="week"]').click();
  await expect(page.locator('#weekCheck')).not.toContainText('Víckrát za týden'); await expect(page.locator('#weekCheck')).not.toContainText('víckrát za den'); await expect(page.locator('#view')).toContainText(C);
});

test('uložený týden: nedělní toast se vymění jednou, vlastní volba pak zůstane', async ({ page }) => {
  const days = ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'].map((day, i) => ({ day, meals: [{ meal: 'Svačina 2', dish: [0, 1, 6].includes(i) ? T : 'Tvaroh s medem', items: [['Tvaroh netučný', 150]], note: '' }] }));
  await openApp(page, { plans: { '0@zima': { name: 'Týden 1', days } } }); // tvaroh s medem zároveň nahradila Svačinka
  const dishes = async () => { await page.locator('[data-day="6"]').click(); return (await stored(page)).plans['0@zima'].days.map((d: any) => d.meals[0].dish); };
  expect(await dishes()).toEqual([T, T, S, S, S, S, C]);
  await page.evaluate(([t]) => { const k = 'jidelnicek-v1', s = JSON.parse(localStorage.getItem(k)!); s.plans['0@zima'].days[6].meals[0].dish = t; localStorage.setItem(k, JSON.stringify(s)); }, [T]);
  await page.reload(); expect((await dishes())[6]).toBe(T);
});
