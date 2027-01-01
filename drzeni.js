// Držení těla: kresby postav, co je na nich vidět a které svaly bývají zkrácené a oslabené.
// z = pohled z boku (b) nebo zezadu (z). p = body postavy: z boku hlava, krk, hrudník, bedra, kříž, koleno, kotník; zezadu viz posSvg v app.js.
// mark = místo odchylky, ukáže se až po odpovědi. str = protáhnout, sil = posílit (názvy cviků, které appka umí nakreslit).
window.POSTURES = [
  { id: "ok", z: "b", name: "Správné držení", tech: "vzpřímené držení těla", p: [[54, 21], [45, 44], [39, 66], [47, 92], [42, 108], [49, 146], [47, 184]],
    see: "Ucho, rameno, kyčel a přední část kotníku jsou v jedné svislé ose. Páteř má mírné křivky.", note: "Porovnávej s touhle postavou každou další." },
  { id: "hlava", z: "b", name: "Předsunutá hlava", tech: "předsun hlavy", p: [[70, 25], [47, 45], [39, 66], [47, 92], [42, 108], [49, 146], [47, 184]], mark: [68, 27, 17],
    see: "Ucho je před ramenem a brada míří dopředu. Zbytek páteře je v pořádku.", short: "svaly na zadní straně krku a horní část trapézu", weak: "hluboké ohybače krku", str: ["Ucho k rameni"], sil: ["Zasunutí brady"], note: "Častá je u lidí, kteří dlouho sedí u počítače nebo s telefonem." },
  { id: "kyfoza", z: "b", name: "Kulatá záda", tech: "hyperkyfóza hrudní páteře", p: [[70, 32], [44, 50], [25, 70], [42, 95], [41, 109], [49, 146], [47, 184]], mark: [28, 69, 19],
    see: "Hrudní páteř je hodně vyklenutá dozadu, ramena a hlava jdou dopředu.", short: "prsní svaly a horní část trapézu", weak: "mezilopatkové svaly a dolní část trapézu", str: ["Hrudník ve dveřích"], sil: ["Lopatky k sobě", "Veslování s gumou vsedě"], note: "Spolu s předsunutou hlavou patří k hornímu zkříženému syndromu." },
  { id: "lordoza", z: "b", name: "Prohnutá bedra", tech: "hyperlordóza bederní páteře", p: [[53, 21], [43, 44], [37, 64], [58, 92], [37, 111], [48, 148], [47, 184]], mark: [55, 93, 19],
    see: "Bedra jsou hodně prohnutá, pánev je překlopená dopředu a břicho vystupuje.", short: "ohybače kyčle a vzpřimovače v bedrech", weak: "břišní a hýžďové svaly", str: ["Protažení kyčle v kleku", "Poloha dítěte"], sil: ["Mrtvý brouk", "Zvedání pánve vleže"], note: "Patří k dolnímu zkříženému syndromu." },
  { id: "plocha", z: "b", name: "Plochá záda", tech: "oploštělá páteř", p: [[57, 21], [46, 44], [45, 66], [45, 90], [46, 109], [50, 146], [47, 184]], mark: [45, 78, 21],
    see: "Páteř je skoro rovná, bedrům chybí prohnutí a pánev je podsazená.", short: "svaly na zadní straně stehen a břišní svaly", weak: "ohybače kyčle a vzpřimovače v bedrech", str: ["s:hamstringy"], sil: ["Bird dog na čtyřech"], note: "Páteř pak hůř tlumí nárazy." },
  { id: "skolioza", z: "z", name: "Vybočená páteř", tech: "skolióza", spine: [[50, 38], [59, 60], [42, 86], [50, 106]], sh: [45, 51], hip: [108, 104], knee: 9, ankle: 8, mark: [52, 72, 24],
    see: "Páteř je vybočená do strany. Jedno rameno i jedna strana pánve bývají výš, v předklonu vystoupí jedna strana hrudníku.", note: "Poradkyně ji neléčí. Klient patří k lékaři nebo fyzioterapeutovi, který určí i cvičení." },
  { id: "ramena", z: "z", name: "Jedno rameno výš", tech: "asymetrie ramen", spine: [[50, 38], [50, 60], [50, 86], [50, 106]], sh: [42, 54], hip: [106, 106], knee: 9, ankle: 8, mark: [27, 43, 15],
    see: "Ramena nejsou ve stejné výšce, ale páteř je rovná.", short: "často horní část trapézu na vyšší straně", str: ["Ucho k rameni"], note: "Mívá ji člověk, který nosí tašku na jedné straně. Může to být i první známka skoliózy, proto si všimni celé páteře." },
  { id: "valgus", z: "z", name: "Kolena do X", tech: "valgózní kolena", spine: [[50, 38], [50, 60], [50, 86], [50, 106]], sh: [47, 47], hip: [106, 106], knee: 4, ankle: 17, mark: [50, 147, 17],
    see: "Kolena se dotýkají a kotníky jsou od sebe.", weak: "často hýžďové svaly na boku", sil: ["Úkroky do stran s gumou"], note: "Část lidí to má dané stavbou kostí. Při bolesti patří k lékaři nebo fyzioterapeutovi." },
  { id: "varus", z: "z", name: "Kolena do O", tech: "varózní kolena", spine: [[50, 38], [50, 60], [50, 86], [50, 106]], sh: [47, 47], hip: [106, 106], knee: 20, ankle: 7, mark: [50, 147, 27],
    see: "Kotníky jsou u sebe a mezi koleny zůstává mezera.", note: "Bývá dané stavbou kostí, cvičení tvar kostí nezmění. Při bolesti patří klient k lékaři." }
];
// Otázky k postavám: [postava, otázka, [správně, špatně, špatně], proč]. Pořadí neměň, podle něj se ukládají výsledky.
window.POSTURE_Q = [
  ["kyfoza", "Které svaly tu bývají zkrácené?", ["Prsní svaly a horní trapéz", "Břišní a hýžďové svaly", "Lýtkové a bércové svaly"], "Ramena táhnou dopředu a nahoru, proto se protahují."],
  ["kyfoza", "Které svaly tu bývají oslabené?", ["Mezilopatkové svaly", "Velké prsní svaly", "Ohybače lokte"], "Neudrží lopatky vzadu, proto se posilují, třeba veslováním."],
  ["lordoza", "Které svaly tu bývají zkrácené?", ["Ohybače kyčle a vzpřimovače v bedrech", "Břišní svaly a svaly hýždí", "Prsní svaly a svaly mezi lopatkami"], "Překlápějí pánev dopředu."],
  ["lordoza", "Které svaly tu bývají oslabené?", ["Břišní a hýžďové svaly", "Ohybače kyčle a bedra", "Lýtka a prsní svaly"], "Neudrží pánev ve střední poloze."],
  ["lordoza", "Ke kterému syndromu tohle držení patří?", ["Dolní zkřížený", "Horní zkřížený", "Syndrom karpálního tunelu"], "Zkrácené ohybače kyčle a bedra, oslabené břicho a hýždě."],
  ["kyfoza", "Ke kterému syndromu tohle držení patří?", ["Horní zkřížený", "Dolní zkřížený", "Syndrom karpálního tunelu"], "Zkrácené prsní svaly a horní trapéz, oslabené mezilopatkové svaly a ohybače krku."],
  ["skolioza", "Co uděláš, když tohle vidíš u klienta?", ["Pošlu ho k lékaři nebo fyzioterapeutovi", "Sestavím mu cviky na narovnání páteře", "Řeknu mu diagnózu a za rok ho zkontroluju"], "Poradkyně odchylku popíše, diagnózu a cvičení určuje odborník."],
  ["ok", "Co má být z boku v jedné svislé ose?", ["Ucho, rameno, kyčel a přední část kotníku", "Nos, hrudník, koleno a špička nohy", "Brada, loket, břicho a pata"], "Pomáhá představa svislé olovnice."]
];
