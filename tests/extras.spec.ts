import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, profile, stored, TODAY } from './fixtures';

test.describe('Přehled do PDF', () => {
  test('tisk dostane správná čísla a po něm se appka vrátí', async ({ page }) => {
    // Okno tisku je mimo stránku, proto se jen zaznamená, že se otevřelo.
    await page.addInitScript(() => { window.print = () => { (window as any).__printed = true; }; });
    await openApp(page, {
      weights: [{ date: '2026-12-28', kg: 91 }, { date: '2027-01-04', kg: 90 }, { date: TODAY, kg: 89.5 }],
      measures: [{ date: '2026-12-28', pas: 100 }, { date: TODAY, pas: 98 }],
    });
    await openTab(page, 'weight');
    await page.locator('[data-report]').first().click();
    await expect.poll(() => page.evaluate(() => (window as any).__printed)).toBe(true);

    await page.emulateMedia({ media: 'print' });
    const report = page.locator('#report');
    await expect(report).toBeVisible();
    await expect(page.locator('#view')).toBeHidden();
    await expect(report.locator('.rp-stat', { hasText: 'celkem' })).toContainText('−1,5 kg');
    await expect(report.locator('.rp-stat', { hasText: 'do cíle' })).toContainText('14,5 kg');
    await expect(report.locator('.rp-stat', { hasText: 'BMI' })).toContainText('31'); // 89,5 / 1,7²
    await expect(report.locator('.rp-sum')).toContainText('−2 cm');

    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await expect(report).toBeHidden();
    await expect(page.locator('#view')).toBeVisible();
  });
});

test.describe('Fotky', () => {
  /** Obrázek vyrobený přímo v testu, větší než limit 1200 px. */
  const image = async (page: Page) => Buffer.from(await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 2400; c.height = 1200;
    c.getContext('2d')!.fillRect(0, 0, 2400, 1200);
    return c.toDataURL('image/png').split(',')[1];
  }), 'base64');
  const add = async (page: Page) => page.locator('#photoIn').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: await image(page) });
  const thumbs = (page: Page) => page.locator('.thumbs img');

  test('fotka se zmenší, zůstane po obnovení a není v datech', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'weight');
    await add(page);
    await expect(thumbs(page)).toHaveCount(1);
    await expect.poll(() => thumbs(page).evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([1200, 600]);
    await page.reload();
    await openTab(page, 'weight');
    await expect(thumbs(page)).toHaveCount(1);
    expect(JSON.stringify(await stored(page))).not.toMatch(/data:image|blob:/);
  });

  test('smazání se zeptá a při zrušení fotka zůstane', async ({ page }) => {
    await openApp(page);
    await openTab(page, 'weight');
    await add(page);
    await expect(thumbs(page)).toHaveCount(1);
    page.once('dialog', d => d.dismiss());
    await page.getByLabel('Smazat fotku').click();
    await expect(thumbs(page)).toHaveCount(1);
    page.once('dialog', d => d.accept());
    await page.getByLabel('Smazat fotku').click();
    await expect(thumbs(page)).toHaveCount(0);
  });
});

test.describe('Fitko', () => {
  const workout = { date: '2027-01-04', plan: 'A', ex: [{ n: 'Dřep', kg: 20, reps: [12, 12, 10] }] };
  const train = { A: ['Dřep', 'Prkno (sekundy)'], B: ['Mrtvý tah'] };
  const history = (page: Page) => page.locator('[data-gdel]');

  test('trénink se uloží a prázdná políčka se doplní z minula', async ({ page }) => {
    await openApp(page, { train, workouts: [workout] });
    await openTab(page, 'gym');
    await page.locator('[data-gymsel="A"]').click();
    await page.locator('[data-gkg="0"]').fill('22.5');
    await page.locator('[data-gymsave]').click();
    await expect(history(page)).toHaveCount(2);
    // Prkno nemá žádný záznam ani zadání, proto se vynechá.
    expect((await stored(page)).workouts[1]).toEqual({ date: TODAY, plan: 'A', ex: [{ n: 'Dřep', kg: 22.5, reps: [12, 12, 10] }] });
  });

  test('prázdný trénink se neuloží', async ({ page }) => {
    await openApp(page, { train });
    await openTab(page, 'gym');
    const message = new Promise<string>(done => page.once('dialog', d => { done(d.message()); d.accept(); }));
    await page.locator('[data-gymsave]').click();
    expect(await message).toBe('Vyplň aspoň jeden cvik.');
    expect((await stored(page)).workouts ?? []).toEqual([]);
  });

  test('smazaný trénink jde vrátit', async ({ page }) => {
    await openApp(page, { train, workouts: [workout] });
    await openTab(page, 'gym');
    await history(page).click();
    await expect(history(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Zpět', exact: true }).click();
    await expect(history(page)).toHaveCount(1);
    expect((await stored(page)).workouts).toEqual([workout]);
  });
});

test('dny fitka a procházek z Profilu se ukážou v týdnu', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'profile');
  const pick = (label: string, day: string) => page.locator(`label:text-is("${label}") + .gdays`).getByText(day, { exact: true }).click();
  await pick('Dny fitka', 'St');
  await pick('Dny fitka', 'Pá');
  await pick('Dny procházek', 'Po');
  await page.reload();
  await openTab(page, 'plan');
  const marked = (title: string) => page.locator('.days [data-day]').filter({ has: page.locator(`[title="${title}"]`) })
    .evaluateAll(days => days.map(d => (d as HTMLElement).dataset.day));
  expect(await marked('Fitko')).toEqual(['2', '4']);
  expect(await marked('Procházka')).toEqual(['0']);
  await expect(page.locator('[data-tile="gym"]')).toBeVisible(); // dnes je středa
  await expect(page.locator('.walk-tile')).toHaveCount(0);
  await page.locator('[data-day="0"]').click();
  await expect(page.locator('.walk-tile')).toBeVisible();
});

test('rozepsaná váha nezmizí, když se změní velikost okna', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'weight');
  await page.locator('#wkg').fill('89.4');
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: Math.round(height / 2) }); // jako když se vysune klávesnice
  await page.waitForTimeout(400); // překreslení grafu má zpoždění 200 ms
  await expect(page.locator('#wkg')).toHaveValue('89.4');
});

test.describe('Trénink s trenérem', () => {
  const withTrainer = { profile: { ...profile, trainerDays: '2', gymDays: '4' } };

  test('v den s trenérem se zapíše jedním klepnutím a jen jednou', async ({ page }) => {
    await openApp(page, withTrainer); // dnes je středa
    await openTab(page, 'gym');
    const save = page.getByRole('button', { name: 'Zapsat trénink s trenérem' });
    await save.click();
    await expect(page.locator('.hero .big')).toContainText('1 / 2 tréninky');
    await save.click();
    await expect(page.getByText('Tenhle trénink už zapsaný máš.')).toBeVisible();
    expect((await stored(page)).workouts).toEqual([{ date: TODAY, plan: 'T', ex: [] }]);
  });

  test('v pátek je vždy trénink A a každý cvik má návod', async ({ page }) => {
    await openApp(page, { ...withTrainer, workouts: [{ date: '2027-01-01', plan: 'A', ex: [] }] });
    await page.clock.setFixedTime(new Date('2027-01-08T09:00:00+01:00'));
    await page.reload();
    await openTab(page, 'gym');
    await expect(page.locator('[data-gymsel="A"]')).toHaveClass(/on/);
    for (const plan of ['A', 'B']) {
      await page.locator(`[data-gymsel="${plan}"]`).click();
      await expect(page.locator('.gx')).toHaveCount(6);
      await expect(page.locator('.gx .howto')).toHaveCount(6);
    }
    await page.locator('.howto summary').first().click();
    await expect(page.locator('.howto li').first()).toBeVisible();
  });
});

test.describe('Poznámka od trenéra', () => {
  const trainer = { ...profile, trainerDays: '2' };
  const note = (page: Page) => page.getByLabel('Poznámka');
  const save = (page: Page) => page.locator('[data-gymsave]').click();

  test('uloží se, jde opravit a trénink se nezdvojí', async ({ page }) => {
    await openApp(page, { profile: trainer, workouts: [{ date: '2026-12-30', plan: 'T', ex: [], note: 'dřep 15 kg' }] });
    await openTab(page, 'gym');
    await expect(page.locator('.tlast')).toHaveText('Minule (30. 12.): dřep 15 kg');
    await note(page).fill('dřep 20 kg <b>3×10</b>');
    await save(page);
    await expect(page.locator('.wnote').first()).toHaveText('dřep 20 kg <b>3×10</b>');
    await note(page).fill('dřep 22 kg');
    await save(page);
    expect((await stored(page)).workouts).toEqual([
      { date: '2026-12-30', plan: 'T', ex: [], note: 'dřep 15 kg' },
      { date: TODAY, plan: 'T', ex: [], note: 'dřep 22 kg' },
    ]);
  });

  test('jiné datum ukáže svou poznámku, rozepsaný text nezmizí', async ({ page }) => {
    await openApp(page, { profile: trainer, workouts: [{ date: '2027-01-04', plan: 'T', ex: [], note: 'kladka' }] });
    await openTab(page, 'gym');
    await page.locator('#gdate').fill('2027-01-04');
    await expect(note(page)).toHaveValue('kladka');
    await note(page).fill('kladka 25 kg');
    await page.locator('#gdate').fill('2027-01-05');
    await expect(note(page)).toHaveValue('kladka 25 kg');
  });
});

test('políčka cviku zůstanou i s popiskem na jednom řádku', async ({ page, isMobile }) => {
  await openApp(page);
  await openTab(page, 'gym');
  for (const width of isMobile ? [360, 412] : [900, 1024, 1131, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const rows = await page.locator('.gset').evaluateAll(sets => sets.map(s => {
      const mid = [...s.children].map(c => { const r = c.getBoundingClientRect(); return r.top + r.height / 2; });
      return Math.max(...mid) - Math.min(...mid) < 6 && s.scrollWidth <= s.clientWidth + 1;
    }));
    expect(rows, `šířka ${width}`).not.toContain(false);
  }
});
