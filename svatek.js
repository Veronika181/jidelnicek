// Sváteční jídla na víkend. Gramy na jednu porci, syrové. Appka podle nich zmenší zbytek dne.
window.TREATS = [
  { icon: "🍔", dish: "Domácí burger s hranolky", items: [["Hovězí mleté libové (syrové)", 120], ["Grahamový rohlík", 60], ["Eidam 30 %", 20], ["Ledový salát", 30], ["Rajčata", 60], ["Kečup", 20], ["Hranolky do trouby (mražené)", 150]],
    steps: ["Hranolky dej na plech a upeč podle obalu.", "Z masa vytvaruj placku o trochu větší než pečivo, osol ji až před pečením.", "Opékej 4 minuty z každé strany. Uvnitř nesmí být růžová, je to mleté maso.", "Na poslední minutu polož na maso sýr.", "Pečivo rozkroj, nasucho opeč a naskládej salát, rajče, maso a kečup."] },
  { icon: "🍕", dish: "Zapečená bageta jako pizza", items: [["Bageta", 120], ["Rajčatové pasírované (passata)", 70], ["Mozzarella", 90], ["Šunka vepřová nejvyšší jakosti", 50], ["Rukola", 20], ["Olivový olej", 3]],
    steps: ["Troubu předehřej na 220 °C i s plechem.", "Bagetu podélně rozkroj a potři passatou s oreganem a česnekem.", "Přidej šunku a natrhanou mozzarellu.", "Peč 8 až 10 minut, až sýr zezlátne.", "Posyp rukolou a pokapej olejem."] },
  { icon: "🍗", dish: "Domácí řízek s bramborovým salátem", items: [["Vepřová panenka (syrová)", 130], ["Vejce", 30], ["Rohlík", 40], ["Olivový olej", 15], ["Brambory", 250], ["Majonéza", 15], ["Bílý jogurt 3 %", 40], ["Kyselá okurka", 40]],
    steps: ["Brambory uvař ve slupce, nech vychladnout a nakrájej.", "Smíchej je s okurkou, majonézou, jogurtem, hořčicí a solí.", "Maso naklepej, osol a obal ve vejci a ve strouhance z rohlíku.", "Smaž na oleji 3 až 4 minuty z každé strany, uvnitř nesmí být růžový.", "Přebytečný olej odsaj papírovou utěrkou."] },
  { icon: "🍝", dish: "Špagety carbonara", items: [["Těstoviny klasické (suché)", 90], ["Slanina", 35], ["Vejce", 82], ["Parmazán (Grana Padano)", 20]],
    steps: ["Těstoviny uvař v osolené vodě, hrnek vody si nech.", "Slaninu nakrájej a opeč dokřupava bez oleje.", "Vejce rozšlehej s parmazánem a pepřem.", "Těstoviny vmíchej do slaniny, stáhni z plotny a po chvíli přilij vejce a trochu vody.", "Míchej, až omáčka zhoustne. Pro těhotné, malé děti a oslabené to není, vejce jsou jen lehce prohřátá."] },
  { icon: "🥩", dish: "Pečená krkovice s hranolky a zelím", items: [["Vepřová krkovice (syrová)", 160], ["Hranolky do trouby (mražené)", 150], ["Kysané zelí", 100], ["Hořčice", 10]],
    steps: ["Maso osol, okmínuj a potři hořčicí.", "Dej ho do pekáčku s trochou vody, přikryj a peč 60 minut na 180 °C.", "Odkryj a dopeč 15 minut dozlatova.", "Hranolky upeč na druhém plechu podle obalu.", "Podávej se zelím, výpek na talíř nedávej."] },
  { icon: "🦆", dish: "Kachní prsa s noky a zelím", items: [["Kachní prsa bez kůže (syrová)", 170], ["Bramborové noky", 220], ["Kysané zelí", 150], ["Ghí (přepuštěné máslo)", 6]],
    steps: ["Maso osol a okmínuj.", "Na ghí ho zprudka opeč, 2 minuty z každé strany.", "Dopeč v troubě 12 až 15 minut na 180 °C a nech 5 minut odpočinout.", "Zelí 10 minut dus s trochou vody a kmínem.", "Noky uvař podle obalu."] }
];
window.TREATS.forEach(t => { window.RECIPES[t.dish] = t.steps; });
