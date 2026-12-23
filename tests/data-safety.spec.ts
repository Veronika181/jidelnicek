import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, profile, stored, TODAY } from './fixtures';

const at = (time: string) => new Date(time).getTime();
const W = (date: string, kg: number) => ({ date, kg });

/** Načte soubor s daty, jako by přišel z druhého zařízení. */
async function importFile(page: Page, data: unknown) {
  await openTab(page, 'profile');
  await page.locator('#importFile').setInputFiles({
    name: 'jidelnicek-data.json', mimeType: 'application/json',
    buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)),
  });
}
const undo = (page: Page) => page.getByRole('button', { name: 'Zpět', exact: true }).click();

test.describe('Spojení dat z mobilu a počítače', () => {
  const mobile = {
    app: 'jidelnicek', profile, savedAt: at('2027-01-06T07:00:00Z'),
    weights: [W('2027-01-04', 90), W('2027-01-06', 89.5)],
    eaten: { [TODAY]: { 1: 1 } }, water: { [TODAY]: 5 },
  };
  const computer = {
    savedAt: at('2027-01-05T07:00:00Z'),
    weights: [W('2027-01-04', 90), W('2027-01-05', 89.8)],
    eaten: { [TODAY]: { 0: 1 } }, water: { [TODAY]: 2 },
  };

  test('vážení, jídla i voda z obou zařízení zůstanou', async ({ page }) => {
    await openApp(page, computer);
    await importFile(page, mobile);
    await expect(page.getByText('Data jsou spojená, přibyl')).toBeVisible();
    const s = await stored(page);
    expect(s.weights.map((w: any) => w.date).sort()).toEqual(['2027-01-04', '2027-01-05', '2027-01-06']);
    expect(Object.keys(s.eaten[TODAY]).sort()).toEqual(['0', '1']);
    expect(s.water[TODAY]).toBe(5); // vyšší číslo, nesčítá se
  });

  test('stejný den: platí váha z novější verze, i když je v importu starší', async ({ page }) => {
    await openApp(page, { savedAt: at('2027-01-06T07:00:00Z'), weights: [W('2027-01-04', 89)] });
    await importFile(page, { profile, savedAt: at('2027-01-05T07:00:00Z'), weights: [W('2027-01-04', 95)] });
    await expect(page.getByText('Data jsou spojená.')).toBeVisible();
    expect((await stored(page)).weights).toEqual([W('2027-01-04', 89)]);
  });

  test('načtení stejného souboru dvakrát nic nezdvojí', async ({ page }) => {
    await openApp(page, computer);
    await importFile(page, mobile);
    await expect(page.getByText('Data jsou spojená, přibyl')).toBeVisible();
    await importFile(page, mobile);
    await expect(page.getByText('Data jsou spojená.')).toBeVisible();
    expect((await stored(page)).weights).toHaveLength(3);
  });

  test('smazané vážení se z druhého zařízení nevrátí', async ({ page }) => {
    await openApp(page, { weights: [W('2027-01-04', 90), W('2027-01-05', 89.8)] });
    await openTab(page, 'weight');
    await page.locator('[data-wdel="2027-01-05"]').click();
    await importFile(page, { profile, savedAt: 1, weights: [W('2027-01-04', 90), W('2027-01-05', 89.8)] });
    await expect(page.getByText('Data jsou spojená.')).toBeVisible();
    expect((await stored(page)).weights).toEqual([W('2027-01-04', 90)]);
  });

  test('spojení jde vrátit zpět', async ({ page }) => {
    await openApp(page, computer);
    await importFile(page, mobile);
    await undo(page);
    await expect.poll(async () => (await stored(page)).weights).toEqual(computer.weights);
  });

  for (const [name, content] of [['není JSON', 'ahoj'], ['je z jiné appky', '{"weights":[]}']]) {
    test(`soubor, který ${name}, se odmítne a data zůstanou`, async ({ page }) => {
      await openApp(page, computer);
      const dialog = page.waitForEvent('dialog');
      const load = importFile(page, content);
      const d = await dialog;
      expect(d.message()).toContain('Tohle není soubor s daty');
      await d.accept();
      await load;
      expect((await stored(page)).weights).toEqual(computer.weights);
    });
  }

  test('stažený soubor jde načíst do prázdné appky', async ({ page, browser, baseURL }) => {
    await page.addInitScript(() => { (navigator as any).canShare = undefined; });
    await openApp(page, computer);
    await openTab(page, 'profile');
    const download = page.waitForEvent('download');
    await page.locator('#view [data-send]').first().click();
    const file = await download;
    expect(file.suggestedFilename()).toBe(`jidelnicek-data-${TODAY}.json`);
    const content = await readFile((await file.path())!, 'utf8');

    const other = await browser.newContext({ baseURL, locale: 'cs-CZ', timezoneId: 'Europe/Prague', serviceWorkers: 'block' });
    const fresh = await other.newPage();
    await fresh.clock.setFixedTime(new Date(`${TODAY}T09:00:00+01:00`));
    await openApp(fresh);
    await importFile(fresh, content);
    await expect(fresh.getByText('Data jsou spojená, přibyl')).toBeVisible();
    expect((await stored(fresh)).weights).toEqual(computer.weights);
    await other.close();
  });
});

test.describe('Mazání a vracení zpět', () => {
  const weights = [W('2027-01-04', 90), W('2027-01-05', 89.8)];

  test('smazané vážení zmizí a Zpět ho vrátí', async ({ page }) => {
    await openApp(page, { weights });
    await openTab(page, 'weight');
    await page.locator('[data-wdel="2027-01-05"]').click();
    await expect(page.locator('[data-wdel="2027-01-05"]')).toHaveCount(0);
    expect((await stored(page)).weights).toEqual([weights[0]]);
    await undo(page);
    await expect(page.locator('[data-wdel="2027-01-05"]')).toBeVisible();
    await page.reload();
    expect((await stored(page)).weights).toEqual(weights);
  });

  test('vážení vrácené přes Zpět přežije spojení s druhým zařízením', async ({ page }) => {
    await openApp(page, { weights });
    await openTab(page, 'weight');
    await page.locator('[data-wdel="2027-01-05"]').click();
    await undo(page);
    await importFile(page, { profile, savedAt: 1, weights });
    await expect(page.getByText('Data jsou spojená.')).toBeVisible();
    expect((await stored(page)).weights).toEqual(weights);
  });

  test('vážení zapsané znovu po smazání přežije spojení', async ({ page }) => {
    await openApp(page, { weights: [W(TODAY, 95)] });
    await openTab(page, 'weight');
    await page.locator(`[data-wdel="${TODAY}"]`).click();
    await page.locator('#wkg').fill('89.4');
    await page.locator('#wform button').click();
    await importFile(page, { profile, savedAt: 1, weights: [] });
    await expect(page.getByText('Data jsou spojená.')).toBeVisible();
    expect((await stored(page)).weights).toEqual([W(TODAY, 89.4)]);
  });

  test('znovu zapsané vážení nesmaže ani druhé zařízení, které si pamatuje smazání', async ({ page }) => {
    const deleted = at('2027-01-05T07:00:00Z');
    await openApp(page, { weights: [W(TODAY, 89.4)], del: { [`w:${TODAY}`]: -at('2027-01-06T07:00:00Z') }, savedAt: 1 });
    await importFile(page, { profile, savedAt: at('2027-01-06T07:30:00Z'), weights: [], del: { [`w:${TODAY}`]: deleted } });
    await expect(page.getByText('Data jsou spojená.')).toBeVisible();
    expect((await stored(page)).weights).toEqual([W(TODAY, 89.4)]);
  });
});

test('bez průběžného ukládání nabídne Profil uložení souboru hned nahoře', async ({ page, isMobile }) => {
  await page.addInitScript(() => { delete (window as any).showSaveFilePicker; });
  await openApp(page);
  await openTab(page, 'profile');
  const save = page.locator('#storage [data-send]').first();
  await expect(save).toHaveText(isMobile ? '📤 Poslat data' : '💾 Uložit data do počítače');
  await expect(page.locator('#storage')).toContainText('Načíst jde jen soubor, který už máš uložený.');
  if (isMobile) return; // na mobilu se otevře systémové sdílení
  const download = page.waitForEvent('download');
  await save.click();
  expect((await download).suggestedFilename()).toBe(`jidelnicek-data-${TODAY}.json`);
});
