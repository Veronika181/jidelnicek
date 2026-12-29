// Omáčky a zálivky (vlastní recepty), kvíz Pravda, nebo mýtus a domácí kruháče s časovačem.
// Omáčka: [název, k čemu, [[surovina z data.js, gramy na porci]], postup]
window.SAUCES = [
  ["Rychlá rajčatová", "těstoviny, kuřecí, vejce", [["Rajčatové pasírované (passata)", 100], ["Olivový olej", 2]], "Na oleji krátce ohřej česnek, přidej passatu, sůl a bazalku a 5 minut povař."],
  ["Jogurtová s česnekem", "brambory, kuřecí, pečená zelenina", [["Řecký jogurt 2 %", 50], ["Česnek", 2]], "Prolisuj česnek, smíchej s jogurtem, solí a pepřem. Nech chvíli odležet."],
  ["Okurková na způsob tzatziki", "krůtí, ryba, tortilla", [["Řecký jogurt 2 %", 45], ["Okurka salátová", 40]], "Okurku nastrouhej, osol a vymačkej. Smíchej s jogurtem, česnekem a pár kapkami citronu."],
  ["Hořčičná zálivka", "listový salát, fazolky", [["Hořčice", 10], ["Olivový olej", 3], ["Med", 2]], "Všechno protřepej ve sklenici s lžící vody a lžičkou octa."],
  ["Citronová zálivka", "rajčata, okurka, tuňák", [["Olivový olej", 5]], "Smíchej olej se šťávou z půlky citronu, solí a pepřem. Lžičku oleje opravdu odměř."],
  ["Kečupová s paprikou", "domácí hranolky, karbanátky", [["Kečup", 20], ["Řecký jogurt 2 %", 20]], "Smíchej kečup s jogurtem a mletou sladkou paprikou. Chutná trochu jako burgerová."],
  ["Rajčatová salsa", "krůtí, tortilla, vejce", [["Rajčata", 100], ["Cibule", 15]], "Nakrájej nadrobno, přidej citron, sůl a špetku chilli. Nech 10 minut stát."],
  ["Sójová s česnekem", "rýže, nudličky, zelenina na pánev", [["Sójová omáčka", 15], ["Med", 5], ["Česnek", 3]], "Smíchej a přidej na poslední minutu na pánev. Jídlo už nesol, omáčka je slaná dost."],
  ["Špenátová", "těstoviny, losos", [["Špenát listový (mražený)", 80], ["Smetana na vaření 12 %", 15]], "Špenát podus s česnekem, přidej smetanu, sůl a muškátový oříšek."],
  ["Hořčicová se skyrem", "studené maso, vejce, sendvič", [["Skyr bílý", 40], ["Hořčice", 10]], "Smíchej s pepřem a nasekanou pažitkou nebo cibulkou. Je skoro bez tuku."]
];
// Tvrzení, je pravda (1) / mýtus (0), vysvětlení, téma. Nové přidávej jen na konec.
window.MYTHS = [
  ["Po šesté večer se všechno jídlo ukládá do tuku.", 0, "Rozhoduje, kolik sníš za celý den a týden. Pozdní jídlo vadí hlavně tehdy, když je navíc nebo ruší spánek.", "Výživa"],
  ["Kilo tuku odpovídá zhruba 7 700 kcal.", 1, "Je to užitečný odhad. Ve skutečnosti se během hubnutí mění i voda a výdej.", "Výživa"],
  ["Sacharidy brání hubnutí.", 0, "Hubne se i s přílohou, když sedí celkové kalorie. Celozrnné a luštěniny navíc zasytí.", "Výživa"],
  ["Detoxikační šťávy vyčistí tělo.", 0, "O odpadní látky se starají játra a ledviny. Šťávy mají málo bílkovin i vlákniny.", "Výživa"],
  ["Mražená zelenina může být stejně dobrá jako čerstvá.", 1, "Mrazí se brzy po sklizni, takže si vitaminy dobře udrží.", "Výživa"],
  ["Hnědý cukr je výrazně zdravější než bílý.", 0, "Rozdíl v minerálech je zanedbatelný a kalorie jsou skoro stejné.", "Výživa"],
  ["Vařené a zchlazené brambory mají víc rezistentního škrobu.", 1, "Část škrobu se při chlazení změní a chová se podobně jako vláknina.", "Výživa"],
  ["Bezlepkové potraviny pomáhají zhubnout.", 0, "Bez lepku musí jíst hlavně lidé s celiakií. Bezlepkové sušenky mají kalorií stejně nebo víc.", "Výživa"],
  ["Na břišní tuk pomáhají sklapovačky.", 0, "Sklapovačky posílí břišní svaly. Odkud tuk zmizí, si vybrat nejde.", "Cvičení"],
  ["Svaly rostou hlavně při odpočinku po tréninku.", 1, "Trénink dá podnět, přestavba probíhá v následujících hodinách a dnech. Pomáhá spánek a bílkoviny.", "Cvičení"],
  ["Tuk se může změnit ve sval.", 0, "Jsou to dvě různé tkáně. Tuku může ubývat a svalu zároveň přibývat.", "Cvičení"],
  ["Bolest svalů druhý den je důkaz dobrého tréninku.", 0, "Bolí hlavně nezvyklý pohyb. Lepší měřítko je, že zvládneš víc než minule.", "Cvičení"],
  ["Rychlá chůze se počítá jako cvičení.", 1, "Svižná chůze, při které mluvíš, ale nezazpíváš, patří mezi středně náročný pohyb.", "Cvičení"],
  ["Ženy by měly cvičit jen s malými činkami.", 0, "Ženy sílí po stejných zásadách jako muži. Váha má odpovídat síle a technice.", "Cvičení"],
  ["Čím víc se potíš, tím víc tuku spálíš.", 0, "Pot chladí tělo. Váha po něm klesne o vodu, která se vrátí s pitím.", "Cvičení"],
  ["Silový trénink prospívá i kostem.", 1, "Kosti na zatížení reagují a udržují si pevnost, což je důležité hlavně po menopauze.", "Cvičení"],
  ["Protažení před cvičením spolehlivě zabrání zranění.", 0, "Dlouhé statické protažení zranění spolehlivě nesníží. Lepší je rozcvička v pohybu a postupné přidávání.", "Cvičení"],
  ["Kolagen v prášku nahradí ostatní bílkoviny.", 0, "Chybí mu tryptofan, proto není plnohodnotný. Na svaly je lepší maso, vejce, mléčné výrobky nebo sója.", "Zkouška"],
  ["BMI neodliší sval od tuku.", 1, "Počítá jen váhu a výšku. Proto se doplňuje obvodem pasu a dalšími údaji.", "Zkouška"],
  ["Výživová poradkyně může klientovi upravit dávku léku.", 0, "Léky mění jen lékař. Poradkyně klienta odkáže a dietu při nemoci řeší nutriční terapeut s lékařem.", "Zkouška"],
  ["Vitamin B12 mají vegani doplňovat.", 1, "Rostlinná strava ho spolehlivě nedodá. Potřebují doplněk nebo obohacené potraviny.", "Zkouška"],
  ["Vitaminy A, D, E a K se rozpouštějí ve vodě.", 0, "Rozpouštějí se v tucích, proto se líp vstřebají s jídlem, které nějaký tuk má.", "Zkouška"],
  ["Celiakie je alergie na lepek.", 0, "Je to autoimunitní nemoc, kterou diagnostikuje lékař. Lepek se nemá vysadit před vyšetřením.", "Zkouška"],
  ["Gram alkoholu má víc energie než gram sacharidů.", 1, "Alkohol má 7 kcal na gram, sacharidy 4.", "Zkouška"],
  ["Přírodní doplněk stravy nemůže uškodit.", 0, "I byliny se mohou ovlivňovat s léky. Třezalka třeba oslabuje účinek některých antikoncepčních tablet.", "Zkouška"],
  ["Nejvíc energie na zpracování potřebují bílkoviny.", 1, "Asi 20–30 % jejich energie, u sacharidů 5–10 % a u tuků do 3 %.", "Zkouška"],
  ["Příliš mnoho vody nemůže škodit.", 0, "Velké množství během krátké doby může nebezpečně zředit sodík v krvi.", "Zkouška"],
  ["Těhotná žena má jíst za dva.", 0, "Energie navíc je potřeba jen trochu a hlavně ve druhé a třetí třetině. Důležitější je kvalita.", "Zkouška"],
  ["Údaj „light“ na obalu znamená málo kalorií.", 0, "Znamená aspoň o 30 % méně určité složky než u podobných výrobků. Kalorií může být pořád hodně.", "Zkouška"],
  ["Kofein může zhoršit spánek i odpoledne.", 1, "Polovina ho v těle zůstává zhruba pět hodin, u někoho i déle.", "Výživa"],
  ["Kokosový olej je na hubnutí nejlepší.", 0, "Má stejně kalorií jako jiné oleje a hodně nasycených tuků. Na každý den se hodí víc řepkový nebo olivový.", "Výživa"],
  ["Luštěniny dvakrát týdně prospějí trávení i peněžence.", 1, "Mají vlákninu, bílkoviny a nízkou cenu. Když nadýmají, začni menší porcí.", "Výživa"],
  ["Ovoce se kvůli cukru při hubnutí jíst nemá.", 0, "Celé ovoce má vlákninu a vodu a zasytí. Dva kusy denně se do plánu vejdou bez potíží.", "Výživa"],
  ["Jídlo z mikrovlnky je škodlivé.", 0, "Mikrovlny jen rozhýbou vodu a jídlo ohřejí. Používej vhodné nádoby a jídlo promíchej, ať je horké všude.", "Výživa"],
  ["Pomalejší jedení pomáhá sníst méně.", 1, "Signál sytosti přichází se zpožděním. Odlož příbor a dej tomu aspoň 15 minut.", "Výživa"],
  ["Žloutek je třeba vyhazovat kvůli cholesterolu.", 0, "U většiny zdravých lidí ovlivní cholesterol v krvi víc nasycené tuky. Ve žloutku je hodně vitaminů.", "Výživa"],
  ["Chůze do kopce zatíží zadek víc než chůze po rovině.", 1, "Kyčel pracuje ve větším rozsahu. Na pásu proto přidej sklon opatrně a po malých krocích.", "Cvičení"],
  ["Kdo chce zhubnout, musí běhat.", 0, "Pomůže jakýkoli pohyb, který vydržíš. Chůze a posilování jsou ke kloubům často šetrnější.", "Cvičení"],
  ["Když nemám svalovku, neměla jsem cvičit s takovou váhou.", 0, "Chybějící bolest nic špatného neznamená. Tělo si na cvik zvyklo.", "Cvičení"],
  ["Na posilování je po padesátce pozdě.", 0, "Svaly a síla se zlepšují i v osmdesáti. Začíná se s lehkou váhou a dobrou technikou.", "Cvičení"],
  ["Dva dny bez cvičení zničí výsledky.", 0, "Síla vydrží i dva až tři týdny pauzy. Odpočinek k tréninku patří.", "Cvičení"],
  ["Kratší pauzy mezi sériemi dělají cvičení namáhavějším.", 1, "Srdce pracuje víc, ale zvedneš míň. U těžkých cviků si dopřej 1–2 minuty.", "Cvičení"],
  ["Jedna porce zeleniny je zhruba velikost pěsti.", 1, "Pěst je dobrá pomůcka. Cíl je dohromady aspoň 400 gramů ovoce a zeleniny denně.", "Zkouška"],
  ["Datum „minimální trvanlivosti“ znamená, že jídlo je druhý den nebezpečné.", 0, "Mluví o kvalitě. Nebezpečí hlídá „spotřebujte do“, které se překračovat nesmí.", "Zkouška"],
  ["Inzulin se tvoří ve slinivce.", 1, "Vyrábějí ho beta-buňky slinivky a pomáhá dostat glukózu do buněk.", "Zkouška"],
  ["Tuky se tráví hlavně v žaludku.", 0, "Hlavní práce probíhá v tenkém střevě, kde pomáhá žluč z jater a lipáza ze slinivky.", "Zkouška"],
  ["Železo ze špenátu se vstřebá stejně dobře jako z hovězího.", 0, "Hemové železo z masa se využije líp. Rostlinnému pomůže vitamin C.", "Zkouška"],
  ["Složky na obalu jsou seřazené podle množství.", 1, "První je ta, které bylo při výrobě nejvíc.", "Zkouška"],
  ["Klient nemusí souhlasit se zapsáním svých nemocí.", 0, "Údaje o zdraví mají zvláštní ochranu a poradkyně k nim obvykle potřebuje výslovný souhlas.", "Zkouška"],
  ["Glykemický index stejné potraviny je vždy stejný.", 0, "Mění se podle zralosti, úpravy i toho, s čím ji sníš.", "Zkouška"]
];
// Domácí kruháče: práce, pauza, kola. Písmena jsou bolavá místa z bolest.js.
window.CIRCUITS = [
  { id: "k-nohy", icon: "🍑", name: "Nohy a zadek", when: "Připrav si krátkou gumu a podložku. Nedávej ho den před fitkem.", sec: 40, rest: 20, rounds: 2, moves: [
    ["Dřep s gumou nad koleny", "Zadek dozadu, kolena tlač lehce do gumy. Dole nemusíš být hluboko.", "KY"],
    ["Zvedání pánve s gumou", "Vleže, guma nad koleny. Stáhni zadek a zvedni pánev, nahoře vteřinu drž.", "Y"],
    ["Úkroky do stran s gumou", "V mírném podřepu dělej malé kroky do strany. Guma zůstává napnutá.", "KY"],
    ["Zanožování ve stoje", "Drž se židle a zanožuj nataženou nohu dozadu, trup se nehýbe. V půlce vyměň nohu.", "Y"],
    ["Výpony na špičky", "Pomalu nahoru a ještě pomaleji dolů.", "T"]] },
  { id: "k-ruce", icon: "💪", name: "Ruce a záda", when: "Připrav si činky 1,5 kg, dlouhou gumu a židli.", sec: 40, rest: 20, rounds: 2, moves: [
    ["Veslování s gumou vsedě", "Gumu dej kolem chodidel, záda rovná. Táhni lokty podél těla a stáhni lopatky.", "LB"],
    ["Biceps s činkami", "Lokty u těla, zvedej pomalu a ještě pomaleji spouštěj.", "LZ"],
    ["Roztahování gumy před tělem", "Ruce před hrudníkem skoro natažené, roztáhni gumu do stran.", "R"],
    ["Tlaky nad hlavu s činkami", "Zpevni břicho a zatlač činky nahoru. Neprohýbej se v bedrech.", "RCLB"],
    ["Triceps s činkou za hlavou", "Jednu činku drž oběma rukama, lokty míří dopředu a jen se ohýbají.", "RL"]] },
  { id: "k-stred", icon: "🧘", name: "Břicho a střed těla", when: "Stačí podložka a kuchyňská linka. Nezadržuj dech.", sec: 30, rest: 20, rounds: 3, moves: [
    ["Mrtvý brouk", "Na zádech střídavě natahuj protilehlou ruku a nohu. Bedra drž na zemi.", ""],
    ["Bird dog na čtyřech", "Natáhni protilehlou ruku a nohu, vteřinu drž a vyměň.", "KZR"],
    ["Plank o linku", "Předloktí o linku, tělo v jedné rovině, stáhni zadek a břicho.", "R"],
    ["Zvedání pánve vleže", "Chodidla na zemi, zvedni pánev a pomalu ji polož obratel po obratli.", "Y"]] },
  { id: "k-kardio", icon: "❤️", name: "Kardio bez skákání", when: "Sousedi o tobě nebudou vědět. Drž tempo, při kterém ještě řekneš krátkou větu.", sec: 40, rest: 20, rounds: 2, moves: [
    ["Pochod na místě", "Zvedej kolena a pracuj rukama. Čím výš kolena, tím víc práce.", "KY"],
    ["Úkroky s předpažením", "Krok do strany a přinož, ruce tlač dopředu a zpátky.", "KR"],
    ["Vstávání ze židle", "Vstaň bez pomoci rukou a pomalu si zase sedni.", "KY"],
    ["Boxování do vzduchu", "Stůj pevně, břicho zpevněné. Střídej ruce a lokty nepropínej.", "RL"],
    ["Zakopávání ve stoje", "Střídavě zvedej patu k zadku a ruce přitahuj k tělu.", "K"]] }
];
// Týdenní výzvy: kolikrát za týden (n) to splnit. Pořadí určuje, která je na řadě, nové přidávej na konec.
window.CHALLENGES = [
  { id: "po-obede", i: "🚶", name: "Po jídle se 10 minut projdi", n: 3, why: "Venku nebo na pásu, obojí se počítá." },
  { id: "zelenina", i: "🥦", name: "K večeři si přidej zeleninu navíc", n: 4, why: "Stačí hrst okurky nebo papriky. Zasytí a skoro nic nestojí." },
  { id: "vecer", i: "📦", name: "Večer si nachystej jídlo na zítra", n: 4, why: "Ráno pak nemusíš nic řešit." },
  { id: "voda", i: "💧", name: "Vypij 8 sklenic vody", n: 4, why: "Měj láhev pořád na očích." },
  { id: "obrazovka", i: "📵", name: "Jedno jídlo bez telefonu a televize", n: 5, why: "Líp poznáš, kdy už máš dost." },
  { id: "pomalu", i: "🐢", name: "U oběda seď aspoň 15 minut", n: 4, why: "Pocit sytosti přichází se zpožděním." },
  { id: "spanek", i: "😴", name: "Jdi spát o půl hodiny dřív", n: 4, why: "Po špatném spánku bývá větší chuť na sladké." },
  { id: "odskrtat", i: "✅", name: "Odškrtni všech 5 jídel", n: 5, why: "I když sníš něco jiného, zapiš to. Uvidíš, kde to drhne." },
  { id: "protazeni", i: "🧘", name: "5 minut se protáhni", n: 3, why: "Sestavu s časovačem máš ve Fitku." },
  { id: "sladke", i: "🍫", name: "Den bez sladkého navíc", n: 4, why: "Sladké z jídelníčku se nepočítá, to je v plánu." },
  { id: "vstan", i: "🪑", name: "U počítače každou hodinu vstaň", n: 4, why: "Stačí dojít si pro vodu." },
  { id: "schody", i: "🪜", name: "Místo výtahu jdi po schodech", n: 4, why: "Když bolí kolena, vyměň výzvu za jinou." },
  { id: "radost", i: "💛", name: "Napiš si jednu věc, která se povedla", n: 5, why: "Třeba do Poznámek k týdnu." }
];
