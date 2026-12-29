import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, TODAY, allRecipes } from './fixtures';
import type { Page } from '@playwright/test';

const at = (page: Page, t: string) => page.clock.setFixedTime(new Date(`${TODAY}T${t}+01:00`));
async function recipe(page: Page, dish: string) {
  await openTab(page, 'recipes');
  await allRecipes(page);
  await page.locator(`[data-openrec="${dish}"]`).click();
  await expect(page.locator('#modal [data-ck="start"]')).toBeVisible();
}
const DISH = 'Pečená kuřecí stehna s batáty a brokolicí';
const step = (page: Page) => page.locator('#cook .ckstep');

test('recept jde projít krok za krokem od surovin do konce', async ({ page }) => {
  await openApp(page);
  await recipe(page, DISH);
  const steps = await page.locator('#modal > #modalBody > ol.steps > li').allInnerTexts();
  await page.locator('[data-ck="start"]').click();
  await expect(page.locator('#cook')).toContainText('Nachystej si suroviny');
  await expect(page.locator('#cook .rctable tr')).not.toHaveCount(0);
  for (const s of steps) { await page.locator('#cook [data-ck="next"]').click(); await expect(step(page)).toHaveText(s); }
  await page.locator('#cook [data-ck="end"]').click();
  await expect(page.locator('#modal')).toBeHidden();
  await openTab(page, 'plan');
  await expect(page.locator('[data-ckopen]')).toHaveCount(0);
});

test('minutka běží přes kroky, zavření i obnovení a pak zazvoní', async ({ page }) => {
  await openApp(page);
  await recipe(page, DISH);
  await page.locator('[data-ck="start"]').click();
  while (!(await page.locator('#cook [data-ck="go"]').count())) await page.locator('#cook [data-ck="next"]').click();
  const min = +(await page.locator('#cook [data-ck="go"]').first().getAttribute('data-min'))!;
  await page.locator('#cook [data-ck="go"]').first().click();
  await expect(page.locator('#cook .gwclock')).toHaveText(`${min}:00`);
  await at(page, '09:01:00');
  await expect(page.locator('#cook .gwclock')).toHaveText(`${min - 1}:00`);
  await page.locator('#cook [data-ck="back"]').click();
  await expect(page.locator('#cook .gwclock')).toHaveText(`${min - 1}:00`);
  await page.reload();
  await openTab(page, 'plan');
  await expect(page.locator('#ckBox')).toContainText('Máš rozvařeno');
  await at(page, '10:30:00');
  await expect(page.locator('#toast')).toContainText('Minutka je hotová');
  await expect(page.locator('#ckBox')).toContainText('Minutka je hotová');
  await page.locator('[data-ckopen]').click();
  await expect(page.locator('#cook .due')).toBeVisible();
  await page.locator('#cook [data-ck="more"]').click();
  await expect(page.locator('#cook .gwclock')).toHaveText('1:00');
  await page.locator('#cook [data-ck="off"]').click();
  await expect(page.locator('#cook .cktimer')).toHaveCount(0);
});

test('den staré vaření se už nenabízí a poškozený zápis nevadí', async ({ page }) => {
  await openApp(page);
  await recipe(page, DISH);
  await page.locator('[data-ck="start"]').click();
  await page.clock.setFixedTime(new Date('2027-01-07T09:00:00+01:00'));
  await page.reload();
  await openTab(page, 'plan');
  await expect(page.locator('#ckBox')).toBeEmpty();
  await page.evaluate(() => localStorage.setItem('jidelnicek-vareni', '{"steps":5'));
  await page.reload();
  await openTab(page, 'plan');
  await expect(page.locator('.meals')).toBeVisible();
});

test('časy v receptech: lhůta „do“ není minutka, rozmezí zvoní po kratším čase', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'profile'); // stačí vlastní recept
  await page.evaluate(() => {
    const k = 'jidelnicek-v1', d = JSON.parse(localStorage.getItem(k)!);
    d.myRecipes = [{ dish: 'Zkušební jídlo', meal: 'Oběd / večeře', items: [['Mrkev', 100]], steps: ['Vař 3–4 minuty, posledních 2 minuty přidej sůl.', 'Dej do lednice do 60 minut.', 'Peč 2 až 3 minuty na 200 °C.'] }];
    localStorage.setItem(k, JSON.stringify(d));
  });
  await page.reload();
  await recipe(page, 'Zkušební jídlo');
  await page.locator('[data-ck="start"]').click();
  const go = page.locator('#cook [data-ck="go"]'), next = page.locator('#cook [data-ck="next"]');
  await next.click(); await expect(go).toHaveText(['⏱ Spustit 3–4 min', '⏱ Spustit 1 min, pak přidat']);
  await next.click(); await expect(go).toHaveCount(0);
  await next.click(); await expect(go).toHaveText(['⏱ Spustit 2–3 min']);
});

for (const scheme of ['light', 'dark'] as const) test(`vaření na 320 px (${scheme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ colorScheme: scheme });
  await openApp(page);
  await recipe(page, 'Sous-vide vepřová panenka s čočkou a mrkví');
  await page.locator('[data-ck="start"]').click();
  const ok = async () => {
    expect(await page.locator('#modal').evaluate(d => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(1);
    expect(await page.locator('#cook button').evaluateAll(a => a.filter(b => b.getBoundingClientRect().height < 43.5).map(b => b.textContent))).toEqual([]);
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => v.id)).toEqual([]);
  };
  await ok();
  await page.locator('#cook [data-ck="next"]').click();
  await expect(page.locator('#cook')).toContainText('°C');
  await page.locator('#cook [data-ck="go"]').first().click(); await ok();
  await at(page, '20:00:00'); await expect(page.locator('#cook .due')).toBeVisible(); await ok();
});
