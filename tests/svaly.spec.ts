import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab } from './fixtures';
import type { Page } from '@playwright/test';

const open = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'learn'); await page.locator('[data-lpart="muscles"]').click(); };

test('každá partie má platné cviky a každý cvik z nabídky patří k nějaké partii', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const w = window as any, used = new Set(w.MUSCLES.flatMap((m: any) => m.ex));
    return { unknown: [...used].filter((n: any) => !w.GYM_INFO[n] || !w.GYM_HOWTO[n]), missing: Object.keys(w.GYM_BODY).filter(n => !used.has(n)),
      quiz: w.MUSCLE_QUIZ.q.filter((q: any) => new Set(q[1]).size !== 3 || !q[2]).length };
  });
  expect(r).toEqual({ unknown: [], missing: [], quiz: 0 });
});

test('obrázek ukáže, co se za týden procvičilo, a sval otevře kartu s cviky', async ({ page }) => {
  await open(page, { workouts: [
    { date: '2027-01-05', plan: 'A', ex: [{ n: 'Leg press', kg: 40, reps: [15] }] },
    { date: '2026-12-20', plan: 'A', ex: [{ n: 'Výpony na lýtka', kg: 0, reps: [15] }] }] });
  await expect(page.locator('.mbody .mu')).toHaveCount(13);
  await expect(page.locator('.mbody .mu.on')).toHaveCount(3); // stehna vpředu, vnitřní, zadek
  await expect(page.locator('.llist [data-muscle="lytka"]')).not.toContainText('✓');
  await page.locator('svg [data-muscle="bricho"]').click();
  await expect(page.locator('#learn h2')).toHaveText('Břicho a střed těla');
  await expect(page.locator('#learn')).toContainText('Častá chyba');
  await expect(page.locator('.mex')).toHaveCount(7);
  await expect(page.locator('#learn .mu.on')).toHaveCount(1);
});

test('kvíz o svalech se počítá zvlášť a ne do zkoušky', async ({ page }) => {
  await open(page);
  await page.locator('[data-squiz="svaly"]').click();
  await page.locator('[data-sans="0"]').click();
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('[data-squiz="svaly"]')).toContainText('(1 / 18)');
  await page.locator('[data-lpart="study"]').click();
  await expect(page.locator('#view')).toContainText('Umíš 0 z 398 otázek');
});

test('na 320 px nic nepřetéká a karta je přístupná', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, { theme: 'light' });
  await page.addStyleTag({ content: '* { font-family: Verdana, "DejaVu Sans", sans-serif !important; }' });
  for (const p of ['lessons', 'study', 'muscles']) {
    await page.locator(`[data-lpart="${p}"]`).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), p).toBeLessThanOrEqual(0);
  }
  await page.locator('.llist [data-muscle="ramena"]').click();
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).include('#modal').withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
});
