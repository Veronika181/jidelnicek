import { test, expect, openApp, openTab, stored, TODAY } from './fixtures';

test.describe('Jídelníček', () => {
  test('otevře se na dnešním dni a spočítá denní cíl', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('.hero .eyebrow')).toContainText(/Týden 1 · Středa 6\. 1\. · dnes/i);
    // Mifflin-St Jeor: 1626,5 × 1,3 − 600 = 1514 → 1510 kcal
    await expect(page.locator('.ring')).toHaveAttribute('aria-label', /Snědeno 0 z 1\s?510 kcal/);
  });

  test('odškrtnuté jídlo se započítá a zůstane po obnovení', async ({ page }) => {
    await openApp(page);
    await page.locator('[data-eat="0"]').click();
    await expect(page.locator('[data-eat="0"]')).toHaveText('✓ Snědeno');
    await expect(page.locator('.hero-side')).toContainText('Snědeno 1 z 5 jídel');
    await page.reload();
    await expect(page.locator('[data-eat="0"]')).toHaveText('✓ Snědeno');
    await page.locator('[data-eat="0"]').click();
    await expect(page.locator('.hero-side')).toContainText('Snědeno 0 z 5 jídel');
  });

  test('voda se přidává a nejde pod nulu', async ({ page }) => {
    await openApp(page);
    const water = page.locator('.water-tile');
    await expect(water.getByLabel('Ubrat sklenici')).toBeDisabled();
    await water.getByLabel('Přidat sklenici').click();
    await water.getByLabel('Přidat sklenici').click();
    await expect(water).toContainText('Voda 2/8');
    await water.getByLabel('Ubrat sklenici').click();
    await expect(water).toContainText('Voda 1/8');
    expect((await stored(page)).water).toEqual({ [TODAY]: 1 });
  });

  test('Nový týden se vytvoří se 7 dny po 5 jídlech', async ({ page }) => {
    await openApp(page);
    await page.locator('.moreacts summary').click(); await page.locator('[data-gen]').click();
    await page.getByRole('button', { name: 'Sestavit týden' }).click();
    await expect(page.locator('#weekSel option')).toHaveCount(5);
    const [week] = (await stored(page)).customWeeks;
    expect(week.days.map((d: any) => d.meals.length)).toEqual([5, 5, 5, 5, 5, 5, 5]);
    const names = week.days.map((d: any) => d.meals.map((m: any) => m.dish));
    for (const first of [0, 2, 4]) expect(names[first + 1]).toEqual(names[first]);
    const milk = (m: any) => m.items.some(([n, g]: any) => g >= 50 && /skyr|jogurt|tvaroh|cottage|kefír/i.test(n));
    for (const d of week.days) expect([0, 1, 3].filter(i => milk(d.meals[i])).length).toBeLessThanOrEqual(1);
  });
});

test.describe('Nákup', () => {
  test('odškrtnutá položka se počítá a zůstane po obnovení', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'shop');
    await expect(page.locator('#shopCount')).toContainText(/^0/);
    await page.locator('input[data-shop="Vejce"]').check();
    await expect(page.locator('#shopCount')).toContainText(/^1/);
    await page.reload();
    await expect(page.locator('input[data-shop="Vejce"]')).toBeChecked();
  });

  test('věc, kterou mám doma, zmizí z nákupu a jde vrátit', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'shop');
    if (await page.locator('[data-more="Vejce"]').isVisible()) await page.locator('[data-more="Vejce"]').click();
    await page.locator('.homebtn[data-home="Vejce"]').click();
    await expect(page.locator('input[data-shop="Vejce"]')).toHaveCount(0);
    await page.locator('.home [data-home="Vejce"]').click();
    await expect(page.locator('input[data-shop="Vejce"]')).toHaveCount(1);
  });

  test('akční cena sníží odhad nákupu', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'shop');
    page.on('dialog', d => d.accept('10'));
    if (await page.locator('[data-more="Vejce"]').isVisible()) await page.locator('[data-more="Vejce"]').click();
    await page.locator('.salebtn[data-sale="Vejce"]').click();
    await expect(page.locator('#shopPrice')).toContainText('s akcemi −');
    await expect(page.locator('input[data-shop="Vejce"]')).not.toBeChecked();
  });

  test('prošlá akce se nepočítá', async ({ page }) => {
    await openApp(page, { tab: 'shop', sale: { Vejce: { p: 10, until: '2027-01-05' } } });
    await openTab(page, 'shop');
    await expect(page.locator('#shopPrice')).toBeVisible();
    await expect(page.locator('#shopPrice')).not.toContainText('s akcemi');
  });

  test('vlastní položka s HTML se vypíše jako text', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'shop');
    const evil = '<img src=x onerror="window.__xss=1">';
    await page.locator('#xname').fill(evil);
    await page.locator('#xform button').click();
    await expect(page.locator('.shop-item', { hasText: evil })).toBeVisible();
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });
});

test.describe('Postup', () => {
  test('vážení se uloží a zobrazí v historii', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'weight');
    await page.locator('#wkg').fill('89.4');
    await page.locator('#wform button').click();
    await expect(page.locator('.wlist')).toContainText('89,4 kg');
    expect((await stored(page)).weights).toEqual([{ date: TODAY, kg: 89.4 }]);
  });

  test('přepínač grafů ukáže změnu po týdnech', async ({ page }) => {
    await openApp(page, { weights: [{ date: '2026-12-21', kg: 91 }, { date: '2026-12-28', kg: 90 }, { date: '2027-01-04', kg: 90.4 }] });
    await openTab(page, 'weight');
    await page.locator('[data-cm="t"]').click();
    await expect(page.locator('#chart svg')).toHaveAttribute('aria-label', 'Změna váhy po týdnech');
    await expect(page.locator('#chart')).toContainText('−1');
    await expect(page.locator('#chart')).toContainText('+0,4');
  });
});

test('dvě otevřená okna si nepřepíšou data', async ({ page, context }) => {
  await openApp(page);
  const second = await context.newPage();
  await second.clock.setFixedTime(new Date(`${TODAY}T09:00:00+01:00`));
  await second.goto('/');
  await second.locator('[data-eat="0"]').click();
  await expect(page.locator('[data-eat="0"]')).toHaveText('✓ Snědeno');
  await page.locator('[data-eat="1"]').click();
  expect(Object.keys((await stored(page)).eaten[TODAY]).sort()).toEqual(['0', '1']);
});

test.describe('Offline', () => {
  test.use({ serviceWorkers: 'allow' });
  test('appka se načte i bez internetu', async ({ page, context }) => {
    await openApp(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); // teď už stránku řídí service worker
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('.meal')).toHaveCount(5);
  });
});
