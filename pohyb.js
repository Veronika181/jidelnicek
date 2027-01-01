// Druhá poloha každého cviku: obrázek se mezi ní a základní kresbou ze stroje.js plynule pohybuje.
// b = tělo, r = ruce, w = zátěž nebo guma, m = stroj, h = hlava. Co chybí, to se nehýbe. Dvojice [od, do] nahradí i první polohu.
// Cesta musí mít stejné příkazy jako první poloha, jinak by se nedala přelévat. Výdrže tu nejsou, u nich se nic nehýbe.
{
  const upaz = { r: ["M34 40L56 37L78 36L100 37L122 40", "M58 66L64 50L78 36L92 50L98 66"], w: "M58 60V76M98 60V76" }, nadHlavu = { r: "M64 52L82 64L88 40", w: "M74 38H100M74 32V44M100 32V44" };
  const biceps = { r: "M74 36L76 56L80 78", w: "M72 78H92M72 73V83M92 73V83" }, kolena = "M78 36V64L64 72L66 96M78 64L92 72L90 96";
  window.GYM_MOVE = {
    "Leg press": { b: "M44 38L56 72L77 38L98 58", w: "M104 34V82" },
    "Přítahy horní kladky k hrudníku": { m: "M124 100V8H76V52M52 80H80M66 80V100M40 100H146M86 63H97M118 36H134V92H118", w: "M62 54H104", r: "M60 60L76 74L82 54" },
    "Tlaky na hrudník na stroji": { m: "M40 32V80H70M54 80V100M26 100H120M26 100V8H98L112 38", w: "M112 38V58", r: "M52 46L80 50L110 48" },
    "Veslování na spodní kladce vsedě": { m: "M26 80H78M34 80V100M70 80V100M20 100H146M136 100V14M136 60H108M108 58L114 88", w: "M106 52V68", r: "M46 46L76 56L104 60" },
    "Zakopávání na stroji": { m: "M20 66H92M32 66V100M82 66V100M20 100H140M94 68L104 30", b: "M32 56H92L98 35", w: "M90 25L104 29" },
    "Goblet dřep s jednoručkou": { b: "M76 32L76 62L80 80L80 98", r: "M76 36L86 52L96 42", w: "M97 30V50M91 30H103M91 50H103", h: [80, 16] },
    "Tlaky s jednoručkami nad hlavu vsedě": nadHlavu, "Tlaky nad hlavu s činkami 1,5 kg": nadHlavu,
    "Rumunský mrtvý tah s jednoručkami": { b: "M72 32L72 62L72 80L72 98", r: "M72 36L80 64", w: "M67 68H93M67 62V74M93 62V74", h: [75, 16] },
    "Hip thrust (zvedání pánve)": { b: ["M42 56L78 60L108 60L108 98", "M42 56L68 82L100 66L108 98"], r: "M42 58L54 74", w: "M62 70H80" },
    "Předkopávání na stroji": { m: "M46 34V74H80M62 74V100M30 100H134M84 78L98 90", b: "M58 40V68L88 68L92 96", w: "M102 82L101 97" },
    "Unožování na stroji": { b: kolena, w: "M56 62V80M100 62V80" }, "Přinožování na stroji": { b: kolena, w: "M71 62V80M85 62V80" },
    "Výstupy na lavičku": { b: "M88 24L86 48L102 54L98 68M86 48L74 66L64 82", r: "M88 26L98 40L106 32", h: [90, 9] },
    "Výstupy na schod": { b: "M88 24L86 50L100 62L96 80M86 50L80 68L74 86", r: "M88 28L94 44L100 42", h: [90, 9] },
    "Zvedání pánve vleže": { b: "M36 86L72 90L96 66L108 90" }, "Zvedání pánve s gumou": { b: "M36 86L72 90L96 66L108 90", w: "M79 72L88 64L96 74L87 82Z" },
    "Výpony na lýtka": { b: "M78 24V50L80 73L90 82", r: "M78 28L92 45L110 44", h: [80, 9] },
    "Přítahy jednoručky o lavičku": { r: "M96 42L108 64M92 42L70 33L74 55", w: "M62 57H86M62 52V62M86 52V62" },
    "Tlaky na ramena na stroji": { m: "M46 36V80H76M60 80V100M28 100H124M28 100V10H60L90 44", w: "M82 44H102", r: "M58 52L78 64L92 46" },
    "Upažování s jednoručkami": upaz, "Upažování s činkami 1,5 kg": upaz, "Bicepsový zdvih s jednoručkami": biceps, "Biceps s činkami 1,5 kg": biceps,
    "Stahování kladky na triceps": { m: ["M128 100V8H100L100 58M50 100H144", "M128 100V8H100L90 78M50 100H144"], r: "M72 38L74 58L88 78", w: "M78 80H102" },
    "Vstávání ze židle": { b: "M86 30L86 60L88 80L88 98", r: "M86 34L96 50L108 45", h: [89, 14] },
    "Kliky o zeď": { b: "M96 38L72 67L44 98", r: "M96 40L102 60L120 48", h: [103, 23] },
    "Kliky o kuchyňskou linku": { b: "M82 34L56 64L34 98", r: "M82 38L96 48L110 57", h: [90, 21] },
    "Mrtvý brouk": { b: "M42 86H84L96 58L118 58M84 86L98 61L120 61", r: "M46 84V50M46 84L42 51" },
    "Dřep s gumou nad koleny": { b: "M80 30L80 60L84 80L84 98", r: "M80 34L92 50L108 45", h: [84, 14], w: "M73 64L91 64L93 75L75 75Z" },
    "Veslování s gumou vsedě": { r: "M48 46L74 56L96 64", w: "M96 64L126 78L126 92" }, "Tlaky na hrudník s gumou": { r: "M74 40L64 58L88 44", w: "M88 46L70 50L60 44L70 40L88 42" },
    "Úkroky do stran s gumou": { b: "M78 32V56L68 76L68 98M78 56L88 76L88 98", w: "M68 74H88" },
    "Triceps s činkou 1,5 kg": { r: "M96 42L108 68M92 42L60 36L56 66", w: "M56 60V76M50 60H62M50 76H62" },
    "Mrtvý tah s kettlebellem": { b: "M74 32L72 62L72 80L66 98", r: "M74 36L82 62", w: "M74 68H90V84H74ZM77 68V62H87V68", h: [78, 16] },
    "Mrtvý tah s gumou": { b: "M74 32L72 62L72 80L66 98", r: "M74 36L82 64", w: "M82 66L74 98L62 98", h: [78, 16] },
    "Farmářská chůze s jednoručkami (sekundy)": { b: "M78 30V60L72 80L74 98M78 60L84 80L83 98" }, "Chůze s gumou nad koleny": { b: "M78 32V56L84 76L82 98M78 56L72 76L70 97", w: "M72 74H84" },
    "Roztahování gumy před tělem": { r: ["M36 44L58 38L78 36L98 38L120 44", "M66 48L60 43L78 36L96 43L90 48"], w: "M66 48H90" },
    "Přitahování lana k obličeji (kladka)": { r: "M56 38L78 38L100 32", w: "M124 24L102 31" }, "Pallof press na kladce": { r: "M70 38L82 56L80 43", w: "M22 42L80 42" },
    "Bird dog na čtyřech": { b: "M96 56L60 58L63 94M60 58L58 96L40 97", r: "M96 56L94 96M96 56L99 95" }, "Zanožování na čtyřech": { b: "M98 56L60 58L58 96L40 97M60 58L54 90L36 92" },
    "Unožování vleže na boku": { b: "M38 86L82 88L112 94M82 86L146 90" }, "Přitahování gumy k obličeji": { r: "M48 46L72 46L94 50", w: "M94 50L126 78L126 92" },
    "Vytáčení ramen ven s gumou": { r: "M72 56L64 58L64 38H92L92 58L84 56", w: "M72 56H84" }
  };
}
