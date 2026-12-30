import { test as base, expect, type Page } from '@playwright/test';

export const KEY = 'jidelnicek-v1';
/** Pevné datum: středa 6. 1. 2027, třetí den Týdne 1. */
export const TODAY = '2027-01-06';

/** Vymyšlená osoba, žádné skutečné údaje. */
export const profile = {
  weight: '90', height: '170', age: '35', goal: '75',
  act: 1.3, deficit: 600, prot: 1.7, fatPct: 30, husband: 1.5, planStart: '2027-01-04',
  fullMeals: true, // karty jídel se vším; krátké karty mají vlastní testy
};

/** Připraví data v localStorage (jen při prvním načtení, aby šel testovat i reload) a otevře appku. */
export async function openApp(page: Page, data: Record<string, unknown> = {}) {
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  }, [KEY, JSON.stringify({ profile, backupSnooze: new Date(`${TODAY}T08:00:00`).getTime(), ...data })]);
  await page.goto('/');
}

export const stored = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), KEY);
export const openTab = (page: Page, tab: string) => page.locator(`.tabs [data-tab="${tab}"]`).click();

/** Recepty se ukazují po 30, tohle rozbalí všechny. */
export const allRecipes = async (page: Page) => { while (await page.locator('#rmore').isVisible()) await page.locator('#rmore').evaluate((b: HTMLElement) => b.click()); };
/** Lekce jsou sbalené podle témat, tohle otevře to, kde lekce je. */
export const lessonTopic = async (page: Page, id: string) => { const d = page.locator('.ltopic', { has: page.locator(`[data-lesson="${id}"]`) }); if (!(await d.evaluate((e: HTMLDetailsElement) => e.open))) await d.locator('summary').click(); };

/** Testy běží potichu: skutečný hlas ani pípání se neozve. Test, který hlas kontroluje, si ho nahradí vlastní napodobeninou. */
export const muted = () => {
  const w = window as any;
  if (w.SpeechSynthesis) w.SpeechSynthesis.prototype.speak = () => {};
  for (const n of ['OscillatorNode', 'AudioScheduledSourceNode', 'AudioBufferSourceNode']) if (w[n]) w[n].prototype.start = () => {};
  if (w.HTMLMediaElement) w.HTMLMediaElement.prototype.play = () => Promise.resolve();
};

export const test = base.extend<{ jsErrors: string[] }>({
  // Každý test spadne, když appka vyhodí chybu v JavaScriptu.
  jsErrors: [async ({ page }, use) => {
    await page.context().addInitScript(muted);
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date(`${TODAY}T09:00:00+01:00`));
    await use(errors);
    expect(errors, 'chyby v JavaScriptu').toEqual([]);
  }, { auto: true }],
});
export { expect };
