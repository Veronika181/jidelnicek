// Trávicí soustava: kresba orgánů, co se v nich děje, a otázky do hry. Pořadí = cesta jídla, pomocné žlázy jsou mezi žaludkem a střevem.
// d = tvar v obrázku 200 × 300 (pravá strana těla je vlevo). w = trubice o téhle šířce, bez w je to vyplněný tvar.
// dig = co se tu tráví, abs = co se tu vstřebává, aid = pomocná žláza, jídlo jí neprochází.
window.DIGEST = [
  { id: "usta", name: "Ústa", lat: "dutina ústní", la: "cavum oris", d: "M84 40Q98 33 112 40Q98 54 84 40Z", where: "Začátek cesty. Ústí sem slinné žlázy.", does: "Zuby jídlo rozmělní, sliny ho zvlhčí.", dig: "Škrob začíná štěpit amyláza ve slinách.", abs: "Prakticky nic.", tip: "Pořádné žvýkání zpomalí jídlo." },
  { id: "jicen", name: "Jícen", lat: "jícen", la: "oesophagus", w: 9, d: "M98 64V116Q98 126 107 131", where: "Trubice z hltanu do žaludku, asi 25 cm dlouhá.", does: "Vlnitými stahy, peristaltikou, posune sousto za několik vteřin do žaludku.", dig: "Nic, jen posouvá.", abs: "Nic.", tip: "Když se kyselina ze žaludku vrací sem, pálí žáha." },
  { id: "zaludek", name: "Žaludek", lat: "žaludek", la: "gaster", d: "M103 127Q108 133 113 126Q124 112 138 122Q152 135 146 156Q138 178 112 181Q98 183 92 178L95 169Q110 169 113 160Q116 148 105 138Z", where: "Nahoře v břiše, víc vlevo.", does: "Jídlo promíchá a pouští ho dál po malých dávkách. Zůstává tu zhruba 2 až 4 hodiny, tučné jídlo déle.", dig: "Bílkoviny začíná štěpit pepsin, který zapne kyselina chlorovodíková.", abs: "Skoro nic, trochu třeba alkohol.", tip: "Tvoří vnitřní faktor, bez kterého se nevstřebá vitamin B12, a hormony gastrin a ghrelin." },
  { id: "jatra", aid: 1, name: "Játra", lat: "játra", la: "hepar", d: "M50 150Q48 124 74 121Q100 119 116 128Q112 142 96 147Q78 153 66 168Q53 170 50 150Z", where: "Vpravo nahoře pod bránicí.", does: "Vyrábějí žluč. Krev ze střeva teče nejdřív sem, játra živiny zpracují a uloží glykogen.", dig: "Žluč není enzym. Rozptýlí tuk na malé kapičky, aby ho lipáza mohla štěpit.", abs: "Jídlo jimi neprochází.", tip: "Skladují i vitaminy A, D a B12 a železo." },
  { id: "zlucnik", aid: 1, name: "Žlučník", lat: "žlučník", la: "vesica fellea", d: "M76 158Q86 156 85 166Q83 179 75 178Q68 175 71 165Q72 160 76 158Z", where: "Malý váček pod játry.", does: "Skladuje a zahušťuje žluč. Po tučném jídle se stáhne a pošle ji do dvanáctníku.", dig: "Sám nic netráví.", abs: "Jídlo jím neprochází.", tip: "Stáhne ho hormon cholecystokinin. Žluč se tvoří v játrech, ne tady." },
  { id: "slinivka", aid: 1, name: "Slinivka", lat: "slinivka břišní", la: "pancreas", d: "M87 190Q92 184 104 187Q124 186 146 176Q154 178 148 185Q128 198 108 199Q96 206 88 200Q84 195 87 190Z", where: "Za žaludkem, hlavou se opírá o dvanáctník.", does: "Do dvanáctníku posílá enzymy a hydrogenuhličitan, který zneutralizuje kyselinu. Do krve posílá inzulin a glukagon.", dig: "Její amyláza štěpí škrob, lipáza tuk a trypsin bílkoviny.", abs: "Jídlo jí neprochází.", tip: "Má vnější i vnitřní sekreci: enzymy jdou vývodem do střeva, hormony rovnou do krve." },
  { id: "dvanactnik", name: "Dvanáctník", lat: "dvanáctník", la: "duodenum", w: 11, d: "M88 177Q75 181 74 192Q73 210 86 213H100", where: "První část tenkého střeva, asi 25 cm, stočená kolem hlavy slinivky.", does: "Smíchá kašovitý obsah ze žaludku se žlučí a šťávou ze slinivky.", dig: "Tady se naplno rozběhne trávení cukrů, tuků i bílkovin.", abs: "Hlavně železo a vápník.", tip: "Vyplavuje sekretin a cholecystokinin." },
  { id: "lacnik", name: "Lačník", lat: "lačník", la: "jejunum", w: 9, d: "M103 214Q112 206 122 210Q134 213 130 219Q124 224 110 223Q96 223 97 229Q99 235 114 233Q128 231 131 237", where: "Střední část tenkého střeva.", does: "Klky a mikroklky mu dávají obrovskou plochu.", dig: "Enzymy ve stěně dokončí trávení, třeba laktáza mléčný cukr.", abs: "Nejvíc živin: jednoduché cukry, aminokyseliny, tuky a většina vitaminů.", tip: "Cukry a aminokyseliny jdou krví do jater, většina tuků nejdřív lymfou." },
  { id: "kycelnik", name: "Kyčelník", lat: "kyčelník", la: "ileum", w: 9, d: "M130 241Q126 247 110 245Q90 242 88 248Q87 255 104 254Q124 253 124 259Q120 266 104 264Q88 262 76 259", where: "Poslední a nejdelší část tenkého střeva, končí u slepého střeva.", does: "Dobere, co se nevstřebalo dřív. Celým tenkým střevem projde jídlo za 3 až 6 hodin.", dig: "Už jen zbytky.", abs: "Vitamin B12 a žlučové kyseliny, které se vrátí do jater.", tip: "Po jeho operaci nebo zánětu hrozí nedostatek B12." },
  { id: "tluste", name: "Tlusté střevo", lat: "tlusté střevo", la: "intestinum crassum", w: 13, d: "M60 270V210Q58 203 66 203Q100 222 138 202Q148 200 148 210V256Q148 272 132 272Q118 270 108 276", where: "Rámuje tenké střevo. Začíná slepým střevem vpravo dole.", does: "Z řídkého obsahu udělá stolici. Žije v něm nejvíc střevních bakterií.", dig: "Vlastní enzymy nemá. Bakterie kvasí vlákninu a vznikají krátké mastné kyseliny.", abs: "Voda, sodík a krátké mastné kyseliny.", tip: "Bakterie tu tvoří i část vitaminu K." },
  { id: "konecnik", name: "Konečník", lat: "konečník", la: "rectum", w: 11, d: "M101 278Q98 284 98 294", where: "Posledních asi 15 cm trávicí trubice.", does: "Shromáždí stolici, než odejde z těla.", dig: "Nic.", abs: "Jen trochu vody.", tip: "Krev ve stolici vždycky patří k lékaři." }
];
// [orgán, otázka, vysvětlení]. Pořadí neměň, podle něj se ukládají výsledky.
window.DIGEST_Q = [
  ["usta", "Kde začíná trávení škrobu?", "Amylázou ve slinách."],
  ["jicen", "Která část jídlo jen posouvá a nic netráví ani nevstřebá?", "Stahům, které sousto posunou, se říká peristaltika."],
  ["zaludek", "Kde začíná štěpení bílkovin?", "Pepsinem v kyselém prostředí."],
  ["jatra", "Kde se tvoří žluč?", "Žlučník ji jen skladuje."],
  ["zlucnik", "Kde se žluč skladuje a zahušťuje?", "Tvoří se v játrech."],
  ["slinivka", "Který orgán tvoří trávicí enzymy i inzulin?", "Enzymy jdou do dvanáctníku, inzulin do krve."],
  ["dvanactnik", "Kam přitéká žluč a šťáva ze slinivky?", "Do první části tenkého střeva."],
  ["lacnik", "Kde se vstřebá nejvíc cukrů, aminokyselin a tuků?", "Ve střední části tenkého střeva s velkou plochou klků."],
  ["kycelnik", "Kde se vstřebává vitamin B12?", "Na konci tenkého střeva, spolu s vnitřním faktorem ze žaludku."],
  ["tluste", "Kde žije nejvíc střevních bakterií?", "Kvasí tu vlákninu."],
  ["dvanactnik", "Kde se hlavně vstřebává železo a vápník?", "Hned na začátku tenkého střeva."],
  ["zaludek", "Kde se tvoří vnitřní faktor pro vitamin B12?", "Samotný vitamin se ale vstřebá až v kyčelníku."],
  ["dvanactnik", "Odkud se vyplavuje sekretin a cholecystokinin?", "Zavolají na pomoc slinivku a žlučník."],
  ["slinivka", "Odkud přiteče hydrogenuhličitan, který zneutralizuje kyselinu?", "Na pokyn sekretinu."],
  ["tluste", "Kde se z vlákniny tvoří krátké mastné kyseliny?", "Tvoří je bakterie."],
  ["kycelnik", "Odkud se žlučové kyseliny vracejí do jater?", "Z konce tenkého střeva, tělo je používá znovu."]
];
