import { test, expect, openApp, stored, TODAY } from './fixtures';

const chip = (name: string) => `[data-quickx][aria-label^="Přidat: ${name},"]`;

test.describe('Rychlé přidání drobností', () => {
  test('jedno klepnutí zapíše dnešek, přičte kalorie a jde vrátit', async ({ page }) => {
    await openApp(page);
    await page.locator(chip('Lžíce oleje')).click();
    await page.locator(chip('Lžíce oleje')).click();
    await expect(page.locator('.xlist li')).toHaveCount(2);
    const x = (await stored(page)).ate[TODAY].x;
    expect(x.map((e: any) => [e.name, e.items])).toEqual([['Lžíce oleje', [['Olivový olej', 10]]], ['Lžíce oleje', [['Olivový olej', 10]]]]);
    await page.locator('#toast button').click();
    await expect(page.locator('.xlist li')).toHaveCount(1);
  });

  test('každá drobnost používá známou potravinu a má rozumné kalorie', async ({ page }) => {
    await openApp(page);
    const kcal = await page.locator('[data-quickx] small').allTextContents();
    expect(kcal).toHaveLength(10);
    for (const k of kcal) { expect(Number(k)).toBeGreaterThan(20); expect(Number(k)).toBeLessThan(250); }
  });

  test('nabídne 3 poslední vlastní věci navíc bez opakování', async ({ page }) => {
    const e = (name: string, kcal: number) => ({ name, items: [], kcal });
    await openApp(page, { ate: { '2027-01-04': { x: [e('Sušenka', 90), e('Rohlík', 130)] }, '2027-01-05': { x: [e('Sušenka', 95), e('Tvarohový dezert', 160), e('Kafe s mlékem', 47), e('<b>Koláč</b>', 300)] } } });
    await expect(page.locator('[data-quickx]')).toHaveCount(13);
    const first = await page.locator('[data-quickx]').evaluateAll(b => b.slice(0, 3).map(x => x.textContent!.trim()));
    expect(first).toEqual(['<b>Koláč</b> 300', 'Tvarohový dezert 160', 'Sušenka 95']);
    await page.locator(chip('Sušenka')).click();
    expect((await stored(page)).ate[TODAY].x[0]).toEqual(e('Sušenka', 95));
  });

  test('na úzkém telefonu nepřetéká', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openApp(page);
    await expect(page.locator('.extra .quickx')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
