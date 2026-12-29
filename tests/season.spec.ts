import { test, expect, openApp, openTab, profile, stored, allRecipes } from './fixtures';

const at = (page: any, day: string) => page.clock.setFixedTime(new Date(`${day}T09:00:00+01:00`));
const lunch = (page: any) => page.locator('.meal').nth(2);

test('každé období má platné výměny a dny s rozumnými kaloriemi', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate(() => {
    const w = window as any, out: string[] = [];
    const food = Object.fromEntries(w.FOODS.map((f: any) => [f.n, f])), rec = new Map(w.MORE_RECIPES.map((r: any) => [r.dish, r]));
    for (const n of Object.keys(w.SEASON_FOOD)) if (!food[n]) out.push(`potravina ${n}`);
    const months = Object.values(w.SEASONS).flatMap((s: any) => s.months).sort((a: any, b: any) => a - b);
    if (months.join() !== '1,2,3,4,5,6,7,8,9,10,11,12') out.push('měsíce');
    for (const [k, s] of Object.entries<any>(w.SEASONS)) w.WEEKS.forEach((wk: any, wi: number) => {
      const swap = s.swap[wi] || {}, dishes = new Set(wk.days.flatMap((d: any) => d.meals.map((m: any) => m.dish)));
      for (const a in swap) if (!dishes.has(a) || !rec.has(swap[a])) out.push(`${k} T${wi + 1}: ${a}`);
      wk.days.forEach((d: any) => {
        const items = d.meals.flatMap((m: any) => swap[m.dish] ? (rec.get(swap[m.dish]) as any).items : m.items);
        const kcal = items.reduce((x: number, [n, g]: any) => x + food[n].kcal * g / 100, 0);
        if (kcal < 1500 || kcal > 1700) out.push(`${k} T${wi + 1} ${d.day}: ${Math.round(kcal)}`);
      });
    });
    return out;
  });
  expect(bad).toEqual([]);
});

for (const [day, icon, dish] of [
  ['2027-01-06', '❄️ Zima', 'Sous-vide kuřecí kari'], ['2027-03-03', '🌷 Jaro', 'Sous-vide kuřecí kari'],
  ['2027-07-21', '☀️ Léto', 'Kuskus s kuřetem'], ['2027-09-15', '🍂 Podzim', 'Kuře s rýží a hráškem'],
]) {
  test(`období se přepne samo: ${icon}`, async ({ page }) => {
    await at(page, day);
    await openApp(page);
    await expect(page.locator('[data-season]')).toHaveText(icon);
    await expect(page.locator('.hero .eyebrow')).toContainText(/Týden 1 · Středa/i);
    await expect(lunch(page)).toContainText(dish);
  });
}

test('týden na přelomu měsíce se uprostřed nezmění', async ({ page }) => {
  // pondělí 31. 5. je ještě jaro, takže i úterý 1. 6.
  await at(page, '2027-06-01');
  await openApp(page);
  await expect(page.locator('[data-season]')).toHaveText('🌷 Jaro');
});

test('úprava v zimě zůstane pro zimu a léto nerozbije', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    const k = 'jidelnicek-v1', s = JSON.parse(localStorage.getItem(k)!), wk = JSON.parse(JSON.stringify((window as any).WEEKS[0]));
    wk.days[2].meals[2].dish = 'Moje zimní jídlo'; s.plans = { '0@zima': wk }; localStorage.setItem(k, JSON.stringify(s));
  });
  await page.reload();
  await expect(lunch(page)).toContainText('Moje zimní jídlo');
  await at(page, '2027-07-21');
  await page.reload();
  await expect(lunch(page)).toContainText('Kuskus s kuřetem');
  expect(Object.keys((await stored(page)).plans)).toEqual(['0@zima']);
});

test('ceny zeleniny se řídí sezónou, vlastní cena má přednost', async ({ page }) => {
  // cena za jedno balení rajčat, aby nezáleželo na množství v daném týdnu
  const perPack = async (day: string, extra = {}) => {
    await at(page, day);
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), ['jidelnicek-v1', JSON.stringify({ profile, ...extra })]);
    await page.reload();
    await openTab(page, 'shop');
    const row = page.locator('.shop-item', { has: page.locator('[data-price="Rajčata"]') });
    const text = await row.locator('.q > b').innerText();
    const kc = Number((await row.locator('[data-price]').textContent())!.replace(/[^0-9]/g, ''));
    return { inSeason: text.includes('🌱'), kc: kc / Number(text.match(/(\d+)/)![1]) };
  };
  await openApp(page);
  const summer = await perPack('2027-07-21'), winter = await perPack('2027-01-06');
  expect(summer.inSeason).toBe(true);
  expect(winter.inSeason).toBe(false);
  expect(winter.kc).toBeGreaterThan(summer.kc * 1.3);
  const own = { prices: { 'Rajčata': 100 } };
  const a = await perPack('2027-07-21', own), b = await perPack('2027-01-06', own);
  expect(Math.abs(a.kc - b.kc)).toBeLessThanOrEqual(1);
});

test('přehled období ukáže týdny a nic neuloží', async ({ page }) => {
  await openApp(page);
  await page.locator('.moreacts summary').click(); await page.locator('[data-season]').click();
  await expect(page.locator('#season h2')).toContainText('Zimní jídelníček');
  await page.locator('[data-seas="leto"]').click();
  await expect(page.locator('#season')).toContainText('Lečo s vejci');
  await expect(page.locator('#season')).toContainText('meloun vodní');
  expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  expect((await stored(page)).plans ?? {}).toEqual({});
});

test('recepty jdou vyfiltrovat na sezónní a základní jídla nezmizí', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'recipes');
  await allRecipes(page);
  for (const dish of ['Čočkový dál s chlebem', 'Zapečený květák se šunkou a sýrem', 'Kuřecí nudličky s rýží a zeleninou']) await expect(page.locator(`[data-openrec="${dish}"]`)).toHaveCount(1);
  await page.locator('[data-rf="🌱 V sezóně"]').click();
  await expect(page.locator('[data-openrec="Mandarinky s mandlemi"]')).toHaveCount(1);
  await allRecipes(page);
  await expect(page.locator('[data-openrec="Meloun s balkánským sýrem"]')).toHaveCount(0);
});
