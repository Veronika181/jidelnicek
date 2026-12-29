// „Něco mě bolí“: která místa cvik zatěžuje. K koleno, Y kyčel, B spodní záda, C krk, R rameno, L loket, Z zápěstí, T kotník nebo lýtko.
// Radši opatrně: když si nejsme jistí, cvik se na ten den vymění. Každý cvik z GYM_LOAD tu musí mít řádek (hlídá test).
window.PAIN_EX = {
  "Leg press": "KYBT", "Zakopávání na stroji": "K", "Předkopávání na stroji": "K", "Unožování na stroji": "KY", "Přinožování na stroji": "KY",
  "Goblet dřep s jednoručkou": "KYBLZT", "Rumunský mrtvý tah s jednoručkami": "YBCLZ", "Hip thrust (zvedání pánve)": "YBC", "Zvedání pánve vleže": "Y",
  "Výstupy na lavičku": "KYBT", "Výpony na lýtka": "T", "Vstávání ze židle": "KYT", "Výstupy na schod": "KYT", "Mrtvý tah s kettlebellem": "KYBCLZ",
  "Přítahy horní kladky k hrudníku": "CRL", "Veslování na spodní kladce vsedě": "BL", "Přítahy jednoručky o lavičku": "KBCRLZ",
  "Tlaky na hrudník na stroji": "RLZ", "Tlaky na ramena na stroji": "CRLZ", "Tlaky s jednoručkami nad hlavu vsedě": "BCRLZ", "Kliky o zeď": "RLZ",
  "Upažování s jednoručkami": "CRLZ", "Bicepsový zdvih s jednoručkami": "LZ", "Stahování kladky na triceps": "LZ",
  "Přitahování lana k obličeji (kladka)": "CRL", "Farmářská chůze s jednoručkami (sekundy)": "KYBCRLZT",
  "Plank s rukama na lavičce (sekundy)": "BCRLZ", "Mrtvý brouk": "", "Pallof press na kladce": "RLZ", "Bird dog na čtyřech": "KYRLZ", "Boční plank na kolenou (sekundy)": "KYBCRL",
  "Dřep s gumou nad koleny": "KYBT", "Zvedání pánve s gumou": "Y", "Úkroky do stran s gumou": "KYT", "Mrtvý tah s gumou": "YBLZ", "Unožování vleže na boku": "Y", "Zanožování na čtyřech": "KYBRLZ",
  "Veslování s gumou vsedě": "BL", "Roztahování gumy před tělem": "RL", "Tlaky na hrudník s gumou": "RLZ",
  "Tlaky nad hlavu s činkami 1,5 kg": "BCRLZ", "Upažování s činkami 1,5 kg": "CR", "Biceps s činkami 1,5 kg": "LZ", "Triceps s činkou 1,5 kg": "RLZ",
  "Přitahování gumy k obličeji": "CRL", "Vytáčení ramen ven s gumou": "R", "Chůze s gumou nad koleny": "KYT", "Držení gumy proti otočení (sekundy)": "BRZ",
  "Kliky o kuchyňskou linku": "RLZ", "Plank o kuchyňskou linku (sekundy)": "BCRL"
};
// name = na tlačítku, tip = co dnes pomůže, stop = kdy s tím k lékaři
window.PAINS = {
  K: { name: "Koleno", tip: "Dnes bez dřepů, schodů a klekání.", stop: "koleno je oteklé, podklesává nebo se zasekává" },
  Y: { name: "Kyčel", tip: "Dnes bez dřepů a unožování, nohy nech odpočinout.", stop: "kulháš, nebo bolest přišla po pádu" },
  B: { name: "Spodní záda", tip: "Dnes bez předklonu se závažím. Krátká klidná chůze bývá lepší než ležení.", stop: "bolest střílí do nohy, noha brní nebo slábne. Při necitlivosti v rozkroku nebo potížích s močením jeď hned na pohotovost" },
  C: { name: "Krk", tip: "Dnes nic nad hlavu. Ramena nech volně dole.", stop: "bolest střílí do ruky, ruka brní, nebo máš k tomu horečku či silnou bolest hlavy" },
  R: { name: "Rameno", tip: "Dnes bez tlaků, planku a ničeho nad hlavu.", stop: "ruku nezvedneš, nebo bolest přišla po pádu" },
  L: { name: "Loket", tip: "Dnes bez těžkého držení, tahů a tlaků.", stop: "loket je oteklý, horký nebo ho nenatáhneš" },
  Z: { name: "Zápěstí", tip: "Dnes se neopírej o dlaně a nedrž těžké činky.", stop: "zápěstí je oteklé, prsty brní, nebo bolest přišla po pádu" },
  T: { name: "Kotník nebo lýtko", tip: "Dnes bez výponů a výstupů.", stop: "na nohu nedošlápneš. Když je jedno lýtko oteklé, teplé a bolí, jdi k lékaři ještě dnes" }
};
