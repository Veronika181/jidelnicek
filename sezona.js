// Roční období: co je kdy v sezóně, jak se mění orientační cena a která jídla se v týdnech vymění.
// Ceny jsou odhad: [měsíce v sezóně, násobek v sezóně, násobek mimo sezónu]
window.SEASON_FOOD = {
  "Rajčata": [[6, 7, 8, 9, 10], .75, 1.25], "Cherry rajčata": [[6, 7, 8, 9, 10], .75, 1.2], "Okurka salátová": [[5, 6, 7, 8, 9], .7, 1.3],
  "Paprika": [[7, 8, 9, 10], .8, 1.2], "Cuketa": [[6, 7, 8, 9, 10], .7, 1.4], "Ledový salát": [[5, 6, 7, 8, 9, 10], .8, 1.2],
  "Ředkvičky": [[4, 5, 6, 9, 10], .8, 1.2], "Rukola": [[4, 5, 6, 7, 8, 9, 10], .85, 1.15], "Brokolice": [[6, 7, 8, 9, 10, 11], .85, 1.15],
  "Květák": [[5, 6, 7, 8, 9, 10, 11], .8, 1.3], "Jahody": [[5, 6, 7], .7, 1.3], "Nektarinka": [[6, 7, 8, 9], .85, 1.7], "Meloun vodní": [[6, 7, 8, 9], .8, 2],
  "Hroznové víno": [[8, 9, 10], .8, 1.4], "Hruška": [[8, 9, 10, 11, 12, 1], .9, 1.15], "Jablko": [[8, 9, 10, 11, 12, 1, 2, 3, 4], .9, 1.1],
  "Pomeranč (bez slupky)": [[11, 12, 1, 2, 3, 4], .9, 1.25], "Mandarinka (bez slupky)": [[11, 12, 1, 2], .9, 1.5], "Kiwi": [[11, 12, 1, 2, 3, 4], .9, 1.2],
  "Kysané zelí": [[10, 11, 12, 1, 2, 3], .95, 1.05], "Mrkev": [[6, 7, 8, 9, 10, 11, 12, 1, 2, 3], .95, 1.15], "Batáty": [[9, 10, 11, 12, 1, 2, 3], .95, 1.1],
  "Brambory": [[6, 7, 8, 9, 10, 11, 12, 1, 2, 3], .95, 1.15], "Cibule": [[7, 8, 9, 10, 11, 12, 1, 2, 3, 4], .95, 1.1]
};
// swap[číslo týdne od nuly] = { původní jídlo: jídlo v tomhle období }
window.SEASONS = {
  zima: { name: "Zima", adj: "Zimní", icon: "❄️", months: [12, 1, 2], swap: {
    1: { "Kuskus s kuřetem, cuketou a balkánským sýrem": "Kuře s rýží a hráškem z jednoho pekáčku", "Zapečený květák se šunkou a sýrem": "Čočka na kyselo s vejcem a okurkou" },
    3: { "Těstovinový salát s tuňákem": "Kuřecí noky se špenátem", "Caprese s mozzarellou": "Mandarinky s mandlemi" } } },
  jaro: { name: "Jaro", adj: "Jarní", icon: "🌷", months: [3, 4, 5], swap: {
    0: { "Pečená kuřecí stehna s batáty a brokolicí": "Kuřecí noky se špenátem", "Vajíčka natvrdo se zeleninou": "Chlebíčky s Lučinou a ředkvičkami", "Pečený losos s batáty a fazolkami": "Losos s kuskusem a česnekovým špenátem" },
    1: { "Krůtí karbanátky s bramborovou kaší a okurkou": "Krůtí plátek s bramborem a máslovým hráškem", "Kuskus s kuřetem, cuketou a balkánským sýrem": "Kuře s rýží a hráškem z jednoho pekáčku", "Zapečený květák se šunkou a sýrem": "Brambory s tvarohem a ředkvičkami", "Vajíčka natvrdo se zeleninou": "Chlebíčky s Lučinou a ředkvičkami" },
    2: { "Jablko a sýr": "Chléb s tvarůžky a cibulí" },
    3: { "Kuře na paprice s rýží": "Kuřecí noky se špenátem", "Pečená kuřecí stehna s batáty a brokolicí": "Krůtí plátek s bramborem a máslovým hráškem", "Hruška s cottage sýrem": "Chlebíčky s Lučinou a ředkvičkami" } } },
  leto: { name: "Léto", adj: "Letní", icon: "☀️", months: [6, 7, 8], swap: {
    0: { "Ovesná kaše s lesním ovocem a skyrem": "Ovesná kaše s nektarinkou a tvarohem", "Kuřecí kari s jasmínovou rýží a hráškem": "Kuskus s kuřetem, cuketou a balkánským sýrem", "Zapečené těstoviny se šunkou a brokolicí": "Zapečené brambory s květákem a sýrem", "Mexické fazole s mletým masem a tortillou": "Lečo s vejci, šunkou a chlebem", "Tvaroh s jablkem a skořicí": "Tvaroh s nektarinkou", "Jablko s arašídovým máslem": "Meloun s balkánským sýrem" },
    1: { "Ovesná kaše s jablkem, skořicí a tvarohem": "Ovesná kaše s nektarinkou a tvarohem", "Chilli con carne s rýží": "Plněné papriky s mletým masem a rýží", "Kuřecí stehna s pohankou a mrkví": "Tuňáková pomazánka s chlebem a zeleninou", "Hruška s ořechy": "Meloun s balkánským sýrem", "Hruška a cottage": "Tvaroh s nektarinkou", "Pomeranč s ořechy": "Kefír s banánem", "Tvaroh s jablkem a skořicí": "Tvaroh s nektarinkou" },
    2: { "Jablko a sýr": "Meloun s balkánským sýrem", "Jablko s ořechy": "Kefír s banánem", "Tvaroh s jablkem a skořicí": "Tvaroh s nektarinkou" },
    3: { "Zapečené těstoviny se šunkou a brokolicí": "Zapečené brambory s květákem a sýrem", "Hruška s cottage sýrem": "Meloun s balkánským sýrem", "Tvaroh s jablkem a skořicí": "Tvaroh s nektarinkou" } } },
  podzim: { name: "Podzim", adj: "Podzimní", icon: "🍂", months: [9, 10, 11], swap: {
    0: { "Ovesná kaše s lesním ovocem a skyrem": "Ovesná kaše s jablkem, skořicí a tvarohem", "Kuřecí kari s jasmínovou rýží a hráškem": "Kuře s rýží a hráškem z jednoho pekáčku", "Skyr s banánem": "Cottage s hroznovým vínem" },
    1: { "Kuskus s kuřetem, cuketou a balkánským sýrem": "Zapečené těstoviny se šunkou a brokolicí", "Pomeranč s ořechy": "Jablko s ořechy" },
    2: { "Těstovinový salát se šunkou, sýrem a kukuřicí": "Zapečený květák se šunkou a sýrem" },
    3: { "Těstovinový salát s tuňákem": "Čočka na kyselo s vejcem a okurkou", "Caprese s mozzarellou": "Hruška s ořechy" } } }
};
// [první den, druhý den]; ostatní jídla mají obecnou poznámku
const TRAY = ["Zapeč celý pekáč na 2 dny. Půlku dej do lednice.", "Ze včerejška, ohřej v troubě nebo mikrovlnce."];
const PORRIDGE = ["Uvař na 2 rána. Tvaroh a ovoce přidej až na talíř.", "Kaše je ze včerejška, ohřej ji s trochou mléka a přidej tvaroh a ovoce."];
window.SEASON_NOTES = {
  "Zapečené brambory s květákem a sýrem": TRAY, "Zapečený květák se šunkou a sýrem": TRAY, "Zapečené těstoviny se šunkou a brokolicí": TRAY,
  "Kuře s rýží a hráškem z jednoho pekáčku": ["Upeč celý pekáč na 2 dny. Půlku dej do hodiny do lednice.", "Ze včerejška, pořádně prohřej."],
  "Ovesná kaše s nektarinkou a tvarohem": PORRIDGE, "Ovesná kaše s jablkem, skořicí a tvarohem": PORRIDGE,
  "Lečo s vejci, šunkou a chlebem": ["Lečo uvař na 2 dny bez vajec a půlku dej do lednice. Vejce přidej vždy čerstvá.", "Lečo máš ze včerejška, ohřej ho a vmíchej čerstvá vejce."],
  "Brambory s tvarohem a ředkvičkami": ["Brambory i tvarohovou směs připrav na 2 dny.", "Směs máš ze včerejška, jen ohřej brambory."],
  "Tuňáková pomazánka s chlebem a zeleninou": ["Pomazánku udělej na 2 dny. Chléb namaž až před jídlem.", "Pomazánku máš ze včerejška, jen namaž chléb."],
  "Čočka na kyselo s vejcem a okurkou": ["Čočku i vejce uvař na 2 dny.", "Čočka je ze včerejška, stačí ohřát. Vejce máš uvařené."],
  "Kuřecí noky se špenátem": ["Udělej dvojitou dávku. Půlku dej do krabiček do lednice.", "Ze včerejška, ohřej s lžící vody nebo mléka."]
};
