import { test, expect, openApp, openTab, stored } from './fixtures';

test('sestavy mají cviky, popis a známá bolavá místa', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => { const w = window as any, k = Object.keys(w.PAINS).join('') + (Array.isArray(w.PAINS) ? w.PAINS.map((p: any) => p.id || p[0]).join('') : '');
    return w.ROUTINES.flatMap((R: any) => R.moves.filter((m: any) => m.length !== 3 || m[1].length < 20 || [...m[2]].some(c => !k.includes(c))).map((m: any) => m[0])); })).toEqual([]);
});

test('sestava sama přepíná cviky, jde pozastavit a dojít do konce', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-13T10:00:00+01:00') });
  await openApp(page); await openTab(page, 'gym');
  await page.locator('#routines [data-rt="pocitac"]').click();
  await expect(page.locator('#rout h2')).toContainText('Vstaň');
  await page.locator('[data-rta="go"]').click();
  await expect(page.locator('#rout')).toContainText('Připrav se');
  await page.clock.runFor(5600);
  await expect(page.locator('#rout')).toContainText('Cvič a dýchej');
  await page.clock.runFor(25600);
  await expect(page.locator('#rout h2')).toContainText('Zasunutí brady');
  await page.locator('[data-rta="stop"]').click();
  await page.clock.runFor(60000);
  await expect(page.locator('#rout h2')).toContainText('Zasunutí brady');
  for (let i = 0; i < 6; i++) await page.locator('[data-rta="next"]').click();
  await expect(page.locator('#modal')).not.toBeVisible();
});

test('kontrola týdne pochválí hotový týden a pozná málo tuku a chybějící rybu', async ({ page }) => {
  const meals = ['Snídaně', 'Svačina', 'Oběd', 'Svačina 2', 'Večeře'].map((meal, i) => ({ meal, dish: `Rýže ${i}`, note: '', husband: false, items: [['Rýže basmati (suchá)', 80]] }));
  await openApp(page, { customWeeks: [{ name: 'Jen rýže', days: ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'].map(day => ({ day, meals })) }] });
  await page.locator('[data-pv="week"]').click();
  const c = page.locator('#weekCheck');
  await expect(c).toContainText('Ryba 3×');
  await expect(c).not.toContainText('Málo tuku');
  await page.locator('.top select').selectOption('4');
  await expect(c).toContainText('Málo tuku');
  await expect(c).toContainText('Žádná ryba');
});

test('zkušební kousek se uloží a smazání jde vrátit', async ({ page }) => {
  await openApp(page); await openTab(page, 'weight');
  await page.locator('#fitName').fill('Modré džíny'); await page.locator('#fitName').blur();
  await page.locator('[data-fit="2"]').click();
  await expect(page.locator('#fitCard .wlist')).toContainText('Nedopnu');
  await page.locator('[data-fitdel]').click();
  await expect(page.locator('#fitCard .wlist')).toHaveCount(0);
  await page.getByRole('button', { name: 'Zpět', exact: true }).click();
  await expect(page.locator('#fitCard .wlist')).toContainText('Nedopnu');
  await page.reload();
  const s = await stored(page); expect(s.fitName).toBe('Modré džíny'); expect(Object.values(s.fitTry).map((x: any) => x.v)).toEqual([2]);
});

test('kartičky si pamatují, co vím, a co ne, přinesou znovu', async ({ page }) => {
  await openApp(page); await openTab(page, 'learn'); await page.locator('[data-lpart="study"]').click();
  await page.locator('#view [data-cards]').click();
  const first = await page.locator('#learn h2').textContent();
  await page.locator('[data-card="show"]').click(); await page.locator('[data-card="0"]').click();
  for (let i = 0; i < 12; i++) { await page.locator('[data-card="show"]').click(); await page.locator('[data-card="1"]').click(); }
  await expect(page.locator('#learn')).toContainText('11 z 12');
  const c = (await stored(page)).cards;
  expect(Object.keys(c)).toHaveLength(12); expect(c[first!].b).toBe(0);
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('#view [data-cards]')).toContainText('dnes hotovo');
});

test('slovníček nemá dva stejné pojmy', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => { const l = (window as any).TERMS.map((t: any) => t[0].toLowerCase()); return l.filter((x: string, i: number) => l.indexOf(x) !== i); })).toEqual([]);
});

test('rychlé počty přijmou správný výsledek podle ukázaného postupu', async ({ page }) => {
  await openApp(page); await openTab(page, 'learn'); await page.locator('[data-lpart="study"]').click();
  await page.locator('#view [data-math]').click();
  for (let i = 0; i < 8; i++) {
    await page.locator('#mathIn').fill('99999'); await page.keyboard.press('Enter');
    const v = (await page.locator('#lres').textContent())!.match(/Vychází ([\d\s\u00a0,]+)/)![1].trim();
    await page.locator('#mathIn').fill(v); await page.getByRole('button', { name: 'Zkontrolovat' }).click();
    await expect(page.locator('#lres')).toContainText('Správně');
    await page.locator('[data-math="next"]').click();
  }
});

for (const theme of ['light', 'dark']) test(`nové karty nepřetékají na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ colorScheme: theme as 'light' });
  await openApp(page);
  const ok = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && (!document.querySelector('dialog[open]') || document.querySelector('dialog[open]')!.scrollWidth <= document.querySelector('dialog[open]')!.clientWidth + 1));
  await page.locator('[data-pv="week"]').click(); expect(await ok()).toBe(true);
  await openTab(page, 'weight'); expect(await ok()).toBe(true);
  await openTab(page, 'gym'); await page.locator('#routines [data-rt="fitko"]').click(); await page.locator('[data-rta="go"]').click(); expect(await ok()).toBe(true);
});
