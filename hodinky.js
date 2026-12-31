// Text ze zkratky v iPhonu (Zdraví, Apple Watch) → údaje za den. A odhad jídla z fotky od Clauda → jídlo.
(() => {
  "use strict";
  const fold = x => String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const nums = t => (t.match(/\d[\d\u00a0\u202f ]*(?:[.,]\d+)?/g) || []).map(x => parseFloat(x.replace(/[\u00a0\u202f ]/g, "").replace(",", "."))).filter(x => x >= 0);
  const iso = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === +d ? t.toISOString().slice(0, 10) : ""; };
  const MONTHS = ["led", "uno", "bre", "dub", "kve", "cervn", "cervenc", "srp", "zar", "rij", "list", "pros"];
  function readDate(t) {
    let m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t); if (m) return iso(m[1], m[2], m[3]);
    m = /(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/.exec(t); if (m) return iso(m[3], m[2], m[1]);
    m = /(\d{1,2})\.\s*([a-z]+)\s+(\d{4})/.exec(t); // 6. ledna 2027
    if (m) { const i = m[2] === "cervna" ? 5 : MONTHS.findIndex(x => m[2].startsWith(x)); if (i >= 0) return iso(m[3], i + 1, m[1]); }
    return "";
  }
  const LABEL = /(datum|kroky|cviceni|energie|vaha)\s*:/g;
  // Vrátí { date, steps, min, kcal, kg } (jen to, co v textu bylo), nebo null. date "" = datum v textu není, false = nejde přečíst.
  window.parseWatch = text => {
    const t = fold(text || ""), at = [...t.matchAll(LABEL)], r = { date: "" };
    at.forEach((m, i) => {
      const v = t.slice(m.index + m[0].length, i + 1 < at.length ? at[i + 1].index : undefined);
      if (m[1] === "datum") { r.date = readDate(v) || false; return; }
      const xs = v.split("\n").flatMap(nums); if (!xs.length) return; // víc řádků = víc vzorků, sečtou se
      const sum = xs.reduce((a, b) => a + b, 0);
      if (m[1] === "kroky") { const big = /^\s*(\d{1,3})[.,](\d{3})\s*(?:[a-z]+)?\s*$/.exec(v); const s = big && +big[1] < 100 ? +(big[1] + big[2]) : sum; if (s < 150000) r.steps = Math.round(s); }
      else if (m[1] === "cviceni") { if (sum <= 1440) r.min = Math.round(sum); }
      else if (m[1] === "energie") { const k = /kj/.test(v) ? sum / 4.184 : sum; if (k < 10000) r.kcal = Math.round(k); }
      else if (xs[0] >= 30 && xs[0] <= 300) r.kg = Math.round(xs[0] * 10) / 10;
    });
    return ["steps", "min", "kcal", "kg"].some(k => r[k] != null) ? r : null;
  };
  // „Odhad: Řízek s bramborem | 700–800 kcal | 40 g bílkovin“ → { name, kcal, b }. Z rozmezí je střed.
  const mid = (a, b) => Math.round(b ? (a + b) / 2 : a), N = "(\\d[\\d\\u00a0\\u202f ]*)(?:\\s*[-–]\\s*(\\d[\\d\\u00a0\\u202f ]*))?", val = x => x ? +x.replace(/\D/g, "") : 0;
  window.parseGuess = text => {
    const line = String(text || "").split("\n").find(l => l.includes("|") && /\d\s*kcal/i.test(l)); if (!line) return null;
    const k = new RegExp(N + "\\s*kcal", "i").exec(line), b = new RegExp(N + "\\s*g\\s*b[ií]lk", "i").exec(line); if (!k) return null;
    const name = line.split("|")[0].replace(/^[\s*_>-]*odhad\s*:?\s*/i, "").replace(/[*_`]/g, "").trim().slice(0, 80), kcal = mid(val(k[1]), val(k[2]));
    return kcal > 0 && kcal < 6000 ? { name: /kcal/i.test(name) ? "" : name, kcal, b: b ? Math.min(400, mid(val(b[1]), val(b[2]))) : 0 } : null;
  };
  // „Jídelníček: výška 170; věk 35; cílová váha 75; …“ → pole pro profil. Nesmysly a neznámé věci vynechá do skip.
  const FIELDS = [["vaha muze", "husKg", 40, 250], ["vyska muze", "husCm", 140, 230], ["vek muze", "husAge", 18, 100], ["pohyb muze", "husAct", 1.2, 1.9], ["cil muze", "husGoal", -500, 250], ["kalorie muze", "husKcal", 1200, 5000], ["jmeno muze", "husName"], ["moje jmeno", "meName"],
    ["vaha", "weight", 30, 300], ["vyska", "height", 120, 230], ["vek", "age", 15, 100], ["cilova vaha", "goal", 35, 250], ["pohyb", "act", 1.2, 1.9], ["deficit", "deficit", 0, 1000], ["zacatek", "planStart"]];
  window.foldCz = fold;
  window.parseSetup = text => {
    const m = /j[ií]deln[ií][cč]ek\s*:([^\n]*)/i.exec(String(text || "")), set = {}, skip = [], body = [], plan = [], home = [];
    // „InBody moje 1. 7. 2026: váha 90,4; tuk 41,3; svaly 27,1; útrobní 12“, u druhého „InBody muž …“
    // „Týden 1 St Čt oběd: název jídla | poznámka“ a „Doma týden 1: Květák; Kečup“ (na ten týden toho je dost)
    const DAYS = ["po", "ut", "st", "ct", "pa", "so", "ne"], MEALS = ["snidane", "dopoledni svacina", "obed", "odpoledni svacina", "vecere"];
    for (const l of String(text || "").split("\n")) {
      const c = l.indexOf(":"), k = c < 0 ? "" : fold(l.slice(0, c)).replace(/[*_`>]/g, "").trim(), v = l.slice(c + 1).replace(/[*_`]/g, "").trim();
      const pl = /^tyden ([1-4]) ((?:(?:po|ut|st|ct|pa|so|ne)[ ,a]*)+) (snidane|dopoledni svacina|obed|odpoledni svacina|vecere)$/.exec(k), hm = /^doma tyden ([1-4])$/.exec(k);
      if (pl && v) plan.push({ w: pl[1] - 1, days: DAYS.map((d, i) => pl[2].split(/[ ,]+/).includes(d) ? i : -1).filter(i => i >= 0), mi: MEALS.indexOf(pl[3]), dish: v.split("|")[0].trim(), note: (v.split("|")[1] || "").trim().slice(0, 200) });
      if (hm) for (const n of v.split(";").map(x => x.trim()).filter(Boolean)) home.push({ w: hm[1] - 1, name: n, key: fold(n) });
      const b = /^\W*inbody\s+(moje|muz)\s+([^:]+):(.*)$/.exec(fold(l)); if (!b) continue;
      const x = { w: b[1] === "moje" ? "me" : "hus", date: readDate(b[2]) }, g = (n, lo, hi) => { const q = new RegExp(n + "\\s*=?\\s*(\\d+(?:[.,]\\d+)?)").exec(b[3]), v = q ? parseFloat(q[1].replace(",", ".")) : NaN; return v >= lo && v <= hi ? v : null; };
      x.kg = g("vaha", 30, 300); x.f = g("tuk", 3, 75); x.m = g("svaly", 10, 90); x.v = g("utrobni", 1, 40);
      if (x.date && x.kg != null && x.f != null) body.push(x); else skip.push(l.trim());
    }
    for (const part of (m ? m[1] : "").split(";").map(x => x.replace(/[*_`]/g, "").trim()).filter(Boolean)) {
      const t = fold(part), f = FIELDS.find(([n]) => t.startsWith(n + " ") || t.startsWith(n + "=")), v = f && part.slice(f[0].length).replace(/^[\s=]+/, "").trim();
      const x = !v ? "" : /Name$/.test(f[1]) ? v.slice(0, 14) : f[1] === "planStart" ? readDate(fold(v)) : /^-?\d+(?:[.,]\d+)?(?:\s*[a-z%]+)?$/i.test(v) ? parseFloat(v.replace(",", ".")) : "";
      if (x === "" || (f[2] != null && !(x >= f[2] && x <= f[3]))) skip.push(part); else set[f[1]] = x;
    }
    return Object.keys(set).length || body.length || plan.length || home.length ? { set, skip, body, plan, home } : null;
  };
  window.GUESS_PROMPT = "Odhadni jídlo na fotce, jednu porci. Počítej i s olejem a omáčkou. Odpověz jen jedním řádkem přesně takhle: Odhad: název jídla | 650 kcal | 35 g bílkovin";
})();
