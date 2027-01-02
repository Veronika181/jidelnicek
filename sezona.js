// Roční období: co je kdy v sezóně, jak se mění orientační cena a která jídla se v týdnech vymění.
// Ceny jsou odhad: [měsíce v sezóně, násobek v sezóně, násobek mimo sezónu]
window.SEASON_FOOD = {
  "Rajčata": [[6, 7, 8, 9, 10], .75, 1.25], "Cherry rajčata": [[6, 7, 8, 9, 10], .75, 1.2], "Okurka salátová": [[5, 6, 7, 8, 9], .7, 1.3],
  "Paprika": [[7, 8, 9, 10], .8, 1.2], "Cuketa": [[6, 7, 8, 9, 10], .7, 1.4], "Ledový salát": [[5, 6, 7, 8, 9, 10], .8, 1.2],
  "Ředkvičky": [[4, 5, 6, 9, 10], .8, 1.2], "Polníček": [[10, 11, 12, 1, 2, 3, 4], .9, 1.15], "Rukola": [[4, 5, 6, 7, 8, 9, 10], .85, 1.15], "Brokolice": [[6, 7, 8, 9, 10, 11], .85, 1.15],
  "Květák": [[5, 6, 7, 8, 9, 10, 11], .8, 1.3], "Jahody": [[5, 6, 7], .7, 1.3], "Nektarinka": [[6, 7, 8, 9], .85, 1.7], "Meloun vodní": [[6, 7, 8, 9], .8, 2],
  "Hroznové víno": [[8, 9, 10], .8, 1.4], "Hruška": [[8, 9, 10, 11, 12, 1], .9, 1.15], "Jablko": [[8, 9, 10, 11, 12, 1, 2, 3, 4], .9, 1.1],
  "Pomeranč (bez slupky)": [[11, 12, 1, 2, 3, 4], .9, 1.25], "Mandarinka (bez slupky)": [[11, 12, 1, 2], .9, 1.5], "Kiwi": [[11, 12, 1, 2, 3, 4], .9, 1.2],
  "Kysané zelí": [[10, 11, 12, 1, 2, 3], .95, 1.05], "Mrkev": [[6, 7, 8, 9, 10, 11, 12, 1, 2, 3], .95, 1.15], "Batáty": [[9, 10, 11, 12, 1, 2, 3], .95, 1.1],
  "Brambory": [[6, 7, 8, 9, 10, 11, 12, 1, 2, 3], .95, 1.15], "Cibule": [[7, 8, 9, 10, 11, 12, 1, 2, 3, 4], .95, 1.1]
};
// swap[číslo týdne od nuly] = { původní jídlo: jídlo v tomhle období }
window.SEASONS = {
  zima: { name: "Zima", adj: "Zimní", icon: "❄️", months: [12, 1, 2], swap: {
    // levnější zimní týdny: míň šunky, hovězího a tvarohu, ryby zůstávají
    0: { "Šunkové rolky se sýrem a paprikou": "Toast se sýrem a rajčaty", "Toast se sýrem a rajčaty": "Šunka, sýr a cherry rajčata", "Chléb s tvarohovou pomazánkou a vejcem": "Pečená ovesná kaše s jablkem a ořechy", "Zapečený toast se šunkou a sýrem": "Toast s vejci, sýrem a kečupem" },
    1: { "Chlebíčky se šunkou a okurkou": "Jablko a sýr", "Sous-vide krůtí prsa s kuskusem a cuketou": "Sous-vide vepřová panenka s čočkou a mrkví", "Tvarohové lívance s lesním ovocem": "Banánové lívance se skyrem", "Chilli con carne s rýží": "Krůtí karbanátky z trouby s bramborovou kaší", "Avokádo s rajčaty na chlebíčcích": "Mrkev s hummusem" },
    2: { "Kukuřičný salátek se sýrem": "Jablko a sýr", "Zapečené toasty se šunkou a sýrem + skyr": "Skyr miska s vločkami a banánem", "Špagety boloňské s parmazánem": "Kuřecí stehna s kuskusem a pečenou mrkví" },
    3: { "Skyrový pohár s ovocem a ořechy": "Skyr miska s vločkami a banánem", "Špagety po boloňsku": "Kuře na paprice s rýží", "Šunkové rolky se sýrem a paprikou": "Toast se sýrem a rajčaty", "Zapečený toast se šunkou a sýrem": "Míchaná vejce s chlebem a polníčkem", "Sous-vide hovězí steak s bramborem a fazolkami": "Sous-vide vepřová panenka s bramborovou kaší a kysaným zelím" } } },
  jaro: { name: "Jaro", adj: "Jarní", icon: "🌷", months: [3, 4, 5], swap: {
    0: { "Pečená kuřecí stehna s batáty a brokolicí": "Kuřecí noky s brokolicí", "Vajíčka natvrdo se zeleninou": "Chlebíčky s Lučinou a ředkvičkami" },
    3: { "Hruška s cottage sýrem": "Chlebíčky s Lučinou a ředkvičkami" } } },
  leto: { name: "Léto", adj: "Letní", icon: "☀️", months: [6, 7, 8], swap: {
    0: { "Ovesná kaše s lesním ovocem a skyrem": "Ovesná kaše s nektarinkou a tvarohem", "Sous-vide kuřecí kari s jasmínovou rýží a hráškem": "Kuskus s kuřetem, cuketou a balkánským sýrem", "Sous-vide vepřová panenka s batáty a brokolicí": "Lečo s vejci, šunkou a chlebem", "Jablko s arašídovým máslem": "Meloun s balkánským sýrem", "Šunkové rolky se sýrem a paprikou": "Vajíčka natvrdo se zeleninou" },
    1: { "Ovesná kaše s jablkem, skořicí a tvarohem": "Ovesná kaše s nektarinkou a tvarohem", "Chilli con carne s rýží": "Plněné papriky s mletým masem a rýží", "Polévka z červené čočky s krůtím masem": "Tuňáková pomazánka s chlebem a zeleninou", "Hruška s ořechy": "Rýžové chlebíčky s hummusem a rajčaty", "Pomeranč s ořechy": "Meloun s balkánským sýrem" },
    2: { "Jablko s arašídovým máslem": "Meloun s balkánským sýrem" },
    3: { "Zapečený toast se šunkou a sýrem": "Míchaná vejce s chlebem a polníčkem", "Čočka na kyselo s vejcem a okurkou": "Zapečené brambory s květákem a sýrem", "Hruška s cottage sýrem": "Meloun s balkánským sýrem", "Jablko s arašídovým máslem": "Banán s arašídovým máslem" } } },
  podzim: { name: "Podzim", adj: "Podzimní", icon: "🍂", months: [9, 10, 11], swap: {
    0: { "Ovesná kaše s lesním ovocem a skyrem": "Ovesná kaše s jablkem, skořicí a tvarohem", "Sous-vide kuřecí kari s jasmínovou rýží a hráškem": "Kuře s rýží a hráškem z jednoho pekáčku", "Skyr s banánem": "Cottage s hroznovým vínem" },
    1: { "Kuře s rýží a hráškem z jednoho pekáčku": "Zapečené brambory s květákem a sýrem", "Pomeranč s ořechy": "Jablko s ořechy", "Chlebíčky se šunkou a okurkou": "Hruška s ořechy" } } }
};
// [první den, druhý den]; ostatní jídla mají obecnou poznámku
const TRAY = ["Zapeč celý pekáč na 2 dny. Půlku dej do lednice.", "Ze včerejška, ohřej v troubě nebo mikrovlnce."];
const PORRIDGE = ["Uvař na 2 rána. Tvaroh a ovoce přidej až na talíř.", "Kaše je ze včerejška, ohřej ji s trochou mléka a přidej tvaroh a ovoce."];
window.SEASON_NOTES = {"Skyr miska s vločkami a banánem": ["Dělej čerstvé, je to na chvilku.", "Dělej čerstvé, je to na chvilku."],
  "Toast s vejci, sýrem a kečupem": ["Dělej čerstvé, je to na chvilku.", "Dělej čerstvé, je to na chvilku."],
  "Banánové lívance se skyrem": ["Upeč lívance na 2 dny, skyr přidej až na talíř.", "Lívance máš ze včerejška, jen je ohřej."],
  "Pečená ovesná kaše s jablkem a ořechy": ["Upeč na 2 rána, může být už večer předem.", "Ze včerejška, jen ohřej."],
  "Míchaná vejce s chlebem a polníčkem": ["Dělej čerstvá, je to na 5 minut.", "Dělej čerstvá, je to na 5 minut."],
  "Míchaná vejce s chlebem a rajčaty": ["Dělej čerstvá, je to na 5 minut.", "Dělej čerstvá, je to na 5 minut."],
  "Zapečené brambory s květákem a sýrem": TRAY, "Zapečený květák se šunkou a sýrem": TRAY, "Zapečené těstoviny se šunkou a brokolicí": TRAY,
  "Kuře s rýží a hráškem z jednoho pekáčku": ["Upeč celý pekáč na 2 dny. Půlku dej do hodiny do lednice.", "Ze včerejška, pořádně prohřej."],
  "Ovesná kaše s nektarinkou a tvarohem": PORRIDGE, "Ovesná kaše s jablkem, skořicí a tvarohem": PORRIDGE,
  "Lečo s vejci, šunkou a chlebem": ["Lečo uvař na 2 dny bez vajec a půlku dej do lednice. Vejce přidej vždy čerstvá.", "Lečo máš ze včerejška, ohřej ho a vmíchej čerstvá vejce."],
  "Brambory s tvarohem a ředkvičkami": ["Brambory i tvarohovou směs připrav na 2 dny.", "Směs máš ze včerejška, jen ohřej brambory."],
  "Tuňáková pomazánka s chlebem a zeleninou": ["Pomazánku udělej na 2 dny. Chléb namaž až před jídlem.", "Pomazánku máš ze včerejška, jen namaž chléb."],
  "Čočka na kyselo s vejcem a okurkou": ["Čočku i vejce uvař na 2 dny.", "Čočka je ze včerejška, stačí ohřát. Vejce máš uvařené."],
  "Kuřecí noky s brokolicí": ["Udělej dvojitou dávku. Půlku dej do krabiček do lednice.", "Ze včerejška, ohřej s lžící vody nebo mléka."]
};
