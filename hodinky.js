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
  window.GUESS_PROMPT = "Odhadni jídlo na fotce, jednu porci. Počítej i s olejem a omáčkou. Odpověz jen jedním řádkem přesně takhle: Odhad: název jídla | 650 kcal | 35 g bílkovin";
})();
