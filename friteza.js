/* Horkovzdušná fritéza: teplota ve °C, čas od–do v minutách a u masa bezpečná teplota uvnitř (USDA).
   Časy jsou orientační průměr z tabulek výrobců a kuchařek. Až bude známý model, upraví se podle něj. */
window.AIRFRY = {
  "Kuřecí prsa (syrová)": { name: "Kuřecí prsa", t: 180, min: 18, max: 22, core: 74 },
  "Krůtí prsa (syrová)": { name: "Krůtí prsa", t: 180, min: 20, max: 25, core: 74 },
  "Kuřecí stehna bez kůže a kosti (syrová)": { name: "Kuřecí stehna bez kosti", t: 190, min: 15, max: 18, core: 74 },
  "Vepřová panenka (syrová)": { name: "Vepřová panenka vcelku", t: 180, min: 18, max: 25, core: 63, rest: 3 },
  "Losos filet (syrový)": { name: "Losos", t: 180, min: 8, max: 12, core: 63 },
  "Treska filé (mražená)": { name: "Treska rozmrazená", t: 190, min: 8, max: 10, core: 63 },
  "Hovězí mleté libové (syrové)": { name: "Kuličky z mletého", t: 180, min: 10, max: 12, core: 71 },
  "Brambory": { name: "Brambory na kostky nebo měsíčky", t: 200, min: 18, max: 23 },
  "Batáty": { name: "Batáty na kostky nebo hranolky", t: 200, min: 15, max: 20 },
  "Brokolice": { name: "Brokolice", t: 200, min: 6, max: 8 },
  "Květák": { name: "Květák", t: 200, min: 12, max: 15 },
  "Cuketa": { name: "Cuketa", t: 200, min: 8, max: 12 },
  "Mrkev": { name: "Mrkev", t: 190, min: 15, max: 20 },
  "Paprika": { name: "Paprika", t: 190, min: 8, max: 10 },
  "Zelené fazolky (mražené)": { name: "Zelené fazolky", t: 190, min: 8, max: 10 },
  "Cizrna (okapaná)": { name: "Cizrna", t: 200, min: 12, max: 15 },
};
// Tvar nebo způsob přípravy mění čas
window.AIRFRY_DISH = [
  [/karbanát/i, "Krůtí prsa (syrová)", { name: "Karbanátky", t: 180, min: 12, max: 15, core: 74 }],
  [/řízek|kousky/i, "Kuřecí prsa (syrová)", { name: "Kuře na tenko nebo na kousky", t: 190, min: 12, max: 15, core: 74 }],
  [/falafel/i, "Cizrna (okapaná)", { name: "Falafel", t: 190, min: 12, max: 15 }],
  [/plněné papriky/i, "Hovězí mleté libové (syrové)", { name: "Plněné papriky", t: 180, min: 18, max: 22, core: 71 }],
  [/plněné papriky/i, "Paprika", null],
  [/plněné batáty/i, "Batáty", { name: "Batát vcelku", t: 200, min: 40, max: 45 }],
];
window.MORE_RECIPES.push(...[
 {"meal":"Oběd / večeře","dish":"Kuřecí řízek z fritézy s bramborovými měsíčky","items":[["Kuřecí prsa (syrová)",140],["Corn flakes",20],["Vejce",30],["Brambory",220],["Okurka salátová",100],["Bílý jogurt 3 %",40],["Olivový olej",5]],"steps":["Brambory nakrájej na měsíčky, promíchej s olejem, solí a paprikou.","Prsa naklepej na tenko, osol, obal ve vejci a v rozdrcených corn flakes.","Opeč brambory i řízek podle tabulky níž.","Okurku nastrouhej do jogurtu a osol."]},
 {"meal":"Oběd / večeře","dish":"Kuřecí stehna z fritézy s batáty a brokolicí","items":[["Kuřecí stehna bez kůže a kosti (syrová)",150],["Batáty",180],["Brokolice",150],["Olivový olej",5]],"steps":["Stehna osol a potři paprikou, tymiánem a sušeným česnekem.","Batáty nakrájej na kostky a promíchej s olejem.","Všechno opeč podle tabulky níž, brokolici přidej až na konec."]},
 {"meal":"Oběd / večeře","dish":"Losos z fritézy s bramborem a brokolicí","items":[["Losos filet (syrový)",120],["Brambory",200],["Brokolice",150],["Bílý jogurt 3 %",40],["Olivový olej",3]],"steps":["Brambory nakrájej na kostky a promíchej s olejem a solí.","Lososa osol, přidej kopr a citron.","Opeč podle tabulky níž, lososa a brokolici přidej ke konci.","Podávej s osoleným jogurtem."]},
 {"meal":"Oběd / večeře","dish":"Křupavá treska z fritézy s bramborem","items":[["Treska filé (mražená)",180],["Corn flakes",20],["Vejce",20],["Brambory",220],["Bílý jogurt 3 %",50],["Kyselá okurka",40],["Olivový olej",5]],"steps":["Tresku nech přes noc rozmrazit v lednici a důkladně osuš.","Osol ji, obal ve vejci a v rozdrcených corn flakes.","Brambory nakrájej na měsíčky, promíchej s olejem a opeč s treskou podle tabulky níž.","Okurku nakrájej nadrobno do jogurtu."]},
 {"meal":"Oběd / večeře","dish":"Vepřová panenka z fritézy s mrkví a bramborem","items":[["Vepřová panenka (syrová)",150],["Brambory",200],["Mrkev",150],["Hořčice",10],["Olivový olej",5]],"steps":["Panenku osol a potři hořčicí s tymiánem.","Brambory a mrkev nakrájej na stejně velké kousky a promíchej s olejem.","Opeč podle tabulky níž.","Panenku nech 3 minuty odpočinout a nakrájej."]},
 {"meal":"Oběd / večeře","dish":"Krůtí karbanátky z fritézy s batátovými hranolky","items":[["Krůtí prsa (syrová)",140],["Ovesné vločky",15],["Vejce",30],["Batáty",220],["Bílý jogurt 3 %",50],["Okurka salátová",100],["Olivový olej",5]],"steps":["Krůtí maso umel nebo nasekej, smíchej s vločkami, vejcem, solí a majoránkou a vytvaruj karbanátky.","Batáty nakrájej na hranolky a promíchej s olejem.","Opeč podle tabulky níž.","Podávej s jogurtem a okurkou."]},
 {"meal":"Oběd / večeře","dish":"Kuřecí kousky z fritézy v tortille","items":[["Kuřecí prsa (syrová)",130],["Paprika",100],["Cuketa",100],["Celozrnná tortilla",60],["Bílý jogurt 3 %",40],["Olivový olej",5]],"steps":["Kuře nakrájej na větší kousky a okořeň uzenou paprikou a kmínem.","Papriku a cuketu nakrájej a promíchej s olejem.","Opeč podle tabulky níž.","Naplň tortillu a přidej jogurt."]},
 {"meal":"Oběd / večeře","dish":"Hovězí kuličky z fritézy s kuskusem a rajčaty","items":[["Hovězí mleté libové (syrové)",130],["Vejce",20],["Ovesné vločky",10],["Kuskus (suchý)",50],["Rajčata",150],["Okurka salátová",100],["Bílý jogurt 3 %",50]],"steps":["Maso smíchej s vejcem, vločkami, solí a římským kmínem a vytvaruj kuličky.","Opeč je podle tabulky níž.","Kuskus zalij horkou vodou a nech 5 minut pod pokličkou.","Smíchej ho se zeleninou a podávej s jogurtem."]},
 {"meal":"Oběd / večeře","dish":"Křupavý květák z fritézy s tvarohovým dipem","items":[["Květák",300],["Vejce",55],["Corn flakes",20],["Tvaroh netučný",150],["Celozrnný chléb",50],["Olivový olej",5]],"steps":["Květák rozeber na růžičky, promíchej s vejcem a obal v rozdrcených corn flakes.","Zakápni olejem a opeč podle tabulky níž.","Tvaroh rozmíchej se lžící vody, solí a pažitkou.","Podávej s chlebem."]},
 {"meal":"Oběd / večeře","dish":"Plněné batáty z fritézy s cottage a kukuřicí","items":[["Batáty",300],["Cottage sýr",150],["Kukuřice (okapaná)",40],["Rajčata",100],["Eidam 30 %",20]],"steps":["Batát omyj, propíchej vidličkou a opeč vcelku podle tabulky níž.","Rozkroj ho, posyp sýrem a dej na 2 minuty zpátky.","Naplň cottage, kukuřicí a rajčaty."]},
 {"meal":"Svačina","dish":"Křupavá cizrna z fritézy","items":[["Cizrna (okapaná)",110],["Olivový olej",3]],"steps":["Cizrnu slij, opláchni a důkladně osuš.","Promíchej s olejem, solí a paprikou.","Opeč podle tabulky níž a během pečení několikrát protřes."]},
].map(r => ({ ...r, air: 1 })));
