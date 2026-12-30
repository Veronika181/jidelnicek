/* Sous-vide: teplota lázně a čas podle tloušťky kousku.
   Časy 60, 63 a 65 °C: tabulka Public Health Ontario (podle D. Baldwina), maso z lednice, zaokrouhleno nahoru. */
(() => {
  const POULTRY = [["1,5 cm", "45 min"], ["2,5 cm", "1 h 10 min"], ["3,5 cm", "1 h 30 min"], ["4,5 cm", "2 h"]];
  const FISH = [["1,5 cm", "1 h 15 min"], ["2,5 cm", "1 h 45 min"], ["3,5 cm", "2 h 15 min"]];
  window.SOUSVIDE = {
    "Kuřecí prsa (syrová)": { name: "kuřecí prsa", t: 65, times: POULTRY },
    "Krůtí prsa (syrová)": { name: "krůtí prsa", t: 65, times: POULTRY },
    "Kuřecí stehna bez kůže a kosti (syrová)": { name: "kuřecí stehna", t: 74, times: [["do 3,5 cm", "2 h"]] },
    "Vepřová panenka (syrová)": { name: "vepřovou panenku", t: 63, times: [["3,5 cm", "1 h 45 min"], ["4,5 cm", "2 h 15 min"], ["6,5 cm", "3 h 35 min"]] },
    // Steak je při 60 °C růžový a zároveň bezpečně prohřátý (stejná tabulka jako u ryb). Tuhé kusy se vaří dlouho, aby změkly.
    "Hovězí steak z roštěné (syrový)": { name: "steak", t: 60, times: FISH },
    "Hovězí zadní (syrové)": { name: "hovězí", t: 65, long: true, times: [["do 4,5 cm", "20 h"]] },
    "Vepřová plec libová (syrová)": { name: "vepřovou plec", t: 74, long: true, times: [["do 4,5 cm", "18 h"]] },
    "Kachní prsa bez kůže (syrová)": { name: "kachní prsa", t: 60, times: FISH },
    "Losos filet (syrový)": { name: "lososa", t: 60, fish: true, times: FISH },
    "Treska filé (mražená)": { name: "tresku", t: 60, fish: true, frozen: true, times: FISH },
  };
})();
window.MORE_RECIPES.push(
 {"meal":"Oběd / večeře","dish":"Sous-vide kuřecí kari s jasmínovou rýží a hráškem","items":[["Kuřecí prsa (syrová)",140],["Jasmínová rýže (suchá)",60],["Hrášek (mražený)",80],["Cibule",40],["Bílý jogurt 3 %",50],["Olivový olej",5]],"steps":["Kuřecí prsa posyp kari a uvař v sous-vide podle tabulky níž.","Rýži uvař.","Cibuli osmahni na oleji, přidej lžičku kari, hrášek a trochu vody a 5 minut dus.","Sundej z plotny, vmíchej jogurt a šťávu ze sáčku, kterou necháš předtím projít varem.","Kuře nakrájej a přidej do omáčky."]},
 {"meal":"Oběd / večeře","dish":"Sous-vide vepřová panenka s bramborovou kaší a kysaným zelím","items":[["Vepřová panenka (syrová)",125],["Brambory",250],["Mléko polotučné 1,5 %",50],["Kysané zelí",150],["Cibule",40],["Ghí (přepuštěné máslo)",7]],"steps":["Panenku osol, okmínuj a uvař v sous-vide podle tabulky níž.","Brambory uvař a rozmačkej s mlékem.","Cibuli osmahni na polovině ghí, přidej zelí a 10 minut dus.","Panenku osuš, prudce opeč na zbylém ghí a nakrájej na plátky."]},
 {"meal":"Oběd / večeře","dish":"Sous-vide krůtí prsa s rajčatovými těstovinami","items":[["Krůtí prsa (syrová)",150],["Celozrnné těstoviny (suché)",60],["Rajčatové pasírované (passata)",150],["Cibule",40],["Parmazán (Grana Padano)",10],["Olivový olej",5]],"steps":["Krůtí prsa osol, přidej sušené bylinky a uvař v sous-vide podle tabulky níž.","Těstoviny uvař.","Cibuli osmahni na oleji, přidej passatu a 10 minut povař.","Těstoviny smíchej s omáčkou, přidej nakrájené krůtí a posyp parmazánem."]},
 {"meal":"Oběd / večeře","dish":"Sous-vide kuřecí stehna s bramborovým salátem nalehko","items":[["Kuřecí stehna bez kůže a kosti (syrová)",150],["Brambory",250],["Okurka salátová",100],["Mrkev",80],["Bílý jogurt 3 %",60],["Hořčice",10]],"steps":["Stehna osol, posyp paprikou a uvař v sous-vide podle tabulky níž.","Brambory uvař ve slupce s mrkví, nech vychladnout a nakrájej.","Smíchej je s okurkou, jogurtem a hořčicí a osol.","Stehna osuš a krátce opeč na nepřilnavé pánvi."]},
 {"meal":"Oběd / večeře","dish":"Sous-vide kuřecí prsa s bramborem a okurkovým salátem","items":[["Kuřecí prsa (syrová)",150],["Brambory",250],["Okurka salátová",150],["Bílý jogurt 3 %",50],["Olivový olej",5]],"steps":["Kuřecí prsa uvař v sous-vide podle tabulky níž.","Brambory uvař v osolené vodě.","Okurku nastrouhej, osol a smíchej s jogurtem.","Prsa osuš, krátce opeč na oleji a nakrájej na plátky."]},
 {"meal":"Oběd / večeře","dish":"Sous-vide kuřecí stehna s rýží a paprikou","items":[["Kuřecí stehna bez kůže a kosti (syrová)",125],["Rýže basmati (suchá)",60],["Paprika",150],["Hrášek (mražený)",70],["Cibule",50],["Olivový olej",5]],"steps":["Stehna uvař v sous-vide podle tabulky níž.","Rýži uvař.","Papriku a cibuli nakrájej a orestuj na oleji 5 minut, hrášek přidej na poslední 2 minuty.","Stehna osuš, na stejné pánvi je krátce opeč a přelij šťávou ze sáčku, kterou necháš projít varem."]},
 {"meal":"Oběd / večeře","dish":"Sous-vide losos s bramborem a jogurtovou omáčkou","items":[["Losos filet (syrový)",120],["Brambory",200],["Zelené fazolky (mražené)",150],["Bílý jogurt 3 %",60]],"steps":["Lososa uvař v sous-vide podle tabulky níž.","Brambory uvař v osolené vodě, fazolky posledních 6 minut s nimi.","Jogurt smíchej s citronem, pažitkou a solí.","Lososa opatrně vyndej ze sáčku, osuš a přelij omáčkou."]},
 {"meal":"Oběd / večeře","dish":"Sous-vide vepřová panenka s batáty a brokolicí","items":[["Vepřová panenka (syrová)",125],["Batáty",200],["Brokolice",150],["Hořčice",10],["Ghí (přepuštěné máslo)",5]],"steps":["Panenku potři hořčicí a uvař v sous-vide podle tabulky níž.","Batáty nakrájej na kostky a peč na 200 °C asi 25 minut.","Brokolici povař 4 minuty nebo dej na páru.","Panenku osuš, prudce opeč na ghí ze všech stran a nakrájej na plátky."]},
 {"meal":"Oběd / večeře","dish":"Sous-vide krůtí prsa s kuskusem a cuketou","items":[["Krůtí prsa (syrová)",150],["Kuskus (suchý)",60],["Cuketa",150],["Rajčata",100],["Olivový olej",5]],"steps":["Krůtí prsa uvař v sous-vide podle tabulky níž.","Kuskus zalij horkou vodou a nech 5 minut pod pokličkou.","Cuketu orestuj na oleji 5 minut, přidej rajčata a smíchej s kuskusem.","Krůtí osuš, krátce opeč a nakrájej na plátky."]},
 {"meal":"Oběd / večeře","dish":"Wrap se sous-vide kuřetem do krabičky","items":[["Kuřecí prsa (syrová)",120],["Celozrnná tortilla",60],["Bílý jogurt 3 %",40],["Paprika",80],["Okurka salátová",80],["Eidam 30 %",20]],"steps":["Kuřecí prsa uvař v sous-vide podle tabulky níž, zchlaď v ledové vodě a dej do lednice.","Nakrájej je na plátky, opékat je nemusíš.","Tortillu potři jogurtem, přidej kuře, sýr a zeleninu a zaroluj.","Do jídla ji měj v lednici."]}
);
