import { test, expect, openApp, openTab, stored } from './fixtures';

const on = async (page: any, day: string, h = '10', extra = {}) => { await page.clock.setFixedTime(new Date(`${day}T${h}:00:00+01:00`)); await openApp(page, extra); };
const jump = async (page: any, day: string, h = '10') => { await page.clock.setFixedTime(new Date(`${day}T${h}:00:00+01:00`)); await page.reload(); };

test('sobotní nákup neodškrtne čtvrteční dokup a ve čtvrtek ho appka připomene', async ({ page }) => {
  await on(page, '2027-01-02');
  await openTab(page, 'shop');
  await expect(page.locator('#shopAll')).toHaveText('✓ Zaškrtnout velký nákup');
  await page.locator('#shopAll').click();
  await expect(page.locator('#late [data-shop]:checked')).toHaveCount(0);
  await openTab(page, 'plan');
  await expect(page.locator('#lateBanner')).toHaveCount(0);
  await jump(page, '2027-01-07');
  await openTab(page, 'plan');
  await expect(page.locator('#lateBanner')).toContainText('Dnes dokup čerstvé: ');
  await page.locator('#lateBanner button').click();
  await expect(page.locator('#late')).toBeInViewport();
  expect(await page.evaluate(() => document.querySelector('#late')!.getBoundingClientRect().top < document.querySelector('[data-shop="Batáty"]')!.getBoundingClientRect().top)).toBe(true);
  for (const x of await page.locator('#late [data-shop]').all()) await x.check();
  await openTab(page, 'plan');
  await expect(page.locator('#lateBanner')).toHaveCount(0);
});

test('v neděli připomene zamrazit maso, po nachystání sáčků už ne', async ({ page }) => {
  await on(page, '2027-01-03');
  await expect(page.locator('#prepCard')).toContainText('Maso na středu až neděli');
  await expect(page.locator('#prepCard')).toContainText('losos');
  await openTab(page, 'shop');
  await expect(page.locator('#freezeTip')).toContainText('do mrazáku');
  await page.evaluate(() => { const s = JSON.parse(localStorage['jidelnicek-v1']); s.meat = { '2027-01-04': true }; localStorage['jidelnicek-v1'] = JSON.stringify(s); });
  await page.reload();
  await expect(page.locator('#freezeTip')).toHaveCount(0);
  await openTab(page, 'plan');
  await expect(page.locator('#prepCard')).not.toContainText('Maso na středu až neděli');
});

test('plán na pásu sedí s cílem minut a svižné dny nejsou po sobě ani ve fitku', async ({ page }) => {
  for (const [day, goal] of [['2027-01-04', 50], ['2027-01-18', 150], ['2027-02-15', 300], ['2027-03-15', 450]] as const) {
    await on(page, day, '10', { profile: { planStart: '2027-01-04', gymDays: '4', trainerDays: '2' } });
    await openTab(page, 'gym');
    await page.locator('#beltPlan > summary').click();
    const rows = await page.locator('#beltPlan table').first().locator('tr').allInnerTexts();
    expect(rows).toHaveLength(7);
    const min = rows.reduce((a, r) => { const m = r.match(/(\d)× (\d+) min/); return a + (m ? +m[1] * +m[2] : 0); }, 0);
    const extra = rows.map((r, i) => /Střídavá|Svižná|Pyramida|Dlouhá|posílení/.test(r) ? i : -1).filter(i => i >= 0);
    expect(min + extra.length * 25).toBeGreaterThanOrEqual(goal);
    expect(extra).not.toContain(2); expect(extra).not.toContain(4);
    for (let i = 1; i < extra.length; i++) expect(extra[i] - extra[i - 1]).toBeGreaterThan(1);
  }
});

test('dnešní kousek na pásu radí, jak jít, a uloží se', async ({ page }) => {
  await on(page, '2027-01-04', '13');
  await openTab(page, 'gym');
  await expect(page.locator('#beltToday')).toContainText('1× 10 min pohodově');
  await page.locator('[data-beltstart="kus10"]').click();
  await expect(page.locator('#runner .cue')).toContainText('nejnižší rychlost');
  await page.reload();
  await expect(page.locator('[data-beltstart="kus10"]')).toContainText('Pokračovat');
  await page.locator('[data-beltstart="kus10"]').click();
  while (await page.locator('[data-run="skip"]').count()) await page.locator('[data-run="skip"]').click();
  await page.locator('[data-run="save"]').click();
  expect((await stored(page)).walks).toMatchObject([{ min: 10, kind: 'pas', belt: 'kus10' }]);
  await expect(page.locator('#beltToday')).toContainText('Dnes už máš 10 min');
});

test('Pás a posílení řekne, kdy pás zastavit', async ({ page }) => {
  await on(page, '2027-01-04', '13');
  await openTab(page, 'gym');
  await page.locator('#beltMore > summary').click();
  await page.locator('[data-beltstart="kombi"]').click();
  await page.locator('[data-run="skip"]').click();
  await expect(page.locator('#runner')).toContainText('Zastav pás a slez');
  await expect(page.locator('#runner .kmh')).toHaveCount(0);
});
