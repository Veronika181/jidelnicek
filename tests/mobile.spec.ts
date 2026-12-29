import { test, expect, openApp, openTab, profile, stored, TODAY, allRecipes } from './fixtures';

const narrow = { width: 390, height: 780 };

test.describe('Úzká obrazovka', () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize(narrow); });

  test('nákup: krátký řádek, podrobnosti po klepnutí a nic se nezaškrtne', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'shop');
    const row = page.locator('.shop-item', { has: page.locator('[data-shop="Vejce"]') });
    await expect(row.locator('.qlinks').first()).toBeHidden();
    expect((await row.boundingBox())!.height).toBeLessThan(60);
    await row.locator('.more').click();
    await expect(row.locator('.qlinks').first()).toBeVisible();
    await expect(row.locator('input')).not.toBeChecked();
    await expect(page.locator('#saleBox .saleitem').first()).toBeHidden();
    await page.locator('#saleBox summary').click();
    await expect(page.locator('#saleBox .saleitem').first()).toBeVisible();
  });

  test('jídla: celé názvy surovin, úprava gramů po rozkliknutí', async ({ page }) => {
    await openApp(page);
    const meal = page.locator('.meal').nth(2);
    await expect(meal.locator('.ingr li').first()).toBeVisible();
    await expect(meal.locator('.items')).toBeHidden();
    await meal.getByRole('button', { name: 'Upravit' }).click();
    await expect(meal.locator('.items')).toBeVisible();
    await expect(meal.locator('.ingr')).toBeHidden();
    await meal.locator('[data-step$=".10"]').first().click();
    await expect(meal.locator('.items')).toBeVisible();
    expect(Object.keys((await stored(page)).plans)).toHaveLength(1);
  });

  test('nic nepřetéká do strany a výběr týdne je čitelný', async ({ page }) => {
    await openApp(page, { eaten: { [TODAY]: { 0: 1 } } });
    for (const tab of ['plan', 'shop', 'weight', 'recipes', 'gym', 'learn', 'profile']) {
      await openTab(page, tab as any);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), tab).toBeLessThanOrEqual(0);
    }
    expect(await page.locator('#weekSel').evaluate(e => getComputedStyle(e).appearance || (getComputedStyle(e) as any).webkitAppearance)).toBe('none');
  });
});

test('snědené jídlo se sbalí a jde zase ukázat', async ({ page }) => {
  await openApp(page, { profile });
  const meal = page.locator('.meal').first();
  const full = (await meal.boundingBox())!.height;
  await meal.locator('[data-eat]').click();
  await expect(meal.locator('.items')).toBeHidden();
  await expect(meal.locator('.ingr')).toBeHidden();
  expect((await meal.boundingBox())!.height).toBeLessThan(full);
  await meal.getByRole('button', { name: 'Ukázat' }).click();
  await expect(meal.locator('.items')).toBeVisible();
});

test('každý recept má obrázek', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'recipes');
  const pics = await page.locator('.rec .recpic').allTextContents();
  expect(pics).toHaveLength(await page.locator('.rec').count());
  expect(pics).not.toContain('🍽️');
});

test('recept ukáže gramy pro mě, manžela i do hrnce', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openApp(page);
  await openTab(page, 'recipes');
  await allRecipes(page);
  await page.locator('[data-openrec="Kuřecí noky se špenátem"]').click();
  const row = page.locator('.rctable tr', { hasText: 'Bramborové noky' });
  await expect(row.locator('td.k')).toHaveCount(3);
  for (const [i, g] of ['150 g', '225 g', '375 g'].entries()) {
    await expect(row.locator('td.k').nth(i)).toBeVisible();
    await expect(row.locator('td.k').nth(i)).toContainText(g);
  }
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
});

test('na nejužším telefonu nepřetéká žádná záložka', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openApp(page, { profile: { ...profile, gymDays: '2,4', trainerDays: '2', walkDays: '0' } });
  // Široké písmo: telefony ani Linux v CI nemají Segoe UI a text je tam širší než na Windows.
  await page.addStyleTag({ content: '* { font-family: Verdana, "DejaVu Sans", sans-serif !important; }' });
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const t of ['plan', 'shop', 'weight', 'recipes', 'gym', 'learn', 'profile']) {
    await openTab(page, t);
    expect(await over(), t).toBeLessThanOrEqual(0);
    if (t === 'gym') for (const s of ['A', 'T', 'D']) {
      await page.locator(`[data-gymsel="${s}"]`).click();
      expect(await over(), `gym ${s}`).toBeLessThanOrEqual(0);
    }
  }
});
