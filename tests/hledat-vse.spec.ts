import { test, expect, openApp, openTab } from './fixtures';

test('každé místo z mapy appky se opravdu otevře', async ({ page }) => {
  test.setTimeout(90000);
  await openApp(page);
  await page.evaluate(() => { window.print = () => {}; });
  await page.locator('#findBtn').click();
  const n = await page.locator('#afound [data-af]').count();
  expect(n).toBeGreaterThan(55);
  const bad: string[] = [];
  await page.keyboard.press('Escape');
  for (let i = 0; i < n; i++) {
    await page.locator('#findBtn').click();
    const b = page.locator(`#afound [data-af="${i}"]`), name = await b.textContent();
    const res = await b.evaluate((x: HTMLElement) => {
      document.querySelector('#toast')?.setAttribute('class', '');
      x.click();
      const m = document.querySelector('#modal') as HTMLDialogElement, f = document.querySelector('.flashy');
      return { modal: m.open && !m.querySelector('#appfind'), flash: !!f && f.getBoundingClientRect().height > 0, tab: document.querySelector('.tabs .active')?.getAttribute('data-tab') };
    });
    const plain = /na dnes|Nákupní seznam|📚 Lekce|Výživa do hloubky|💪 Svaly|📝 Zkouška|Celý týden|celý měsíc|Vytisknout týden|Recepty do fritézy|Sous-vide recepty|Nestihla jsem|Roční období|Vlastní recept|zbytky/.test(name!);
    if (!res.modal && !res.flash && !plain) bad.push(`${name}: ${JSON.stringify(res)}`);
    if (res.modal) await page.keyboard.press('Escape');
  }
  expect(bad).toEqual([]);
});

test('jídelníček na dnes přeskočí z jiného týdne na dnešek', async ({ page }) => {
  await openApp(page);
  await page.locator('.top select').first().selectOption('2'); await page.locator('[data-pv="week"]').click();
  await page.locator('#findBtn').click(); await page.locator('#aq').fill('na dnes');
  await page.locator('#afound [data-af="0"]').click();
  await expect(page.locator('.hero .eyebrow')).toContainText(/dnes/i);
});

test('hledání najde místo, recept, cvik i pojem bez háčků', async ({ page }) => {
  await openApp(page);
  await page.locator('#findBtn').click();
  await page.locator('#aq').fill('tunak');
  await expect(page.locator('#afound')).toContainText('🍽️ Recepty');
  await page.locator('#afound [data-afrec]').first().click();
  await expect(page.locator('#modal .steps').first()).toBeVisible();
  await page.getByRole('button', { name: 'Zavřít' }).click();
  await page.locator('#findBtn').click();
  await expect(page.locator('#aq')).toHaveValue('tunak');
  await page.locator('#aq').fill('leg press');
  await expect(page.locator('#afound')).toContainText('🏋️ Cviky');
  await page.locator('#aq').fill('dziny');
  await page.locator('#afound [data-af]').first().click();
  await expect(page.locator('#fitCard')).toBeInViewport();
  await page.locator('#findBtn').click();
  await page.locator('#aq').fill('<b>xyzq');
  await expect(page.locator('#afound')).toContainText('Nic jsem nenašla');
});

test('v den fitka je trénink nad chozením, po zapsání zase pod ním', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-08T06:00:00+01:00'));
  await openApp(page, { profile: { gymDays: '4', planStart: '2027-01-04' } }); await openTab(page, 'gym');
  const above = () => page.evaluate(() => document.querySelector('#todayGym')!.getBoundingClientRect().top < document.querySelector('#belt')!.getBoundingClientRect().top);
  expect(await above()).toBe(true);
  await page.evaluate(() => { const s = JSON.parse(localStorage['jidelnicek-v1']); s.workouts = [{ date: '2027-01-08', plan: 'A', ex: [] }]; localStorage['jidelnicek-v1'] = JSON.stringify(s); });
  await page.reload(); await openTab(page, 'gym');
  expect(await above()).toBe(false);
});

for (const theme of ['light', 'dark']) test(`lupa se vejde do hlavičky na 320 px (${theme})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ colorScheme: theme as 'light' });
  await openApp(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const b = (await page.locator('#findBtn').boundingBox())!; expect(Math.round(b.width)).toBeGreaterThanOrEqual(44); expect(Math.round(b.height)).toBeGreaterThanOrEqual(44);
  await page.locator('#findBtn').click(); await page.locator('#aq').fill('bilkoviny');
  expect(await page.evaluate(() => { const m = document.querySelector('#modal')!; return m.scrollWidth - m.clientWidth; })).toBeLessThanOrEqual(1);
});
