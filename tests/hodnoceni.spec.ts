import { test, expect, openApp, openTab } from './fixtures';

const at = (page: any, d: string) => page.clock.setFixedTime(new Date(`${d}T09:00:00+01:00`));

test('před startem se nic nehodnotí', async ({ page }) => {
  await at(page, '2026-12-28');
  await openApp(page);
  await openTab(page, 'weight');
  await expect(page.locator('#sumcard')).toContainText('Hodnotit začnu od 4. 1.');
  await expect(page.locator('#sumcard')).not.toContainText('tréninků');
  await expect(page.getByText('Počítat se začne od 4. 1.')).toBeVisible();
});

test('první den ukáže rozběhnutý týden bez výčitek a dřív než na start se nedá', async ({ page }) => {
  await at(page, '2027-01-04');
  await openApp(page);
  await openTab(page, 'weight');
  const c = page.locator('#sumcard');
  await expect(c).toContainText('4. 1.–10. 1. (probíhá)');
  await expect(c).toContainText('0/1');
  await expect(c).not.toContainText('0 z 2 tréninků');
  await expect(c).not.toContainText('Vody v průměru');
  await expect(c.locator('[data-sumnav="-1"]')).toBeDisabled();
});

test('po skončení týdne se tréninky i voda zhodnotí', async ({ page }) => {
  await at(page, '2027-01-11');
  await openApp(page);
  await openTab(page, 'weight');
  await expect(page.locator('#sumcard')).toContainText('4. 1.–10. 1.');
  await expect(page.locator('#sumcard')).toContainText('0 z 2 tréninků');
  await expect(page.locator('#sumcard')).toContainText('0/7');
});

test('nákup ukazuje stejné balení jako odkaz na Rohlík', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  const bad = await page.evaluate(() => [...document.querySelectorAll('.shop-item')].filter(r => !r.closest('#spices')).map(r => {
    const n = (r.querySelector('[data-shop]') as HTMLElement).dataset.shop!, x = (window as any).ROHLIK[n], f = (window as any).FOODS.find((y: any) => y.n === n);
    const q = r.querySelector('.q b')!.textContent!.match(/(\d+)×/)?.[1], rk = r.querySelector('.rk b')?.textContent!.match(/(\d+)×/)?.[1];
    return x && x.g && !f.pc && q !== rk ? `${n}: ${q} / ${rk}` : '';
  }).filter(Boolean));
  expect(bad).toEqual([]);
});

test('méně používaná tlačítka jsou schovaná pod Další', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('.planbar [data-gen]')).toBeHidden();
  await page.locator('.moreacts summary').click();
  await expect(page.locator('.planbar [data-gen]')).toBeVisible();
  await expect(page.locator('.planbar [data-pause]')).toBeVisible();
});
