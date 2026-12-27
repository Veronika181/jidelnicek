import { test, expect, openApp } from './fixtures';

const modal = '#meat';
test.describe('Maso na celý týden', () => {
  test('rozdělí maso na sáčky pro oba a mleté do sous-vide nedá', async ({ page }) => {
    await openApp(page);
    await page.locator('[data-meat]').click();
    const li = page.locator(`${modal} .mlist`).first().locator('li');
    await expect(li).toHaveCount(4); // stehna, kari, paprika, losos
    // 140 g já + 210 g manžel, dva dny
    await expect(li.filter({ hasText: 'St + Čt' })).toContainText('2 sáčky po 350 g');
    await expect(li.filter({ hasText: 'St + Čt' })).toContainText('já 140 g + manžel 210 g');
    await expect(li.filter({ hasText: 'boloňskou' })).toHaveCount(0);
    await expect(page.locator(`${modal} .mlist`).nth(1)).toContainText('boloňskou');
    await expect(page.locator(modal)).toContainText('znovu ho nemraz');
    await page.locator('[data-meatmode="cooked"]').click();
    await expect(page.locator(modal)).toContainText('30 minut do vody s ledem');
    await page.locator('[data-meatnext]').click();
    await expect(page.locator(modal)).toContainText('Kup mražené');
  });

  test('po zaškrtnutí připomene každý večer správný sáček', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('#prepCard')).not.toContainText('Z mrazáku do lednice');
    await page.locator('[data-meat]').click();
    await page.locator('[data-meaton]').check();
    await page.getByRole('button', { name: 'Zavřít' }).click();
    // středa večer: na čtvrtek druhý sáček kari
    await expect(page.locator('#prepCard')).toContainText('Z mrazáku do lednice');
    await expect(page.locator('#prepCard')).toContainText('Kuřecí kari');
    await expect(page.locator('#prepCard')).toContainText('350 g');
    await page.reload();
    await page.locator('[data-meat]').click();
    await expect(page.locator('[data-meaton]')).toBeChecked();
    await page.locator('[data-meaton]').uncheck();
    await expect(page.locator('#prepCard')).not.toContainText('Z mrazáku do lednice');
  });

  test('na 320 px nic nepřetéká', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openApp(page);
    await page.locator('[data-meat]').click();
    expect(await page.locator('#modal').evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(0);
  });
});

test('oběd ukáže moji porci a zvlášť manželovu, snídaně jen moji', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openApp(page);
  const lunch = page.locator('.meal', { hasText: 'Kuřecí kari' }).locator('.ingr li', { hasText: 'Kuřecí prsa' });
  await expect(lunch.locator('b')).toHaveText(['140 g', '210 g']);
  await expect(page.locator('.meal').first().locator('.ingr li').first().locator('b')).toHaveCount(1);
});

test('tisk s recepty má každé jídlo jednou, porce zvlášť a u vaření postup', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { (window as any).printed = document.querySelector('#report')!.innerHTML; }; });
  await openApp(page);
  await page.locator('[data-printrec]').click();
  await page.waitForFunction(() => (window as any).printed);
  const rec = page.locator('#report .rp-rec');
  await expect(rec).toHaveCount(20);
  const kari = rec.filter({ hasText: 'Kuřecí kari' });
  expect(await kari.locator('tr', { hasText: 'Kuřecí prsa' }).locator('td').allTextContents()).toEqual(['Kuřecí prsa (syrová)', '140 g', '210 g', '700 g']);
  expect(await rec.evaluateAll(x => x.filter(r => !r.querySelector('ol')).map(r => r.querySelector('h2')!.textContent!).filter(t => !t.includes('Svačina')))).toEqual([]);
});

test('manžel se počítá jen na obědy, i v dřív upraveném týdnu', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => (window as any).WEEKS.flatMap((w: any) => w.days.flatMap((d: any) => d.meals.filter((m: any) => m.husband !== (m.meal === 'Oběd')).map((m: any) => m.dish))))).toEqual([]);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('jidelnicek-v1')!), w = JSON.parse(JSON.stringify((window as any).WEEKS[0]));
    w.days.forEach((d: any) => { d.meals[4].husband = true; });
    s.plans = { '0@zima': w };
    localStorage.setItem('jidelnicek-v1', JSON.stringify(s));
  });
  await page.reload();
  await expect(page.locator('.husline')).toHaveCount(1);
  // večeře se dál vaří na dva dny, jen pro mě
  await page.locator('[data-tile="cook"]').click();
  await expect(page.locator('.cookrow', { hasText: 'Zapečené těstoviny' })).toContainText('uvař na 2 dny');
  await expect(page.locator('.cookrow', { hasText: 'Zapečené těstoviny' })).not.toContainText('pro vás dva');
  await expect(page.locator('.cookrow', { hasText: 'Kuřecí kari' })).toContainText('pro vás dva');
});
