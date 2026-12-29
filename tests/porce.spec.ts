import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, stored, profile } from './fixtures';

/** Součty dne z obrazovky: kalorie a bílkoviny. */
const day = async (page: Page, w: string, d: number) => {
  await page.locator('#weekSel').selectOption(w);
  await page.locator(`[data-day="${d}"]`).first().click();
  const t = (await page.locator('#view').innerText()).replace(/\s+/g, ' ');
  return { kcal: +t.match(/Plán dne ([\d ]+) kcal/)![1].replace(/ /g, ''), b: +t.match(/Bílkoviny ([\d]+) ?\//)![1] };
};
const scale = async (page: Page) => { await page.clock.setFixedTime(new Date('2027-01-02T10:00:00+01:00')); await openApp(page); await page.locator('#startCard [data-scale]').click(); };

test('přizpůsobené porce sedí na kalorie a neuberou bílkoviny', async ({ page }) => {
  await scale(page);
  const all: number[] = [];
  for (const w of ['0', '1', '2', '3']) for (const d of [0, 2, 4, 6]) {
    const x = await day(page, w, d);
    expect.soft(Math.abs(x.kcal - 1510), `T${+w + 1} den ${d} kcal ${x.kcal}`).toBeLessThanOrEqual(100);
    expect.soft(x.b, `T${+w + 1} den ${d} bílkoviny`).toBeGreaterThanOrEqual(105);
    all.push(x.b);
  }
  expect(all.reduce((a, b) => a + b, 0) / all.length).toBeGreaterThanOrEqual(122); // cíl je 128 g
});

test('vejce, toasty a tortilly zůstanou po celých kusech', async ({ page }) => {
  await scale(page);
  await page.locator('[data-day="6"]').first().click();
  await expect(page.locator('.meal .dish').first()).toContainText('Míchaná vejce');
  const g = await page.locator('.meal').first().locator('.items input[type=number]').first().inputValue(); // první řádek jsou vejce
  expect(+g).toBeGreaterThan(0);
  expect(+g % 55).toBe(0);
});

test('přizpůsobení nepřepisuje hotové týdny a jde vrátit', async ({ page }) => {
  await scale(page);
  let s = await stored(page);
  expect(s.fitKcal).toBe(1510); expect(s.fitB).toBe(128); expect(s.plans).toEqual({});
  await page.getByRole('button', { name: 'Zpět', exact: true }).click();
  s = await stored(page); expect(s.fitKcal).toBe(0);
});

test('druhé přizpůsobení na stejný cíl už gramy nemění', async ({ page }) => {
  await scale(page);
  const a = await day(page, '0', 0);
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)!); s.fitKcal = 1300; localStorage.setItem(k, JSON.stringify(s)); }, 'jidelnicek-v1');
  await page.reload();
  expect((await day(page, '0', 0)).kcal).toBeLessThan(a.kcal);
  await page.locator('#startCard [data-scale]').click();
  expect(await day(page, '0', 0)).toEqual(a);
});

test('nákup píše balení, která jdou koupit', async ({ page }) => {
  await openApp(page, { profile });
  await openTab(page, 'shop');
  const row = (n: string) => page.locator('.shop-item', { hasText: n }).first();
  await expect(row('Toastový chléb')).toContainText('× 375 g');
  await expect(row('Vejce')).toContainText('× plato 10 ks');
  await expect(row('Jablko')).toContainText(/cca \d+ ks/);
  await expect(row('Brokolice')).toContainText('× 500 g');
});

test('nový týden nedá mléčné dvakrát denně, ani když ho úprava porcí zvětší', async ({ page }) => {
  await openApp(page);
  // Na výběr zůstane jen mléčná snídaně, svačina se 40 g tvarohu a svačina bez mléka
  await page.evaluate(k => {
    const w = window as any, keep = ['Ovesná kaše s lesním ovocem a skyrem', 'Vejce plněná tvarohem s ředkvičkami', 'Jablko s arašídovým máslem'], s = JSON.parse(localStorage.getItem(k)!);
    s.fav = {}; for (const m of [...w.MORE_RECIPES, ...w.WEEKS.flatMap((x: any) => x.days.flatMap((d: any) => d.meals))]) if (/Snídaně|Svačina/.test(m.meal) && !keep.includes(m.dish)) s.fav[m.dish] = -1;
    localStorage.setItem(k, JSON.stringify(s));
  }, 'jidelnicek-v1');
  await page.reload();
  await page.locator('.moreacts summary').click(); await page.locator('[data-gen]').click();
  await page.getByRole('button', { name: 'Sestavit týden' }).click();
  const s = await stored(page), wk = s.customWeeks[s.customWeeks.length - 1];
  for (const d of wk.days) expect([1, 3].map(i => d.meals[i].dish)).toEqual(['Jablko s arašídovým máslem', 'Jablko s arašídovým máslem']);
});
