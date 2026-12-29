import { type Page } from '@playwright/test';
import { test, expect } from './fixtures';

const profil = { weight: '90', height: '170', age: '35', goal: '75', act: 1.3, deficit: 600, prot: 1.7, fatPct: 30, planStart: '2027-01-04' };

async function start(page: Page, extra: object = {}) {
  await page.clock.setFixedTime(new Date('2027-01-05T09:00:00+01:00'));
  await page.addInitScript(() => { window.print = () => {}; });
  await page.goto('/');
  await page.evaluate(p => localStorage.setItem('jidelnicek-v1', JSON.stringify({ profile: p, fitKcal: 1600, fitB: 110 })), { ...profil, ...extra });
  await page.reload();
}

test('jména z Profilu jsou u porcí i v nákupu a zůstanou po obnovení', async ({ page }) => {
  await start(page);
  await expect(page.locator('.ingr.two').first()).toContainText('manžel');
  await page.locator('.tabs [data-tab="profile"]').click();
  await page.locator('#p_meName').fill('Alena');
  await page.locator('#p_husName').fill('<b>Karel');
  await page.locator('#p_husName').blur(); // uloží se po opuštění pole
  await page.reload();
  await page.locator('.tabs [data-tab="plan"]').click();
  const head = page.locator('.ingr.two li').first();
  await expect(head).toContainText('Alena');
  await expect(head).toContainText('<b>Karel'); // text, ne značka
  await page.locator('.tabs [data-tab="shop"]').click();
  await expect(page.locator('.shop-item .gr').first()).toHaveText(/Alena .* \+ <b>Karel /);
});

test('jeho kalorie přepočítají porci, bez nich platí násobek z Nákupu', async ({ page }) => {
  await start(page, { husKcal: '2400' });
  await page.locator('.tabs [data-tab="shop"]').click();
  await expect(page.locator('#husAuto')).toContainText('1,5×');
  await page.locator('.tabs [data-tab="profile"]').click();
  await page.locator('#p_husKcal').fill('2240');
  await page.locator('.tabs [data-tab="shop"]').click();
  await expect(page.locator('#husAuto')).toContainText('1,4×');
  await page.locator('.tabs [data-tab="profile"]').click();
  await page.locator('#p_husKcal').fill('90'); // nesmysl se nepočítá
  await page.locator('.tabs [data-tab="shop"]').click();
  await expect(page.locator('#husAuto')).toHaveCount(0);
  await expect(page.locator('[data-hussize].on')).toHaveText('1,5×');
});

test('nový odznak při otevření nepřebije novější Profil ze souboru', async ({ page }) => {
  await start(page);
  const now = await page.evaluate(() => Date.now());
  await page.evaluate(([p, t]) => localStorage.setItem('jidelnicek-v1', JSON.stringify({ profile: p, savedAt: t, weights: [{ date: '2027-01-04', kg: 90 }] })), [profil, now - 3600e3] as const);
  await page.reload(); // dostane odznak za první vážení
  await page.locator('.tabs [data-tab="profile"]').click();
  await page.locator('#importFile').setInputFiles({ name: 'data.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'jidelnicek', savedAt: now - 60e3, profile: { ...profil, meName: 'Alena' }, weights: [] })) });
  await expect(page.locator('#p_meName')).toHaveValue('Alena');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('jidelnicek-v1')!));
  expect(s.weights).toHaveLength(1);
  expect(Object.keys(s.badges).length).toBeGreaterThan(0);
});

test('týden na papír: dvojice dnů spolu, každý má svůj sloupec', async ({ page }) => {
  await start(page, { meName: 'Alena', husName: 'Karel' });
  await page.locator('[data-pv="week"]').click();
  await page.locator('[data-print]').click();
  const th = page.locator('#report .wp > tbody > tr').first().locator('th');
  await expect(th).toHaveText(['', /Po .*\+ Út/, /St .*\+ Čt/, /Pá .*\+ So/, /^Ne/]);
  await expect(page.locator('#report .wp-n').first()).toHaveText(/kcal\s*Alena\s*Karel/);
});

test('nákup na papír vynechá to, co už je v košíku', async ({ page }) => {
  await start(page);
  await page.locator('.tabs [data-tab="shop"]').click();
  const box = page.locator('.shop-item [data-shop]');
  const n = await box.count();
  await box.first().check();
  await page.locator('[data-shopprint]').click();
  await expect(page.locator('#report .sp li')).toHaveCount(n - 1);
});

test('listy na papír se roztáhnou přes celou A4 a jména jsou vidět', async ({ page }) => {
  await start(page, { meName: 'Alena', husName: 'Maxmilián', husKcal: '2300', husMeals: 'all' });
  for (const [tab, sel, w, h] of [['plan', '[data-cookprint]', 281, 194], ['plan', '[data-print]', 281, 194], ['shop', '[data-shopprint]', 186, 273]] as const) {
    await page.locator(`.tabs [data-tab="${tab}"]`).click();
    if (sel === '[data-print]') await page.locator('[data-pv="week"]').click();
    await page.evaluate(s => (document.querySelector(s) as HTMLElement).click(), sel);
    const m = await page.evaluate(w => {
      const r = document.querySelector('#report') as HTMLElement, el = r.querySelector('.sheet') as HTMLElement, mm = 96 / 25.4;
      r.style.cssText = `display:block;position:absolute;visibility:hidden;width:${w * mm}px`;
      const out = { h: el.offsetHeight / mm, over: el.scrollWidth - el.clientWidth, z: +el.style.getPropertyValue('--z') };
      const names = [...r.querySelectorAll('.wp-n td + td')].filter(x => x.scrollWidth > x.clientWidth + 1).length;
      r.style.cssText = ''; return { ...out, names };
    }, w);
    expect(m.h, sel).toBeLessThanOrEqual(h);
    expect(m.h, sel).toBeGreaterThan(h * .85);
    expect(m.over, sel).toBeLessThanOrEqual(1);
    expect(m.names, sel).toBe(0);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(page.locator('#report')).toBeHidden();
    if (sel === '[data-print]') await expect(page.locator('#report .wp-sum td').first()).toContainText('Maxmilián:');
    if (sel === '[data-cookprint]') await expect(page.locator('#report')).toContainText('Alena + Maxmilián');
  }
});
