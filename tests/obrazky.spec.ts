import { test, expect, openApp, openTab, stored } from './fixtures';

const study = async (page: any) => { await openApp(page); await openTab(page, 'learn'); await page.locator('[data-lpart="study"]').click(); };

test('výživa v obrázcích: všech šest částí má obsah, čísla sedí s potravinami a nic nepřetéká', async ({ page }) => {
  await study(page);
  await expect(page.locator('.picstart [data-pics]')).toHaveCount(6);
  await page.locator('.picstart [data-pics="talir"]').click(); await expect(page.locator('#learn .plate')).toHaveCount(3);
  for (const [k, sel, n] of [['ruka', '.hpic', 5], ['cukr', '.spic', 9], ['kcal', '.pbar', 12], ['bilk', '.pbar', 12], ['vlak', '.pbar', 9], ['vit', '.vcard', 15]] as const) {
    await page.locator(`#learn [data-pics="${k}"]`).click(); expect(await page.locator(`#learn ${sel}`).count(), k).toBeGreaterThanOrEqual(n);
    await expect(page.locator(`#learn [data-pics="${k}"]`)).toHaveAttribute('aria-pressed', 'true');
    expect(await page.locator('#learn').innerText()).not.toMatch(/NaN|undefined|Infinity/);
    expect(await page.locator('#modal').evaluate(e => e.scrollWidth - e.clientWidth), k).toBeLessThanOrEqual(0);
  }
  await page.locator('#learn [data-pics="kcal"]').click();
  const egg = await page.evaluate(() => Math.round(10000 / (window as any).FOODS.find((f: any) => f.n === 'Vejce').kcal / 5) * 5);
  await expect(page.locator('.pbar', { hasText: 'Vejce' }).locator('.pv')).toHaveText(new RegExp(`^${egg}\\s?g$`));
  await page.locator('#learn [data-pics="cukr"]').click(); await expect(page.locator('.spic', { hasText: 'Kola' }).locator('.cubes i')).toHaveCount(13);
});

test('poznej z obrázku: možnosti jsou různé, výsledek se uloží', async ({ page }) => {
  await study(page);
  for (let g = 0; g < 6; g++) {
    await page.evaluate(() => (document.querySelector('#view [data-picgame]') as HTMLElement).click());
    for (let i = 0; i < 10; i++) {
      const o = await page.locator('[data-gopt]').allTextContents(); expect(new Set(o).size).toBe(3); expect(o.join()).not.toMatch(/NaN|undefined/);
      await page.locator('[data-gopt="0"]').evaluate((b: HTMLElement) => b.click()); await page.locator('[data-gopt="next"]').evaluate((b: HTMLElement) => b.click());
    }
    await expect(page.locator('#learn')).toContainText('10 z 10');
  }
  expect((await stored(page)).study.pic).toBe(10);
});

test('videa: odkazy mají správný tvar, recept ukáže to svoje a studium má seznam', async ({ page }) => {
  await study(page);
  expect(await page.evaluate(() => { const w = window as any; return [...w.COOK_VIDEOS, ...w.STUDY_VIDEOS].map((v: any) => v[0]).filter((id: string, i: number, a: string[]) => !/^[\w-]{11}$/.test(id) || a.indexOf(id) !== i); })).toEqual([]);
  await page.locator('#view [data-pics="video"]').click(); await expect(page.locator('#learn .ytrow')).toHaveCount(8); await page.keyboard.press('Escape');
  await openTab(page, 'recipes'); await page.locator('.search').first().fill('segedín'); await page.locator('#rlist [data-openrec]').first().click();
  await expect(page.locator('#modal .ytrow').first()).toHaveAttribute('href', /zF2jnT5Flxo/); await expect(page.locator('#modal .ytrow').first()).toHaveAttribute('rel', /noopener/);
});

test('zimní Týdny 3 a 4 mají dost bílkovin a jídla se neopakují dokola', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => { const w = window as any, F = Object.fromEntries(w.FOODS.map((f: any) => [f.n, f])), R = new Map<string, any>(w.MORE_RECIPES.map((x: any) => [x.dish, x]));
    return [2, 3].map(i => w.WEEKS[i].days.map((d: any) => { const ms = d.meals.map((m: any) => { const to = w.SEASONS.zima.swap[i][m.dish]; return to ? R.get(to) : m; }); return { b: ms.flatMap((m: any) => m.items).reduce((a: number, [n, g]: any) => a + F[n].b * g / 100, 0), main: [d.meals[2], d.meals[4]].map((m: any) => w.SEASONS.zima.swap[i][m.dish] || m.dish) }; })); });
  for (const wk of r) for (const d of wk) expect(d.b).toBeGreaterThanOrEqual(112);
  const count: Record<string, number> = {}; r.flatMap((wk: any) => [0, 2, 4, 6].flatMap(i => wk[i].main)).forEach((x: string) => count[x] = (count[x] || 0) + 1);
  expect(Object.entries(count).filter(([, n]) => n > 1)).toEqual([]);
});

test('nákup na 14 dní sečte oba týdny a vynechá, co je odškrtnuté', async ({ page }) => {
  await openApp(page); await openTab(page, 'shop');
  await page.locator('[data-two]').click(); const egg = page.locator('#two .tw2', { hasText: 'Vejce' }); await expect(egg).toBeVisible();
  expect(await page.locator('#two .tw2').count()).toBeGreaterThan(30); expect(await page.locator('#two').innerText()).not.toMatch(/NaN|undefined/);
  expect(await page.locator('#modal').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  const kg = async () => parseFloat((await egg.locator('.muted').innerText()).replace(',', '.')); const both = await kg(); await page.keyboard.press('Escape');
  await page.locator('[data-shop="Vejce"]').check(); await page.locator('[data-two]').click(); expect(await kg()).toBeLessThan(both);
});

test('měsíc jde vytisknout a vejde se na jednu stránku', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => {}; });
  await openApp(page); await page.locator('[data-pv="month"]').click(); await page.locator('[data-monthprint]').click();
  await expect(page.locator('#report .mp tr')).toHaveCount(17);
  const h = await page.evaluate(() => { const r = document.querySelector('#report') as HTMLElement, mm = 96 / 25.4; r.style.cssText = `display:block;position:absolute;visibility:hidden;width:${281 * mm}px`; const x = (r.querySelector('.sheet') as HTMLElement).offsetHeight / mm; r.style.cssText = ''; return x; });
  expect(h).toBeLessThanOrEqual(194);
});

test('rychlé odkazy na dlouhých stránkách vedou na správnou kartu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await openApp(page);
  for (const tab of ['gym', 'weight']) {
    await openTab(page, tab); const b = page.locator('.jump button').nth(2); await b.click();
    const top = await page.evaluate(() => document.querySelector('#view [data-jt="2"]')!.getBoundingClientRect().top); expect(top, tab).toBeGreaterThan(40); expect(top, tab).toBeLessThan(260);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
