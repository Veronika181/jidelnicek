import { test, expect, openApp, openTab, stored, profile, TODAY } from './fixtures';
import type { Page } from '@playwright/test';

const P = (from: string, to: string, id = 'a') => ({ id, from, to, at: 1 });
const at = (page: Page, d: string) => page.clock.setFixedTime(new Date(`${d}T09:00:00+01:00`));
const weekLabel = (page: Page) => page.locator('#weekSel option:checked').textContent();
const addPause = async (page: Page, from: string, to: string) => {
  await page.locator('.moreacts summary').click(); await page.locator('[data-pause]').first().click();
  await page.locator('#pzFrom').fill(from);
  await page.locator('#pzTo').fill(to);
  await page.locator('#pauseForm button').click();
};
const allDay = { 0: true, 1: true, 2: true, 3: true, 4: true };

test.describe('Pauza plánu', () => {
  test('pauza bez konce: zapnout, pokračovat dnes, vrátit', async ({ page }) => {
    await openApp(page);
    await addPause(page, '2027-01-05', '');
    await expect(page.locator('#pauseBanner')).toContainText('Plán má pauzu');
    await page.locator('[data-resume]').click();
    await expect(page.locator('#pauseBanner')).toHaveCount(0);
    expect((await stored(page)).pauses).toMatchObject([{ from: '2027-01-05', to: '2027-01-05' }]);
    await page.locator('#toast button').click();
    await expect(page.locator('#pauseBanner')).toBeVisible();
  });

  test('pauza, která začala dnes, se při pokračování zruší celá', async ({ page }) => {
    await openApp(page);
    await addPause(page, TODAY, '');
    await page.locator('[data-resume]').click();
    expect((await stored(page)).pauses).toEqual([]);
  });

  test('týden se 4 dny pauzy se zopakuje, se 3 dny ne', async ({ page }) => {
    await at(page, '2027-01-11');
    await openApp(page, { pauses: [P('2027-01-07', '2027-01-10')] });
    expect(await weekLabel(page)).toBe('Týden 1 (11. 1.–17. 1.)');
    await expect(page.locator('#weekSel option').nth(1)).toHaveText('Týden 2 (18. 1.–24. 1.)');
    await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)!); s.pauses[0].from = '2027-01-08'; localStorage.setItem(k, JSON.stringify(s)); }, 'jidelnicek-v1');
    await page.reload();
    expect(await weekLabel(page)).toBe('Týden 2 (11. 1.–17. 1.)');
  });

  test('dlouhá pauza přes několik týdnů posune plán o celé týdny', async ({ page }) => {
    await at(page, '2027-02-03');
    await openApp(page, { pauses: [P('2027-01-13', '2027-01-31')] });
    // 11.–17. 1., 18.–24. 1. a 25.–31. 1. vynechané, takže 1. 2. jede Týden 2
    expect(await weekLabel(page)).toBe('Týden 2 (1. 2.–7. 2.)');
    await expect(page.locator('#weekSel option').nth(3)).toHaveText(/^Týden 4.*\(15\. 2\.–21\. 2\.\)$/);
  });

  test('v pauze nic nepřipomíná fitko, vážení ani přípravu a řada se nepřeruší', async ({ page }) => {
    await at(page, '2027-01-11');
    const eaten = { '2027-01-04': allDay, '2027-01-05': allDay, '2027-01-06': allDay, '2027-01-07': allDay, '2027-01-08': allDay };
    await openApp(page, { eaten, pauses: [P('2027-01-09', '2027-01-11')], profile: { ...profile, gymDays: '0', walkDays: '0', weighDay: '0' } });
    await expect(page.locator('#pauseBanner')).toContainText('Pokračuješ 12. 1.: Týden 2, úterý.');
    for (const s of ['#qwform', '[data-tile="gym"]', '.walk-tile', '#prepCard']) await expect(page.locator(s)).toHaveCount(0);
    await openTab(page, 'weight');
    await expect(page.locator('.stat', { hasText: 'v řadě podle plánu' })).toContainText('5 🔥');
    await expect(page.locator('.stat', { hasText: 'jídel za posledních 7 dní' })).toContainText('100 %');
    await expect(page.locator('.d7.off')).toHaveCount(3);
    await expect(page.locator('#sumcard')).toContainText('Pauza: 2 dny');
    await expect(page.locator('#sumcard')).toContainText('5/5');
  });

  test('na dny pauzy se nenakupuje a vynechaný týden se nakupuje až na opakování', async ({ page }) => {
    await openApp(page, { pauses: [P('2027-01-15', '2027-01-17')] });
    const kg = () => page.evaluate(() => document.querySelectorAll('.shop-item.buy').length);
    await openTab(page, 'shop');
    await page.locator('#weekSel').selectOption('1');
    const short = await kg();
    await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)!); s.pauses = []; localStorage.setItem(k, JSON.stringify(s)); }, 'jidelnicek-v1');
    await page.reload();
    await page.locator('#weekSel').selectOption('1');
    expect(await kg()).toBeGreaterThan(short);
    await at(page, '2027-01-09');
    await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)!); s.pauses = [{ id: 'a', from: '2027-01-06', to: '2027-01-10', at: 1 }]; localStorage.setItem(k, JSON.stringify(s)); }, 'jidelnicek-v1');
    await page.reload();
    await page.locator('#weekSel').selectOption('0');
    expect(await weekLabel(page)).toBe('Týden 1 (11. 1.–17. 1.)');
  });

  test('ve 4. týdnu se nakupuje na další Týden 1, ne na ten, co už byl', async ({ page }) => {
    await at(page, '2027-02-25');
    await openApp(page);
    const first = page.locator('#weekSel option').first();
    await expect(first).toHaveText('Týden 1 (1. 2.–7. 2.)');
    await openTab(page, 'shop');
    await expect(first).toHaveText('Týden 1 (1. 3.–7. 3.)');
  });

  test('kontroluje zadání: konec před začátkem, překryv, pauza dopředu bez konce', async ({ page }) => {
    await openApp(page, { pauses: [P('2027-01-20', '2027-01-22')] });
    const msg = page.locator('#pzMsg');
    await addPause(page, '2027-01-12', '2027-01-10');
    await expect(msg).toContainText('dřív než začátek');
    await page.locator('#pzTo').fill('');
    await page.locator('#pauseForm button').click();
    await expect(msg).toContainText('vyplň i konec');
    await page.locator('#pzTo').fill('2027-01-21');
    await page.locator('#pauseForm button').click();
    await expect(msg).toContainText('už pauzu máš');
    await page.locator('[data-pzdel]').click();
    expect((await stored(page)).pauses).toEqual([]);
  });

  test('spojení dvou zařízení pauzu neztratí a zrušenou nevrátí', async ({ page }) => {
    const imp = (data: unknown) => page.locator('#importFile').setInputFiles({ name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
    await openApp(page, { savedAt: 9e12, pauses: [P('2027-01-05', '2027-01-05', 'pc')] });
    await openTab(page, 'profile');
    await imp({ profile, savedAt: 1, pauses: [P('2027-01-20', '2027-01-22', 'mob'), { id: 'x', from: 'nesmysl', to: '' }] });
    await expect.poll(async () => (await stored(page)).pauses.map((p: any) => p.id).sort()).toEqual(['mob', 'pc']);
    await openTab(page, 'plan');
    await page.locator('.moreacts summary').click(); await page.locator('[data-pause]').first().click();
    await page.locator('[data-pzdel="mob"]').click();
    await openTab(page, 'profile');
    await imp({ profile, savedAt: 9.1e12, pauses: [P('2027-01-20', '2027-01-22', 'mob')] });
    await expect(page.locator('#toast')).toContainText('spojená');
    expect((await stored(page)).pauses.map((p: any) => p.id)).toEqual(['pc']);
  });

  test('na úzkém telefonu se okno pauzy vejde', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openApp(page, { pauses: [P('2027-01-05', '')] });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.locator('#pauseBanner [data-pause]').click();
    expect(await page.locator('#modal').evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  });
});
