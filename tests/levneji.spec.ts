import { test, expect, openApp, openTab } from './fixtures';

test('sáčky na sous-vide se spočítají, odškrtnou a dají se označit jako doma', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  const row = page.locator('.shop-item', { has: page.locator('[data-shop="Vakuovací sáčky"]') });
  await expect(row).toContainText('10 ks');
  await page.locator('[data-husmeals="lunch"]').click();
  await expect(row).toContainText('10 ks');
  await page.locator('[data-hussize="1.25"]').click();
  await page.locator('[data-shop="Vakuovací sáčky"]').check();
  await expect(page.locator('#shopCount')).toContainText('1 /');
  await page.reload();
  await expect(page.locator('[data-shop="Vakuovací sáčky"]')).toBeChecked();
  await page.locator('#shopAll').click();
  await expect(page.locator('#shopCount')).toContainText('0 /');
  await page.locator('#shopAll').click();
  for (const x of await page.locator('#late [data-shop]').all()) await x.check();
  const c = (await page.locator('#shopCount').innerText()).match(/(\d+)\s*\/\s*(\d+)/)!;
  expect(c[1]).toBe(c[2]);
  await page.locator('[data-home="Vakuovací sáčky"]').click();
  await page.reload();
  await expect(page.locator('[data-shop="Vakuovací sáčky"]')).toHaveCount(0);
  await expect(page.locator('.shop-item.home', { hasText: 'Vakuovací sáčky' })).toBeVisible();
});

test('nákup ukáže, kolik zbyde na příště, a levnější náhradu', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  await expect(page.locator('#shopPrice')).toContainText('zbyde na příště');
  const box = page.locator('#saleBox');
  if (!(await box.evaluate(e => (e as HTMLDetailsElement).open))) await box.locator('summary').click();
  await expect(box).toContainText('Levněji:');
});
