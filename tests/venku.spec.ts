import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, stored, TODAY } from './fixtures';

test('jídla venku mají rozumná čísla a žádné houby ani játra', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => (window as any).EATOUT.map((p: any) => ({ id: p.id, good: p.d.some((d: any) => d[3] === 2), bad: p.d.filter(([n, k, b, ok, t]: any) => k < 100 || k > 1500 || b * 4 > k || ![0, 1, 2].includes(ok) || !t || /houb|žampion|hřib|játr/i.test(n + t)).map((d: any) => d[0]) })));
  expect(r).toHaveLength(10);
  expect(r.filter((p: any) => !p.good || p.bad.length)).toEqual([]);
});

test('zapíše jídlo z restaurace s bílkovinami, půlku jako polovinu a jde to vrátit', async ({ page }) => {
  await openApp(page, { day: 2 });
  await expect(page.locator('[data-eatout]')).toHaveCount(2);
  const lunch = page.locator('.meal.mk-obed');
  await lunch.locator('[data-eatout]').click();
  await page.locator('#out [data-outi]', { hasText: 'Italská' }).click();
  await expect(page.locator('#out [data-outi][aria-pressed="true"]')).toContainText('Italská');
  const row = page.locator('#out details', { hasText: 'Lasagne' });
  await row.locator('summary').click();
  await expect(row).toContainText('plánované jídlo');
  await row.getByRole('button', { name: 'Zapsat půlku' }).click();
  await expect(lunch.locator('.altbox')).toContainText('Lasagne (půlka)'); await expect(lunch.locator('.altbox')).toContainText('400 kcal');
  await expect(lunch.locator('[data-eatout]')).toHaveCount(0);
  const s = await stored(page);
  expect(s.ate[TODAY][2]).toEqual({ name: 'Lasagne (půlka)', items: [], kcal: 400, b: 19 }); expect(s.eaten[TODAY][2]).toBe(true);
  // Úprava odhadu přepočítá i bílkoviny
  await lunch.locator('.altbox [data-alt]').click();
  await expect(page.locator('#modalBody')).toContainText('bílkoviny 19 g');
  await page.locator('#alKcal').fill('800'); await page.locator('#alKcal').press('Tab');
  await page.locator('[data-m="alSave"]').click();
  expect((await stored(page)).ate[TODAY][2]).toMatchObject({ kcal: 800, b: 38 });
  await page.locator('[data-altdel="2"]').click();
  await expect(lunch.locator('.altbox')).toHaveCount(0);
});

test('zápis jde vzít zpět', async ({ page }) => {
  await openApp(page, { day: 2 });
  await page.locator('[data-eatout]').first().click(); await page.locator('#out summary').first().click(); await page.locator('#out details[open] .btn').first().click();
  await expect(page.locator('.altbox')).toHaveCount(1);
  await page.getByRole('button', { name: 'Zpět', exact: true }).click();
  await expect(page.locator('.altbox')).toHaveCount(0);
  expect((await stored(page)).eaten?.[TODAY]?.[2]).toBeFalsy();
});

for (const scheme of ['light', 'dark'] as const) test(`okno se vejde na 320 px a je přístupné (${scheme})`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme }); await page.setViewportSize({ width: 320, height: 640 });
  await openApp(page, { day: 2 });
  await page.locator('[data-eatout]').first().click(); await page.locator('#out summary').first().click();
  expect(await page.evaluate(() => { const m = document.querySelector('#modal')!; return m.scrollWidth - m.clientWidth; })).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => v.id + ': ' + v.nodes[0].html.slice(0, 90))).toEqual([]);
});

test('horní tlačítko: vybere nesnědené jídlo, umí zapsat i navíc a rady zůstaly', async ({ page }) => {
  await openApp(page, { day: 2, eaten: { [TODAY]: { 2: true } } });
  await page.locator('[data-out]').click();
  await expect(page.locator('#out [data-outto]')).toHaveText(['Večeře', 'Navíc']);
  await expect(page.locator('#out [data-outto][aria-pressed="true"]')).toHaveText('Večeře');
  await page.locator('#out [data-outi]', { hasText: 'Alkohol' }).click(); await page.locator('#out [data-outto="x"]').click();
  await page.locator('#out summary', { hasText: 'na co pozor' }).click();
  await expect(page.locator('#out .outbad')).toContainText('koktejly');
  const row = page.locator('#out details', { hasText: 'Velké pivo' }); await row.locator('summary').click();
  await row.getByRole('button', { name: 'Zapsat celé' }).click();
  await expect(page.locator('.xlist')).toContainText('Velké pivo');
  // Opakované rychlé přidání nesmí ztratit bílkoviny
  await page.locator('[data-quickx="0"]').click();
  expect((await stored(page)).ate[TODAY].x.map((e: any) => [e.kcal, e.b])).toEqual([[200, 2], [200, 2]]);
});

test('co tu není, jde zapsat ručně ke stejnému jídlu', async ({ page }) => {
  await openApp(page, { day: 2 });
  await page.locator('.meal.mk-vecere [data-eatout], .meal [data-eatout="4"]').first().click();
  await page.locator('[data-outlog]').click();
  await expect(page.locator('#modalBody')).toContainText('Místo: Večeře');
});
