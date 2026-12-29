import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab, stored } from './fixtures';

const w = (...kg: number[]) => kg.map((k, i) => ({ date: `2027-01-0${i + 1}`, kg: k }));
const input = '#rewards summary';

test('odměnu si napíše předem, zůstane po obnovení a je zamčená', async ({ page }) => {
  await openApp(page);
  await openTab(page, 'weight');
  await expect(page.locator('#rewards')).toContainText('Napiš si');
  await page.locator(input).click();
  await page.locator('[data-rw="3"]').fill('<b>Masáž');
  await page.locator('[data-rw="3"]').blur();
  await expect(page.locator('#rwList li')).toContainText('<b>Masáž');
  await page.reload();
  await expect(page.locator('#rwList li')).toContainText('3 kg dole');
  await expect(page.locator('[data-rwgot]')).toHaveCount(0);
  await page.locator(input).click();
  await page.locator('[data-rw="3"]').fill('');
  await page.locator('[data-rw="3"]').blur();
  await expect(page.locator('#rwList li')).toHaveCount(0);
});

test('po splnění se připomene v jídelníčku a jde označit i vrátit', async ({ page }) => {
  await openApp(page, { weights: w(90, 88.5, 87), rewards: { 3: { n: 'Kino', at: 1 }, 5: { n: 'Boty', at: 1 } } });
  await expect(page.locator('#rwBox')).toContainText('3 kg dole: splněno! Zasloužíš si: Kino.');
  await page.locator('#rwBox [data-rwgot]').click();
  await expect(page.locator('#rwBox')).toBeEmpty();
  expect((await stored(page)).rewards['3'].got).toBe('2027-01-06');
  await page.locator('#toast button').click();
  await expect(page.locator('#rwBox')).toContainText('Kino');
  await openTab(page, 'weight');
  await expect(page.locator('#rwList li.hit')).toHaveCount(1);
  await page.locator('#rwList [data-rwgot]').click();
  await expect(page.locator('#rwList li.got')).toContainText('Kino');
});

test('těsně pod hranicí nic, odměna za 4 týdny nezávisí na váze', async ({ page }) => {
  await openApp(page, { weights: w(90, 87.1), rewards: { 3: { n: 'Kino', at: 1 }, m: { n: 'Výlet', at: 1 } } });
  await expect(page.locator('#rwBox')).toBeEmpty();
  await page.clock.setFixedTime(new Date('2027-02-01T09:00:00+01:00'));
  await page.reload();
  await expect(page.locator('#rwBox')).toContainText('První 4 týdny vydržím: splněno! Zasloužíš si: Výlet.');
});

test('při spojení dat platí novější úprava každé odměny', async ({ page }) => {
  await openApp(page, { savedAt: 1000, rewards: { 3: { n: 'Novější', at: 900 }, 5: { n: 'Staré', at: 1 } } });
  await openTab(page, 'profile');
  await page.locator('#importFile').setInputFiles({ name: 'd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'jidelnicek', savedAt: 5000, profile: (await stored(page)).profile, weights: [], rewards: { 3: { n: 'Dávné', at: 10 }, 5: { n: 'Nové', at: 50 } } })) });
  await expect.poll(async () => (await stored(page)).rewards['5'].n).toBe('Nové');
  expect((await stored(page)).rewards['3'].n).toBe('Novější');
});

for (const scheme of ['light', 'dark'] as const) test(`odměny na 320 px (${scheme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ colorScheme: scheme });
  await openApp(page, { weights: w(90, 87), rewards: { 3: { n: 'Víkendový pobyt v lázních s nejlepší kamarádkou', at: 1 }, 5: { n: 'X'.repeat(60), at: 1 } } });
  await openTab(page, 'weight');
  await page.locator(input).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await page.locator('#rewards :is(button, input)').evaluateAll(a => a.filter(b => b.getBoundingClientRect().height < 43.5).length)).toBe(0);
  expect((await new AxeBuilder({ page }).include('#rewards').withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map(v => v.id)).toEqual([]);
});
