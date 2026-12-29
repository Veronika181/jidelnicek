import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';

const run = (id: number, date: string, min: number, km?: number) => ({ id, date, min, kind: 'beh', run: 1, ...(km ? { km } : {}) });
const gym = async (page: any, walks: any[] = [], extra = {}) => { await page.clock.setFixedTime(new Date('2027-04-05T09:00:00+02:00')); await openApp(page, { walks, ...extra }); await openTab(page, 'gym'); };

test('zápis běhu spočítá tempo, jde upravit a smazat', async ({ page }) => {
  await gym(page); await page.locator('#run summary').first().click(); await page.locator('#runLog > summary').click();
  await page.fill('#rmin', '28'); await page.fill('#rkm', '3.2'); await page.locator('[data-rfeel="1"]').click();
  await page.locator('#runform .btn').click();
  expect((await stored(page)).walks).toMatchObject([{ kind: 'beh', min: 28, km: 3.2, run: 1, f: 1, date: '2027-04-05' }]);
  await expect(page.locator('.runlist')).toContainText('3,2 km'); await expect(page.locator('.runlist')).toContainText('8:45 min/km');
  await page.locator('.runlist [data-redit]').click(); await expect(page.locator('#rmin')).toHaveValue('28');
  await page.fill('#rkm', '3.5'); await page.locator('#runform .btn').first().click();
  const w = (await stored(page)).walks; expect(w).toHaveLength(1); expect(w[0]).toMatchObject({ km: 3.5, f: 1, run: 1 });
  await page.locator('.runlist [data-kdel]').click(); expect((await stored(page)).walks).toEqual([]);
});

test('nesmyslné tempo se nezapíše, kilometry nejsou povinné', async ({ page }) => {
  await gym(page, [run(1, '2027-04-02', 28)]);
  await page.fill('#rmin', '10'); await page.fill('#rkm', '9'); await page.locator('#runform .btn').click();
  expect((await stored(page)).walks).toHaveLength(1);
  await page.fill('#rkm', ''); await page.locator('#runform .btn').click();
  const w = (await stored(page)).walks; expect(w).toHaveLength(2); expect(w[1].km).toBeUndefined();
});

test('po odpočítávání se uloží i kilometry', async ({ page }) => {
  await gym(page, [run(1, '2027-04-02', 28)]); await page.locator('[data-runstart]').click();
  const skip = page.locator('[data-run="skip"]'); while (await skip.count()) await skip.click();
  await page.fill('#runKm', '3.1'); await page.locator('[data-run="f1"]').click(); await expect(page.locator('#runKm')).toHaveValue('3.1');
  await page.locator('[data-run="save"]').click();
  expect((await stored(page)).walks.at(-1)).toMatchObject({ kind: 'beh', run: 1, km: 3.1, f: 1 });
});

test('každá sestava nabídne video jen před spuštěním', async ({ page }) => {
  await gym(page); const ids = await page.evaluate(() => (window as any).ROUTINES.map((r: any) => r.id));
  for (const id of ids) {
    await page.locator(`.llist [data-rt="${id}"]`).click(); await expect(page.locator('.rtvid a')).toHaveCount(2);
    for (const h of await page.locator('.rtvid a').evaluateAll(l => l.map((a: any) => a.href))) expect(h).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
    if (id === ids[0]) { await page.locator('[data-rta="go"]').click(); await expect(page.locator('.rtvid')).toHaveCount(0); }
    await page.keyboard.press('Escape');
  }
});

for (const theme of ['light', 'dark']) test(`záznam běhů na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await gym(page, [run(1, '2027-03-30', 28, 3), { ...run(2, '2027-04-02', 128, 13.25), f: 3 }], { theme });
  await expect(page.locator('#runKmChart svg')).toBeVisible(); await page.addStyleTag({ content: '#run * { letter-spacing: .6px; }' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect((await new AxeBuilder({ page }).include('#run').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
});
