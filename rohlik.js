/* Konkrétní výrobky na Rohlíku (ověřeno v prosinci 2026). g = velikost balení, 0 = počítá se podle balení v appce. */
window.ROHLIK = {
  "Kuřecí prsa (syrová)": { url: "https://www.rohlik.cz/1353879-kureci-prsni-rizky-od-ceskeho-vyrobce", name: "Kuřecí prsní řízky", g: 480 },
  "Kuřecí stehna bez kůže a kosti (syrová)": { url: "https://www.rohlik.cz/1354309-vodnanske-kure-kureci-stehenni-rizky", name: "Vodňanské kuře stehenní řízky", g: 600 },
  "Hovězí mleté libové (syrové)": { url: "https://www.rohlik.cz/1476272-dobre-reznictvi-hovezi-mlete-podil-tuku-10", name: "Dobré řeznictví mleté, 10 % tuku", g: 300 },
  "Losos filet (syrový)": { url: "https://www.rohlik.cz/1353915-norsky-losos-filet-s-kuzi", name: "Norský losos filet s kůží", g: 300 },
  "Vepřová panenka (syrová)": { url: "https://www.rohlik.cz/1384964-veprova-panenska-svickova", name: "Vepřová panenská svíčková", g: 610 },
  "Krůtí prsa (syrová)": { url: "https://www.rohlik.cz/1448831-ceska-kruta-kruti-prsa", name: "Česká krůta, krůtí prsa", g: 660 },
  "Šunka vepřová nejvyšší jakosti": { url: "https://www.rohlik.cz/1410543-dacello-veprova-sunka-nejvyssi-jakosti-se-snizenym-obsahem-soli-92", name: "Dacello šunka, méně soli", g: 100 },
  "Tvaroh netučný": { url: "https://www.rohlik.cz/1469745-miil-tvaroh-odtucneny", name: "Miil tvaroh odtučněný", g: 250 },
  "Tvarohová svačinka zahradní směs": { url: "https://www.rohlik.cz/712375-milko-svacinka-zeleninovy-tvaroh-zahradni-smes", name: "Milko Svačinka zahradní směs", g: 140 },
  "Skyr bílý": { url: "https://www.rohlik.cz/1481959-ehrmann-high-protein-skyr-natural", name: "Ehrmann skyr natural", g: 450 },
  "Eidam 30 %": { url: "https://www.rohlik.cz/1413424-miil-eidam-30-platky", name: "Miil eidam 30 % plátky", g: 100 },
  "Mozzarella light": { url: "https://www.rohlik.cz/1451465-miil-mozzarella-light", name: "Miil mozzarella light", g: 125 },
  "Cottage sýr": { url: "https://www.rohlik.cz/1442421-miil-cottage-syr", name: "Miil cottage", g: 200 },
  "Mléko polotučné 1,5 %": { url: "https://www.rohlik.cz/1406203-miil-cerstve-mleko-polotucne-1-5-tuku", name: "Miil čerstvé mléko 1,5 %, 1 l", g: 0 },
  "Vejce": { url: "https://www.rohlik.cz/1394444-schubert-podestylkova-vejce-cerstva-m", name: "Schubert vejce M, 10 ks", g: 0 },
  "Toastový chléb celozrnný": { url: "https://www.rohlik.cz/1325065-oelz-super-soft-sandwich-celozrnny-toustovy-chleb", name: "Ölz celozrnný toustový chléb", g: 375 },
  "Celozrnná tortilla": { url: "https://www.rohlik.cz/1469428-el-grito-tortilla-celozrnna-25-cm-6-ks", name: "El Grito celozrnná tortilla, 6 ks", g: 360 },
  "Hummus": { url: "https://www.rohlik.cz/1484286-pappudia-bio-hummus-natur", name: "Pappudia BIO hummus natur", g: 200 },
  "Brokolice": { url: "https://www.rohlik.cz/709025-brokolice-1-ks-cca-500-g", name: "Brokolice, kus", g: 500 },
  "Lesní ovoce (mražené)": { url: "https://www.rohlik.cz/1419923-agro-jesenice-lesni-smes", name: "Agro Jesenice lesní směs", g: 200 },
  "Hrášek (mražený)": { url: "https://www.rohlik.cz/1419931-agro-jesenice-cesky-hrasek", name: "Agro Jesenice český hrášek", g: 350 },
  "Zelené fazolky (mražené)": { url: "https://www.rohlik.cz/1419930-agro-jesenice-fazolka-zelena-cela", name: "Agro Jesenice fazolka zelená", g: 400 },
  "Rajčatové pasírované (passata)": { url: "https://www.rohlik.cz/1457810-kitchin-passata-di-pomodoro-loupana-pasirovana-rajcata", name: "Kitchin passata", g: 500 },
  "Rýže basmati (suchá)": { url: "https://www.rohlik.cz/1454458-kitchin-ryze-basmati", name: "Kitchin rýže basmati", g: 500 },
  "Ovesné vločky": { url: "https://www.rohlik.cz/1454579-yutto-celozrnne-ovesne-vlocky", name: "Yutto celozrnné ovesné vločky", g: 500 },
  "Kukuřice (okapaná)": { url: "https://www.rohlik.cz/1457739-kitchin-kukurice-cukrova-v-mirne-slanem-nalevu", name: "Kitchin kukuřice v nálevu", g: 0 },
  "Červené fazole (okapané)": { url: "https://www.rohlik.cz/1440197-kitchin-cervene-fazole-kidney-v-mirne-slanem-nalevu", name: "Kitchin červené fazole v nálevu", g: 0 },
  "Celozrnné těstoviny (suché)": { url: "https://www.rohlik.cz/1440355-kitchin-bio-fusilli-n-160-celozrnne", name: "Kitchin BIO celozrnné fusilli", g: 500 },
};

// Koření a dochucení: co je jen v postupu, a ne v surovinách. [název do nákupu, podle čeho se v postupu pozná]
window.SPICES = [
  ["Bazalka", /bazalk/i], ["Bobkový list", /bobkov/i], ["Citron", /citron/i], ["Česnek", /česnek/i], ["Hořčice", /hořčic/i], ["Chilli", /chilli/i],
  ["Kari koření", /kari/i], ["Kmín", /kmín/i], ["Majoránka", /majoránk/i], ["Ocet", /(^|[^a-zá-ž])(ocet|oct[aeu])/i], ["Oregano", /oregan/i],
  ["Pažitka", /pažitk/i], ["Petrželka", /petržel/i], ["Skořice", /skořic/i], ["Sójová omáčka", /sójov/i], ["Sušené bylinky", /bylin/i], ["Tymián", /tymián/i],
  ["Uzená paprika", /uzen[a-zá-ž]+ paprik/i], ["Sladká paprika", /sladk[a-zá-ž]+ papri|(okořeň(?! a opeč)|osol|posyp|potři|solí|olejem|kmínem)[^.]*[ (]paprik/i], ["Zázvor", /zázvor/i],
];
// meals: jídla týdne, stepsOf: jídlo → kroky postupu. Vrátí [{ n, dishes }], bez toho, co už je v surovinách.
window.spicesFor = (meals, stepsOf) => {
  const has = new Set(meals.flatMap(m => m.items.filter(i => i[1]).map(i => i[0]))), dishes = [...new Set(meals.map(m => m.dish))];
  return window.SPICES.filter(([n]) => !has.has(n)).map(([n, re]) => ({ n, dishes: dishes.filter(d => (stepsOf(d) || []).some(s => re.test(n === "Sladká paprika" ? s.replace(/uzen[a-zá-ž]+ paprik/gi, "") : s))) }))
    .filter(x => x.dishes.length).sort((a, b) => a.n.localeCompare(b.n, "cs"));
};
