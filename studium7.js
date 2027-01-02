// Další otázky do témat Do hloubky, hlavně příklady z praxe, a nové mýty. Přidávají se na konec (pořadí neměň, podle něj se ukládají výsledky).
// Správná odpověď je vždy první a nesmí být nápadně nejdelší.
(more => window.STUDY.forEach(m => m.q.push(...(more[m.id] || []))))({
  vitkarty: [
    ["Multivitamin má 400 % RHP vitaminu C. Co z toho plyne?", ["Víc, než tělo běžně potřebuje", "Čtyřikrát lepší imunita", "Náhrada za celý den jídla"], "Přebytek vitaminu C tělo většinou vyloučí, vysoké dávky mohou způsobit průjem."],
    ["Ve které úpravě ztratí brokolice nejvíc vitaminu C?", ["Dlouhé vaření ve vodě", "Krátké vaření v páře", "Rychlé orestování"], "Vitamin C přejde do vody a ničí ho teplo i čas."],
    ["Který vitamin si tělo umí vyrobit ze slunce?", ["Vitamin D", "Vitamin K", "Vitamin B2"], "Vzniká v kůži působením UVB záření."]
  ],
  minkarty: [
    ["Klient má v záznamu šunku, sýr, rohlíky a chipsy. Čeho je asi moc?", ["Sodíku", "Draslíku", "Hořčíku"], "Všechno jsou typické zdroje soli."],
    ["Které jídlo dodá nejvíc draslíku?", ["Pečené brambory", "Rohlík s máslem", "Sušenky"], "Draslík je hlavně v zelenině, bramborách a luštěninách."],
    ["Klientka s anémií pije čaj ke každému jídlu. Co zkusíte?", ["Čaj až hodinu po jídle", "Silnější čaj ráno", "Čaj se lžičkou mléka"], "Třísloviny brzdí vstřebání železa. Léčbu vede lékař."]
  ],
  streva: [
    ["Kolik různých rostlin týdně je dobrý cíl pro pestrost?", ["Kolem 30", "Přesně 5", "Alespoň 100"], "Počítá se i koření, ořechy, luštěniny a obiloviny. Je to orientační cíl."],
    ["Klientka začala jíst 40 g vlákniny ze dne na den a nadýmá ji. Co teď?", ["Ubrat a přidávat postupně", "Vlákninu úplně vysadit", "Omezit pití vody"], "Střeva si zvykají několik týdnů a potřebují tekutiny."],
    ["Co pomáhá při zácpě jako první?", ["Vláknina, voda a pohyb", "Projímadlo každý den", "Vynechání snídaně"], "Když potíže trvají nebo je krev ve stolici, patří klient k lékaři."]
  ],
  obezita: [
    ["Klientka zhubla 8 kg a tři týdny stojí. Co ověříš jako první?", ["Záznam jídla a pohyb", "Jestli nemá zničený metabolismus", "Jestli jí po šesté večer"], "Porce časem rostou a menší tělo spálí méně."],
    ["Proč nestačí sledovat jen váhu?", ["Neukáže svaly, vodu ani pas", "Domácí váhy neměří správně", "Váha se mění jen jednou měsíčně"], "Doplň obvod pasu, fotky, sílu a pocit."],
    ["Klient chce zakázat všechny oblíbené potraviny. Co navrhneš?", ["Zařadit je v malé porci", "Zakázat je na půl roku", "Jíst je jen o víkendu bez limitu"], "Přísné zákazy často končí přejedením."]
  ],
  zena: [
    ["Kolik bílkovin navíc denně doporučuje EFSA ve 3. trimestru?", ["Asi 28 g", "Asi 1 g", "Asi 100 g"], "V prvním trimestru je to 1 g a ve druhém 9 g."],
    ["Co těhotná vynechá kvůli listerii?", ["Nepasterované sýry", "Dobře propečené maso", "Oloupaný banán"], "Pozor i na studené uzeniny a uzené ryby z chladu."],
    ["Kolik kofeinu denně se v těhotenství považuje za bezpečné?", ["Do 200 mg", "Do 600 mg", "Do 20 mg"], "To jsou asi dvě menší kávy za den."]
  ],
  sportvyziva: [
    ["Klientka cvičí v 18 hodin a obědvá ve 12. Co s odpolednem?", ["Svačina kolem 16. hodiny", "Nic, aby spalovala tuk", "Velká večeře v 17:30"], "Stačí třeba banán se skyrem."],
    ["Který doplněk má nejlepší důkazy pro sílu?", ["Kreatin", "L-karnitin", "Spalovač tuků"], "Stačí 3 až 5 g kreatin monohydrátu denně."],
    ["Jak poznáš, že sportovec pije dost?", ["Moč je světle žlutá", "Nikdy nemá žízeň", "Vypije 5 litrů denně"], "Tmavá moč znamená, že má doplnit."]
  ],
  deti: [
    ["Dvouletý chlapec odmítá maso. Čím doplníš železo?", ["Čočkou s paprikou", "Mlékem navíc", "Jablečnou šťávou"], "Vitamin C z papriky pomůže. Hodně mléka naopak železo ubírá."],
    ["Od kdy smí dítě med?", ["Od 1 roku", "Od 4 měsíců", "Od 6 let"], "U kojenců hrozí botulismus."],
    ["Co je nejlepší pití pro batole?", ["Voda", "Ředěný džus", "Slazený dětský čaj"], "Zuby i chuť tak zůstanou v pořádku."]
  ],
  alergie: [
    ["Klientka s intolerancí laktózy miluje sýr. Který poradíš?", ["Zrající, třeba parmazán", "Čerstvý smetanový sýr", "Syrovátkový, třeba ricotta"], "Při zrání laktóza skoro zmizí."],
    ["Jak se bezpečně potvrzuje alergie na potravinu?", ["Vyšetřením u alergologa", "Testem IgG z internetu", "Měsícem bez mléka a lepku"], "Lékař spojí příběh, kožní testy, krev a případně expoziční test."],
    ["Kde se lepek nejčastěji skrývá?", ["V sójové omáčce", "V čisté rýži", "V čerstvých bramborách"], "Běžná sójová omáčka obsahuje pšenici."]
  ],
  hlavaspanek: [
    ["Klientka jí večer u televize z nudy. Co zkusíte první?", ["Jíst jen u stolu z talíře", "Zakázat jí všechny večeře", "Koupit light chipsy"], "Změna prostředí často pomůže víc než vůle."],
    ["Co s hladem udělá probdělá noc?", ["Zvýší chuť na sladké a tučné", "Hlad na celý den zmizí", "Nezmění se vůbec nic"], "Unavený člověk navíc sní v průměru víc kalorií."],
    ["Která věta klientovi po uklouznutí pomůže?", ["Co ti pomůže u dalšího jídla?", "Musíš mít pevnější vůli.", "Zítra nejez vůbec nic."], "Trest a stud vedou k dalšímu přejedení."]
  ],
  veda: [
    ["Influencerka zhubla po čaji. Jaký je to důkaz?", ["Velmi slabý, jeden příběh", "Silný, má výsledek", "Stejný jako klinická studie"], "Nevíme, co dalšího změnila a co by se stalo bez čaje."],
    ["Co je randomizace?", ["Náhodné rozdělení do skupin", "Výběr nejlepších výsledků", "Opakování stejného měření"], "Skupiny jsou si pak na začátku podobné."],
    ["Studie měla 8 lidí. Co je její hlavní slabina?", ["Výsledek může být náhoda", "Nedá se zveřejnit", "Lidé v ní nikdy nemluví pravdu"], "Čím méně lidí, tím větší nejistota."]
  ],
  praxe: [
    ["Klient potřebuje 2 000 kcal a 25 % z bílkovin. Kolik je to gramů?", ["125 g", "50 g", "222 g"], "2 000 × 0,25 = 500 kcal, děleno 4 je 125 g."],
    ["Klientka nesnáší ryby. Čím doplníš omega 3?", ["Ořechy, lnem a řepkovým olejem", "Máslem, smetanou a tučným sýrem", "Větší porcí rýže a těstovin"], "ALA z rostlin se na EPA a DHA mění málo, zvaž olej z řas."],
    ["Čím ušetříš v jídelníčku nejvíc bez ztráty bílkovin?", ["Luštěninami a vejci", "Bio avokádem", "Proteinovými tyčinkami"], "Dobře vychází i tvaroh, tuňák a kuřecí stehna."]
  ],
  poradna: [
    ["Klientka ti napíše výsledky krve do veřejného komentáře. Co uděláš?", ["Přesunu to do soukromé zprávy", "Odpovím pod příspěvek", "Zkopíruji je do reklamy"], "Jde o údaje o zdraví, na veřejnost nepatří."],
    ["Čím zakončíš první konzultaci?", ["Jedním nebo dvěma konkrétními kroky", "Seznamem dvaceti zakázaných potravin", "Prodejem doplňků na celý rok"], "Klient má odejít s něčím, co zvládne do příště."],
    ["Klient chce po tobě diagnózu. Co odpovíš?", ["Diagnózu určí lékař", "Podle mě je to štítná žláza", "Zkuste to najít na internetu"], "Ty můžeš popsat, co vidíš v jídelníčku, a doporučit vyšetření."]
  ],
  rostlinna: [
    ["Vegan má 70 kg. Které jídlo mu dá nejvíc bílkovin?", ["Tofu s čočkou a rýží", "Salát s olivovým olejem", "Ovocné smoothie"], "Sója a luštěniny jsou hlavní zdroj."],
    ["Co u vegana pravidelně hlídat v krvi?", ["B12 a zásobu železa", "Jen hladinu cukru", "Nic, rostliny stačí"], "Rozsah vyšetření určí lékař."],
    ["Který sendvič má nejvíc rostlinných bílkovin?", ["S hummusem a tofu", "S rajčetem a salátem", "S avokádem a olejem"], "Cizrna a sója bílkoviny mají, zelenina a avokádo jen málo."]
  ],
  napoje: [
    ["Klientka pije denně tři latté po 200 kcal. Kolik je to za týden?", ["4 200 kcal", "1 400 kcal", "600 kcal"], "3 × 200 × 7 = 4 200 kcal."],
    ["Čím nejlépe začít odvykat slazeným limonádám?", ["Ubírat po jedné a ředit", "Přejít na stoprocentní džus", "Přestat pít úplně"], "Džus má cukru podobně jako limonáda."],
    ["Kdy je nejvyšší riziko dehydratace?", ["Při horečce a průjmu", "Při čtení knihy", "Po polévce k obědu"], "U dětí a seniorů to jde velmi rychle."]
  ],
  kuchyne: [
    ["Jak poznáš bezpečně propečené kuře?", ["Uvnitř má aspoň 75 °C", "Kůrka je krásně zlatá", "Voní po pečeném"], "Barva kůrky nic neříká, jistotu dá teploměr."],
    ["Jak rychle dát zbytky jídla do lednice?", ["Do 2 hodin", "Do 8 hodin", "Až druhý den"], "Velký hrnec rozděl do menších krabiček, rychleji zchladne."],
    ["Proč nepéct brambory dotmava?", ["Vzniká víc akrylamidu", "Ztratí všechen škrob", "Budou mít víc tuku"], "Stačí zlatá barva."]
  ],
  senior: [
    ["Senior po chřipce zhubl 4 kg a je slabý. Co je první krok?", ["Kontrola u lékaře", "Redukční dieta", "Jen vývar na týden"], "Nechtěný úbytek může znamenat podvýživu nebo jinou nemoc."],
    ["Která svačina je pro seniora nejlepší?", ["Tvaroh s ovocem", "Suchý rohlík", "Černá káva"], "Má bílkoviny, vápník a snadno se jí."],
    ["Které cvičení snižuje riziko pádů?", ["Síla nohou a rovnováha", "Jen protahování krku", "Dlouhé sezení s činkou"], "Pomáhá třeba vstávání ze židle a stoj u opory."]
  ]
});
window.MYTHS.push(
  ["Chléb se při hubnutí jíst nesmí.", 0, "Rozhoduje celkové množství. Krajíc celozrnného chleba s vejcem zasytí a do plánu se vejde.", "Výživa"],
  ["Tuňák z konzervy je dobrý zdroj bílkovin.", 1, "Má kolem 25 g bílkovin na 100 g. Ber ho ve vlastní šťávě a střídej s jinými rybami.", "Výživa"],
  ["Citronová voda nalačno spaluje tuk.", 0, "Je to voda s trochou vitaminu C. Tuk nespálí, ale pít ji můžeš.", "Výživa"],
  ["Brambory mají méně kalorií než stejná váha uvařené rýže.", 1, "Brambory mají kolem 80 kcal na 100 g, uvařená rýže asi 130.", "Výživa"],
  ["Kysané zelí dodá vitamin C i v zimě.", 1, "Proto ho kdysi vozili námořníci. Má ale i dost soli.", "Výživa"],
  ["Med je dietní náhrada cukru.", 0, "Má skoro stejně kalorií a počítá se mezi volné cukry.", "Výživa"],
  ["Fitness tyčinka je vždy zdravější než čokoláda.", 0, "Některé mají stejně cukru i kalorií. Přečti si tabulku na obalu.", "Výživa"],
  ["Zmrazit chléb je v pořádku.", 1, "Nezplesniví a neztratí živiny. Krájený vytáhneš po krajících.", "Výživa"],
  ["Hlad večer může znamenat málo bílkovin přes den.", 1, "Bílkoviny a vláknina u snídaně a oběda večerní chutě často zmírní.", "Výživa"],
  ["Chůze po jídle pomáhá srovnat cukr v krvi.", 1, "Svaly si cukr berou z krve. Stačí deset až patnáct minut.", "Cvičení"],
  ["Plank spálí tuk na břiše.", 0, "Zpevní střed těla, ale místo, odkud tuk zmizí, si vybrat nejde.", "Cvičení"],
  ["Ženám po činkách rychle narostou velké svaly.", 0, "Na to by bylo potřeba mnoho let těžkého tréninku a hodně jídla.", "Cvičení"],
  ["Před silovým tréninkem stačí rozehřátí lehkou váhou.", 1, "Pět minut pohybu a lehčí série cviku, který tě čeká, tělo připraví dobře.", "Cvičení"],
  ["Když tě píchne v koleni, máš to rozcvičit.", 0, "Při ostré bolesti přestaň. Když nepřejde, patří to k lékaři nebo fyzioterapeutovi.", "Cvičení"],
  ["Kroky po domě se do pohybu počítají.", 1, "Každodenní pohyb tvoří velkou část výdeje.", "Cvičení"],
  ["Váha po tréninku může dočasně stoupnout.", 1, "Svaly zadrží vodu, když se opravují. Není to tuk.", "Cvičení"],
  ["HDL cholesterol odvádí cholesterol do jater.", 1, "LDL ho naopak rozváží do tkání.", "Zkouška"],
  ["Éčka jsou vždy umělé látky.", 0, "E300 je vitamin C a E440 pektin z ovoce.", "Zkouška"],
  ["Potravina „spotřebujte do“ se po datu ještě může jíst.", 0, "Tohle datum je u rychle se kazících potravin a po něm se jíst nemají.", "Zkouška"],
  ["Glykogen je zásoba cukru v játrech a svalech.", 1, "Ve svalech ho bývá asi 400 g a v játrech kolem 100 g.", "Zkouška"],
  ["Ghrelin tlumí hlad.", 0, "Ghrelin hlad zvyšuje. Tlumí ho leptin, GLP-1 a cholecystokinin.", "Zkouška"],
  ["Bioimpedance měří tuk přímo.", 0, "Měří odpor těla a tuk z něj dopočítá, proto záleží na vodě v těle.", "Zkouška"],
  ["Sůl je sodík a chlor.", 1, "Chlorid sodný. Gram sodíku je v 2,5 g soli.", "Zkouška"],
  ["Klientovi s dietou při selhání ledvin sestaví jídelníček poradkyně sama.", 0, "Léčebnou dietu vede lékař a nutriční terapeut.", "Zkouška"]
);
