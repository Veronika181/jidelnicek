import { test, expect, openApp, openTab, stored } from './fixtures';
import type { Page } from '@playwright/test';

const open = async (page: Page, data = {}) => { await openApp(page, data); await openTab(page, 'learn'); await page.locator('[data-lpart="study"]').click(); };

test('studium má u každého tématu poznámky a otázky se třemi různými možnostmi', async ({ page }) => {
  await openApp(page);
  const bad = await page.evaluate(() => (window as any).STUDY.flatMap((m: any) => [
    ...(m.notes.length < 5 || m.q.length < 17 ? [m.id] : []),
    ...m.q.filter((q: any) => q.length !== 3 || new Set(q[1]).size !== 3 || !q[2]).map((q: any) => q[0])]));
  expect(bad).toEqual([]);
});

test('kvíz tématu uloží výsledky a chyby jdou zopakovat', async ({ page }) => {
  await open(page);
  await page.evaluate(() => document.querySelectorAll('#view .ltopic').forEach(d => { (d as HTMLDetailsElement).open = true; }));
  await page.locator('.llist [data-study="ziviny"]').click();
  await page.locator('[data-squiz]').click();
  for (let i = 0; i < 17; i++) {
    await page.locator(`[data-sans="${i ? 0 : 1}"]`).click(); // první schválně špatně
    if (!i) await expect(page.locator('#lres')).toContainText('Správně je:');
    await page.locator('[data-snext]').click();
  }
  await expect(page.locator('#learn')).toContainText('16 z 17 správně (94 %)');
  await expect(page.locator('#learn .snotes li')).toHaveCount(1);
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('.llist [data-study="ziviny"]')).toContainText('16 / 17');
  await page.locator('[data-badq]').click();
  await page.locator('[data-sans="0"]').click();
  await page.locator('[data-snext]').click();
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('.llist [data-study="ziviny"]')).toContainText('umím');
  await expect(page.locator('[data-badq]')).toHaveCount(0);
  await page.reload();
  expect(Object.values((await stored(page)).study)).toEqual(Array(17).fill(1));
});

test('zkouška nanečisto má 24 otázek ze všech témat a pamatuje si nejlepší výsledek', async ({ page }) => {
  await open(page);
  await page.locator('[data-exam]').click();
  await expect(page.locator('#learn')).toContainText('otázka 1 z 24');
  for (let i = 0; i < 24; i++) { await page.locator('[data-sans="0"]').click(); await page.locator('[data-snext]').click(); }
  await expect(page.locator('#learn')).toContainText('Zkouška nanečisto by vyšla');
  const { study } = await stored(page);
  expect(study.exam).toBe(100);
  expect(new Set(Object.keys(study).filter(k => k !== 'exam').map(k => k.split('.')[0])).size).toBe(24);
});

test('cvičný klient zkontroluje výpočet a ukáže postup', async ({ page }) => {
  await open(page);
  await page.locator('#view [data-client]').click();
  const text = (await page.locator('#learn > p').first().textContent())!;
  const [age, cm, kg] = text.match(/\d+/g)!.map(Number), act = Number(text.match(/Aktivita (1,\d)/)![1].replace(',', '.'));
  const bmr = 10 * kg + 6.25 * cm - 5 * age + (text.startsWith('Žena') ? -161 : 5), loss = text.includes('zhubnout');
  const fill = (k: string, v: number) => page.locator(`[data-cl="${k}"]`).fill(String(Math.round(v * 10) / 10).replace('.', ','));
  await fill('bmi', kg / (cm / 100) ** 2);
  await fill('bmr', bmr);
  await fill('tdee', bmr * act);
  await fill('goal', bmr * act - (loss ? 500 : 0));
  await fill('prot', 5); // schválně špatně
  await page.getByRole('button', { name: 'Zkontrolovat' }).click();
  await expect(page.locator('#lres')).toContainText('4 z 5 správně');
  await expect(page.locator('[data-clres="prot"]')).toContainText(`Vychází ${Math.round(kg * (loss ? 1.6 : 1.2))}`);
  await page.locator('#modal [data-client]').click();
  await expect(page.locator('#lres')).toBeEmpty();
});

test('témata do hloubky mají výklad, kvíz a nikde se neopakuje otázka', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const S = (window as any).STUDY, D = S.filter((m: any) => m.deep), q = S.flatMap((m: any) => m.q.map((x: any) => x[0]));
    return { n: D.length, ids: new Set(S.map((m: any) => m.id)).size, dup: q.filter((x: string, i: number) => q.indexOf(x) !== i),
      short: D.filter((m: any) => m.more.length !== 6 || m.q.length !== 23 || m.more.some((x: any) => x[1].length < 500)).map((m: any) => m.id) };
  });
  expect(r).toEqual({ n: 16, ids: 28, dup: [], short: [] });
  await page.evaluate(() => document.querySelectorAll('#view .ltopic').forEach(d => { (d as HTMLDetailsElement).open = true; }));
  await page.locator('.llist [data-study="streva"]').click();
  await expect(page.locator('#learn .smore h4')).toHaveCount(6);
  await page.locator('#learn [data-squiz]').click();
  await expect(page.locator('#learn')).toContainText('otázka 1 z 23');
});

test('slovníček je podle abecedy a vejde se na mobil', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const l = page.locator('#view details:has(.terms)');
  await l.evaluateAll(a => a.forEach(x => { (x as HTMLDetailsElement).open = true; }));
  const t = await page.locator('.terms dt').allTextContents();
  expect(t).toEqual(t.slice().sort((a, b) => a.localeCompare(b, 'cs')));
  expect(t.length).toBe(await page.evaluate(() => (window as any).TERMS.length));
  expect(new Set(t).size).toBe(t.length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test('stránka Výživa je krátká, skupiny zůstanou otevřené a tlačítko vede na rozdělané téma', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, { study: { 'traveni.0': 1 } });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(2400);
  await expect(page.locator('#view .btn[data-study]')).toContainText('Pokračovat: Trávicí soustava');
  await page.locator('[data-ltopic="s-hloubka"] > summary').click();
  await page.locator('[data-ltopic="s-hloubka"] [data-study="streva"]').click();
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await expect(page.locator('[data-ltopic="s-hloubka"] [data-study="streva"]')).toBeVisible();
  await expect(page.locator('[data-ltopic="s-zaklad"]')).not.toHaveAttribute('open', '');
});

test('nové otázky jsou až za staršími, uložené výsledky tak dál sedí', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => { const at = (id: string, i: number) => (window as any).STUDY.find((m: any) => m.id === id).q[i][0]; return [at('ziviny', 10), at('ziviny', 11), at('senior', 13), at('senior', 14)]; });
  expect(r).toEqual(['Kterým tukům se vyhnout co nejvíc?', 'Kolik kcal je 1 000 kJ?', 'Proč je riziková sůl s draslíkem?', 'Co je sarkopenická obezita?']);
});
