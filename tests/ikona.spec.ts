import { test, expect, openApp } from './fixtures';

test('ikony z manifestu i pro iPhone existují a mají správnou velikost', async ({ page }) => {
  await openApp(page);
  const list = await page.evaluate(async () => {
    const m = await (await fetch('manifest.webmanifest')).json();
    const all = [...m.icons.map((i: any) => [i.src, parseInt(i.sizes)]), [document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')!.href, 180],
      // staré názvy: telefon si starou stránku chvíli pamatuje a bez obrázku by ukázal jen písmeno
      ['icon-192.png', 192], ['icon-512.png', 512]];
    return Promise.all(all.map(([src, size]: any) => new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth === size && i.naturalHeight === size); i.onerror = () => ok(src); i.src = src; })));
  });
  expect(list).toEqual([true, true, true, true, true, true]);
});
