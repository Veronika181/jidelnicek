// Nové otázky ke zkoušce, hlavně krátké příklady z praxe. Přidávají se na konec (pořadí neměň, podle něj se ukládají výsledky).
// Musí se načíst až po zkouska5.js. Správná odpověď je vždy první a nesmí být nápadně nejdelší.
(more => window.EXAM.forEach(m => m.q.push(...(more[m.id] || []))))({
  z1a: [
    ["Jídlo má 20 g bílkovin, 40 g sacharidů a 10 g tuků. Kolik má kcal?", ["330", "280", "630"], "20 × 4 + 40 × 4 + 10 × 9 = 80 + 160 + 90."],
    ["Které jídlo má nejvyšší hustotu živin?", ["Tvaroh s paprikou", "Croissant s máslem", "Rýžové chlebíčky"], "Hodně bílkovin, vápníku a vitaminu C na málo kalorií."],
    ["Kolik energie dává v EU na obalu gram vlákniny?", ["2 kcal", "0 kcal", "4 kcal"], "Část vlákniny zpracují střevní bakterie, proto se počítají 2 kcal."],
    ["Co z toho nedává tělu žádnou energii?", ["Minerální látky", "Alkohol", "Vláknina"], "Minerální látky, vitaminy a voda energii nemají."]
  ],
  z1b: [
    ["Klientka vyřadila všechny tuky. Co jí může chybět?", ["Vitaminy A, D, E a K", "Vitamin C a B12", "Draslík a sodík"], "Vitaminy rozpustné v tucích se bez tuku špatně vstřebávají."],
    ["Jaký podíl energie z nasycených tuků se obvykle doporučuje?", ["Do 10 %", "Kolem 25 %", "Aspoň 40 %"], "Zbytek tuků mají tvořit hlavně nenasycené."],
    ["Která ryba má nejvíc omega 3?", ["Makrela", "Treska", "Pangas"], "Tučné mořské ryby mají EPA a DHA, libové jen málo."],
    ["Čím je nejlepší nahradit část másla v jídelníčku?", ["Řepkovým olejem", "Kokosovým olejem", "Sádlem"], "Řepkový olej má málo nasycených tuků a obsahuje ALA."]
  ],
  z1c: [
    ["Kolik vlákniny denně doporučuje EFSA dospělým?", ["Asi 25 g", "Asi 5 g", "Asi 80 g"], "Je to množství spojené s dobrou funkcí střev."],
    ["Co je laktóza?", ["Glukóza a galaktóza", "Glukóza a fruktóza", "Dvě glukózy"], "Štěpí ji enzym laktáza v tenkém střevě."],
    ["Klientku po sklenici mléka bolí břicho, po jogurtu ne. Co je pravděpodobné?", ["Má málo laktázy", "Má alergii na lepek", "Má nedostatek železa"], "V jogurtu část laktózy rozložily bakterie. Diagnózu potvrdí lékař."],
    ["Které jídlo má nejvíc škrobu?", ["Vařené brambory", "Čerstvé jahody", "Salátová okurka"], "Brambory ukládají energii v hlízách právě jako škrob."]
  ],
  z1d: [
    ["Klient váží 80 kg a má jíst 1,6 g bílkovin na kilo. Kolik je to za den?", ["128 g", "50 g", "160 g"], "80 × 1,6 = 128 g."],
    ["Čím doplní vegetariánka bílkoviny k misce rýže?", ["Tofu nebo čočkou", "Olivovým olejem", "Listovým salátem"], "Luštěniny mají lysin, který v rýži chybí."],
    ["Které jídlo má nejvíc bílkovin v běžné porci?", ["Kuřecí prsa, 150 g", "Mandle, 30 g", "Vařená rýže, 150 g"], "Prsa dají asi 35 g, mandle zhruba 6 g a rýže kolem 4 g."],
    ["Ze které bílkoviny vzniká dlouhým vařením želatina?", ["Kolagen", "Kasein", "Albumin"], "Je hlavní bílkovinou vaziva, kůže a šlach."]
  ],
  z1e: [
    ["Klientka pracuje v noci a v zimě nechodí ven. Který vitamin řešit?", ["Vitamin D", "Vitamin C", "Vitamin E"], "Tvoří se v kůži ze slunce, v zimě v Česku skoro vůbec."],
    ["Proč má žena plánující těhotenství brát kyselinu listovou?", ["Chrání před vadami neurální trubice", "Zvyšuje hladinu vápníku v kostech", "Brání vzniku ranní nevolnosti"], "Obvykle 400 µg denně, začít aspoň měsíc před početím."],
    ["Který vitamin se může v těle nahromadit a škodit?", ["Vitamin A", "Vitamin C", "Vitamin B1"], "Vitaminy rozpustné v tucích se ukládají. V těhotenství jsou vysoké dávky A nebezpečné."],
    ["Co se stane s vitaminem C, když zeleninu dlouho vaříš ve vodě?", ["Zčásti přejde do vody", "Změní se na vitamin A", "Jeho množství stoupne"], "Je rozpustný ve vodě a citlivý na teplo. Lepší je vaření v páře."]
  ],
  z1f: [
    ["Klient jí 9 g soli denně. Jaké je doporučení WHO?", ["Méně než 5 g", "Méně než 12 g", "Alespoň 9 g"], "Pět gramů je zhruba jedna čajová lžička včetně soli v pečivu a uzeninách."],
    ["Co zlepší vstřebání železa z čočky?", ["Paprika nebo citron", "Černý čaj k jídlu", "Sklenice mléka"], "Vitamin C pomáhá, čaj a vápník ve stejném jídle překážejí."],
    ["Který minerál je potřeba pro hormony štítné žlázy?", ["Jod", "Zinek", "Fluor"], "Zdrojem je jodovaná sůl, mořské ryby a mléčné výrobky."],
    ["Které jídlo má nejvíc zinku?", ["Hovězí maso", "Jablečný kompot", "Bílá rýže"], "Maso má zinek v dobře využitelné podobě."]
  ],
  z2a: [
    ["Která část nervové soustavy převládá v klidu a po jídle?", ["Parasympatikus", "Sympatikus", "Míšní reflex"], "Podporuje trávení, sympatikus naopak připravuje na výkon a stres."],
    ["Kde se v ledvinách filtruje krev?", ["V nefronech", "V alveolech", "V jaterních lalůčcích"], "V každé ledvině jich je asi milion."],
    ["Která žláza je zároveň endokrinní i exokrinní?", ["Slinivka břišní", "Štítná žláza", "Hypofýza"], "Do krve dává inzulin, do střeva trávicí enzymy."],
    ["Co roznáší po těle kyslík?", ["Červené krvinky", "Bílé krvinky", "Krevní destičky"], "Kyslík se váže na hemoglobin."]
  ],
  z2b: [
    ["Kde se vstřebá většina živin?", ["V tenkém střevě", "V žaludku", "V tlustém střevě"], "Má velký povrch díky řasám a klkům."],
    ["Co dělá žluč s tukem?", ["Rozptýlí ho na kapičky", "Rozloží ho na cukry", "Přenese ho do svalů"], "Kapičky pak snáz štěpí lipáza. Žluč sama enzym není."],
    ["Která část buňky vyrábí nejvíc energie?", ["Mitochondrie", "Buněčné jádro", "Ribozom"], "Probíhá v ní Krebsův cyklus a dýchací řetězec."],
    ["Co se vstřebává hlavně v tlustém střevě?", ["Voda a minerály", "Tuky a bílkoviny", "Škrob a cukry"], "Bakterie tu navíc kvasí vlákninu."]
  ],
  z2c: [
    ["Který hormon stahuje žlučník po tučném jídle?", ["Cholecystokinin", "Gastrin", "Inzulin"], "Zároveň zpomalí žaludek a zvýší sytost."],
    ["Který hormon snižuje cukr v krvi?", ["Inzulin", "Glukagon", "Adrenalin"], "Ostatní dva ho naopak zvyšují."],
    ["Klient jí oběd za pět minut a pak si přidá. Co mu poradíš?", ["Jíst pomaleji, aspoň 20 minut", "Vynechat k obědu zeleninu", "Před obědem nic nepít"], "Hormony sytosti potřebují čas."],
    ["Která živina zasytí na stejné kalorie nejvíc?", ["Bílkoviny", "Tuky", "Alkohol"], "Spolu s vlákninou je nejlepší pomocník při hubnutí."]
  ],
  z2d: [
    ["Co tvoří u většiny lidí největší část denního výdeje?", ["Klidový metabolismus", "Trénink ve fitku", "Trávení jídla"], "Obvykle kolem 60 až 70 %."],
    ["Klientka spálí 2 200 kcal a sní 1 700. Kolik zhruba zhubne za týden?", ["Asi půl kila", "Asi dvě kila", "Asi 100 gramů"], "500 × 7 = 3 500 kcal, kilo tukové tkáně má asi 7 700 kcal."],
    ["Proč po zhubnutí klesne denní výdej?", ["Menší tělo spotřebuje míň", "Svaly přestanou pracovat", "Zpomalí se srdce na polovinu"], "K tomu se člověk často i méně hýbe, proto plán přepočítáš."],
    ["Co je katabolický děj?", ["Štěpení glykogenu", "Stavba svalové bílkoviny", "Ukládání tuku"], "Katabolismus látky rozkládá a uvolňuje energii."]
  ],
  z2e: [
    ["Která částice odvádí cholesterol z tkání do jater?", ["HDL", "LDL", "Chylomikron"], "Proto se mu říká „hodný“ cholesterol."],
    ["Co nejvíc zvyšuje LDL cholesterol z jídla?", ["Nasycené tuky", "Rozpustná vláknina", "Omega 3 z ryb"], "Máslo, tučné uzeniny a kokosový olej nahraď z části rostlinnými oleji."],
    ["Jak se jmenuje štěpení mastných kyselin v mitochondriích?", ["Beta-oxidace", "Glykolýza", "Transaminace"], "Vzniká při něm acetyl-CoA."],
    ["Klient chce shodit 10 kg za měsíc. Co mu řekneš?", ["Bezpečnější je půl až jedno kilo týdně", "Stačí vynechat všechny sacharidy", "Pomůže týden jen na šťávách"], "Rychlý úbytek bere svaly a váha se snáz vrátí."]
  ],
  z2f: [
    ["Kdy tělo nejvíc vyrábí glukózu z aminokyselin?", ["Při hladovění", "Hned po sladkém jídle", "Po sklenici vody"], "Děje se to hlavně v játrech, když dochází glykogen."],
    ["Který orgán spotřebuje v klidu nejvíc glukózy?", ["Mozek", "Žaludek", "Kůže"], "Kolem 120 g za den."],
    ["Které složení snídaně zvedne cukr v krvi nejpomaleji?", ["Vločky, skyr a ořechy", "Rohlík s marmeládou", "Slazené lupínky s džusem"], "Bílkoviny, tuk a vláknina vstřebávání zpomalí."],
    ["Kam svaly po tréninku ukládají sacharidy?", ["Do glykogenu", "Do cholesterolu", "Do ketolátek"], "Proto po dlouhém výkonu pomůže příloha s bílkovinou."]
  ],
  z2g: [
    ["Co je transaminace?", ["Přenos aminoskupiny na jinou látku", "Štěpení tuku na glycerol", "Spojení dvou cukrů"], "Tělo tak vyrábí neesenciální aminokyseliny."],
    ["Kde začíná trávení bílkovin?", ["V žaludku", "V ústech", "V tlustém střevě"], "Kyselina je rozvine a pepsin je začne štěpit."],
    ["Klientka 70 let ztrácí svaly. Co je nejdůležitější?", ["Víc bílkovin a posilování", "Méně bílkovin a klid", "Jen doplněk kolagenu"], "U seniorů se doporučuje asi 1 až 1,2 g na kilo, u nemocných po domluvě s lékařem."],
    ["Co ukazuje močovina v krvi?", ["Rozklad bílkovin a práci ledvin", "Množství cukru z jídla", "Zásobu železa v těle"], "Výsledek hodnotí lékař."]
  ],
  z3a: [
    ["Který sval zvedá tělo na špičky?", ["Trojhlavý lýtkový", "Čtyřhlavý stehenní", "Přímý břišní"], "Upíná se Achillovou šlachou na patu."],
    ["Co je hyperlordóza?", ["Velké prohnutí v bedrech", "Vybočení páteře do strany", "Kulatá horní část zad"], "Často s ní souvisí slabé břicho a hýždě."],
    ["Která vlákna se nejvíc zapojí při sprintu?", ["Rychlá", "Pomalá", "Hladká"], "Jsou silná, ale rychle se unaví."],
    ["Co patří k dolnímu zkříženému syndromu?", ["Zkrácené ohybače kyčle", "Zkrácené břišní svaly", "Oslabené ohybače krku"], "K tomu zkrácené bedrové vzpřimovače a slabé břicho s hýžděmi."],
    ["Klientka chce nabrat svaly. Co potřebuje kromě tréninku?", ["Dost energie a bílkovin", "Co nejméně sacharidů", "Jen jedno jídlo denně"], "Bez energie a stavebního materiálu sval neroste."],
    ["Který sval odtahuje paži do strany?", ["Deltový", "Dvouhlavý pažní", "Velký prsní"], "Hlavně jeho střední část."]
  ],
  z3b: [
    ["Klientka váží 68 kg a měří 1,65 m. Jaké má BMI?", ["Asi 25", "Asi 21", "Asi 30"], "68 ÷ (1,65 × 1,65) = 25."],
    ["Od jakého obvodu pasu má žena výrazně vyšší riziko?", ["Nad 88 cm", "Nad 70 cm", "Nad 110 cm"], "U mužů je to nad 102 cm."],
    ["Klient roky posiluje, má BMI 29 a pas 84 cm. Co to nejspíš znamená?", ["Má hodně svalů", "Má obezitu 1. stupně", "Má podvýživu"], "BMI svaly a tuk nerozliší, proto se doplní pas a složení těla."],
    ["Co má klientka udělat před měřením bioimpedancí?", ["Nejíst a necvičit pár hodin předem", "Vypít těsně před ním litr vody", "Jít předtím do sauny"], "A měřit vždy za stejných podmínek."],
    ["Klient zapisuje jídlo a vychází mu 1 200 kcal, ale nehubne. Co je nejčastější důvod?", ["Zapisuje míň, než sní", "Má poškozený metabolismus", "Jí málo ovoce"], "Chybí oleje, nápoje, ochutnávání a víkendy."],
    ["Co je nutriční screening?", ["Rychlé vyhledání rizika podvýživy", "Podrobný rozbor krve", "Měření síly stisku ruky"], "Ptá se hlavně na úbytek váhy, příjem a BMI."]
  ],
  z4a: [
    ["Klientka nechala kuřecí rizoto přes noc na sporáku. Co s ním?", ["Vyhodit ho", "Důkladně ho ohřát", "Dát ho do lednice"], "Některé bakterie dělají jedy, které ohřátí nezničí."],
    ["Jaká teplota má být v mrazáku?", ["−18 °C", "−5 °C", "−40 °C"], "Kvalita tak vydrží měsíce."],
    ["Která úprava přidá jídlu nejvíc tuku?", ["Smažení v trojobalu", "Dušení s vodou", "Pečení na pečicím papíru"], "Strouhanka olej nasaje."],
    ["Proč mít zvlášť prkénko na syrové maso?", ["Aby se bakterie nepřenesly", "Aby maso neztratilo šťávu", "Aby se nůž neztupil"], "Říká se tomu křížová kontaminace."],
    ["Co se děje při kynutí těsta?", ["Kvasinky tvoří oxid uhličitý", "Mouka se mění na tuk", "Lepek se rozpadá na cukr"], "Bublinky plynu drží lepková síť."],
    ["Která potravina je nejméně zpracovaná?", ["Vejce", "Párek", "Instantní polévka"], "Patří do první skupiny NOVA."]
  ],
  z4b: [
    ["Která skupina éček jsou barviva?", ["E100 až E199", "E200 až E299", "E400 až E499"], "E200 jsou konzervanty, E400 hlavně zahušťovadla."],
    ["Co je E330?", ["Kyselina citronová", "Jedlá soda", "Karamel"], "Je i v citronech, v potravinách upravuje kyselost."],
    ["Co je E500?", ["Jedlá soda", "Kyselina octová", "Želatina"], "Uhličitany sodné, kypří pečivo."],
    ["Které sladidlo má skoro stejně kalorií jako cukr?", ["Fruktóza", "Erythritol", "Sukralóza"], "Fruktóza má 4 kcal na gram, ostatní skoro nic."],
    ["Klientka se bojí éček v jogurtu. Kde zjistí, co tam je?", ["Ve složení na obalu", "Ve výživové tabulce", "Na cenovce v regálu"], "Uvádí se název nebo číslo a k čemu látka slouží."],
    ["Co dělá E160a?", ["Barví dooranžova", "Brání plísním", "Zahušťuje omáčky"], "Je to betakaroten, třeba z mrkve."]
  ],
  z4c: [
    ["Výrobek má 12 g cukrů na 100 g, balení má 250 g. Kolik cukrů sníš v celém?", ["30 g", "12 g", "48 g"], "12 × 2,5 = 30 g, což je asi 7 kostek."],
    ["Džus je „bez přidaného cukru“ a má 9 g cukrů na 100 ml. Jak je to možné?", ["Cukr je z ovoce", "Na obalu je chyba", "Cukr v pití se nepočítá"], "Přirozený cukr v džusu zůstává a kalorie má stejné."],
    ["Kolik tuku na 100 g znamená „nízký obsah tuku“ u pevné potraviny?", ["Nejvýš 3 g", "Nejvýš 10 g", "Nejvýš 20 g"], "U nápojů je to nejvýš 1,5 g na 100 ml."],
    ["Dva jogurty stojí stejně. Co porovnáš jako první?", ["Hodnoty na 100 g", "Hodnoty na porci", "Obrázek na obalu"], "Porce si určuje výrobce, proto se liší."],
    ["Co znamená zelený list z hvězdiček na obalu?", ["Ekologickou produkci v EU", "Výrobek bez alergenů", "Nízký obsah soli"], "Říká, jak se potravina vyrobila, ne že má míň kalorií."],
    ["Na obalu je „může obsahovat stopy arašídů“. Co poradíš klientce s alergií?", ["Výrobek nejíst", "Sníst jen polovinu", "Výrobek nejdřív povařit"], "I malé množství může vyvolat těžkou reakci."]
  ]
});
