import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';

const view = (page: any, y = 0) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('v obchodě zůstane jen to, co chybí, a omyl jde vrátit', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-02T10:00:00+01:00'));
  await openApp(page); await openTab(page, 'shop');
  await page.locator('#shopModeBtn').click();
  await expect(page.locator('#late')).toBeHidden();
  await expect(page.locator('#saleBox')).toBeHidden();
  await expect(page.locator('#spices .shop-item').first()).toBeVisible();
  const n = parseInt((await page.locator('#shopDone b').innerText()));
  await page.locator('[data-shop="Batáty"]').click();
  await expect(page.locator('[data-shop="Batáty"]')).toBeHidden();
  await expect(page.locator('#shopDone b')).toHaveText(String(n - 1));
  await page.locator('#toast button').click();
  await expect(page.locator('[data-shop="Batáty"]')).toBeVisible();
  await page.reload();
  await expect(page.locator('#shopModeBtn')).toContainText('Ukázat celý seznam');
  for (const x of await page.locator('.shop-item:visible input[type=checkbox]').elementHandles()) await x.evaluate(e => (e as HTMLElement).click());
  await expect(page.locator('#shopDone')).toContainText('Všechno máš v košíku');
  await expect(page.locator('#shopDone')).toContainText('ve čtvrtek');
  await page.locator('#shopModeBtn').click();
  await expect(page.locator('[data-shop="Batáty"]')).toBeVisible();
  await expect(page.locator('#late [data-shop]:checked')).toHaveCount(0);
});

test('ve čtvrtek je v obchodě vidět dokup a druhý den se režim sám vypne', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-07T16:00:00+01:00'));
  await openApp(page); await openTab(page, 'shop'); await page.locator('#shopModeBtn').click();
  await expect(page.locator('#late')).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-01-08T16:00:00+01:00')); await page.reload();
  await expect(page.locator('#shopModeBtn')).toContainText('Jsem v obchodě');
});

test('poznámka se uloží, ukáže v kostce, smaže a rozepsaná se neztratí', async ({ page }) => {
  await openApp(page);
  await page.locator('#notes summary').click();
  await page.locator('[data-ntag="👎 Nechutnalo"]').click();
  await page.locator('#nform button').click();
  expect((await stored(page)).notes ?? []).toHaveLength(0);
  await page.locator('#ntext').fill('👎 Nechutnalo: losos <b>x</b>');
  await page.getByRole('button', { name: 'Přidat sklenici' }).click();
  await expect(page.locator('#ntext')).toHaveValue('👎 Nechutnalo: losos <b>x</b>');
  await page.locator('#nform button').click();
  await expect(page.locator('#notes .xlist')).toContainText('losos <b>x</b>');
  await openTab(page, 'weight');
  await page.locator('#sumcard [data-sumnav="1"]').click({ timeout: 1500 }).catch(() => {});
  await expect(page.locator('#sumNotes')).toContainText('losos');
  await openTab(page, 'plan');
  await page.locator('[data-ndel]').click();
  const s = await stored(page);
  expect(s.notes).toHaveLength(0); expect(Object.keys(s.del).some(k => k.startsWith('n:'))).toBe(true);
  await page.locator('#toast button').click();
  expect((await stored(page)).notes).toHaveLength(1);
});

test('mám hlad: voda, jídlo z plánu, drobnost navíc i zápis', async ({ page }) => {
  await openApp(page);
  const open = () => page.locator('[data-hungry]').click();
  await open(); await page.locator('[data-hg="water"]').click();
  await expect(page.locator('#hungry')).toContainText('Dnes máš 1 z 8');
  await page.locator('[data-hg="meal"]').click();
  await open(); await page.locator('[data-hg="add"]').first().click();
  await open(); await page.locator('[data-hg="note"]').click();
  const s = await stored(page);
  expect(s.water['2027-01-06']).toBe(1);
  expect(s.eaten['2027-01-06']).toEqual({ 0: true });
  expect(s.ate['2027-01-06'].x[0].name).toBe('Okurka');
  expect(s.notes[0].t).toContain('😮 Hlad: v ');
});

test('mám hlad funguje i před startem a bez plánu', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-30T10:00:00+01:00'));
  await openApp(page); await page.locator('[data-hungry]').click();
  await expect(page.locator('#hungry')).toContainText('Tohle zasytí');
  await expect(page.locator('[data-hg="add"], [data-hg="meal"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('#chal')).toHaveCount(0);
});

test('výzva jde vyměnit, splnit jednou denně a počítá se do kostky', async ({ page }) => {
  await openApp(page);
  const c = page.locator('#chal');
  await expect(c).toContainText('Po jídle se 10 minut projdi');
  await page.locator('[data-chal="swap"]').click(); await expect(c).toContainText('zeleninu navíc');
  for (const d of ['04', '05', '06']) await page.evaluate(d => { const k = 'jidelnicek-v1', s = JSON.parse(localStorage[k]); s.chal['2027-01-04'].d.push('2027-01-' + d); localStorage[k] = JSON.stringify(s); }, d);
  await page.clock.setFixedTime(new Date('2027-01-07T12:00:00+01:00')); await page.reload();
  await expect(c).toContainText('3 z 4');
  await page.locator('[data-chal="do"]').click(); await expect(c).toContainText('splněno');
  await expect(c).toContainText('Splněné týdny: 1');
  await page.locator('[data-chal="do"]').click(); await expect(c).toContainText('3 z 4');
});

test('výzvy mají všechno vyplněné a jdou splnit za týden', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => { const l = (window as any).CHALLENGES; return { ids: new Set(l.map((x: any) => x.id)).size === l.length, bad: l.filter((x: any) => !x.i || !x.name || !x.why || !(x.n >= 1 && x.n <= 5)).length }; })).toEqual({ ids: true, bad: 0 });
});

for (const theme of ['light', 'dark']) test(`nové věci na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openApp(page, { theme });
  await page.locator('#notes summary').click(); expect(await view(page)).toBeLessThanOrEqual(0);
  const axe = async (sel: string) => expect((await new AxeBuilder({ page }).include(sel).withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  await axe('#notes'); await axe('#chal');
  await page.locator('[data-hungry]').click();
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0); await axe('#modal');
  await page.keyboard.press('Escape');
  await openTab(page, 'shop'); await page.locator('#shopModeBtn').click(); expect(await view(page)).toBeLessThanOrEqual(0); await axe('#view');
  await page.addStyleTag({ content: '#view .shop-item * { letter-spacing: 1.5px !important; }' }); // širší písmo, jaké mají některé telefony
  expect(await view(page)).toBeLessThanOrEqual(0);
});
