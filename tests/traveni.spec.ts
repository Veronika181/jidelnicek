import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';
import type { Page } from '@playwright/test';

const open = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'learn'); await page.locator('[data-lpart="study"]').click(); };
const play = async (page: Page, n: number, wrongAt = -1) => {
  for (let i = 0; i < n; i++) {
    await expect(page.locator('.mgame')).toContainText(`${i + 1} z ${n}`);
    const q = await page.evaluate(() => {
      const w = window as any, h = document.querySelector('.mgame h2')!.textContent!, Q = w.DIGEST_Q.find((x: any) => x[1] === h), on = document.querySelector('.dfig .on');
      return Q ? { tap: true, id: Q[0], on: !!on } : { tap: false, id: w.DIGEST.find((x: any) => x.d === on!.getAttribute('d')).id, on: false };
    });
    expect(q.on).toBe(false); // u ťukání nesmí být správný orgán předem zelený
    const sel = q.tap ? 'path[data-dgpick]' : '.mgopt [data-dgpick]';
    const id = i === wrongAt ? (await page.locator(sel).evaluateAll(l => l.map(x => (x as HTMLElement).dataset.dgpick!))).find(x => x !== q.id)! : q.id;
    if (q.tap) await page.locator(`path[data-dgpick="${id}"]`).press('Enter'); else await page.locator(`.mgopt [data-dgpick="${id}"]`).click();
    await expect(page.locator('.mgame [role="status"]')).toContainText(i === wrongAt ? '✗' : '✓');
    await page.locator('[data-dg="next"]').click();
  }
};

test('cesta jídla projde všech jedenáct orgánů tam i zpátky', async ({ page }) => {
  await open(page);
  await page.locator('#digest .btn[data-digest]').click();
  const names = await page.evaluate(() => (window as any).DIGEST.map((x: any) => x.name));
  expect(names).toHaveLength(11);
  for (let i = 0; i < 11; i++) {
    await expect(page.locator('#learn h2')).toHaveText(names[i]); await expect(page.locator('#learn .dfig .on')).toHaveCount(1);
    await expect(page.locator('#learn')).toContainText('Co se vstřebává');
    if (i < 10) await page.locator('#learn .row .btn').last().click();
  }
  await page.locator('#learn .row .btn').first().click(); await expect(page.locator('#learn h2')).toHaveText(names[9]);
});

test('hra: dvě kola, chyby a uložené výsledky', async ({ page }) => {
  await open(page);
  await page.locator('#digest [data-dg]').click(); await play(page, 12, 3);
  await expect(page.locator('.mgame')).toContainText('11 z 12 správně');
  await page.locator('[data-dg="bad"]').click(); await play(page, 1);
  await expect(page.locator('.mgame')).toContainText('umíš 12 z 27');
  await page.locator('.mgame [data-dg="all"]').click(); await play(page, 12);
  const n = Object.entries((await stored(page)).study).filter(([k, v]) => k.startsWith('trav.') && v).length;
  expect(n).toBe(23); // druhé kolo bere nejdřív to, co ještě neumí: 5 orgánů a 6 otázek
});

test('ťuknutí do obrázku i kousek vedle trefí orgán', async ({ page }) => {
  await open(page);
  const at = async (x: number, y: number) => { const f = page.locator('#digest .dfig'); await f.scrollIntoViewIfNeeded(); const p = await f.evaluate((s, [a, b]) => { const m = (s as SVGSVGElement).getScreenCTM()!, q = new DOMPoint(a, b).matrixTransform(m), r = s.getBoundingClientRect(); return { x: q.x - r.x, y: q.y - r.y }; }, [x, y]); await f.click({ position: p }); };
  for (const [x, y, name] of [[128, 150, 'Žaludek'], [70, 135, 'Játra'], [77, 168, 'Žlučník'], [120, 192, 'Slinivka'], [148, 235, 'Tlusté střevo'], [89, 90, 'Jícen']] as [number, number, string][]) {
    await at(x, y); await expect(page.locator('#learn h2')).toHaveText(name);
    // po zavření se stránka překreslí, počkej na nový obrázek
    await page.evaluate(() => document.querySelector('#digest')!.setAttribute('data-old', '1')); await page.keyboard.press('Escape'); await expect(page.locator('#digest[data-old]')).toHaveCount(0);
  }
});

test('otázky sedí na orgány, hra jde spustit z bodu zkoušky a je čitelná', async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => { const w = window as any, ids = w.DIGEST.map((x: any) => x.id); return w.DIGEST_Q.every((q: any) => ids.includes(q[0]) && q.length === 3) && ids.every((id: string) => w.DIGEST_Q.some((q: any) => q[0] === id) || id === 'konecnik'); })).toBe(true);
  await page.locator('#digest summary').click(); await page.locator('#digest .llist [data-digest="kycelnik"]').click();
  await expect(page.locator('#learn')).toContainText('Vitamin B12');
  expect((await new AxeBuilder({ page }).include('#modal').analyze()).violations.map(v => v.id)).toEqual([]);
  await page.keyboard.press('Escape'); await expect(page.locator('#digest .llist')).toBeVisible();
  await page.locator('[data-lpart="exam"]').click();
  await page.locator('#view details').evaluateAll(l => l.forEach(d => { (d as HTMLDetailsElement).open = true; }));
  await page.locator('[data-ew="z2b"]').first().click(); await page.locator('#learn [data-dg="all"]').click();
  await expect(page.locator('.mgame')).toContainText('1 z 12');
  expect((await new AxeBuilder({ page }).include('#modal').analyze()).violations.map(v => v.id)).toEqual([]);
  if (await page.locator('.mgopt').count()) { await page.locator('.mgopt [data-dgpick]').first().click(); await page.locator('[data-dg="next"]').click(); }
  await expect(page.locator('path[data-dgpick]')).toHaveCount(11);
  expect((await new AxeBuilder({ page }).include('#modal').analyze()).violations.map(v => v.id)).toEqual([]);
});
