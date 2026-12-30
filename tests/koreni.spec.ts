import { test, expect, openApp, openTab } from './fixtures';

const at = (page: any, t: string) => page.clock.setFixedTime(new Date(`${t}+01:00`));

test('nákup ukáže koření z postupů, dá se odškrtnout i označit jako doma', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  const names = await page.locator('#spices [data-shop]').evaluateAll(a => a.map(x => (x as HTMLElement).dataset.shop));
  expect(names).toEqual(expect.arrayContaining(['Majoránka', 'Kari koření', 'Citron', 'Ocet', 'Oregano', 'Sladká paprika']));
  for (const n of names) await expect(page.locator(`[data-shop="${n}"]`)).toHaveCount(1); // nic není v nákupu dvakrát
  await expect(page.locator('#spices .shop-item', { hasText: 'Majoránka' }).first()).toContainText('Čočkové karbanátky');
  await page.locator('#spices summary').click();
  await page.locator('[data-shop="Majoránka"]').check();
  await expect(page.locator('#shopCount')).toContainText('1 /');
  await page.reload();
  await expect(page.locator('[data-shop="Majoránka"]')).toBeChecked();
  await page.locator('#spices summary').click();
  await page.locator('[data-home="Kari koření"]').click();
  await expect(page.locator('#spices [data-shop="Kari koření"]')).toHaveCount(0);
  const back = page.locator('.shop-item.home', { hasText: 'Kari koření' });
  await expect(back).toHaveCount(1);
  await back.locator('button').click();
  await expect(page.locator('#spices [data-shop="Kari koření"]')).toHaveCount(1);
});

test('každé koření z postupů má v nákupu svůj název a zelenina papriku nespustí', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const w = window as any, f = (s: string) => w.spicesFor([{ dish: 'x', items: [] }], () => [s]).map((x: any) => x.n);
    return [f('Přidej papriku a rajčata.'), f('Stehna okořeň (paprika, česnek, sůl).'), f('Dochuť octem.'), f('Přidej uzenou papriku.'), f('Počet porcí doctor.'),
      w.spicesFor([{ dish: 'x', items: [['Hořčice', 10]] }], () => ['Potři hořčicí.'])];
  });
  expect(r).toEqual([[], ['Česnek', 'Sladká paprika'], ['Ocet'], ['Uzená paprika'], [], []]);
});

test('maso na oběd vařený večer předem připomene rozmrazit o den dřív', async ({ page }) => {
  const prep = page.locator('#prepCard');
  for (const [day, meat] of [['2027-01-04', 'kuřecí prsa'], ['2027-01-06', 'vepřová panenka']]) {
    await at(page, `${day}T18:00:00`);
    await openApp(page);
    await expect(prep).toContainText('Maso na pozítří');
    await expect(prep).toContainText(meat);
  }
  await at(page, '2027-01-05T18:00:00');
  await openApp(page);
  await expect(prep).toContainText('Maso na zítra');
  await expect(prep).not.toContainText('Maso na pozítří');
});
