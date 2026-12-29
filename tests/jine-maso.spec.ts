import { test, expect, openApp, stored } from './fixtures';

const P = { planStart: '2027-01-04', gymDays: '4', trainerDays: '2', walkDays: '0', homeDays: '' };
const at = async (page: any, day: string, extra: any = {}) => { await page.clock.setFixedTime(new Date(`${day}T13:00:00+01:00`)); await openApp(page, { ...extra, profile: { ...P, ...extra.profile } }); };
const openOther = async (page: any) => { const d = page.locator('.moreacts'); if (!(await d.evaluate((e: any) => e.open))) await d.locator('summary').click(); await page.locator('[data-other]').click(); };

test('kuřecí jídlo jde vyměnit za jiné maso na oba dny a vrátit', async ({ page }) => {
  await at(page, '2027-01-04');
  await openOther(page);
  const box = page.locator('.oth', { hasText: ' + ' }).first(), old = (await box.innerText()).split('\n')[0].split(': ').slice(1).join(': ').trim();
  const pick = box.locator('[data-oth]').first(), name = (await pick.innerText()).replace(/^\S+\s/, '').trim();
  await pick.click();
  const days = (await stored(page)).plans['0@zima'].days, count = (d: string) => days.flatMap((x: any) => x.meals).filter((m: any) => m.dish === d).length;
  expect(count(name)).toBe(2); expect(days.flatMap((x: any) => x.meals).some((m: any) => m.dish === name && m.items.some(([n]: any) => /^Kuřecí (prsa|stehna)/.test(n)))).toBe(false);
  await page.getByRole('button', { name: 'Zpět', exact: true }).click();
  expect(JSON.stringify((await stored(page)).plans)).not.toContain(name);
  expect(old.length).toBeGreaterThan(3);
});

test('steak a kachna se nenabízejí na dva dny a minulé dny zůstanou', async ({ page }) => {
  await at(page, '2027-01-07');
  await openOther(page);
  for (const b of await page.locator('.oth').all()) {
    const t = await b.innerText(); expect(t).not.toMatch(/^(Po|Út|St)/);
    if (t.split(',')[0].includes('+')) expect(await b.locator('.quickx').innerText()).not.toMatch(/steak|kachní|sous-vide losos/i);
  }
});

test('kalorie jídla zůstanou po výměně skoro stejné', async ({ page }) => {
  await at(page, '2027-01-04'); await openOther(page);
  const box = page.locator('.oth').first(), head = await box.innerText(), day = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].indexOf(head.slice(0, 2)), mi = /oběd/.test(head.split(':')[0]) ? 2 : 4;
  const kcal = async () => Number((await page.locator('.meal .kc').nth(mi).innerText()).split(' kcal')[0].replace(/\s/g, ''));
  await page.keyboard.press('Escape'); await page.locator(`[data-day="${day}"]`).click(); const was = await kcal(); expect(was).toBeGreaterThan(200);
  await openOther(page); await page.locator('[data-oth]').first().click();
  expect(Math.abs(await kcal() - was)).toBeLessThan(80);
});

test('vitamin D se odškrtne, jde vypnout a v létě není', async ({ page }) => {
  await at(page, '2027-01-05'); const t = page.locator('.vit-tile');
  await t.click(); await expect(t).toContainText('vzala jsem'); expect((await stored(page)).sup).toEqual({ '2027-01-05': 1 });
  await t.click(); await expect(t).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.moreacts summary').click(); await page.locator('.moreacts [data-sup]').click(); await page.locator('[data-vitset]').uncheck(); await expect(t).toHaveCount(0);
});
for (const d of ['2027-06-08', '2026-12-30']) test(`vitamin D se neukáže ${d}`, async ({ page }) => {
  await at(page, d); await expect(page.locator('.planbar')).toBeVisible(); await expect(page.locator('.vit-tile')).toHaveCount(0);
});

test('cvičení doma je na hlavní stránce a po zapsání hotové', async ({ page }) => {
  await at(page, '2027-01-10', { profile: { homeDays: '6' } }); const t = page.locator('.home-tile');
  await expect(t).toContainText('min'); await t.click(); await expect(page.locator('#todayGym')).toBeInViewport();
});
test('odcvičené doma je na dlaždici hotové', async ({ page }) => {
  await at(page, '2027-01-10', { profile: { homeDays: '6' }, workouts: [{ id: 1, date: '2027-01-10', plan: 'D', ex: [] }] }); await expect(page.locator('.home-tile')).toContainText('dnes splněno');
});

const walks = [{ id: 1, date: '2027-04-05', min: 28, kind: 'beh', run: 1 }];
test('kdo neběhá, dlaždici běhu nemá', async ({ page }) => { await at(page, '2027-04-12'); await expect(page.locator('.planbar')).toBeVisible(); await expect(page.locator('.run-tile')).toHaveCount(0); });
test('běh je na hlavní stránce, jen když už běhá, a nahradí procházku', async ({ page }) => {
  await at(page, '2027-04-12', { walks }); await expect(page.locator('.run-tile')).toContainText('krok 1');
  await page.locator('.run-tile').click(); await expect(page.locator('#run details').first()).toHaveAttribute('open', '');
});
test('dnešní běh je na dlaždici hotový', async ({ page }) => {
  await at(page, '2027-04-12', { walks: [...walks, { id: 2, date: '2027-04-12', min: 28, kind: 'beh', run: 1 }] }); await expect(page.locator('.run-tile')).toContainText('dnes splněno');
});

test('odznaky za běh', async ({ page }) => {
  const walks = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, date: `2027-04-${String(i + 1).padStart(2, '0')}`, min: 30, km: 3.2, kind: 'beh', run: Math.floor(i / 2) + 1 }));
  await at(page, '2027-04-14', { walks }); await expect(page.locator('.planbar')).toBeVisible(); const b = (await stored(page)).badges;
  expect(Object.keys(b)).toEqual(expect.arrayContaining(['r1', 'r10', 'rhalf', 'km3'])); expect(b.rall).toBeUndefined(); expect(b.km5).toBeUndefined();
});

test('výběr masa se vejde na 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await at(page, '2027-01-04', { profile: { homeDays: '0' } }); await page.addStyleTag({ content: '#modal *, .tile * { letter-spacing: .6px; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await openOther(page); expect(await page.locator('#modal').evaluate((m: any) => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  for (const h of await page.locator('#other button').evaluateAll((l: any) => l.map((b: any) => b.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
});
