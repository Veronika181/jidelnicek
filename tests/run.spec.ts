import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';

const gym = async (page: Page, state = {}, day = '2027-04-05') => {
  await page.clock.install({ time: new Date(`${day}T09:00:00+02:00`) });
  await openApp(page, state);
  await page.clock.setSystemTime(new Date(`${day}T09:00:00+02:00`));
  await openTab(page, 'gym');
};
const runs = (step: number, n = 2) => Array.from({ length: n }, (_, i) => ({ id: step * 10 + i, date: '2027-04-02', min: 27, kind: 'beh', run: step }));
const act = (page: Page, a: string) => page.locator(`[data-run="${a}"]`);

test('před začátkem je plán sbalený a řekne, kdy začít', async ({ page }) => {
  await gym(page, { walks: [{ id: 1, date: '2027-03-30', min: 250, kind: 'ven' }] });
  await expect(page.locator('[data-runstart]')).toBeHidden();
  await page.locator('#run summary').first().click();
  await expect(page.locator('.ready')).toContainText('✅ Mám za sebou asi 12 týdnů');
  await expect(page.locator('.ready')).toContainText('✅ Za poslední 4 týdny');
  await expect(page.locator('#run')).toContainText('8× běh 30 vteřin, mezi tím chůze 2 min');
});

test('po dvou splněních nabídne další krok', async ({ page }) => {
  await gym(page, { walks: [...runs(1), ...runs(2, 1)] });
  await expect(page.locator('#run')).toContainText('Krok 2 z 12');
  await page.locator('[data-runlog]').click();
  await expect(page.locator('#run')).toContainText('Krok 3 z 12');
  expect((await stored(page)).walks.at(-1)).toMatchObject({ kind: 'beh', run: 2, date: '2027-04-05' });
});

test('odpočítávání střídá chůzi a běh, přežije zavření a uloží krok', async ({ page }) => {
  await gym(page, { walks: runs(1, 1) });
  await page.locator('[data-runstart]').click();
  await expect(page.locator('.phase')).toContainText('Rozehřátí');
  await act(page, 'skip').click();
  await expect(page.locator('.phase.run')).toContainText('Běh 1 z 8');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-runstart]')).toHaveText('▶ Pokračovat v běhu');
  await page.locator('[data-runstart]').click();
  for (let i = 0; i < 15; i++) await act(page, 'skip').click();
  await expect(page.locator('.phase')).toContainText('Zklidnění');
  await act(page, 'skip').click();
  await expect(page.locator('.phase')).toContainText('Hotovo');
  await act(page, 'save').click();
  expect((await stored(page)).walks.at(-1)).toMatchObject({ kind: 'beh', run: 1, min: 28 });
  await expect(page.locator('#run')).toContainText('Krok 2 z 12');
});

test('pauza zastaví čas a nedokončený běh se nepočítá jako krok', async ({ page }) => {
  await gym(page, { walks: runs(1, 1) });
  await page.locator('[data-runstart]').click();
  await act(page, 'skip').click();
  await act(page, 'pause').click();
  await expect(page.locator('.phase')).toContainText('Pozastaveno');
  const before = await page.locator('.runclock').textContent();
  await page.clock.fastForward(60000);
  await expect(page.locator('.runclock')).toHaveText(before!);
  const r = await new AxeBuilder({ page }).include('#modal').analyze();
  expect(r.violations.filter(v => ['serious', 'critical'].includes(v.impact ?? '')).map(v => v.id)).toEqual([]);
  await act(page, 'save').click();
  const last = (await stored(page)).walks.at(-1);
  expect(last.kind).toBe('beh');
  expect(last.run).toBeUndefined();
});

test('pás při práci: rada podle týdne a rychlý zápis', async ({ page }) => {
  await gym(page, {}, '2027-01-20'); // 3. týden
  await page.locator('#desk summary').click();
  await expect(page.locator('#desk')).toContainText('v pracovní den 2× 15 minut');
  await expect(page.locator('#desk table')).toContainText('3.–4. týden');
  await page.locator('[data-quickwalk="15"]').click();
  await page.locator('[data-quickwalk="10"]').click();
  await expect(page.locator('.walks')).toContainText('tenhle týden 25 min');
  await expect(page.locator('#desk')).toHaveAttribute('open', '');
  expect((await stored(page)).walks.map((w: any) => [w.kind, w.min])).toEqual([['pas', 15], ['pas', 10]]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
