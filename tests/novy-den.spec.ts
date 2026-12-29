import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, stored, profile, TODAY, allRecipes } from './fixtures';

/** Telefon přes noc: appka zůstane otevřená, ráno se jen znovu ukáže. */
const wake = async (page: Page, date = '2027-01-07') => {
  await page.clock.setFixedTime(new Date(`${date}T07:00:00+01:00`));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
};
const wide = (page: Page) => page.addStyleTag({ content: '* { font-family: Verdana, "DejaVu Sans", sans-serif !important; }' });

test('ráno ukáže dnešek a jídlo se zapíše k dnešku', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#view')).toContainText(/středa 6\. 1\. · dnes/i);
  await wake(page);
  await expect(page.locator('#view')).toContainText(/čtvrtek 7\. 1\. · dnes/i);
  await page.getByRole('button', { name: 'Snědla jsem', exact: true }).first().click();
  const eaten = (await stored(page)).eaten;
  expect(eaten['2027-01-07']).toBeTruthy(); expect(eaten[TODAY]).toBeFalsy();
});

test('v neděli na pondělí přejde i na další týden', async ({ page }) => {
  await openApp(page);
  await wake(page, '2027-01-11');
  await expect(page.locator('#weekSel')).toHaveValue('1');
  await expect(page.locator('#view')).toContainText(/pondělí 11\. 1\. · dnes/i);
});

test('stejný den nechá rozkliknutý jiný den na pokoji', async ({ page }) => {
  await openApp(page);
  await page.locator('[data-day="5"]').first().click();
  await wake(page, TODAY);
  await expect(page.locator('#view')).toContainText(/sobota 9\. 1\./i);
});

test('rozepsaný trénink zůstane, den se posune až při přepnutí', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'gym'); await page.locator('[data-gymsel="A"]').click();
  await page.locator('[data-grep="0.0"]').fill('12');
  await wake(page);
  await expect(page.locator('[data-grep="0.0"]')).toHaveValue('12'); await expect(page.locator('#gdate')).toHaveValue(TODAY);
  await openTab(page, 'plan');
  await expect(page.locator('#view')).toContainText(/čtvrtek 7\. 1\. · dnes/i);
});

test('nákup na jiný týden se ráno nepřepne', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop'); await page.locator('#weekSel').selectOption('2');
  await wake(page);
  await expect(page.locator('#weekSel')).toHaveValue('2');
});

test('otevřené okno počká, den se posune po zavření', async ({ page }) => {
  await openApp(page);
  await page.locator('.moreacts summary').click(); await page.locator('[data-season]').click();
  await wake(page);
  await expect(page.locator('#season')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#view')).toContainText(/čtvrtek 7\. 1\. · dnes/i);
});

test('odznak za BMI jen tomu, kdo byl na začátku nad hranicí', async ({ page }) => {
  // 90 kg a 170 cm je BMI 31: pod 35 byla už na začátku
  await openApp(page, { weights: [{ date: '2027-01-04', kg: 90 }] });
  await openTab(page, 'weight');
  expect((await stored(page)).badges.bmi35).toBeUndefined();
  await expect(page.locator('#view')).not.toContainText('BMI pod 35');
  await page.evaluate(([k, p]) => localStorage.setItem(k as string, JSON.stringify({ profile: { ...(p as object), weight: '104' }, weights: [{ date: '2027-01-04', kg: 104 }, { date: '2027-01-06', kg: 101 }] })), ['jidelnicek-v1', profile] as const);
  await page.reload(); await openTab(page, 'weight');
  expect((await stored(page)).badges.bmi35).toBe(TODAY);
});

for (const width of [320, 360]) test(`recepty a roční období se se širším písmem vejdou na ${width} px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 700 });
  await openApp(page); await wide(page);
  const over = () => page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth);
  await page.locator('.moreacts summary').click(); await page.locator('[data-season]').click(); expect(await over(), 'období').toBeLessThanOrEqual(0); await page.keyboard.press('Escape');
  await openTab(page, 'recipes');
  await allRecipes(page);
  // všechny recepty najednou: otevírat je klepnutím by trvalo minuty
  const bad = await page.evaluate(() => {
    const m = document.querySelector('#modal') as HTMLDialogElement, out: string[] = [];
    for (const n of [...document.querySelectorAll<HTMLElement>('[data-openrec]')].map(b => b.dataset.openrec!)) {
      document.querySelector<HTMLElement>(`[data-openrec="${n}"]`)!.click();
      if (m.scrollWidth > m.clientWidth) out.push(`${n} +${m.scrollWidth - m.clientWidth}`);
      m.close();
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('vpravo nahoře není mezera po skrytém výběru týdne', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openApp(page); await openTab(page, 'weight');
  const r = await page.locator('#saveChip').boundingBox();
  expect(390 - r!.x - r!.width).toBeLessThan(20);
});

test('fitko se se širším písmem vejde na každou šířku telefonu', async ({ page }) => {
  await openApp(page); await wide(page); await openTab(page, 'gym');
  for (const width of [320, 345, 360, 375, 393, 414, 430]) {
    await page.setViewportSize({ width, height: 700 });
    for (const s of ['A', 'D']) {
      await page.locator(`[data-gymsel="${s}"]`).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width} ${s}`).toBeLessThanOrEqual(0);
    }
  }
});

test('běh jde zapsat, i když na pozadí běží odpočet na pásu', async ({ page }) => {
  await openApp(page); await openTab(page, 'gym');
  await page.locator('[data-beltstart]').first().click(); await page.keyboard.press('Escape');
  await page.locator('#run summary').first().click(); await page.locator('[data-runlog]').click();
  expect((await stored(page)).walks).toEqual([expect.objectContaining({ kind: 'beh', run: 1 })]);
});
