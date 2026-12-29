// Ke každému cviku: co ve fitku hledat, ověřené video na YouTube a vlastní jednoduchý obrázek.
// Obrázek: m = stroj, w = závaží nebo madlo, p = tělo, h = hlava [x, y], a = směr pohybu.
window.GYM_INFO = {
  "Leg press": {
    find: "Leg press: sedačka s opěrkou a velká plošina pro nohy před tebou.",
    video: ["dXeH-gbxbxw", "česky"],
    pic: { m: "M36 34L52 80H74M60 80V100M30 100H146M74 94H140M140 94V40", w: "M118 34V82", h: [40, 24], p: ["M44 38L56 72L86 46L112 58", "M44 40L58 60L72 72"], a: "M124 24H144" }
  },
  "Přítahy horní kladky k hrudníku": {
    find: "Horní kladka (lat pulldown): sedačka, nad hlavou dlouhá tyč na laně a válec, který drží stehna.",
    video: ["xPfjQThgF2Y", "česky"],
    pic: { m: "M124 100V8H76V24M52 80H80M66 80V100M40 100H146M86 63H97M118 36H134V92H118", w: "M56 26H98", h: [60, 44], p: ["M60 58V76L90 76V98", "M60 60L78 50L78 28"], a: "M106 24V48" }
  },
  "Tlaky na hrudník na stroji": {
    find: "Chest press: sedačka s opěrkou a dvě madla ve výšce hrudníku.",
    video: ["sqbAV0yK7Gk", "česky"],
    pic: { m: "M40 32V80H70M54 80V100M26 100H120M26 100V8H98L92 38", w: "M92 38V58", h: [52, 28], p: ["M52 44V74L80 76V98", "M52 46L70 58L90 48"], a: "M104 48H128" }
  },
  "Veslování na spodní kladce vsedě": {
    find: "Spodní kladka (seated row): dlouhá lavička, opěrky pro nohy a madlo na laně dole.",
    video: ["65w_Sf1uRlQ", "česky"],
    pic: { m: "M26 80H78M34 80V100M70 80V100M20 100H146M136 100V14M136 60H88M108 58L114 88", w: "M86 52V68", h: [46, 28], p: ["M46 44V74L80 62L108 74", "M46 46L60 62L84 60"], a: "M96 42H72" }
  },
  "Zakopávání na stroji": {
    find: "Leg curl: lehátko (nebo sedačka) s válcem, který tlačíš patami. Vsedě i vleže je to stejný cvik.",
    video: ["ZnRz5eWQIWw", "česky"],
    pic: { m: "M20 66H92M32 66V100M82 66V100M20 100H140M94 68L122 44", w: "M114 34L126 42", h: [16, 52], p: ["M32 56H92L112 48", "M32 58L36 82"], a: "M140 62Q142 34 124 20" }
  },
  "Plank s rukama na lavičce (sekundy)": {
    find: "Obyčejná pevná lavička. Stroj nepotřebuješ.",
    video: ["DB2vckN0RQw", "anglicky, stačí se dívat"],
    pic: { m: "M94 68H146M104 68V100M136 68V100M10 100H150", w: "M94 68H146", h: [114, 28], p: ["M100 40L64 66L22 96", "M100 42L108 64"], a: "" }
  },
  "Goblet dřep s jednoručkou": {
    find: "Jedna jednoručka ze stojanu s činkami.",
    video: ["jZdQfN-kWoQ", "slovensky"],
    pic: { m: "M30 100H130", w: "M96 38V58M90 38H102M90 58H102", h: [80, 22], p: ["M74 40L56 72L90 72L80 98", "M74 42L82 58L94 50"], a: "M28 44V72" }
  },
  "Tlaky s jednoručkami nad hlavu vsedě": {
    find: "Lavička s opěrkou a dvě lehké jednoručky.",
    video: ["2Qw8KD-vX1A", "česky"],
    pic: { m: "M54 40V82H84M68 82V100M36 100H124", w: "M66 14H92M66 8V20M92 8V20", h: [62, 34], p: ["M64 50V76L92 78V98", "M64 52L84 44L80 18"], a: "M108 44V16" }
  },
  "Rumunský mrtvý tah s jednoručkami": {
    find: "Dvě jednoručky a volné místo u zrcadla.",
    video: ["SoFkiqFiJJc", "česky"],
    pic: { m: "M30 100H130", w: "M78 74H104M78 68V80M104 68V80", h: [104, 28], p: ["M90 38L52 54L70 74L72 98", "M90 40L92 70"], a: "M122 44V74" }
  },
  "Hip thrust (zvedání pánve)": {
    find: "Lavička a podložka, nebo stroj s nápisem Hip Thrust nebo Glute.",
    video: ["F5R6iBaMjvQ", "česky"],
    pic: { m: "M18 66H50M26 66V100M44 66V100M12 100H140", w: "M70 48H88", h: [28, 44], p: ["M42 56L78 60L108 60V98", "M42 58L58 70"], a: "M78 92V72" }
  },
  "Předkopávání na stroji": {
    find: "Leg extension: sedačka s válcem, který zvedáš nárty.",
    video: ["i3HzdUk8MDk", "česky"],
    pic: { m: "M46 34V74H80M62 74V100M30 100H134M84 78L112 62", w: "M110 56L120 68", h: [58, 24], p: ["M58 40V68L88 68L114 54", "M58 42L62 58L70 70"], a: "M112 94Q132 84 132 60" }
  },
  "Unožování na stroji": {
    find: "Hip abduction (abduktor): sedačka a dvě opěrky na vnější straně kolen. Roztahuješ nohy od sebe.",
    video: ["ATXb4BmcLiI", "anglicky, stačí se dívat"],
    pic: { m: "M60 30H96V66H60ZM78 78V100M46 100H110", w: "M42 62V80M114 62V80", h: [78, 20], p: ["M78 36V64L50 72L54 96M78 64L106 72L102 96", "M78 40L64 54M78 40L92 54"], a: "M122 70H144" }
  },
  "Výstupy na lavičku": {
    find: "Nízká pevná bedýnka nebo step. Začni co nejníž a drž se něčeho pevného.",
    video: ["ddMydIUCXCI", "anglicky, stačí se dívat"],
    pic: { m: "M84 72H132V100M84 72V100M16 100H146", w: "M84 72H132", h: [70, 14], p: ["M68 30L66 56L94 50L98 68M66 56L58 78L48 98", "M68 32L78 46L86 38"], a: "M30 62V36" }
  },
  "Zvedání pánve vleže": {
    find: "Jen podložka na zemi. Lehčí verze hip thrustu.",
    video: ["t3ZuYNVa6vw", "česky"],
    pic: { m: "M12 100H146", w: "M12 96H110", h: [22, 82], p: ["M36 86L78 62L106 58L108 90", "M36 88L68 90"], a: "M78 50V28" }
  },
  "Výpony na lýtka": {
    find: "Schůdek nebo stroj na lýtka (calf raise). Paty visí přes okraj, drž se opory.",
    video: ["6dzAkPSnXp4", "česky"],
    pic: { m: "M78 88H122V100M78 88V100M30 100H140M112 88V34", w: "M78 88H122", h: [80, 14], p: ["M78 30V56L80 80L90 82", "M78 34L92 48L110 44"], a: "M54 76V48" }
  },
  "Přítahy jednoručky o lavičku": {
    find: "Lavička a jedna jednoručka.",
    video: ["P4j3-GrX-CA", "česky"],
    pic: { m: "M84 68H140M94 68V100M130 68V100M16 100H146", w: "M62 74H86M62 69V79M86 69V79", h: [112, 28], p: ["M96 40L54 44L58 70L48 98", "M96 42L108 64M92 42L74 50L74 72"], a: "M34 78V54" }
  },
  "Tlaky na ramena na stroji": {
    find: "Shoulder press: sedačka s opěrkou a madla ve výšce ramen, tlačíš je nahoru.",
    video: ["C1cCeghhTqQ", "česky"],
    pic: { m: "M46 36V80H76M60 80V100M28 100H124M28 100V10H60L84 26", w: "M76 26H96", h: [58, 34], p: ["M58 50V74L86 76V98", "M58 52L78 50L86 28"], a: "M112 48V18" }
  },
  "Upažování s jednoručkami": {
    find: "Dvě hodně lehké jednoručky.",
    video: ["Uqg7sJVEtA0", "česky"],
    pic: { m: "M40 100H116", w: "M32 30V46M124 30V46", h: [78, 16], p: ["M78 32V60L68 98M78 60L88 98", "M34 40L56 36H100L122 40"], a: "M136 66Q142 50 138 36" }
  },
  "Bicepsový zdvih s jednoručkami": {
    find: "Dvě lehké jednoručky, nebo stroj na biceps.",
    video: ["60VlYVRa5MI", "česky"],
    pic: { m: "M40 100H116", w: "M92 36H112M92 31V41M112 31V41", h: [74, 16], p: ["M74 32V62L72 98", "M74 36L76 56L100 40"], a: "M122 72Q132 54 122 34" }
  },
  "Stahování kladky na triceps": {
    find: "Horní kladka s krátkou tyčí nebo lanem.",
    video: ["p_Ub1LnTRPM", "česky"],
    pic: { m: "M128 100V8H100V58M50 100H144", w: "M88 60H112", h: [72, 18], p: ["M72 34V64L70 98", "M72 38L76 56L98 60"], a: "M114 68V92" }
  },
  "Vstávání ze židle": {
    find: "Pevná židle opřená o zeď, ať neujede.",
    video: ["Igc4Lynvng4", "anglicky, stačí se dívat"],
    pic: { m: "M36 34V100M36 72H76V100M20 100H136", w: "M36 72H76", h: [80, 20], p: ["M74 36L58 64L92 68L88 98", "M74 40L88 54L100 50"], a: "M120 78V42" }
  },
  "Kliky o zeď": {
    find: "Volná zeď. Čím dál od ní stojíš, tím je to těžší.",
    video: ["WSvXEU46QoI", "česky, obecně o klicích"],
    pic: { m: "M124 8V100M20 100H140", w: "M124 34V60", h: [88, 20], p: ["M82 36L64 66L44 98", "M82 38L98 54L120 48"], a: "M104 78H82" }
  },
  "Mrtvý brouk": {
    find: "Jen podložka na zemi.",
    video: ["xoNZQXBp1Tg", "slovensky"],
    pic: { m: "M10 100H148", w: "M10 96H100", h: [28, 84], p: ["M42 86H84L96 58L118 58M84 86L112 78L138 84", "M46 84V50M46 84L20 62"], a: "" }
  }
};
// Skupina, zhruba s čím začít (u jednoruček váha jedné) a o kolik kg přidávat.
// Je to jen odhad pro začátečnici, váhu vždycky upraví první zkušební série a trenér.
window.GYM_GROUPS = { nohy: "Nohy a zadek", zada: "Záda", hrud: "Hrudník a ramena", ruce: "Ruce", bricho: "Břicho" };
// Části těla a skupina v nabídce, ze které se dají doplnit. U cviku je i to, co pomáhá (paže u přítahů a tlaků).
window.GYM_PARTS = { "Nohy": "nohy", "Zadek": "nohy", "Záda": "zada", "Hrudník": "hrud", "Ramena": "hrud", "Paže": "ruce", "Břicho": "bricho" };
window.GYM_BODY = {
  "Leg press": ["Nohy", "Zadek"], "Zakopávání na stroji": ["Nohy"], "Předkopávání na stroji": ["Nohy"], "Unožování na stroji": ["Zadek"],
  "Goblet dřep s jednoručkou": ["Nohy", "Zadek"], "Rumunský mrtvý tah s jednoručkami": ["Nohy", "Zadek"], "Hip thrust (zvedání pánve)": ["Zadek"],
  "Zvedání pánve vleže": ["Zadek"], "Výstupy na lavičku": ["Nohy", "Zadek"], "Výpony na lýtka": ["Nohy"], "Vstávání ze židle": ["Nohy", "Zadek"],
  "Přítahy horní kladky k hrudníku": ["Záda", "Paže"], "Veslování na spodní kladce vsedě": ["Záda", "Paže"], "Přítahy jednoručky o lavičku": ["Záda", "Paže"],
  "Tlaky na hrudník na stroji": ["Hrudník", "Paže"], "Tlaky na ramena na stroji": ["Ramena", "Paže"], "Tlaky s jednoručkami nad hlavu vsedě": ["Ramena", "Paže"],
  "Kliky o zeď": ["Hrudník", "Ramena", "Paže"], "Upažování s jednoručkami": ["Ramena"], "Bicepsový zdvih s jednoručkami": ["Paže"], "Stahování kladky na triceps": ["Paže"],
  "Plank s rukama na lavičce (sekundy)": ["Břicho"], "Mrtvý brouk": ["Břicho"]
};
window.GYM_LOAD = {
  "Leg press": ["nohy", "20–40 kg", 5], "Zakopávání na stroji": ["nohy", "10–15 kg", 2.5], "Předkopávání na stroji": ["nohy", "10–15 kg", 2.5],
  "Unožování na stroji": ["nohy", "15–25 kg", 5], "Goblet dřep s jednoručkou": ["nohy", "4–8 kg", 2], "Rumunský mrtvý tah s jednoručkami": ["nohy", "4–6 kg v každé ruce", 1],
  "Hip thrust (zvedání pánve)": ["nohy", "bez závaží", 5], "Zvedání pánve vleže": ["nohy", "bez závaží", 2.5], "Výstupy na lavičku": ["nohy", "bez závaží", 1], "Výpony na lýtka": ["nohy", "bez závaží", 5], "Vstávání ze židle": ["nohy", "bez závaží", 1],
  "Přítahy horní kladky k hrudníku": ["zada", "15–20 kg", 2.5], "Veslování na spodní kladce vsedě": ["zada", "15–20 kg", 2.5], "Přítahy jednoručky o lavičku": ["zada", "4–6 kg", 1],
  "Tlaky na hrudník na stroji": ["hrud", "5–15 kg", 2.5], "Tlaky na ramena na stroji": ["hrud", "5–10 kg", 2.5], "Tlaky s jednoručkami nad hlavu vsedě": ["hrud", "2–4 kg v každé ruce", 1], "Kliky o zeď": ["hrud", "bez závaží", 0], "Upažování s jednoručkami": ["hrud", "1–2 kg v každé ruce", 1],
  "Bicepsový zdvih s jednoručkami": ["ruce", "2–4 kg v každé ruce", 1], "Stahování kladky na triceps": ["ruce", "5–10 kg", 2.5],
  "Plank s rukama na lavičce (sekundy)": ["bricho", "", 0], "Mrtvý brouk": ["bricho", "bez závaží", 0]
};
// Cvičení doma: guma, činky 1,5 kg a vlastní váha. Váha se tu nepřidává, roste počet opakování nebo síla gumy.
Object.assign(window.GYM_INFO, {
  "Dřep s gumou nad koleny": {
    find: "Krátká guma do kruhu kousek nad koleny. Za sebe si dej židli.",
    video: ["Z4QcYTkOjmo", "slovensky, víc cviků s gumou"],
    pic: { m: "M20 100H140M24 40V100M24 74H50V100", w: "M66 62L86 58L94 72L74 76Z", h: [82, 20], p: ["M76 36L54 66L90 68L84 98", "M76 40L92 52L108 46"], a: "M126 48V76" }
  },
  "Veslování s gumou vsedě": {
    find: "Dlouhá guma. Sedni si na zem a dej ji kolem chodidel.",
    video: ["eOKwM5nHzj4", "anglicky, stačí se dívat"],
    pic: { m: "M10 100H148", w: "M66 64L126 78L126 92", h: [48, 26], p: ["M48 42V88H122V74", "M48 46L36 66L66 64"], a: "M104 50H78" }
  },
  "Tlaky na hrudník s gumou": {
    find: "Dlouhá guma vedená přes záda pod pažemi. Konce drž v rukou.",
    video: ["WHSlwHqCO6Q", "anglicky, stačí se dívat"],
    pic: { m: "M30 100H130", w: "M112 46L70 50L60 44L70 40L112 42", h: [74, 16], p: ["M72 32V62L60 98M72 62L86 98", "M74 40L92 50L112 44"], a: "M120 58H142" }
  },
  "Zvedání pánve s gumou": {
    find: "Podložka a krátká guma kousek nad koleny.",
    video: ["91uayvdKAQY", "anglicky, stačí se dívat"],
    pic: { m: "M12 100H146", w: "M88 52L98 50L100 66L90 68Z", h: [22, 82], p: ["M36 86L78 62L106 58L108 90", "M36 88L68 90"], a: "M66 46V24" }
  },
  "Úkroky do stran s gumou": {
    find: "Krátká guma nad koleny a kousek volného místa.",
    video: ["g0O6nPe0piY", "anglicky, stačí se dívat"],
    pic: { m: "M20 100H140", w: "M60 72H96", h: [78, 16], p: ["M78 32V56L58 74L54 98M78 56L98 74L102 98", "M78 38L62 50L76 54M78 38L94 50L80 54"], a: "M116 74H142" }
  },
  "Roztahování gumy před tělem": {
    find: "Dlouhá, spíš lehčí guma. Drž ji před sebou ve výšce hrudníku.",
    video: ["2fmxGGtdbog", "anglicky, stačí se dívat"],
    pic: { m: "M40 100H116", w: "M36 44H120", h: [78, 16], p: ["M78 32V62L68 98M78 62L88 98", "M36 44L58 38H98L120 44"], a: "M126 62H148" }
  },
  "Tlaky nad hlavu s činkami 1,5 kg": {
    find: "Pevná židle a dvě činky.",
    video: ["2Qw8KD-vX1A", "česky"],
    pic: { m: "M46 40V80H84M50 80V100M82 80V100M36 100H124", w: "M66 14H92M66 8V20M92 8V20", h: [62, 34], p: ["M64 50V76L92 78V98", "M64 52L84 44L80 18"], a: "M108 44V16" }
  },
  "Upažování s činkami 1,5 kg": {
    find: "Dvě činky. Stoj rovně.",
    video: ["Uqg7sJVEtA0", "česky"],
    pic: { m: "M40 100H116", w: "M32 30V46M124 30V46", h: [78, 16], p: ["M78 32V60L68 98M78 60L88 98", "M34 40L56 36H100L122 40"], a: "M136 66Q142 50 138 36" }
  },
  "Biceps s činkami 1,5 kg": {
    find: "Dvě činky. Stoj rovně.",
    video: ["60VlYVRa5MI", "česky"],
    pic: { m: "M40 100H116", w: "M92 36H112M92 31V41M112 31V41", h: [74, 16], p: ["M74 32V62L72 98", "M74 36L76 56L100 40"], a: "M122 72Q132 54 122 34" }
  },
  "Triceps s činkou 1,5 kg": {
    find: "Jedna činka a židle, o kterou se opřeš druhou rukou.",
    video: ["RBwHi2KsMFo", "anglicky, stačí se dívat"],
    pic: { m: "M96 70H132M100 70V100M130 70V100M16 100H146", w: "M22 32V52M16 32H28M16 52H28", h: [112, 28], p: ["M96 40L56 46L60 72L50 98", "M96 42L108 68M92 42L60 36L26 42"], a: "M40 72Q22 74 20 62" }
  }
});
Object.assign(window.GYM_BODY, {
  "Dřep s gumou nad koleny": ["Nohy", "Zadek"], "Zvedání pánve s gumou": ["Zadek"], "Úkroky do stran s gumou": ["Zadek"], "Veslování s gumou vsedě": ["Záda", "Paže"],
  "Roztahování gumy před tělem": ["Záda", "Ramena"], "Tlaky na hrudník s gumou": ["Hrudník", "Paže"], "Tlaky nad hlavu s činkami 1,5 kg": ["Ramena", "Paže"],
  "Upažování s činkami 1,5 kg": ["Ramena"], "Biceps s činkami 1,5 kg": ["Paže"], "Triceps s činkou 1,5 kg": ["Paže"]
});
Object.assign(window.GYM_LOAD, {
  "Dřep s gumou nad koleny": ["nohy", "guma", 0], "Zvedání pánve s gumou": ["nohy", "guma", 0], "Úkroky do stran s gumou": ["nohy", "guma", 0],
  "Veslování s gumou vsedě": ["zada", "guma", 0], "Roztahování gumy před tělem": ["zada", "guma", 0], "Tlaky na hrudník s gumou": ["hrud", "guma", 0],
  "Tlaky nad hlavu s činkami 1,5 kg": ["hrud", "1,5 kg v každé ruce", 0], "Upažování s činkami 1,5 kg": ["hrud", "1,5 kg v každé ruce", 0],
  "Biceps s činkami 1,5 kg": ["ruce", "1,5 kg v každé ruce", 0], "Triceps s činkou 1,5 kg": ["ruce", "1,5 kg", 0]
});
// Co jde cvičit doma. Nabízí se v plánu Doma; cviky s gumou a malými činkami se do fitka nenabízejí.
window.GYM_HOME = Object.keys(window.GYM_LOAD).filter(n => /gum|1,5 kg/.test(n)).concat("Vstávání ze židle", "Kliky o zeď", "Zvedání pánve vleže", "Výpony na lýtka", "Mrtvý brouk");
Object.assign(window.GYM_HOWTO, {
  "Dřep s gumou nad koleny": ["Stoupni si před židli, nohy na šířku boků, guma kousek nad koleny.", "Tlač kolena lehce do stran, sedni si zadkem k židli a zase vstaň.", "Kolena nesmí padat dovnitř. Když je to těžké, na židli si pokaždé sedni."],
  "Veslování s gumou vsedě": ["Sedni si na zem, nohy natáhni nebo trochu pokrč a gumu dej kolem chodidel.", "Přitáhni ruce k břichu, lopatky k sobě a pomalu je pusť zpátky.", "Guma musí držet na středu chodidel, ať nevystřelí. Nezakláněj se."],
  "Tlaky na hrudník s gumou": ["Dej gumu přes záda pod pažemi a chyť konce u hrudníku. Jednu nohu dej dopředu.", "Zatlač ruce před sebe a pomalu je vrať.", "Ramena drž dole a neprohýbej se v zádech."],
  "Zvedání pánve s gumou": ["Lehni si na záda, pokrč nohy a gumu dej kousek nad kolena.", "Zvedni pánev, kolena drž od sebe, nahoře chvilku vydrž a pomalu ji polož.", "Tlač přes paty a neprohýbej se v zádech."],
  "Úkroky do stran s gumou": ["Guma nad koleny, nohy na šířku boků, kolena lehce pokrčená.", "Udělej krok do strany a druhou nohu pomalu přisuň. Pak se vracej zpátky.", "Guma má být pořád napnutá. Opakování počítej na každou stranu."],
  "Roztahování gumy před tělem": ["Drž gumu před sebou ve výšce hrudníku, lokty skoro natažené.", "Roztáhni ruce do stran, lopatky k sobě, a pomalu se vrať.", "Ramena netahej k uším. Když to nejde, chyť gumu víc od sebe."],
  "Tlaky nad hlavu s činkami 1,5 kg": ["Sedni si rovně na židli, činky drž u ramen.", "Vytlač je nad hlavu a pomalu, asi 3 vteřiny, je vracej dolů.", "Neprohýbej se v zádech, břicho drž zpevněné."],
  "Upažování s činkami 1,5 kg": ["Stůj rovně, činky podél těla, lokty lehce pokrčené.", "Zvedni ruce do stran, nejvýš do výšky ramen, a pomalu je spusť.", "Nehoupej se. Když se zvedají ramena k uším, zvedej míň."],
  "Biceps s činkami 1,5 kg": ["Stůj rovně, lokty u těla, dlaně dopředu.", "Zvedni činky k ramenům a asi 3 vteřiny je spouštěj.", "Lokty se nehýbou dopředu a tělo se nehoupe."],
  "Triceps s činkou 1,5 kg": ["Opři se jednou rukou o židli, záda měj rovná. Loket s činkou drž u těla.", "Natáhni ruku dozadu, až je rovná, a pomalu ji pokrč. Pak ruce vyměň.", "Hýbe se jen předloktí. Opakování počítej na každou ruku."]
});
// Cvičení podle videa na YouTube. Podle popisu od autorek jsou všechna bez skákání.
// [id videa, název, minuty, kdo, co čekat]
window.VIDEOS = {
  "Začni tady": [
    ["40e8lHzT5sI", "Celé tělo ve stoje", 15, "Zuzana Hoferica", "slovensky, nic nepotřebuješ, asi 1 800 kroků"],
    ["fVMIrf1o1CQ", "Chůze na místě", 16, "Lucy Wyndham-Read", "anglicky, lehké, když se nechce ven"],
    ["xCSaHRtgw1w", "Celé tělo pro úplné začátečníky", 16, "MadFit", "anglicky, nic nepotřebuješ"]
  ],
  "Pamela Reif": [
    ["FGFfqCjtmS8", "Celé tělo s přestávkami", 11, "Pamela Reif", "pomalé cviky, ale zabere"],
    ["nG69wuXHwxg", "Nohy a zadek s přestávkami", 11, "Pamela Reif", "hlavně na zemi, trochu dřepů"],
    ["ggSfmY8gmO4", "Zadek, šetrné ke kolenům", 11, "Pamela Reif", "bez dřepů a výpadů"],
    ["1f8yoFFdkcY", "Břicho pro začátečníky", 10, "Pamela Reif", "na zemi, s přestávkami"],
    ["UTPLeo6WAUc", "Zadek a břicho pomalu", 11, "Pamela Reif", "celé na zemi, šetrné ke kolenům"],
    ["60tyjz_EHjU", "Celé tělo na zemi", 16, "Pamela Reif", "těžší, nech si ho až po pár týdnech"]
  ],
  "S gumou a protažení": [
    ["68cxVosCKcI", "Celé tělo s krátkou gumou", 20, "Zuzana Hoferica", "slovensky, jde i bez gumy"],
    ["su_s3BPB4BM", "Protažení nohou a zadku", 10, "Pamela Reif", "po cvičení nebo večer"]
  ]
};
// Od chůze k běhu: 14 kroků, každý aspoň dvakrát. [počet opakování, běh v sekundách, chůze v sekundách]
// Před tím i po tom je vždy 5 minut chůze. Vlastní plán, schválně pomalejší než běžné rozběhové programy.
window.RUN_PLAN = [[6, 15, 120], [8, 20, 120], [8, 30, 120], [8, 45, 120], [8, 60, 120], [8, 60, 90], [7, 90, 90], [6, 120, 90], [5, 180, 90], [4, 240, 90], [4, 300, 90], [3, 420, 90], [2, 600, 120], [2, 720, 60]];
// Další cviky do nabídky. Nemají vybrané video, proto appka nabídne hledání na YouTube podle "q".
Object.assign(window.GYM_INFO, {
  "Mrtvý tah s kettlebellem": {
    find: "Jeden kettlebell na zemi mezi chodidly. Ze začátku ho polož na step, ať se neohýbáš tak hluboko.", q: "mrtvý tah s kettlebellem technika",
    pic: { m: "M30 100H130", w: "M70 82H86V98H70ZM73 82V76H83V82", h: [106, 32], p: ["M96 42L56 54L74 72L66 98", "M94 44L78 76"], a: "M128 74V38" }
  },
  "Farmářská chůze s jednoručkami (sekundy)": {
    find: "Dvě stejné jednoručky, zkus 6–8 kg do každé ruky, a volná rovná ulička ve fitku.", q: "farmářská chůze s jednoručkami technika",
    pic: { m: "M16 100H146", w: "M44 64H62M44 59V69M62 59V69M96 64H114M96 59V69M114 59V69", h: [78, 14], p: ["M78 30V60L62 80L56 98M78 60L94 78L104 98", "M78 34L60 46L54 62M78 34L96 46L104 62"], a: "M118 40H144" }
  },
  "Přitahování lana k obličeji (kladka)": {
    find: "Horní kladka s lanem, nastavená zhruba do výšky očí.", q: "face pull kladka technika",
    pic: { m: "M132 100V8M124 24H132M30 100H146", w: "M124 24L78 28", h: [58, 20], p: ["M56 36V64L46 98M56 64L68 98", "M56 38L36 34L74 28"], a: "M112 44H88" }
  },
  "Pallof press na kladce": {
    find: "Kladka ve výšce hrudníku s jedním madlem. Postav se k ní bokem.", q: "pallof press kladka technika",
    pic: { m: "M14 100V8M14 42H22M14 100H140", w: "M22 42L106 42", h: [72, 16], p: ["M70 32V62L58 98M70 62L84 98", "M70 38L88 46L108 42"], a: "M116 42H142" }
  },
  "Přinožování na stroji": {
    find: "Hip adduction (adduktor): sedačka a dvě opěrky na vnitřní straně kolen. Tlačíš nohy k sobě.", q: "hip adduction stroj technika vnitřní stehna",
    pic: { m: "M60 30H96V66H60ZM78 78V100M46 100H110", w: "M58 62V80M98 62V80", h: [78, 20], p: ["M78 36V64L50 72L54 96M78 64L106 72L102 96", "M78 40L64 54M78 40L92 54"], a: "M144 70H120" }
  },
  "Kliky o kuchyňskou linku": {
    find: "Pevná linka nebo těžký stůl u zdi. Další krok, když ti jdou kliky o zeď.", q: "kliky o linku pro začátečníky incline push up",
    pic: { m: "M106 58H146V100M106 58V100M14 100H150", w: "M104 58H146", h: [100, 26], p: ["M92 38L62 66L34 98", "M90 40L88 58L110 57"], a: "M74 34L60 48" }
  },
  "Bird dog na čtyřech": {
    find: "Jen podložka. Pod kolena si klidně dej složený ručník.", q: "bird dog cvik technika",
    pic: { m: "M10 100H148", w: "M46 96H112", h: [108, 40], p: ["M96 56L60 58L20 52M60 58L58 96L40 97", "M96 56L94 96M96 56L142 48"], a: "" }
  },
  "Boční plank na kolenou (sekundy)": {
    find: "Jen podložka na zemi.", q: "boční plank na kolenou technika",
    pic: { m: "M10 100H148", w: "M14 96H122", h: [112, 44], p: ["M98 56L64 78L44 94L22 92", "M98 58L100 94L122 95M94 60L74 66"], a: "M64 62V42" }
  },
  "Výstupy na schod": {
    find: "Spodní schod doma nebo venku. Drž se zábradlí.", q: "výstupy na schod cvik step up technika",
    pic: { m: "M84 82H116V64H146M84 82V100M16 100H146M116 82V100M100 82V40L146 18", w: "M84 82H116", h: [72, 14], p: ["M70 30L68 58L92 60L96 80M68 58L60 78L50 98", "M70 34L84 48L100 42"], a: "M32 62V36" }
  }
});
Object.assign(window.GYM_BODY, {
  "Mrtvý tah s kettlebellem": ["Nohy", "Zadek", "Záda"], "Farmářská chůze s jednoručkami (sekundy)": ["Záda", "Paže", "Břicho"], "Přitahování lana k obličeji (kladka)": ["Ramena", "Záda"],
  "Pallof press na kladce": ["Břicho"], "Přinožování na stroji": ["Nohy"], "Kliky o kuchyňskou linku": ["Hrudník", "Ramena", "Paže"],
  "Bird dog na čtyřech": ["Břicho", "Záda"], "Boční plank na kolenou (sekundy)": ["Břicho"], "Výstupy na schod": ["Nohy", "Zadek"]
});
Object.assign(window.GYM_LOAD, {
  "Mrtvý tah s kettlebellem": ["nohy", "8–12 kg", 4], "Přinožování na stroji": ["nohy", "15–20 kg", 5], "Výstupy na schod": ["nohy", "bez závaží", 0],
  "Farmářská chůze s jednoručkami (sekundy)": ["zada", "", 0], "Přitahování lana k obličeji (kladka)": ["hrud", "5–10 kg", 2.5], "Kliky o kuchyňskou linku": ["hrud", "bez závaží", 0],
  "Pallof press na kladce": ["bricho", "2,5–5 kg", 2.5], "Bird dog na čtyřech": ["bricho", "bez závaží", 0], "Boční plank na kolenou (sekundy)": ["bricho", "", 0]
});
window.GYM_HOME.push("Kliky o kuchyňskou linku", "Výstupy na schod", "Bird dog na čtyřech", "Boční plank na kolenou (sekundy)");
Object.assign(window.GYM_HOWTO, {
  "Mrtvý tah s kettlebellem": ["Postav se nad kettlebell, nohy na šířku boků, a posuň zadek dozadu.", "Chyť ho oběma rukama, zpevni břicho a postav se přes celá chodidla. Stejně pomalu ho polož.", "Záda drž rovná. Poprvé si ho nech ukázat od trenéra."],
  "Farmářská chůze s jednoručkami (sekundy)": ["Zvedni činky ze stojanu nebo z lavičky a stůj rovně, ramena dole.", "Choď pomalu malými kroky a normálně dýchej. Měř čas.", "Nenakláněj se. Když povoluje úchop, činky odlož."],
  "Přitahování lana k obličeji (kladka)": ["Chyť konce lana, ustup o krok a stůj pevně.", "Přitáhni lano k očím, lokty do stran a lopatky k sobě. Pomalu ho vrať.", "Nezakláněj se. Ramena netahej k uším, radši uber váhu."],
  "Pallof press na kladce": ["Stoupni si ke kladce bokem a madlo drž oběma rukama u hrudníku.", "Natáhni ruce před sebe, 2 vteřiny podrž a vrať je k hrudníku. Pak vyměň strany.", "Trup se nesmí otočit ke kladce. Opakování počítej na každou stranu."],
  "Přinožování na stroji": ["Sedni si s opěrkami na vnitřní straně kolen a nastav rozsah, který nebolí.", "Stiskni kolena k sobě, chvilku podrž a pomalu je pusť zpátky.", "Neroztahuj nohy silou. Při bolesti v tříslech přestaň."],
  "Kliky o kuchyňskou linku": ["Opři dlaně o hranu linky a ustup nohama dozadu, ať je tělo rovné.", "Pokrč lokty, přibliž hrudník k lince a zatlač zpátky.", "Linka musí být pevná a suchá, boty nesmí klouzat. Když to nejde, vrať se ke zdi."],
  "Bird dog na čtyřech": ["Klekni si na čtyři, dlaně pod rameny a kolena pod boky.", "Natáhni jednu ruku dopředu a opačnou nohu dozadu, 2 vteřiny podrž a vyměň.", "Neprohýbej se v zádech. Když bolí zápěstí, opři se o předloktí. Opakování počítej na každou stranu."],
  "Boční plank na kolenou (sekundy)": ["Lehni si na bok, loket pod ramenem a kolena pokrčená.", "Zvedni boky do roviny s tělem, drž a normálně dýchej. Pak vyměň strany.", "Začni klidně na 10 vteřinách. Když bolí rameno, skonči."],
  "Výstupy na schod": ["Chyť se zábradlí a postav na schod celé chodidlo.", "Vystup silou horní nohy a pomalu sestup. Udělej všechna opakování a nohy vyměň.", "Neodrážej se spodní nohou. Když bolí koleno, zkus nižší schod nebo cvik vynech."]
});
// Další cviky doma: předklon na zadní stranu nohou, zadek a střed těla bez vybavení.
Object.assign(window.GYM_INFO, {
  "Mrtvý tah s gumou": {
    find: "Dlouhá guma. Stoupni si na ni celými chodidly a konce drž v rukou.", q: "mrtvý tah s odporovou gumou technika",
    pic: { m: "M30 100H130", w: "M96 72L74 98L62 98", h: [112, 34], p: ["M100 44L58 50L72 74L66 98", "M98 46L98 72"], a: "M34 74V44" }
  },
  "Unožování vleže na boku": {
    find: "Jen podložka. Spodní nohu si pokrč, ať se nekutálíš.", q: "unožování vleže na boku technika",
    pic: { m: "M8 100H150", w: "M10 98H148", h: [24, 78], p: ["M38 86L82 88L112 94M82 86L142 58", "M40 88L58 94"], a: "M128 48V26" }
  },
  "Zanožování na čtyřech": {
    find: "Jen podložka. Pod kolena si klidně dej složený ručník.", q: "zanožování na čtyřech donkey kick technika",
    pic: { m: "M10 100H148", w: "M46 96H112", h: [112, 44], p: ["M98 56L60 58L58 96L40 97M60 58L34 60L30 32", "M98 56L96 96"], a: "M18 50V26" }
  },
  "Plank o kuchyňskou linku (sekundy)": {
    find: "Pevná linka nebo těžký stůl u zdi. Opři se o předloktí.", q: "plank o linku pro začátečníky incline plank",
    pic: { m: "M106 58H146V100M106 58V100M14 100H150", w: "M104 58H146", h: [104, 28], p: ["M94 38L62 66L34 98", "M92 40L106 56L128 56"], a: "" }
  }
});
Object.assign(window.GYM_BODY, {
  "Mrtvý tah s gumou": ["Nohy", "Zadek", "Záda"], "Unožování vleže na boku": ["Zadek"], "Zanožování na čtyřech": ["Zadek", "Břicho"], "Plank o kuchyňskou linku (sekundy)": ["Břicho", "Ramena"]
});
Object.assign(window.GYM_LOAD, {
  "Mrtvý tah s gumou": ["nohy", "guma", 0], "Unožování vleže na boku": ["nohy", "bez závaží", 0], "Zanožování na čtyřech": ["nohy", "bez závaží", 0], "Plank o kuchyňskou linku (sekundy)": ["bricho", "", 0]
});
window.GYM_HOME.push("Mrtvý tah s gumou", "Unožování vleže na boku", "Zanožování na čtyřech", "Plank o kuchyňskou linku (sekundy)");
Object.assign(window.GYM_HOWTO, {
  "Mrtvý tah s gumou": ["Stoupni si na gumu, nohy na šířku boků, kolena lehce pokrčená, konce gumy drž v rukou.", "Posuň zadek dozadu a předkloň se s rovnými zády, pak se silou zadku zase postav.", "Pohyb jde z kyčlí, ne z beder. Guma musí být pod středem chodidel, ať nevyklouzne."],
  "Unožování vleže na boku": ["Lehni si na bok, spodní nohu pokrč a hlavu polož na ruku.", "Zvedni horní nataženou nohu, asi jako na délku chodidla, a pomalu ji spusť. Pak strany vyměň.", "Špička míří dopředu, ne ke stropu. Boky nepřetáčej dozadu. Opakování počítej na každou stranu."],
  "Zanožování na čtyřech": ["Klekni si na čtyři, dlaně pod rameny, břicho zpevni.", "Zvedni pokrčenou nohu dozadu, chodidlo tlač ke stropu, a pomalu ji vrať.", "Neprohýbej se v zádech, noha nemusí vysoko. Když bolí zápěstí, opři se o předloktí. Opakování počítej na každou stranu."],
  "Plank o kuchyňskou linku (sekundy)": ["Opři předloktí o linku a ustup nohama dozadu, ať je tělo rovné.", "Zpevni břicho i zadek, drž a normálně dýchej.", "Zadek nesmí viset ani trčet. Linka musí být pevná a suchá, boty nesmí klouzat."]
});
// Cviky s gumou na záda, ramena a střed těla, hlavně proti sezení u počítače.
Object.assign(window.GYM_INFO, {
  "Přitahování gumy k obličeji": {
    find: "Dlouhá, spíš lehčí guma. Sedni si na zem a dej ji kolem chodidel.", video: ["VY1e-RF2CYs", "anglicky, stačí se dívat"],
    pic: { m: "M10 100H148", w: "M66 30L126 78L126 92", h: [48, 24], p: ["M48 40V88H122V74", "M48 46L74 50L66 30"], a: "M112 50L88 32" }
  },
  "Vytáčení ramen ven s gumou": {
    find: "Lehká guma. Drž ji před břichem, lokty u těla.", video: ["N2y44P9VoCQ", "česky, od FYZIOkliniky"],
    pic: { m: "M40 100H116", w: "M44 54H112", h: [78, 16], p: ["M78 32V62L68 98M78 62L88 98", "M44 54L64 58L64 38H92L92 58L112 54"], a: "M120 54H144" }
  },
  "Chůze s gumou nad koleny": {
    find: "Krátká guma kousek nad koleny a volné místo na pár kroků.", video: ["Xd5umYejk5I", "anglicky, stačí se dívat"],
    pic: { m: "M20 100H140", w: "M62 72H96", h: [78, 16], p: ["M78 32V56L98 74L96 98M78 56L60 74L48 96", "M78 38L94 50L104 44M78 38L64 52L56 48"], a: "M112 72H142" }
  },
  "Držení gumy proti otočení (sekundy)": {
    find: "Dlouhá guma v úchytu do dveří, nebo kolem něčeho, co se určitě nehne.", video: ["y1fOBVtANdM", "anglicky, stačí se dívat"],
    pic: { m: "M20 20V100M14 100H130", w: "M20 50H68", h: [96, 16], p: ["M96 32V62L84 98M96 62L108 98", "M92 38L68 50M100 38L68 50"], a: "" }
  }
});
Object.assign(window.GYM_BODY, { "Přitahování gumy k obličeji": ["Záda", "Ramena"], "Vytáčení ramen ven s gumou": ["Ramena"], "Chůze s gumou nad koleny": ["Zadek", "Nohy"], "Držení gumy proti otočení (sekundy)": ["Břicho"] });
Object.assign(window.GYM_LOAD, { "Přitahování gumy k obličeji": ["zada", "guma", 0], "Vytáčení ramen ven s gumou": ["zada", "guma", 0], "Chůze s gumou nad koleny": ["nohy", "guma", 0], "Držení gumy proti otočení (sekundy)": ["bricho", "guma", 0] });
window.GYM_HOME.push("Přitahování gumy k obličeji", "Vytáčení ramen ven s gumou", "Chůze s gumou nad koleny", "Držení gumy proti otočení (sekundy)");
Object.assign(window.GYM_HOWTO, {
  "Přitahování gumy k obličeji": ["Sedni si na zem, záda rovná, gumu dej kolem chodidel a chyť oba konce.", "Přitáhni ruce ke spánkům, lokty do stran a lopatky k sobě. Vteřinu podrž a pomalu je vrať.", "Guma musí držet na středu chodidel, ať ti nevystřelí do obličeje. Radši ber lehčí. Ramena netahej k uším."],
  "Vytáčení ramen ven s gumou": ["Stůj nebo seď rovně, lokty u těla ohnuté do pravého úhlu, dlaněmi nahoru drž gumu.", "Roztáhni předloktí do stran, jako když otevíráš knihu, a pomalu je vrať.", "Lokty zůstávají u těla. Stačí malý pohyb a lehká guma, nesmí to píchat v rameni."],
  "Chůze s gumou nad koleny": ["Guma nad koleny, nohy na šířku boků, kolena lehce pokrčená.", "Udělej 8 malých kroků dopředu a 8 dozadu, nohy pořád drž od sebe.", "Kolena nesmí padat dovnitř. Opakování počítej jako kroky."],
  "Držení gumy proti otočení (sekundy)": ["Stoupni si k úchytu bokem, gumu drž oběma rukama u hrudníku a odstup, až se napne.", "Natáhni ruce před sebe a drž. Guma tě chce otočit a ty jí to nedovolíš. Pak vyměň strany.", "Úchyt nejdřív zkus zatáhnout a dveře zamkni. Dýchej a neprohýbej se v zádech. Čas měř na každou stranu."]
});
// Tréninky doma. light = hodí se i den před fitkem nebo po něm. ex chybí u D, to je v app.js.
window.HOME_PLANS = [
  { id: "D", i: "💪", name: "Celé tělo", min: 25, sets: 3, rest: 45, info: "Když cvičíš doma jen jednou týdně, dej tenhle. Připrav si gumy, činky 1,5 kg a podložku." },
  { id: "D2", i: "🦵", name: "Nohy a zadek", min: 25, sets: 3, rest: 45, info: "Připrav si krátkou i dlouhou gumu a podložku. Nedávej ho den před fitkem ani den po něm.",
    ex: ["Dřep s gumou nad koleny", "Mrtvý tah s gumou", "Zvedání pánve s gumou", "Úkroky do stran s gumou", "Unožování vleže na boku", "Výpony na lýtka"] },
  { id: "D3", i: "🙌", name: "Záda a ruce", min: 25, sets: 3, rest: 45, info: "Připrav si dlouhou gumu, činky 1,5 kg a židli. Dobré, když celý den sedíš u počítače.",
    ex: ["Veslování s gumou vsedě", "Tlaky na hrudník s gumou", "Roztahování gumy před tělem", "Tlaky nad hlavu s činkami 1,5 kg", "Biceps s činkami 1,5 kg", "Triceps s činkou 1,5 kg"] },
  { id: "D4", i: "🧘", name: "Břicho a střed těla", min: 20, sets: 3, rest: 30, light: true, info: "Klidný trénink, stačí podložka a kuchyňská linka. Zpevní břicho a pomůže zádům, tuk z břicha ale mizí jídlem.",
    ex: ["Mrtvý brouk", "Bird dog na čtyřech", "Plank o kuchyňskou linku (sekundy)", "Zanožování na čtyřech", "Boční plank na kolenou (sekundy)"] },
  { id: "D5", i: "⏱️", name: "Rychlých 10 minut", min: 10, sets: 2, rest: 20, light: true, info: "Na dny, kdy se nechce nebo není čas. I to se počítá. Stačí židle, linka, dlouhá guma a podložka.",
    ex: ["Vstávání ze židle", "Kliky o kuchyňskou linku", "Veslování s gumou vsedě", "Zvedání pánve vleže", "Mrtvý brouk"] },
  { id: "D6", i: "💻", name: "Záda proti sezení", min: 20, sets: 2, rest: 30, light: true, info: "Na záda a ramena, když celý den sedíš u počítače. Stačí dlouhá, spíš lehčí guma a podložka.",
    ex: ["Přitahování gumy k obličeji", "Vytáčení ramen ven s gumou", "Roztahování gumy před tělem", "Veslování s gumou vsedě", "Bird dog na čtyřech", "Zvedání pánve vleže"] }
];
// Tréninky na chodícím pásu: části [název, minuty, 1 = svižně, km/h]. Rychlosti jsou pro chůzi, ne pro běh.
const beltInt = (n, fast, slow) => Array.from({ length: n }, (_, i) => [[`Svižně ${i + 1} z ${n}`, fast, 1, "4–4,5"], ["Pomalu", slow, 0, "2,5–3"]]).flat();
window.BELT_PLANS = [
  { id: "jidlo", i: "🍽️", name: "Po jídle", info: "krátce a v klidu, nejlíp do půl hodiny po obědě nebo večeři", tip: "Nejjednodušší způsob, jak chodit každý den. Pomáhá držet krevní cukr v klidu.",
    parts: [["Rozchození", 2, 0, "2"], ["Pohodová chůze", 7, 0, "2,5–3"], ["Zpomalení", 1, 0, "1,5"]] },
  { id: "prace", i: "💻", name: "Při práci", info: "pomalu u e-mailů, hovorů a čtení", tip: "Když děláš překlepy, zpomal. Klidně si dej dvě kola za den.",
    parts: [["Rozchození", 3, 0, "1,5"], ["Chůze při práci", 24, 0, "1,5–2,5"], ["Zpomalení", 3, 0, "1,5"]] },
  { id: "stridava", i: "🔀", name: "Střídavá chůze", info: "minutu svižně, dvě pomalu, uteče nejrychleji", tip: "Při svižné minutě zkrať krok a zrychli nohy, ruce nech volně houpat.",
    parts: [["Rozehřátí", 5, 0, "2,5"], ...beltInt(5, 1, 2), ["Zklidnění", 5, 0, "2"]] },
  { id: "svizna", i: "🔥", name: "Svižná chůze", info: "pořád stejné tempo, pořádně se zadýcháš", tip: "Když nezvládneš říct ani krátkou větu, uber půl kilometru v hodině.",
    parts: [["Rozehřátí", 5, 0, "2,5–3"], ["Svižné tempo", 20, 1, "3,5–4,5"], ["Zklidnění", 5, 0, "2"]] },
  { id: "pyramida", i: "⛰️", name: "Pyramida", info: "svižné úseky 1, 2, 3, 2 a 1 minuta", tip: "Nejtěžší je prostředek, pak už to jde jen dolů. Nech si ji na den, kdy máš sílu.",
    parts: [["Rozehřátí", 5, 0, "2,5"], ...[1, 2, 3, 2, 1].flatMap((m, i) => [[`Svižně ${i + 1} z 5`, m, 1, "4–4,5"], ["Pomalu", 2, 0, "2,5–3"]]), ["Zklidnění", 4, 0, "2"]] },
  { id: "dlouha", i: "🎧", name: "Dlouhá se seriálem", info: "jeden díl seriálu nebo podcast v klidném tempu", tip: "Nejvíc kroků za nejmíň námahy. Připrav si pití v zavřené láhvi.",
    parts: [["Rozchození", 5, 0, "2"], ["Pohodová chůze", 35, 0, "2,5–3,5"], ["Zklidnění", 5, 0, "2"]] },
  { id: "kombi", i: "💪", name: "Pás a posílení", info: "chůze a čtyři domácí cviky vedle stojícího pásu", tip: "Připrav si k pásu gumu a podložku. Když u cviku něco bolí, vynech ho a jen se projdi na místě.",
    parts: [["Rozehřátí", 5, 0, "2,5"],
      ["Dřepy k židli", 2, 0, "", "Zastav pás a slez. 2× 12 dřepů, zadkem se židle jen dotkni."], ["Chůze", 3, 0, "2,5–3,5"],
      ["Kliky o zeď", 2, 0, "", "Zastav pás a slez. 2× 10 kliků, tělo drž rovné jako prkno."], ["Chůze", 3, 0, "2,5–3,5"],
      ["Zvedání pánve vleže", 2, 0, "", "Zastav pás a slez. 2× 12, nahoře zatni zadek."], ["Chůze", 3, 0, "2,5–3,5"],
      ["Veslování s gumou", 2, 0, "", "Zastav pás a slez. 2× 12, lokty táhni k tělu a lopatky k sobě."], ["Chůze", 3, 0, "2,5–3,5"], ["Zklidnění", 3, 0, "2"]] }
];
// Svižnější tréninky od kterého týdne jídelníčku (0 = první). mix = střídá se po týdnech, minuty v pracovní dny určuje DESK v app.js
window.BELT_WEEKS = [
  { from: 0, mix: [[]], text: "Jen krátká pohodová chůze v pracovní dny. Tělo a chodidla si teprve zvykají." },
  { from: 2, mix: [[]], text: "Kousky jsou delší. Jeden si dej hned po jídle, ať se z ní stane zvyk." },
  { from: 4, mix: [["stridava"]], text: "Přibývá jeden svižnější trénink týdně, Střídavá chůze." },
  { from: 6, mix: [["stridava", "svizna"], ["stridava", "kombi"]], text: "Dva tréninky týdně, vždycky ve dny bez fitka a nikdy dva dny po sobě." },
  { from: 9, mix: [["svizna", "dlouha"], ["kombi", "dlouha"], ["pyramida", "dlouha"]], text: "Jeden svižnější nebo posilovací trénink a jeden dlouhý v klidu. Po týdnech se střídají, ať to nenudí." }
];
// Když je cvik lehký: jak ho ztížit bez přidávání kil, od nejmenší změny po největší. Každý domácí cvik a každá výdrž tu musí mít aspoň dva kroky.
window.GYM_HARDER = {
  "Dřep s gumou nad koleny": ["Dolů jdi na 3 vteřiny a dole chvilku podrž.", "Přidej na 20 opakování.", "Vezmi silnější gumu, nebo drž v rukou u hrudníku obě činky."],
  "Zvedání pánve s gumou": ["Nahoře 3 vteřiny podrž a zatni zadek.", "Přidej na 20 opakování.", "Vezmi silnější gumu, nebo nahoře ještě pětkrát roztáhni kolena od sebe."],
  "Úkroky do stran s gumou": ["Kroky dělej pomaleji a nohy nikdy nesraz úplně k sobě.", "Přidej na 20 kroků na každou stranu.", "Vezmi silnější gumu, nebo jdi o kousek níž do podřepu."],
  "Veslování s gumou vsedě": ["U pasu 2 vteřiny podrž a gumu vracej na 3 vteřiny.", "Chyť gumu víc nakrátko.", "Vezmi silnější gumu, nebo přitahuj každou rukou zvlášť."],
  "Roztahování gumy před tělem": ["Ruce od sebe 2 vteřiny podrž a vracej je pomalu.", "Chyť gumu o kousek užeji.", "Přidej na 20 opakování. Silnější gumu ber, jen když ramena zůstanou dole."],
  "Tlaky na hrudník s gumou": ["S nataženýma rukama vteřinu podrž a vracej je na 3 vteřiny.", "Chyť gumu víc nakrátko.", "Vezmi silnější gumu, nebo cvik vyměň za kliky o kuchyňskou linku."],
  "Přitahování gumy k obličeji": ["U obličeje 2 vteřiny podrž a vracej ji na 3 vteřiny.", "Přidej na 20 opakování.", "Vezmi silnější gumu, jen když ramena zůstanou dole."],
  "Vytáčení ramen ven s gumou": ["Venku 2 vteřiny podrž a vracej ji pomalu.", "Přidej na 20 opakování.", "Chyť gumu o kousek užeji. Silnou gumu tady neber, ramena mají radši lehčí."],
  "Chůze s gumou nad koleny": ["Dělej kroky pomaleji a po každém vteřinu zastav.", "Přidej na 12 kroků tam a 12 zpátky.", "Vezmi silnější gumu, nebo jdi o kousek níž do podřepu."],
  "Držení gumy proti otočení (sekundy)": ["Odstup o půl kroku dál, guma se víc napne.", "Pomalu zvedej natažené ruce nad hlavu a zpátky.", "Vezmi silnější gumu, nebo dej nohy blíž k sobě."],
  "Mrtvý tah s gumou": ["Předkláněj se na 3 vteřiny, záda drž rovná.", "Stoupni si na gumu o kousek šířeji, víc se napne.", "Vezmi silnější gumu. Dřív ne, dokud ti cvik neukáže trenér."],
  "Tlaky nad hlavu s činkami 1,5 kg": ["Dolů jdi na 3 vteřiny.", "Přidej na 20 opakování.", "Tlač jen jednou rukou a břicho drž pevné. Pak už je čas na těžší činky, třeba 2–3 kg."],
  "Upažování s činkami 1,5 kg": ["Nahoře vteřinu podrž a dolů jdi na 3 vteřiny.", "Přidej na 20 opakování.", "Zkrať pauzu na 30 vteřin. Na těžší činky u tohohle cviku nespěchej, ramena jsou citlivá."],
  "Biceps s činkami 1,5 kg": ["Dolů jdi na 3 vteřiny a nešvihej.", "V polovině se zastav, 2 vteřiny podrž a teprve pak dotáhni.", "Místo činek vezmi dlouhou gumu a stoupni si na ni, nebo si pořiď těžší činky, třeba 3–4 kg."],
  "Triceps s činkou 1,5 kg": ["S nataženou rukou 2 vteřiny podrž a vracej pomalu.", "Přidej na 20 opakování.", "Pak už je čas na těžší činku, třeba 2–3 kg."],
  "Vstávání ze židle": ["Sedej si na 3 vteřiny a zadkem se židle jen dotkni.", "Drž v rukou činky 1,5 kg.", "Vyměň cvik za dřep s gumou nad koleny."],
  "Kliky o zeď": ["Ke zdi jdi na 3 vteřiny.", "Postav se o krok dál od zdi.", "Vyměň cvik za kliky o kuchyňskou linku."],
  "Kliky o kuchyňskou linku": ["K lince jdi na 3 vteřiny a dole vteřinu podrž.", "Ustup nohama o kousek dál.", "Opři se o něco nižšího, co se nehne, třeba o pevnou lavičku ve fitku."],
  "Zvedání pánve vleže": ["Nahoře 3 vteřiny podrž a zatni zadek.", "Dej si nad kolena krátkou gumu.", "Opři se víc o jednu nohu, druhá jen pomáhá. Pak nohy vyměň."],
  "Výpony na lýtka": ["Nahoře 2 vteřiny podrž a dolů jdi na 3 vteřiny.", "Přidej na 20 opakování.", "Opři se víc o jednu nohu, druhá jen pomáhá. Pevně se přidržuj."],
  "Výstupy na schod": ["Dolů sestupuj na 3 vteřiny.", "Přidej 2–3 opakování na každou nohu.", "Do jedné ruky vezmi činku 1,5 kg, druhou se pořád drž zábradlí."],
  "Mrtvý brouk": ["Ruku a nohu spouštěj na 3 vteřiny, bedra drž na podložce.", "Dole 2 vteřiny podrž.", "Nohu natahuj víc do dálky. Když se zvednou bedra, vrať se o krok zpátky."],
  "Bird dog na čtyřech": ["Nataženou ruku a nohu drž 5 vteřin.", "Mezi opakováními se rukou ani kolenem nedotkni podložky.", "Do natažené ruky vezmi činku 1,5 kg, jen když nebolí rameno."],
  "Unožování vleže na boku": ["Nahoře 2 vteřiny podrž a dolů jdi na 3 vteřiny.", "Přidej na 20 opakování.", "Dej si krátkou gumu kousek nad kolena."],
  "Zanožování na čtyřech": ["Nahoře 2 vteřiny podrž a zatni zadek.", "Přidej na 20 opakování na každou nohu.", "Dej si krátkou gumu kousek nad kolena."],
  "Boční plank na kolenou (sekundy)": ["Horní ruku natáhni ke stropu.", "Přidej jednu sérii navíc.", "Horní nohu natáhni a zvedni. Když bolí rameno, vrať se k lehčí verzi."],
  "Plank o kuchyňskou linku (sekundy)": ["Ustup nohama o kousek dál.", "Střídavě zvedej jedno chodidlo na 2 vteřiny.", "Opři se o něco nižšího, co se nehne, třeba o pevnou lavičku ve fitku."],
  "Plank s rukama na lavičce (sekundy)": ["Ustup nohama o kousek dál.", "Opři se o předloktí místo o dlaně.", "Zkus to na nižší lavičce nebo stepu."],
  "Farmářská chůze s jednoručkami (sekundy)": ["Choď pomaleji a ramena drž dole.", "Vezmi o kousek těžší činky a čas zkrať na 20–30 vteřin."]
};
// Drobnosti na cvičení domů: [co, na co, kdy]
window.HOME_GEAR = {
  buy: [
    ["Pevná podložka, 1–1,5 cm", "šetří kolena, lokty a záda na zemi.", "Hned, jestli ji nemáš."],
    ["Boty na chůzi a pevná sportovní podprsenka", "na pás, procházky i fitko, ulevíš kolenům i zádům.", "Hned, boty si vyzkoušej na noze."],
    ["Krátké látkové gumy, sada 3 sil", "na zadek a nohy. Látkové se nerolují a neštípou.", "Až budou tvoje gumy lehké."],
    ["Měkký míč (overball), 20–25 cm", "mezi kolena nebo pod záda na břicho a střed těla. Stojí málo a skoro nezabere místo.", "Kdykoliv, je to nejlevnější změna."],
    ["Masážní míček", "na chodidla po chůzi, na zadek a mezi lopatky, kam válec nedosáhne.", "Když tě po cvičení něco táhne."],
    ["Úchyt gumy do dveří", "na stahování gumy shora. Záda jinak doma procvičíš hůř.", "Po prvním měsíci."],
    ["Dvě činky po 3–5 kg, nebo nastavitelné", "na větší svaly. Ty 1,5 kg si nech na ramena.", "Až uděláš 3× 20 s tím, co máš."]
  ],
  free: "tenisák místo masážního míčku, složený ručník pod kolena, pevná židle, kuchyňská linka a první schod se zábradlím.",
  skip: "pásy na zpocení břicha, vibrační plošiny, kolečko na břicho a zatím i švihadlo a závaží na kotníky. Skoky a tahání za kotníky zbytečně zatíží klouby.",
  safe: "Gumu před každým cvičením prohlédni, natržená může prasknout. Úchyt dej do dveří, které se zavírají směrem k tobě, zamkni je a nejdřív za něj zkusmo zatáhni."
};
// Krátké sestavy s časovačem: [cvik, jak na to, místa jako v PAINS]. Cvik na místo, které dnes bolí, se vynechá.
// Videa k sestavám, když se nechce cvičit podle časovače. [id videa, název, minuty, kdo, co čekat]
window.ROUTINE_VIDEOS = {
  fitko: [["jkv-RMuigaA", "Zahřátí celého těla, pomalá verze", 6, "Pamela Reif", "bez mluvení, nic nepotřebuješ"], ["87gg0Fr5FJM", "Rozcvička před cvičením", 7, "Barre Days, Eli Sosnová", "česky, vyber si variantu bez skákání"]],
  beh: [["DLQtsigVL4I", "Rozcvička před během", 4, "Hanka Kynychová", "česky, krátká"], ["vmnyMBArp04", "Rozcvička před během", 6, "Josef Šverma", "česky, jde udělat ještě doma"]],
  rano: [["KEF2_mLMOC4", "Protažení celého těla", 6, "Barre Days, Eli Sosnová", "česky, i pro začátečníky"], ["L0IE8TILVOk", "Jemné ranní protažení", 7, "Stretch with Roxana", "anglicky, na podložce"]],
  pocitac: [["aHHj9W7DQMs", "Uvolnění zad a krku po sezení", 4, "Royal Spa", "česky, podle popisu pod dohledem fyzioterapeuta"], ["2aU8dHwNVPQ", "Protažení u počítače", 10, "My Fitness Life", "česky, krk, záda a kyčle"]],
  vecer: [["pUxcfhmjjjo", "Večerní desetiminutovka", 11, "StillOnTheWay", "česky, klidně v pyžamu"], ["qhQMdzU3B6k", "Večerní jóga na dobrý spánek", 11, "StillOnTheWay", "česky, jemná"]],
  kycle: [["L4X2vdB8AHY", "Uvolnění zad a kyčlí po sezení", 16, "Fyzio Klinik", "slovensky, s fyzioterapeutem"], ["su_s3BPB4BM", "Protažení nohou a zadku", 10, "Pamela Reif", "bez mluvení, na podložce"]],
  "valec-nohy": [["klKKUst5nRQ", "Jak správně na masážní válec", 6, "GymBeam", "česky, ukázka cviků"], ["Oz4xHEgMaLY", "Celé tělo na válci", 10, "Tom Peto", "anglicky, s radami k technice"]],
  "valec-zada": [["6QJheUwl2xI", "Horní část těla na válci", 12, "Julia Reppel", "bez mluvení, stačí opakovat"], ["iSsA1fgmrSE", "Cvičení s válcem", 26, "Gabriela Pelánová", "česky, delší, od fyzioterapeutky"]],
  "k-ramena": [["P_XozGnxAAM", "Ruce s lehkými činkami", 11, "Barre Days, Eli Sosnová", "česky, jde i bez činek"], ["qpeIfg3kxpE", "Ruce ve stoje", 11, "Pamela Reif", "jen ve stoje, ke konci pořádně pálí"]]
};
// Celý pohybový plán po etapách. from = od kterého týdne plánu (1 = první), add = co k pevným dnům přibývá.
// pam = videa od Pamely Reif místo domácího tréninku (id z VIDEOS). Víc skupin se střídá po týdnech.
// Minuty na pásu se berou z DESK a BELT_WEEKS, příprava na běh z RUN_PREP, dny z Profilu.
window.MOVE_PLAN = [
  { from: 1, to: 2, icon: "🌱", name: "Rozjezd", pam: [["su_s3BPB4BM"]], goal: "Zvyknout si a nic nepřehnat. Stačí to, co už máš v týdnu.", add: [], home: "", walk: "20 minut pohodově. Povídat si zvládneš bez zadýchání.",
    gym: "Zvol lehčí váhy a uč se pohyb. Na konci série bys měla zvládnout ještě 3 až 4 opakování.", house: "Zatím nic navíc. Když máš chuť, dej si Ranní rozhýbání nebo Večerní uvolnění." },
  { from: 3, to: 4, icon: "🚶", name: "Víc chůze", pam: [["su_s3BPB4BM"]], goal: "Přibývá druhá procházka. Ve fitku si najdeš svoje pracovní váhy.", add: ["walk"], home: "", walk: "2× týdně 20 až 30 minut. Jednu jdi v kuse.",
    gym: "Najdi váhu, se kterou dáš 3× 15 a poslední 2 až 3 opakování už cítíš.", house: "Zatím dobrovolně Rychlých 10 minut, když se nechce nikam chodit." },
  { from: 5, to: 8, icon: "💪", name: "Přidáváme sílu", pam: [["FGFfqCjtmS8", "1f8yoFFdkcY"]], goal: "Přibývá jedno cvičení doma a svižnější chůze.", add: ["walk", "home"], home: "D", walk: "2× týdně 30 minut. Při jedné střídej svižné a volné úseky.",
    gym: "Když dáš u cviku všechny série po 15, příště přidej nejmenší závaží. Radu 🎯 uvidíš u cviku.", house: "1× týdně Celé tělo s gumou a činkami, 25 minut." },
  { from: 9, to: 12, icon: "⛰️", name: "Kondice", pam: [["ggSfmY8gmO4", "1f8yoFFdkcY"], ["nG69wuXHwxg", "1f8yoFFdkcY"]], goal: "Nohy, kolena a kotníky se chystají na běh.", add: ["walk", "home"], home: "D2", walk: "2× týdně 30 až 40 minut, z toho kousky opravdu svižně.",
    gym: "Pokračuj v přidávání. Po 6 až 8 těžších týdnech si dej jeden lehčí, appka ti ho sama nabídne.", house: "1× týdně, střídej Nohy a zadek, Záda a ruce a Celé tělo. K tomu 5 minut na lýtka a rovnováhu." },
  { from: 13, to: 0, icon: "🏃", name: "Začínáme běhat", pam: [["UTPLeo6WAUc"]], goal: "Běh nahradí procházky, nepřidává se k nim. Začni, až ti karta Běh ukáže splněné podmínky.", add: ["run", "home"], home: "D3", walk: "Procházky nahradí běh. V ostatní dny choď pohodově na pásu.",
    gym: "Váhy drž, první 3 týdny běhu nepřidávej na nohy. Horní část těla může růst dál.", house: "1× týdně Záda a ruce nebo Břicho a střed těla, ať si nohy odpočinou." }
];
// Příprava na běh po týdnech plánu: [od týdne, do týdne, co dělat]
window.RUN_PREP = [
  [1, 4, "Choď pohodově a pravidelně. Jednou týdně jdi 20 až 30 minut v kuse."],
  [5, 8, "Při jedné procházce týdně střídej 5× 1 minutu svižně a 2 minuty volně. Jednou jdi 30 minut v kuse."],
  [9, 12, "Při jedné procházce týdně střídej 6× 2 minuty svižně a 1 minutu volně. Jednou jdi 40 minut v kuse."]
];
window.ROUTINES = [
  { id: "fitko", icon: "🔥", name: "Rozcvička před cvičením", when: "Po 5 minutách chůze, před první sérií. Hodí se před fitko i před cvičení doma.", sec: 25, moves: [
    ["Kroužení rameny", "Ramena velkým obloukem dozadu, ruce volně. V půlce změň směr.", "R"],
    ["Otevírání hrudníku", "Natáhni ruce před sebe, pak je rozpaž a jemně stáhni lopatky k sobě. Střídej plynule.", "R"],
    ["Otáčení trupu", "Stoj na šířku boků, ruce zkřížené na prsou. Pomalu se otáčej ze strany na stranu.", "B"],
    ["Kroužení kyčlemi", "Ruce v bok, dělej boky velký kruh. V půlce změň směr.", "YB"],
    ["Houpání nohou", "Jednou rukou se drž stroje nebo zdi. Volně houpej nohou dopředu a dozadu, v půlce nohy vyměň.", "Y"],
    ["Předklon s rovnými zády", "Mírně pokrč kolena, pošli zadek dozadu a záda drž rovná. Pak se silou zadku postav.", "BY"],
    ["Dřepy do půlky", "Zadek pošli dozadu jako na židli, stačí do půlky. Paty drž na zemi.", "KY"],
    ["Výpony na špičky", "Pomalu nahoru na špičky a pomalu dolů. Přidrž se, ať nevrávoráš.", "T"]
  ] },
  { id: "beh", icon: "🏃", name: "Rozhýbání před během", when: "Těsně před tím, než spustíš odpočítávání běhu.", sec: 25, moves: [
    ["Kroužení kotníky", "Přidrž se a krouž špičkou nohy. V půlce nohy vyměň.", "T"],
    ["Výpony na špičky u zdi", "Pomalu nahoru a pomalu dolů. Přidrž se zdi nebo stromu.", "T"],
    ["Houpání nohou u zdi", "Přidrž se a volně houpej nohou dopředu a dozadu. V půlce nohy vyměň.", "Y"],
    ["Zvedání kolen na místě", "Střídavě zvedej kolena do pohodlné výšky a pohybuj k tomu rukama.", "KY"],
    ["Zakopávání na místě", "Střídavě zvedej patu k zadku. Bez skákání.", "K"]
  ] },
  { id: "rano", icon: "☀️", name: "Ranní rozhýbání", when: "Hned po ránu, klidně v pyžamu. Bez věcí a bez skákání.", sec: 30, moves: [
    ["Protažení do výšky", "Natáhni ruce nad hlavu, jako bys chtěla dosáhnout na strop. Dýchej do břicha.", "R"],
    ["Úklony do stran", "Jedna ruka v bok, druhá nad hlavou. Jemně se ukloň a vystřídej strany.", "BR"],
    ["Kolébání hlavou", "Bradu volně k hrudníku a pomalu od ramene k rameni. Hlavu nezakláněj.", "C"],
    ["Kočičí hřbet ve stoje", "Opři ruce o stehna. S výdechem záda vyhrb, s nádechem je narovnej.", "B"],
    ["Zvedání kolen na místě", "Střídavě zvedej kolena, jak je to příjemné. Ruce jdou s tebou.", "KY"],
    ["Kroužení kotníky", "Drž se židle, zvedni nohu a kruž chodidlem. V půlce nohy vyměň.", "T"],
    ["Pomalé dřepy k židli", "Sedni si zlehka na okraj židle a zase vstaň. Kolena míří za špičkami.", "KY"]
  ] },
  { id: "pocitac", icon: "💻", name: "Pauza u počítače", when: "Jednou nebo dvakrát za pracovní den, když tě táhne krk nebo záda.", sec: 25, moves: [
    ["Vstaň a protřepej se", "Vstaň, protřepej ruce a nohy a párkrát se zhluboka nadechni.", ""],
    ["Zasunutí brady", "Dívej se rovně a posuň bradu rovně dozadu, jako bys dělala dvojitou. Chvíli drž a povol.", "C"],
    ["Ucho k rameni", "Hlavu nakloň k jednomu rameni, druhé rameno nech dole. V půlce vystřídej.", "C"],
    ["Lopatky k sobě", "Lokty u těla, stáhni lopatky dozadu a dolů, dvě vteřiny drž a povol.", "R"],
    ["Hrudník ve dveřích", "Předloktí opři o rám dveří a jemně vykroč, až ucítíš tah na prsou.", "R"],
    ["Protažení zápěstí", "Natáhni ruku před sebe a druhou jemně přitáhni prsty k sobě. V půlce vystřídej.", "Z"],
    ["Protažení boků ve výkroku", "Udělej krok dozadu, zadní nohu nech nataženou a zadek stáhni. V půlce vystřídej.", "KY"]
  ] },
  { id: "vecer", icon: "🌙", name: "Večerní uvolnění", when: "Před spaním na podložce nebo na koberci. Všechno pomalu a s dechem.", sec: 40, moves: [
    ["Kolena k hrudníku", "Lehni si na záda a přitáhni kolena k sobě, jak je to příjemné. Dýchej do beder.", "KY"],
    ["Kolena ze strany na stranu", "Vleže pokrč nohy a pomalu je pokládej na jednu a na druhou stranu. Ramena nech na zemi.", "BY"],
    ["Protažení zadku", "Vleže dej kotník přes druhé koleno a přitáhni si stehno k sobě. V půlce nohy vyměň.", "KY"],
    ["Protažení zadní strany stehna", "Vleže zvedni nohu a drž ji pod kolenem nebo ručníkem. V půlce nohy vyměň.", "YB"],
    ["Poloha dítěte", "Klekni si, sedni na paty a natáhni ruce dopředu. Když to tlačí v kolenou, zůstaň vleže.", "KYT"],
    ["Klidné dýchání", "Lehni si, ruku na břicho. Nádech nosem na 4, výdech pusou na 6.", ""]
  ] },
  { id: "kycle", icon: "🧘", name: "Kyčle a záda", when: "V den volna nebo po dlouhém sezení. Potřebuješ jen podložku.", sec: 40, moves: [
    ["Kočka a kráva", "Na čtyřech: s výdechem záda vyhrb, s nádechem je pusť dolů. Pomalu.", "KZB"],
    ["Zvedání pánve vleže", "Lehni si, pokrč nohy, stáhni zadek a zvedni pánev. Nahoře chvíli drž.", "Y"],
    ["Mrtvý brouk", "Na zádech, ruce a kolena nahoře. Střídavě natahuj protilehlou ruku a nohu, bedra drž na zemi.", ""],
    ["Protažení kyčle v kleku", "Jedno koleno na podložce, druhá noha vepředu. Podsaď pánev a jemně se posuň dopředu. V půlce vystřídej.", "KY"],
    ["Otevírání knihy", "Lehni si na bok s pokrčenými koleny. Horní ruku opiš obloukem za sebe a hrudník otoč ke stropu. V půlce vystřídej.", "RB"],
    ["Žabka vsedě", "Sedni si, chodidla k sobě a kolena volně do stran. Záda měj rovná.", "KY"]
  ] },
  { id: "valec-nohy", icon: "🌀", name: "Válec na nohy", when: "Po procházce, fitku nebo běhu. Příjemný tlak ano, bolest ne. Nejezdi po bedrech, krku ani přes kolena a vynech křečové žíly a modřiny. Po žilní trombóze válec nepoužívej, dokud se nezeptáš lékaře.", sec: 60, moves: [
    ["Lýtka", "Sedni si, válec dej pod lýtko a pomalu popojížděj. V půlce nohy vyměň.", "TZR"],
    ["Zadní strana stehen", "Posuň válec výš pod stehno, ruce opři za sebou. V půlce nohy vyměň.", "ZR"],
    ["Zadek na válci", "Sedni si na válec a nakloň se trochu na jednu stranu. V půlce vystřídej.", "YZR"],
    ["Přední strana stehen", "Lehni si na břicho, opři se o předloktí a válec měj pod stehny. Ke kolenům nedojížděj.", "KBR"],
    ["Vnější strana zadku", "Lehni si na bok, válec pod bok zadku kousek za kyčlí. Jen jemně, v půlce vystřídej.", "YR"],
    ["Chodidla", "Stoj u zdi nebo seď a pomalu kutálej chodidlo po válci nebo tenisáku. V půlce vyměň.", "T"]
  ] },
  { id: "valec-zada", icon: "🌀", name: "Válec po dni u počítače", when: "Večer, když máš ztuhlá záda a ramena. Nejezdi po bedrech, krku ani přes kolena a vynech křečové žíly a modřiny. Po žilní trombóze válec nepoužívej, dokud se nezeptáš lékaře.", sec: 60, moves: [
    ["Horní záda na válci", "Válec pod lopatky, ruce za hlavu, zadek nech na zemi. Jezdi jen mezi lopatkami, ne po bedrech.", "BCR"],
    ["Otevření hrudníku", "Válec nech pod lopatkami, hlavu si drž v dlaních a s výdechem se jemně zakloň. Pak se vrať.", "BCR"],
    ["Bok pod podpažím", "Lehni si na bok, válec kousek pod podpaží a malinko popojížděj. V půlce vystřídej.", "R"],
    ["Zadek na válci", "Sedni si na válec a nakloň se trochu na jednu stranu. V půlce vystřídej.", "YZR"],
    ["Klidný dech", "Válec odlož, lehni si na záda s pokrčenými koleny a rozpaž. Nádech nosem, dlouhý výdech.", ""]
  ] }
];
