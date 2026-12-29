import { test, expect, openApp, openTab, stored, profile, TODAY } from './fixtures';
import type { Page } from '@playwright/test';

const home = async (page: Page, data: Record<string, unknown> = {}) => {
  await openApp(page, data); await openTab(page, 'gym');
  if (await page.locator('[data-gymopen]').count()) await page.locator('[data-gymopen]').click();
  await page.locator('[data-gymsel="D"]').click();
};
const pick = (page: Page, id: string) => page.locator(`[data-homekey="${id}"]`).click();
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test.describe('Tréninky doma', () => {
  test('každý trénink má jen cviky, které jdou doma, s návodem', async ({ page }) => {
    await openApp(page);
    const bad = await page.evaluate(() => {
      const w = window as any;
      return w.HOME_PLANS.flatMap((h: any) => (h.ex || []).filter((n: string) => !w.GYM_HOME.includes(n) || !w.GYM_HOWTO[n] || !w.GYM_INFO[n]).map((n: string) => `${h.name}: ${n}`));
    });
    expect(bad).toEqual([]);
  });

  test('trénink se uloží pod svým názvem, nepočítá se do fitka a jde i průvodcem', async ({ page }) => {
    await home(page);
    await pick(page, 'D2');
    await expect(page.locator('.gx')).toHaveCount(6);
    await expect(page.locator('[data-gkg]')).toHaveCount(1); // jen lýtka, tam se váha přidat dá
    await page.locator('[data-grep="0.0"]').fill('15');
    await page.locator('#todayGym [data-gymsave]').click();
    const w = (await stored(page)).workouts;
    expect(w).toMatchObject([{ plan: 'D', note: 'Nohy a zadek', date: TODAY }]);
    await expect(page.locator('.hero .big')).toContainText('0 / 2 tréninky');
    await expect(page.locator('[data-homekey="D2"]')).toContainText('✓ 1×');
  });

  test('rychlých 10 minut má 2 série a krátkou pauzu, rozdělaný trénink přežije zavření', async ({ page }) => {
    await home(page);
    await pick(page, 'D5');
    await expect(page.locator('[data-grep^="0."]')).toHaveCount(2);
    await page.locator('#todayGym [data-gwstart]:not([data-short])').click();
    await page.locator('[data-gw="done"]').click();
    await expect(page.locator('.gwclock')).toHaveText('0:20');
    await page.reload();
    await expect(page.locator('#todayGym [data-gwstart]:not([data-short])')).toContainText('Pokračovat: Doma: Rychlých 10 minut');
    await page.locator('#todayGym [data-gwstart]:not([data-short])').click();
    for (let i = 0; i < 5; i++) {
      while (await page.locator('[data-gw="done"]').count()) await page.locator('[data-gw="done"]').click();
      await page.locator(`[data-gw="${i < 4 ? 'next' : 'save'}"]`).click();
    }
    const w = (await stored(page)).workouts;
    expect(w).toHaveLength(1);
    expect(w[0]).toMatchObject({ plan: 'D', note: 'Rychlých 10 minut' });
    expect(w[0].ex.map((x: any) => x.reps.length)).toEqual([2, 2, 2, 2, 2]);
  });

  test('vyměněný cvik změní jen vybraný trénink', async ({ page }) => {
    await home(page);
    await pick(page, 'D3');
    await page.locator('[data-gswap="0"]').click();
    await page.locator('[data-pick="Bird dog na čtyřech"]').click();
    await expect(page.locator('.gx').first()).toContainText('Bird dog');
    await pick(page, 'D');
    await expect(page.locator('.gx').first()).toContainText('Dřep s gumou');
    expect((await stored(page)).train.D3[0]).toBe('Bird dog na čtyřech');
  });

  test('kolem fitka poradí lehký trénink, jinak ten nejdéle vynechaný', async ({ page }) => {
    await home(page, { profile: { ...profile, gymDays: '3' } }); // zítra fitko
    await expect(page.locator('#homeTip')).toContainText('Břicho a střed těla');
    await page.evaluate(() => { const k = 'jidelnicek-v1', s = JSON.parse(localStorage.getItem(k)!); s.profile.gymDays = ''; s.workouts = [{ date: '2027-01-02', plan: 'D', ex: [{ n: 'Mrtvý brouk', kg: 0, reps: [10] }] }]; localStorage.setItem(k, JSON.stringify(s)); });
    await page.reload();
    await page.locator('[data-gymsel="D"]').click();
    await expect(page.locator('#homeTip')).toContainText('Nohy a zadek');
  });
});

test.describe('Tréninky na pásu', () => {
  test('rozpisy dávají smysl a doporučené tréninky existují', async ({ page }) => {
    await openApp(page);
    const r = await page.evaluate(() => {
      const w = window as any, ids = w.BELT_PLANS.map((b: any) => b.id);
      return { min: w.BELT_PLANS.map((b: any) => b.parts.reduce((a: number, p: any) => a + p[1], 0)), missing: w.BELT_WEEKS.flatMap((x: any) => x.mix.flat()).filter((i: string) => !ids.includes(i)),
        fast: w.BELT_PLANS.flatMap((b: any) => b.parts.map((p: any) => Math.max(...p[3].split('–').map((v: string) => +v.replace(',', '.'))))) };
    });
    expect(r.min).toEqual([10, 30, 25, 30, 28, 45, 28]);
    expect(r.missing).toEqual([]);
    expect(Math.max(...r.fast)).toBeLessThanOrEqual(4.5);
  });

  test('odpočítávání ukáže rychlost, přežije zavření a zapíše chůzi', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'gym');
    await expect(page.locator('#belt .vid.now')).toHaveCount(0);
    await page.locator('#beltMore > summary').click();
    await page.locator('[data-beltstart="stridava"]').click();
    await expect(page.locator('#runner')).toContainText('2,5 km/h');
    await page.locator('[data-run="skip"]').click();
    await expect(page.locator('#runner .phase')).toContainText('Svižně 1 z 5');
    await page.reload();
    await expect(page.locator('[data-beltstart="stridava"]')).toContainText('Pokračovat');
    await expect(page.locator('[data-beltstart="jidlo"]')).toBeDisabled();
    await page.locator('#run summary').first().click();
    await expect(page.locator('[data-runstart]')).toBeDisabled();
    await page.locator('[data-beltstart="stridava"]').click();
    while (await page.locator('[data-run="skip"]').count()) await page.locator('[data-run="skip"]').click();
    await page.locator('[data-run="save"]').click();
    expect((await stored(page)).walks).toMatchObject([{ min: 25, kind: 'pas', belt: 'stridava', date: TODAY }]);
    await expect(page.locator('.walks .wlist').first()).toContainText('Na pásu, střídavá chůze');
    await expect(page.locator('#belt')).toContainText('✓ 1×');
  });

  test('předčasný konec uloží minuty, ale trénink nepočítá', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'gym');
    await page.locator('#beltMore > summary').click();
    await page.locator('[data-beltstart="svizna"]').click();
    await page.locator('[data-run="skip"]').click();
    await page.locator('[data-run="save"]').click();
    const w = (await stored(page)).walks;
    expect(w).toMatchObject([{ min: 5, kind: 'pas' }]);
    expect(w[0].belt).toBeUndefined();
  });

  test('doporučení se mění podle týdne a nic nepřetéká na úzkém telefonu', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.clock.setFixedTime(new Date('2027-02-17T09:00:00+01:00')); // 7. týden
    await openApp(page);
    await openTab(page, 'gym');
    await expect(page.locator('#belt .vid.now')).toHaveCount(2);
    for (const id of ['beltPlan', 'beltHow', 'beltMore']) await page.locator(`#${id} > summary`).click();
    await noOverflow(page);
    await page.locator('[data-gymsel="D"]').click();
    for (const id of ['D', 'D2', 'D3', 'D4', 'D5']) { await pick(page, id); await noOverflow(page); }
  });
});
