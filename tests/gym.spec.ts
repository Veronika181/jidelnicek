import type { Page } from '@playwright/test';
import { test, expect, openApp, openTab, profile, stored } from './fixtures';

const gym = async (page: Page, state = {}) => {
  await openApp(page, { profile, ...state });
  await openTab(page, 'gym');
  await page.locator('[data-gymsel="A"]').click();
};
const card = (page: Page, name: string) => page.locator('.gx', { has: page.locator('.gn b', { hasText: name }) });
const press = (kg: number, reps: number[], date = '2027-01-01') => ({ workouts: [{ date, plan: 'A', ex: [{ n: 'Leg press', kg, reps }] }] });

test('každý cvik v nabídce má obrázek, návod, video nebo hledání i skupinu', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate(() => {
    const w = window as any, names = Object.keys(w.GYM_LOAD);
    const wrong = names.filter(n => !w.GYM_INFO[n] || !w.GYM_HOWTO[n] || !w.GYM_BODY[n]?.length || w.GYM_BODY[n].some((p: string) => !w.GYM_PARTS[p]) || !w.GYM_GROUPS[w.GYM_LOAD[n][0]] || !(w.GYM_INFO[n].video ? /^[\w-]{11}$/.test(w.GYM_INFO[n].video[0]) : w.GYM_INFO[n].q));
    return { count: names.length, wrong, extra: Object.keys(w.GYM_INFO).filter(n => !names.includes(n)) };
  });
  expect(bad).toEqual({ count: 46, wrong: [], extra: [] });
});

test.describe('Rada, kolik zvedat', () => {
  for (const [name, state, text] of [
    ['poprvé', {}, 'Začni zhruba s 20–40 kg'],
    ['všech 15 = přidat', press(30, [15, 15, 15]), 'Dnes zkus 35 kg'],
    ['něco mezi = zůstat', press(30, [15, 12, 11]), 'Zůstaň na 30 kg'],
    ['dvanáct na stroji ještě nestačí', press(30, [12, 12, 12]), 'cíl je 3× 15'],
    ['málo = ubrat', press(30, [8, 7, 6]), 'Uber na 25 kg'],
    ['po pauze lehčeji', press(50, [12, 12, 12], '2026-12-01'), 'Po pauze uber, zkus asi 40 kg'],
  ] as const) {
    test(name, async ({ page }) => {
      await gym(page, state);
      await expect(card(page, 'Leg press').locator('.gtip')).toContainText(text);
    });
  }
});

test('s jednoručkami zůstává cíl 12 opakování', async ({ page }) => {
  await openApp(page, { profile, workouts: [{ date: '2027-01-01', plan: 'B', ex: [{ n: 'Goblet dřep s jednoručkou', kg: 6, reps: [12, 12, 12] }] }] });
  await openTab(page, 'gym');
  await page.locator('[data-gymsel="B"]').click();
  await expect(card(page, 'Goblet').locator('.gtip')).toContainText('Dnes zkus 8 kg, klidně jen 8–10×');
});

test.describe('Úprava tréninku', () => {
  test('výměna cviku nesmaže rozepsané váhy a jde vrátit', async ({ page }) => {
    await gym(page);
    await card(page, 'Přítahy horní kladky').getByLabel('Váha kg').fill('17.5');
    await card(page, 'Leg press').getByRole('button', { name: 'Vyměnit' }).click();
    await expect(page.locator('#modal .pickh').first()).toHaveText('Nohy a zadek');
    await expect(page.locator('[data-pick="Zakopávání na stroji"]')).toHaveCount(0); // už v tréninku je
    await page.locator('[data-pick="Předkopávání na stroji"]').click();
    await expect(page.locator('.gx').first()).toContainText('Předkopávání na stroji');
    await expect(card(page, 'Přítahy horní kladky').getByLabel('Váha kg')).toHaveValue('17.5');
    await page.getByRole('button', { name: 'Zpět', exact: true }).click();
    await expect(page.locator('.gx').first()).toContainText('Leg press');
  });

  test('přidání, pořadí, odebrání a návrat k původním cvikům', async ({ page }) => {
    await gym(page);
    await page.getByRole('button', { name: 'Přidat cvik' }).click();
    await page.locator('#pickOwn').fill('Cvik od <b>trenéra</b>');
    await page.locator('#pickForm button').click();
    await expect(page.locator('.gx')).toHaveCount(8);
    await expect(page.locator('.gx').last()).toContainText('Cvik od <b>trenéra</b>');
    await page.getByRole('button', { name: 'Pořadí a odebrání' }).click();
    await page.locator('[data-gmove="0.1"]').click();
    await expect(page.locator('.gx').nth(1)).toContainText('Leg press');
    await page.locator('[data-gout="7"]').click();
    await expect(page.locator('.gx')).toHaveCount(7);
    expect((await stored(page)).train.B).toHaveLength(7);
    await page.getByRole('button', { name: 'Původní cviky' }).click();
    await expect(page.locator('.gx').first()).toContainText('Leg press');
    expect((await stored(page)).train).toBeNull();
  });
});

test.describe('Celé tělo', () => {
  test('trénink A i B procvičí všechny části těla', async ({ page }) => {
    await gym(page);
    for (const plan of ['A', 'B']) {
      await page.locator(`[data-gymsel="${plan}"]`).click();
      await expect(page.locator('.gbody')).toContainText('Procvičíš celé tělo');
      await expect(page.locator('.gpart')).toHaveCount(7);
      await expect(page.locator('.gpart.miss')).toHaveCount(0);
    }
  });

  test('chybějící část jde klepnutím doplnit', async ({ page }) => {
    await gym(page, { train: { A: ['Leg press', 'Přítahy horní kladky k hrudníku', 'Tlaky na hrudník na stroji', 'Mrtvý brouk'], B: [] } });
    await expect(page.locator('.gbody')).toContainText('Chybí: ramena');
    await page.locator('.gpart.miss').click();
    await expect(page.locator('#modal .pickh').first()).toHaveText('Hrudník a ramena');
    await page.locator('[data-pick="Tlaky na ramena na stroji"]').click();
    await expect(page.locator('.gbody')).toContainText('Procvičíš celé tělo');
  });
});

test.describe('Nové cviky', () => {
  test('ve fitku jdou přidat a mají hledání videa', async ({ page }) => {
    await gym(page);
    await page.locator('[data-gadd=""]').click();
    await expect(page.locator('[data-pick="Kliky o kuchyňskou linku"], [data-pick="Výstupy na schod"]')).toHaveCount(0);
    await page.locator('[data-pick="Pallof press na kladce"]').click();
    const c = card(page, 'Pallof press na kladce');
    await expect(c.locator('.gpic')).toBeVisible();
    await expect(c.locator('.gtip')).toContainText('2,5–5 kg');
    await expect(c.getByRole('link', { name: 'Najít video' })).toHaveAttribute('href', /results\?search_query=pallof/);
  });

  test('doma je na výběr linka, schod, bird dog i boční plank', async ({ page }) => {
    await openApp(page, { profile });
    await openTab(page, 'gym');
    await page.locator('[data-gymsel="D"]').click();
    await page.locator('[data-gadd=""]').click();
    for (const n of ['Kliky o kuchyňskou linku', 'Výstupy na schod', 'Bird dog na čtyřech', 'Boční plank na kolenou (sekundy)']) await expect(page.locator(`[data-pick="${n}"]`)).toBeVisible();
    await expect(page.locator('[data-pick="Mrtvý tah s kettlebellem"]')).toHaveCount(0);
  });
});
