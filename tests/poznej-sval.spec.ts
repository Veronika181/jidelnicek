import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';
import type { Page } from '@playwright/test';

const open = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'learn'); await page.locator('[data-lpart="muscles"]').click(); await page.locator('#view [data-mg]').click(); };
// Správná odpověď se pozná jen z otázky a dat, stejně jako u člověka
const answer = (page: Page) => page.evaluate(() => {
  const w = window as any, h = document.querySelector('.mgame h2')!.textContent!, M = w.MUSCLES;
  if (h.startsWith('Ťukni na: ')) return M.find((m: any) => m.name === h.slice(10)).id;
  if (h.startsWith('Co hlavně procvičí ')) return M.find((m: any) => m.ex.some((n: string) => n.replace(' (sekundy)', '') === h.slice(19, -1))).id;
  const d = document.querySelector('.mgame .mu.on')!.getAttribute('d'), svg = document.createElement('div');
  const all = [...document.querySelectorAll('.mgame .mu')].map(x => x.getAttribute('d')), side = document.querySelector('.mgame figcaption')!.textContent === 'zepředu' ? 'p' : 'z';
  return M.filter((m: any) => m.side === side)[all.indexOf(d)].id;
});
const pick = async (page: Page, id: string) => { const b = page.locator(`button[data-mgpick="${id}"]`); if (await b.count()) await b.click(); else await page.locator(`path[data-mgpick="${id}"]`).press('Enter'); };

test('celé kolo bez chyby: každý sval jednou a všechno se zapíše', async ({ page }) => {
  await open(page);
  const seen: string[] = [], kinds = new Set<string>();
  for (let i = 0; i < 13; i++) {
    await expect(page.locator('.mgame')).toContainText(`${i + 1} z 13`);
    kinds.add((await page.locator('.mgame h2').innerText()).replace(/^(Ťukni na|Co hlavně).*/, '$1'));
    const id = await answer(page), h = await page.locator('.mgame h2').innerText(); seen.push(id);
    if (h.startsWith('Co hlavně')) expect(h).not.toMatch(/triceps|biceps|lýtka|hrudník|ramen/i); await pick(page, id);
    await expect(page.locator('.mgame [role="status"]')).toContainText('✓ Správně');
    await page.locator('[data-mg="next"]').click();
  }
  expect(new Set(seen).size).toBe(13); expect(kinds.size).toBe(5);
  await expect(page.locator('.mgame')).toContainText('Poznáš 13 z 13 svalů');
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('#view [data-mg]')).toContainText('13 / 13');
  expect(Object.keys((await stored(page)).study).filter(k => k.startsWith('poznej.'))).toHaveLength(13);
});

test('chybu opraví, sval nabídne k procvičení a pustí jen chyby', async ({ page }) => {
  await open(page);
  const first = await answer(page), other = await page.evaluate(x => [...document.querySelectorAll('[data-mgpick]')].map(b => (b as HTMLElement).dataset.mgpick || b.getAttribute('data-mgpick')).find(i => i !== x), first);
  await pick(page, other!);
  await expect(page.locator('.mgame [role="status"]')).toContainText('✗');
  await page.locator('[data-mg="next"]').click();
  for (let i = 1; i < 13; i++) { await pick(page, await answer(page)); await page.locator('[data-mg="next"]').click(); }
  await expect(page.locator('.mgame')).toContainText('12 z 13 správně');
  await page.locator('[data-mg="bad"]').click();
  await expect(page.locator('.mgame')).toContainText('1 z 1');
  const other2 = await answer(page); expect(other2).toBe(first);
  const wrong = await page.evaluate(x => [...document.querySelectorAll('[data-mgpick]')].map(b => b.getAttribute('data-mgpick')).find(i => i !== x), first);
  await pick(page, wrong!); await page.locator('[data-mg="next"]').click();
  await page.locator(`.mgame [data-mgcard="${first}"]`).click();
  await expect(page.locator('#learn')).toContainText('Častá chyba');
});

test('ťuknutí těsně vedle úzkého svalu se počítá', async ({ page }) => {
  await open(page);
  for (let i = 0; i < 60; i++) {
    if (await page.locator('[data-mg="all"]:visible').count() && !await page.locator('.mgame h2', { hasText: '?' }).count() && !await page.locator('path[data-mgpick]').count()) await page.locator('.mgame [data-mg="all"]').click();
    const id = await answer(page), p = page.locator(`path[data-mgpick="${id}"]`);
    if (!await p.count()) { await pick(page, id); await page.locator('[data-mg="next"]').click(); continue; }
    const at = await p.evaluate(el => { // bod kousek za krajem svalu, kde je holé tělo nebo pozadí obrázku
      el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(), near = (x: number, y: number) => document.elementFromPoint(x, y)?.getAttribute('data-mgpick');
      for (let y = r.top + 4; y < r.bottom; y += 3) for (const x of [r.left - 3, r.right + 3]) { if (near(x, y)) continue; let ok = true; for (let k = 0; k < 8; k++) { const n = near(x + 8 * Math.cos(k * Math.PI / 4), y + 8 * Math.sin(k * Math.PI / 4)); if (n && n !== el.getAttribute('data-mgpick')) ok = false; } if (ok && document.elementFromPoint(x, y)?.closest('svg') && near(x < r.left ? x + 8 : x - 8, y)) return [x, y]; }
      return null;
    });
    if (at) { await page.mouse.click(at[0], at[1]); await expect(page.locator('.mgame [role="status"]')).toContainText('✓'); return; }
    await pick(page, id); await page.locator('[data-mg="next"]').click();
  }
  throw new Error('nenašel se bod vedle svalu');
});

for (const theme of ['light', 'dark']) test(`poznej sval na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, { theme });
  for (let i = 0; i < 4; i++) {
    expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
    for (const after of [false, true]) {
      if (after) await pick(page, await page.evaluate(() => document.querySelector('[data-mgpick]')!.getAttribute('data-mgpick')!));
      const { violations } = await new AxeBuilder({ page }).include('.mgame').withTags(['wcag2a', 'wcag2aa']).analyze();
      expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    }
    await page.locator('[data-mg="next"]').click();
  }
});

test('každý sval má český i latinský odborný název a karta ukáže oba', async ({ page }) => {
  await openApp(page); await openTab(page, 'learn'); await page.locator('[data-lpart="muscles"]').click();
  const la = await page.evaluate(() => (window as any).MUSCLES.map((m: any) => m.la));
  expect(new Set(la).size).toBe(13); for (const x of la) expect(x).toMatch(/^muscul(us|i) /);
  await page.locator('.llist [data-muscle="triceps"]').click();
  await expect(page.locator('#learn')).toContainText('trojhlavý sval pažní');
  await expect(page.locator('#learn [lang="la"]')).toHaveText('musculus triceps brachii');
});
