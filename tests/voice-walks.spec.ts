import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, profile, stored, TODAY } from './fixtures';

const parse = (page: Page, text: string) => page.evaluate(t => (window as any).parseFood(t, (window as any).FOODS), text);

test.describe('Věta na potraviny', () => {
  const cases: [string, [string, number][]][] = [
    ['dvě vejce, rohlík a 30 g šunky', [['Vejce', 110], ['Rohlík', 43], ['Šunka vepřová nejvyšší jakosti', 30]]],
    ['Rýže 150 g, šunka 50 g', [['Rýže basmati (suchá)', 150], ['Šunka vepřová nejvyšší jakosti', 50]]],
    ['dvě stě padesát gramů brambor', [['Brambory', 250]]],
    ['půl kila jahod', [['Jahody', 500]]],
    ['1,5 dl mléka a lžička medu', [['Mléko polotučné 1,5 %', 150], ['Med', 5]]],
    ['140 g vařené rýže', [['Rýže basmati (suchá)', 50]]], // 140 / 2,8
    ['smažený sýr s hranolkami', [['Smažený sýr', 150], ['Hranolky smažené', 150]]],
    ['půl pizzy a pivo', [['Pizza margherita', 175], ['Pivo 10°', 500]]],
  ];
  test('pozná skloňování, čísla slovy i jednotky', async ({ page }) => {
    await openApp(page);
    for (const [text, items] of cases) expect.soft(await parse(page, text), text).toEqual({ items, unknown: [] });
  });

  test('každá potravina jde říct jejím názvem', async ({ page }) => {
    await openApp(page);
    const wrong = await page.evaluate(() => {
      const w = window as any;
      return w.FOODS.map((f: any) => f.n).filter((n: string) => {
        const { items } = w.parseFood(n.replace(/\(.*\)/, ''), w.FOODS);
        return items.length !== 1 || items[0][0] !== n;
      });
    });
    expect(wrong).toEqual([]);
  });

  test('neznámé jídlo vrátí zvlášť, nic si nevymyslí', async ({ page }) => {
    await openApp(page);
    expect(await parse(page, 'banán a kousek dortu')).toEqual({ items: [['Banán (bez slupky)', 120]], unknown: ['kousek', 'dortu'] });
    expect((await parse(page, '')).items).toEqual([]);
  });
});

test.describe('Zadávání hlasem', () => {
  /** Skutečný mikrofon v testu není. Napodobí se jen rozpoznávač, který vrátí text nebo chybu. */
  const fakeMic = (page: Page, result: { text?: string; error?: string }) => page.addInitScript(r => {
    class Fake {
      onresult: any; onerror: any; onend: any; lang = '';
      start() {
        (window as any).__lang = this.lang;
        setTimeout(() => {
          if (r.error) this.onerror({ error: r.error }); else this.onresult({ results: [[{ transcript: r.text }]] });
          this.onend();
        }, 50);
      }
      stop() {} abort() {}
    }
    (window as any).SpeechRecognition = (window as any).webkitSpeechRecognition = Fake;
  }, result);
  const mic = (page: Page) => page.getByRole('button', { name: 'Nadiktovat' });
  const openExtra = (page: Page) => page.locator('[data-alt="x"]').click();

  test('nadiktované jídlo se přidá a uloží', async ({ page }) => {
    await fakeMic(page, { text: 'dvě vejce a rohlík' });
    await openApp(page);
    await openExtra(page);
    page.once('dialog', d => d.accept());
    await mic(page).click();
    await expect(page.locator('#alMsg')).toContainText('Přidáno: Vejce 110 g, Rohlík 43 g');
    expect(await page.evaluate(() => (window as any).__lang)).toBe('cs-CZ');
    await page.locator('[data-m="alSave"]').click();
    expect((await stored(page)).ate[TODAY].x[0].items).toEqual([['Vejce', 110], ['Rohlík', 43]]);
  });

  test('bez souhlasu se mikrofon nezapne', async ({ page }) => {
    await fakeMic(page, { text: 'rohlík' });
    await openApp(page);
    await openExtra(page);
    let question = '';
    page.once('dialog', d => { question = d.message(); d.dismiss(); });
    await mic(page).click();
    expect(question).toContain('přes internet');
    expect(await page.evaluate(() => (window as any).__lang)).toBeUndefined();
  });

  test('zakázaný mikrofon vysvětlí, co dělat', async ({ page }) => {
    await fakeMic(page, { error: 'not-allowed' });
    await openApp(page, { voiceOk: true });
    await openExtra(page);
    await mic(page).click();
    await expect(page.locator('#alMsg')).toContainText('Mikrofon není povolený');
  });

  test('bez podpory hlasu jde jídlo napsat', async ({ page }) => {
    await page.addInitScript(() => { (window as any).SpeechRecognition = (window as any).webkitSpeechRecognition = undefined; });
    await openApp(page);
    await openExtra(page);
    await expect(mic(page)).toHaveCount(0);
    await page.getByLabel('Napiš, co jsi jedla').fill('banán a dort');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-alf="0"]')).toHaveValue('Banán (bez slupky)');
    await expect(page.locator('#alMsg')).toContainText('Nerozpoznáno: dort');
  });
});

test.describe('Chození', () => {
  const minutes = (page: Page) => page.locator('#kmin');

  test('chůze na pásu se zapíše, sečte a jde vrátit', async ({ page }) => {
    await openApp(page, { walks: [{ id: 1, date: '2027-01-04', min: 20, kind: 'ven' }, { id: 2, date: '2027-01-03', min: 99, kind: 'ven' }] });
    await openTab(page, 'gym');
    const card = page.locator('.walks');
    await expect(card).toContainText('tenhle týden 20 min'); // neděle 3. 1. patří do minulého týdne
    await card.getByRole('button', { name: 'Na pásu', exact: true }).click();
    await minutes(page).fill('25');
    await card.getByRole('button', { name: 'Zapsat', exact: true }).click();
    await expect(card).toContainText('tenhle týden 45 min');
    expect((await stored(page)).walks[2]).toMatchObject({ date: TODAY, min: 25, kind: 'pas' });
    await page.getByRole('button', { name: 'Zpět', exact: true }).click();
    await expect(card).toContainText('tenhle týden 20 min');
  });

  test('dvě chůze za den zůstanou obě a smazaná se spojením nevrátí', async ({ page }) => {
    const other = { id: 7, date: TODAY, min: 10, kind: 'ven' };
    await openApp(page, { walks: [other] });
    await openTab(page, 'gym');
    for (const m of ['15', '20']) { await minutes(page).fill(m); await page.locator('#kform').getByRole('button', { name: 'Zapsat', exact: true }).click(); }
    await page.locator('[data-kdel="7"]').click();
    await openTab(page, 'profile');
    await page.locator('#importFile').setInputFiles({ name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ profile, savedAt: 1, walks: [other, { ...other, id: 8, min: 30 }] })) });
    await expect(page.getByText('Data jsou spojená, přibyl')).toBeVisible();
    expect((await stored(page)).walks.map((w: any) => w.min).sort()).toEqual([15, 20, 30]);
  });

  test('dlaždice v den procházky ukáže splněno', async ({ page }) => {
    await openApp(page, { profile: { ...profile, walkDays: '2' } });
    await page.locator('.walk-tile').click();
    await minutes(page).fill('20');
    await page.locator('#kform').getByRole('button', { name: 'Zapsat', exact: true }).click();
    await openTab(page, 'plan');
    await expect(page.locator('.walk-tile')).toContainText('✓ 20 minut');
  });
});
