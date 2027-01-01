import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored, TODAY } from './fixtures';
import type { Page } from '@playwright/test';

const open = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'learn'); await page.locator('.seg [data-lpart="exam"]').click(); };

test('obsah odpovídá standardu: 18 bodů testu, 75 otázek, 32 ústních bodů a plán je všechny pokryje', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const w = window as any, E = w.EXAM, O = w.ORAL, P = w.EXAM_PLAN, M = w.MODELS;
    const old = E.flatMap((e: any) => e.old), has = (id: string) => { const [m, i] = id.split('.'); return !!w.STUDY.find((x: any) => x.id === m)?.q[+i]; };
    const sorted = (a: string[]) => [...a].sort().join();
    return {
      body: E.length, testu: E.reduce((s: number, e: any) => s + e.test, 0), casti: [1, 2, 3, 4].map(p => E.filter((e: any) => e.part === p).reduce((s: number, e: any) => s + e.test, 0)),
      ustni: O.length, klienti: M.length,
      maloOtazek: E.filter((e: any) => e.q.length + e.old.length < e.test * 2 || e.notes.length < 5).map((e: any) => e.id),
      spatne: E.flatMap((e: any) => e.q).filter((q: any) => q.length !== 3 || q[1].length !== 3 || new Set(q[1]).size !== 3 || !q[2]).map((q: any) => q[0]),
      odkazy: old.filter((id: string) => !has(id)), dvakrat: old.length - new Set(old).size,
      planW: sorted(P.flatMap((p: any) => p.w)) === sorted(E.map((e: any) => e.id)), planO: sorted(P.flatMap((p: any) => p.o)) === sorted(O.map((o: any) => o.id)),
      planM: sorted(P.flatMap((p: any) => p.m || [])) === sorted(M.map((m: any) => m.id)), slabe: O.filter((o: any) => o.a.length < 6).map((o: any) => o.id),
    };
  });
  expect(r).toEqual({ body: 18, testu: 75, casti: [18, 21, 18, 18], ustni: 32, klienti: 20, maloOtazek: [], spatne: [], odkazy: [], dvakrat: 0, planW: true, planO: true, planM: true, slabe: [] });
});

test('jídelníčky modelových klientů sedí na cíl (energie 3 %, bílkoviny a tuky 8 %)', async ({ page }) => {
  await openApp(page);
  const off = await page.evaluate(() => {
    const w = window as any, out: string[] = [];
    for (const m of w.MODELS) {
      const goal = (10 * m.kg + 6.25 * m.cm - 5 * m.age + (m.w ? -161 : 5)) * m.act + m.k, s = { kcal: 0, b: 0, t: 0 } as Record<string, number>;
      for (const x of m.menu) for (let i = 1; i < x.length; i += 2) {
        const f = w.FOODS.find((y: any) => y.n === x[i]);
        if (!f) { out.push(`${m.id}: chybí ${x[i]}`); continue; }
        for (const k in s) s[k] += f[k] * x[i + 1] / 100;
      }
      const far = (a: number, b: number, tol: number) => Math.abs(a / b - 1) > tol;
      if (far(s.kcal, goal, .03) || far(s.b, m.kg * m.prot, .08) || far(s.t, goal * m.fat / 900, .08)) out.push(`${m.id}: ${JSON.stringify(s)}`);
    }
    return out;
  });
  expect(off).toEqual([]);
});

test('týden plánu se odškrtává a ústní otázka se ohodnotí', async ({ page }) => {
  await open(page);
  await expect(page.locator('.xbox')).toContainText('1. týden, živiny a energie');
  await expect(page.locator('#view')).toContainText('kolem 28. 4. 2027'); // 16 týdnů od 6. 1.
  await page.locator('.xbox [data-ew="z1a"]').click();
  await page.locator('[data-equiz]').click();
  for (let i = 0; i < 17; i++) { await page.locator('[data-sans="0"]').click(); await page.locator('[data-snext]').click(); }
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('.xbox [data-ew="z1a"]')).toContainText('hotovo');
  await page.locator('.xbox [data-eo="u5a"]').click();
  await expect(page.locator('#oans')).toBeHidden();
  await page.locator('[data-oshow]').click();
  await expect(page.locator('[data-oshow]')).toBeHidden();
  await page.locator('[data-ograde="1"]').click();
  await expect(page.locator('[data-oshow]')).toBeVisible(); // hned další vylosovaná
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('.xbox [data-eo="u5a"]')).toContainText('hotovo');
  await page.reload();
  await expect.poll(async () => (await stored(page)).study.u5a).toBe(1);
});

test('hotový týden posune plán dál', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    const w = window as any, s = JSON.parse(localStorage.getItem('jidelnicek-v1')!), pool = (e: any) => [...e.old, ...e.q.map((_: any, i: number) => `${e.id}.${i}`)];
    s.study = Object.fromEntries([...pool(w.EXAM[0]), ...pool(w.EXAM[1]), 'u5a'].map(id => [id, 1]));
    localStorage.setItem('jidelnicek-v1', JSON.stringify(s));
  });
  await page.reload();
  await openTab(page, 'learn');
  await page.locator('.seg [data-lpart="exam"]').click();
  await expect(page.locator('.xbox')).toContainText('2. týden, sacharidy a bílkoviny');
  await expect(page.locator('.xstat')).toContainText('2 / 18');
});

test('opakování vrací otázky v rostoucích odstupech a chybu hned zítra', async ({ page }) => {
  await open(page, { study: { 'z1a.0': 1, 'z1a.1': 1 }, rep: { 'z1a.0': [2, TODAY], 'z1a.1': [1, '2027-01-20'] } });
  await page.locator('[data-daily]').click();
  await expect(page.locator('#learn')).toContainText('otázka 1 z 10');
  for (let i = 0; i < 10; i++) { await page.locator('[data-sans="0"]').click(); await page.locator('[data-snext]').click(); }
  let s = await stored(page);
  expect(s.rep['z1a.0']).toEqual([3, '2027-01-22']);
  expect(s.rep['z1a.1']).toEqual([1, '2027-01-20']); // ještě není na řadě
  expect(Object.keys(s.study).filter(k => k.includes('.'))).toHaveLength(11);
  expect(s.study.day.r).toBe(1); // opakování se počítá do dnešního učení
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.locator('[data-daily]').click();
  await page.locator('[data-sans="1"]').click();
  s = await stored(page);
  expect(Object.values(s.rep).filter((r: any) => r[0] === 0 && r[1] === '2027-01-07')).toHaveLength(1);
});

test('celý test: 75 otázek, dá se přerušit, změnit odpověď a vyhodnotí 80 % i jednotlivé body', async ({ page }) => {
  await open(page);
  await page.locator('#view .btn[data-sim]').click();
  await expect(page.locator('#learn')).toContainText('Otázka 1 z 75');
  const pick = (k: number) => page.locator(`[data-spick="${k}"]`).click();
  await pick(1);
  await expect(page.locator('#learn')).toContainText('Otázka 2 z 75');
  await page.locator('[data-sgo="-1"]').click();
  await expect(page.locator('[data-spick="1"]')).toHaveAttribute('aria-pressed', 'true');
  await pick(0); // oprava první odpovědi
  await pick(0);
  await page.reload();
  await openTab(page, 'learn');
  await page.locator('.seg [data-lpart="exam"]').click();
  await expect(page.locator('#view .btn[data-sim]')).toContainText('Pokračovat (2 z 75)');
  // zbytek: jeden bod testu schválně celý špatně, ostatní správně
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jidelnicek-v1')!);
    s.sim.ans = s.sim.ids.map((x: string[]) => x[1] === 'z2g' ? 1 : 0); s.sim.ans[74] = null; s.sim.ids[74][1] === 'z2g' && (s.sim.ans[74] = null); s.sim.i = 74;
    localStorage.setItem('jidelnicek-v1', JSON.stringify(s));
  });
  await page.reload();
  await openTab(page, 'learn');
  await page.locator('.seg [data-lpart="exam"]').click();
  await page.locator('#view .btn[data-sim]').click();
  await page.locator('[data-simend]').click();
  await expect(page.locator('[data-simend]')).toContainText('Opravdu odevzdat?');
  await page.locator('[data-simend]').click();
  await expect(page.locator('#learn')).toContainText('v některém bodu chybí polovina');
  await expect(page.locator('#learn .note')).toContainText('metabolismus bílkovin');
  const s = await stored(page);
  expect(s.sim).toBeNull();
  expect(s.study.full).toBeGreaterThanOrEqual(94);
  expect(s.study.pass).toBeUndefined();
});

test('po 75 minutách se test sám vyhodnotí', async ({ page }) => {
  await open(page);
  await page.locator('#view .btn[data-sim]').click();
  await page.locator('[data-spick="0"]').click();
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('jidelnicek-v1')!); s.sim.t = 75 * 60 - 1; localStorage.setItem('jidelnicek-v1', JSON.stringify(s)); });
  await page.reload();
  await openTab(page, 'learn');
  await page.locator('.seg [data-lpart="exam"]').click();
  await page.locator('#view .btn[data-sim]').click();
  await expect(page.locator('#learn')).toContainText('1 z 75 správně');
});

test('modelový klient ukáže výpočet a jídelníček až po klepnutí', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { (document.querySelector('#allModels') as HTMLDetailsElement).open = true; });
  await page.locator('#allModels [data-em="m1"]').click();
  await expect(page.locator('.xtab').first()).toBeHidden();
  await page.getByText('Ukázat výpočet').click();
  await expect(page.locator('#learn')).toContainText(/1\s499 kcal/); // 820 + 1050 − 210 − 161
  await page.locator('[data-mdone]').click();
  await expect(page.locator('#allModels [data-em="m1"]')).toContainText('hotovo');
  await expect(page.locator('#allModels [data-em="m1"]')).toBeVisible(); // seznam se nesbalí
});

test('tisk učiva obsahuje plán, písemné i ústní body', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { (window as any).printed = document.body.classList.contains('printing-report'); }; });
  await open(page);
  await page.locator('[data-eprint="all"]').click();
  await expect.poll(() => page.evaluate(() => (window as any).printed)).toBe(true);
  expect(await page.locator('#report section').count()).toBe(1 + 18 + 23 + 32 + 20);
});

for (const theme of ['light', 'dark']) test(`zkouška nepřetéká na 320 px a je přístupná (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, { theme });
  await page.addStyleTag({ content: '* { font-family: Verdana, "DejaVu Sans", sans-serif !important; }' });
  await page.evaluate(() => document.querySelectorAll('#view details').forEach(d => { (d as HTMLDetailsElement).open = true; }));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const axe = async (sel: string) => {
    const { violations } = await new AxeBuilder({ page }).include(sel).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  };
  await axe('#view');
  for (const sel of ['.xbox [data-ew="z1a"]', '.xbox [data-eo="u5a"]', '#allModels [data-em="m7"]', '#allModels [data-em="m17"]', '.btn[data-sim]']) {
    await page.locator(`#view ${sel}`).first().click();
    await page.evaluate(() => { document.querySelectorAll('#learn details').forEach(d => { (d as HTMLDetailsElement).open = true; }); (document.querySelector('[data-oshow]') as HTMLElement)?.click(); (document.querySelector('[data-spick]') as HTMLElement)?.click(); (document.querySelector('[data-sgo="-1"]') as HTMLElement)?.click(); });
    expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth), sel).toBeLessThanOrEqual(0);
    await axe('#modal');
    await page.getByRole('button', { name: 'Zavřít' }).click();
  }
});

test('podrobný výklad mají všechny body testu, otázky se neopakují a výklad jde i přehrát', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const w = window as any, all = [...w.STUDY, ...w.EXAM], names = all.flatMap((m: any) => m.q.map((q: any) => q[0]));
    return { nezname: Object.keys(w.MORE).filter(k => !all.some((m: any) => m.id === k)), bez: w.EXAM.filter((e: any) => !e.more).map((e: any) => e.id),
      kratke: Object.keys(w.MORE).filter(k => w.MORE[k].t.length < 5 || w.MORE[k].t.flat().join(' ').split(/\s+/).length < 180), dvakrat: names.filter((n: string, i: number) => names.indexOf(n) !== i) };
  });
  expect(r).toEqual({ nezname: [], bez: [], kratke: [], dvakrat: [] });
  await page.locator('.seg [data-lpart="study"]').click();
  await page.evaluate(() => document.querySelectorAll('#view .ltopic').forEach(d => { (d as HTMLDetailsElement).open = true; }));
  await page.locator('.llist [data-study="vypocty"]').click();
  await expect(page.locator('#learn .smore h4')).toHaveCount(5);
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.locator('.llist [data-study="ziviny"]').click();
  await page.locator('#learn [data-ew="z1b"]').click();
  await expect(page.locator('#learn .smore')).toContainText('Omega 3 a omega 6');
  await expect(page.locator('#learn [data-equiz="z1b"]')).toBeVisible();
});

test('každá ústní otázka má celou odpověď a doplňující otázky, každý klient obhajobu s čísly', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const w = window as any, words = (a: string[]) => a.join(' ').split(/\s+/).length;
    return { ustni: w.ORAL.filter((o: any) => !o.s || words(o.s) < 180 || o.d.length < 3 || o.d.some((x: any) => x.length !== 2)).map((o: any) => o.id),
      klienti: w.MODELS.filter((m: any) => !m.def || words(m.def) < 60).map((m: any) => m.id), navic: Object.keys({ ...w.SPEECH, ...w.DEFENSE }).length };
  });
  expect(r).toEqual({ ustni: [], klienti: [], navic: 52 });
  await page.locator('.xbox [data-eo="u5a"]').click();
  await expect(page.locator('#oans .speech')).toBeHidden();
  await page.locator('[data-oshow]').click();
  await expect(page.locator('#oans .speech p')).toHaveCount(5);
  await page.locator('#oans details').first().locator('summary').click();
  await expect(page.locator('#oans details p').first()).toBeVisible();
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.evaluate(() => { (document.querySelector('#allModels') as HTMLDetailsElement).open = true; });
  for (const id of ['m1', 'm10', 'm20']) {
    await page.locator(`#allModels [data-em="${id}"]`).click();
    await page.locator('#learn summary', { hasText: 'obhájit' }).click();
    await expect(page.locator('#learn .speech')).toBeVisible();
    await expect(page.locator('#learn .speech')).not.toContainText(/[{}]|NaN|undefined/);
    await page.getByRole('button', { name: 'Zavřít' }).click();
  }
});

test('zdroje učiva jsou vypsané a vedou na zabezpečené adresy', async ({ page }) => {
  await open(page);
  await page.locator('#view summary', { hasText: 'Podle čeho je učivo zkontrolované' }).click();
  const links = page.locator('#view .srcs a');
  await expect(links).toHaveCount(43);
  for (const h of await links.evaluateAll(a => a.map(x => (x as HTMLAnchorElement).href))) expect(h).toMatch(/^https:\/\//);
  await expect(links.first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

const dayPlanOf = async (page: Page) => (await stored(page)).study.day;
test('dnešní učení vede opakováním, tématem a ústní otázkou až do konce', async ({ page }) => {
  await open(page);
  await expect(page.locator('#todayLearn li')).toHaveCount(3);
  await page.locator('#todayLearn .btn').click();
  for (let i = 0; i < 10; i++) { await page.locator('[data-sans="0"]').click(); await page.locator('[data-snext]').click(); }
  await page.locator('#learn [data-dgo="t"]').click();
  await expect(page.locator('#learn h2')).toHaveText(await page.evaluate(() => (window as any).EXAM[0].name));
  await page.locator('[data-dgo="q"]').click();
  await expect(page.locator('#learn')).toContainText('otázka 1 z 8');
  for (let i = 0; i < 8; i++) { await page.locator('[data-sans="0"]').click(); await page.locator('[data-snext]').click(); }
  // zavřít uprostřed nevadí, pokračuje se tam, kde skončila
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.reload(); await openTab(page, 'learn'); await page.locator('.seg [data-lpart="exam"]').click();
  await expect(page.locator('#todayLearn .btn')).toContainText('Pokračovat');
  await page.locator('#todayLearn .btn').click();
  await page.locator('[data-oshow]').click();
  await page.locator('[data-ograde="0"]').click();
  await expect(page.locator('#learn')).toContainText('Dnešní učení máš hotové');
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('#todayLearn')).toContainText('Dnes máš hotovo');
  expect(await dayPlanOf(page)).toMatchObject({ d: TODAY, r: 1, t: 1, s: 1 });
});

test('včerejší učení se nepočítá do dneška', async ({ page }) => {
  await open(page, { study: { day: { d: '2027-01-05', w: 'z1a', o: 'u5a', r: 1, t: 1, s: 1 } } });
  await expect(page.locator('#todayLearn .btn')).toContainText('Začít');
});

test('datum zkoušky přepočítá tempo a zůstane uložené', async ({ page }) => {
  await open(page);
  const d = page.locator('#examDate'), pace = page.locator('#pace');
  await d.fill('2027-06-30'); await d.blur();
  await expect(pace).toContainText('Do zkoušky zbývá 175 dní');
  await expect(pace).toContainText('na opakování ti zbude 9 týdnů');
  await d.fill('2027-03-10'); await d.blur();
  await expect(pace).toContainText('2 týdny plánu za týden');
  await d.fill('2027-01-20'); await d.blur();
  await expect(pace).toContainText('pozdější termín');
  await page.reload(); await openTab(page, 'learn'); await page.locator('.seg [data-lpart="exam"]').click();
  await expect(d).toHaveValue('2027-01-20');
  await d.fill(''); await d.blur();
  await expect(pace).toContainText('kolem 28. 4. 2027');
});

test('správná odpověď v testu nejde poznat podle délky a nejtěžší body mají dost otázek', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const E = (window as any).EXAM, q = [...E, ...(window as any).STUDY, (window as any).MUSCLE_QUIZ].flatMap((e: any) => e.q);
    const long = q.filter((x: any) => x[1][0].length > 1.35 * Math.max(x[1][1].length, x[1][2].length));
    return { podil: long.length / q.length, malo: E.filter((e: any) => e.test >= 6 && e.q.length + e.old.length < 28).map((e: any) => e.id), dvakrat: E.filter((e: any) => new Set(e.q.map((x: any) => x[0])).size !== e.q.length).map((e: any) => e.id) };
  });
  expect(r.podil).toBeLessThan(0.05);
  expect(r.malo).toEqual([]); expect(r.dvakrat).toEqual([]);
});
