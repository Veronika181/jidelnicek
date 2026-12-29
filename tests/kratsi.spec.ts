import { test, expect, openApp, openTab, stored, profile, allRecipes } from './fixtures';

const plan = { ...profile, gymDays: '4', trainerDays: '2' };
const on = async (page: any, day: string, extra = {}) => { await page.clock.setFixedTime(new Date(`${day}T10:00:00+01:00`)); await openApp(page, { profile: plan, ...extra }); };

test('recepty se ukazují po třiceti, hledání jde přes všechny', async ({ page }) => {
  await openApp(page); await openTab(page, 'recipes');
  const rec = page.locator('[data-openrec]'), total = parseInt(await page.locator('#rcount').innerText());
  await expect(rec).toHaveCount(30);
  await page.locator('#rmore').click();
  await expect(rec).toHaveCount(60);
  await allRecipes(page);
  await expect(rec).toHaveCount(total);
  const last = (await rec.last().getAttribute('data-openrec'))!;
  await page.locator('#rsearch').fill(last);
  await expect(page.locator(`[data-openrec="${last}"]`)).toBeVisible();
  await expect(page.locator('#rmore')).toBeHidden();
  await page.locator('#rsearch').fill('');
  await expect(rec).toHaveCount(30);
});

test('mimo den cvičení je trénink sbalený, jde otevřít i zapsat', async ({ page }) => {
  await on(page, '2027-01-07'); await openTab(page, 'gym');
  await expect(page.locator('#todayGym')).toContainText('Další je v pátek');
  await expect(page.locator('[data-gymsave]')).toHaveCount(0);
  await page.locator('[data-quickwalk="10"]').click();
  await page.locator('[data-mday="6"]').click();
  await page.locator('[data-gymopen]').click();
  await page.locator('[data-gkg="0"]').fill('20');
  await page.locator('[data-gymsave]').click();
  expect((await stored(page)).workouts).toHaveLength(1);
  await expect(page.locator('#todayGym')).toContainText('Dnes máš odcvičeno');
});

test('v den cvičení je trénink rozbalený', async ({ page }) => {
  await on(page, '2027-01-08'); await openTab(page, 'gym');
  await expect(page.locator('[data-gymsave]')).toBeVisible();
  await expect(page.locator('[data-gymopen]')).toHaveCount(0);
});

test('hledání otevře i sbalený trénink a koření', async ({ page }) => {
  await on(page, '2027-01-07');
  await page.locator('#findBtn').click(); await page.locator('#aq').fill('bolest koleno'); await page.locator('#afound [data-af]').first().click();
  await expect(page.locator('#pain')).toBeInViewport();
  await page.locator('#findBtn').click(); await page.locator('#aq').fill('dochucení'); await page.locator('#afound [data-af]').first().click();
  await expect(page.locator('#spices')).toHaveAttribute('open', '');
});

test('koření je sbalené s počtem a po odškrtnutí zůstane otevřené', async ({ page }) => {
  await openApp(page); await openTab(page, 'shop');
  const sp = page.locator('#spices'), n = await sp.locator('[data-shop]').count();
  await expect(sp).not.toHaveAttribute('open', '');
  await expect(page.locator('#spLeft')).toHaveText(`(${n})`);
  await sp.locator('summary').click();
  await sp.locator('[data-shop]').first().check();
  await expect(page.locator('#spLeft')).toHaveText(`(${n - 1})`);
  await sp.locator('[data-home]').last().click();
  await expect(sp).toHaveAttribute('open', '');
});

test('otevřené téma lekcí zůstane otevřené i po přečtení', async ({ page }) => {
  await openApp(page); await openTab(page, 'learn');
  await page.locator('[data-ltopic="hlava"] summary').click();
  await page.locator('[data-ltopic="hlava"] [data-lesson]').first().click();
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('[data-ltopic="hlava"]')).toHaveAttribute('open', '');
});
