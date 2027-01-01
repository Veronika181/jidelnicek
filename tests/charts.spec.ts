import { test, expect, openApp, openTab, profile } from './fixtures';

const all = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1 };

test.describe('Grafy jídla a pohybu', () => {
  test('před začátkem jsou prázdné a prosinec se nepočítá', async ({ page }) => {
    await openApp(page, { eaten: { '2026-12-22': all }, workouts: [{ date: '2026-12-22', plan: 'A', ex: [] }] });
    await page.clock.setFixedTime(new Date('2026-12-23T10:00:00+01:00'));
    await openTab(page, 'weight');
    await expect(page.getByText('Graf se začne plnit od 4. 1.')).toHaveCount(2);
    await expect(page.locator('#foodChart, #gymChart')).toHaveCount(0);
  });

  test('jídlo: sloupec jen u dnů se zápisem a cíl', async ({ page }) => {
    await openApp(page, { eaten: { '2026-12-30': all, '2027-01-04': all, '2027-01-06': { 0: 1 } } }); // dnes 6. 1.
    await openTab(page, 'weight');
    const chart = page.locator('#foodChart');
    await expect(chart.locator('.hbar')).toHaveCount(2);
    await expect(chart.locator('svg')).toHaveAttribute('aria-label', /4\. 1\. .*5\. 1\. bez zápisu, 6\. 1\. /);
    await expect(chart).toContainText('cíl');
    await page.getByRole('button', { name: 'Po týdnech' }).last().click();
    await expect(chart.locator('.hbar')).toHaveCount(1);
  });

  test('týdny se nerozpadnou při změně času', async ({ page }) => {
    const eaten = Object.fromEntries(['2027-03-22', '2027-03-27', '2027-03-28', '2027-03-29'].map(d => [d, all]));
    await openApp(page, { eaten });
    await page.clock.setFixedTime(new Date('2027-03-31T10:00:00+02:00'));
    await openTab(page, 'weight');
    await page.getByRole('button', { name: 'Po týdnech' }).last().click();
    const label = await page.locator('#foodChart svg').getAttribute('aria-label') ?? '';
    expect(label.match(/22\. 3\./g)).toHaveLength(1);
    await expect(page.locator('#foodChart .hbar')).toHaveCount(2);
  });

  test('pohyb: tréninky a minuty chození po týdnech', async ({ page }) => {
    await openApp(page, {
      workouts: [{ date: '2026-12-30', plan: 'A', ex: [] }, { date: '2027-01-06', plan: 'T', ex: [] }, { date: '2027-01-08', plan: 'A', ex: [] }],
      walks: [{ id: 1, date: '2027-01-04', min: 30, kind: 'ven' }, { id: 2, date: '2027-01-11', min: 45, kind: 'ven' }],
    });
    await page.clock.setFixedTime(new Date('2027-01-13T10:00:00+01:00'));
    await openTab(page, 'weight');
    await expect(page.locator('#gymChart svg')).toHaveAttribute('aria-label', 'Tréninky po týdnech: 4. 1. 2, 11. 1. 0');
    await expect(page.locator('#walkChart svg')).toHaveAttribute('aria-label', 'Minuty chození po týdnech: 4. 1. 30, 11. 1. 45');
  });
});

test.describe('Obrázky strojů a videa', () => {
  test('každý cvik má obrázek, popis stroje a video', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'gym');
    for (const plan of ['A', 'B']) {
      await page.locator(`[data-gymsel="${plan}"]`).click();
      await expect(page.locator('.gx')).toHaveCount(7);
      await expect(page.locator('.gx .gpic:not(.gform .gpic)')).toHaveCount(7);
      await expect(page.locator('.gx .gfind')).toHaveCount(7);
      const links = await page.locator('.gx .gvid').evaluateAll(a => a.map(x => (x as HTMLAnchorElement).href));
      expect(links).toHaveLength(7);
      for (const l of links) expect(l).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
    }
  });

  test('vlastní cvik dostane aspoň vyhledání videa', async ({ page }) => {
    await openApp(page, { profile, train: { A: ['Bicepsový zdvih'], B: ['Leg press'] } });
    await openTab(page, 'gym');
    await page.locator('[data-gymsel="A"]').click();
    await expect(page.getByRole('link', { name: 'Najít video' })).toHaveAttribute('href', /results\?search_query=Bicepsov/);
    await expect(page.locator('.gpic')).toHaveCount(0);
  });
});

test.describe('Prázdné grafy', () => {
  test('bez dat je vidět plán váhy a označené ukázky', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'weight');
    await expect(page.locator('#planChart svg')).toHaveAttribute('aria-label', /^Plán váhy: 4\. 1\. 2027/);
    await expect(page.locator('.demotag')).toHaveCount(2);
    await expect(page.locator('#foodDemo .hbar')).toHaveCount(7);
  });

  test('s vlastními daty ukázky zmizí', async ({ page }) => {
    await openApp(page, { eaten: { '2027-01-04': all }, walks: [{ id: 1, date: '2027-01-04', min: 30, kind: 'ven' }],
      weights: [{ date: '2027-01-04', kg: 80 }, { date: '2027-01-06', kg: 79.5 }] });
    await openTab(page, 'weight');
    await expect(page.locator('#chart svg')).toBeVisible();
    await expect(page.locator('.demotag, #planChart')).toHaveCount(0);
  });
});
