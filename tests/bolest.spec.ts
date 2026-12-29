import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, profile, stored } from './fixtures';

const open = async (page: Page, state = {}, plan = 'A') => {
  await openApp(page, { profile, ...state });
  await openTab(page, 'gym');
  await page.locator(`[data-gymsel="${plan}"]`).click();
};
const pain = (page: Page, k: string) => page.locator(`#pain [data-pain="${k}"]`);
const names = (page: Page) => page.locator('.gymlist .gn > b').allTextContents();
const act = (page: Page, a: string) => page.locator(`#guide [data-gw="${a}"]`);
const today = (page: Page) => page.evaluate(() => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); });

test('každý cvik má určené, co zatěžuje, a každé místo má radu', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const w = window as any, P = Object.keys(w.PAINS);
    return { chybi: Object.keys(w.GYM_LOAD).filter(n => w.PAIN_EX[n] == null), navic: Object.keys(w.PAIN_EX).filter(n => !w.GYM_LOAD[n]),
      spatne: Object.values(w.PAIN_EX).filter((x: any) => [...x].some(k => !P.includes(k))), rady: P.filter(k => !w.PAINS[k].tip || !w.PAINS[k].stop) };
  });
  expect(r).toEqual({ chybi: [], navic: [], spatne: [], rady: [] });
});

test('bolavé koleno vymění cviky jen pro dnešek a vypnutí je vrátí', async ({ page }) => {
  await open(page);
  const before = await names(page);
  await page.locator('#pain summary').click();
  await page.locator('[data-gkg="1"]').fill('22');
  await pain(page, 'K').click();
  const after = await names(page);
  expect(after).not.toContain('Leg press');
  expect(after).not.toContain('Zakopávání na stroji');
  expect(after[1]).toBe(before[1]);
  expect(new Set(after).size).toBe(after.length);
  await expect(page.locator('.gymlist')).toContainText('Dnes místo: Leg press');
  await expect(page.locator('[data-gkg="1"]')).toHaveValue('22');
  await expect(page.locator('#pain')).toContainText('Kdy k lékaři');
  await page.locator('[data-grep="0.0"]').fill('10');
  await page.locator('[data-gymsave]').click();
  const s = await stored(page);
  expect(s.train ?? null).toBeNull();
  expect(s.workouts[0].ex.map((x: any) => x.n)).toContain(after[0]);
  await page.locator('[data-gymsel="A"]').click();
  await page.locator('#pain [data-pain=""]').click();
  expect(await names(page)).toEqual(before);
});

test('žádná kombinace míst nenabídne cvik, který je zatěžuje, a nespadne', async ({ page }) => {
  await open(page);
  const d = await today(page);
  for (const [plan, p] of [['A', 'K'], ['A', 'B'], ['B', 'R'], ['B', 'KB'], ['D', 'Z'], ['D', 'KYBCRLZT']]) {
    await page.evaluate(([d, p]) => { const k = 'jidelnicek-v1', s = JSON.parse(localStorage.getItem(k)!); s.pain = { [d]: p }; localStorage.setItem(k, JSON.stringify(s)); }, [d, p]);
    await page.reload();
    await openTab(page, 'gym');
    await page.locator(`[data-gymsel="${plan}"]`).click();
    const l = await page.locator('.gymlist .gx:not(.gskip) .gn > b').allTextContents();
    expect(l.length).toBeGreaterThan(0);
    expect(await page.evaluate(([l, p]) => (l as string[]).filter(n => [...(p as string)].some(k => (window as any).PAIN_EX[n].includes(k))), [l, p])).toEqual([]);
  }
});

test('uprostřed tréninku hotové série zůstanou a zbytek se upraví', async ({ page }) => {
  await open(page);
  await page.locator('#todayGym [data-gwstart]:not([data-short])').click();
  await act(page, 'done').click();
  await act(page, 'hurt').click();
  await page.locator('#guide [data-gw="ow"][data-p="K"]').click();
  await expect(page.locator('#guide h2')).not.toHaveText('Leg press');
  const ex = await page.evaluate(() => JSON.parse(localStorage.getItem('jidelnicek-trenink')!).ex);
  expect(ex[0]).toMatchObject({ n: 'Leg press' });
  expect(ex[0].reps).toHaveLength(1);
  expect(ex.slice(1).map((x: any) => x.n)).not.toContain('Zakopávání na stroji');
  await act(page, 'back').click();
  await expect(page.locator('#guide .note')).toContainText('Radši ho už nedělej');
  await page.locator('#modal').getByRole('button', { name: 'Zavřít', exact: true }).last().click();
  await expect(page.locator('#pain summary')).toContainText('koleno');
});

test('opakovaná bolest pošle k lékaři, druhý den se cviky vrátí a appka se připomene', async ({ page }) => {
  await open(page);
  const days = await page.evaluate(() => [0, 1, 3, 5].map(i => { const d = new Date(); d.setDate(d.getDate() - i); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }));
  const set = (pain: object) => page.evaluate(p => { const k = 'jidelnicek-v1', s = JSON.parse(localStorage.getItem(k)!); s.pain = p; localStorage.setItem(k, JSON.stringify(s)); }, pain);
  await set({ [days[1]]: 'B', [days[2]]: 'B' });
  await page.reload(); await openTab(page, 'gym'); await page.locator('[data-gymsel="A"]').click();
  expect(await names(page)).toContain('Leg press');
  await page.locator('#pain summary').click();
  await expect(page.locator('#pain')).toContainText('Naposledy');
  await pain(page, 'B').click();
  await expect(page.locator('#pain')).toContainText('Vrací se to: spodní záda');
});

test('výběr bolesti je přístupný a vejde se na úzký mobil', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  await page.locator('#pain summary').click();
  await pain(page, 'B').click(); await pain(page, 'R').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).include('#todayGym').analyze()).violations.map(v => v.id)).toEqual([]);
});
