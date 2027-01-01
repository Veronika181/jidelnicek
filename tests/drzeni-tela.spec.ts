import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';
import type { Page } from '@playwright/test';

const open = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'learn'); await page.locator('[data-lpart="muscles"]').click(); };
// Správná možnost podle vykreslené postavy a otázky
const good = (page: Page) => page.evaluate(() => {
  const w = window as any, h = document.querySelector('.mgame h2')!.textContent!, b = [...document.querySelectorAll<HTMLElement>('[data-pgpick]')], t = b.map(x => x.textContent!);
  const spine = document.querySelector('.mgame .ps')!.getAttribute('d'), legs = [...document.querySelectorAll('.mgame .pb, .mgame .ps')].map(x => x.getAttribute('d')).join();
  const all = [...document.querySelectorAll<HTMLElement>('#postures [data-posture]')].map(x => [x.dataset.posture, [...x.querySelectorAll('.pb, .ps')].map(y => y.getAttribute('d')).join()]);
  const id = all.find(x => x[1] === legs)![0], P = w.POSTURES.find((x: any) => x.id === id), Q = w.POSTURE_Q.find((x: any) => x[0] === id && x[1] === h);
  return { id, i: t.findIndex(x => Q ? x === Q[2][0] : x === P.name || x.toLowerCase() === P.tech.toLowerCase()), spine };
});
const play = async (page: Page, n: number, wrongAt = -1) => {
  for (let i = 0; i < n; i++) {
    await expect(page.locator('.mgame')).toContainText(`${i + 1} z ${n}`);
    const g = await good(page); expect(g.i).toBeGreaterThanOrEqual(0);
    await expect(page.locator('.mgame .pm')).toHaveCount(0); // před odpovědí kroužek neprozrazuje
    await page.locator(`[data-pgpick="${i === wrongAt ? (g.i + 1) % 3 : g.i}"]`).click();
    await expect(page.locator('.mgame [role="status"]')).toContainText(i === wrongAt ? '✗' : '✓');
    await page.locator('[data-pg="next"]').click();
  }
};

test('celé kolo pozná všech devět postav a výsledky zůstanou', async ({ page }) => {
  await open(page);
  await page.locator('#postures [data-pg]').click(); await play(page, 13);
  await expect(page.locator('.mgame')).toContainText('umíš 13 z 17');
  await page.locator('.mgame [data-pg="all"]').click(); await play(page, 13);
  await expect(page.locator('.mgame')).toContainText('umíš 17 z 17');
  expect(Object.entries((await stored(page)).study).filter(([k, v]) => k.startsWith('drzeni.') && v === 1)).toHaveLength(17);
});

test('chyba se vrátí k zopakování a otevře kartu postavy', async ({ page }) => {
  await open(page);
  await page.locator('#postures [data-pg]').click(); await play(page, 13, 0);
  await expect(page.locator('.mgame')).toContainText('12 z 13 správně');
  await page.locator('[data-pg="bad"]').click(); await play(page, 1, 0);
  await page.locator('.mgame [data-posture]').click();
  await expect(page.locator('.pcard')).toContainText('Co vidíš:');
});

test('karty ukážou svaly, cviky s obrázkem a u skoliózy jen odborníka', async ({ page }) => {
  await open(page);
  await expect(page.locator('#postures [data-posture]')).toHaveCount(9);
  const ids = await page.evaluate(() => (window as any).POSTURES.map((x: any) => [x.id, (x.str || []).length + (x.sil || []).length]));
  for (const [id, n] of ids) {
    await page.locator(`#postures [data-posture="${id}"]`).click();
    await expect(page.locator('.pcard .mex .gpic')).toHaveCount(n);
    if (id === 'kyfoza') await expect(page.locator('.pcard')).toContainText('mezilopatkové');
    if (id === 'skolioza') await expect(page.locator('.pcard')).toContainText('patří k lékaři nebo fyzioterapeutovi');
    await page.getByRole('button', { name: 'Zavřít' }).click();
  }
});

test('hra jde spustit i z bodu zkoušky', async ({ page }) => {
  await open(page);
  await page.locator('.seg [data-lpart="exam"]').click();
  await page.evaluate(() => document.querySelectorAll('#view details').forEach(d => { (d as HTMLDetailsElement).open = true; }));
  await page.locator('#view [data-ew="z3a"]').first().click();
  await page.locator('#learn [data-pg]').click();
  await expect(page.locator('.mgame')).toContainText('Držení těla · 1 z 13');
});

for (const theme of ['light', 'dark']) test(`držení těla na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, { theme });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const axe = async (sel: string) => { const { violations } = await new AxeBuilder({ page }).include(sel).withTags(['wcag2a', 'wcag2aa']).analyze(); expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]); };
  await axe('#postures');
  await page.locator('[data-posture="lordoza"]').click(); await axe('.pcard');
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.locator('#postures [data-pg]').click(); await page.locator('[data-pgpick="0"]').click(); await axe('.mgame');
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
});
