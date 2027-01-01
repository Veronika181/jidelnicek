import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';
import type { Page } from '@playwright/test';

const open = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'learn'); await page.locator('[data-lpart="muscles"]').click(); };
const pics = (page: Page, sel: string) => page.locator(sel).evaluateAll(l => l.map(s => [...s.querySelectorAll('path, .gh')].map(x => x.getAttribute('d') || x.getAttribute('cx') + ',' + x.getAttribute('cy')).join('|')));
// Správná možnost podle vykreslené polohy: porovná se s dvojicí obrázků v kartě cviku
const right = (page: Page, map: Record<string, string[]>) => page.evaluate(m => {
  const s = document.querySelector('.gform.one svg')!, d = [...s.querySelectorAll('path, .gh')].map(x => x.getAttribute('d') || x.getAttribute('cx') + ',' + x.getAttribute('cy')).join('|');
  const [n, l] = Object.entries(m).find(x => x[1].includes(d))!; return { n, bad: l[1] === d, want: l[1] === d ? (window as any).GYM_FORM[n].err : 'Je to správně' };
}, map);
const readAll = async (page: Page) => {
  const map: Record<string, string[]> = {};
  await page.locator('#forms summary').click();
  for (const n of await page.evaluate(() => Object.keys((window as any).GYM_FORM))) {
    await page.locator(`[data-form="${n}"]`).click(); map[n] = await pics(page, '#learn .gform svg'); await page.keyboard.press('Escape');
  }
  return map;
};

test('každý cvik má dvě různé polohy, kroužek jen u chyby', async ({ page }) => {
  await open(page); const map = await readAll(page);
  expect(Object.keys(map).length).toBe(18);
  for (const [n, l] of Object.entries(map)) { expect(l, n).toHaveLength(2); expect(l[0], n).not.toBe(l[1]); expect(l.join(), n).not.toMatch(/undefined|null|NaN|,M.*=/); }
  const wrong = await page.evaluate(() => { const w = window as any; return Object.entries<any>(w.GYM_FORM).filter(([n, F]) => !w.GYM_HOWTO[n] || !w.GYM_INFO[n] || !F.alt.length || F.alt.includes(F.err) || F.mark.some((v: number, i: number) => v < 0 || v > [156, 106, 20][i])).map(x => x[0]); });
  expect(wrong).toEqual([]);
  await page.locator('[data-form="Leg press"]').click();
  await expect(page.locator('#learn .gform figure').nth(0).locator('.gmk')).toHaveCount(0);
  await expect(page.locator('#learn .gform figure').nth(1).locator('.gmk')).toHaveCount(1);
  await expect(page.locator('#learn')).toContainText('Zadek se zvedá ze sedačky');
});

test('hra: celé kolo, chyba ve výpisu, nejlepší výsledek', async ({ page }) => {
  await open(page); const map = await readAll(page); let fine = 0, missed = '';
  await page.locator('#forms [data-formgame]').click();
  for (let i = 0; i < 10; i++) {
    await expect(page.locator('#learn')).toContainText(`${i + 1} z 10`);
    await expect(page.locator('#learn .gmk')).toHaveCount(0);
    const r = await right(page, map); if (!r.bad) fine++;
    const t = await page.locator('[data-gopt]').allTextContents(); expect(new Set(t).size).toBe(3); expect(t).toContain('Je to správně');
    const k = t.indexOf(r.want); expect(k, r.n).toBeGreaterThanOrEqual(0);
    if (i === 4) missed = r.n;
    await page.locator('[data-gopt]').nth(i === 4 ? (k + 1) % 3 : k).click();
    await expect(page.locator('#lres')).toContainText(i === 4 ? 'Kdepak' : 'Správně');
    await page.locator('[data-gopt="next"]').click();
  }
  expect(fine).toBe(3);
  await expect(page.locator('#learn')).toContainText('9 z 10 správně');
  await expect(page.locator('#learn .snotes')).toContainText(missed.replace(/ \((sekundy|zvedání pánve)\)/, ''));
  expect((await stored(page)).study.form).toBe(9);
  await page.keyboard.press('Escape'); await expect(page.locator('#forms [data-formgame]')).toContainText('nejlíp 9 z 10');
});

test('obrázky jsou i v Jak na to, jde to vyhledat a je to čitelné', async ({ page }) => {
  await open(page);
  await page.locator('.llist [data-muscle="zadek"]').click();
  const d = page.locator('#learn details.howto').filter({ has: page.locator('.gform') }).first();
  await d.locator('summary').click(); await expect(d.locator('.gform figure')).toHaveCount(2); await expect(d.locator('.gform')).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('#modal')!.scrollWidth <= document.querySelector('#modal')!.clientWidth + 1)).toBe(true);
  expect((await new AxeBuilder({ page }).include('#modal').analyze()).violations.map(v => v.id)).toEqual([]);
  await page.keyboard.press('Escape');
  await page.locator('#forms [data-formgame]').click();
  expect((await new AxeBuilder({ page }).include('#modal').analyze()).violations.map(v => v.id)).toEqual([]);
});
