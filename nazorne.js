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
  ["l7V9mBJzJtg", "Čočka na kyselo krok za krokem", "domácí recept", "česky", /čočka na kyselo/i],
  ["m0SDvdqC4m8", "Kuře na paprice", "Roman Paulus", "česky", /kuře na paprice/i],
  ["V1RzO24Akg4", "Bramboračka rychle a jednoduše", "domácí recept", "česky", /bramborová polévka/i],
  ["UAEmi6kmlLc", "Boloňské špagety", "Roman Paulus", "česky", /boloň/i],
  ["BIW6DRJF3Ks", "Lívance z vloček a banánu", "Toprecepty", "česky", /(banánové|ovesné|jablečné|tvarohové) lívance/i],
  ["BwSYLjNPS4w", "Pečené ovesné vločky", "domácí recept", "česky", /pečená ovesná kaše/i],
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
// Schéma metabolismu: [klíč, název, x, y, co se tam děje]. Souřadnice v obrázku 340 × 430.
window.METAB = {
  nodes: [
    ["sach", "Sacharidy", 48, 24, "Škrob a cukry se ve střevě rozštěpí na jednoduché cukry, hlavně na glukózu."],
    ["tuky", "Tuky", 172, 24, "Lipáza je rozštěpí na mastné kyseliny a monoacylglyceroly. Pomáhá jí žluč."],
    ["bilk", "Bílkoviny", 284, 24, "Pepsin v žaludku a trypsin ve střevě je rozštěpí na aminokyseliny."],
    ["gluk", "Glukóza", 48, 104, "Hlavní palivo mozku. Co se hned nespotřebuje, uloží se jako glykogen, zbytek se může změnit na tuk."],
    ["mk", "Mastné kyseliny", 172, 104, "V mitochondriích je rozloží beta-oxidace. Dovnitř je přenáší karnitin."],
    ["amk", "Aminokyseliny", 284, 104, "Hlavně stavba těla. Přebytek ztratí dusík (deaminace), ten odejde jako močovina."],
    ["pyr", "Pyruvát", 48, 184, "Vzniká z glukózy při glykolýze. Bez dostatku kyslíku se mění na laktát."],
    ["acoa", "Acetyl-CoA", 172, 224, "Křižovatka všech tří živin. Může jít na energii, na tuk, cholesterol nebo ketolátky."],
    ["krebs", "Krebsův cyklus", 172, 304, "V mitochondriích. Uvolní oxid uhličitý a přenašeče NADH a FADH₂."],
    ["atp", "Dýchací řetězec: ATP", 172, 390, "S kyslíkem tu vznikne nejvíc ATP, tedy energie pro buňku, a voda."]
  ],
  lines: [["sach", "gluk"], ["tuky", "mk"], ["bilk", "amk"], ["gluk", "pyr"], ["pyr", "acoa"], ["mk", "acoa"], ["amk", "acoa"], ["acoa", "krebs"], ["krebs", "atp"]]
};
// Hormony: [název, obrázek, kde vzniká, co dělá, kdy ho přibývá]
window.HORM_PICS = [
  ["Ghrelin", "😋", "žaludek", "zvyšuje hlad", "před jídlem a po špatném spánku"],
  ["Leptin", "🛑", "tuková tkáň", "dlouhodobě tlumí hlad", "při větších zásobách tuku, po zhubnutí klesá"],
  ["Inzulin", "⬇️", "slinivka, beta-buňky", "snižuje cukr v krvi, podporuje ukládání", "po jídle se sacharidy"],
  ["Glukagon", "⬆️", "slinivka, alfa-buňky", "zvyšuje cukr v krvi z jaterního glykogenu", "nalačno"],
  ["GLP-1", "⏳", "tenké a tlusté střevo", "zpomaluje žaludek, sytí, zvyšuje inzulin", "po jídle"],
  ["Cholecystokinin", "🟡", "dvanáctník", "stahuje žlučník, spouští enzymy slinivky", "po tuku a bílkovinách"],
  ["Gastrin", "🔥", "žaludek", "zvyšuje tvorbu žaludeční kyseliny", "když je v žaludku jídlo"],
  ["Sekretin", "🧯", "dvanáctník", "spouští tvorbu zásaditého hydrogenuhličitanu", "když do střeva přijde kyselina"]
];
window.CASES.push(
  ["Klient jí zdravě přes týden a o víkendu všechno zničí.", "Nehodnoť. Spočítejte spolu průměr za sedm dní a vyberte jednu víkendovou situaci, kterou změní jako první, třeba alkohol nebo noční dojídání."],
  ["Klientka se bojí chleba, protože se z něj tloustne.", "Ukaž jí, že rozhoduje celkové množství: dva krajíce mají kolem 250 kcal. Nabídni pokus, chléb každý den po 60 g a váhu sledovat měsíc."],
  ["Klient chce jíst jen jednou denně.", "Zeptej se proč a jak se u toho cítí. Vysvětli, že hubnutí zajistí celkový příjem, ne počet jídel. Zkontroluj léky, cukrovku a jestli dokáže sníst dost bílkovin."],
  ["Klientka po porodu kojí a chce rychle zhubnout.", "Nespěchat. Při kojení je potřeba energie navíc. Doporuč pestré jídlo, pití a pomalý úbytek až po domluvě s lékařem."],
  ["Klient má dnu a ptá se, co nejíst.", "Dietu při dně řeší lékař. Obecně můžeš mluvit o omezení alkoholu, hlavně piva, vnitřností a slazených nápojů a o dostatku vody."],
  ["Klientka nesnáší zeleninu.", "Zjisti, co jí vadí: chuť, struktura, vzpomínka. Začni jednou, kterou snese, třeba rozmixovanou v omáčce nebo polévce, a přidávej po malých kouscích."],
  ["Klient chce bílkoviny hlavně z prášku.", "Prášek je jen pohodlné jídlo. Spočítej, kolik mu chybí, a nejdřív nabídni tvaroh, vejce, maso a luštěniny. Jedna porce denně nevadí zdravému člověku."],
  ["Klientka bere léky na štítnou žlázu a ráno je zapíjí kávou.", "Léky nikdy neměň. Řekni jí, že káva a vápník mohou zhoršit vstřebání, a pošli ji s tím za lékařem nebo lékárníkem."],
  ["Klient říká, že nemá čas vařit.", "Najdi dvě jídla, která zvládne za deset minut, a jedno vaření na dva dny. Pomůže mražená zelenina, tuňák, vejce a předvařené luštěniny."],
  ["Klientka je nešťastná, že váha za týden stoupla o kilo.", "Vysvětli vodu, sůl, menstruaci, sacharidy a obsah střev. Kilo tuku by znamenalo asi 7 700 kcal navíc. Dívejte se na průměr za dva až čtyři týdny."],
  ["Senior jí málo a hubne, i když nechce.", "Nechtěný úbytek je důvod k lékaři. Do té doby nabídni menší a častější porce s bílkovinou a zeptej se na zuby, chuť, léky a osamělost."],
  ["Klient chce vědět, kolik jí tvůj jiný klient.", "Údaje o klientech neříkáš nikomu, ani bez jména, když by ho mohl poznat. Vrať se k jeho vlastnímu plánu."],
  ["Klientka s celiakií se ptá, jestli občas může rohlík.", "Nemůže, ani malé množství. Celiakie znamená přísnou bezlepkovou dietu na celý život pod dohledem lékaře. Pomoz jí najít bezlepkové náhrady a číst obaly."],
  ["Klient splnil cíl a neví, co dál.", "Pochval ho. Zvedněte příjem po malých krocích k udržovacímu, nechte vážení jednou týdně a domluvte se, při jaké váze se vrátí k plánu."]
);
