import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';

const mockVoice = (page: any) => page.addInitScript(() => {
  const w = window as any; w.said = [];
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speaking: false, getVoices: () => [], cancel() {}, speak(u: any) { w.said.push(u.text); } } });
  w.SpeechSynthesisUtterance = function (this: any, t: string) { this.text = t; };
});
const said = (page: any) => page.evaluate(() => (window as any).said as string[]);
const LP = (date: string, kg: number, reps: number[], more = {}) => ({ date, plan: 'A', ex: [{ n: 'Leg press', kg, reps }], ...more });

test('mám málo času: 4 cviky na celé tělo po 2 sériích, uloží se i příště doplní třetí', async ({ page }) => {
  await openApp(page); await openTab(page, 'gym');
  await page.locator('#gwShort').click();
  await expect(page.locator('#guide')).toContainText('zkrácený'); await expect(page.locator('#guide')).toContainText('Cvik 1 z 4');
  await expect(page.locator('.gwsets span')).toHaveCount(2);
  const parts = await page.evaluate(() => { const g = JSON.parse(localStorage['jidelnicek-trenink']), w = window as any; return { got: new Set(g.ex.flatMap((x: any) => w.GYM_BODY[x.n])).size, all: Object.keys(w.GYM_PARTS).length }; });
  expect(parts.got).toBeGreaterThanOrEqual(parts.all - 1);
  for (let i = 0; i < 4; i++) {
    await page.locator('[data-gw="done"]').click(); await expect(page.locator('.gwclock')).toHaveText(/^(1:00|0:5\d)$/);
    await page.locator('[data-gw="done"]').click(); await expect(page.locator('[data-gw="done"]')).toHaveCount(0);
    await page.locator(`[data-gw="${i < 3 ? 'next' : 'save'}"]`).click();
  }
  const w = (await stored(page)).workouts[0];
  expect(w.ex).toHaveLength(4); expect(w.ex.every((e: any) => e.reps.length === 2)).toBe(true);
  await page.clock.setFixedTime(new Date('2027-01-08T12:00:00+01:00')); await page.reload(); await openTab(page, 'gym');
  await page.locator('.btn[data-gymsave]').click();
  expect((await stored(page)).workouts[1].ex.every((e: any) => e.reps.length === 3)).toBe(true);
});

test('hlas provede tréninkem a jde vypnout', async ({ page }) => {
  await mockVoice(page); await page.clock.install({ time: new Date('2027-01-06T12:00:00+01:00') });
  await openApp(page); await openTab(page, 'gym'); await page.locator('#todayGym .btn[data-gwstart]:not([data-short])').click();
  expect((await said(page)).at(-1)).toMatch(/^Leg press\. 3 série, 15 opakování.*Opři celá záda/);
  await page.locator('[data-gw="done"]').click(); expect((await said(page)).at(-1)).toBe('Hotovo. Pauza 90 sekund.');
  await page.clock.fastForward(90000); await page.clock.runFor(2000);
  expect((await said(page)).at(-1)).toMatch(/^Konec pauzy\. 2\. série/);
  await page.locator('[data-gw="done"]').click(); await page.locator('[data-gw="done"]').click();
  expect((await said(page)).at(-1)).toContain('Cvik je hotový. Po pauze Přítahy');
  await page.locator('[data-gw="next"]').click(); await page.locator('[data-gw="skip"]').click();
  expect((await said(page)).at(-1)).toMatch(/^Přítahy horní kladky/);
  await page.locator('[data-gw="voice"]').click(); await expect(page.locator('[data-gw="voice"]')).toContainText('Hlas vypnutý');
  const n = (await said(page)).length; await page.locator('[data-gw="done"]').click(); expect(await said(page)).toHaveLength(n);
  expect((await stored(page)).voice.gym).toBe(false);
});

test('hlas u sestavy řekne cvik i postup, samostatně se vypíná a na konci pochválí', async ({ page }) => {
  await mockVoice(page); await page.clock.install({ time: new Date('2027-01-06T12:00:00+01:00') });
  await openApp(page); await openTab(page, 'gym'); await page.locator('#routines [data-rt="fitko"]').click();
  await page.locator('[data-rta="go"]').click();
  const m = await page.evaluate(() => (window as any).ROUTINES.find((r: any) => r.id === 'fitko').moves);
  expect((await said(page)).at(-1)).toContain(m[0][0]);
  for (let i = 1; i < m.length; i++) await page.locator('[data-rta="next"]').click();
  await page.clock.runFor(900); expect((await said(page)).at(-1)).toContain(m.at(-1)[0]);
  await page.locator('[data-rta="next"]').click(); await page.clock.runFor(900);
  expect((await said(page)).at(-1)).toBe('Hotovo, výborně!');
  const n = (await said(page)).length;
  await page.locator('[data-exvoice]').uncheck(); await page.locator('#routines [data-rt="fitko"]').click(); await page.locator('[data-rta="go"]').click();
  expect(await said(page)).toHaveLength(n); expect((await stored(page)).voice).toMatchObject({ home: false });
});

test('graf cviku: váha i opakování zvlášť, lehčí týden se nepočítá, jeden záznam graf nemá', async ({ page }) => {
  await openApp(page, { workouts: [LP('2026-12-10', 30, [12, 12, 12]), LP('2026-12-17', 20, [10, 10], { light: true }), LP('2026-12-24', 35, [10, 11, 12]), { date: '2026-12-24', plan: 'A', ex: [{ n: 'Zakopávání na stroji', kg: 15, reps: [12] }] }] });
  await openTab(page, 'gym'); await page.locator('[data-exg="Leg press"]').click();
  await expect(page.locator('#exg svg')).toHaveCount(2);
  await expect(page.locator('#exgKg svg')).toHaveAttribute('aria-label', 'Váha: 10. 12. 30, 24. 12. 35');
  await expect(page.locator('#exgReps svg')).toHaveAttribute('aria-label', 'Opakování: 10. 12. 12, 24. 12. 11');
  await expect(page.locator('#exg tr')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await page.locator('[data-exg="Zakopávání na stroji"]').click();
  await expect(page.locator('#exg svg')).toHaveCount(0); await expect(page.locator('#exg')).toContainText('po druhém tréninku');
});

test('bolí mě svaly rozliší namoženinu a varuje', async ({ page }) => {
  await openApp(page, { workouts: [LP('2027-01-05', 30, [12, 12, 12])] }); await openTab(page, 'gym');
  await page.locator('[data-sore]').click();
  await expect(page.locator('#sore')).toContainText('Naposledy (5. 1.) jsi zapojila: ');
  for (const [k, t] of [['mild', 'Cvičit můžeš'], ['big', 'dnes neposiluj'], ['sharp', 'být nemusí']]) { await page.locator(`[data-soreis="${k}"]`).click(); await expect(page.locator('#sore')).toContainText(t); }
  await expect(page.locator('#sore')).toContainText('tmavou moč');
});

for (const theme of ['light', 'dark']) test(`cvičení na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await mockVoice(page);
  await openApp(page, { theme, workouts: [LP('2026-12-10', 30, [12, 12, 12]), LP('2026-12-24', 35, [10, 11, 12])] }); await openTab(page, 'gym');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const check = async () => {
    expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
    expect((await new AxeBuilder({ page }).include('#modal').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    await page.keyboard.press('Escape');
  };
  await page.locator('[data-exg="Leg press"]').click(); await check();
  await page.locator('[data-sore]').click(); await page.locator('[data-soreis="big"]').click(); await check();
  await page.locator('#gwShort').click(); await check();
});

test('testy běží potichu: skutečný hlas v prohlížeči nic neřekne', async ({ page }) => {
  await openApp(page); await openTab(page, 'gym'); await page.locator('#gwShort').click(); await page.locator('[data-gw="done"]').click();
  expect(await page.evaluate(() => { const s = window.speechSynthesis, P = (window as any).SpeechSynthesis; return s ? { mluvi: s.speaking || s.pending, ztiseno: P.prototype.speak.toString().replace(/\s/g, '') } : { mluvi: false, ztiseno: '()=>{}' }; })).toEqual({ mluvi: false, ztiseno: '()=>{}' });
});
