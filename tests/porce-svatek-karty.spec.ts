import { test, expect, openApp, openTab, stored, profile } from './fixtures';

const day = async (page: any, i: number) => page.locator(`.days [data-day="${i}"]`).click();
const short = { profile: { ...profile, fullMeals: false } };

test('kalorie druhého se spočítají z váhy a změní porce', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page);
  await openTab(page, 'profile');
  await page.locator('#husCalc summary').click();
  await expect(page.locator('#husOut')).toContainText('Vyplň váhu');
  await page.locator('#p_husKg').fill('80'); await page.locator('#p_husCm').fill('180'); await page.locator('#p_husAge').fill('40');
  await expect(page.locator('#husOut')).toContainText(/2\s420 kcal/); // (800 + 1125 − 200 + 5) × 1,4
  await page.locator('#p_husGoal').selectOption('-500');
  await expect(page.locator('#husOut')).toContainText(/1\s920 kcal/);
  expect((await stored(page)).profile.husKcal).toBe('');
  await page.locator('[data-hususe]').click();
  expect((await stored(page)).profile.husKcal).toBe('1920');
  await expect(page.locator('#husOut')).toContainText('Podle toho se počítají');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.locator('#toast button').click();
  expect((await stored(page)).profile.husKcal).toBe('');
});

test('sváteční jídla mají známé potraviny, cenu a postup', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => {
    const w = window as any, F = new Map(w.FOODS.map((f: any) => [f.n, f]));
    return w.TREATS.flatMap((t: any) => {
      const k = t.items.reduce((a: number, [n, g]: any) => a + ((F.get(n) as any)?.kcal || NaN) * g / 100, 0);
      return [!(k > 500 && k < 850) && `${t.dish} ${k}`, !(w.RECIPES[t.dish]?.length > 2) && `${t.dish} postup`, t.items.some(([n]: any) => w.PRICES[n] == null) && `${t.dish} cena`, /játr|žampion|houb|kopr/i.test(JSON.stringify(t)) && `${t.dish} nechtěné`].filter(Boolean);
    });
  })).toEqual([]);
});

test('sváteční oběd v sobotu zmenší zbytek dne, změní nákup a jde vrátit', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('[data-treat]')).toHaveCount(0); // ve středu se nenabízí
  await day(page, 5);
  const before = await page.locator('.meal .dish').allInnerTexts(), kc = async () => +(await page.locator('.hs-plan').innerText()).replace(/\s/g, '').match(/dne(\d+)/)![1];
  await page.locator('[data-treat]').click();
  await expect(page.locator('#treat')).toContainText(before[2]);
  await page.locator('[data-treatset="0"]').click();
  await expect(page.locator('.meal .dish').nth(2)).toHaveText('Domácí burger s hranolky');
  expect(await kc()).toBeLessThan(1700);
  await expect(page.locator('[data-treat]')).toContainText('vybrané');
  const d = Object.values<any>((await stored(page)).plans)[0].days;
  expect(d[4].meals[2].note).toContain('jen na dnešek'); expect(d[5].treat.date).toBe('2027-01-09');
  await openTab(page, 'shop');
  await expect(page.locator('[data-shop="Hranolky do trouby (mražené)"]')).toHaveCount(1);
  await openTab(page, 'plan'); await day(page, 6);
  await expect(page.locator('[data-treat]')).toContainText('máš v sobotu');
  await day(page, 5);
  await page.locator('[data-treat]').click(); await page.locator('[data-treatoff]').click();
  expect(await page.locator('.meal .dish').allInnerTexts()).toEqual(before);
  const e = Object.values<any>((await stored(page)).plans)[0].days;
  expect(e[5].treat).toBeUndefined(); expect(e[4].meals[2].note).not.toContain('jen na dnešek');
});

test('nový výběr v neděli zruší sobotní a za měsíc se jídlo neopakuje', async ({ page }) => {
  await openApp(page);
  await day(page, 5); await page.locator('[data-treat]').click(); await page.locator('[data-treatset="1"]').click();
  await day(page, 6); await page.locator('[data-treat]').click(); await page.locator('[data-treatmi="4"]').click(); await page.locator('[data-treatset="3"]').click();
  await expect(page.locator('.meal .dish').nth(4)).toHaveText('Špagety carbonara');
  expect(Object.values<any>((await stored(page)).plans)[0].days.filter((d: any) => d.treat)).toHaveLength(1);
  await page.clock.setFixedTime(new Date('2027-01-31T09:00:00+01:00'));
  await page.reload();
  expect(await page.evaluate(() => document.querySelector('#view')!.textContent)).not.toContain('carbonara');
  await page.locator('select').first().selectOption({ index: 0 });
  await day(page, 6);
  await expect(page.locator('.meal .dish').nth(4)).not.toHaveText('Špagety carbonara');
});

test('v mobilu je celé jen jídlo na řadě, ostatní se rozbalí', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page, short);
  const list = (i: number) => page.locator('.meal').nth(i).locator('.ingr');
  await expect(list(0)).toBeVisible(); await expect(list(1)).toBeHidden();
  await expect(page.locator('[data-rescue]')).toHaveCount(0);
  await page.locator('[data-showm="2"]').click();
  await expect(list(2)).toBeVisible();
  await page.locator('[data-morem="2"]').click();
  await expect(page.locator('[data-alt="2"]')).toBeVisible(); await expect(page.locator('[data-fphin="2"]')).toHaveCount(1); await expect(page.locator('[data-fold="2"]')).toBeVisible();
  await page.locator('[data-fold="2"]').click();
  await expect(page.locator('.meal').nth(2).locator('.items')).toBeVisible();
  await page.locator('[data-morem="2"]').click();
  await expect(page.locator('[data-alt="2"]')).toHaveCount(0);
  await page.locator('[data-eat="0"]').click();
  await expect(list(0)).toBeHidden(); await expect(list(1)).toBeVisible(); // na řadě je další
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await openTab(page, 'profile');
  await page.locator('[data-fullm]').check();
  await openTab(page, 'plan');
  await expect(list(4)).toBeVisible();
});
