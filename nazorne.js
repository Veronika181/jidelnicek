/* Výživa v obrázcích a videa. Čísla u nápojů a sladkostí jsou zaokrouhlené typické hodnoty, přesné jsou na obalu. Ostatní se počítá z data.js. */
// [ikona, co, gramy cukrů, poznámka]
window.SUGAR_PICS = [
  ["🥤", "Kola, 0,5 l", 53, "Jedna láhev dá víc, než je doporučené maximum na den."],
  ["⚡", "Energetický nápoj, 250 ml", 28, "Malá plechovka. Velká má dvojnásobek."],
  ["🧃", "Pomerančový džus, 250 ml", 22, "Cukr z ovoce, ale bez vlákniny. Celé ovoce zasytí víc."],
  ["🍫", "Mléčná čokoláda, 100 g", 55, "Řádek čokolády (asi 17 g) má 2 kostky."],
  ["🍓", "Jahodový jogurt, 150 g", 18, "Asi 6 g je přirozený mléčný cukr, zbytek je přidaný."],
  ["🥛", "Bílý jogurt, 150 g", 6, "Jen mléčný cukr, nic přidaného."],
  ["🍅", "Kečup, lžíce 20 g", 5, "Jedna lžíce nevadí, hlídej si, kolik jich je."],
  ["🍎", "Jablko, 150 g", 15, "Přirozený cukr s vlákninou a vodou. Ovoce se do volných cukrů nepočítá."],
  ["💧", "Voda, 0,5 l", 0, "Nula kostek. Nejlepší pití na každý den."]
];
window.HAND_PICS = [
  ["🖐️", "Dlaň bez prstů", "maso, ryba, tofu", "Asi 100 až 130 g syrového masa, kolem 25 g bílkovin."],
  ["✊", "Zavřená pěst", "příloha", "Asi 150 g uvařené rýže, těstovin nebo 1 větší brambora."],
  ["👐", "Dvě hrsti", "zelenina", "Asi 200 g. Tady se nemusíš držet zpátky."],
  ["👍", "Palec", "tuk, máslo, ořechy", "Asi 10 g, což je kolem 90 kcal. Tady to naskočí nejrychleji."],
  ["🤲", "Jedna hrst", "ovoce", "Asi 100 až 150 g, třeba jedno jablko."]
];
// Videa na YouTube: [id, název, od koho, jazyk nebo poznámka, ke kterým jídlům nebo postupům patří]
window.COOK_VIDEOS = [
  ["zF2jnT5Flxo", "Segedínský guláš", "domácí recept", "česky", /segedín/i],
  ["MurqjEGxbIk", "Šakšuka", "domácí recept", "česky", /šakšuka/i],
  ["bmrPHP6U1h4", "Kuřecí prsa sous-vide", "Roman Paulus", "česky", /sous-vide kuřecí prsa/i],
  ["9EARfUvUGPo", "Losos sous-vide", "Roman Paulus", "česky", /sous-vide losos/i],
  ["EJ9LRrYsb7o", "Losos na pánvi", "Marcel Ihnačák", "česky", /losos/i],
  ["lyMc0ykVNYc", "Bramborová kaše", "Roman Paulus", "česky", /bramborov(ou|á) kaš/i],
  ["6MASM5-YyuY", "Jak uvařit vejce", "Roman Paulus", "česky", /vajíčka natvrdo|s vejcem|vejce a sýr|a vejcem/i],
  ["XJYuBBmBvQM", "Nadýchaná rýže bez rýžovaru", "domácí postup", "česky", /rýž/i],
  ["cENZJznS9HQ", "Jak vykostit kuřecí stehno", "Roman Paulus", "česky", /kuřecí stehna/i],
  ["ZtR9IoTW8Vo", "Jak nakrájet cibuli", "Zdeněk Pohlreich", "česky", /guláš|ragú|boloň/i]
];
window.STUDY_VIDEOS = [
  ["29Jx2sPUfb0", "Cesta potravy lidským tělem", "trávení od úst po tlusté střevo"],
  ["hapo0sFD2H8", "Trávicí soustava: orgány", "výuka pro gymnázium"],
  ["MlUtY3n_Vwc", "Játra, slinivka a choroby trávení", "výuka pro gymnázium"],
  ["Z47Ksy-jeC4", "Anatomie trávicí soustavy", "podrobnější, po částech"],
  ["lMK1w9lbOGw", "Základy výživy: bílkoviny, sacharidy, tuky", "úvod do živin"],
  ["6o3F8xG6jdQ", "Bílkoviny", "biochemie"],
  ["DLmAdnmDz0w", "Sacharidy: druhy cukrů a sladidla", "biochemie"],
  ["8b2SmsdA1sw", "Živiny a energie", "metabolismus sacharidů a tuků"]
];
// Vitaminy a minerály na jeden pohled: [název, obrázky potravin, kde je, k čemu je, co hrozí při nedostatku, v = vitamin, m = minerál]
window.VIT_PICS = [
  ["Vitamin A", "🥕🍠🧈", "mrkev, batáty, máslo, vejce", "zrak, kůže, sliznice", "šeroslepost", "v"],
  ["Vitamin D", "☀️🐟", "slunce, tučné ryby, žloutek", "kosti, svaly", "křivice u dětí, měknutí kostí u dospělých", "v"],
  ["Vitamin E", "🌻🥜", "rostlinné oleje, ořechy, semínka", "chrání tuky v buňkách", "vzácný, potíže s nervy", "v"],
  ["Vitamin K", "🥬🥦", "kapusta, špenát, brokolice", "srážení krve, kosti", "krvácení", "v"],
  ["Vitamin C", "🫑🍋🥝", "paprika, rybíz, kiwi, citrusy", "kolagen, železo z rostlin", "kurděje", "v"],
  ["Vitamin B1", "🌾🥩", "celozrnné obiloviny, vepřové, luštěniny", "energie ze sacharidů, nervy", "beri-beri", "v"],
  ["Vitamin B3 (niacin)", "🍗🥜", "maso, ryby, arašídy", "energie, kůže", "pelagra", "v"],
  ["Kyselina listová", "🥬🫘🍊", "listová zelenina, luštěniny", "krev, vývoj plodu", "chudokrevnost, vady páteře plodu", "v"],
  ["Vitamin B12", "🥩🥚🥛", "jen živočišné potraviny", "krev, nervy", "chudokrevnost a poškození nervů, hlavně u veganů", "v"],
  ["Vápník", "🥛🧀", "mléko, sýry, mák, sardinky", "kosti, svaly, srážení krve", "řídnutí kostí", "m"],
  ["Železo", "🥩🫘", "maso, luštěniny", "přenos kyslíku v krvi", "únava a chudokrevnost", "m"],
  ["Jod", "🧂🐟", "jodovaná sůl, mořské ryby", "hormony štítné žlázy", "struma (zvětšená štítná žláza)", "m"],
  ["Hořčík", "🥜🌾🍫", "ořechy, semínka, celozrnné obiloviny", "svaly, nervy, energie", "slabost, poruchy rytmu srdce", "m"],
  ["Draslík", "🥔🍌🍅", "brambory, luštěniny, banány", "krevní tlak, srdce", "slabost svalů, nepravidelný tep", "m"],
  ["Zinek", "🥩🧀", "hovězí, sýry, semínka", "hojení, obranyschopnost, chuť", "horší hojení a ztráta chuti", "m"]
];
