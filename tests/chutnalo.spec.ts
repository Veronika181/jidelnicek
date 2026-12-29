import { type Page } from '@playwright/test';
import { test, expect } from './fixtures';

const profil = { weight: '90', height: '170', age: '35', goal: '75', act: 1.3, deficit: 600, prot: 1.7, fatPct: 30, planStart: '2027-01-04', meName: 'Alena', husName: 'Karel' };
const data = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('jidelnicek-v1')!));

async function start(page: Page, extra: object = {}, p: object = {}) {
  await page.clock.setFixedTime(new Date('2027-01-04T12:30:00+01:00'));
  await page.goto('/');
  await page.evaluate(s => localStorage.setItem('jidelnicek-v1', JSON.stringify(s)), { profile: { ...profil, ...p }, ...extra });
  await page.reload();
}

test('po jídle ohodnotí každý zvlášť a hodnocení zůstane', async ({ page }) => {
  await start(page);
  const obed = page.locator('.meal').nth(2);
  await expect(obed.locator('.rate')).toHaveCount(0); // až po jídle
  await obed.locator('[data-eat]').click();
  await obed.getByRole('button', { name: 'Alena: chutná', exact: true }).click();
  await obed.getByRole('button', { name: 'Karel: nechutná' }).click();
  await page.reload();
  const s = await data(page), dish = Object.keys(s.fav)[0];
  expect(s.fav[dish]).toBe(1);
  expect(s.favHus[dish]).toBe(-1);
  await expect(page.locator('.meal').nth(2).locator('.rate')).toHaveCount(0); // hotovo, už se neptá
});

test('co nechutná, jde vyměnit na oba dny a vrátit zpět', async ({ page }) => {
  await start(page);
  const obed = page.locator('.meal').nth(2);
  const dish = (await obed.locator('.dish').innerText()).trim();
  await page.evaluate(d => { const s = JSON.parse(localStorage.getItem('jidelnicek-v1')!); s.favHus = { [d]: -1 }; localStorage.setItem('jidelnicek-v1', JSON.stringify(s)); }, dish);
  await page.reload();
  await expect(obed.locator('.altbox')).toContainText('Karel');
  const kcal = parseInt((await obed.locator('.kc').innerText()).replace(/\s/g, ''));
  await obed.locator('[data-swapbad]').click();
  await expect(obed.locator('.dish')).not.toHaveText(dish);
  const nove = await obed.locator('.dish').innerText();
  expect(Math.abs(parseInt((await obed.locator('.kc').innerText()).replace(/\s/g, '')) - kcal)).toBeLessThan(kcal * .2);
  await page.locator('[data-day="1"]').click();
  await expect(obed.locator('.dish')).toHaveText(nove);
  await page.getByRole('button', { name: 'Zpět' }).click();
  await expect(obed.locator('.dish')).toHaveText(dish);
});

test('nový týden vynechá, co nechutná jednomu, ale jen u společných jídel', async ({ page }) => {
  await start(page);
  // všechno kromě dvaceti jídel mu nechutná
  const { bad, snid } = await page.evaluate(() => {
    const all = new Set<string>(), snid = new Set<string>();
    (window as any).WEEKS.forEach((w: any) => w.days.forEach((d: any) => d.meals.forEach((m: any) => { if (/Oběd|Večeře/.test(m.meal)) all.add(m.dish); if (m.meal === 'Snídaně') snid.add(m.dish); })));
    return { bad: [...all], snid: [...snid] };
  });
  await page.evaluate(([b, s]) => {
    const o = JSON.parse(localStorage.getItem('jidelnicek-v1')!); o.favHus = Object.fromEntries([...b, ...s].map(d => [d, -1])); o.profile.husMeals = 'main';
    localStorage.setItem('jidelnicek-v1', JSON.stringify(o));
  }, [bad, snid] as const);
  await page.reload();
  await page.locator('.moreacts summary').click();
  await page.locator('[data-gen]').click();
  await page.locator('[data-m="gen"]').click();
  const wk = (await data(page)).customWeeks[0];
  const mains = wk.days.flatMap((d: any) => d.meals.filter((m: any) => /Oběd|Večeře/.test(m.meal)).map((m: any) => m.dish));
  expect(mains.filter((d: string) => bad.includes(d))).toEqual([]);
  await expect(page.locator('.altbox')).toHaveCount(0); // snídaně jí jen ona, na jeho hlas se u ní nehledí
});

test('v receptu jdou změnit oba hlasy', async ({ page }) => {
  await start(page);
  await page.locator('.tabs [data-tab="recipes"]').click();
  await page.locator('[data-openrec]').first().click();
  const b = page.locator('#modal').getByRole('button', { name: 'Karel: chutná', exact: true });
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'true');
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'false');
});
