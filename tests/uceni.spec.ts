import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';

// Napodobenina hlasu: každá věta hned „dozní“
const mockVoice = (page: any) => page.addInitScript(() => {
  const w = window as any; w.said = [];
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speaking: false, getVoices: () => [], cancel() {}, speak(u: any) { w.said.push(u.text); w.cur = u; } } });
  w.SpeechSynthesisUtterance = function (this: any, t: string) { this.text = t; };
});
const said = (page: any) => page.evaluate(() => (window as any).said as string[]);
const spoke = (page: any) => page.evaluate(() => (window as any).cur.onend());
const part = async (page: any, p: string) => { await openTab(page, 'learn'); await page.locator(`[data-lpart="${p}"]`).first().click(); };

test('zkoušení do sluchátek jde samo, zapíše výsledek a jde zastavit', async ({ page }) => {
  await mockVoice(page); await page.clock.install({ time: new Date('2027-01-06T12:00:00+01:00') });
  await openApp(page); await part(page, 'exam'); await page.locator('#view [data-hq="start"]').click();
  expect((await said(page))[0]).toMatch(/^1\. otázka\. .*Možnosti: .* nebo /);
  await spoke(page); await page.clock.runFor(7000); expect(await said(page)).toHaveLength(1);
  await page.clock.runFor(1500); expect((await said(page))[1]).toMatch(/^Správně je: /);
  await expect(page.locator('#learn .now')).toHaveCount(1);
  await spoke(page); await page.clock.runFor(4000); expect((await said(page))[2]).toMatch(/^2\. otázka/);
  await page.locator('[data-hq="next"]').click(); await page.locator('[data-hq="bad"]').click();
  expect(Object.values((await stored(page)).study)).toEqual([0]);
  await page.locator('[data-hq="toggle"]').click(); const n = (await said(page)).length;
  await spoke(page); await page.clock.runFor(30000); expect(await said(page)).toHaveLength(n);
  while (await page.locator('#learn [data-hq="next"]').count()) await page.locator('#learn [data-hq="next"]').click();
  await expect(page.locator('#learn')).toContainText('Hotovo, 15 otázek');
  await page.keyboard.press('Escape'); await page.clock.runFor(20000);
});

for (const [btn, p, key] of [['tipgame', 'lessons', 'tip'], ['labels', 'study', 'label']]) test(`hra ${key}: správné odpovědi dají 10 z 10 a chyba se vysvětlí`, async ({ page }) => {
  await openApp(page); await part(page, p); await page.locator(`#view [data-${btn}]`).click();
  for (let i = 0; i < 10; i++) { await page.locator('[data-gopt="0"]').click(); await expect(page.locator('#lres')).toContainText('Správně'); await page.locator('[data-gopt="next"]').click(); }
  await expect(page.locator('#learn')).toContainText('10 z 10');
  expect((await stored(page)).study[key]).toBe(10);
  await page.locator(`#learn [data-${btn}]`).click(); await page.locator('[data-gopt="1"]').click();
  await expect(page.locator('#lres')).toContainText('Kdepak'); await expect(page.locator('.lopts .right')).toHaveCount(1);
});

test('hry nemají dvě stejné možnosti ani dvě správné', async ({ page }) => {
  await openApp(page); await openTab(page, 'learn');
  const bad = await page.evaluate(() => {
    const out: string[] = [], w = window as any, $ = (s: string) => document.querySelector(s) as HTMLElement;
    for (const [part, sel] of [['lessons', 'data-tipgame'], ['study', 'data-labels']]) {
      ($(`[data-lpart="${part}"]`)).click();
      for (let g = 0; g < 40; g++) {
        $(`#view [${sel}]`).click();
        for (let i = 0; i < 10; i++) {
          const q = $('#learn h2').textContent!, o = [...document.querySelectorAll('[data-gopt]')].map(x => x.textContent!);
          if (new Set(o).size !== 3 || o.some(x => /NaN|undefined/.test(x))) out.push(q + ' | ' + o.join(' | '));
          if (/nejvíc (bílkovin|kalorií)/.test(q)) { const k = /bílkovin/.test(q) ? 'b' : 'kcal', v = (n: string) => w.FOODS.find((f: any) => f.n === n.replace(/\u00a0/g, ' ').trim())?.[k], r = v($('[data-gopt="0"]').textContent!); if (o.filter(x => (v(x) ?? NaN) >= r).length !== 1) out.push('víc správných: ' + o.join(' | ')); }
          $('[data-gopt="0"]').click(); $('[data-gopt="next"]').click();
        }
      }
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('etikety dávají smysl: části nejsou větší než celek a alergeny jsou ve složení', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => (window as any).LABELS.filter((x: any) => x.sat > x.t || x.sug > x.s || x.t + x.s + x.b + x.fib + x.salt > 100 || x.por > x.pack).map((x: any) => x.n))).toEqual([]);
});

test('co už mi jde: body rostou a procvičí se nejslabší místa', async ({ page }) => {
  const study = await (async () => { await openApp(page); return page.evaluate(() => { const o: any = {}, e = (window as any).EXAM[0]; e.old.forEach((k: string) => { o[k] = 1; }); e.q.forEach((_: any, i: number) => { o[`${e.id}.${i}`] = 1; }); return { o, t: e.test }; }); })();
  await part(page, 'exam'); await expect(page.locator('#weakCard')).toContainText('0 z 75 bodů');
  await page.evaluate(o => { const k = 'jidelnicek-v1', s = JSON.parse(localStorage[k]); s.study = o; localStorage[k] = JSON.stringify(s); }, study.o);
  await page.reload(); await part(page, 'exam'); await expect(page.locator('#weakCard')).toContainText(`${study.t} z 75 bodů`);
  await page.locator('[data-weak]').click(); await expect(page.locator('#learn')).toContainText('Kde získáš body · otázka 1 z 10');
});

for (const theme of ['light', 'dark']) test(`učení na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await mockVoice(page); await openApp(page, { theme });
  const axe = async (sel: string) => expect((await new AxeBuilder({ page }).include(sel).withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  const modal = async () => { expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0); await axe('#modal'); };
  await part(page, 'lessons'); await page.locator('#view [data-tipgame]').click(); await page.locator('[data-gopt="1"]').click(); await modal(); await page.keyboard.press('Escape');
  await part(page, 'study'); await page.locator('#view [data-labels]').click(); await page.locator('[data-gopt="1"]').click(); await modal(); await page.keyboard.press('Escape');
  await part(page, 'exam'); await axe('#weakCard'); await page.addStyleTag({ content: '#view * { letter-spacing: .7px; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.locator('#view [data-hq="start"]').click(); await page.locator('[data-hq="next"]').click(); await modal();
});
