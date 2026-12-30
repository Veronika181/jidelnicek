import { test, expect, openApp, openTab, stored, profile } from './fixtures';

const hus = { ...profile, husName: 'Petr', husKcal: '2400', husKg: '100', husCm: '180', husAge: '40', husAct: 1.4, husGoal: -500 };
const w = (...a: [string, number][]) => a.map(([date, kg]) => ({ date, kg }));
const go = async (page: any) => { await openTab(page, 'weight'); await page.locator('[data-who="hus"]').click(); };

test('druhý má vlastní vážení a moje se nezmění', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page, { profile: hus, weights: w(['2027-01-04', 90]) });
  await go(page);
  await page.locator('#hdate').fill('2027-01-04'); await page.locator('#hkg').fill('100'); await page.locator('#hform button').click();
  await page.locator('#hkg').fill('99.2'); await page.locator('#hform button').click();
  await expect(page.locator('.stats')).toContainText('99,2'); await expect(page.locator('.stats')).toContainText('prvního cíle (95)');
  await expect(page.locator('#husChart svg')).toBeVisible();
  const s = await stored(page);
  expect(s.husW).toHaveLength(2); expect(s.weights).toEqual(w(['2027-01-04', 90]));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.locator('[data-hdel="2027-01-06"]').click();
  expect((await stored(page)).husW).toHaveLength(1);
  await page.locator('#toast button').click();
  expect((await stored(page)).husW).toHaveLength(2);
  await page.locator('[data-who="me"]').click();
  await expect(page.locator('#wform')).toBeVisible();
});

test('po třech týdnech appka poradí s porcí', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-25T09:00:00+01:00'));
  await openApp(page, { profile: hus, husW: w(['2027-01-04', 100], ['2027-01-11', 99.4], ['2027-01-18', 99.4], ['2027-01-25', 99.3]) });
  await go(page);
  await expect(page.locator('#husAdv')).toContainText(/2\s250 kcal/);
  await page.locator('[data-husadj="1"]').click();
  const p = (await stored(page)).profile;
  expect(p.husKcal).toBe('2250'); expect(p.husAdj).toBe(-150); expect(p.husAdjAt).toBe('2027-01-25');
  await expect(page.locator('#husAdv')).toHaveCount(0);
  await page.locator('#toast button').click();
  expect((await stored(page)).profile.husKcal).toBe('2400');
});

test('dobré tempo nemění nic a moc rychlé přidá', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-25T09:00:00+01:00'));
  await openApp(page, { profile: hus, husW: w(['2027-01-04', 100], ['2027-01-11', 99], ['2027-01-18', 98.5], ['2027-01-25', 98]) });
  await go(page);
  await expect(page.locator('#husAdv')).toContainText('Porce sedí');
  await page.evaluate(() => { const k = 'jidelnicek-v1', s = JSON.parse(localStorage.getItem(k)!); s.husW[2].kg = 97; s.husW[3].kg = 95; localStorage.setItem(k, JSON.stringify(s)); });
  await page.reload();
  await page.locator('[data-who="hus"]').click();
  await expect(page.locator('#husAdv')).toContainText(/2\s550 kcal/);
});

test('InBody ukáže rozdíl, graf a jde zapsat i smazat', async ({ page }) => {
  await openApp(page, { body: [{ w: 'me', date: '2026-07-01', kg: 90, f: 40, m: 28, v: 12 }, { w: 'hus', date: '2026-07-01', kg: 100, f: 30, m: 40, v: 9 }] });
  await openTab(page, 'weight');
  const c = page.locator('#body');
  await expect(c).toContainText('36 kg'); await expect(page.locator('#bodyChart')).toHaveCount(0);
  await c.locator('summary', { hasText: 'Přidat' }).click();
  await page.locator('#bkg').fill('85'); await page.locator('#bf').fill('37'); await page.locator('#bm').fill('28.1'); await page.locator('#bv').fill('10');
  await page.locator('#bform button').click();
  await expect(c).toContainText('−4,6 kg'); // 36 → 31,45 kg
  await expect(c).toContainText('svaly drží'); await expect(page.locator('#bodyChart svg')).toBeVisible();
  await page.locator('[data-bm="vis"]').click();
  await expect(page.locator('#bodyChart svg')).toHaveAttribute('aria-label', /Útrobní tuk.*12.*10/);
  await c.locator('summary', { hasText: 'Všechna' }).click();
  await page.locator('[data-bdel="2026-07-01"]').click();
  const b = (await stored(page)).body;
  expect(b.map((x: any) => x.w + x.date).sort()).toEqual(['hus2026-07-01', 'me2027-01-06']);
});

test('historii InBody jde vložit z chatu najednou', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => 'Jídelníček: moje jméno Jana; výška 171\nInBody moje 1. 7. 2026: váha 90,4; tuk 41,3; svaly 27,1\nInBody muž 30. 12. 2026: váha 101,5; tuk 30,2; svaly 40; útrobní 11\nInBody muž 5. 5. 2026: tuk 20' } }));
  await openApp(page);
  await openTab(page, 'profile');
  await page.locator('[data-setup]').click();
  await expect(page.locator('#setupBox')).toContainText('90,4 kg, tuk 41,3 %'); await expect(page.locator('#setupBox')).toContainText('vynechám to: InBody muž 5. 5. 2026');
  await page.locator('[data-setupok]').click();
  const s = await stored(page);
  expect(s.profile).toMatchObject({ meName: 'Jana', height: '171' });
  expect(s.body).toEqual([{ w: 'me', date: '2026-07-01', kg: 90.4, f: 41.3, m: 27.1, v: null }, { w: 'hus', date: '2026-12-30', kg: 101.5, f: 30.2, m: 40, v: 11 }]);
  await page.reload();
  expect((await stored(page)).body).toHaveLength(2);
});
