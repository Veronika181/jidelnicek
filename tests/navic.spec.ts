import { test, expect, openApp, openTab, stored } from './fixtures';

test('omáčky, tvrzení a kruháče mají platná data', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => {
    const w = window as any, F = Object.fromEntries(w.FOODS.map((f: any) => [f.n, f])), out: string[] = [];
    for (const [n, to, items, how] of w.SAUCES) { const k = items.reduce((a: number, [f, g]: any) => a + (F[f] ? F[f].kcal * g / 100 : 999), 0); if (k > 60 || !to || how.length < 20) out.push(`${n}: ${Math.round(k)}`); }
    for (const m of w.MYTHS) if (m.length !== 4 || ![0, 1].includes(m[1]) || !m[2]) out.push(m[0]);
    if (new Set(w.MYTHS.map((m: any) => m[0])).size !== w.MYTHS.length) out.push('dvojité tvrzení');
    const ids = w.ROUTINES.concat(w.CIRCUITS).map((c: any) => c.id); if (new Set(ids).size !== ids.length) out.push('dvojité id');
    for (const c of w.CIRCUITS) for (const m of c.moves) if (m.length !== 3 || [...m[2]].some((x: string) => !w.PAINS[x])) out.push(m[0]);
    return out;
  })).toEqual([]);
});

test('kruháč hlídá pauzu i kola a na konci se zapíše jen jednou', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-13T10:00:00+01:00') });
  await openApp(page); await openTab(page, 'gym');
  await page.locator('[data-rt="k-ruce"]').click();
  await expect(page.locator('#rout')).toContainText('Kolo 1 z 2 · cvik 1 z 5');
  await page.locator('[data-rta="go"]').click();
  await page.clock.runFor(5600); await page.clock.runFor(40600);
  await expect(page.locator('#rout')).toContainText('cvik 2 z 5');
  await expect(page.locator('#rout')).toContainText('Odpočiň si');
  await page.clock.runFor(10000);
  await expect(page.locator('#rout')).toContainText('Odpočiň si');
  await page.clock.runFor(11000);
  await expect(page.locator('#rout')).toContainText('Cvič a dýchej');
  for (let k = 0; k < 2; k++) {
    if (k) await page.locator('[data-rt="k-ruce"]').click();
    while (await page.locator('#rout').isVisible()) await page.locator('[data-rta="next"]').click();
  }
  expect((await stored(page)).workouts).toEqual([expect.objectContaining({ date: '2027-01-13', plan: 'D', ex: [], note: 'Kruháč: Ruce a záda' })]);
});

test('nový týden má rybu a nejvýš 200 g šunky', async ({ page }) => {
  await openApp(page);
  for (let i = 0; i < 6; i++) { await page.locator('.moreacts summary').click(); await page.locator('[data-gen]').click(); await page.locator('[data-m="gen"]').click(); }
  for (const w of (await stored(page)).customWeeks) {
    const days = w.days.map((d: any) => d.meals.flatMap((m: any) => m.items));
    expect(days.filter((d: any) => d.some(([n]: any) => /^(Losos|Treska|Tuňák|Krevety)/.test(n))).length).toBeGreaterThanOrEqual(2);
    expect(days.flat().filter(([n]: any) => /šunk|slanin|párk/i.test(n)).reduce((a: number, x: any) => a + x[1], 0)).toBeLessThanOrEqual(200);
  }
});

test('žebříčky a omáčky se otevřou z receptů', async ({ page }) => {
  await openApp(page); await openTab(page, 'recipes');
  await page.locator('#view [data-tops]').click();
  for (const k of ['b', 'v', 'low', 'cheap', 'fat']) { await page.locator(`#tops [data-tops="${k}"]`).click(); await expect(page.locator('#tops tr')).toHaveCount(12); await expect(page.locator('#tops')).not.toContainText(/NaN|undefined/); }
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.locator('#view [data-sauces]').click();
  await expect(page.locator('#sauces details')).toHaveCount(10);
});

test('pravda, nebo mýtus vysvětlí odpověď a uloží nejlepší výsledek', async ({ page }) => {
  await openApp(page); await openTab(page, 'learn');
  await page.locator('#view [data-myth]').click();
  for (let i = 0; i < 10; i++) {
    const t = await page.locator('#learn h2').textContent();
    const a = await page.evaluate(x => (window as any).MYTHS.find((m: any) => m[0] === x)[1], t);
    await page.locator(`[data-mans="${i ? a : 1 - a}"]`).click();
    await expect(page.locator('#learn .flash')).toContainText(i ? 'Správně' : 'Kdepak');
    await page.locator('[data-mans="next"]').click();
  }
  await expect(page.locator('#learn')).toContainText('9 z 10 správně');
  await expect(page.locator('#learn .snotes li')).toHaveCount(1);
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('#view [data-myth]')).toContainText('Nejlíp 9 z 10');
});

test('test kondice ukáže zlepšení, stopky pípnou a smazání jde vrátit', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-02-10T10:00:00+01:00') });
  await openApp(page, { kond: { '2027-01-10': { z: 12, l: 20, at: 1 } } }); await openTab(page, 'gym');
  const c = page.locator('#kond');
  await expect(c).toContainText('Naposledy před 31 dny');
  await c.locator('summary').click();
  await c.locator('[data-kond="t"]').click(); await page.clock.runFor(31500);
  await expect(page.locator('#kondT')).toHaveText('0:31');
  await c.locator('[data-kond="t"]').click();
  await c.locator('[name="z"]').fill('15'); await c.locator('[name="l"]').fill('35');
  await c.getByRole('button', { name: 'Uložit test' }).click();
  await expect(c).toContainText('+3'); await expect(c).toContainText('20 → 35 s');
  await c.locator('summary').click(); await c.locator('[data-kond="del"]').click();
  await expect(c).not.toContainText('+3');
  await page.getByRole('button', { name: 'Zpět', exact: true }).click();
  await expect(c).toContainText('+3');
});

test('můj důvod se uloží a připomene se v pondělí, v úterý ne', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-18T10:00:00+01:00'));
  await openApp(page); await openTab(page, 'weight');
  await page.locator('#whyIn').fill('Vyjít schody <b>bez</b> zadýchání'); await page.locator('#whyIn').blur();
  await openTab(page, 'plan');
  await expect(page.locator('.whyline')).toContainText('Vyjít schody <b>bez</b> zadýchání');
  expect((await stored(page)).why).toContain('schody');
  await page.clock.setFixedTime(new Date('2027-01-19T10:00:00+01:00')); await page.reload();
  await expect(page.locator('.tabs')).toBeVisible();
  await expect(page.locator('.whyline')).toHaveCount(0);
});
