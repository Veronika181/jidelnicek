import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp, openTab } from './fixtures';

const tabs = ['plan', 'shop', 'weight', 'recipes', 'gym', 'learn', 'profile'];

for (const tab of tabs) {
  test(`záložka ${tab}: nepřetéká do strany a nemá vážné chyby přístupnosti`, async ({ page }) => {
    await openApp(page, { theme: 'light' });
    await openTab(page, tab);
    await expect(page.locator('#view > *').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const serious = violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map(v => `${v.id}: ${v.nodes.slice(0, 4).map(n => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}

for (const theme of ['light', 'dark']) {
  for (const accent of ['green', 'pink', 'blue', 'purple']) {
    test(`barva ${accent}, režim ${theme}: text je čitelný`, async ({ page }) => {
      await openApp(page, { theme, accent });
      const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(violations.flatMap(v => v.nodes.map(n => n.target.join(' ')))).toEqual([]);
    });
  }
}
