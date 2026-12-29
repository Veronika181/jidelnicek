import { test, expect, openApp, openTab } from './fixtures';

const seed = (ex: object[]) => ({ workouts: [{ date: '2027-01-01', plan: 'D', ex }] });

test('každý domácí cvik i výdrž má radu, jak ho ztížit', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate(() => {
    const w = window as any, H = w.GYM_HARDER;
    const need = new Set([...w.GYM_HOME, ...Object.keys(w.GYM_LOAD).filter((n: string) => w.GYM_LOAD[n][2] === 0), ...w.HOME_PLANS.flatMap((p: any) => p.ex || [])]);
    return [...[...need].filter((n: any) => !(H[n] && H[n].length >= 2)), ...Object.keys(H).filter(n => !w.GYM_LOAD[n])];
  });
  expect(bad).toEqual([]);
});

const cases: [string, object, string, string?][] = [
  ['guma na cíli', { n: 'Veslování s gumou vsedě', kg: 0, reps: [15, 15, 15] }, 'Vezmi silnější gumu. Když ji nemáš: U pasu'],
  ['guma vysoko nad cílem', { n: 'Veslování s gumou vsedě', kg: 0, reps: [20, 20, 20] }, 'přitahuj každou rukou zvlášť', 'Když ji nemáš'],
  ['guma pod cílem', { n: 'Veslování s gumou vsedě', kg: 0, reps: [12, 12, 12] }, 'Zůstaň u stejné gumy'],
  ['činky vysoko nad cílem', { n: 'Tlaky nad hlavu s činkami 1,5 kg', kg: 1.5, reps: [20, 20, 20] }, 'těžší činky'],
];
for (const [name, e, text, not] of cases) {
  test(`rada u cviku: ${name}`, async ({ page }) => {
    await openApp(page, seed([e]));
    await openTab(page, 'gym');
    await page.locator('[data-gymsel="D"]').click();
    const card = page.locator('.gx', { hasText: (e as any).n });
    await expect(card.locator('.gtip')).toContainText(text);
    if (not) await expect(card.locator('.gtip')).not.toContainText(not);
    const box = card.locator('.harder');
    await expect(box).not.toHaveAttribute('open', '');
    await box.locator('summary').click();
    await expect(box.locator('li')).toHaveCount(3);
    await expect(box).toContainText('jen jednu změnu');
  });
}

test('u strojů rada na ztížení není', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'gym');
  await page.locator('[data-gymsel="A"]').click();
  await expect(page.locator('.gx', { hasText: 'Leg press' }).locator('.harder')).toHaveCount(0);
});
