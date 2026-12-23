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
  }
};
