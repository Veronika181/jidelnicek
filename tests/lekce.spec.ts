import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored, profile, TODAY, lessonTopic } from './fixtures';

test('každá lekce má téma, text, úkol a kvíz s platnou odpovědí', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const { LESSONS: L, LESSON_TOPICS: T } = window as any;
    return { n: L.length, ids: new Set(L.map((l: any) => l.id)).size,
      bad: L.filter((l: any) => !T[l.t] || !l.p.length || !l.tip || l.q.length !== 4 || l.q[1].length !== 3 || !l.q[1][l.q[2]] || !l.q[3]).map((l: any) => l.id) };
  });
  expect(r).toEqual({ n: 84, ids: 84, bad: [] });
});

test('kvíz vysvětlí chybu, uloží ji a lekce jde zopakovat', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'learn');
  await lessonTopic(page, 'deficit');
  await page.locator('.llist [data-lesson="deficit"]').click();
  await page.locator('[data-lans="0"]').click();
  await expect(page.locator('#lres')).toContainText('Správně je: Kolik sním za celý den a týden.');
  await expect(page.locator('[data-lans="1"]')).toBeDisabled();
  expect((await stored(page)).learned).toEqual({ deficit: { d: TODAY, ok: false } });
  await page.reload();
  await openTab(page, 'learn');
  await expect(page.locator('.llist [data-lesson="deficit"]')).toContainText('zopakovat');
  await lessonTopic(page, 'deficit');
  await page.locator('.llist [data-lesson="deficit"]').click();
  await page.locator('[data-lans="1"]').click();
  await expect(page.locator('#lres')).toContainText('Správně!');
  await page.getByRole('button', { name: 'Další lekce' }).click();
  await expect(page.locator('#learn h2')).toContainText('Jak rychle je akorát');
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('.llist [data-lesson="deficit"]')).toContainText('umím');
});

test('témata filtrují a v den fitka se nabídne pohyb', async ({ page }) => {
  await openApp(page, { profile: { ...profile, gymDays: '2' } });
  await openTab(page, 'learn');
  await expect(page.locator('#view .btn.wide[data-lesson]')).toContainText('Proč posilovat při hubnutí');
  await expect(page.locator('.llist li:visible')).toHaveCount(0);
  await page.locator('[data-ltopic="hlava"] summary').click();
  await expect(page.locator('.llist li:visible')).toHaveCount(18);
});

test('po přečtení všeho nabídne nejdřív lekci, která nevyšla', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jidelnicek-v1')!);
    s.learned = Object.fromEntries((window as any).LESSONS.map((l: any) => [l.id, { d: '2027-01-05', ok: l.id !== 'piti' }]));
    localStorage.setItem('jidelnicek-v1', JSON.stringify(s));
  });
  await page.reload();
  await openTab(page, 'learn');
  await expect(page.locator('#view .btn[data-lesson]')).toContainText('Zopakovat: Pití přes den');
  await expect(page.locator('#view')).toContainText('Všechny lekce máš přečtené');
  await page.locator('[data-daily]').click();
  await expect(page.locator('#learn')).toContainText('otázka 1 z 10');
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.locator('.card [data-lpart="exam"]').click();
  await expect(page.locator('#view')).toContainText('Plán na zkoušku');
});

for (const theme of ['light', 'dark']) test(`lekce jsou čitelné a nepřetékají na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openApp(page, { theme });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await openTab(page, 'learn');
  const check = async () => {
    expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).include('#modal').withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  };
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await lessonTopic(page, 'krabicky');
  await page.locator('.llist [data-lesson="krabicky"]').click();
  await page.locator('[data-lans="0"]').click();
  await check();
});
