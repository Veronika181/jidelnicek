// Vymyšlené výrobky pro „Přečti etiketu“. Hodnoty jsou na 100 g, energie se dopočítá, aby vždycky seděla.
// ing = složení od nejvíc po nejmíň, al = alergeny ze složení (musí být zvýrazněné)
window.LABELS = [
  { n: "Ovocný jogurt jahoda", i: "🍓", pack: 150, por: 150, t: 2.8, sat: 1.8, s: 14, sug: 13.5, fib: 0.2, b: 3.6, salt: 0.12, ing: ["jogurt (mléko, jogurtové kultury)", "cukr", "jahody 6 %", "škrob"], al: ["mléko"] },
  { n: "Müsli křupavé s čokoládou", i: "🥣", pack: 500, por: 50, t: 17, sat: 5, s: 62, sug: 23, fib: 7, b: 8, salt: 0.5, ing: ["ovesné vločky", "cukr", "řepkový olej", "čokoláda 10 %", "sušené mléko"], al: ["oves", "mléko"] },
  { n: "Proteinová tyčinka", i: "🍫", pack: 60, por: 60, t: 11, sat: 6, s: 30, sug: 2.5, fib: 9, b: 33, salt: 0.6, ing: ["mléčné bílkoviny", "rýžové křupky", "kakaové máslo", "arašídy", "sladidlo sukralóza"], al: ["mléko", "arašídy"] },
  { n: "Žitný chléb celozrnný", i: "🍞", pack: 500, por: 60, t: 1.4, sat: 0.2, s: 40, sug: 2.1, fib: 8.5, b: 6, salt: 1.2, ing: ["žitná celozrnná mouka", "voda", "sůl", "slunečnicová semínka 2 %"], al: ["žito"] },
  { n: "Tvaroh odtučněný", i: "🥛", pack: 250, por: 125, t: 0.4, sat: 0.2, s: 3.8, sug: 3.8, fib: 0, b: 12.5, salt: 0.1, ing: ["odstředěné mléko", "mlékárenské kultury", "syřidlo"], al: ["mléko"] },
  { n: "Rajčatová polévka v sáčku", i: "🍅", pack: 70, por: 18, t: 5, sat: 2.6, s: 62, sug: 32, fib: 4, b: 8, salt: 13, ing: ["sušená rajčata 40 %", "cukr", "škrob", "sůl", "sušený celer"], al: ["celer"] },
  { n: "Tuňák ve vlastní šťávě", i: "🐟", pack: 130, por: 130, t: 0.9, sat: 0.3, s: 0, sug: 0, fib: 0, b: 25, salt: 1, ing: ["tuňák 70 %", "voda", "sůl"], al: ["tuňák (ryby)"] },
  { n: "Hummus", i: "🫘", pack: 200, por: 50, t: 24, sat: 2.6, s: 11, sug: 0.4, fib: 5, b: 7, salt: 1.1, ing: ["vařená cizrna 50 %", "řepkový olej", "sezamová pasta 14 %", "citronová šťáva", "sůl"], al: ["sezam"] },
  { n: "Zmrazená brokolice", i: "🥦", pack: 400, por: 200, t: 0.4, sat: 0.1, s: 3.2, sug: 1.7, fib: 3.1, b: 3, salt: 0.03, ing: ["brokolice"], al: [] },
  { n: "Sušenky s krémem", i: "🍪", pack: 180, por: 36, t: 21, sat: 10, s: 66, sug: 36, fib: 2.4, b: 5.5, salt: 0.7, ing: ["pšeničná mouka", "cukr", "palmový tuk", "kakao", "vejce"], al: ["pšenice", "vejce"] }
];
// Výživová tvrzení podle nařízení (ES) č. 1924/2006, hodnoty pro pevné potraviny
window.CLAIMS = [
  ["Zdroj bílkovin", x => x.b * 4 / x.kcal >= .12, "aspoň 12 % energie z bílkovin"],
  ["S vysokým obsahem bílkovin", x => x.b * 4 / x.kcal >= .2, "aspoň 20 % energie z bílkovin"],
  ["Zdroj vlákniny", x => x.fib >= 3, "aspoň 3 g vlákniny na 100 g"],
  ["S vysokým obsahem vlákniny", x => x.fib >= 6, "aspoň 6 g vlákniny na 100 g"],
  ["S nízkým obsahem tuku", x => x.t <= 3, "nejvýš 3 g tuku na 100 g"],
  ["Bez tuku", x => x.t <= .5, "nejvýš 0,5 g tuku na 100 g"],
  ["S nízkým obsahem cukrů", x => x.sug <= 5, "nejvýš 5 g cukrů na 100 g"],
  ["Bez cukrů", x => x.sug <= .5, "nejvýš 0,5 g cukrů na 100 g"],
  ["S nízkým obsahem soli", x => x.salt <= .3, "nejvýš 0,3 g soli na 100 g"]
];
