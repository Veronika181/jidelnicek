import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab } from './fixtures';
import type { Page } from '@playwright/test';

const gym = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'gym'); };
// Kolik se za chvíli změní vykreslená dráha těla
const moves = (page: Page, sel: string) => page.evaluate(async s => {
  const el = document.querySelector(s) as SVGGraphicsElement, seen = new Set<string>();
  for (let i = 0; i < 24; i++) { const b = el.getBBox(); seen.add([b.x, b.y, b.width, b.height].map(x => x.toFixed(1)).join()); await new Promise(r => setTimeout(r, 120)); }
  return seen.size;
}, sel);

test('druhé polohy patří ke cvikům, mají stejnou stavbu cesty a hýbe se všechno kromě výdrží', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const w = window as any, c = (x: string) => x.replace(/[^A-Za-z]/g, ''), bad: string[] = [], out: string[] = [];
    for (const [n, q] of Object.entries<any>(w.GYM_MOVE)) {
      const g = w.GYM_INFO[n]; if (!g) { bad.push('neznámý ' + n); continue; }
      const P: any = { m: g.pic.m, w: g.pic.w, b: g.pic.p[0], r: g.pic.p[1] };
      for (const k of Object.keys(q)) {
        if (k === 'h') { if (q.h[1] < 8) bad.push(`${n} hlava`); continue; }
        const [a, b] = Array.isArray(q[k]) ? q[k] : [P[k], q[k]];
        if (c(a) !== c(b)) bad.push(`${n} ${k}`);
        const nums = b.match(/-?\d+/g).map(Number); if (nums.some((x: number) => x < 0 || x > 156)) out.push(`${n} ${k}`);
      }
    }
    return { bad, out, still: Object.keys(w.GYM_INFO).filter(n => !w.GYM_MOVE[n] && !/sekundy/.test(n)) };
  });
  expect(r).toEqual({ bad: [], out: [], still: [] });
});

test('klepnutí na obrázek spustí a zastaví pohyb', async ({ page }) => {
  await gym(page);
  const b = page.locator('.gx .gplay').first();
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  expect(await moves(page, '.gx .gplay .gb')).toBe(1);
  await b.click(); await expect(b).toHaveAttribute('aria-pressed', 'true');
  expect(await moves(page, '.gx .gplay .gb')).toBeGreaterThan(3);
  await b.click(); await expect(b).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(400); // prohlížeč animaci ukončí až v dalším snímku
  expect(await moves(page, '.gx .gplay .gb')).toBe(1);
});

test('v tréninku krok za krokem se obrázek hýbe sám a vypnutí platí i pro další cvik', async ({ page }) => {
  await gym(page);
  await page.locator('[data-gwstart]').first().click();
  await expect(page.locator('#guide .gplay')).toHaveAttribute('aria-pressed', 'true');
  expect(await moves(page, '#guide .gb')).toBeGreaterThan(3);
  await expect(page.locator('#guide .gmus')).toContainText('Pracuje:');
  await page.locator('#guide .gplay').click();
  await page.locator('#guide [data-gw="next"]').click();
  await expect(page.locator('#guide .gplay')).toHaveAttribute('aria-pressed', 'false');
});

test('kdo má v telefonu omezený pohyb, tomu se nic samo nehýbe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gym(page);
  await page.locator('[data-gwstart]').first().click();
  await expect(page.locator('#guide .gplay')).toHaveAttribute('aria-pressed', 'false');
});

test('postava ukáže svaly cviku i celého tréninku', async ({ page }) => {
  await gym(page);
  const n = (await page.locator('.gx .gn b').first().innerText()).trim();
  const M = await page.evaluate(x => (window as any).MUSCLES.filter((m: any) => m.ex.includes(x)).map((m: any) => m.name.toLowerCase()), n);
  for (const m of M) await expect(page.locator('.gx .gmus').first()).toContainText(m);
  await expect(page.locator('.gx').first().locator('.gmus .mu.on')).toHaveCount(M.length);
  expect(await page.locator('.gfig2 .mu.on').count()).toBeGreaterThan(5);
});

for (const theme of ['light', 'dark']) test(`obrázky cviků na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await gym(page, { theme });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const axe = async (sel: string) => { const { violations } = await new AxeBuilder({ page }).include(sel).withTags(['wcag2a', 'wcag2aa']).analyze(); expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]); };
  await axe('.gymlist');
  await page.locator('[data-gwstart]').first().click();
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  await axe('#guide');
});

test('každý cvik v sestavách, kruháčích i protažení má obrázek a polohy na sebe navazují', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const w = window as any, P = w.POSES, c = (x = '') => x.replace(/[^A-Za-z]/g, ''), has = (n: string): boolean => typeof P[n] === 'string' ? has(P[n]) : !!(P[n] || w.GYM_INFO[n]);
    const names = [...w.ROUTINES, ...w.CIRCUITS].flatMap((x: any) => x.moves.map((m: any) => m[0])).concat(w.MUSCLES.map((m: any) => 's:' + m.id));
    return { chybi: names.filter((n: string) => !has(n)), navic: Object.keys(P).filter(n => !names.includes(n)),
      stavba: Object.keys(P).filter(n => Array.isArray(P[n]) && P[n][1] && ['m', 'w', 'b', 'r'].some(k => P[n][1][k] && c(P[n][1][k]) !== c(P[n][0][k]))) };
  });
  expect(r).toEqual({ chybi: [], navic: [], stavba: [] });
});

test('sestava ukazuje pohyb u každého cviku a protažení polohu', async ({ page }) => {
  await gym(page, { workouts: [{ date: '2027-01-06', plan: 'A', ex: [{ n: 'Leg press', kg: 20, reps: [12] }] }] });
  await page.locator('#routines [data-rt="fitko"]').click();
  await expect(page.locator('#rout .gplay')).toHaveAttribute('aria-label', 'Pohyb: Kroužení rameny');
  expect(await moves(page, '#rout .arm')).toBeGreaterThan(3);
  await page.locator('[data-rta="next"]').click();
  await expect(page.locator('#rout .gplay')).toHaveAttribute('aria-label', 'Pohyb: Otevírání hrudníku');
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.locator('[data-ststart]').click();
  await expect(page.locator('#stretch .gpic')).toBeVisible();
});

for (const theme of ['light', 'dark']) test(`sestava s obrázkem na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await gym(page, { theme });
  for (const id of ['fitko', 'kycle', 'valec-zada', 'k-ruce']) {
    await page.locator(`#routines [data-rt="${id}"]`).click(); await page.locator('[data-rta="go"]').click();
    await expect(page.locator('#rout .gwclock')).toBeInViewport({ ratio: 1 });
    expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).include('#rout').withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    await page.getByRole('button', { name: 'Zavřít' }).click();
  }
});
