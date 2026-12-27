import { test, expect, openApp, openTab, TODAY } from './fixtures';

/** Na mobilu má být každé tlačítko dost velké na prst a písmo čitelné. */
for (const [w, h] of [[390, 844], [320, 640]]) test(`mobil ${w} px: tlačítka mají 44 bodů a písmo není drobné`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await openApp(page, { day: 2, left: ['Paprika'], workouts: [{ date: TODAY, plan: 'A', ex: [{ n: 'Leg press', kg: 50, reps: [15, 15, 15] }] }] });
  const bad = (min: number) => page.evaluate(min => {
    const root = document.querySelector('#modal[open]') || document.body, out = new Set<string>();
    if (document.documentElement.scrollWidth > innerWidth) out.add('stránka přetéká do strany');
    for (const e of root.querySelectorAll<HTMLElement>('.gin')) if (e.scrollWidth > e.clientWidth + 1) out.add('přečuhuje řádek cviku');
    for (const e of root.querySelectorAll<HTMLElement>('*')) {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('svg, #toast')) continue;
      const name = `${e.tagName}.${e.className} „${(e.textContent || '').trim().slice(0, 25)}“`;
      if ([...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue!.trim()) && parseFloat(getComputedStyle(e).fontSize) < min) out.add('písmo ' + name);
      if (e.matches('.btn, .chip, .step, .icon-btn, .more, .seg button, .tabs button, summary, select') && r.height < 43.5) out.add('výška ' + name);
      if (e.matches('.chip, .btn, .seg button, .tabs button') && e.scrollWidth > e.clientWidth + 1) out.add('uříznuté ' + name);
    }
    return [...out];
  }, min);
  const min = w < 371 ? 10.5 : 12;
  expect(await bad(min)).toEqual([]);
  await page.locator('[data-rescue]').first().click(); expect(await bad(min)).toEqual([]); await page.keyboard.press('Escape');
  await page.locator('[data-eatout]').first().click(); await page.locator('#out summary').first().click(); expect(await bad(min)).toEqual([]); await page.keyboard.press('Escape');
  for (const t of ['shop', 'weight', 'recipes', 'gym', 'learn', 'profile']) { await openTab(page, t); expect(await bad(min), t).toEqual([]); }
  await openTab(page, 'gym'); await page.locator('[data-gymsel="A"]').click(); expect(await bad(min)).toEqual([]);
  await openTab(page, 'learn'); await page.locator('.seg [data-lpart="exam"]').click(); expect(await bad(min)).toEqual([]);
});
