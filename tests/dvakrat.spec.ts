import { test, expect, openApp, openTab, stored } from './fixtures';

const noPrint = (page: any) => page.addInitScript(() => { window.print = () => {}; });
const row = (page: any, n: string) => page.locator('.shop-item', { has: page.locator(`[data-shop="${n}"]`) });

test('čerstvá zelenina na konec týdne je v dokupu a celkem je to stejně', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  await expect(page.locator('#late')).toContainText('do čtvrtka 7. 1.');
  const packs = async (n: string) => +(await row(page, n).locator('.q b').innerText()).match(/\d+/)![0];
  const names = await page.locator('#late [data-shop]').evaluateAll(a => a.map(x => (x as HTMLElement).dataset.shop!.replace('|2', '')));
  expect(names).toEqual(expect.arrayContaining(['Rajčata', 'Brokolice', 'Okurka salátová']));
  expect(names).not.toContain('Mrkev');
  const price = await page.locator('#shopPrice').innerText(), split: Record<string, number> = {};
  for (const n of names) split[n] = (await row(page, n).count() ? await packs(n) : 0) + await packs(n + '|2');
  await page.locator('#late [data-oneshop]').click();
  await expect(page.locator('#late')).toHaveCount(0);
  for (const n of names) expect(await packs(n), n).toBe(split[n]);
  expect(await page.locator('#shopPrice').innerText()).toBe(price);
  await page.reload();
  await expect(page.locator('#late')).toHaveCount(0);
  await page.locator('[data-oneshop]').click();
  await expect(page.locator('#late')).toHaveCount(1);
});

test('první nákup a dokup se odškrtávají zvlášť', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'shop');
  await page.locator('[data-shop="Rajčata"]').check();
  await expect(page.locator('[data-shop="Rajčata|2"]')).not.toBeChecked();
  await page.locator('[data-shop="Rajčata|2"]').check();
  await expect(page.locator('#shopCount')).toContainText('2 /');
  expect((await stored(page)).shop[0]).toEqual({ 'Rajčata': true, 'Rajčata|2': true });
  await page.locator('#shopAll').click();
  await page.locator('#shopAll').click();
  await expect(page.locator('[data-shop]:not(:checked):not([data-shop$="|2"])')).toHaveCount(0);
  await expect(page.locator('#late [data-shop]:checked')).toHaveCount(0);
  for (const x of await page.locator('#late [data-shop]').all()) await x.check();
  const c = (await page.locator('#shopCount').innerText()).match(/(\d+)\s*\/\s*(\d+)/)!;
  expect(c[1]).toBe(c[2]);
  await page.locator('#late [data-home="Rajčata"]').click();
  await expect(page.locator('[data-shop^="Rajčata|"], [data-shop="Rajčata"]')).toHaveCount(0);
});

test('list co kdy uvařit má všechny dny a maso vyndá večer před vařením', async ({ page }) => {
  await noPrint(page);
  await openApp(page);
  await page.locator('.moreacts summary').click();
  await page.locator('[data-cookprint]').click();
  const day = (i: number) => page.locator('#report .cp section').nth(i);
  await expect(page.locator('#report .cp section')).toHaveCount(8);
  await expect(day(0)).toContainText('Neděle předem 3. 1.');
  await expect(day(0)).toContainText('boloňskou');
  await expect(day(1)).toContainText('Z mrazáku do lednice: kuřecí prsa');
  await expect(day(1)).not.toContainText('Sous-vide'); // pečená stehna
  await expect(day(2)).toContainText('kuřecí kari');
  await expect(day(3)).toContainText('Z mrazáku do lednice: vepřová panenka');
  await expect(day(4)).toContainText('Dokup:');
  await expect(day(5)).toContainText('kopr');
  await expect(day(7)).toContainText('Na oběd: Sous-vide losos');
  await expect(page.locator('#report .cp-n').first()).toContainText('Do mrazáku:');
});

test('list co kdy uvařit se vejde na jednu stranu a každé jídlo je v něm jednou', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'PDF umí jen Chromium');
  await noPrint(page);
  await openApp(page, { profile: { weight: '90', height: '170', age: '35', goal: '75', act: 1.3, deficit: 600, prot: 1.7, fatPct: 30, planStart: '2027-01-04', husMeals: 'all', gymDays: '2,4', walkDays: '0', weighDay: '0' } });
  for (const w of ['0', '1', '2', '3']) {
    await page.locator('.top select').first().selectOption(w);
    await page.evaluate(() => (document.querySelector('[data-cookprint]') as HTMLElement).click());
    const pdf = (await page.pdf({ format: 'A4', landscape: true, preferCSSPageSize: true })).toString('latin1');
    expect((pdf.match(/\/Type\s*\/Page[^s]/g) || []).length, `týden ${w}`).toBe(1);
    const d = await page.locator('#report .cp b').allInnerTexts();
    const dishes = d.filter(x => /^(Večer|Na oběd):/.test(x)).map(x => x.replace(/^[^:]+: /, ''));
    expect(dishes.length, `týden ${w}`).toBeGreaterThanOrEqual(8);
    await expect(page.locator('#report')).not.toContainText('undefined');
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  }
});

test('se sáčky z mrazáku se oběd vaří až v den jídla', async ({ page }) => {
  await noPrint(page);
  await openApp(page, { meat: { '2027-01-04': true } });
  await page.evaluate(() => (document.querySelector('[data-cookprint]') as HTMLElement).click());
  await expect(page.locator('#report .cp section').nth(2)).toContainText('Z mrazáku do lednice: kuřecí prsa');
  await expect(page.locator('#report .cp section').nth(3)).toContainText('Na oběd: Sous-vide kuřecí kari');
});

test('u cvičení doma je seznam drobností, co dokoupit', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'gym');
  await page.locator('[data-gymsel="D"]').click();
  await page.locator('#gear summary').click();
  await expect(page.locator('#gear li')).toHaveCount(7);
  await expect(page.locator('#gear')).toContainText('Neutrácej za');
});
