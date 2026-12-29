import { test, expect, openApp, openTab, stored } from './fixtures';

const mockVoice = (page: any) => page.addInitScript(() => {
  const w = window as any; w.said = []; w.stopped = 0;
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speaking: false, getVoices: () => [], cancel() { w.stopped++; }, speak(u: any) { w.said.push(u.text); } } });
  w.SpeechSynthesisUtterance = function (this: any, t: string) { this.text = t; };
});
const last = (page: any) => page.evaluate(() => (window as any).said.at(-1));
const start = async (page: any, id: string) => { await page.locator('#beltMore > summary').click(); await page.locator(`[data-beltstart="${id}"]`).click(); };

test('hlas řekne zrychlit, zpomalit i konec a jde vypnout', async ({ page }) => {
  await mockVoice(page); await openApp(page); await openTab(page, 'gym'); await start(page, 'stridava');
  const skip = page.locator('[data-run="skip"]');
  expect(await last(page)).toContain('Začínáme.');
  await skip.click(); expect(await last(page)).toContain('Zrychli na 4 až 4,5.');
  await skip.click(); expect(await last(page)).toContain('Zpomal na 2,5 až 3.');
  await page.locator('[data-run="voice"]').click();
  await expect(page.locator('[data-run="voice"]')).toContainText('Hlas vypnutý');
  const n = await page.evaluate(() => (window as any).said.length);
  await skip.click(); expect(await page.evaluate(() => (window as any).said.length)).toBe(n);
  expect((await stored(page)).belt.mute).toBe(true);
  await page.locator('[data-run="voice"]').click();
  while (await skip.count()) await skip.click();
  expect(await last(page)).toContain('Hotovo');
});

test('hlas se ozve sám, když část doběhne', async ({ page }) => {
  await mockVoice(page); await page.clock.install({ time: new Date('2027-01-06T12:00:00+01:00') });
  await openApp(page); await openTab(page, 'gym'); await start(page, 'stridava');
  await page.clock.fastForward(300000); await page.clock.runFor(1500);
  expect(await last(page)).toContain('Zrychli');
  const s = await page.evaluate(() => (window as any).stopped);
  await page.locator('[data-run="pause"]').click();
  expect(await page.evaluate(() => (window as any).stopped)).toBeGreaterThan(s);
});

test('u Pásu a posílení řekne zastavit a pak zpátky na pás', async ({ page }) => {
  await mockVoice(page); await openApp(page); await openTab(page, 'gym'); await start(page, 'kombi');
  await page.locator('[data-run="skip"]').click(); expect(await last(page)).toContain('Zastav pás a slez. dvakrát 12 dřepů');
  await page.locator('[data-run="skip"]').click(); expect(await last(page)).toContain('Zpátky na pás.');
});

test('vlastní rychlosti se uloží a ukážou v rozpisu i odpočtu, nesmysl neprojde', async ({ page }) => {
  await mockVoice(page); await openApp(page); await openTab(page, 'gym');
  await page.locator('#beltSet > summary').click();
  const slow = page.locator('[data-beltkmh="slow"]'), fast = page.locator('[data-beltkmh="fast"]');
  await slow.fill('2.4'); await slow.blur(); await fast.fill('3.8'); await fast.blur();
  expect((await stored(page)).belt).toMatchObject({ slow: 2.4, fast: 3.8 });
  await fast.fill('2'); await fast.blur(); await expect(fast).toHaveValue('3.8');
  await slow.fill('25'); await slow.blur(); await expect(slow).toHaveValue('2.4');
  await expect(page.locator('[data-beltparts="stridava"]')).toContainText('3,8 km/h');
  await page.reload(); await start(page, 'stridava');
  await page.locator('[data-run="skip"]').click();
  await expect(page.locator('#runner .kmh')).toHaveText('3,8 km/h');
  expect(await last(page)).toContain('Zrychli na 3,8.');
  await page.locator('[data-run="skip"]').click();
  await expect(page.locator('#runner .kmh')).toHaveText('2,4 km/h');
});

test('bez podpory hlasu trénink běží dál a na 320 px se vše vejde', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }));
  await page.setViewportSize({ width: 320, height: 700 });
  await openApp(page); await openTab(page, 'gym');
  await page.locator('#beltSet > summary').click();
  await expect(page.locator('[data-beltvoice]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await start(page, 'stridava'); await page.locator('[data-run="skip"]').click();
  await expect(page.locator('#runner')).toContainText('Svižně 1 z 5');
});
