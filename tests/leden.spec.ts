import { test, expect, openApp, openTab, allRecipes } from './fixtures';

const at = (page: any, t: string) => page.clock.setFixedTime(new Date(`${t}+01:00`));

test.describe('Večer připrav na zítra', () => {
  test('přes den je sbalené, večer se otevře samo', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('#prepCard')).not.toHaveAttribute('open', '');
    await at(page, '2027-01-06T18:00:00');
    await page.reload();
    await expect(page.locator('#prepCard')).toHaveAttribute('open', '');
    await expect(page.locator('#prepCard')).toContainText('Dnes večer připrav na zítra');
  });

  test('v úterý připomene maso na středu a oběd, v pondělí krabičky', async ({ page }) => {
    await at(page, '2027-01-05T18:00:00');
    await openApp(page);
    await expect(page.locator('#prepCard')).toContainText('kuřecí prsa');
    await expect(page.locator('#prepCard')).toContainText('rozmrazit do lednice');
    await expect(page.locator('#prepCard')).toContainText('kuřecí kari');
    await page.locator('[data-day="0"]').first().click();
    await expect(page.locator('#prepCard')).toContainText('Do krabiček');
    await expect(page.locator('#prepCard')).not.toContainText('Maso na zítra');
  });

  test('v neděli hledí na pondělí dalšího týdne, i po posledním týdnu', async ({ page }) => {
    for (const day of ['2027-01-10', '2027-01-31']) {
      await at(page, `${day}T18:00:00`);
      await openApp(page);
      await expect(page.locator('#prepCard')).toContainText('Maso na zítra');
    }
  });
});

test.describe('Kdy začít vařit v sous-vide', () => {
  const open = async (page: any, dish: string) => {
    await openTab(page, 'recipes'); await page.locator('#rsearch').fill(dish);
    await allRecipes(page);
    await page.locator(`[data-openrec="${dish}"]`).click();
  };
  test('spočítá časy podle večeře a tloušťky', async ({ page }) => {
    await openApp(page);
    await open(page, 'Sous-vide kuřecí prsa s bramborem a okurkovým salátem');
    await expect(page.locator('#svOut li')).toHaveText(['16:10 zapni ohřev vody', '16:40 vlož sáček', '17:20 začni s přílohou', '17:50 vyndej maso a dokonči ho']);
    await page.locator('#svThick').selectOption({ label: '4,5 cm' });
    await expect(page.locator('#svOut li').nth(1)).toHaveText('15:50 vlož sáček');
    await page.locator('#svEat').fill('01:00');
    await expect(page.locator('#svOut li').first()).toContainText('den předem');
    await page.locator('#svEat').fill('');
    await expect(page.locator('#svOut li')).toHaveCount(0);
  });
});

test.describe('Výrobky na Rohlíku', () => {
  test('každý odkaz patří známé potravině a vede na výrobek', async ({ page }) => {
    await openApp(page);
    const bad = await page.evaluate(() => {
      const w = window as any, known = new Set(w.FOODS.map((f: any) => f.n));
      return Object.entries<any>(w.ROHLIK).filter(([n, x]) => !known.has(n) || !/^https:\/\/www\.rohlik\.cz\/\d+-[a-z0-9-]+$/.test(x.url) || !x.name || !(x.g >= 0));
    });
    expect(bad).toEqual([]);
  });

  test('nákup vede na výrobek s počtem kusů, zbytek na hledání', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openApp(page);
    await openTab(page, 'shop');
    const row = page.locator('.shop-item', { has: page.locator('[data-shop="Hovězí mleté libové (syrové)"]') });
    await row.locator('[data-more]').click();
    await expect(row.locator('.rk')).toBeVisible();
    await expect(row.locator('.rk')).toContainText(/Na Rohlíku: \d× Dobré řeznictví/);
    await expect(row.locator('.qlinks a').first()).toHaveAttribute('href', /rohlik\.cz\/1476272-/);
    await expect(row.locator('.rk a')).toHaveAttribute('href', /rohlik\.cz\/hledat/);
    const other = page.locator('.shop-item', { has: page.locator('[data-shop="Jablko"]') });
    await expect(other.locator('.qlinks a').first()).toHaveAttribute('href', /rohlik\.cz\/hledat\?q=Jablko/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
