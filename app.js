/* Jídelníček – offline appka. Data zůstávají jen v tomhle počítači:
   v prohlížeči (localStorage) a volitelně v souboru, který si vybereš (File System Access API). */
(function () {
  "use strict";

  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent), MOBILE = IOS || /Android|Mobile/.test(navigator.userAgent);
  const KEY = "jidelnicek-v1";
  const DAY_SHORT = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];
  const DAY_NAMES = ["Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota", "Neděle"];
  const DEP_ORDER = ["Ovoce a zelenina", "Pečivo", "Mléčné", "Chlazené", "Maso a ryby", "Mražené", "Trvanlivé", "Hotová jídla a mlsání"];
  const FOOD = Object.fromEntries(window.FOODS.map(f => [f.n, f]));
  const FOOD_NAMES = window.FOODS.map(f => f.n).sort((a, b) => a.localeCompare(b, "cs"));
  const WATER_GOAL = 8; // sklenic po 250 ml
  const DEFAULT_TRAIN = {
    A: ["Leg press", "Přítahy horní kladky k hrudníku", "Tlaky na hrudník na stroji", "Veslování na spodní kladce vsedě", "Zakopávání na stroji", "Tlaky na ramena na stroji", "Plank s rukama na lavičce (sekundy)"],
    B: ["Goblet dřep s jednoručkou", "Přítahy horní kladky k hrudníku", "Tlaky na hrudník na stroji", "Tlaky s jednoručkami nad hlavu vsedě", "Rumunský mrtvý tah s jednoručkami", "Hip thrust (zvedání pánve)", "Plank s rukama na lavičce (sekundy)"],
    D: ["Dřep s gumou nad koleny", "Veslování s gumou vsedě", "Tlaky na hrudník s gumou", "Zvedání pánve s gumou", "Tlaky nad hlavu s činkami 1,5 kg", "Mrtvý brouk"] // doma, celé tělo
  };
  for (const h of window.HOME_PLANS) if (h.ex) DEFAULT_TRAIN[h.id] = h.ex;
  const trains = () => Object.assign({}, DEFAULT_TRAIN, S.train);
  // Tréninky doma mají v appce klíče D, D2, D3…, ukládají se ale vždycky jako "D" s názvem v poznámce.
  const isHome = k => k[0] === "D", homePlan = k => window.HOME_PLANS.find(h => h.id === k) || window.HOME_PLANS[0], homeNote = k => k === "D" || !isHome(k) ? {} : { note: homePlan(k).name };
  const setsOf = k => Math.min(lightOn() ? 2 : 9, isHome(k) ? homePlan(k).sets : 3);
  const isGymW = w => w.plan !== "D"; // cvičení doma se nepočítá do dvou tréninků ve fitku

  // ---------- stav ----------
  const defaults = {
    profile: { weight: "", height: "", age: "", goal: "", act: 1.3, deficit: 600, prot: 1.7, fatPct: 30, husband: 1.5, husMeals: "all", husKcal: "", husKg: "", husCm: "", husAge: "", husAct: 1.4, husGoal: 0, husAdj: 0, husAdjAt: "", fullMeals: false, meName: "", husName: "", airfryer: false, planStart: "", weighDay: "", gymDays: "", trainerDays: "", walkDays: "", homeDays: "", tdeeAdj: 0, walkGoal: "", vitD: true },
    week: 0, day: (new Date().getDay() + 6) % 7, tab: "plan", planView: "day", theme: "auto", accent: "green",
    plans: {}, shop: {}, weights: [], savedAt: 0,
    eaten: {}, water: {}, measures: [], fav: {}, favHus: {}, myRecipes: [], customWeeks: [], shopExtra: {},
    workouts: [], walks: [], train: null, portionBase: null, del: {}, lastBackup: 0, backupSnooze: 0, ate: {}, badges: {}, sumSeen: "", prices: {}, pantry: {}, stock: {}, fridge: {}, sunday: {}, watch: {}, body: [], husW: [], gymAdd: {}, sale: {}, shopPrices: {}, gymNotes: {}, fitKcal: 0, fitB: 0, fitAt: "", ghi: 0, sun1: 0, mil1: 0, habits: [], habitLog: {}, learnDays: {}, pauses: [], cycle: [], rep: {}, sim: null, light: {}, left: [], learned: {}, study: {}, meat: {}, pain: {}, oneShop: false, rewards: {}, fitName: "", fitTry: {}, belt: {}, voice: {}, sup: {}, fuel: {}, notes: [], chal: {}, cards: {}, kond: {}, why: ""
  };
  const UI_KEYS = ["tab", "week", "day", "planView", "theme", "accent", "savedAt", "lastBackup", "backupSnooze", "sumSeen", "weighSkip", "voiceOk"];
  // Skutečné datum od roku 2026. Prohlížeč hlásí i rozepsaný rok (0002, 0020…), ten se nesmí uložit.
  const DATE_MIN = "2026-01-01", DATE_MAX = "2099-12-31";
  const okDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && d >= DATE_MIN && d <= DATE_MAX;
  // Která jídla se chystají a nakupují i pro manžela
  const HUS_MODES = [["all", "Celý den"], ["main", "Obědy a večeře"], ["lunch", "Jen obědy"]];
  // Kolikrát větší porci má manžel
  const HUS_SIZES = [1, 1.25, 1.5, 1.75, 2];
  // musí být před load(), ten ho hned používá
  const GHI = "Ghí (přepuštěné máslo)", GHI_DISHES = ["Kuřecí kari s jasmínovou rýží a hráškem", "Sous-vide kuřecí kari s jasmínovou rýží a hráškem", "Cizrnové kari s tofu, špenátem a rýží", "Čočkový dál s chlebem", "Čočkové karbanátky s jogurtem a bramborem", "Čočka na kyselo s vejcem a okurkou", "Kuřecí noky s brokolicí", "Kuřecí noky se špenátem", "Sázené vejce na chlebu se šunkou", "Omeleta s tvarůžky a chlebem", "Špenátová omeleta s mozzarellou", "Smažená rýže se šunkou a vajíčkem", "Sous-vide kuřecí stehna s rýží a paprikou"], GHI_MORE = ["Pečená kuřecí stehna s batáty a brokolicí", "Bramborová polévka s vejcem a chlebem", "Sous-vide krůtí prsa s kuskusem a cuketou", "Kuře s rýží a hráškem z jednoho pekáčku", "Sous-vide kuřecí prsa s bramborem a okurkovým salátem", "Francouzský toast se skyrem a ovocem", "Kuřecí rizoto se zeleninou", "Kuře na paprice s rýží", "Krůtí nudličky se zeleninou a bulgurem", "Mleté maso s bramborovou kaší a mrkví", "Čočkové ragú s kuřetem", "Vepřová panenka s rýží a fazolkami", "Vepřová panenka s kysaným zelím a bramborem", "Krůtí plátek s bramborem a máslovým hráškem", "Kuřecí stehna s pohankou a mrkví", "Vepřová panenka na paprice s těstovinami", "Domácí burger v toastu", "Kuřecí prsa s rýží a brokolicí", "Vepřová panenka s bramborem a mrkví", "Krůtí prsa s bulgurem a zeleninou", "Krůtí prsa s bramborovou kaší a mrkví", "Kuřecí nudličky s rýží a zeleninou", "Kuřecí rizoto s parmazánem", "Kuřecí prsa s rýží, mrkví a fazolkami", "Hovězí guláš s bramborem nalehko", "Segedínský guláš nalehko s bramborem", "Sous-vide vepřová panenka s čočkou a mrkví", "Sous-vide krůtí prsa s batátovým pyré a fazolkami", "Krůtí karbanátky z trouby s bramborovou kaší", "Rizoto se šunkou, hráškem a parmazánem", "Dušené hovězí s fazolkami a bramborem", "Hrachová polévka se šunkou a krutony", "Kukuřičná polévka s krůtím masem", "Vepřové nudličky s paprikou a bulgurem"];
  const GONE = {"Koprová omáčka s vejci a bramborem": "Čočkové karbanátky s jogurtem a bramborem", "Tortilla s tuňákem a kukuřicí": "Tuňákový salát s fazolemi a chlebem", "Kuřecí quesadilla": "Kuřecí noky s brokolicí", "Kuřecí tortilla se sýrem a kečupem": "Toastový sendvič s kuřetem, sýrem a kečupem", "Snídaňové burrito s vejci a sýrem": "Míchaná vejce s chlebem a rajčaty", "Mini wrap se šunkou a cottage": "Toast se sýrem a rajčaty", "Kuřecí wrap s kečupovým dresinkem": "Toastový sendvič s kuřetem, sýrem a kečupem", "Mexické fazole s mletým masem a tortillou": "Kuřecí salát s toastovými krutony", "Pizza z tortilly se šunkou a mozzarellou": "Kuřecí salát s toastovými krutony", "Kuřecí tortilla se zeleninou": "Toastový sendvič s kuřetem, sýrem a kečupem", "Tortilla s vejci, špenátem a balkánským sýrem": "Míchaná vejce s chlebem a rajčaty", "Rybí tacos s treskou a avokádem": "Těstoviny s tuňákem, kukuřicí a parmazánem", "Falafel z fritézy v tortille": "Kuřecí salát s toastovými krutony", "Vajíčková tortilla se špenátem a sýrem": "Míchaná vejce s chlebem a rajčaty", "Tortilla s trhaným sous-vide vepřovým": "Kuřecí salát s toastovými krutony", "Wrap se sous-vide kuřetem do krabičky": "Kuřecí salát s toastovými krutony", "Kuřecí kousky z fritézy v tortille": "Kuřecí salát s toastovými krutony"};
  let S = load();
  // Jména a kalorie druhého jsou jen v datech uživatelky, v kódu nejsou
  const nameOf = (k, def) => String(S.profile[k] || "").trim().slice(0, 14) || def;
  const me = () => esc(nameOf("meName", "já")), hus = () => esc(nameOf("husName", "manžel"));
  const Cap = x => x[0].toUpperCase() + x.slice(1);
  // Kolikrát větší porci má: z jeho denních kalorií, jinak podle násobku v Nákupu
  const okHusKcal = () => { const k = +S.profile.husKcal; return k >= 1200 && k <= 5000 ? k : 0; };
  let rawAvg = 0;
  function husK() {
    const k = okHusKcal(); if (!k) return +S.profile.husband || 0;
    rawAvg = rawAvg || window.WEEKS.reduce((a, w) => a + weekAvgKcal(w), 0) / window.WEEKS.length;
    return Math.max(.8, Math.min(2.5, Math.round(k / (S.fitKcal || rawAvg) * 20) / 20));
  }
  const kx = k => String(k).replace(".", ",") + "×";
  const husSlot = slot => { const v = S.profile.husMeals; return v === "all" || (v === "main" ? /Oběd|Večeře/ : /Oběd/).test(slot || ""); };
  const isHus = m => husSlot(m.meal);
  // U sous-vide oběda rovnou řekni, kdy vložit sáček, ať se jí ve 12:00
  const svNote = m => {
    if (m.meal !== "Oběd" || !/sous-vide/i.test(m.dish) || !/^(Uvař už|Dnes se vaří)/.test(m.note || "")) return "";
    const sv = svOf(m.dish, m.items); if (!sv) return "";
    const [size, time] = sv.times[Math.min(1, sv.times.length - 1)], put = 12 * 60 - 10 - svMin(time);
    const y = (put + 1440) % 1440;
    return `Na 12:00 vlož maso ${put < 0 ? "už den předem " : ""}v ${Math.floor(y / 60)}:${String(y % 60).padStart(2, "0")} (${sv.t} °C, ${size}, ${time}). `;
  };
  const noteOf = m => svNote(m) + (isHus(m) ? (m.note || "").replace("ve 2 miskách", "ve 4 miskách (pro oba na 2 rána)").replace("večer 2 sklenice najednou", "večer 4 sklenice najednou (pro oba na 2 rána)").replace("Druhá miska je hotová", "Misky pro oba jsou hotové") : m.note || "");
  function normalize(s) {
    const o = Object.assign(JSON.parse(JSON.stringify(defaults)), s, { profile: Object.assign({}, defaults.profile, s && s.profile) });
    delete o.app; delete o.verze; delete o.ulozeno;
    if (!okDate(o.profile.planStart)) o.profile.planStart = "";
    o.pauses = (Array.isArray(o.pauses) ? o.pauses : []).filter(p => p && p.id && okDate(p.from) && (p.to === "" || (okDate(p.to) && p.to >= p.from)));
    o.cycle = (Array.isArray(o.cycle) ? o.cycle : []).filter(c => c && okDate(c.date));
    o.notes = (Array.isArray(o.notes) ? o.notes : []).filter(x => x && x.id && okDate(x.date) && typeof x.t === "string" && x.t);
    const okKg = x => +x >= 30 && +x <= 300, opt = (x, lo, hi) => x != null && x !== "" && +x >= lo && +x <= hi ? +x : null;
    o.husW = (Array.isArray(o.husW) ? o.husW : []).filter(x => x && okDate(x.date) && okKg(x.kg)).map(x => ({ date: x.date, kg: +x.kg }));
    o.body = (Array.isArray(o.body) ? o.body : []).filter(x => x && okDate(x.date) && ["me", "hus"].includes(x.w) && okKg(x.kg) && opt(x.f, 3, 75) != null).map(x => ({ w: x.w, date: x.date, kg: +x.kg, f: +x.f, m: opt(x.m, 10, 90), v: opt(x.v, 1, 40) }));
    o.watch = Object.fromEntries(Object.entries(o.watch && typeof o.watch === "object" ? o.watch : {}).filter(([k, x]) => okDate(k) && x && typeof x === "object").map(([k, x]) => [k, Object.fromEntries(["s", "m", "k", "at"].filter(f => +x[f] >= 0 && x[f] !== null && x[f] !== "").map(f => [f, +x[f]]))]));
    const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
    o.habits = (Array.isArray(o.habits) ? o.habits : []).filter(x => x && x.id && typeof x.n === "string" && x.n.trim()).map(x => ({ id: String(x.id), n: x.n.trim().slice(0, 40), i: String(x.i || "⭐").slice(0, 8), at: +x.at || 0, ...(x.off ? { off: 1 } : {}) }));
    o.habitLog = Object.fromEntries(Object.entries(obj(o.habitLog)).filter(([d, x]) => okDate(d) && x && typeof x === "object").map(([d, x]) => [d, Object.fromEntries(Object.entries(x).filter(([, v]) => Number.isFinite(v) && v))]));
    o.learnDays = Object.fromEntries(Object.entries(obj(o.learnDays)).filter(([d, v]) => okDate(d) && v));
    if (!o.chal || typeof o.chal !== "object" || Array.isArray(o.chal)) o.chal = {};
    o.profile.husband = HUS_SIZES.includes(+o.profile.husband) ? +o.profile.husband : defaults.profile.husband; // mění se v Nákupu
    // sváteční jídlo platí jen pro jedno datum, týden se za měsíc opakuje bez něj
    for (const wk of Object.values(o.plans || {})) ((wk && wk.days) || []).forEach((d, i, l) => {
      const x = d.treat; if (!x) return; if (!okDate(x.date) || !Array.isArray(x.meals)) { delete d.treat; return; }
      if (Date.now() - Date.parse(x.date) > 14 * 864e5) { d.meals = x.meals; if (x.prev && l[i - 1] && l[i - 1].meals[x.mi]) l[i - 1].meals[x.mi].note = x.prev; delete d.treat; }
    });
    // jídla, která z appky zmizela (kopr, tortilly): v ručně upravených týdnech je nahradí jiná. Těstoviny jsou nově klasické.
    for (const wk of [...Object.values(o.plans || {}), ...(o.customWeeks || [])]) for (const d of (wk && wk.days) || []) for (const m of d.meals || []) {
      const r = GONE[m.dish] && window.MORE_RECIPES.find(x => x.dish === GONE[m.dish]); if (r) { m.dish = r.dish; m.items = JSON.parse(JSON.stringify(r.items)); m.note = ""; }
      if (m.dish === "Celozrnné špagety s boloňskou omáčkou") m.dish = "Špagety s boloňskou omáčkou";
      if (m.dish === "Tvarohová svačinka s paprikou") m.dish = "Tvarohová svačinka se zahradní směsí"; // jiná příchuť, stejné hodnoty
      for (const x of m.items || []) if (x[0] === "Tvarohová svačinka paprika") x[0] = "Tvarohová svačinka zahradní směs";
      for (const x of m.items || []) if (x[0] === "Celozrnné těstoviny (suché)") x[0] = "Těstoviny klasické (suché)";
    }
    // ghí místo oleje u opékaných jídel: jednou i v týdnech s upravenými porcemi, pozdější vlastní změna už zůstane
    const gl = [...(o.ghi >= 1 ? [] : GHI_DISHES), ...(o.ghi >= 2 ? [] : GHI_MORE)]; // dvě vlny, každá jen jednou
    if (gl.length) {
      for (const wk of [...Object.values(o.plans || {}), ...(o.customWeeks || [])]) for (const d of (wk && wk.days) || []) for (const m of d.meals || [])
        if (gl.includes(m.dish) && !(m.items || []).some(x => x[0] === GHI)) for (const x of m.items || []) if (x[0] === "Olivový olej") x[0] = GHI;
      o.ghi = 2;
    }
    // Týden 1: toast byl v pondělí, v úterý i v neděli. V uloženém týdnu se ten nedělní jednou vymění, když tam pořád je třikrát.
    if (!o.sun1) {
      for (const k in o.plans || {}) { const D = /^0(@|$)/.test(k) && (o.plans[k] || {}).days, T = "Toast se sýrem a rajčaty"; if (!Array.isArray(D) || D.filter(d => (d.meals || []).some(m => m.dish === T)).length < 3) continue;
        const m = ((D[6] || {}).meals || []).find(x => x.dish === T); if (m) { m.dish = "Šunka, sýr a cherry rajčata"; m.note = ""; m.items = [["Kuřecí šunka výběrová",40],["Eidam 30 %",20],["Cherry rajčata",150]]; } }
      o.sun1 = 1;
    }
    // Týden 1 v zimě: místo tvarohu s medem kelímek Svačinky, v uloženém týdnu jednou
    if (!o.mil1) {
      for (const d of ((o.plans || {})["0@zima"] || {}).days || []) for (const m of d.meals || []) if (m.dish === "Tvaroh s medem") { m.dish = "Tvarohová svačinka se zahradní směsí"; m.note = ""; m.items = [["Tvarohová svačinka zahradní směs", 140]]; }
      o.mil1 = 1;
    }
    o.fridge = Object.fromEntries(Object.entries(o.fridge && typeof o.fridge === "object" && !Array.isArray(o.fridge) ? o.fridge : {}).filter(([d, x]) => okDate(d) && x && typeof x === "object" && Date.now() - Date.parse(d) < 60 * 864e5));
    o.sunday = Object.fromEntries(Object.entries(o.sunday && typeof o.sunday === "object" && !Array.isArray(o.sunday) ? o.sunday : {}).filter(([d, x]) => okDate(d) && x && typeof x === "object" && Date.now() - Date.parse(d) < 30 * 864e5));
    if (!o.stock || typeof o.stock !== "object" || Array.isArray(o.stock)) o.stock = {};
    if (!HUS_MODES.some(([v]) => v === o.profile.husMeals)) o.profile.husMeals = "all";
    return o;
  }
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return normalize(s); } catch (e) { /* poškozená data */ }
    return normalize({});
  }
  const dataOf = () => { const o = {}; for (const k in S) if (!UI_KEYS.includes(k)) o[k] = S[k]; return JSON.parse(JSON.stringify(o)); };
  // Den, kdy se učila: uložila se změna ve výsledcích a je otevřené okno s učivem. Pořadí kroků dne (study.day) se nepočítá.
  const learnSig = () => JSON.stringify([Object.assign({}, S.study, { day: 0 }), S.learned, S.cards]);
  let learnWas = null;
  function markLearn() { const n = learnSig(); if (learnWas !== null && n !== learnWas && $("#modal").open && $("#learn")) S.learnDays[todayISO()] = 1; learnWas = n; }
  // uiOnly = přepnutí záložky/dne; to se do souboru neukládá
  function save(uiOnly) {
    reviveTombs();
    if (!uiOnly) markLearn();
    if (!uiOnly) S.savedAt = Date.now();
    localStorage.setItem(KEY, JSON.stringify(S));
    if (!uiOnly) scheduleWrite();
  }

  // ---------- spojení dat ze dvou zařízení ----------
  // Nic se neztratí: vážení, míry, tréninky, snědená jídla, voda i vlastní recepty se sečtou.
  // Nastavení, jídelníčky a nákup se vezmou z novější verze. Smazané věci si pamatujeme v "del".
  const wKey = w => "w:" + w.date, mKey = m => "m:" + m.date, gKey = g => "g:" + g.date + ":" + g.plan + (g.plan === "D" && g.note ? ":" + g.note : ""), rKey = r => "r:" + r.dish, kKey = k => "k:" + k.id, zKey = z => "z:" + z.id, yKey = c => "y:" + c.date, nKey = x => "n:" + x.id, bKey = x => "b:" + x.w + ":" + x.date, hKey = x => "h:" + x.date;
  function tomb(k) { S.del[k] = Date.now(); }
  // Co je znovu zapsané, už smazané není: záporný čas = "vráceno". Při spojení platí novější z obou.
  function reviveTombs() {
    for (const [f, key] of [["weights", wKey], ["measures", mKey], ["workouts", gKey], ["myRecipes", rKey], ["cycle", yKey], ["notes", nKey], ["body", bKey], ["husW", hKey]])
      for (const x of S[f]) if (S.del[key(x)] > 0) S.del[key(x)] = -Date.now();
  }
  function mergeData(cur, inc) {
    cur = normalize(cur); inc = normalize(inc);
    const newer = (inc.savedAt || 0) > (cur.savedAt || 0) ? inc : cur, older = newer === inc ? cur : inc;
    const out = normalize(Object.assign({}, newer));
    const del = Object.assign({}, older.del); out.del = del;
    for (const k in newer.del) if (Math.abs(newer.del[k]) >= Math.abs(del[k] || 0)) del[k] = newer.del[k];
    const union = (field, key, mix) => {
      const m = new Map();
      for (const x of older[field]) m.set(key(x), x);
      for (const x of newer[field]) m.set(key(x), mix && m.has(key(x)) ? mix(m.get(key(x)), x) : x);
      return [...m.values()].filter(x => !(del[key(x)] > 0));
    };
    out.weights = union("weights", wKey);
    out.measures = union("measures", mKey, (a, b) => Object.assign({}, a, b));
    out.workouts = union("workouts", gKey);
    out.walks = union("walks", kKey);
    out.myRecipes = union("myRecipes", rKey);
    out.pauses = union("pauses", zKey, (a, b) => (a.at || 0) > (b.at || 0) ? a : b);
    out.cycle = union("cycle", yKey);
    out.notes = union("notes", nKey);
    out.body = union("body", bKey); out.husW = union("husW", hKey);
    out.chal = Object.assign({}, older.chal);
    for (const k in newer.chal) if (!out.chal[k] || (newer.chal[k].at || 0) >= (out.chal[k].at || 0)) out.chal[k] = newer.chal[k];
    out.eaten = {};
    for (const src of [older.eaten, newer.eaten]) for (const k in src) out.eaten[k] = Object.assign({}, out.eaten[k], src[k]);
    out.sup = Object.assign({}, older.sup, newer.sup);
    out.watch = Object.assign({}, older.watch);
    for (const k in newer.watch) if (!out.watch[k] || (newer.watch[k].at || 0) >= (out.watch[k].at || 0)) out.watch[k] = newer.watch[k];
    // návyk platí ten později upravený, odkliknutí taky (záporný čas = odškrtnuto)
    out.habits = union("habits", x => "q:" + x.id, (a, b) => a.at > b.at ? a : b);
    out.habitLog = {};
    for (const src of [older.habitLog, newer.habitLog]) for (const d in src) { const t = out.habitLog[d] = Object.assign({}, out.habitLog[d]); for (const id in src[d]) if (Math.abs(src[d][id]) >= Math.abs(t[id] || 0)) t[id] = src[d][id]; }
    out.learnDays = Object.assign({}, older.learnDays, newer.learnDays);
    out.water = Object.assign({}, older.water);
    for (const k in newer.water) out.water[k] = Math.max(out.water[k] || 0, newer.water[k]);
    out.fav = Object.assign({}, older.fav, newer.fav);
    out.favHus = Object.assign({}, older.favHus, newer.favHus);
    out.ate = {};
    for (const src of [older.ate, newer.ate]) for (const k in src) out.ate[k] = Object.assign({}, out.ate[k], src[k]);
    out.badges = Object.assign({}, newer.badges, older.badges);
    out.learned = Object.assign({}, older.learned, newer.learned);
    out.study = Object.assign({}, older.study, newer.study);
    out.rep = Object.assign({}, older.rep, newer.rep);
    if (older.study.exam > (out.study.exam || 0)) out.study.exam = older.study.exam; if (older.study.myth > (out.study.myth || 0)) out.study.myth = older.study.myth;
    for (const k of ["tip", "label", "form", "pic"]) if (older.study[k] > (out.study[k] || 0)) out.study[k] = older.study[k];
    out.meat = Object.assign({}, older.meat, newer.meat);
    out.light = Object.assign({}, older.light, newer.light);
    out.prices = Object.assign({}, older.prices, newer.prices);
    out.sale = Object.assign({}, older.sale, newer.sale);
    out.shopPrices = Object.assign({}, older.shopPrices, newer.shopPrices);
    out.pantry = Object.assign({}, older.pantry, newer.pantry);
    out.stock = Object.assign({}, older.stock, newer.stock);
    out.gymAdd = Object.assign({}, older.gymAdd, newer.gymAdd);
    out.gymNotes = Object.assign({}, older.gymNotes, newer.gymNotes);
    out.pain = Object.assign({}, older.pain, newer.pain);
    out.cards = Object.assign({}, older.cards);
    for (const k in newer.cards) if (!out.cards[k] || newer.cards[k].d >= out.cards[k].d) out.cards[k] = newer.cards[k];
    out.why = newer.why || older.why;
    out.kond = Object.assign({}, older.kond);
    for (const k in newer.kond) if (!out.kond[k] || (newer.kond[k].at || 0) >= (out.kond[k].at || 0)) out.kond[k] = newer.kond[k];
    out.fitName = newer.fitName || older.fitName;
    out.voice = [newer.voice, older.voice].filter(x => x && typeof x === "object").sort((a, b) => (b.at || 0) - (a.at || 0))[0] || {};
    out.fuel = [newer.fuel, older.fuel].filter(x => x && typeof x === "object").sort((a, b) => (b.at || 0) - (a.at || 0))[0] || {};
    out.belt = [newer.belt, older.belt].filter(x => x && typeof x === "object").sort((a, b) => (b.at || 0) - (a.at || 0))[0] || {};
    out.fitTry = Object.assign({}, older.fitTry);
    for (const k in newer.fitTry) if (!out.fitTry[k] || (newer.fitTry[k].at || 0) >= (out.fitTry[k].at || 0)) out.fitTry[k] = newer.fitTry[k];
    out.rewards = Object.assign({}, older.rewards);
    for (const k in newer.rewards) if (!out.rewards[k] || (newer.rewards[k].at || 0) >= (out.rewards[k].at || 0)) out.rewards[k] = newer.rewards[k];
    for (const k in out.pantry) if (!newer.pantry[k] && (newer.del || {})["p:" + k]) delete out.pantry[k];
    out.savedAt = Math.max(cur.savedAt || 0, inc.savedAt || 0);
    return out;
  }
  const sameData = (a, b) => JSON.stringify(Object.assign({}, a, { savedAt: 0 })) === JSON.stringify(Object.assign({}, b, { savedAt: 0 }));

  // ---------- ukládání do souboru v počítači ----------
  const FS_OK = "showSaveFilePicker" in window && "indexedDB" in window;
  let fileHandle = null, fileState = FS_OK ? "none" : "unsupported", lastWrite = null, wTimer = null;
  const idb = {
    open: () => new Promise((res, rej) => {
      const r = indexedDB.open("jidelnicek-soubor", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("h");
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }),
    async get() { const db = await idb.open(); return new Promise(res => { const q = db.transaction("h").objectStore("h").get("file"); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); },
    async set(v) { const db = await idb.open(); return new Promise(res => { const tx = db.transaction("h", "readwrite"); const st = tx.objectStore("h"); v ? st.put(v, "file") : st.delete("file"); tx.oncomplete = res; tx.onerror = res; }); }
  };
  const fileData = () => Object.assign({ app: "jidelnicek", verze: 2, ulozeno: new Date(S.savedAt || Date.now()).toISOString(), savedAt: S.savedAt }, dataOf());
  const keepUI = () => ({ week: S.week, day: S.day, tab: S.tab, planView: S.planView, theme: S.theme, accent: S.accent });
  function scheduleWrite() { if (fileState !== "ok") return; clearTimeout(wTimer); wTimer = setTimeout(writeFile, 300); }
  async function writeFile() {
    try {
      const w = await fileHandle.createWritable();
      await w.write(JSON.stringify(fileData(), null, 1)); await w.close();
      lastWrite = new Date(); fileState = "ok";
    } catch (e) { fileState = e && e.name === "NotAllowedError" ? "permission" : "error"; }
    updateChip(); if (S.tab === "profile") renderStorage();
  }
  async function readFileState() {
    const txt = await (await fileHandle.getFile()).text();
    if (!txt.trim()) return null;
    const d = JSON.parse(txt);
    if (!d || typeof d !== "object" || !d.profile) throw new Error("bad");
    return d;
  }
  // Po připojení souboru: data ze souboru a z prohlížeče se spojí.
  async function syncWithFile() {
    try {
      const d = await readFileState();
      const ui = keepUI();
      if (d) S = normalize(Object.assign(mergeData(S, d), ui));
      localStorage.setItem(KEY, JSON.stringify(S));
      fileState = "ok";
      if (!d || !sameData(dataOf(), (() => { const o = normalize(d); UI_KEYS.forEach(k => delete o[k]); return o; })())) await writeFile();
      else { lastWrite = new Date(); updateChip(); }
      render();
    } catch (e) {
      fileState = e && e.name === "NotFoundError" ? "missing" : e && e.message === "bad" ? "bad" : "error";
      updateChip(); render();
    }
  }
  async function initFile() {
    if (!FS_OK) return updateChip();
    try {
      fileHandle = await idb.get();
      if (!fileHandle) return updateChip();
      const p = await fileHandle.queryPermission({ mode: "readwrite" });
      if (p === "granted") await syncWithFile(); else { fileState = "permission"; updateChip(); }
    } catch (e) { fileState = "none"; updateChip(); }
  }
  async function grantFile() {
    if (!fileHandle) return;
    try {
      const p = await fileHandle.requestPermission({ mode: "readwrite" });
      if (p === "granted") await syncWithFile();
    } catch (e) { /* zrušeno */ }
  }
  const pickerTypes = [{ description: "Data jídelníčku", accept: { "application/json": [".json"] } }];
  async function createFile() {
    try {
      fileHandle = await window.showSaveFilePicker({ suggestedName: "moje-data.json", startIn: "documents", types: pickerTypes });
      await idb.set(fileHandle); fileState = "ok"; await writeFile(); render();
    } catch (e) { /* zrušeno */ }
  }
  async function openFile() {
    try {
      [fileHandle] = await window.showOpenFilePicker({ startIn: "documents", types: pickerTypes });
      const p = await fileHandle.requestPermission({ mode: "readwrite" });
      if (p !== "granted") return;
      await idb.set(fileHandle);
      const d = await readFileState();
      if (d) { S = normalize(Object.assign(mergeData(S, d), keepUI())); localStorage.setItem(KEY, JSON.stringify(S)); }
      fileState = "ok"; await writeFile();
      updateChip(); render();
    } catch (e) { if (e && e.message === "bad") alert("Tenhle soubor neobsahuje data jídelníčku."); }
  }
  async function disconnectFile() {
    if (!confirm("Odpojit soubor? Data zůstanou v souboru i v prohlížeči, jen se do souboru přestane ukládat.")) return;
    fileHandle = null; fileState = "none"; await idb.set(null); updateChip(); render();
  }
  const chip = document.getElementById("saveChip");
  function updateChip() {
    const st = {
      ok: ["ok", "💾", "Uloženo v souboru", "Všechno se ukládá do souboru " + (fileHandle ? fileHandle.name : "") + " v tvém počítači."],
      permission: ["warn", "🔓", "Připojit soubor", "Klikni a povol appce zapisovat do tvého souboru."],
      none: ["off", "💾", "Nastavit ukládání", "Data jsou zatím jen v prohlížeči. Klikni a nastav ukládání do souboru."],
      missing: ["warn", "⚠️", "Soubor nenalezen", "Soubor se nepodařilo najít. Vyber ho znovu v Profilu."],
      bad: ["warn", "⚠️", "Chyba souboru", "Soubor neobsahuje data jídelníčku."],
      error: ["warn", "⚠️", "Neuloženo", "Do souboru se nepodařilo zapsat."],
      unsupported: ["off", "🔒", "Jen v prohlížeči", "Tenhle prohlížeč neumí ukládat do souboru. Data jsou uložená jen v něm."]
    }[fileState];
    chip.className = "savechip " + st[0];
    chip.innerHTML = `<span>${st[1]}</span><span class="t">${st[2]}</span>`;
    chip.title = st[3];
  }
  chip.addEventListener("click", () => fileState === "permission" ? grantFile() : setTab("profile"));

  // ---------- výpočty ----------
  const num = v => (v === "" || v == null || isNaN(+v)) ? null : +v;
  function currentWeight() {
    const w = sortedWeights();
    return w.length ? w[w.length - 1].kg : num(S.profile.weight);
  }
  const KCAL_MIN = 1400; // níž cíl nikdy nejde
  function targets(adj = +S.profile.tdeeAdj || 0) {
    const p = S.profile, w = currentWeight(), h = num(p.height), a = num(p.age), g = num(p.goal);
    if (!w || !h || !a || !g) return null;
    const bmr = 10 * w + 6.25 * h - 5 * a - 161;
    const tdee = bmr * (+p.act || 1.3) + adj;
    const kcal = Math.max(KCAL_MIN, Math.round((tdee - (+p.deficit || 0)) / 10) * 10);
    const b = Math.round((+p.prot || 1.7) * g);
    const t = Math.round(kcal * (+p.fatPct || 30) / 100 / 9);
    const s = Math.max(0, Math.round((kcal - b * 4 - t * 9) / 4));
    return { bmr, tdee, kcal, b, s, t, perWeek: Math.max(0, tdee - kcal) * 7 / 7700, floor: tdee - (+p.deficit || 0) < KCAL_MIN };
  }
  // ---------- cíl podle skutečného hubnutí ----------
  // Skutečný výdej = kolik jsem průměrně snědla + kolik energie chybělo podle úbytku váhy (7 700 kcal na kg).
  // První týden po startu a po změně porcí se nepočítá: padá hlavně voda a dřívější dny by se braly podle nových porcí.
  const CAL = { days: 28, minDays: 20, minWeights: 4, minLogged: .7, step: 150, max: 400, ignore: 50 };
  function calibration() {
    const T = targets(), all = sortedWeights(); if (!T || !all.length) return null;
    const last = all[all.length - 1], day = d => Math.round(tOf(d) / DAY_MS);
    const from = Math.max(day(all[0].date) + 7, planStartT() ? Math.round(planStartT() / DAY_MS) + 7 : 0, S.fitAt ? day(S.fitAt) + 7 : 0, day(last.date) - CAL.days,
      ...S.pauses.filter(p => p.from <= last.date && day(p.to || todayISO()) - day(p.from) + 1 >= PAUSE_SKIP).map(p => day(p.to || todayISO()) + 8)); // první týden po delší pauze taky ne
    const ws = all.filter(w => day(w.date) >= from), span = ws.length ? day(last.date) - day(ws[0].date) : 0;
    if (day(todayISO()) - day(last.date) > 14) return { wait: "old" };
    if (ws.length < CAL.minWeights || span < CAL.minDays) return { wait: "weights", need: Math.max(1, CAL.minWeights - ws.length) };
    let n = 0, sum = 0;
    for (let i = 0; i < span; i++) {
      const t = addDays(tOf(ws[0].date), i), d = planDay(t); if (!d) continue;
      const E = dayEaten(iso(t), d); if (E.n >= d.meals.length) { n++; sum += E.kcal; }
    }
    if (n / span < CAL.minLogged) return { wait: "food", n, span };
    // sklon přímky proložené váženími, aby jeden výkyv nerozhodl
    const mx = ws.reduce((a, w) => a + day(w.date), 0) / ws.length, my = ws.reduce((a, w) => a + w.kg, 0) / ws.length;
    let xy = 0, xx = 0; for (const w of ws) { const x = day(w.date) - mx; xy += x * (w.kg - my); xx += x * x; }
    const slope = xy / xx, pace = -slope * 7, eaten = sum / n, real = eaten - slope * 7700;
    // Odhad je hrubý, proto jen poloviční krok a nejvýš 150 kcal najednou.
    const clamp = (v, m) => Math.max(-m, Math.min(m, v)), old = +S.profile.tdeeAdj || 0;
    let adj = clamp(old + clamp(Math.round((real - T.tdee) / 2 / 10) * 10, CAL.step), CAL.max);
    if (Math.abs(adj - old) < CAL.ignore || (adj < old && pace > my * .01)) adj = old; // rychlé hubnutí se nezrychluje
    if (adj < old && waterDay(last.date)) return { wait: "cycle" }; // kvůli vodě se cíl nesnižuje
    return { pace, eaten, real, adj, old, now: T, next: targets(adj) };
  }
  function calibCard() {
    const C = calibration(); if (!C) return "";
    const box = h => `<div class="card" id="calib"><h2>Cíl podle skutečného hubnutí</h2>${h}</div>`;
    if (C.wait) return box(`<p class="small muted">${C.wait === "cycle" ? `${waterWhy(sortedWeights().pop().date)}, takže ve váze může být voda. Cíl zkontroluju po dalším vážení.` : C.wait === "old" ? "Poslední vážení je starší než 14 dní. Zvaž se a pak ti cíl zkontroluju."
      : C.wait === "food" ? `Celý den máš odškrtaný jen v ${C.n} z ${C.span} dní. Odškrtávej všechna jídla aspoň 5 dní v týdnu, jinak nepoznám, kolik doopravdy jíš.`
      : `Asi po 4 týdnech vážení a odškrtávání jídel porovnám odhad se skutečností. Ještě potřebuju aspoň ${C.need} vážení. První týden po startu, změně porcí nebo delší pauze se nepočítá.`}</p>`);
    const facts = `<p class="small">Za poslední týdny: jídlo v průměru <b>${r0(C.eaten)} kcal</b> denně, ${C.pace >= .05 ? `dolů <b>${r1(C.pace)} kg</b> za týden` : C.pace <= -.05 ? `nahoru <b>${r1(-C.pace)} kg</b> za týden` : "<b>váha stojí</b>"}. Plán počítá s ${r1(C.now.perWeek)} kg.</p>`;
    if (C.adj === C.old) return box(facts + `<p class="small muted">Cíl ${r0(C.now.kcal)} kcal nech, jak je.</p>`);
    if (C.next.kcal === C.now.kcal) return box(facts + `<p class="small">Cíl nech na ${r0(C.now.kcal)} kcal, níž už nejdu. Přidej radši chůzi a zkontroluj, jestli zapisuješ i jídla navíc, oleje a pití.</p>`);
    const less = C.next.kcal < C.now.kcal;
    return box(facts + `<p class="small">${less ? "Hubneš pomaleji, než čekal odhad. Než cíl snížíš, zkontroluj, jestli zapisuješ i jídla navíc, oleje a pití." : "Hubneš rychleji, než čekal odhad. Můžeš jíst o něco víc a chránit svaly."}</p>
      <button class="btn" data-calib="${C.adj}">Změnit cíl z ${r0(C.now.kcal)} na ${r0(C.next.kcal)} kcal</button>`);
  }
  function nutr(items) {
    const r = { kcal: 0, b: 0, s: 0, t: 0, v: 0 };
    for (const [n, g] of items) {
      const f = FOOD[n]; if (!f || !g) continue;
      r.kcal += f.kcal * g / 100; r.b += f.b * g / 100; r.s += f.s * g / 100; r.t += f.t * g / 100; r.v += (f.v || 0) * g / 100;
    }
    return r;
  }
  const BUILTIN = window.WEEKS.length;
  const allWeeks = () => window.WEEKS.concat(S.customWeeks);
  // ---------- roční období ----------
  // Základní týdny mají čtyři verze. Rozhoduje měsíc, ve kterém týden začíná, takže se uprostřed týdne nic nezmění.
  const monthOf = t => new Date(t).getMonth() + 1;
  const seasonOf = t => Object.keys(window.SEASONS).find(k => window.SEASONS[k].months.includes(monthOf(t)));
  const weekStart = w => { const t = dayDate(w, 0, S.tab === "shop"); return t != null ? t : tOf(todayISO()); };
  const seasonCache = {};
  function seasonWeek(w, s) {
    const key = `${w}@${s}@${S.fitKcal}@${S.fitB}`; if (seasonCache[key]) return seasonCache[key];
    const base = window.WEEKS[w], wk = JSON.parse(JSON.stringify(base)), swap = window.SEASONS[s].swap[w] || {};
    wk.days.forEach((d, i) => d.meals.forEach((m, mi) => {
      const from = m.dish, to = swap[from]; if (!to) return;
      const same = j => base.days[j] && base.days[j].meals[mi].dish === from, notes = window.SEASON_NOTES[to] || ["Vař dvojnásobek (pro 2 dny). Půlku dej do krabiček do lednice.", "Ze včerejška, stačí ohřát."];
      m.dish = to; m.items = JSON.parse(JSON.stringify(window.MORE_RECIPES.find(r => r.dish === to).items));
      m.note = mi === 1 || mi === 3 ? "" : same(i - 1) ? notes[1] : same(i + 1) ? (mi === 2 ? "Uvař už den předem večer, nebo ráno. " : "") + notes[0] + (mi === 2 && m.items.some(([n]) => /rýže/i.test(n)) ? " Když vaříš už večer, rýži na druhý den zamraz, nebo ji uvař čerstvou." : "") : mi === 2 ? "Dnes se vaří jen na dnešek." : "";
    }));
    if (S.fitKcal) fitDays(wk.days, S.fitKcal, S.fitB);
    return seasonCache[key] = wk;
  }
  // Úpravy platí pro to období, ve kterém vznikly. Starší úpravy bez období mají přednost vždy.
  const planKey = (w, t = weekStart(w)) => S.plans[w] ? w : `${w}@${seasonOf(t)}`;
  function week(w, t = weekStart(w)) { return w >= BUILTIN ? S.customWeeks[w - BUILTIN] : S.plans[planKey(w, t)] || seasonWeek(w, seasonOf(t)); }
  function editableWeek(w) {
    if (w >= BUILTIN) return S.customWeeks[w - BUILTIN];
    const k = planKey(w);
    if (!S.plans[k]) S.plans[k] = JSON.parse(JSON.stringify(week(w)));
    return S.plans[k];
  }
  // Porce, každý den zvlášť. Zelenina a ovoce pod 60 kcal/100 g zůstávají, vejce, toasty a tortilly jsou po celých kusech.
  // Bílkoviny (maso, skyr, tvaroh, šunka) se neubírají a dorovnají se k cíli, zbytek kalorií se vezme z příloh a tuků.
  // Kolik balení koupit. Když chybí míň než 8 % balení, další se kvůli tomu nekupuje.
  const packN = (g, pack, tol = .08) => Math.max(1, Math.ceil(g / pack - tol));
  // maso je drahé: kvůli pár gramům se další balení nekupuje
  const isMeat = n => !!FOOD[n] && FOOD[n].dep === "Maso a ryby" && !/šunka/i.test(n), tolOf = n => isMeat(n) ? .12 : .08;
  const PIECES = /^(Vejce|Celozrnná tortilla|Toastový|Rýžové chlebíčky|Rohlík|Grahamový)/;
  function fitDays(days, target, protein = 0) {
    const lim = (v, a, b) => Math.max(a, Math.min(b, v));
    for (const d of days) {
      const list = d.meals.flatMap(m => m.items).filter(([n, g]) => FOOD[n] && g).map(it => { const f = FOOD[it[0]]; return { it, f, was: it[1], kind: f.kcal < 60 ? "fix" : PIECES.test(f.n) ? "pcs" : f.b * 4 / f.kcal >= .4 ? "prot" : "rest" }; });
      const sum = (kinds, k) => list.filter(x => kinds.includes(x.kind)).reduce((a, x) => a + x.f[k] * x.it[1] / 100, 0);
      const solve = (fix, rest) => {
        const K = target - sum(fix, "kcal"), Pk = sum(["prot"], "kcal"), Pb = sum(["prot"], "b"), Rk = sum(rest, "kcal"), Rb = sum(rest, "b");
        const rate = Rk ? Rb / Rk : 0, gain = Pb - Pk * rate; // kolik bílkovin přibude, když se příloha vymění za maso
        const x = gain > 0 ? lim((protein - sum(fix, "b") - K * rate) / gain, 1, 1.25) : 1, y = Rk ? lim((K - x * Pk) / Rk, .6, 1.35) : 1;
        return { x: Pk ? lim((K - y * Rk) / Pk, .6, Math.max(x, 1.25)) : 1, y };
      };
      const y0 = solve(["fix"], ["pcs", "rest"]).y;
      for (const p of list) if (p.kind === "pcs" && p.was % p.f.pc === 0) p.it[1] = Math.max(1, Math.round(p.was / p.f.pc * y0)) * p.f.pc;
      const { x, y } = solve(["fix", "pcs"], ["rest"]);
      for (const p of list) if (p.kind === "prot" || p.kind === "rest") p.it[1] = Math.max(5, Math.round(p.was * (p.kind === "prot" ? x : y) / 5) * 5);
    }
  }
  const weekAvgKcal = wk => wk.days.reduce((a, d) => a + nutr(d.meals.flatMap(m => m.items)).kcal, 0) / wk.days.length;
  function portionBase() {
    if (S.portionBase) return S.portionBase;
    const w = sortedWeights(); return w.length ? w[0].kg : num(S.profile.weight);
  }
  function portionAdvice() {
    const T = targets(); if (!T) return null;
    const cur = currentWeight(), base = portionBase(), avg = weekAvgKcal(week(S.week));
    const lost5 = cur && base && base - cur >= 5;
    if (!lost5 && Math.abs(avg - T.kcal) <= 120) return null;
    return { T, lost: lost5 ? base - cur : 0, avg };
  }
  function scaleAllWeeks() {
    const T = targets(); if (!T) return;
    withUndo(`Porce upravené na ${r0(T.kcal)} kcal denně`, () => fitAllWeeks(T));
  }
  // Hotové týdny se počítají vždy znovu z původních gramů, přepíšou se jen upravené a vlastní.
  function fitAllWeeks({ kcal, b }) {
    for (const wk of [...Object.values(S.plans), ...S.customWeeks]) fitDays(wk.days, kcal, b);
    S.fitKcal = kcal; S.fitB = b;
    S.portionBase = currentWeight(); S.fitAt = todayISO();
  }
  function setCalib(adj) {
    const T = targets(adj); if (!T) return;
    withUndo(`Nový cíl ${r0(T.kcal)} kcal, porce jsou upravené`, () => { S.profile.tdeeAdj = adj; fitAllWeeks(T); });
  }

  // ---------- pomocné ----------
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const r0 = x => Math.round(x).toLocaleString("cs-CZ");
  const r1 = x => (Math.round(x * 10) / 10).toLocaleString("cs-CZ");
  const grams = g => g >= 1000 ? r1(g / 1000) + " kg" : r0(g) + " g";
  const DAY_MS = 864e5;
  const iso = d => { d = new Date(d); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const todayISO = () => iso(new Date());
  const tOf = s => new Date(s + "T12:00:00").getTime();
  const fmtDate = s => { const [y, m, d] = s.split("-"); return `${+d}. ${+m}. ${y}`; };
  const fmtMonth = t => new Date(t).toLocaleDateString("cs-CZ", { month: "long", year: "numeric" });
  const pct = (v, of) => of ? Math.max(0, Math.min(100, v / of * 100)) : 0;
  const plural = (n, one, few, many) => n === 1 ? one : n >= 2 && n <= 4 ? few : many;
  function sortedWeights() { return [...S.weights].sort((a, b) => a.date.localeCompare(b.date)); }
  // seznam potravin pro hledání (datalist)
  const dl = document.createElement("datalist"); dl.id = "foodlist";
  dl.innerHTML = FOOD_NAMES.map(n => `<option value="${esc(n)}">${esc(FOOD[n].dep)}</option>`).join("");
  document.body.appendChild(dl);

  // napíšeš "sunka" nebo "šunka" a najde se potravina (bez ohledu na diakritiku)
  const fold = x => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  function matchFood(v) {
    if (FOOD[v]) return v;
    const q = fold(v); if (!q) return null;
    const all = FOOD_NAMES.filter(n => fold(n).includes(q));
    if (all.length === 1) return all[0];
    const exact = all.find(n => fold(n) === q); if (exact) return exact;
    const starts = all.filter(n => fold(n).startsWith(q));
    return starts.length ? starts[0] : all[0] || null;
  }
  // ---------- kalendář: Týden 1 začíná v den, který si nastavíš ----------
  const mondayOf = t => t - ((new Date(t).getDay() + 6) % 7) * DAY_MS;
  const fmtDM = t => { const d = new Date(t); return `${d.getDate()}. ${d.getMonth() + 1}.`; };
  // Pauza (nemoc, dovolená): S.pauses = [{id, from, to, at}], to "" = zatím bez konce, platí do dneška.
  // Týden, ve kterém pauza zabere aspoň 4 dny, se nepočítá a po ní se zopakuje. Kratší pauza týdny neposouvá.
  const PAUSE_SKIP = 4;
  const pauseOn = k => S.pauses.find(p => p.from <= k && k <= (p.to || todayISO()));
  function skippedWeeks(start) {
    const out = new Set();
    for (const p of S.pauses) {
      const end = tOf(p.to || todayISO());
      for (let c = Math.max(0, Math.floor(Math.round((tOf(p.from) - start) / DAY_MS) / 7)); start + c * 7 * DAY_MS <= end + DAY_MS / 2; c++) {
        let n = 0; for (let i = 0; i < 7; i++) if (pauseOn(iso(start + (c * 7 + i) * DAY_MS))) n++;
        if (n >= PAUSE_SKIP) out.add(c);
      }
    }
    return [...out].sort((x, y) => x - y);
  }
  // cal = kolikátý týden v kalendáři, wk = kolikátý týden jídelníčku (bez vynechaných)
  function planInfo() {
    const ps = S.profile.planStart; if (!ps || !/^\d{4}-\d{2}-\d{2}$/.test(ps)) return null;
    const start = mondayOf(tOf(ps)), n = allWeeks().length, skip = skippedWeeks(start);
    const since = Math.round((tOf(todayISO()) - start) / DAY_MS), cal = Math.floor(since / 7);
    const wk = cal - skip.filter(x => x < cal).length;
    return { start, n, since, skip, cal, wk, cycle: since >= 0 ? Math.floor(wk / n) : 0 };
  }
  // Který týden a den jídelníčku patří k datu
  function planAt(t) {
    const P = planInfo(), s = P ? Math.round((t - P.start) / DAY_MS) : -1; if (s < 0) return null;
    const cal = Math.floor(s / 7), wk = cal - P.skip.filter(x => x < cal).length;
    return { wk, w: wk % P.n, d: s % 7, mon: t - (s % 7) * DAY_MS };
  }
  // shop = nakupuje se dopředu: vynechaný týden až na jeho opakování, týden, který už byl, na další kolo
  function dayDate(w, d, shop) {
    const P = planInfo(); if (!P) return null;
    let c = P.cycle * P.n + w; if (shop && c < P.wk) c += P.n;
    if (c === P.wk && P.since >= 0 && !(shop && P.skip.includes(P.cal))) c = P.cal; else for (const x of P.skip) if (x <= c) c++;
    return P.start + (c * 7 + d) * DAY_MS;
  }
  function isToday(w, d) { const t = dayDate(w, d); return t != null && iso(t) === todayISO(); }
  function goToday() {
    const P = planInfo(); if (!P) return false;
    if (P.since < 0) { S.week = 0; S.day = 0; return true; } // před startem ukaž první den, ne dnešní den v týdnu
    S.week = P.wk % P.n; S.day = P.since % 7; return true;
  }
  const dayKey = (w, d) => { const t = dayDate(w, d); return t != null ? iso(t) : `t${w}d${d}`; };
  const eatenCount = key => Object.values(S.eaten[key] || {}).filter(Boolean).length;
  // "Jedla jsem jinak": S.ate[den][číslo jídla] = {name, items, kcal, b}, S.ate[den].x = jídla navíc
  function entryN(e) { const r = nutr(e.items || []); r.kcal += +e.kcal || 0; r.b += +e.b || 0; return r; }
  function dayEaten(key, day) {
    const eaten = S.eaten[key] || {}, alt = S.ate[key] || {}, r = { kcal: 0, b: 0, n: 0, over: 0 };
    day.meals.forEach((m, mi) => {
      if (!eaten[mi]) return;
      const plan = nutr(m.items), real = alt[mi] ? entryN(alt[mi]) : plan;
      r.kcal += real.kcal; r.b += real.b; r.n++; r.over += real.kcal - plan.kcal;
    });
    for (const e of alt.x || []) { const n = entryN(e); r.kcal += n.kcal; r.b += n.b; r.over += n.kcal; }
    return r;
  }

  // ---------- Zpět a krátké zprávy ----------
  const toast = document.createElement("div"); toast.id = "toast"; toast.setAttribute("role", "status"); document.body.appendChild(toast);
  let toastT;
  function say(label, undoFn) {
    toast.innerHTML = `<span>${esc(label)}</span>${undoFn ? `<button type="button">Zpět</button>` : ""}`;
    toast.className = "show";
    if (undoFn) toast.querySelector("button").onclick = () => { undoFn(); toast.className = ""; clearTimeout(toastT); };
    clearTimeout(toastT); toastT = setTimeout(() => { toast.className = ""; }, undoFn ? 7000 : 3500);
  }
  // krátké konfety při úspěchu (vypnuté, když má systém omezené animace)
  function confetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true");
    const cols = ["#3f9a5c", "#e9a23b", "#e2667f", "#6b6fd6", "#4aa3df", "#f3c27a"];
    for (let i = 0; i < 70; i++) {
      const p = document.createElement("i");
      p.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${Math.random() * .35}s;animation-duration:${1.6 + Math.random() * 1.2}s;--dx:${(Math.random() - .5) * 160}px;--r:${Math.random() * 720 - 360}deg;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 8}px`;
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3200);
  }
  function withUndo(label, fn, onUndo) {
    const snap = dataOf();
    fn(); save(); render();
    say(label, () => { Object.assign(S, snap); if (onUndo) onUndo(); save(); render(); });
  }

  // ---------- vzhled a instalace ----------
  const ACCENTS = { green: ["Broskvová", "#f9b8a2"], forest: ["Zelená", "#2f7a45"], pink: ["Růžová", "#c2185b"], blue: ["Modrá", "#1f6fb2"], purple: ["Fialová", "#6a3fb5"] };
  function applyTheme() {
    const moon = S.theme === "moon"; // Fialová noc = tmavý vzhled s jinými barvami
    if (moon) document.documentElement.dataset.mood = "moon"; else delete document.documentElement.dataset.mood;
    if (S.theme === "light" || S.theme === "dark" || moon) document.documentElement.dataset.theme = moon ? "dark" : S.theme;
    else delete document.documentElement.dataset.theme;
    if (S.accent && S.accent !== "green") document.documentElement.dataset.accent = S.accent; else delete document.documentElement.dataset.accent;
    const mc = document.querySelector('meta[name="theme-color"]'); if (mc) mc.content = getComputedStyle(document.documentElement).getPropertyValue("--top-a").trim() || "#ffd6c2";
    const b = document.getElementById("themeBtn");
    if (b) b.innerHTML = { auto: "🌗 Vzhled: podle systému", light: "☀️ Vzhled: světlý", dark: "🌙 Vzhled: tmavý", moon: "💜 Vzhled: fialová noc" }[S.theme] || "";
  }
  let installEvt = null;
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  function updateInstall() {
    const b = document.getElementById("installBtn"); if (b) b.hidden = !installEvt;
    if (S.tab === "profile") renderApp();
  }
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; updateInstall(); });
  window.addEventListener("appinstalled", () => { installEvt = null; updateInstall(); });
  async function doInstall() {
    if (!installEvt) return;
    installEvt.prompt();
    try { await installEvt.userChoice; } catch (e) { /* nic */ }
    installEvt = null; updateInstall();
  }

  // ---------- přepínání ----------
  // Appka v telefonu zůstává otevřená přes noc. Nový den si musí všimnout sama, jinak by se jídla odškrtávala ke včerejšku.
  let dayShown = todayISO();
  function newDay() {
    if (todayISO() === dayShown) return false;
    dayShown = todayISO(); if (goToday()) save(true); return true;
  }
  // Rozepsaný formulář, nákup, recepty a učení se samy nepřekreslí, tam se den posune až při přepnutí záložky.
  function refreshDay() {
    if (document.visibilityState !== "visible" || $("#modal").open || ["shop", "recipes", "learn"].includes(S.tab)) return;
    if ([...document.querySelectorAll("#view input:not([type=checkbox]), #view textarea")].some(x => x.value !== x.defaultValue)) return;
    if (newDay()) render();
  }
  const REC_STEP = 30; let recLimit = REC_STEP, spOpen = false;
  function setTab(t, open) {
    recLimit = REC_STEP; gymOpen = !!open; newDay(); S.tab = t; save(true);
    document.querySelectorAll(".tabs button[data-tab]").forEach(b => b.classList.toggle("active", b.dataset.tab === t));
    render();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tabs button[data-tab]").forEach(b => b.addEventListener("click", () => setTab(b.dataset.tab)));
  const weekSel = $("#weekSel");
  weekSel.addEventListener("change", () => { S.week = +weekSel.value; save(true); render(); });

  function render() {
    const W = allWeeks();
    if (S.week >= W.length) S.week = 0;
    weekSel.innerHTML = W.map((w, i) => {
      const shop = S.tab === "shop", a = dayDate(i, 0, shop), b = dayDate(i, 6, shop);
      return `<option value="${i}">${esc(week(i).name)}${a != null ? ` (${fmtDM(a)}–${fmtDM(b)})` : ""}</option>`;
    }).join("");
    weekSel.value = S.week;
    weekSel.hidden = S.tab !== "shop" && (S.tab !== "plan" || S.planView === "month"); // v měsíci jsou všechny týdny pod sebou
    const titles = { plan: "Jídelníček", shop: MOBILE ? "Nákup" : "Nákupní seznam", weight: "Můj postup", recipes: "Recepty", gym: "Fitko", learn: "Vzdělávání", profile: MOBILE ? "Profil" : "Profil a ukládání" };
    if (!titles[S.tab]) S.tab = "plan";
    $("#title").textContent = titles[S.tab];
    document.body.dataset.tab = S.tab;
    ({ plan: renderPlan, shop: renderShop, weight: renderWeight, recipes: renderRecipes, gym: renderGym, learn: renderLearn, profile: renderProfile })[S.tab]();
    checkBadges();
  }

  // ---------- jídelníček ----------
  function macro(label, v, target, unit) {
    return `<div class="macro"><div class="ml">${label}</div><div class="mv">${r0(v)}<span>${target ? " / " + r0(target) : ""} ${unit}</span></div>
      <div class="mbar"><i style="width:${pct(v, target || v || 1)}%"></i></div></div>`;
  }
  function ring(v, of) {
    const R = 46, C = 2 * Math.PI * R, p = of ? Math.min(1, v / of) : 0, over = of && v > of + 50;
    return `<div class="ring${over ? " over" : ""}" role="img" aria-label="Snědeno ${r0(v)} z ${r0(of)} kcal">
      <svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="${R}" class="rt"/><circle cx="55" cy="55" r="${R}" class="rv" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}"/></svg>
      <div class="rc"><b>${r0(v)}</b><span>z ${r0(of)} kcal</span></div></div>`;
  }
  function dayStatus(k, T) { if (!T) return ""; const d = k - T.kcal; return Math.abs(d) <= 100 ? "st-ok" : d > 0 ? "st-over" : "st-under"; }
  function portionBanner() {
    const A = portionAdvice(); if (!A) return "";
    const msg = A.lost ? `Zhubla jsi ${r1(A.lost)} kg od posledního nastavení porcí. 🎉 Tvůj nový cíl je <b>${r0(A.T.kcal)} kcal</b> denně, jídelníček má v průměru ${r0(A.avg)} kcal.`
      : `Jídelníček má v průměru ${r0(A.avg)} kcal, tvůj cíl je <b>${r0(A.T.kcal)} kcal</b>.`;
    return `<div class="card notice portion"><span>${msg} Gramy masa, příloh a sýrů upravím, zeleninu a ovoce nechám.</span><button class="btn" data-scale>Upravit porce</button></div>`;
  }
  const husG = g => g5(g * husK()); // porce manžela
  // Jogurt, skyr, tvaroh a cottage stačí jednou denně ke snídani nebo svačině.
  const isMilk = items => (items || []).some(([n, g]) => g >= 40 && /skyr|jogurt|tvaroh|cottage|kefír/i.test(n)); // 40 g, protože úprava porcí může přidat čtvrtinu
  // Co se bez manžela chystá na dva dny. Toasty, vajíčka na pánvi a svačiny se dělají čerstvé.
  const PREP_AHEAD = /kaše|lívance|pomazánk|pohár|pudink|natvrdo/i;
  const isMain = m => /Oběd|Večeře/.test(m.meal);
  function cookInfo(wk, di) {
    const day = wk.days[di], prev = wk.days[di - 1], next = wk.days[di + 1], k = husK();
    const cook = [], box = [];
    day.meals.forEach((m, mi) => {
      const same = d => d && d.meals[mi] && d.meals[mi].dish === m.dish;
      const main = isMain(m);
      if (!main && !PREP_AHEAD.test(m.dish)) return;
      if (same(prev)) { box.push(m); return; }
      const days = same(next) ? 2 : 1;
      if (days === 2 || main) cook.push({ m, days, people: isHus(m) && k ? 2 : 1, mult: (1 + (isHus(m) ? k : 0)) * days });
    });
    return { cook, box };
  }
  function cookCard(wk) {
    const { cook, box } = cookInfo(wk, S.day);
    if (!cook.length && !box.length) return "";
    return `<div class="card cook"><h2>${isToday(S.week, S.day) ? "Dnes" : "Tenhle den"} v kuchyni</h2>
      ${cook.map(c => `<details class="cookrow"><summary><span class="ci">🍳</span><span><b>${esc(c.m.dish)}</b><br><span class="small muted">${esc(c.m.meal)} · ${c.days === 2 ? "uvař na 2 dny" : "uvař na dnes"}${c.people === 2 ? " · pro vás dva" : ""}</span></span></summary>
        <div class="small"><div class="muted" style="margin:4px 0">Celkem uvař:</div>${c.m.items.filter(i => i[0] && i[1]).map(([n, g]) => `<div class="row between"><span>${esc(n)}</span><b>${grams(g * c.mult)}</b></div>`).join("")}</div></details>`).join("")}
      ${box.map(m => `<div class="cookrow plain"><span class="ci">📦</span><span><b>${esc(m.dish)}</b><br><span class="small muted">${esc(m.meal)} · ${isMain(m) ? "z krabičky, jen ohřát" : "připravené ze včerejška"}</span></span></div>`).join("")}
    </div>`;
  }
  // Co udělat dnes večer, ať je zítra snídaně i vaření bez hledání
  function prepList(w, di) {
    const last = di === 6, wk = week(last ? (w + 1) % allWeeks().length : w), d = last ? 0 : di + 1;
    const { cook, box } = cookInfo(wk, d), meals = wk.days[d].meals, out = [];
    const br = meals[0], tip = br && !box.includes(br) && noteOf(br).split(/(?<=\.)\s+/).find(s => /večer/i.test(s));
    if (tip) out.push(["🥣", "Snídaně", tip]);
    const meat = {};
    cook.forEach(c => c.m.items.forEach(([n, g]) => { if (/\(syrov|^(Treska|Krevety)/.test(n)) meat[n] = (meat[n] || 0) + g * c.mult; }));
    const t0 = dayDate(w, di), bags = S.meat[meatKey(t0 == null ? null : t0 + DAY_MS, last ? (w + 1) % allWeeks().length : w)] ? meatBags(wk).filter(b => b.days.includes(d)) : [];
    if (bags.length) { if (d) out.push(["🧊", "Z mrazáku do lednice", `sáček ${bags.map(b => `„${b.m.dish}“ (${b.name}, ${grams(b.g)})`).join(" a ")}. Přes noc rozmrzne.`]); }
    else if (Object.keys(meat).length) out.push(["🧊", "Maso na zítra", `${Object.keys(meat).map(n => `${searchName(n).toLowerCase()} ${grams(g5(meat[n]))}`).join(", ")}. Jestli je v mrazáku, dej ho teď rozmrazit do lednice.`]);
    if (!d && !S.meat[meatKey(t0 == null ? null : t0 + DAY_MS, last ? (w + 1) % allWeeks().length : w)]) {
      const later = [...new Set(wk.days.slice(2).flatMap(x => x.meals.flatMap(m => m.items)).filter(([n, g]) => g > 0 && /\(syrov/.test(n)).map(([n]) => searchName(n).toLowerCase()))];
      if (later.length) out.push(["❄️", "Maso na středu až neděli", `${later.join(", ")}. Co je ještě čerstvé, dej dnes nejpozději do mrazáku, po porcích na jeden den. Rozmrazené maso znovu nemraz.`]);
    }
    const lunch = !bags.length && cook.find(c => c.m === meals[2]);
    if (lunch && /^Uvař už/.test(lunch.m.note || "")) out.push(["🍳", "Oběd", `${lunch.m.dish}. Když ráno nestíháš, uvař ho už dnes.`]);
    // Oběd na pozítří se dá uvařit už zítra večer, jenže to maso musí být rozmrzlé. Ze sáčků (🧊 Maso na týden) se vaří až v den jídla.
    const over = di >= 5, w2 = over ? (w + 1) % allWeeks().length : w, wk2 = week(w2), d2 = (di + 2) % 7, l2 = wk2.days[d2].meals[2];
    if (di >= 0 && !S.meat[meatKey(t0 == null ? null : t0 + 2 * DAY_MS, w2)] && l2 && /^Uvař už/.test(l2.note || "")) {
      const c2 = cookInfo(wk2, d2).cook.find(c => c.m === l2), raw = c2 ? l2.items.filter(([n, g]) => g > 0 && /\(syrov|^(Treska|Krevety)/.test(n)) : [];
      if (raw.length) out.push(["🧊", "Maso na pozítří", `${raw.map(([n, g]) => `${searchName(n).toLowerCase()} ${grams(g5(g * c2.mult))}`).join(", ")}. Jestli chceš oběd uvařit už zítra večer, dej ho z mrazáku do lednice teď. Když ho uvaříš až v den jídla, stačí to zítra.`]);
    }
    const bx = box.filter(m => meals.indexOf(m) === 2 || meals.indexOf(m) === 4);
    if (bx.length) out.push(["📦", "Do krabiček", `${bx.map(m => m.dish).join(" a ")}. Do lednice nejpozději do hodiny po uvaření.`]);
    return out;
  }
  function prepCard() {
    const P = planInfo(), first = P && P.since < 0 && P.since >= -3 && !S.week && !S.day; // příprava na úplně první den
    const list = prepList(S.week, first ? -1 : S.day); if (!list.length) return "";
    const now = first ? P.since === -1 : isToday(S.week, S.day) && new Date().getHours() >= 16;
    return `<details class="card prep" id="prepCard"${now ? " open" : ""}><summary>🌙 ${first ? (P.since === -1 ? "Dnes připrav na první den" : `V neděli ${fmtDM(P.start - DAY_MS)} připrav na první den`) : `${isToday(S.week, S.day) ? "Dnes večer" : "Večer"} připrav na zítra`} <span class="small muted">(${list.length})</span></summary>
      <ul>${list.map(([i, t, x]) => `<li><span aria-hidden="true">${i}</span><span><b>${esc(t)}:</b> ${esc(x)}</span></li>`).join("")}</ul></details>`;
  }
  // ---------- vitamíny a doplňky podle jídelníčku a tréninku ----------
  const winterD = () => { const mo = +todayISO().slice(5, 7); return mo >= 10 || mo <= 3; };
  function vitTile(key) {
    const P = planInfo(); if (!P || P.since < 0 || !isToday(S.week, S.day) || !winterD() || S.profile.vitD === false) return "";
    const on = S.sup[key] === 1;
    return `<button type="button" class="tile vit-tile" data-vitd aria-pressed="${on}"><span class="ti">☀️</span><span><b>Vitamin D</b><small>${on ? "✓ vzala jsem" : "vzít k jídlu"}</small></span></button>`;
  }
  const FATTY = /losos|makrel|sardin|sleď|pstruh/i, DAIRY = /mléko|skyr|jogurt|tvaroh|cottage|sýr|eidam|mozzarel|parmaz|žervé|kefír/i, MAGN = /ořech|mandl|kešu|vločk|celozrn|špenát|fazol|čočk|cizrn|semín|banán|brambor|kakao/i;
  function supWeek() {
    const A = planAt(tOf(todayISO())), W = A ? week(A.w, A.mon) : week(S.week), ds = W.days.filter(d => d.meals.length), n = ds.length || 1;
    const hit = (d, re) => d.meals.filter(m => m.items.some(([f, g]) => g > 0 && re.test(f))).length, all = re => ds.reduce((a, d) => a + hit(d, re), 0);
    return { name: W.name, b: Math.round(ds.reduce((a, d) => a + nutr(d.meals.flatMap(m => m.items)).b, 0) / n), fish: all(FATTY), dairy: all(DAIRY) / n, mg: ds.filter(d => hit(d, MAGN)).length, n };
  }
  function showSup() {
    const w = supWeek(), T = targets(), t = todayISO(), winter = winterD(), wd = (new Date(tOf(t)).getDay() + 6) % 7, miss = T ? T.b - w.b : 0;
    const gymT = !beforePlan() && [...gymDayList(), ...trainerDayList(), ...dayList("homeDays")].includes(wd), YES = ["ok", "✓ Ano"], MAY = ["mid", "Když chceš"], NO = ["", "Nepotřebuješ"];
    const rows = [
      ["☀️", "Vitamin D", winter ? YES : ["", "Teď ne"], `${winter ? "<b>Tenhle má v zimě smysl.</b>" : "<b>Od dubna do září ho většině lidí vyrobí slunce.</b> Vrať se k němu v říjnu."} Od října do března stačí <b>10 až 15 µg denně (400 až 600 IU)</b>, nejlépe k jídlu s trochou tuku. Vyšší dávku ber jen podle krevního testu. Nad 100 µg (4 000 IU) denně nechoď nikdy sama od sebe.`],
      ["🥛", "Protein v prášku", T && miss > 10 ? MAY : NO, T ? `V jídelníčku máš průměrně <b>${w.b} g bílkovin denně</b>, tvůj cíl je ${T.b} g. ${miss > 10 ? `Chybí asi ${miss} g. Doplní to větší porce masa, vajec nebo sýra, nebo jedna odměrka proteinu (kolem 20 g bílkovin a 120 kcal). Kalorie započítej.` : "Prášek tedy nepotřebuješ. Hodí se jen jako náhrada, když nestihneš jídlo. Jedna odměrka má kolem 20 g bílkovin a 120 kcal, dej ji místo svačiny, ne navíc."} Nemusí být hned po tréninku, rozhoduje celý den.` : "Vyplň Profil a appka spočítá, jestli ti bílkoviny nechybí."],
      ["💧", "Elektrolyty", NO, `Na chůzi, fitko i běh do hodiny stačí <b>voda</b>, k tomu asi půl litru během tréninku a po něm. Sůl doplníš normálním jídlem. Hodí se až při cvičení delším než hodinu až hodinu a půl, ve velkém horku, nebo když zvracíš či máš průjem. Vybírej bez cukru, sportovní nápoje mají kalorie.`],
      ["🌙", "Hořčík", MAY, `Jídla, ve kterých hořčík bývá, máš v plánu <b>${w.mg} ${plural(w.mg, "den", "dny", "dní")} ze ${w.n}</b>: vločky, ořechy, luštěniny, celozrnné pečivo, špenát, brambory. Nejdřív zkus ty. Když chceš doplněk, ber <b>nejvýš 250 mg denně</b>, večer po jídle. Citrát bývá snesitelnější než oxid. Víc může způsobit průjem. Na křeče a svalovou bolest po cvičení nemusí zabrat.`],
      ["🐟", "Omega 3", w.fish ? NO : MAY, w.fish ? `V plánu máš tučnou rybu <b>${w.fish}× za týden</b>. To je dobrý základ, kapsle nepotřebuješ.` : `Tenhle týden nemáš v plánu žádnou tučnou rybu. Nejlepší je dát jednou týdně lososa, makrelu nebo sardinky. Když ryby nejíš, stačí kapsle s <b>250 mg EPA a DHA denně</b>.`],
      ["🏋️", "Kreatin", ["", "Zatím ne"], `Pomáhá k síle při posilování, ale není nutný. <b>Zadrží trochu vody, takže váha může o kilo povyskočit</b> a na začátku hubnutí by tě to jen mátlo. Kdybys ho chtěla po pár měsících zkusit: 3 g denně, každý den, čas je jedno. Při potížích s ledvinami jen po dohodě s lékařem.`],
      ["🦴", "Vápník", NO, `Mléko, sýr nebo jogurt máš v plánu průměrně <b>${r1(w.dairy)}× denně</b>. ${w.dairy >= 2 ? "To je v pořádku." : "Přidej sýr, mléko, mák nebo minerálku s vápníkem. Teprve když to nejde, řeš tablety."}`],
      ["🩸", "Železo", ["bad", "Jen po testu"], `Silná menstruace nebo velká únava jsou důvod nechat si zkontrolovat krev, hlavně ferritin. <b>Bez testu železo neber</b>, přebytek škodí.`],
      ["💊", "Multivitamin", NO, `Jíš pestře, takže ho nepotřebuješ. Když máš horší týdny, obyčejný s dávkou do 100 % denní potřeby nevadí. Pozor, ať pak nebereš vitamin D nebo hořčík dvakrát.`],
      ["🚫", "Spalovače, BCAA, detoxy", ["bad", "Neutrácej"], `Hubnutí nezrychlí. Spalovače mívají hodně kofeinu, můžou zvednout tlak a zhoršit spánek. BCAA už máš v běžných bílkovinách.`]
    ];
    $("#modalBody").innerHTML = `<div id="sup"><h2 tabindex="-1">💊 Vitamíny a doplňky</h2>
      <p class="small"><b>Krátce:</b> ${winter ? "v zimě vitamin D. Zbytek zvládne jídlo." : "teď nic povinného. Zvládne to jídlo a slunce."} Spočítáno z jídelníčku ${esc(w.name)}. Klepni na řádek.</p>
      <p class="note">${gymT ? `🏋️ <b>Dnes cvičíš:</b> před tréninkem sklenice vody, a když máš hlad, třeba banán. Po něm normální jídlo s bílkovinami z plánu. Nic dalšího není potřeba.` : `😌 <b>Dnes necvičíš:</b> jen jídlo podle plánu a voda. Doplňky se podle tréninku nemění.`}</p>
      ${rows.map(([i, n, [c, l], x]) => `<details><summary><span aria-hidden="true">${i}</span><b>${n}</b><span class="pill ${c}">${l}</span></summary><p class="small">${x}</p></details>`).join("")}
      <label class="row small" style="margin-top:12px;min-height:44px"><input type="checkbox" data-vitset${S.profile.vitD === false ? "" : " checked"}> <span>V zimě mi vitamin D připomínej na hlavní stránce</span></label>
      <p class="small" style="margin-top:14px">⚠️ <b>Nejdřív se zeptej lékaře nebo lékárníka</b>, když bereš léky (hlavně na štítnou žlázu, ředění krve nebo antibiotika), máš nemocné ledviny, nebo jsi těhotná či miminko plánuješ. Hořčík, vápník a železo se s některými léky nesmí brát ve stejnou chvíli.</p>
      <p class="small muted">Dávky podle: <a href="https://www.nhs.uk/conditions/vitamins-and-minerals/vitamin-d/" target="_blank" rel="noopener">NHS, vitamin D</a>, <a href="https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values" target="_blank" rel="noopener">EFSA, doporučené dávky</a>, <a href="https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/" target="_blank" rel="noopener">NIH, doplňky a sport</a>.</p></div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#sup h2").focus({ preventScroll: true });
  }
  $("#modal").addEventListener("change", e => { if (e.target.dataset.vitset == null) return; S.profile.vitD = e.target.checked; save(); render(); });
  $("#view").addEventListener("click", e => {
    if (e.target.closest("[data-sup]")) return showSup();
    if (e.target.closest("[data-vitd]")) { const k = todayISO(); S.sup[k] = S.sup[k] === 1 ? 0 : 1; save(); render(); return $(".vit-tile").focus({ preventScroll: true }); }
    if (e.target.closest("[data-hometile]")) { homeKey = homeTip().h.id; gymSel = "D"; setTab("gym", true); return $("#todayGym").scrollIntoView({ block: "start" }); }
    if (e.target.closest("[data-runtile]")) { if (curRun()) return openRun(); setTab("gym"); $("#run details").open = true; return $("#run").scrollIntoView({ block: "start" }); }
  });
  // Dlaždice na dnešek: cvičení doma a běh
  function homeTile(key) {
    const P = planInfo(); if (!P || P.since < 0 || !isToday(S.week, S.day) || pauseOn(key) || !dayList("homeDays").includes(S.day)) return "";
    const done = S.workouts.some(w => w.date === key && w.plan === "D"), h = homeTip().h;
    return `<button type="button" class="tile home-tile" data-hometile><span class="ti">🏠</span><span><b>Cvičení doma</b><small>${done ? "✓ dnes splněno" : `${esc(h.name)} · ${h.min} min`}</small></span></button>`;
  }
  function runTile(key) {
    const P = planInfo(); if (!P || P.since < 0 || !isToday(S.week, S.day) || pauseOn(key)) return "";
    const did = S.walks.some(w => w.kind === "beh" && w.date === key), day = runsNow() && (runDays() || []).includes(S.day);
    if (!did && !day && !curRun()) return "";
    return `<button type="button" class="tile run-tile" data-runtile><span class="ti">🏃</span><span><b>Běh</b><small>${curRun() ? "▶ pokračovat" : did ? "✓ dnes splněno" : `krok ${runNext()} · asi ${Math.round(runTotal(runNext()) / 60)} min`}</small></span></button>`;
  }
  function waterCard() {
    const k = todayISO(), n = S.water[k] || 0;
    return `<div class="card water"><div class="row between"><h2 style="margin:0">💧 Voda dnes</h2><span class="small muted">${n} / ${WATER_GOAL} sklenic · ${r1(n * 0.25)} l</span></div>
      <div class="glasses">${Array.from({ length: Math.max(WATER_GOAL, n) }, (_, i) => `<button class="glass${i < n ? " full" : ""}" data-water="${i + 1}" aria-label="${i + 1}. sklenice">🥛</button>`).join("")}
      <button class="step" data-water="${n + 1}" aria-label="Přidat sklenici">+</button></div></div>`;
  }
  const mealKind = n => /^Snídaně/.test(n) ? "mk-snid" : /^Svačina/.test(n) ? "mk-svac" : /^Oběd/.test(n) ? "mk-obed" : /^Večeře/.test(n) ? "mk-vec" : "mk-svac";
  const MEAL_ICON = { "mk-snid": "🌅", "mk-svac": "🍎", "mk-obed": "🍲", "mk-vec": "🌙" };
  // ---------- chutnalo nám? ----------
  const votes = who => who === "hus" ? S.favHus : S.fav;
  // Druhý hlas platí jen u jídel, která spolu jedí
  const noGood = (dish, meal) => S.fav[dish] === -1 || S.favHus[dish] === -1 && husSlot(meal);
  function setVote(who, dish, v) {
    const o = votes(who); if (o[dish] === v) delete o[dish]; else o[dish] = v;
    save(); return o[dish] === -1;
  }
  const voteRow = (dish, who, attr) => { const v = votes(who)[dish], n = who === "hus" ? hus() : me(), b = (x, i, t) => `<button type="button" class="chip${v === x ? x > 0 ? " on" : " on bad" : ""}" ${attr} data-who="${who}" data-v="${x}" data-dish="${esc(dish)}" aria-pressed="${v === x}" aria-label="${n}: ${t}">${i}</button>`;
    return `<span class="vote"><span>${Cap(n)}</span>${b(1, "❤️", "chutná")}${b(-1, "👎", "nechutná")}</span>`; };
  function rateBox(m, open) {
    const both = isHus(m), done = S.fav[m.dish] && (!both || S.favHus[m.dish]);
    if (!open && (done || !isToday(S.week, S.day))) return "";
    return `<div class="rate" role="group" aria-label="Chutnalo?"><b class="small">Chutnalo?</b>${voteRow(m.dish, "me", "data-vote")}${both ? voteRow(m.dish, "hus", "data-vote") : ""}</div>`;
  }
  // Dny, kterých se výměna týká: Po a Út, St a Čt, Pá a So jedí stejně. Co už bylo nebo je snědené, zůstane.
  function pairOf(d, mi) {
    const W = week(S.week), d2 = d === 6 ? -1 : d ^ 1, t2 = d2 >= 0 ? dayDate(S.week, d2) : null;
    const same = d2 >= 0 && W.days[d2].meals[mi] && W.days[d2].meals[mi].dish === W.days[d].meals[mi].dish;
    return same && !(t2 != null && t2 < tOf(todayISO())) && !(S.eaten[dayKey(S.week, d2)] || {})[mi] ? [d, d2].sort() : [d];
  }
  const canSwap = m => noGood(m.dish, m.meal) && !(dayDate(S.week, S.day) < tOf(todayISO()) && dayDate(S.week, S.day) != null);
  function swapDisliked(mi) {
    const W = week(S.week), day = W.days[S.day], m = day.meals[mi], cat = recCat(m.meal), gm = monthOf(weekStart(S.week));
    const inWeek = new Set(W.days.flatMap(d => d.meals.map(x => x.dish)));
    const milk = cat !== "Oběd / večeře" && day.meals.some((x, i) => i !== mi && !isMain(x) && isMilk(x.items));
    let pool = catalog().filter(e => e.meal === cat && e.items.length && !airHidden(e) && !noGood(e.dish, m.meal) && !inWeek.has(e.dish));
    if (milk) pool = pool.filter(e => !isMilk(e.items));
    const e = pickDish(pool, gm); if (!e) return say("Žádné jiné jídlo teď nemám. Přidej si vlastní recept.");
    const K = nutr(m.items).kcal, days = pairOf(S.day, mi);
    putDish(e, days, mi, K);
  }
  function putDish(e, days, mi, K) {
    const sv = /sous-vide/i.test(e.dish) && svOf(e.dish, e.items), two = days.length > 1;
    const first = sv && sv.long ? `${two ? "Uvař už na oba dny" : "Uvař už den předem"}. ${mi === 4 ? "Maso dej vařit den předem večer. " : ""}${two ? "Každou porci dej do vlastního sáčku, zítřejší pak na 30 minut do vody s ledem a do lednice." : ""}`.trim()
      : two ? "Vař dvojnásobek (pro 2 dny), půlku dej do krabiček." : sv ? "Dnes se vaří jen na dnešek." : "";
    withUndo(`Vyměněno${days.length > 1 ? " na oba dny" : ""}: ${e.dish}. Nákup je přepočítaný.`, () => {
      const wk = editableWeek(S.week).days;
      days.forEach((d, j) => {
        const x = wk[d].meals[mi]; x.dish = e.dish; x.items = JSON.parse(JSON.stringify(e.items));
        x.note = isMain(x) ? j ? "Ze včerejška, stačí ohřát." : first : "";
        fitDays([{ meals: [x] }], K);
      });
    });
  }
  // ---------- jiné maso než kuřecí: u každého kuřecího jídla v týdnu nabídne hovězí, vepřové, kachní, krůtí nebo rybu ----------
  const MEATS = [["🥩", "Hovězí", /^Hovězí/], ["🐖", "Vepřové", /^Vepřov/], ["🦆", "Kachní", /^Kachní/], ["🦃", "Krůtí", /^Krůtí prsa/], ["🐟", "Ryba", /^(Losos|Treska|Tuňák|Krevety)/]];
  let othTurn = 0;
  function chickenMeals() {
    const W = week(S.week), out = [];
    W.days.forEach((d, di) => [2, 4].forEach(mi => {
      const m = d.meals[mi], t = dayDate(S.week, di); if (!m || !m.items.some(([n, g]) => g > 0 && /^Kuřecí (prsa|stehna)/.test(n)) || t != null && t < tOf(todayISO()) || (S.eaten[dayKey(S.week, di)] || {})[mi]) return;
      if (!out.some(o => o.mi === mi && o.days.includes(di))) out.push({ m, mi, days: pairOf(di, mi) });
    }));
    return out;
  }
  function otherMeat(o, k) {
    const used = new Set(week(S.week).days.flatMap(d => d.meals.map(x => x.dish)));
    return MEATS.map(([i, n, re]) => {
      const l = catalog().filter(e => e.meal === "Oběd / večeře" && !used.has(e.dish) && !airHidden(e) && !noGood(e.dish, o.m.meal) && e.items.some(([f, g]) => g >= 80 && re.test(f)) && !(o.days.length > 1 && /steak|kachní|sous-vide (losos|tresk)/i.test(e.dish))) // růžové maso a ryba se na druhý den ohřívá špatně
        .sort((a, b) => (S.fav[b.dish] === 1) - (S.fav[a.dish] === 1) || /sous-vide/i.test(b.dish) - /sous-vide/i.test(a.dish) || a.dish.localeCompare(b.dish, "cs"));
      return l.length && { i, n, e: l[(othTurn + k) % l.length] };
    }).filter(Boolean);
  }
  let othList = [];
  function showOther() {
    othList = chickenMeals().map((o, k) => ({ o, l: otherMeat(o, k) }));
    $("#modalBody").innerHTML = `<div id="other"><h2 tabindex="-1">🥩 Jiné maso než kuřecí</h2><p class="small">${esc(week(S.week).name)}. Klepni na jídlo, které chceš místo kuřecího. Porce i nákup se přepočítají samy a jde to vrátit.</p>
      ${othList.length ? othList.map(({ o, l }, a) => `<div class="oth"><b>${o.days.map(d => DAY_SHORT[d]).join(" + ")}, ${esc(o.m.meal.toLowerCase())}:</b> ${esc(o.m.dish)}<div class="quickx" style="margin-top:8px">${l.map((x, b) => `<button type="button" class="chip" data-oth="${a}.${b}">${x.i} ${esc(x.e.dish)}</button>`).join("")}</div></div>`).join("") + `<button type="button" class="btn sec wide" data-othmore>🔄 Ukázat jiná jídla</button><p class="small muted">Hovězí a kachna bývají dražší než kuřecí. Stačí jedno takové jídlo týdně.</p>` : `<p>V tomhle týdnu už žádné kuřecí jídlo k výměně není.</p>`}</div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#other h2").focus({ preventScroll: true });
  }
  $("#view").addEventListener("click", e => { if (e.target.closest("[data-other]")) { othTurn = 0; showOther(); } });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-oth], [data-othmore]"); if (!b) return;
    if (b.dataset.othmore != null) { othTurn++; showOther(); return $("[data-othmore]").focus({ preventScroll: true }); }
    const [i, j] = b.dataset.oth.split("."), { o, l } = othList[i]; $("#modal").close(); putDish(l[j].e, o.days, o.mi, nutr(o.m.items).kcal);
  });
  // Náhodný výběr: přednost má, co chutná, co je v akci a v sezóně
  function pickDish(pool, gm) {
    if (!pool.length) return null;
    const sl = saleList();
    const wts = pool.map(e => (S.fav[e.dish] === 1 ? 4 : e.isMine ? 3 : 1) * (S.favHus[e.dish] === 1 && husSlot(e.meal) ? 2 : 1) * (sl.length && e.items.some(([n]) => sl.includes(n)) ? 3 : 1) * (inSeason(e.items, gm) ? 2 : outSeason(e.items, gm) ? .3 : 1));
    let r = Math.random() * wts.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= wts[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  // ---------- sváteční jídlo o víkendu: jedno týdně, zbytek dne se zmenší. Původní den je v day.treat a po 14 dnech se vrátí sám. ----------
  const TREATS = window.TREATS, treatOf = w => { const p = S.plans[planKey(w)]; const i = p && p.days ? p.days.findIndex(d => d.treat) : -1; return i < 0 ? null : { i, t: p.days[i].treat }; };
  const treatFree = mi => !(S.eaten[dayKey(S.week, S.day)] || {})[mi] && !(S.ate[dayKey(S.week, S.day)] || {})[mi];
  function treatTile(key) {
    if (S.week >= BUILTIN || S.day < 5 || !okDate(key) || key < todayISO() || pauseOn(key)) return "";
    const x = treatOf(S.week), here = x && x.i === S.day;
    if (!here && ![2, 4].some(treatFree)) return "";
    return `<button class="tile" data-treat><span class="ti">🎉</span><span><b>Sváteční jídlo</b><small>${here ? "vybrané ✓" : x ? `máš v ${["", "", "", "", "", "sobotu", "neděli"][x.i]}` : "vybrat"}</small></span></button>`;
  }
  let treatMi = 2;
  function showTreat() {
    const x = treatOf(S.week), here = x && x.i === S.day, day = week(S.week).days[S.day], slots = [2, 4].filter(treatFree); if (here && x.t.mi != null) treatMi = x.t.mi; else if (!slots.includes(treatMi)) treatMi = slots[0];
    $("#modalBody").innerHTML = `<div id="treat"><h2 tabindex="-1">🎉 Sváteční jídlo, ${esc(day.day.toLowerCase())}</h2>
      ${here ? `<p>Vybrané je <b>${esc(x.t.dish)}</b>.</p><button type="button" class="btn sec wide" data-treatoff>Vrátit původní den</button>`
      : `<p class="small">Vyber jedno jídlo za týden. Ostatní jídla v ten den trochu zmenším a nákup přepočítám.${x ? " Dosavadní výběr se tím zruší." : ""}</p>
      <div class="seg" role="group" aria-label="Které jídlo">${slots.map(mi => `<button type="button" data-treatmi="${mi}" class="${mi === treatMi ? "on" : ""}" aria-pressed="${mi === treatMi}">${mi === 2 ? "Oběd" : "Večeře"}</button>`).join("")}</div>
      <p class="small muted" style="margin:8px 0">Místo: ${esc(day.meals[treatMi].dish)}</p>
      <div class="treats">${TREATS.map((t, i) => { const n = nutr(t.items); return `<button type="button" class="card" data-treatset="${i}"><span class="ti">${t.icon}</span><span><b>${esc(t.dish)}</b><br><span class="small muted">${r0(n.kcal)} kcal · ${r0(n.b)} g bílk.</span></span></button>`; }).join("")}</div>
      <p class="small muted">Máš chuť na něco jiného? Zapiš to až po jídle u oběda nebo večeře: ⋯ Víc → Jedla jsem jinak.</p>`}</div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#treat h2").focus({ preventScroll: true });
  }
  function treatBack(days, i) {
    const x = days[i].treat; days[i].meals = x.meals; delete days[i].treat;
    if (x.prev && days[i - 1] && days[i - 1].meals[x.mi]) days[i - 1].meals[x.mi].note = x.prev;
  }
  function setTreat(t, mi) {
    const T = targets(), key = dayKey(S.week, S.day); let over = 0;
    withUndo(`${t.dish} je v plánu, nákup je přepočítaný`, () => {
      const days = editableWeek(S.week).days, old = days.findIndex(d => d.treat); if (old >= 0) treatBack(days, old);
      const d = days[S.day], goal = T ? T.kcal : nutr(d.meals.flatMap(m => m.items)).kcal, yest = S.day === 5 && days[4].meals[mi], pair = yest && yest.dish === d.meals[mi].dish;
      const save0 = { mi, dish: t.dish, date: key, meals: JSON.parse(JSON.stringify(d.meals)) };
      if (pair) { save0.prev = yest.note || ""; yest.note = "Dnes se vaří jen na dnešek."; }
      d.meals[mi].dish = t.dish; d.meals[mi].items = JSON.parse(JSON.stringify(t.items)); d.meals[mi].note = "Sváteční jídlo. Sněz ho v klidu a s chutí.";
      const rest = d.meals.filter((_, i) => i !== mi && treatFree(i)), fix = d.meals.filter(m => !rest.includes(m)), sum = l => nutr(l.flatMap(m => m.items)).kcal;
      if (rest.length) fitDays([{ meals: rest }], Math.max(sum(rest) * .65, Math.min(sum(rest), goal - sum(fix))));
      d.treat = save0; over = sum(d.meals) - goal;
    });
    if (over > 100) say(`Den vyjde asi o ${r0(over)} kcal víc. To je v pořádku, další den nic nedoháněj.`);
  }
  $("#view").addEventListener("click", e => { if (e.target.closest("[data-treat]")) showTreat(); });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-treatmi], [data-treatset], [data-treatoff]"); if (!b) return; const d = b.dataset;
    if (d.treatmi) { treatMi = +d.treatmi; return showTreat(); }
    $("#modal").close();
    if (d.treatset) return setTreat(TREATS[+d.treatset], treatMi);
    withUndo("Původní den je zpátky, nákup je přepočítaný", () => { const days = editableWeek(S.week).days, i = days.findIndex(x => x.treat); if (i >= 0) treatBack(days, i); });
  });
  let openTile = null;
  let quickOpen = false;
  $("#view").addEventListener("toggle", e => { if (e.target.id === "quickBox") quickOpen = e.target.open; }, true);
  const moreMeals = new Set(), shownMeals = new Set(); // rozbalená tlačítka a celá jídla na hlavní stránce
  const openMeals = new Set(); // rozbalená jídla: "den|číslo jídla"
  const mealId = mi => `${dayKey(S.week, S.day)}|${mi}`;
  function renderPlan() {
    const T = targets();
    const wk = week(S.week);
    const P = planInfo();
    let h = `<div class="viewbar planbar">
      <div class="seg" role="group" aria-label="Zobrazení"><button data-pv="day" class="${!["week", "month"].includes(S.planView) ? "on" : ""}">Den</button><button data-pv="week" class="${S.planView === "week" ? "on" : ""}">Celý týden</button><button data-pv="month" class="${S.planView === "month" ? "on" : ""}">Měsíc</button></div>
      ${P && P.since >= 0 && (S.planView === "month" || !isToday(S.week, S.day)) ? `<button class="chip" data-today>📅 Dnes</button>` : ""}
      ${S.planView === "week" ? `<button class="chip" data-print>🖨️ Vytisknout</button>` : S.planView === "month" ? `<button class="chip" data-monthprint>🖨️ Vytisknout</button>` : ""}
      <button class="chip" data-out>🍴 Jím venku</button>
      <button class="chip" data-hungry>😮 Mám hlad</button>
      <details class="moreacts"><summary class="chip">⋯ Další</summary><div class="morerow">
        <button class="chip" data-sunday>🗓️ Neděle krok za krokem</button>
        <button class="chip" data-meat>🧊 Maso na týden</button>
        <button class="chip" data-other>🥩 Jiné maso než kuřecí</button>
        <button class="chip" data-fuel>🍽️ Jídlo kolem pohybu</button>
        <button class="chip" data-sup>💊 Vitamíny a doplňky</button>
        <button class="chip" data-cookprint>🍳 Tisk: co kdy uvařit</button>
        <button class="chip" data-printrec>📖 Tisk s recepty</button>
        <button class="chip" data-gen>✨ Nový týden</button>
        <button class="chip" data-season>${(s => `${s.icon} ${s.name}`)(window.SEASONS[seasonOf(weekStart(S.week))])}</button>
        ${P ? `<button class="chip" data-pause>⏸️ Pauza</button>` : ""}
      </div></details>
    </div>`;
    if (S.planView === "month") { $("#view").innerHTML = h + monthView(); return; }
    h += `<div id="helloBox">${helloCard(P)}</div>`;
    if (!P) h += `<div class="card notice small"><span>Nastav si v Profilu, kdy začíná Týden 1. Pak uvidíš u dnů data, appka po otevření skočí na dnešek a bude počítat, jak plán dodržuješ.</span> <button class="btn sec" data-go="profile">Nastavit</button></div>`;
    const start = startCard();
    h += `<div id="ckBox">${cookBanner()}</div>` + pauseBanner() + sundayBanner() + start + weighBanner() + `<div id="rwBox">${rewardBanner()}</div>` + lateBanner() + summaryBanner() + backupBanner() + (start ? "" : portionBanner() + whyBanner());
    if (S.planView === "week") { $("#view").innerHTML = h + weekTable(wk, T) + weekCheckCard(wk, T); return; }

    const day = wk.days[S.day];
    const tot = nutr(day.meals.flatMap(m => m.items));
    const key = dayKey(S.week, S.day), eaten = S.eaten[key] || {};
    const alt = S.ate[key] || {}, DE = dayEaten(key, day);
    const ek = DE.kcal, en = DE.n;
    h += `<div class="days">` + wk.days.map((d, i) => {
      const k = nutr(d.meals.flatMap(m => m.items)).kcal, dt = dayDate(S.week, i), done = eatenCount(dayKey(S.week, i)) >= d.meals.length;
      return `<button data-day="${i}" class="${i === S.day ? "active " : ""}${dayStatus(k, T)}${isToday(S.week, i) ? " today" : ""}" title="${esc(d.day)}${dt != null ? " " + fmtDM(dt) : ""}">
        <b><span class="short">${DAY_SHORT[i]}</span><span class="long">${esc(d.day)}</span>${dt != null ? ` <span class="dm">${fmtDM(dt)}</span>` : ""}${done ? " ✓" : ""}${pauseOn(dayKey(S.week, i)) ? ` <span class="gd" title="Pauza">⏸️</span>` : isGymDay(S.week, i) ? ` <span class="gd" title="Fitko">🏋️</span>` : ""}${walkDayList().includes(i) && !pauseOn(dayKey(S.week, i)) ? ` <span class="gd" title="Procházka">🚶</span>` : ""}</b><small><i class="sdot"></i>${r0(k)} kcal</small></button>`;
    }).join("") + `</div>` + (T ? `<div class="dlegend small muted"><span><i class="sdot ok"></i>sedí na cíl</span><span><i class="sdot over"></i>víc kalorií</span><span><i class="sdot under"></i>míň kalorií</span><span>🏋️ fitko</span>${walkDayList().length ? `<span>🚶 procházka</span>` : ""}</div>` : "");

    if (!T) h += `<div class="card notice"><span>Vyplň si v <b>Profilu</b> výšku, věk, váhu a cílovou váhu. Pak ti ukážu, kolik kalorií a bílkovin máš denně jíst.</span> <button class="btn" data-go="profile">Vyplnit profil</button></div>`;

    const diff = T ? tot.kcal - T.kcal : 0, over = T && diff > 100, fit = T && Math.abs(diff) <= 100;
    const dt = dayDate(S.week, S.day), goalK = T ? T.kcal : tot.kcal, left = goalK - ek;
    h += `<div class="card hero">
      <div class="eyebrow">${esc(wk.name)} · ${esc(day.day)}${dt != null ? " " + fmtDM(dt) : ""}${isToday(S.week, S.day) ? " · dnes" : ""}</div>
      <div class="hero-main">
        ${ring(ek, goalK)}
        <div class="hero-side">
          <div class="hs-big">${left > 50 ? `Zbývá <b>${r0(left)}</b> kcal` : left >= -100 ? `<b class="okt">✓ Cíl splněný</b>` : `Přes cíl <b>+${r0(-left)}</b> kcal`}</div>
          <div class="small muted">Snědeno ${en} z ${day.meals.length} jídel${en === day.meals.length ? " · <b class=\"okt\">den splněný 🎉</b>" : ""}</div>
          <div class="small hs-plan">Plán dne ${r0(tot.kcal)} kcal${T ? ` <span class="pill ${fit ? "ok" : over ? "bad" : "mid"}">${fit ? "✓ sedí na cíl" : over ? `+${r0(diff)}` : `−${r0(-diff)}`}</span>` : ""}</div>
        </div>
      </div>
      <div class="macros">${macro("Bílkoviny", tot.b, T && T.b, "g")}${macro("Sacharidy", tot.s, T && T.s, "g")}${macro("Tuky", tot.t, T && T.t, "g")}${macro("Vláknina", tot.v, 25, "g")}</div>
      <div class="small muted" style="margin-top:4px">💰 Jídlo na tenhle den vyjde${day.meals.some(isHus) ? " pro oba" : ""} asi na <b>${kc(withWeek(S.week, () => dayCost(day)))}</b>.</div><div class="small muted" style="margin-top:4px">Za celý den podle plánu. Vlákniny aspoň 25 g, víc nevadí.</div>
      ${altAdvice(day, key, T, tot)}
    </div>`;
    const showWater = !P || isToday(S.week, S.day), gc = gymCard(day, key), fc = fuelCard(key), cc = cookCard(wk), CI = cookInfo(wk, S.day);
    const tiles = [];
    if (gc) tiles.push(["gym", "🏋️", "Fitko", S.gymAdd[key] ? "bílkoviny ✓" : "+ bílkoviny"]);
    if (fc) tiles.push(["fuel", "🍽️", "Jídlo a pohyb", "co před a co potom"]);
    if (cc) tiles.push(["cook", "🍳", "V kuchyni", [CI.cook.length ? `uvařit ${CI.cook.length}` : "", CI.box.length ? `📦 ${CI.box.length}` : ""].filter(Boolean).join(" · ")]);
    const run = runTile(key), home = homeTile(key), walk = walkDayList().includes(S.day) && !pauseOn(key) && !run; // běh procházku nahrazuje
    if (tiles.length || showWater || walk || run || home || watchTile(key) || treatTile(key)) {
      if (openTile && !tiles.some(t => t[0] === openTile)) openTile = null;
      const wn = S.water[todayISO()] || 0;
      h += `<div class="strip">${tiles.map(t => `<button class="tile${openTile === t[0] ? " on" : ""}" data-tile="${t[0]}" aria-expanded="${openTile === t[0]}"><span class="ti">${t[1]}</span><span><b>${t[2]}</b><small>${t[3]}</small></span><span class="chev">▾</span></button>`).join("")}
        ${walk ? `<button class="tile walk-tile" data-go="gym"><span class="ti">🚶</span><span><b>Procházka</b><small>${walkMin(key) ? `✓ ${walkMin(key)} minut` : "15–30 minut · zapsat"}</small></span></button>` : ""}
        ${treatTile(key)}${watchTile(key)}${run}${home}${beltTile(key)}${vitTile(key)}
        ${showWater ? `<div class="tile water-tile"><span class="ti">💧</span><span><b>Voda ${wn}/${WATER_GOAL}</b><small>${r1(wn * 0.25)} l</small></span><span class="wbtns"><button class="step" data-water="${Math.max(0, wn - 1)}" aria-label="Ubrat sklenici"${wn ? "" : " disabled"}>−</button><button class="step plus" data-water="${wn + 1}" aria-label="Přidat sklenici">+</button></span><i class="wbar" style="width:${pct(wn, WATER_GOAL)}%"></i></div>` : ""}</div>`;
      if (openTile === "gym") h += gc; else if (openTile === "fuel") h += fc; else if (openTile === "cook") h += cc;
    }
    h += (pauseOn(key) ? "" : prepCard()) + `<div class="meals">`;

    // v mobilu je celé jen jídlo, které je na řadě, ostatní se rozbalí klepnutím
    const full = !!S.profile.fullMeals, nextMi = isToday(S.week, S.day) ? day.meals.findIndex((_, i) => !eaten[i] && !alt[i]) : -1;
    day.meals.forEach((m, mi) => {
      const n = nutr(m.items), isEaten = !!eaten[mi], a = alt[mi], open = openMeals.has(mealId(mi)), id = mealId(mi);
      const more = full || open || moreMeals.has(id), compact = !full && !open && !isEaten && !a && mi !== nextMi && !shownMeals.has(id);
      h += `<div class="card meal ${mealKind(m.meal)}${isEaten ? " eaten" : ""}${a ? " swapped" : ""}${open ? " open" : isEaten ? " folded" : ""}${compact ? " compact" : ""}">
        <div class="meal-h"><span class="tag">${MEAL_ICON[mealKind(m.meal)]} ${esc(m.meal)}</span>${S.fav[m.dish] === 1 ? `<span title="Oblíbené">❤️</span>` : ""}<span class="kc">${r0(n.kcal)} kcal · ${r0(n.b)} g bílk.</span></div>
        <div class="dishrow">${recPic(m)}<div class="dish">${esc(m.dish)}</div></div>
        ${isEaten && !a ? rateBox(m, open) : ""}
        ${!isEaten && !a && canSwap(m) ? `<div class="altbox"><span>👎 ${[S.fav[m.dish] === -1 && Cap(me()), S.favHus[m.dish] === -1 && isHus(m) && Cap(hus())].filter(Boolean).join(" + ")}: tohle nechutnalo.</span><span><button class="chip" data-swapbad="${mi}">🔁 Vyměnit za jiné</button></span></div>` : ""}
        ${m.note ? `<div class="note">💡 ${esc(noteOf(m))}</div>` : ""}
        ${a ? `<div class="altbox"><span>🔄 Místo toho jsem jedla: <b>${esc(a.name || altLabel(a))}</b> · ${r0(entryN(a).kcal)} kcal</span><span><button class="chip" data-alt="${mi}">Upravit</button><button class="icon-btn" data-altdel="${mi}" aria-label="Zrušit">✕</button></span></div>` : ""}
        <ul class="ingr${isHus(m) ? " two" : ""}">${isHus(m) ? `<li class="small muted"><span>Porce</span><b>${me()}</b><b>${hus()}</b></li>` : ""}${m.items.map(([fn, g]) => `<li><span>${esc(fn)}</span><b>${grams(g)}</b>${isHus(m) ? `<b>${grams(husG(g))}</b>` : ""}</li>`).join("")}</ul>
        ${isHus(m) ? `<p class="husline small"><b>👨 ${Cap(hus())} (${r0(n.kcal * husK())} kcal):</b> ${m.items.filter(i => i[0] && i[1]).map(([fn, g]) => `${esc(fn.replace(/ \(.*\)$/, "").toLowerCase())} ${grams(husG(g))}`).join(", ")}</p>` : ""}
        <table class="items">` +
        m.items.map(([fn, g], ii) => {
          const f = FOOD[fn], id = `${mi}.${ii}`;
          return `<tr>
            <td><input class="food" list="foodlist" value="${esc(fn)}" data-food="${id}" placeholder="Napiš potravinu…" aria-label="Potravina" autocomplete="off"></td>
            <td class="g"><span class="gin"><button class="step" data-step="${id}.-10" aria-label="Ubrat 10 g">−</button><input type="number" inputmode="numeric" min="0" step="5" value="${g}" data-g="${id}" aria-label="Gramy"><button class="step" data-step="${id}.10" aria-label="Přidat 10 g">+</button></span></td>
            <td class="k">${f ? r0(f.kcal * g / 100) : 0}</td>
            <td class="x"><button class="icon-btn" data-del="${id}" aria-label="Odebrat">✕</button></td>
          </tr>`;
        }).join("") +
        `</table>
        <div class="fph" data-fph="${mi}"></div>
        <div class="meal-f">
          <button class="chip eat${isEaten ? " on" : ""}" data-eat="${mi}">${isEaten ? "✓ Snědeno" : "Snědla jsem"}</button>
          ${full ? "" : `<button class="chip" data-recipe="${mi}">📖 Postup</button>`}
          ${compact ? `<button class="chip showm" data-showm="${mi}" aria-expanded="false" aria-label="Ukázat: ${esc(m.dish)}">▾ Ukázat</button>` : ""}
          ${full || isEaten && !open ? "" : `<button class="chip moreb" data-morem="${mi}" aria-expanded="${more}">⋯ ${more ? "Míň" : "Víc"}</button>`}
          ${more ? `${a ? "" : `<button class="chip" data-alt="${mi}">🔄 Jedla jsem jinak</button>`}
          ${canRescue(m, isEaten || a) ? `<button class="chip" data-rescue="${mi}">⏱️ Nestihla jsem navařit</button>` : ""}
          ${!isEaten && !a && /^(Oběd|Večeře)/.test(m.meal) ? `<button class="chip" data-eatout="${mi}">🍴 Jím venku</button>` : ""}
          ${photoBtn(key, mi)}
          <button class="chip addfood" data-add="${mi}">+ potravina</button>
          ${full ? `<button class="chip" data-recipe="${mi}">📖 Postup</button>` : ""}` : ""}
          ${more || isEaten ? `<button class="chip fold" data-fold="${mi}" aria-expanded="${open}">${open ? "▴ Sbalit" : isEaten ? "▾ Ukázat" : "✎ Upravit"}</button>` : ""}
        </div>
      </div>`;
    });
    h += `</div>`;
    const xs = alt.x || [];
    h += `<div class="card extra"><div class="row between"><h2 style="margin:0">Něco navíc</h2><button class="chip" data-alt="x">+ Snědla jsem něco navíc</button></div>
      <div class="fph" data-fph="x"></div>
      <div class="row" style="margin-top:8px">${photoBtn(key, "x")}${FOOD_DB ? `<button type="button" class="chip" data-fdiary>🖼️ Fotodeník</button>` : ""}</div>
      ${((q, l) => l ? q : `<details class="howto" id="quickBox"${quickOpen ? " open" : ""}><summary>Rychlý výběr: čokoláda, víno, máslo…</summary>${q}</details>`)(`<div class="quickx" role="group" aria-label="Rychle přidat">${quickList().map((q, i) => `<button type="button" class="chip" data-quickx="${i}" aria-label="Přidat: ${esc(q.name)}, ${r0(entryN(q).kcal)} kcal">${q.icon ? q.icon + " " : ""}${esc(q.name)} <small>${r0(entryN(q).kcal)}</small></button>`).join("")}</div>`, !!S.profile.fullMeals)}
      ${xs.length ? `<ul class="xlist">${xs.map((e, i) => `<li><span>${esc(e.name || altLabel(e))}</span><span class="muted">${r0(entryN(e).kcal)} kcal</span><button class="icon-btn" data-altdel="x${i}" aria-label="Smazat">✕</button></li>`).join("")}</ul>`
        : `<p class="small muted" style="margin:6px 0 0">Sušenka v práci, oslava, pivo? Zapiš to sem a appka ti poradí, jak to dorovnat.</p>`}</div>`;
    h += chalCard() + noteCard();
    h += `<div class="small muted center" style="margin:4px 0 14px">Gramy jsou tvoje porce: maso syrové, rýže a těstoviny suché, ovoce bez slupky.</div>`;
    if (S.week < BUILTIN && S.plans[planKey(S.week)]) h += `<button class="btn sec wide" data-reset>Vrátit ${esc(wk.name.toLowerCase())} do původní podoby</button>`;
    if (S.week >= BUILTIN) h += `<button class="btn sec wide" data-delweek>Smazat ${esc(wk.name.toLowerCase())}</button>`;
    $("#view").innerHTML = h;
    drawFoodPhotos(key);
    const box = $(".days"), ad = box && box.querySelector(".active");
    if (ad) box.scrollLeft = ad.offsetLeft - box.offsetLeft - (box.clientWidth - ad.offsetWidth) / 2;
  }
  // ---------- poznámky k týdnu: S.notes = [{ id, date, t, at }] ----------
  let noteOpen = false, noteDraft = "";
  const NOTE_TAGS = ["❤️ Chutnalo", "👎 Nechutnalo", "😮 Hlad", "⏱️ Moc práce", "📦 Zbylo", "🛒 Chybělo"];
  const notesIn = (a, b) => S.notes.filter(x => x.date >= a && x.date <= b).sort((x, y) => (y.at || 0) - (x.at || 0));
  function putNote(t) { let id = Date.now(); while (S.notes.some(x => x.id === id)) id++; S.notes = S.notes.concat({ id, date: todayISO(), t: t.slice(0, 200), at: id }); }
  function noteCard() {
    const l = notesIn(iso(tOf(todayISO()) - 13 * DAY_MS), todayISO());
    return `<details class="card" id="notes"${noteOpen ? " open" : ""}><summary><b>📝 Poznámky k týdnu</b>${l.length ? ` <span class="small muted">(${l.length})</span>` : ""}</summary>
      <p class="small muted">Co chutnalo, co ne a co zbylo. Podle toho se dá upravit další týden.</p>
      <div class="quickx">${NOTE_TAGS.map(x => `<button type="button" class="chip" data-ntag="${x}">${x}</button>`).join("")}</div>
      <form id="nform" class="row"><input class="inp" id="ntext" maxlength="200" autocomplete="off" placeholder="např. batátů bylo moc" aria-label="Poznámka" value="${esc(noteDraft)}" style="flex:1;text-align:left;width:auto;min-width:0"><button class="btn sec">Uložit</button></form>
      ${l.length ? `<ul class="xlist">${l.map(x => `<li><span>${esc(x.t)}</span><span class="muted">${fmtDM(tOf(x.date))}</span><button type="button" class="icon-btn" data-ndel="${x.id}" aria-label="Smazat poznámku">✕</button></li>`).join("")}</ul>` : ""}</details>`;
  }
  $("#view").addEventListener("input", e => { if (e.target.id === "ntext") noteDraft = e.target.value; });
  $("#view").addEventListener("submit", e => {
    if (e.target.id !== "nform") return; e.preventDefault();
    const t = $("#ntext").value.trim(); if (!t || NOTE_TAGS.some(x => t === x + ":")) { say("Napiš k tomu pár slov."); return $("#ntext").focus(); }
    noteDraft = ""; noteOpen = true; withUndo("Poznámka uložená", () => putNote(t)); $("#ntext").focus({ preventScroll: true });
  });
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-ntag], [data-ndel], [data-chal], [data-hungry], [data-shopmode]"); if (!b) return; const d = b.dataset;
    if (d.hungry != null) return showHungry();
    if (d.shopmode != null) return setShopMode(!shopMode());
    if (d.ntag) { const i = $("#ntext"), old = i.value.replace(/^[^:]*:\s*/, m => NOTE_TAGS.some(x => m.startsWith(x)) ? "" : m); noteDraft = i.value = `${d.ntag}: ${old}`; return i.focus(); }
    if (d.ndel) { const x = S.notes.find(n => String(n.id) === d.ndel); if (x) withUndo("Poznámka smazaná", () => { tomb(nKey(x)); S.notes = S.notes.filter(n => n !== x); }); return; }
    chalClick(d.chal);
  });
  // ---------- týdenní výzva: S.chal[pondělí] = { id, d: [splněné dny], at } ----------
  const CHAL = window.CHALLENGES, chalOf = mon => { const x = S.chal[iso(mon)], t = CHAL.find(y => x && y.id === x.id); return t && Array.isArray(x.d) ? { c: t, d: x.d } : null; };
  const chalDone = () => Object.keys(S.chal).filter(k => { const x = okDate(k) && chalOf(tOf(k)); return x && x.d.length >= x.c.n; }).length;
  function chalNow() {
    const A = planAt(tOf(todayISO())); if (!A || beforePlan() || pauseOn(todayISO())) return null;
    const mon = mondayOf(tOf(todayISO())); return Object.assign({ mon }, chalOf(mon) || { c: CHAL[Math.max(0, A.wk) % CHAL.length], d: [] });
  }
  function chalCard() {
    const X = chalNow(); if (!X || ![0, 1, 2, 3, 4, 5, 6].some(d => isToday(S.week, d))) return "";
    const n = X.d.length, today = X.d.includes(todayISO()), ok = n >= X.c.n, all = chalDone();
    return `<div class="card" id="chal"><div class="row between"><h2 style="margin:0">🏆 Výzva týdne</h2><span class="small muted">${ok ? "splněno 🎉" : `${n} z ${X.c.n}`}</span></div>
      <p style="margin:8px 0 2px"><b>${X.c.i} ${esc(X.c.name)}</b></p><p class="small muted" style="margin:0 0 8px">${X.c.n}× za týden. ${esc(X.c.why)}${all ? ` Splněné týdny: ${all}.` : ""}</p>
      <div class="bar"><i style="width:${pct(n, X.c.n)}%"></i></div>
      <div class="row" style="margin-top:10px"><button type="button" class="btn${today ? " sec" : ""}" data-chal="do" aria-pressed="${today}">${today ? "✓ Dnes splněno" : "Dnes splněno"}</button>${n ? "" : `<button type="button" class="chip" data-chal="swap">🔀 Chci jinou</button>`}</div></div>`;
  }
  function chalClick(a) {
    const X = chalNow(); if (!X) return render(); const k = iso(X.mon), t = todayISO(), put = (id, d) => { S.chal[k] = { id, d, at: Date.now() }; };
    if (a === "swap") put(CHAL[(CHAL.indexOf(X.c) + 1) % CHAL.length].id, []);
    else { const had = X.d.includes(t), d = had ? X.d.filter(x => x !== t) : X.d.concat(t); put(X.c.id, d); if (!had && d.length === X.c.n) { confetti(); say("Výzva týdne splněná, skvělá práce! 🏆"); } }
    save(); render(); const b = $(`#chal [data-chal="${a}"]`); if (b) b.focus({ preventScroll: true });
  }
  // ---------- mám hlad ----------
  const HUNGRY = [["🥒", "Okurka", [["Okurka salátová", 200]]], ["🍅", "Rajčata", [["Rajčata", 200]]], ["🥕", "Mrkev", [["Mrkev", 100]]], ["🥚", "Vejce natvrdo", [["Vejce", 55]]], ["🍎", "Jablko", [["Jablko", 150]]],
    ["🧀", "Sýr a paprika", [["Eidam 30 %", 25], ["Paprika", 100]]], ["🥪", "Šunka a okurka", [["Šunka vepřová nejvyšší jakosti", 50], ["Okurka salátová", 100]]]].map(([icon, name, items]) => ({ icon, name, items }));
  function hungryDay() { const A = planAt(tOf(todayISO())); if (!A || beforePlan() || pauseOn(todayISO())) return null; const day = week(A.w, A.mon).days[A.d]; return { day, key: todayISO() }; }
  function showHungry() {
    const D = hungryDay(), T = targets(), wn = S.water[todayISO()] || 0, rest = D ? remainingMeals(D.day, D.key) : [], next = rest.length ? D.day.meals[rest[0]] : null;
    const left = D && T ? T.kcal - dayEaten(D.key, D.day).kcal - rest.reduce((a, i) => a + nutr(D.day.meals[i].items).kcal, 0) : null;
    const fits = HUNGRY.map((x, i) => ({ x, i, k: nutr(x.items).kcal })).filter(o => o.k <= Math.max(left == null ? 100 : left, 60)), often = notesIn(iso(tOf(todayISO()) - 6 * DAY_MS), todayISO()).filter(x => x.t.startsWith("😮 Hlad")).length;
    $("#modalBody").innerHTML = `<div id="hungry"><h2 tabindex="-1">😮 Mám hlad</h2><p class="small">Hlad není chyba. Zkus to postupně, a když je opravdu velký, prostě se najez.</p>
      <h3>1. Nejdřív voda</h3><p class="small">Dnes máš ${wn} z ${WATER_GOAL} sklenic. Dej si jednu a 10 minut počkej. Někdy je to jen žízeň nebo nuda.</p><button type="button" class="btn sec" data-hg="water">💧 Vypila jsem sklenici</button>
      ${next ? `<h3>2. Sněz dřív další jídlo z plánu</h3><p class="small"><b>${esc(next.meal)}:</b> ${esc(next.dish)}, ${r0(nutr(next.items).kcal)} kcal. Pořadí ani čas jídel na hubnutí nemají vliv.</p><button type="button" class="btn sec" data-hg="meal" data-mi="${rest[0]}">✓ Snědla jsem to</button>` : ""}
      <h3>${next ? 3 : 2}. Něco malého navíc</h3><p class="small">${left == null ? "Tohle zasytí a má málo kalorií." : left >= 60 ? `Do dneška se ti ještě vejde asi ${r0(Math.floor(left / 10) * 10)} kcal.` : "Dnešní plán je akorát plný, ale trocha zeleniny ničemu nevadí."}${D ? " Klepnutím to zapíšeš." : ""}</p>
      <div class="quickx">${fits.map(o => D ? `<button type="button" class="chip" data-hg="add" data-i="${o.i}">${o.x.icon} ${esc(o.x.name)} <small>${r0(o.k)} kcal</small></button>` : `<span class="chip">${o.x.icon} ${esc(o.x.name)}</span>`).join("")}</div>
      ${often >= 3 ? `<p class="note">Za poslední týden sis zapsala hlad ${often}×. To už je moc často. Hlídej si všech 5 jídel a zeleninu k obědu i večeři. Když to nepomůže, sniž v Profilu „Denní deficit“ třeba o 100 kcal. Budeš hubnout o něco pomaleji, ale vydržíš to.</p>` : ""}
      <button type="button" class="chip" data-hg="note" style="margin-top:12px">📝 Zapsat hlad do poznámek</button>
      <p class="small muted">Když se ti motá hlava nebo se třeseš, nečekej a najez se hned.</p></div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#hungry h2").focus({ preventScroll: true });
  }
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-hg]"); if (!b) return; const a = b.dataset.hg, k = todayISO(), D = hungryDay();
    if (a === "water") { S.water[k] = (S.water[k] || 0) + 1; save(); render(); showHungry(); return $('[data-hg="water"]').focus({ preventScroll: true }); }
    $("#modal").close();
    if (a === "note") return withUndo("Hlad zapsaný do poznámek", () => putNote(`😮 Hlad: v ${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2, "0")}`));
    if (!D) return;
    if (a === "meal") { const mi = b.dataset.mi; return withUndo("Zapsáno, dobrou chuť", () => { (S.eaten[D.key] = S.eaten[D.key] || {})[mi] = true; }); }
    const x = HUNGRY[+b.dataset.i]; withUndo(`${x.name}: ${r0(nutr(x.items).kcal)} kcal zapsáno`, () => { const o = S.ate[D.key] = S.ate[D.key] || {}; (o.x = o.x || []).push(JSON.parse(JSON.stringify({ name: x.name, items: x.items, kcal: 0 }))); });
  });
  // ---------- rychlá záchrana: jídlo do 10 minut se stejnými kaloriemi ----------
  window.RESCUE.forEach(r => { window.RECIPES[r.dish] = r.steps; });
  const canRescue = (m, done) => { const t = dayDate(S.week, S.day); return !done && /^(Oběd|Večeře)/.test(m.meal) && !window.RESCUE.some(r => r.dish === m.dish) && !(t != null && iso(t) < todayISO()); };
  function scaleTo(items, kcal) { const f = Math.min(1.6, Math.max(.6, kcal / nutr(items).kcal)); return items.map(([n, g]) => [n, Math.max(5, g5(g * f))]); }
  function showRescue(mi) {
    const m = week(S.week).days[S.day].meals[mi], K = nutr(m.items).kcal, home = r => r.items.filter(([n]) => S.pantry[n] || S.left.some(x => famOf(x) === famOf(n))).length;
    const l = window.RESCUE.map((r, i) => ({ r, i, h: home(r), items: scaleTo(r.items, K) })).filter(x => S.fav[x.r.dish] !== -1).sort((a, b) => b.h - a.h || a.r.min - b.r.min);
    $("#modalBody").innerHTML = `<div id="rescue"><h2 tabindex="-1">⏱️ Nestihla jsem navařit</h2><p class="small">Nic se neděje. Tohle zvládneš do 10 minut a porce sedí na <b>${esc(m.meal.toLowerCase())}</b> (${r0(K)} kcal).</p>
      ${l.map(({ r, i, items, h }) => { const n = nutr(items); return `<details class="card rescue"><summary><b>${esc(r.dish)}</b><span class="small muted">${r.min} minut · ${r0(n.kcal)} kcal · ${r0(n.b)} g bílkovin${h ? ` · doma máš ${h} ${plural(h, "věc", "věci", "věcí")}` : ""}</span></summary>
        <ul class="ingr${isHus(m) ? " two" : ""}">${isHus(m) ? `<li class="small muted"><span>Porce</span><b>${me()}</b><b>${hus()}</b></li>` : ""}${items.map(([fn, g]) => `<li><span>${esc(fn)}</span><b>${grams(g)}</b>${isHus(m) ? `<b>${grams(husG(g))}</b>` : ""}</li>`).join("")}</ul>
        <ol class="steps">${r.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol><button type="button" class="btn wide" data-resc="${mi}.${i}">Dám si tohle</button></details>`; }).join("")}
      <p class="small">🏠 <b>Vyplatí se mít pořád doma:</b> ${window.RESCUE_HOME.join(", ")}.</p>
      <p class="small muted">Suroviny na původní jídlo zpracuj co nejdřív. Syrové maso, které nestihneš do data na obalu, dej včas zamrazit.</p></div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#modal").scrollTop = 0; $("#rescue h2").focus();
  }
  function useRescue(mi, i) {
    const r = window.RESCUE[i], d = S.day; $("#modal").close();
    withUndo(`Dnes rychle: ${r.dish}`.replace("Dnes", isToday(S.week, d) ? "Dnes" : DAY_NAMES[d]), () => {
      const days = editableWeek(S.week).days, m = days[d].meals[mi], old = m.dish, was = nutr(m.items).kcal, prev = days[d - 1] && days[d - 1].meals[mi], next = days[d + 1] && days[d + 1].meals[mi];
      // Když se dnes mělo vařit na dva dny, zítra krabička nebude
      if (next && next.dish === old && !(prev && prev.dish === old)) next.note = "Den předtím se nevařilo, uvař to až dnes, jen na jeden den.";
      m.dish = r.dish; m.items = scaleTo(r.items, was); m.note = `Rychlá záchrana, hotové za ${r.min} minut.`;
    });
  }
  // ---------- co se zbytky ----------
  const FAMS = [[/šunka/i, "šunka"], [/^tvaroh/i, "tvaroh"], [/jogurt|^skyr/i, "jogurt nebo skyr"], [/chléb|rohlík|bageta/i, "pečivo"], [/těstoviny/i, "těstoviny"], [/rýže/i, "rýže"], [/rajčata/i, "rajčata"], [/^mozzarella/i, "mozzarella"], [/^hermelín/i, "hermelín"], [/^eidam|^gouda/i, "tvrdý sýr"], [/mleté/i, "mleté maso"], [/čočka/i, "čočka"], [/^mléko/i, "mléko"], [/^kuřecí (prsa|stehna)|^krůtí prsa/i, "kuřecí nebo krůtí maso"]];
  const famOf = n => (FAMS.find(([re]) => re.test(n)) || [0, n.replace(/ \(.*\)$/, "").toLowerCase()])[1];
  const LEFT_TIPS = ["Paprika", "Šunka vepřová nejvyšší jakosti", "Rajčata", "Okurka salátová", "Eidam 30 %", "Celozrnný chléb", "Vejce", "Kuřecí prsa (syrová)", "Rýže basmati (suchá)", "Těstoviny klasické (suché)", "Tvaroh polotučný", "Brokolice", "Mrkev", "Celozrnná tortilla"];
  const BASICS = /olej|kečup|hořčice|med$|česnek|sójová/i; // drobnosti, které doma bývají
  function leftFind() {
    const have = [...new Set(S.left.map(famOf))]; if (!have.length) return [];
    const all = [...catalog(), ...window.RESCUE.map(r => ({ dish: r.dish, meal: `do ${r.min} minut`, items: r.items }))], seen = new Set();
    return all.filter(e => !seen.has(e.dish) && seen.add(e.dish) && S.fav[e.dish] !== -1).map(e => {
      const items = e.items.filter(([n, g]) => n && g >= 10), use = [...new Set(items.map(([n]) => famOf(n)).filter(f => have.includes(f)))];
      return { e, use, buy: [...new Set(items.filter(([n]) => !have.includes(famOf(n)) && !S.pantry[n] && !BASICS.test(n)).map(([n]) => famOf(n)))] };
    }).filter(x => x.use.length).sort((a, b) => b.use.length - a.use.length || a.buy.length - b.buy.length || a.e.dish.localeCompare(b.e.dish, "cs")).slice(0, 12);
  }
  function showLeft(msg, focus) {
    const l = leftFind(), have = S.left.map(famOf);
    $("#modalBody").innerHTML = `<div id="left"><h2 tabindex="-1">🥕 Co se zbytky</h2><label for="leftIn">Co potřebuješ spotřebovat?</label>
      <div class="say"><input class="inp edin" id="leftIn" list="foodlist" placeholder="např. paprika" autocomplete="off"><button type="button" class="btn" data-left="add">Přidat</button></div><div class="small" role="status">${esc(msg || "")}</div>
      ${S.left.length ? `<div class="row lchips" role="group" aria-label="Moje zbytky">${S.left.map((n, i) => `<button type="button" class="chip on" data-left="del" data-i="${i}" aria-label="Odebrat: ${esc(famOf(n))}">${esc(famOf(n))} ✕</button>`).join("")}<button type="button" class="chip" data-left="clear">Smazat vše</button></div>` : ""}
      <div class="row lchips" role="group" aria-label="Časté zbytky">${LEFT_TIPS.filter(n => !have.includes(famOf(n))).map(n => `<button type="button" class="chip" data-left="tip" data-n="${esc(n)}">+ ${esc(famOf(n))}</button>`).join("")}</div>
      ${S.left.length ? l.length ? `<h3 class="pickh">Tohle z toho uvaříš</h3><ul class="llist">${l.map(x => `<li><button type="button" data-left="open" data-dish="${esc(x.e.dish)}">${recPic(x.e)}<span><b>${esc(x.e.dish)}</b><br><span class="small">✓ ${esc(x.use.join(", "))}</span>${x.buy.length ? `<br><span class="small muted">ještě: ${esc(x.buy.join(", "))}</span>` : `<br><span class="small muted">nic dalšího nepotřebuješ</span>`}</span></button></li>`).join("")}</ul>` : `<p class="muted">Na tohle tu recept není. Zkus přidat ještě něco.</p>` : `<p class="small muted">Klepni na zbytek nebo ho napiš. Ukážu ti recepty, kde se spotřebuje.</p>`}
      <p class="small muted">Uvařené jídlo sněz do dvou dnů, otevřenou šunku podle údaje na obalu. Co divně voní nebo klouže, vyhoď.</p></div>`;
    if (!$("#modal").open) { $("#modal").showModal(); $("#modal").scrollTop = 0; } (focus && $(focus) || $("#left h2")).focus({ preventScroll: true });
  }
  function addLeft(v) {
    const n = FOOD[v] ? v : matchFood(v); if (!n) return showLeft("Tohle tu není. Zkus jiné slovo nebo vyber z nabídky.", "#leftIn");
    if (!S.left.some(x => famOf(x) === famOf(n))) { S.left.push(n); save(); } showLeft("", "#leftIn");
  }
  $("#modal").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "leftIn") { e.preventDefault(); addLeft(e.target.value); } });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-left], [data-resc]"); if (!b) return; const d = b.dataset;
    if (d.resc) return useRescue(...d.resc.split(".").map(Number));
    if (d.left === "add") return addLeft($("#leftIn").value);
    if (d.left === "tip") return addLeft(d.n);
    if (d.left === "open") return showRecipe(d.dish, catEntry(d.dish) ? null : window.RESCUE.find(r => r.dish === d.dish));
    if (d.left === "del") S.left.splice(+d.i, 1); if (d.left === "clear") S.left = [];
    save(); showLeft();
  });
  const altLabel = e => (e.items || []).map(i => i[0]).filter(Boolean).slice(0, 2).join(", ") || "jídlo mimo plán";
  // Drobnosti na jedno klepnutí: nejdřív poslední 3 vlastní jídla navíc, pak pevný seznam
  const QUICK = [["☕", "Kafe s mlékem", "Mléko polotučné 1,5 %", 100], ["🫒", "Lžíce oleje", "Olivový olej", 10], ["🧈", "Máslo na chleba", "Máslo", 10], ["🍯", "Lžička ghí", "Ghí (přepuštěné máslo)", 5], ["🍫", "2 čtverečky čokolády", "Hořká čokoláda 70 %", 20],
    ["🥜", "Hrst mandlí", "Mandle", 30], ["🍯", "Lžička medu", "Med", 10], ["🥄", "Lžíce majonézy", "Majonéza", 15], ["🍷", "Sklenka vína", "Víno", 200], ["🍺", "Půllitr piva", "Pivo 10°", 500]]
    .map(([icon, name, food, g]) => ({ icon, name, items: [[food, g]], kcal: 0 }));
  function quickList() {
    const own = [], seen = new Set(QUICK.map(q => q.name));
    for (const k of Object.keys(S.ate).filter(okDate).sort().reverse()) for (const e of [...(S.ate[k].x || [])].reverse()) {
      if (!e.name || seen.has(e.name)) continue;
      seen.add(e.name); own.push(e); if (own.length === 3) return own.concat(QUICK);
    }
    return own.concat(QUICK);
  }
  function addQuick(i) {
    const q = quickList()[i], key = dayKey(S.week, S.day); if (!q) return;
    const e = JSON.parse(JSON.stringify({ name: q.name, items: q.items || [], kcal: q.kcal || 0, b: q.b || undefined }));
    withUndo(`${q.name}: ${r0(entryN(e).kcal)} kcal zapsáno`, () => { const o = S.ate[key] = S.ate[key] || {}; (o.x = o.x || []).push(e); });
    const b = document.querySelector(`[aria-label^="Přidat: ${CSS.escape(q.name)},"]`); if (b) b.focus({ preventScroll: true });
  }
  // Rada, jak dorovnat den, když jsem jedla jinak nebo něco navíc
  function remainingMeals(day, key) { const e = S.eaten[key] || {}; return day.meals.map((m, mi) => mi).filter(mi => !e[mi]); }
  function altAdvice(day, key, T, tot) {
    const DE = dayEaten(key, day); if (!DE.over && !(S.ate[key] && S.ate[key].x)) return "";
    const goal = T ? T.kcal : tot.kcal, rest = remainingMeals(day, key);
    const restK = rest.reduce((a, mi) => a + nutr(day.meals[mi].items).kcal, 0);
    const proj = DE.kcal + restK, diff = proj - goal;
    let msg;
    if (diff > 80 && rest.length) {
      const fac = (restK - diff) / restK;
      msg = fac >= 0.5
        ? `Dnes to vychází o <b>${r0(diff)} kcal</b> víc. Stačí zmenšit zbývající ${rest.length === 1 ? "jídlo" : "jídla"} asi o ${r0((1 - fac) * 100)} %. <button class="chip" data-even>Zmenšit porce</button>`
        : `Dnes to vychází o <b>${r0(diff)} kcal</b> víc. Zbývající jídla si zmenši na polovinu a zbytek neřeš. Zítra jeď normálně podle plánu, hladovět nemusíš.`;
    } else if (diff > 80) msg = `Dnes to bylo o <b>${r0(diff)} kcal</b> víc. Nevadí, jeden den nic nezkazí. Zítra jeď normálně podle plánu a nic nedoháněj hladověním.`;
    else if (diff < -200) msg = `Dnes to vychází o ${r0(-diff)} kcal méně. To je v pohodě, jen ať máš dost bílkovin.`;
    else msg = `I s jídlem navíc dnes držíš cíl. 👍`;
    return `<div class="advice small">${msg}</div>`;
  }
  function evenOut() {
    const day = week(S.week).days[S.day], key = dayKey(S.week, S.day), T = targets(), tot = nutr(day.meals.flatMap(m => m.items));
    const goal = T ? T.kcal : tot.kcal, rest = remainingMeals(day, key), DE = dayEaten(key, day);
    const restK = rest.reduce((a, mi) => a + nutr(day.meals[mi].items).kcal, 0), diff = DE.kcal + restK - goal;
    if (!rest.length || diff <= 0) return;
    withUndo("Porce zbývajících jídel jsou menší", () => {
      const d = editableWeek(S.week).days[S.day];
      let fixed = 0, big = 0;
      for (const mi of rest) for (const [n, g] of d.meals[mi].items) { const f = FOOD[n]; if (!f || !g) continue; if (f.kcal < 60) fixed += f.kcal * g / 100; else big += f.kcal * g / 100; }
      if (!big) return;
      const fac = Math.max(0.5, (big - diff) / big);
      for (const mi of rest) for (const it of d.meals[mi].items) { const f = FOOD[it[0]]; if (f && it[1] && f.kcal >= 60) it[1] = Math.max(5, Math.round(it[1] * fac / 5) * 5); }
    });
  }
  const ALT_PRE = [["🍕 Pizza (půlka)", "Pizza margherita", 175], ["🍔 Burger", "Hamburger", 220], ["🍟 Hranolky", "Hranolky smažené", 150], ["🥪 Chlebíček", "Chlebíček", 70], ["🥐 Koláč", "Koláč", 80], ["🍫 Čokoláda (půlka)", "Mléčná čokoláda", 50], ["🍪 Sušenky", "Sušenky máslové", 40], ["🍺 Pivo", "Pivo 10°", 500], ["🍷 Víno", "Víno", 200], ["🥤 Kola", "Kola (slazená)", 330]];
  let AL = null;
  function openAlt(which) {
    const key = dayKey(S.week, S.day), cur = which === "x" ? null : (S.ate[key] || {})[which];
    AL = { which, key, name: cur ? cur.name || "" : "", items: cur ? JSON.parse(JSON.stringify(cur.items || [])) : [], kcal: cur && cur.kcal ? cur.kcal : "", b: cur && cur.b || 0, bk: cur && cur.kcal || 0 };
    if (!AL.items.length) AL.items.push(["", 100]);
    drawAlt(); if (!$("#modal").open) $("#modal").showModal();
  }
  // Bílkoviny z odhadu (Jím venku) se při změně kalorií poměrně přepočítají
  const alB = () => AL.b && AL.bk ? Math.round(AL.b * Math.max(0, +AL.kcal || 0) / AL.bk) : 0;
  function drawAlt() {
    const m = AL.which === "x" ? null : week(S.week).days[S.day].meals[+AL.which];
    const n = entryN({ items: AL.items, kcal: AL.kcal, b: alB() });
    $("#modalBody").innerHTML = `<h2>${m ? "Jedla jsem jinak" : "Snědla jsem něco navíc"}</h2>
      ${m ? `<p class="small muted">Místo: ${esc(m.meal)} · ${esc(m.dish)} (${r0(nutr(m.items).kcal)} kcal)</p>` : ""}
      <div class="ed">
        <div class="presets">${ALT_PRE.map((p, i) => `<button class="chip" type="button" data-m="alPre" data-i="${i}">${p[0]}</button>`).join("")}</div>
        <label for="alSay">${SR ? "Nadiktuj nebo napiš" : "Napiš"}, co jsi jedla</label>
        <div class="say"><input class="inp edin" id="alSay" value="${esc(AL.say || "")}" placeholder="dvě vejce, rohlík a 30 g šunky" autocomplete="off">
          ${SR ? `<button class="btn sec" type="button" data-m="alMic" aria-label="Nadiktovat">🎤</button>` : ""}<button class="btn" type="button" data-m="alSay">Přidat</button></div>
        <div class="small" id="alMsg" role="status">${esc(AL.msg || "")}</div>
        <details class="howto small" id="guess"${AL.guess ? " open" : ""}><summary>📷 Mám fotku, odhadni to</summary>
          <ol><li>Zkopíruj zadání.</li><li>V Claudovi pošli fotku a zadání vlož k ní.</li><li>Zkopíruj odpověď a tady dej Vložit odhad.</li></ol>
          <div class="row"><button class="chip" type="button" data-m="guCopy">📋 Zkopírovat zadání</button><button class="chip" type="button" data-m="guPaste">📥 Vložit odhad</button></div>
          <p class="muted" style="margin:6px 0 0">Je to jen odhad, olej a omáčku z fotky přesně nepozná. U jídel z plánu ho nepotřebuješ.</p></details>
        <label>Co to bylo <span class="small muted">(nepovinné)</span><input class="inp edin" id="alName" value="${esc(AL.name)}" placeholder="např. oběd v práci, narozeniny"></label>
        <div><b>Suroviny</b> <span class="small muted">(kolik jsi snědla)</span></div>
        <table class="items">${AL.items.map(([fn, g], i) => `<tr>
          <td><input class="food" list="foodlist" value="${esc(fn)}" data-alf="${i}" aria-label="Potravina" placeholder="Napiš potravinu…" autocomplete="off"></td>
          <td class="g"><span class="gin"><input type="number" inputmode="numeric" min="0" step="5" value="${g}" data-alg="${i}" aria-label="Gramy"> g</span></td>
          <td class="x"><button class="icon-btn" type="button" data-m="alDel" data-i="${i}" aria-label="Odebrat">✕</button></td></tr>`).join("")}</table>
        <button class="chip" type="button" data-m="alAdd">+ surovina</button>
        <label>Nevíš přesně? Napiš odhad kcal <span class="small muted">(přičte se)</span><input class="inp edin" id="alKcal" type="number" min="0" step="10" inputmode="numeric" value="${esc(AL.kcal)}" placeholder="např. 400"></label>
        <div class="small">Celkem <b>${r0(n.kcal)} kcal</b> · bílkoviny ${r0(n.b)} g${m ? ` · oproti plánu ${n.kcal - nutr(m.items).kcal >= 0 ? "+" : "−"}${r0(Math.abs(n.kcal - nutr(m.items).kcal))} kcal` : ""}</div>
        <button class="btn" type="button" data-m="alSave">Uložit</button>
      </div>`;
  }
  function alSync() { if (!AL || !$("#alName")) return; AL.name = $("#alName").value; AL.kcal = $("#alKcal").value; AL.say = $("#alSay").value; }
  // ---------- jídlo hlasem ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function addSaid() {
    alSync(); if (!AL.say.trim()) return;
    if (useGuess(AL.say)) return;
    const { items, unknown } = window.parseFood(AL.say, window.FOODS);
    if (items.length) { AL.items = AL.items.filter(i => i[0]).concat(items); AL.say = ""; }
    AL.msg = (items.length ? `Přidáno: ${items.map(([n, g]) => `${n} ${g} g`).join(", ")}. Zkontroluj gramy.` : "Tohle jídlo tu není. Zkus to říct jinak, nebo vyber potravinu dole.")
      + (items.length && unknown.length ? ` Nerozpoznáno: ${unknown.join(", ")}.` : "")
      + (items.some(([n]) => /\(such/.test(n)) ? " Rýže a těstoviny se počítají v suchém stavu. Když vážíš uvařené, řekni „vařená rýže“." : "");
    drawAlt();
  }
  function useGuess(text) {
    const g = window.parseGuess(text); if (!g || !AL) return false;
    if (g.name) AL.name = g.name;
    Object.assign(AL, { kcal: g.kcal, b: g.b, bk: g.kcal, say: "", msg: `Odhad vložený: ${r0(g.kcal)} kcal${g.b ? `, ${r0(g.b)} g bílkovin` : ""}. Zkontroluj ho a ulož.` });
    drawAlt(); return true;
  }
  async function guessCopy() {
    let ok = true; try { await navigator.clipboard.writeText(window.GUESS_PROMPT); } catch (e) { ok = false; }
    if (!AL || !$("#alName")) return;
    alSync(); AL.guess = true; AL.msg = ok ? "Zadání je zkopírované. Pošli ho Claudovi i s fotkou." : `Kopírování nejde. Napiš Claudovi: ${window.GUESS_PROMPT}`; drawAlt();
  }
  async function guessPaste() {
    let t = null; try { t = await navigator.clipboard.readText(); } catch (e) { /* nepovolené vložení */ }
    if (!AL || !$("#alName")) return;
    alSync(); AL.guess = true; if (t != null && useGuess(t)) return;
    AL.msg = t == null ? "Vložení se nepovedlo. Podrž prst v řádku nahoře, dej Vložit a pak Přidat." : "Ve schránce není odhad. Zkopíruj celou odpověď s řádkem „Odhad:“."; drawAlt();
  }
  function listen() {
    if (rec) { rec.stop(); return; }
    if (!S.voiceOk) {
      if (!confirm("Řeč převádí na text prohlížeč, obvykle přes internet u Googlu nebo Applu. Jídelníček zvuk nikam neukládá. Pokračovat?")) return;
      S.voiceOk = true; save(true);
    }
    const msg = t => { if (AL && $("#alMsg")) $("#alMsg").textContent = AL.msg = t; };
    const r = rec = new SR(); r.lang = "cs-CZ"; r.interimResults = false;
    r.onresult = e => { if (!AL || !$("#alSay")) return; $("#alSay").value = [...e.results].map(x => x[0].transcript).join(" "); addSaid(); };
    r.onerror = e => msg({ "not-allowed": "Mikrofon není povolený. Povol ho v nastavení prohlížeče.", "no-speech": "Nic nebylo slyšet. Zkus to znovu.", network: "Rozpoznávání řeči potřebuje internet." }[e.error] || "Rozpoznání se nepovedlo. Zkus to znovu, nebo jídlo napiš.");
    r.onend = () => { if (rec === r) rec = null; const b = $('[data-m="alMic"]'); if (b) b.classList.remove("on"); if (AL && AL.msg === "Poslouchám…") msg(""); };
    try { r.start(); } catch (e) { rec = null; return msg("Rozpoznání se nepovedlo. Zkus jídlo napsat."); }
    msg("Poslouchám…"); $('[data-m="alMic"]').classList.add("on");
  }
  $("#modal").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "alSay") { e.preventDefault(); addSaid(); } });
  $("#modal").addEventListener("change", e => {
    const t = e.target; if (!AL) return;
    if (t.dataset.alf != null) { AL.items[+t.dataset.alf][0] = matchFood(t.value) || ""; alSync(); drawAlt(); }
    if (t.dataset.alg != null) { AL.items[+t.dataset.alg][1] = Math.max(0, +t.value || 0); alSync(); drawAlt(); }
    if (t.id === "alKcal") { alSync(); drawAlt(); }
  });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || !AL) return;
    const a = b.dataset.m;
    if (a === "alSay") addSaid();
    else if (a === "alMic") listen();
    else if (a === "guCopy") guessCopy();
    else if (a === "guPaste") guessPaste();
    else if (a === "alPre") { alSync(); const p = ALT_PRE[+b.dataset.i]; const emp = AL.items.findIndex(i => !i[0]); if (emp >= 0) AL.items[emp] = [p[1], p[2]]; else AL.items.push([p[1], p[2]]); drawAlt(); }
    else if (a === "alAdd") { alSync(); AL.items.push(["", 100]); drawAlt(); const f = document.querySelectorAll("[data-alf]"); f[f.length - 1].focus(); }
    else if (a === "alDel") { alSync(); AL.items.splice(+b.dataset.i, 1); if (!AL.items.length) AL.items.push(["", 100]); drawAlt(); }
    else if (a === "alSave") {
      alSync();
      const items = AL.items.filter(i => i[0] && i[1]), kcal = Math.max(0, +AL.kcal || 0);
      if (!items.length && !kcal) return alert("Vyber potravinu, nebo napiš odhad kalorií.");
      const entry = { name: AL.name.trim(), items, kcal: kcal || 0, ...(alB() ? { b: alB() } : {}) }, { which, key } = AL;
      AL = null; $("#modal").close();
      withUndo(which === "x" ? "Zapsáno" : "Zapsáno, jídlo je odškrtnuté", () => {
        const o = S.ate[key] = S.ate[key] || {};
        if (which === "x") (o.x = o.x || []).push(entry);
        else { o[which] = entry; (S.eaten[key] = S.eaten[key] || {})[which] = true; }
      });
    }
  });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-m]"); if (!b || !RC || !$("#rcBox")) return;
    if (b.dataset.m === "rc2") RC.two = b.dataset.v === "1"; else if (b.dataset.m === "rcd") RC.days = +b.dataset.v; else return;
    $("#rcBox").innerHTML = rcTable();
  });
  $("#modal").addEventListener("close", () => { AL = null; if (rec) rec.abort(); if (S.tab !== "weight") sumMon = null; releaseWake(); });
  // Při vaření podle receptu nezhasne obrazovka (mobil). Po zavření receptu se to vrátí.
  let wake = null;
  async function keepAwake() { try { if ("wakeLock" in navigator && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); } } catch (e) { wake = null; } }
  function releaseWake() { if (wake) { wake.release().catch(() => {}); wake = null; } }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && $("#modal").open && $("#modalBody .rcopts, #guide, #runner, #stretch, #cook, #rout")) keepAwake(); });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-sumnav]"); if (!b) return;
    sumMon = shownSumMonday() + (+b.dataset.sumnav) * 7 * DAY_MS;
    $("#modalBody").innerHTML = `<h2>Týden v kostce</h2>${summaryHTML(sumMon)}`;
  });
  // ---------- je týden vyvážený? ----------
  // Počítá moje porce. Hranice jsou orientační: tuky aspoň 20 % energie, ryba 2×, šunka do 200 g, červené maso do 500 g syrového, zelenina a ovoce kolem 400 g denně.
  function weekCheck(wk, T) {
    const days = wk.days.map(d => d.meals.flatMap(m => m.items.filter(i => FOOD[i[0]] && i[1]))), N = days.map(i => nutr(i)), all = days.flat(), avg = f => N.reduce((a, n) => a + f(n), 0) / N.length;
    const sum = re => all.reduce((a, [n, g]) => a + (re.test(n) ? g : 0), 0), names = l => l.map(i => DAY_SHORT[i]).join(", "), bad = f => N.map((n, i) => f(n, i) ? i : -1).filter(i => i >= 0);
    const fresh = all.reduce((a, [n, g]) => a + (FOOD[n].dep === "Ovoce a zelenina" && !/^(Brambory|Batáty)/.test(n) || /^(Zeleninová směs|Zelené fazolky|Špenát|Hrášek|Lesní ovoce|Rajčatové pasírované|Kysané zelí)/.test(n) ? g : 0), 0) / 7;
    const fish = days.filter(d => d.some(([n]) => /^(Losos|Treska|Tuňák|Krevety)/.test(n))).length, ham = sum(/šunk|slanin|párk/i), red = sum(/^(Hovězí|Vepřov|Mleté maso)/);
    const milk = wk.days.map((d, i) => d.meals.filter((m, mi) => !/Oběd|Večeře/.test(m.meal) && m.items.some(([n, g]) => g >= 50 && /skyr|jogurt|tvaroh|cottage|kefír/i.test(n))).length > 1 ? i : -1).filter(i => i >= 0);
    const count = {}; wk.days.forEach((d, i) => d.meals.forEach((m, mi) => { if (/Svačina/.test(m.meal) && !(i && wk.days[i - 1].meals[mi] && wk.days[i - 1].meals[mi].dish === m.dish)) count[m.dish] = (count[m.dish] || 0) + 1; }));
    const rep = Object.keys(count).filter(k => count[k] > 1), fat = bad(n => n.kcal && n.t * 9 / n.kcal < .2), prot = T ? bad(n => n.b < T.b - 12) : [], kc = T ? bad(n => Math.abs(n.kcal - T.kcal) > 150) : [];
    return [
      T && [!kc.length, "Kalorie sedí na cíl", `Kalorie jsou mimo cíl: ${names(kc)}`, "V Profilu dej Přizpůsobit porce, nebo jídlo vyměň."],
      T && [!prot.length, "Bílkovin je dost každý den", `Málo bílkovin: ${names(prot)}`, "Přidej maso, vejce, skyr nebo cottage."],
      [!fat.length, "Tuků je dost", `Málo tuku: ${names(fat)}`, "Přidej lžičku oleje, hrst ořechů nebo sýr. S úplně libovým jídlem mívá člověk dřív hlad."],
      [avg(n => n.v) >= 24, `Vláknina v průměru ${r0(avg(n => n.v))} g denně`, `Vlákniny je jen ${r0(avg(n => n.v))} g denně`, "Přidej luštěniny, celozrnné pečivo, zeleninu nebo ovoce."],
      [fresh >= 380, `Zelenina a ovoce asi ${r0(fresh / 10) * 10} g denně`, `Zeleniny a ovoce je jen asi ${r0(fresh / 10) * 10} g denně`, "Cíl je aspoň 400 g. Přidej ke každému jídlu hrst zeleniny."],
      [fish >= 2, `Ryba ${fish}× za týden`, fish ? "Ryba jen jednou za týden" : "Žádná ryba", "Dej rybu na dva dny, stačí i tuňák z konzervy."],
      [ham <= 200, ham ? `Uzeniny ${r0(ham)} g za týden` : "Bez uzenin", `Uzenin je ${r0(ham)} g za týden`, "Drž se do 200 g. Šunku někdy vyměň za vejce, sýr nebo hummus."],
      [red <= 500, red ? `Červené maso ${r0(red)} g za týden` : "Bez červeného masa", `Červeného masa je ${r0(red)} g za týden`, "Jedno jídlo vyměň za kuře, rybu nebo luštěniny."],
      [!milk.length, "Jogurt, skyr a tvaroh nejvýš jednou denně", `Jogurt, skyr nebo tvaroh víckrát za den: ${names(milk)}`, "Jednu svačinu vyměň, ať se ti nepřejí."],
      [!rep.length, "Svačiny se neopakují", `Víckrát za týden: ${rep.join(", ")}`, "Vyměň jednu za jinou, ať tě to baví."]
    ].filter(Boolean);
  }
  function weekCheckCard(wk, T) {
    const l = weekCheck(wk, T), bad = l.filter(x => !x[0]);
    return `<div class="card no-print" id="weekCheck"><h2>${bad.length ? "🔎" : "✅"} Je týden vyvážený?</h2><p class="small">${bad.length ? `${l.length - bad.length} z ${l.length} věcí sedí. Tohle by šlo zlepšit:` : "Ano, všechno sedí."}</p>
      ${bad.length ? `<ul class="chk">${bad.map(x => `<li><b>${esc(x[2])}.</b> ${esc(x[3])}</li>`).join("")}</ul>` : ""}
      <details class="howto small"${bad.length ? "" : " open"}><summary>Co je v pořádku</summary><ul class="chk ok">${l.filter(x => x[0]).map(x => `<li>${esc(x[1])}</li>`).join("")}</ul></details><p class="small muted">Orientační kontrola pro zdravé dospělé, počítá moje porce.</p></div>`;
  }
  // ---------- celý měsíc ----------
  // čtyři týdny pod sebou podle data. Dny se stejným jídlem jsou v jednom řádku, klepnutí otevře den.
  // Cena: "eat" je jen snědené množství pro všechny, "buy" jsou celá balení na ten týden
  const eatCost = (items, k = 1) => items.reduce((a, [n, g]) => a + (n && FOOD[n] ? (pricePerKg(n) || 0) * g * k / 1000 : 0), 0);
  const mealCost = m => eatCost(m.items) + (isHus(m) ? eatCost(m.items.map(([n, g]) => [n, husG(g)])) : 0);
  const dayCost = d => d.meals.reduce((a, m) => a + mealCost(m), 0);
  function planCost(w) {
    return withWeek(w, () => {
      const g = {}, by = {}, wk = week(w);
      wk.days.forEach(d => d.meals.forEach(m => m.items.forEach(([n, x]) => { if (n && FOOD[n]) g[n] = (g[n] || 0) + x + (isHus(m) ? husG(x) : 0); })));
      for (const n in g) by[n] = (pricePerKg(n) || 0) * g[n] / 1000;
      return { days: wk.days.map(dayCost), eat: Object.values(by).reduce((a, x) => a + x, 0), buy: Object.keys(g).reduce((a, n) => a + (costOf(n, g[n]) || 0), 0), by };
    });
  }
  function monthPrintHTML() {
    const ws = Array.from({ length: BUILTIN }, (_, w) => w).sort((a, b) => (dayDate(a, 0) ?? a) - (dayDate(b, 0) ?? b)), a = dayDate(ws[0], 0);
    return `<div class="rp-head"><h1>Jídelníček na 4 týdny</h1><span>${a != null ? `${fmtDM(a)}–${fmtDM(dayDate(ws[ws.length - 1], 6))}` : ""}</span></div><table class="mp"><tr><th></th>${week(0).days[0].meals.map(m => `<th>${esc(m.meal)}</th>`).join("")}</tr>${ws.map(w => dayGroups(week(w)).map((g, i) => `<tr${i ? "" : ` class="mp-w"`}><th>${g.map(d => `${DAY_SHORT[d]}${dayDate(w, d) != null ? " " + fmtDM(dayDate(w, d)) : ""}`).join("<br>")}</th>${week(w).days[g[0]].meals.map(m => `<td>${esc(m.dish)}</td>`).join("")}</tr>`).join("")).join("")}</table>`;
  }
  // Nákup na dva týdny naráz: součet obou seznamů, celá balení se počítají až ze součtu
  function twoWeeks() {
    const w1 = S.week, w2 = (S.week + 1) % BUILTIN, out = {};
    [w1, w2].forEach((w, i) => withWeek(w, () => { const l = buyList(w), done = S.shop[w] || {}; for (const n in l) { if (done[n]) continue; const o = out[n] = out[n] || { g: 0, p: [0, 0] }, x = l[n].me + l[n].hus; o.g += x; o.p[i] += x; } }));
    return { w1, w2, out };
  }
  const SPOILS = /^(Rajčata|Cherry rajčata|Ledový salát|Polníček|Rukola|Okurka salátová|Jahody|Banán|Avokádo)/;
  function showTwo() {
    const { w1, w2, out } = twoWeeks(), by = {}; let sum = 0;
    Object.keys(out).sort((a, b) => a.localeCompare(b, "cs")).forEach(n => { (by[FOOD[n].dep] = by[FOOD[n].dep] || []).push(n); sum += costOf(n, out[n].g) || 0; });
    const late = Object.keys(out).filter(n => SPOILS.test(n) && out[n].p[1]), meat = Object.keys(out).filter(n => isMeat(n) && !/mražen/i.test(n));
    $("#modalBody").innerHTML = `<div id="two"><h2 tabindex="-1">🛒 Nákup na 14 dní</h2><p class="small muted">${esc(week(w1).name)} a ${esc(week(w2).name)} dohromady, pro oba. Chybí tu, co máš označené 🏠 nebo už odškrtnuté.</p>
      ${sum ? `<p><b class="big2">asi ${kc(sum)}</b></p>` : ""}${DEP_ORDER.filter(d => by[d]).map(d => `<h3 class="pickh">${esc(d)}</h3>${by[d].map(n => `<div class="tw2">${foodPic(n)}<span><b>${esc(n)}</b><br><span class="small muted">${grams(out[n].g)}</span></span><b>${esc(qtyOf(n, out[n].g))}</b></div>`).join("")}`).join("") || "<p>Všechno už máš.</p>"}
      ${meat.length ? `<p class="note">🧊 Maso na víc než dva dny hned rozděl na porce a zmraz.</p>` : ""}${late.length ? `<p class="note">🥬 Druhý týden by nemusely vydržet: ${late.map(n => esc(searchName(n).toLowerCase())).join(", ")}. Dokup je později, nebo vyměň jídlo.</p>` : ""}
      <button type="button" class="btn wide" data-twocopy>📋 Zkopírovat seznam</button><p class="small muted">Odškrtávej v nákupu u jednotlivých týdnů, appka si pak pamatuje i zbytky.</p></div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#modal").scrollTop = 0; $("#two h2").focus({ preventScroll: true });
  }
  document.addEventListener("click", async e => {
    if (e.target.closest("[data-two]")) return showTwo();
    if (e.target.closest("[data-monthprint]")) return printHTML(sheet(monthPrintHTML()), true);
    if (!e.target.closest("[data-twocopy]")) return;
    const { out } = twoWeeks(), t = Object.keys(out).sort((a, b) => a.localeCompare(b, "cs")).map(n => `${n}: ${qtyOf(n, out[n].g)} (${grams(out[n].g)})`).join("\n");
    try { await navigator.clipboard.writeText(t); say("Seznam je zkopírovaný"); } catch (x) { say("Kopírování nejde, označ seznam prstem"); }
  });
  function monthCostCard(ws, C) {
    const sum = k => C.reduce((a, c) => a + c[k], 0), eat = sum("eat"), max = Math.max(...C.map(c => c.eat), 1), by = {}, two = ws.some(w => week(w).days.some(d => d.meals.some(isHus)));
    C.forEach(c => { for (const n in c.by) by[n] = (by[n] || 0) + c.by[n]; });
    const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6), days = ws.reduce((a, w) => a + week(w).days.filter(d => d.meals.length).length, 0) || 1;
    return `<section class="card mcost" id="monthCost"><h2>💰 Kolik to stojí</h2>
      <div class="mbig"><div><b>${kc(eat)}</b><span>jídlo za ${ws.length} týdny${two ? ` pro oba` : ""}</span></div><div><b>${kc(eat / days)}</b><span>na den</span></div></div>
      ${ws.map((w, i) => `<div class="cbar"><span>${esc(week(w).name.replace(/ [–-].*$/, ""))}</span><i style="--w:${Math.max(4, C[i].eat / max * 100).toFixed(1)}%"></i><b>${kc(C[i].eat)}</b></div>`).join("")}
      <details class="howto"><summary>Za co dáš nejvíc</summary>${top.map(([n, x]) => `<div class="cbar"><span>${esc(searchName(n))}</span><i style="--w:${Math.max(4, x / top[0][1] * 100).toFixed(1)}%"></i><b>${kc(x)}</b></div>`).join("")}</details>
      <p class="small muted" style="margin:8px 0 0">Odhad podle cen v appce, počítá jen to, co sníte. V obchodě dáš víc, protože kupuješ celá balení: když nemáš doma nic, asi ${kc(sum("buy"))}. Co zbyde, použiješ příště.</p></section>`;
  }
  function monthView() {
    const ws = Array.from({ length: BUILTIN }, (_, w) => w).sort((a, b) => (dayDate(a, 0) ?? a) - (dayDate(b, 0) ?? b));
    const same = (a, b) => a.meals.length === b.meals.length && a.meals.every((m, i) => m.dish === b.meals[i].dish);
    const C = ws.map(planCost);
    return monthCostCard(ws, C) + `<p class="small muted" style="margin:0 0 10px">Stejné dny jsou spolu. Klepni na řádek a otevře se celý den s porcemi.</p>` + ws.map((w, wi) => {
      const wk = week(w), a = dayDate(w, 0), b = dayDate(w, 6), rows = [];
      wk.days.forEach((d, i) => { const l = rows[rows.length - 1]; if (l && same(wk.days[l[l.length - 1]], d)) l.push(i); else rows.push([i]); });
      return `<section class="card month" aria-label="${esc(wk.name)}"><h2>${esc(wk.name)}${a != null ? ` <span class="muted">${fmtDM(a)} až ${fmtDM(b)}</span>` : ""}<span class="mprice">${kc(C[wi].eat)}</span></h2>${rows.map(l => {
        const now = l.find(i => isToday(w, i)), i = now ?? l[0];
        return `<button type="button" class="mrow${now != null ? " today" : ""}" data-monthday="${w}.${i}"><b class="mdh">${l.map(i => `${DAY_SHORT[i]}${dayDate(w, i) != null ? " " + fmtDM(dayDate(w, i)) : ""}`).join(" + ")}${now != null ? " · dnes" : ""}<span class="mprice">${kc(C[wi].days[i])} na den</span></b>${wk.days[i].meals.map(m => `<span class="mm ${mealKind(m.meal)}">${recPic(m)}<span><span class="sr-only">${esc(m.meal)}: </span>${esc(m.dish)}</span></span>`).join("")}</button>`;
      }).join("")}</section>`;
    }).join("");
  }

  function weekTable(wk, T) {
    const slots = wk.days[0].meals.map(m => m.meal);
    const a = dayDate(S.week, 0), b = dayDate(S.week, 6);
    let h = `<div class="card wt-card"><div class="print-only print-head"><b>${esc(wk.name)}</b> (gramy: ${me()} / ${hus()})${a != null ? ` · ${fmtDM(a)}–${fmtDM(b)}` : ""}${T ? ` · cíl ${r0(T.kcal)} kcal, ${T.b} g bílkovin` : ""}</div>
      <div class="wt-scroll"><table class="weektable"><thead><tr><th></th>` +
      wk.days.map((d, i) => { const dt = dayDate(S.week, i); return `<th class="${isToday(S.week, i) ? "today" : ""}">${esc(d.day)}${dt != null ? `<br><small>${fmtDM(dt)}</small>` : ""}</th>`; }).join("") +
      `</tr></thead><tbody>` +
      slots.map((s, mi) => `<tr><th>${esc(s)}</th>` + wk.days.map((d, di) => {
        const m = d.meals[mi]; if (!m) return "<td></td>";
        const n = nutr(m.items), ate = (S.eaten[dayKey(S.week, di)] || {})[mi];
        return `<td><button class="cellbtn${ate ? " ate" : ""}" data-cell="${di}"><span class="wd">${ate ? "✓ " : ""}${esc(m.dish)}</span><small>${r0(n.kcal)} kcal${isHus(m) ? " · 👫" : ""}</small>
          <span class="pitems">${m.items.filter(i => i[0] && i[1]).map(([fn, g]) => `${esc(fn.replace(/ \(.*\)$/, ""))} ${r0(g)}${isHus(m) ? ` / ${husG(g)}` : ""} g`).join("<br>")}</span></button></td>`;
      }).join("") + `</tr>`).join("") +
      `<tr class="tot"><th>Celkem</th>` + wk.days.map(d => {
        const n = nutr(d.meals.flatMap(m => m.items));
        return `<td class="${dayStatus(n.kcal, T)}"><b>${r0(n.kcal)} kcal</b><br><small>${r0(n.b)} g bílk.</small></td>`;
      }).join("") + `</tr></tbody></table></div>
      <div class="small muted no-print" style="margin-top:8px">Klikni na jídlo a otevře se den s gramy. 👫 = jí i ${hus()}. ✓ = snědeno. Na papír se vytisknou i gramy, každý má svůj sloupec.</div></div>`;
    return h;
  }

  // ---------- přehled ročních období ----------
  const MONTHS = ["leden", "únor", "březen", "duben", "květen", "červen", "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];
  function showSeason(s) {
    const now = seasonOf(weekStart(S.week)), x = window.SEASONS[s], month = s === now ? monthOf(weekStart(S.week)) : x.months[1];
    const good = Object.keys(window.SEASON_FOOD).filter(n => seasonState(n, month) === "in").sort((a, b) => window.SEASON_FOOD[a][1] - window.SEASON_FOOD[b][1]);
    const line = (wk, di) => { const m = wk.days[di].meals; return `<b>${esc(m[2].dish)}</b> · ${esc(m[4].dish)}`; };
    $("#modalBody").innerHTML = `<div id="season"><h2>${x.icon} ${x.adj} jídelníček</h2>
      <div class="seg">${Object.entries(window.SEASONS).map(([k, v]) => `<button type="button" data-seas="${k}" class="${k === s ? "on" : ""}">${v.icon} ${v.name}</button>`).join("")}</div>
      <p class="small">${s === now ? "Tuhle verzi máš teď v jídelníčku." : "Takhle se jídelníček sám změní, až přijde čas."} Období se přepíná podle data, nic nenastavuješ.</p>
      <p class="small">🌱 <b>V sezóně (${MONTHS[month - 1]}):</b> ${good.map(n => esc(searchName(n).toLowerCase())).join(", ")}</p>
      ${window.WEEKS.map((_, w) => { const wk = seasonWeek(w, s); return `<h3 class="pickh">Týden ${w + 1}</h3><ul class="seaslist small"><li>Po a Út: ${line(wk, 0)}</li><li>St a Čt: ${line(wk, 2)}</li><li>Pá a So: ${line(wk, 4)}</li><li>Ne: ${line(wk, 6)}</li></ul>`; }).join("")}
      <p class="small muted">Tučně je oběd, za tečkou večeře. Tvoje vlastní úpravy týdnů tu nejsou, v jídelníčku platí dál.</p></div>`;
    if (!$("#modal").open) $("#modal").showModal();
  }
  $("#modal").addEventListener("click", e => { const b = e.target.closest("[data-seas]"); if (!b) return; showSeason(b.dataset.seas); $(`[data-seas="${b.dataset.seas}"]`).focus(); });
  // ---------- krátké lekce, po ruce na každé záložce ----------
  let lesson = null;
  const openTopics = new Set(); // rozbalená témata lekcí zůstanou otevřená i po přečtení lekce
  document.addEventListener("toggle", e => { const k = e.target.dataset && e.target.dataset.ltopic; if (k) openTopics[e.target.open ? "add" : "delete"](k); if (e.target.id === "spices") spOpen = e.target.open; if (e.target.id === "notes") noteOpen = e.target.open; }, true);
  const speech = window.speechSynthesis, hush = () => { if (speech) speech.cancel(); };
  // V den fitka nabídne pohyb, jinak první nepřečtenou. Po dočtení všeho tu, kde kvíz nevyšel, nebo nejstarší.
  function nextLesson(skip) {
    const L = window.LESSONS.filter(l => l.id !== skip), fresh = L.filter(l => !S.learned[l.id]), d = (new Date().getDay() + 6) % 7;
    const gym = gymDayList().includes(d) || trainerDayList().includes(d);
    return (gym && fresh.find(l => l.t === "pohyb")) || fresh[0] || L.slice().sort((a, b) => (S.learned[a.id].ok - S.learned[b.id].ok) || (S.learned[a.id].d < S.learned[b.id].d ? -1 : 1))[0];
  }
  function openLearn(html) {
    hush(); $("#modalBody").innerHTML = html;
    if (!$("#modal").open) $("#modal").showModal();
    $("#modal").scrollTop = 0; $("#learn h2").focus();
  }
  // Záložka Vzdělávání: krátké lekce pro sebe a příprava na zkoušku výživové poradkyně
  let learnPart = "lessons", QZ = null;
  const studyDone = m => m.q.filter((_, i) => S.study[`${m.id}.${i}`] === 1).length;
  // Hledání v celém Vzdělávání: bez háčků, na velikosti písmen nezáleží a koncovka slova se odřízne (železo najde i železa, cukrovka i cukrovce)
  let learnQ = "";
  const stems = q => fold(q).split(/[^a-z0-9]+/).filter(Boolean).map(w => new RegExp("(^|[^a-z0-9])" + (w.length < 3 ? w + "(?![a-z0-9])" : w.length > 3 ? w.slice(0, 3) + w.slice(3).replace(/[aeiouy]+$/, "").replace(/k$/, "[kc]") : w)));
  const plain = s => s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
  function snippet(t, re) {
    const f = fold(t), m = f.length === t.length && re.map(r => r.exec(f)).filter(Boolean).map(x => ({ index: x.index + x[1].length })).sort((a, b) => a.index - b.index)[0];
    if (!m) return esc(t.slice(0, 140)) + (t.length > 140 ? "…" : "");
    const a = m.index < 60 ? 0 : t.lastIndexOf(" ", m.index - 40) + 1, z = m.index + (/^[a-z0-9]+/.exec(f.slice(m.index)) || [""])[0].length, e = z + 100 >= t.length ? t.length : t.lastIndexOf(" ", z + 100);
    return `${a ? "…" : ""}${esc(t.slice(a, m.index))}<mark>${esc(t.slice(m.index, z))}</mark>${esc(t.slice(z, Math.max(e, z)))}${e < t.length ? "…" : ""}`;
  }
  function findLearn(q) {
    const re = stems(q); if (!re.length) return [];
    const S3 = window.STUDY, E = window.EXAM, go = (a, id, n, t, h) => ({ n, t, a, id, h });
    const text = (a, m) => [go(a, m.id, m.name, m.notes.map(plain).join(" ")), ...(m.more || []).map(([h, t]) => go(a, m.id, h, t, h))];
    const groups = [["📖 Pojmy", window.TERMS.map(([n, t]) => ({ n, t }))],
      ["📘 Výklad", [...S3.flatMap(m => text("study", m)), ...E.flatMap(m => text("ew", m))]],
      ["📚 Lekce", window.LESSONS.map(l => go("lesson", l.id, l.name, [...l.p, l.tip].join(" ")))],
      ["💪 Svaly", window.MUSCLES.map(m => go("muscle", m.id, m.name, `${m.lat}. ${m.la}. ${m.where} ${m.does} ${m.err} ${m.stretch}`))],
      ["🗣️ Ústní otázky", window.ORAL.map(o => go("eo", o.id, o.q, o.a.join(" ")))],
      ["❓ Otázky z testů", [...S3, ...E, window.MUSCLE_QUIZ].flatMap(m => m.q.map(x => ({ n: x[0], t: `${x[1][0]}. ${x[2]}`, ask: 1 })))]];
    const hit = s => { const f = fold(s); return re.every(r => r.test(f)); };
    return groups.map(([g, l]) => [g, l.filter(x => hit(x.n + " " + x.t)).map(x => ({ ...x, top: hit(x.n) })).sort((a, b) => b.top - a.top)]).filter(g => g[1].length)
      .map(([g, l]) => [g, l.map(x => x.ask ? `<li><details class="case"><summary>${esc(x.n)}</summary><p>${nbUnits(esc(x.t))}</p></details></li>`
        : x.a ? `<li><button type="button" data-${x.a}="${x.id}"${x.h ? ` data-fh="${esc(x.h)}"` : ""}><span><b>${esc(x.n)}</b><span class="fsnip">${snippet(x.t, re)}</span></span></button></li>`
        : `<li class="fterm"><b>${esc(x.n)}</b><span class="fsnip">${esc(x.t)}</span></li>`)]);
  }
  // ---------- hledání v celé appce ----------
  // [název, další slova, záložka, co otevřít]: "#id" nebo "h:nadpis" se ukáže, "c:výběr" se klepne. gym/part/week přepnou část záložky.
  const APP_MAP = [
    ["🍽️ Jídelníček na dnes", "plán den snědeno jídlo dneska", "plan", ""], ["📅 Celý týden", "přehled týden jídelníček", "plan", "c:[data-pv=\"week\"]"], ["🗓️ Jídelníček na celý měsíc", "přehled měsíc čtyři týdny", "plan", "c:[data-pv=\"month\"]"], ["🔎 Je týden vyvážený?", "kontrola bílkoviny vláknina ryba šunka", "plan", "#weekCheck", { week: 1 }],
    ["🖨️ Vytisknout týden", "tisk papír lednice", "plan", "c:[data-pv=\"week\"]"], ["🗓️ Neděle krok za krokem", "příprava rozmrazit objednat uvařit dopředu krabičky víkend", "plan", "c:[data-sunday]"], ["🧊 Maso na týden", "sous-vide zamrazit mrazák naložit rozmrazit", "plan", "c:[data-meat]"], ["🍳 Co kdy uvařit", "tisk vaření rozpis", "plan", "m:[data-cookprint]"], ["📖 Tisk s recepty", "papír postupy", "plan", "m:[data-printrec]"],
    ["🌱 Můj strom a návyky", "návyk rytmus body úroveň odkliknout denně spánek", "plan", "c:[data-grow]"], ["✨ Nový týden", "sestavit vygenerovat jídelníček", "plan", "c:[data-gen]"], ["🥩 Jiné maso než kuřecí", "hovězí vepřové kachna krůta vyměnit kuře", "plan", "c:[data-other]"], ["🍽️ Jídlo kolem pohybu", "co jíst před během po běhu před fitkem po tréninku nalačno načasování", "plan", "c:[data-fuel]"], ["💊 Vitamíny a doplňky", "vitamin protein prášek hořčík magnesium elektrolyty kreatin omega železo co brát", "plan", "c:[data-sup]"], ["❄️ Roční období", "sezóna jaro léto podzim zima", "plan", "c:[data-season]"], ["🍴 Jím venku", "restaurace hospoda oběd", "plan", "c:[data-out]"], ["😮 Mám hlad", "chuť mlsná svačina jídlo", "plan", "c:[data-hungry]"], ["📝 Poznámky k týdnu", "napsat poznámka chutnalo zbylo", "plan", "#notes"], ["🏆 Výzva týdne", "úkol motivace", "plan", "#chal"], ["⏱️ Nestihla jsem navařit", "rychlé záchrana deset minut", "plan", "c:[data-rescue]"], ["➕ Snědla jsem něco navíc", "zapsat kalorie mlsání hlas", "plan", "c:[data-alt=\"x\"]"],
    ["🛒 Nákupní seznam", "koupit obchod rohlík", "shop", ""], ["🏷️ Ušetřit podle akcí", "sleva levně rohlík akce", "shop", "#saleBox"], ["🛒 Jsem v obchodě", "jen co chybí košík", "shop", "#shopModeBtn"], ["🥬 Čtvrteční dokup", "čerstvé zelenina dvakrát", "shop", "#late"], ["🧂 Koření", "dochucení doma", "shop", "#spices"],
    ["⚖️ Zapsat váhu", "vážení kilo", "weight", "h:Zapsat vážení"], ["📏 Míry", "pas boky obvod centimetr", "weight", "h:Míry"], ["🌸 Cyklus u váhy", "menstruace perioda", "weight", "#cycle"], ["🎁 Moje odměny", "mezicíl dárek", "weight", "#rewards"], ["📊 Týden v kostce", "shrnutí", "weight", "#sumcard"], ["📊 Měsíc v kostce", "shrnutí měsíční přehled", "weight", "#monthcard"], ["📈 Grafy", "vývoj váhy kolik jím hýbu graf", "weight", "h:Vývoj váhy"], ["🏅 Odznaky", "úspěchy", "weight", "h:Odznaky"], ["📄 Přehled do PDF", "tisk doktor lékař", "weight", "h:Přehled do PDF"], ["👖 Zkušební kousek", "džíny kalhoty oblečení", "weight", "#fitCard"], ["💛 Proč to dělám", "motivace důvod", "weight", "#whyCard"], ["📸 Fotky postupu", "fotografie před a po", "weight", "#photos"],
    ["🥕 Co se zbytky", "lednice suroviny", "recipes", "c:[data-leftopen]"], ["📊 Kde co najdu", "bílkoviny vláknina levné žebříček", "recipes", "c:#view [data-tops]"], ["🥣 Omáčky a zálivky", "dresink dip salsa", "recipes", "c:#view [data-sauces]"], ["✍️ Vlastní recept", "přidat můj", "recipes", "c:[data-newrec]"], ["🍟 Recepty do fritézy", "horkovzdušná airfryer", "recipes", "c:[data-rf=\"🍟 Fritéza\"]"], ["🌡️ Sous-vide recepty", "maso vakuum", "recipes", "c:[data-rf=\"🌡️ Sous-vide\"]"],
    ["🏋️ Dnešní trénink", "fitko cviky stroje série váhy", "gym", "#todayGym"], ["🏠 Cvičení doma", "gumy činky domácí pamela video", "gym", "#todayGym", { gym: "D" }], ["▶ Pamela na tenhle týden", "pamela reif video plán domácí cvičení", "gym", "#pamTip", { gym: "D" }], ["🛍️ Co dokoupit na cvičení", "pomůcky guma domů", "gym", "#gear", { gym: "D" }], ["🤸 Rozcvička a krátké sestavy", "zahřátí protažení pauza počítač večer ráno", "gym", "#routines"], ["🌀 Válec s časovačem", "roller masáž uvolnění lýtka záda", "gym", "#routines"], ["🔁 Domácí kruháče", "časovač kardio břicho zadek ramena ruce činky", "gym", "#routines"], ["🚶 Chození", "procházka kroky minuty", "gym", "h:Chození"], ["👟 Tréninky na pásu", "chodící pás plán týden", "gym", "#belt"], ["🔊 Moje rychlosti a hlas na pásu", "rychlost km kilometr mluvit nahlas", "gym", "#beltSet"], ["👟 Jak cvičit na pásu", "sklon rychlost nástup držení těla chyby technika", "gym", "#beltHow"], ["🗺️ Celý plán pohybu", "návod plán pás procházky posilovna doma běh týden etapy co cvičit", "gym", "c:[data-moveplan]"], ["📒 Moje běhy", "zapsat běh záznam kilometry km tempo deník", "gym", "#runLog"], ["🏃 Běhání", "běh běžet rozběhat tempo rychlost příprava", "gym", "#run"], ["🩹 Něco mě bolí", "bolest koleno záda rameno", "gym", "#pain"], ["💢 Bolí mě svaly po cvičení", "namožené namoženina svalovka horečka", "gym", "c:[data-sore]"], ["⏱️ Mám málo času", "krátký trénink rychle 20 minut zkrátit", "gym", "#gwShort", { gym: "A" }], ["📈 Graf u každého cviku", "jak se zlepšuju váhy pokrok", "gym", "#progCard"], ["🔊 Hlas při cvičení", "mluvit nahlas říkat cviky", "gym", "#routines"], ["📏 Měsíční test kondice", "síla rovnováha židle", "gym", "#kond"], ["🏆 Moje rekordy", "nejvíc váha", "gym", "#records"],
    ["📚 Lekce", "číst minuta", "learn", "", { part: "lessons" }], ["🤔 Pravda, nebo mýtus", "kvíz", "learn", "c:#view [data-myth]", { part: "lessons" }], ["🖼️ Výživa v obrázcích", "talíř ruka porce cukr kostky video videa názorně", "learn", "c:#view .picstart [data-pics]", { part: "study" }], ["🎓 Výživa do hloubky", "témata studium otázky", "learn", "", { part: "study" }], ["👀 Správně a špatně", "chyby u cviků technika najdi chybu", "learn", "c:#view [data-formgame]", { part: "muscles" }], ["🍽️ Trávicí soustava", "orgány žaludek střevo játra žlučník slinivka dvanáctník vstřebávání trávení", "learn", "#digest", { part: "study" }], ["🧍 Držení těla", "páteř skolióza kyfóza lordóza kulatá záda postava zkrácené oslabené svaly", "learn", "#postures", { part: "muscles" }], ["🎯 Poznej sval", "svaly poznat hra kvíz postava anatomie", "learn", "c:#view [data-mg]", { part: "muscles" }], ["🃏 Kartičky pojmů", "slovníček učit", "learn", "c:#view [data-cards]", { part: "study" }], ["🥕 Tipni si kalorie", "odhad hra kvíz bílkoviny", "learn", "c:#view [data-tipgame]", { part: "lessons" }], ["🏷️ Přečti etiketu", "obal složení alergeny tvrzení", "learn", "c:#view [data-labels]", { part: "study" }], ["📊 Co už mi jde", "slabá místa body pokrok zkouška", "learn", "#weakCard", { part: "exam" }], ["🗣️ Zkoušení do sluchátek", "poslech otázky nahlas chůze", "learn", "#examPlan", { part: "exam" }], ["⚡ Rychlé počty", "výpočty příklady bmi", "learn", "c:#view [data-math]", { part: "study" }], ["💪 Svaly", "partie anatomie", "learn", "", { part: "muscles" }], ["📝 Zkouška", "komise ústní písemná certifikát plán", "learn", "", { part: "exam" }],
    ["⚙️ Moje údaje a cíle", "výška věk aktivita kalorie začátek", "profile", "h:Moje údaje"], ["👫 Jména a porce", "manžel partner", "profile", "#names"], ["💾 Záloha a přenos do mobilu", "data icloud soubor uložit načíst", "profile", "#storage"], ["🔠 Velikost písma a vzhled", "tmavý režim fialová noc větší tlačítka", "profile", "#appcard"]
  ];
  let appQ = "";
  function appHits(q) {
    const re = stems(q); if (!re.length) return "";
    const hit = x => { const f = fold(x); return re.every(y => y.test(f)); }, out = [];
    const best = l => l.map(x => ({ ...x, top: hit(x.n) })).sort((a, b) => b.top - a.top);
    const place = best(APP_MAP.map((m, i) => ({ n: m[0], t: m[1], i })).filter(x => hit(`${x.n} ${x.t}`)));
    if (place.length) out.push(["📍 V appce", place.map(x => `<li><button type="button" data-af="${x.i}"><span><b>${esc(x.n)}</b></span></button></li>`)]);
    const rec = best(catalog().map(e => ({ n: e.dish, t: e.items.map(i => i[0]).join(" "), m: e.meal })).filter(x => hit(`${x.n} ${x.t}`)));
    if (rec.length) out.push(["🍽️ Recepty", rec.map(x => `<li><button type="button" data-afrec="${esc(x.n)}"><span><b>${esc(x.n)}</b><span class="fsnip">${esc(x.m)}</span></span></button></li>`)]);
    const ex = Object.keys(window.GYM_HOWTO).filter(hit);
    if (ex.length) out.push(["🏋️ Cviky", ex.map(n => `<li><details class="case"><summary>${esc(n)}</summary>${gymVideo(n)}<ol>${window.GYM_HOWTO[n].slice(0, 2).map(x => `<li>${esc(x)}</li>`).join("")}</ol><p>⚠️ ${esc(window.GYM_HOWTO[n][2])}</p></details></li>`)]);
    out.push(...findLearn(q));
    const n = out.reduce((a, g) => a + g[1].length, 0);
    return `<p class="small muted" role="status">${n ? `Nalezeno: ${n}` : "Nic jsem nenašla. Zkus jiné nebo kratší slovo."}</p>${out.map(([h, l]) => `<h3 class="pickh">${h} <span class="small muted">${l.length}</span></h3><ul class="llist lfl">${l.slice(0, 6).join("")}</ul>${l.length > 6 ? `<details class="xdet"><summary>Dalších ${l.length - 6}</summary><ul class="llist lfl">${l.slice(6, 60).join("")}</ul></details>` : ""}`).join("")}`;
  }
  const appMapHTML = () => { const T = { plan: "Jídelníček", shop: "Nákup", weight: "Postup", recipes: "Recepty", gym: "Fitko", learn: "Vzdělávání", profile: "Profil" };
    return `<p class="small muted">Tohle všechno appka umí. Klepnutím tam skočíš.</p>${Object.entries(T).map(([t, n]) => `<details class="xdet"><summary>${n}</summary><ul class="llist lfl">${APP_MAP.map((m, i) => m[2] === t ? `<li><button type="button" data-af="${i}"><span>${esc(m[0])}</span></button></li>` : "").join("")}</ul></details>`).join("")}`; };
  function openFind() {
    $("#modalBody").innerHTML = `<div id="appfind"><h2>🔎 Hledat v appce</h2><input class="inp search" id="aq" type="search" enterkeyhint="search" autocomplete="off" placeholder="třeba tuňák, záda nebo tisk" aria-label="Co hledáš" value="${esc(appQ)}"><div id="afound"></div></div>`;
    drawApp(); if (!$("#modal").open) $("#modal").showModal(); $("#aq").focus(); $("#aq").select();
  }
  function drawApp() { $("#afound").innerHTML = fold(appQ).length > 1 ? appHits(appQ) : appMapHTML(); }
  $("#modal").addEventListener("input", e => { if (e.target.id === "aq") { appQ = e.target.value; drawApp(); } });
  $("#findBtn").addEventListener("click", openFind);
  function goPlace([, , tab, act, o = {}]) {
    $("#modal").close(); if (o.gym) { gymSel = o.gym; homeMode = "own"; } else if (tab === "gym" && gymSel === "D") gymSel = null; if (o.part) learnPart = o.part; if (tab === "learn") learnQ = "";
    if (act === "#spices") spOpen = true;
    setTab(tab, /^#(todayGym|pain|gear)$/.test(act)); if (tab === "plan") { const v = $(`[data-pv="${o.week ? "week" : "day"}"]`); if (v) v.click(); const d = $("#view [data-today]"); if (d && !o.week && !act.includes("data-pv")) d.click(); } if (!act) return;
    const kind = act.slice(0, 2);
    if (kind === "c:") { const x = $(act.slice(2)); return x ? x.click() : say("Tohle se ukáže u oběda a večeře, dokud je nemáš snědené."); }
    const el = kind === "m:" ? $(act.slice(2)) : kind === "h:" ? [...document.querySelectorAll("#view h2, #view summary")].find(x => x.textContent.includes(act.slice(2))) : $(act); if (!el) return;
    for (let d = el.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
    const box = kind === "m:" ? el : el.closest(".card") && !el.id ? el.closest(".card") : el;
    window.scrollTo(0, box.getBoundingClientRect().top + scrollY - $(".top").offsetHeight - 12);
    box.classList.remove("flashy"); void box.offsetWidth; box.classList.add("flashy");
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-af], [data-afrec]"); if (!b) return;
    if (b.dataset.afrec != null) return showRecipe(b.dataset.afrec);
    goPlace(APP_MAP[+b.dataset.af]);
  });
  function drawFind() {
    const on = fold(learnQ).length > 1, box = $("#lfound");
    [...$("#view").children].forEach(x => { if (!x.classList.contains("lfind") && x !== box) x.classList.toggle("fhide", on); });
    if (!on) { box.innerHTML = ""; return; }
    const g = findLearn(learnQ), n = g.reduce((x, y) => x + y[1].length, 0), ul = l => `<ul class="llist lfl">${l.join("")}</ul>`;
    box.innerHTML = `<div class="card"><p class="small muted" role="status">${n ? `Nalezeno: ${n}` : "Nic jsem nenašla. Zkus jiné nebo kratší slovo."}</p>${g.map(([h, l]) => `<h3 class="pickh">${h} <span class="small muted">${l.length}</span></h3>${ul(l.slice(0, 5))}${l.length > 5 ? `<details class="xdet"><summary>Ukázat dalších ${l.length - 5}</summary>${ul(l.slice(5))}</details>` : ""}`).join("")}</div>`;
  }
  $("#view").addEventListener("input", e => { if (e.target.id === "lq") { learnQ = e.target.value; drawFind(); } });
  function renderLearn() {
    const old = $("#view .lfind"), had = old && old.contains(document.activeElement); // políčko zůstane stejné, aby se při překreslení neztratilo, co se zrovna píše
    learnView();
    $("#view").insertAdjacentHTML("afterbegin", `<div id="lfound"></div>`);
    if (old) $("#view").prepend(old);
    else $("#view").insertAdjacentHTML("afterbegin", `<div class="lfind"><input class="inp search" id="lq" type="search" enterkeyhint="search" autocomplete="off" placeholder="🔎 Hledat, třeba železo" aria-label="Hledat ve Vzdělávání" value="${esc(learnQ)}"></div>`);
    if (had) $("#lq").focus({ preventScroll: true });
    drawFind();
  }
  function learnView() {
    const L = window.LESSONS, T = window.LESSON_TOPICS, M = window.STUDY, done = L.filter(l => S.learned[l.id]).length, nx = nextLesson();
    const head = `<div class="viewbar"><div class="seg lseg" role="group" aria-label="Co se učit"><button type="button" data-lpart="lessons" class="${learnPart === "lessons" ? "on" : ""}">Lekce</button><button type="button" data-lpart="study" class="${learnPart === "study" ? "on" : ""}">Výživa</button><button type="button" data-lpart="muscles" class="${learnPart === "muscles" ? "on" : ""}">Svaly</button><button type="button" data-lpart="exam" class="${learnPart === "exam" ? "on" : ""}">Zkouška</button></div></div>`;
    if (learnPart === "exam") { // rozbalené seznamy zůstanou otevřené i po zavření testu nebo klienta
      const V = $("#view"), was = V.querySelector("#examPlan") ? [...V.querySelectorAll("details")].map(d => d.open) : [];
      V.innerHTML = head + examHTML();
      V.querySelectorAll("details").forEach((d, i) => { if (was[i]) d.open = true; });
      return;
    }
    if (learnPart === "muscles") { $("#view").innerHTML = head + musclesHTML(); return; }
    if (learnPart === "lessons") {
      $("#view").innerHTML = head + `<div class="card"><h2>📚 Nauč se něco za minutu</h2>
        <p class="small muted">Přečteno ${done} z ${L.length}. Můžeš přeskakovat a vracet se, jak chceš.</p>
        ${done === L.length ? `<p class="note">🎉 <b>Všechny lekce máš přečtené.</b> Teď stačí pár minut opakování denně, aby ti to zůstalo v hlavě.</p><button type="button" class="btn wide" data-daily>🔁 Dnešní opakování</button><button type="button" class="btn sec wide" data-lpart="exam">🎓 Pokračovat plánem na zkoušku</button>` : ""}
        <button type="button" class="btn sec wide" data-myth style="margin-bottom:8px">🤔 Pravda, nebo mýtus?${S.study.myth ? ` Nejlíp ${S.study.myth} z 10` : ""}</button>
        <button type="button" class="btn sec wide" data-tipgame style="margin-bottom:8px">🥕 Tipni si kalorie${S.study.tip ? ` Nejlíp ${S.study.tip} z 10` : ""}</button>
        <button type="button" class="btn wide" data-lesson="${nx.id}">${done === L.length ? "🔁 Zopakovat" : "▶ Teď se hodí"}: ${esc(nx.name)}</button>
        ${Object.entries(T).map(([k, v]) => { const l = L.filter(x => x.t === k); return `<details class="xdet ltopic" data-ltopic="${k}"${openTopics.has(k) ? " open" : ""}><summary style="--w:${r0(l.filter(x => S.learned[x.id]).length / l.length * 100)}%">${v.icon} ${v.name} <span class="small muted">${l.filter(x => S.learned[x.id]).length} z ${l.length}</span></summary>
        <ul class="llist">${l.map(x => { const r = S.learned[x.id]; return `<li><button type="button" data-lesson="${x.id}"><span aria-hidden="true">${v.icon}</span><span>${esc(x.name)}</span><span class="small muted">${r ? r.ok ? "✓ umím" : "🔁 zopakovat" : ""}</span></button></li>`; }).join("")}</ul></details>`; }).join("")}</div>`;
      return;
    }
    const mods = l => `<ul class="llist">${l.map(m => { const d = studyDone(m); return `<li><button type="button" data-study="${m.id}"><span aria-hidden="true">${m.icon}</span><span>${esc(m.name)}</span><span class="small muted">${d === m.q.length ? "✓ umím" : `${d} / ${m.q.length}`}</span></button></li>`; }).join("")}</ul>`;
    // skupiny jsou sbalené, otevřené zůstanou otevřené i po návratu z tématu
    const fold = (k, name, n, html) => `<details class="xdet ltopic" data-ltopic="s-${k}"${openTopics.has("s-" + k) ? " open" : ""}><summary>${name} <span class="small muted">${n}</span></summary>${html}</details>`;
    const grp = (k, name, l) => fold(k, name, `${l.filter(m => studyDone(m) === m.q.length).length} z ${l.length}`, mods(l)), next = M.find(m => studyDone(m) && studyDone(m) < m.q.length) || M.find(m => !studyDone(m));
    const all = M.reduce((x, m) => x + m.q.length, 0), ok = M.reduce((x, m) => x + studyDone(m), 0), bad = badQ().length;
    $("#view").innerHTML = head + `<div class="card"><h2>🎓 Příprava na výživovou poradkyni</h2>
      <p class="small muted">${M.length} témat ke zkoušce i nad její rámec. Umíš ${ok} z ${all} otázek.</p>
      <div class="lbar"><i style="width:${r0(ok / all * 100)}%"></i></div>
      <div class="row lchips"><button type="button" class="btn" data-exam>📝 Rychlá zkouška (24 otázek)</button>${bad ? `<button type="button" class="btn sec" data-badq>🔁 Moje chyby (${bad})</button>` : ""}</div>
      ${S.study.exam ? `<p class="small">Nejlepší zkouška nanečisto: <b>${S.study.exam} %</b>${S.study.exam >= 80 ? " ✓" : ", potřebuješ 80 %"}</p>` : ""}
      ${next ? `<button type="button" class="btn sec wide" data-study="${next.id}">▶ ${studyDone(next) ? "Pokračovat" : "Další téma"}: ${esc(next.name)}</button>` : ""}
      ${grp("zaklad", "Základ ke zkoušce", M.filter(m => !m.deep))}${grp("hloubka", "Do hloubky", M.filter(m => m.deep))}</div>
      <div class="card picscard"><h2>🖼️ Výživa v obrázcích</h2><div class="picstart">${Object.entries(PICS0).map(([x, t]) => `<button type="button" data-pics="${x}"><span aria-hidden="true">${t.split(" ")[0]}</span>${esc(t.replace(/^\S+ /, ""))}</button>`).join("")}</div>
        <div class="row lchips" style="margin-bottom:0"><button type="button" class="chip" data-pics="vit">🍊 Vitaminy</button><button type="button" class="chip" data-pics="video">🎬 Videa</button><button type="button" class="chip" data-picgame>🎲 Hra</button></div></div>
      ${digestCard()}<div class="card"><h2>🧮 Procvičit praxi</h2><p class="small muted">U zkoušky počítáš a mluvíš s klientem. Tady si to vyzkoušíš nanečisto.</p>
        <button type="button" class="btn wide" data-client>Spočítat cvičného klienta</button>
        <button type="button" class="btn sec wide" data-math style="margin-top:8px">⚡ Rychlé počty</button>
        <button type="button" class="btn sec wide" data-labels style="margin-top:8px">🏷️ Přečti etiketu${S.study.label ? ` (nejlíp ${S.study.label} z 10)` : ""}</button>
        ${fold("situace", "Co bys řekla?", `${window.CASES.length} situací`, window.CASES.map(([q, a]) => `<details class="case"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join(""))}</div>
      <div class="card"><h2>📖 Slovníček pojmů</h2><p class="small muted">${window.TERMS.length} slov, která se ti u zkoušky hodí.</p>${(d => `<button type="button" class="btn wide" data-cards>🃏 ${d ? `Kartičky: ${d} na dnešek` : "Kartičky: dnes hotovo, projet navíc"}</button><p class="small muted">Umíš ${cardsKnown()} z ${window.TERMS.length}. Co nevíš, přijde znovu brzy, co víš, až za pár dní.</p>`)(cardsDue().length)}${fold("slova", "Všechna slova podle písmen", window.TERMS.length, terms())}</div>`;
  }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const bank = id => [...window.STUDY, ...window.EXAM, window.MUSCLE_QUIZ].find(x => x.id === id);
  const qOf = id => { const [m, i] = id.split("."); return bank(m).q[+i]; };
  const badQ = () => [...window.STUDY, ...window.EXAM].flatMap(m => m.q.map((_, i) => `${m.id}.${i}`)).filter(id => S.study[id] === 0);
  const moreHTML = m => m.more ? `<h3 class="pickh">📖 Podrobný výklad</h3><div class="smore">${m.more.map(([h, t]) => `<h4>${esc(h)}</h4><p>${nbUnits(esc(t))}</p>`).join("")}</div>` : "";
  const moreParts = m => (m.more || []).map(([h, t]) => `<b>${esc(h)}.</b> ${esc(t)}`);
  function terms() {
    const by = {};
    window.TERMS.slice().sort((a, b) => a[0].localeCompare(b[0], "cs")).forEach(t => { const c = /^ch/i.test(t[0]) ? "Ch" : t[0][0].toUpperCase(); (by[c] = by[c] || []).push(t); });
    return Object.entries(by).map(([c, l]) => `<details class="xdet"><summary>${c} <span class="small muted">${l.length}</span></summary><dl class="terms">${l.map(([n, x]) => `<dt>${esc(n)}</dt><dd>${esc(x)}</dd>`).join("")}</dl></details>`).join("");
  }
  function showStudy(id) {
    const m = window.STUDY.find(x => x.id === id), deep = m.more ? [] : window.EXAM.filter(e => e.old.some(o => o.startsWith(id + ".")));
    openLearn(`<div id="learn"><h2 tabindex="-1">${m.icon} ${esc(m.name)}</h2><ul class="snotes">${m.notes.map(n => `<li>${n}</li>`).join("")}</ul>${moreHTML(m)}
      ${deep.length ? `<h3 class="pickh">📖 Podrobný výklad po částech</h3><ul class="llist">${deep.map(e => `<li><button type="button" data-ew="${e.id}"><span aria-hidden="true">📘</span><span>${esc(e.name)}</span><span class="small muted">${okIn(e)} / ${poolOf(e).length}</span></button></li>`).join("")}</ul>` : ""}
      ${playBtn("m:" + m.id)}<button type="button" class="btn wide" data-squiz="${m.id}">Vyzkoušet se (${m.q.length} otázek)</button></div>`);
  }
  // ---------- plán na zkoušku 69-042-N ----------
  // Opakování v rostoucích odstupech: rep[id] = [stupeň, kdy znovu]. Chyba vrací otázku na zítřek.
  const REP_DAYS = [1, 3, 7, 16, 35, 90];
  const plusDays = n => iso(tOf(todayISO()) + n * DAY_MS);
  function note(id, ok) {
    S.study[id] = ok ? 1 : 0;
    const r = S.rep[id], today = todayISO();
    if (!ok) S.rep[id] = [0, plusDays(REP_DAYS[0])];
    else if (!r || r[1] <= today) { const b = Math.min(r ? r[0] + 1 : 1, REP_DAYS.length - 1); S.rep[id] = [b, plusDays(REP_DAYS[b])]; }
  }
  const poolOf = e => [...e.old, ...e.q.map((_, i) => `${e.id}.${i}`)];
  const examW = id => window.EXAM.find(x => x.id === id), oralOf = id => window.ORAL.find(x => x.id === id), modelOf = id => window.MODELS.find(x => x.id === id);
  const okIn = e => poolOf(e).filter(id => S.study[id] === 1).length;
  const wDone = e => okIn(e) >= poolOf(e).length * .8;
  const isOk = id => S.study[id] === 1;
  const weekParts = p => [...p.w.map(id => ({ a: "ew", id, n: examW(id).name, t: "test", ok: wDone(examW(id)) })), ...p.o.map(id => ({ a: "eo", id, n: oralOf(id).q, t: oralOf(id).how, ok: isOk(id) })),
    ...[].concat(p.m || []).map(id => ({ a: "em", id, n: "Modelový klient: " + modelOf(id).name, t: "výpočet", ok: isOk(id) })), ...(p.full ? [{ a: "sim", id: "", n: "Celý test na 75 otázek", t: "75 minut", ok: !!S.study.pass }] : [])];
  const planWeek = () => window.EXAM_PLAN.findIndex(p => weekParts(p).some(x => !x.ok));
  // Dnešních 10 otázek: nejdřív ty, na které přišel čas, potom nové z týdne, kde zrovna je
  function dailyIds() {
    const today = todayISO(), all = [...new Set([...window.EXAM.flatMap(poolOf), ...window.STUDY.flatMap(m => m.q.map((_, i) => `${m.id}.${i}`))])];
    const due = all.filter(id => S.rep[id] ? S.rep[id][1] <= today : S.study[id] != null).sort((a, b) => S.study[a] - S.study[b]);
    const w = planWeek(), now = w < 0 ? [] : window.EXAM_PLAN[w].w.flatMap(id => poolOf(examW(id)));
    const fresh = l => shuffle(l.filter(id => S.study[id] == null));
    return [...new Set([...due.slice(0, 10), ...fresh(now), ...fresh(all)])].slice(0, 10);
  }
  // ---------- dnešní učení: opakování, kousek jednoho tématu a jedna ústní otázka ----------
  // S.study.day = { d: den, w: bod testu, o: ústní otázka, r / t / s: 1 = hotový krok }. Téma i otázka zůstanou celý den stejné.
  let dayOral = "";
  function dayPlan() {
    const d = S.study.day, today = todayISO();
    if (d && d.d === today && examW(d.w) && oralOf(d.o)) return d;
    const w = planWeek(), P = w < 0 ? { w: [], o: [] } : window.EXAM_PLAN[w];
    const seed = l => l[Math.round(tOf(today) / DAY_MS) % l.length].id; // stejná volba při každém překreslení
    const topic = P.w.find(id => !wDone(examW(id))) || (weakList()[0] || {}).id || seed(window.EXAM), todo = window.ORAL.filter(o => !isOk(o.id));
    return { d: today, w: topic, o: P.o.find(id => !isOk(id)) || seed(todo.length ? todo : window.ORAL) };
  }
  const DAY_STEPS = ["r", "t", "s"], dayNext = () => { const d = dayPlan(); return DAY_STEPS.find(k => !d[k] && (k !== "r" || dailyIds().length)); };
  const dayMark = k => { S.study.day = Object.assign({}, dayPlan(), { [k]: 1 }); save(); };
  // Z tématu 8 otázek: nejdřív ty, které nevěděla, potom nové, nakonec už zvládnuté
  const topicIds = id => shuffle(poolOf(examW(id))).sort((a, b) => rank(a) - rank(b)).slice(0, 8), rank = id => S.study[id] === 0 ? 0 : S.study[id] == null ? 1 : 2;
  const DAY_GO = { r: "opakování", t: "dnešní téma", s: "ústní otázka" };
  const dayBtn = () => { const n = dayNext(); return n ? `<button type="button" class="btn wide" data-dgo="${n}">Dál: ${DAY_GO[n]} →</button>` : `<p class="note">🎉 <b>Dnešní učení máš hotové.</b> Zítra na tebe čeká další kousek.</p>`; };
  function dayGo(k) {
    const d = S.study.day = dayPlan(); save();
    if (k === "r") return startQuiz("Dnešní opakování", shuffle(dailyIds()), false, "r");
    if (k === "s") { showOral(d.o); dayOral = d.o; return; }
    const e = examW(d.w);
    openLearn(`<div id="learn"><p class="small muted">Dnešní téma · v testu ${e.test} otázek</p><h2 tabindex="-1">${esc(e.name)}</h2><p class="small">Přečti si to jednou v klidu. Potom přijde 8 otázek.</p><ul class="snotes">${e.notes.map(x => `<li>${nbUnits(x)}</li>`).join("")}</ul>${moreHTML(e)}
      ${playBtn("w:" + d.w)}<button type="button" class="btn wide" data-dgo="q">Vyzkoušet se (8 otázek)</button></div>`);
  }
  function dayHTML() {
    const d = dayPlan(), n = dayNext(), daily = dailyIds().length, any = DAY_STEPS.some(k => d[k]);
    const row = (attr, ok, name, t) => `<li><button type="button" ${attr}><span aria-hidden="true">${ok ? "✅" : "⬜"}</span><span>${esc(name)}</span><span class="small muted">${ok ? "hotovo" : t}</span></button></li>`;
    return `<div class="card" id="todayLearn"><h2>☀️ Dnešní učení</h2>
      <ul class="llist">${daily ? row("data-daily", d.r, "Opakování", `${daily} otázek`) : ""}${row('data-dgo="t"', d.t, examW(d.w).name, "nové téma")}${row('data-dgo="s"', d.s, oralOf(d.o).q, "nahlas")}</ul>
      ${n ? `<button type="button" class="btn wide" data-dgo="${n}">▶ ${any ? "Pokračovat" : "Začít (asi 20 minut)"}</button>` : `<p class="note">🎉 <b>Dnes máš hotovo.</b></p>`}</div>`;
  }
  // Tempo podle data zkoušky: kolik týdnů plánu zbývá a kolik je do zkoušky skutečných týdnů
  function paceText() {
    const left = window.EXAM_PLAN.filter(p => weekParts(p).some(x => !x.ok)).length, start = Math.max(tOf(todayISO()), planStartT() || 0), date = S.study.date;
    if (!left) return "Plán máš hotový.";
    if (!okDate(date || "") || date < todayISO()) return `Když uděláš jeden týden plánu za týden, budeš hotová kolem ${fmtDate(iso(start + left * 7 * DAY_MS))}. Nic se nestane, když se to protáhne.`;
    const days = Math.round((tOf(date) - tOf(todayISO())) / DAY_MS), wk = Math.max(0, Math.floor(Math.round((tOf(date) - start) / DAY_MS) / 7)), head = `Do zkoušky zbývá ${days} ${plural(days, "den", "dny", "dní")}. `;
    const T = n => `${n} ${plural(n, "týden", "týdny", "týdnů")}`;
    if (wk >= left) return head + (wk > left ? `Stíháš to, na opakování ti zbude ${T(wk - left)}.` : "Vychází to přesně, jeden týden plánu za týden.");
    return head + `Zbývá ti ${T(left)} plánu, takže to jedním týdnem plánu za týden nestihneš. ${wk && left / wk <= 2 ? `Dělej ${T(Math.ceil(left / wk))} plánu za týden.` : "Zvaž pozdější termín."}`;
  }
  const xli = x => `<li><button type="button" data-${x.a}="${x.id}"><span aria-hidden="true">${x.ok ? "✅" : "⬜"}</span><span>${esc(x.n)}</span><span class="small muted">${x.ok ? "hotovo" : x.t}</span></button></li>`;
  function examHTML() {
    const E = window.EXAM, O = window.ORAL, M = window.MODELS, P = window.EXAM_PLAN, w = planWeek();
    const nw = E.filter(wDone).length, no = O.filter(o => isOk(o.id)).length, nm = M.filter(m => isOk(m.id)).length;
    const oral = p => O.filter(o => o.part === +p);
    return `${dayHTML()}<div class="card" id="examPlan"><h2>🎓 Plán na zkoušku</h2>
      <p class="small muted">Přesně podle oficiálních požadavků na výživovou poradkyni (69-042-N).</p>
      <div class="lbar"><i style="width:${r0((nw + no + nm) / (E.length + O.length + M.length) * 100)}%"></i></div>
      <p class="xstat small"><span>Test: <b>${nw} / ${E.length}</b> bodů</span><span>Ústní: <b>${no} / ${O.length}</b></span><span>Klienti: <b>${nm} / ${M.length}</b></span></p>
      ${w < 0 ? `<p class="note">🎉 <b>Celý plán máš hotový.</b> Do zkoušky opakuj každý den a jednou týdně si dej celý test.</p>`
        : `<div class="xbox"><h3>Teď: ${w + 1}. týden, ${esc(P[w].name.toLowerCase())}</h3><ul class="llist">${weekParts(P[w]).map(xli).join("")}</ul><p class="small">👉 <b>Do praxe:</b> ${esc(P[w].task)}</p></div>
        <p class="small muted" id="pace">${paceText()}</p>
        <label class="small">Datum zkoušky, pokud ho znáš<input class="inp" type="date" id="examDate" min="${todayISO()}" max="${DATE_MAX}" value="${okDate(S.study.date || "") ? S.study.date : ""}"></label>`}
      ${speech ? `<button type="button" class="btn sec wide" data-play="week">🎧 Poslouchat ${w < 0 ? "ústní otázky" : "učivo týdne"}</button><button type="button" class="btn sec wide" data-hq="start">🗣️ Zkoušení do sluchátek</button>` : ""}</div>
      ${weakCard()}
      <div class="card"><h2>📝 Test jako u zkoušky</h2><p class="small muted">75 otázek, 75 minut. Potřebuješ 80 % celkem a v každém bodu aspoň polovinu. Odpovědi uvidíš až na konci.</p>
        <button type="button" class="btn wide" data-sim>${S.sim ? `▶ Pokračovat (${S.sim.ans.filter(x => x != null).length} z ${S.sim.ids.length})` : "Začít test"}</button>
        ${S.study.full != null ? `<p class="small">Nejlepší výsledek: <b>${S.study.full} %</b>${S.study.pass ? " ✓ prošla bys" : ""}</p>` : ""}</div>
      <div class="card"><h2>🗣️ Ústní a praktická část</h2><p class="small muted">Vylosuj si otázku, odpověz nahlas a pak si zkontroluj, co mělo zaznít.</p>
        <button type="button" class="btn wide" data-mock>🎤 Ústní nanečisto (3 otázky na čas)</button>
        ${S.study.oral != null ? `<p class="small">Nejlepší výsledek: <b>${S.study.oral} %</b></p>` : ""}
        <button type="button" class="btn sec wide" data-odraw>🎲 Vylosovat jednu otázku</button>
        ${Object.entries(window.EXAM_PARTS).filter(([k]) => oral(k).length).map(([k, n]) => `<details class="xdet"><summary>${esc(n)} <span class="small muted">${oral(k).filter(o => isOk(o.id)).length} / ${oral(k).length}</span></summary><ul class="llist">${oral(k).map(o => xli({ a: "eo", id: o.id, n: o.q, t: o.how, ok: isOk(o.id) })).join("")}</ul></details>`).join("")}</div>
      <div class="card"><h2>👤 Modeloví klienti</h2><p class="small muted">Přečti si zadání, spočítej ho na papír, sestav den a pak porovnej s řešením.</p>
        ${(m => m ? `<button type="button" class="btn wide" data-em="${m.id}">▶ ${esc(m.name)}</button>` : "")(M.find(m => !isOk(m.id)))}
        <details class="xdet" id="allModels"><summary>Všichni klienti <span class="small muted">${nm} / ${M.length}</span></summary><ul class="llist">${M.map(m => xli({ a: "em", id: m.id, n: m.name, t: "", ok: isOk(m.id) })).join("")}</ul></details></div>
      <details class="card howto"><summary>Celý plán na 16 týdnů</summary>${P.map((p, i) => `<details class="xdet"><summary>${weekParts(p).every(x => x.ok) ? "✅" : `${i + 1}.`} ${esc(p.name)}</summary><ul class="llist">${weekParts(p).map(xli).join("")}</ul><p class="small">👉 ${esc(p.task)}</p></details>`).join("")}</details>
      <details class="card howto"><summary>Všech 18 bodů testu</summary><ul class="llist">${E.map(e => xli({ a: "ew", id: e.id, n: e.name, t: `${okIn(e)} / ${poolOf(e).length}`, ok: wDone(e) })).join("")}</ul></details>
      <details class="card howto"><summary>Jak získat osvědčení</summary><ul class="small">
        <li>Appka tě připraví, osvědčení ale dát nemůže. To získáš po zkoušce u autorizované osoby.</li>
        <li>Zkouška se jmenuje <b>Výživový poradce / výživová poradkyně (69-042-N)</b>. Má test o 75 otázkách, ústní a praktickou část. V testu potřebuješ aspoň 80 % a zároveň aspoň polovinu v každé části.</li>
        <li>Prakticky se zkouší měření klienta, výpočet energie, jídelníček na den a vedení rozhovoru. To trénuj i s živým člověkem.</li>
        <li>Na celou zkoušku je 2 až 2,5 hodiny, z toho 75 minut na test. Zkouší dvoučlenná komise.</li>
        <li>Cenu a termíny má každý zkoušející jiné.</li>
        <li>Před placením kurzu si ověř, jestli tě opravdu připraví na tuhle zkoušku. Podmínky pro podnikání ti potvrdí živnostenský úřad.</li>
        <li>Výživová poradkyně radí zdravým lidem. Nemocné vede lékař a nutriční terapeut.</li></ul>
        <p class="small"><a href="https://www.narodnikvalifikace.cz/kvalifikace-1671-Vyzivovy_poradce_vyzivova_poradkyne/hodnotici-standard" target="_blank" rel="noopener">Oficiální požadavky a seznam zkoušejících</a></p></details>
      <div class="card"><h2>🖨️ Na papír</h2><div class="row lchips"><button type="button" class="btn sec" data-eprint="all">Vytisknout učivo</button><button type="button" class="btn sec" data-eprint="card">Prázdná karta klienta</button></div>
        <p class="small muted">Texty a otázky jsou připravené pro učení, nejsou to oficiální otázky a odborník je nekontroloval. Zákony se mění, před zkouškou si je ověř.</p>
        <details class="xdet"><summary>Podle čeho je učivo zkontrolované</summary><p class="small">Zákony a hlavní čísla základního učiva byly 27. 12. 2026 porovnané s těmito zdroji. U témat Do hloubky byly 29. 12. 2026 ověřené jen dávky vitaminů a minerálů a několik studií. U nejnovějších otázek k testu byla 1. 1. 2027 ověřená hlavní čísla a pravidla pro obaly. Ostatní, třeba anatomii a cvičení, si ověř v učebnici nebo kurzu. Zákony se mění, před zkouškou si přes odkazy zkontroluj, že platí stejné znění.</p><ul class="small srcs">${window.EXAM_SRC.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join("")}</ul></details></div>`;
  }
  const nbUnits = s => s.replace(/(\d) (?=(?:%|g|kg|mg|µg|kcal|ml|l|cm|°C|\d{3})(?![\wá-ž]))/g, "$1\u00a0"); // číslo a jednotka zůstanou na jednom řádku
  function showCriterion(id) {
    const e = examW(id), n = poolOf(e).length;
    openLearn(`<div id="learn"><p class="small muted">${esc(window.EXAM_PARTS[e.part])} · v testu ${e.test} otázek</p><h2 tabindex="-1">${esc(e.name)}</h2><ul class="snotes">${e.notes.map(x => `<li>${nbUnits(x)}</li>`).join("")}</ul>${id === "z3a" ? `<button type="button" class="btn sec wide" data-pg="all">🧍 Poznej držení těla na obrázku</button>` : ""}${id === "z2b" ? `<button type="button" class="btn sec wide" data-dg="all">🍽️ Poznej orgán na obrázku</button>` : ""}${moreHTML(e)}
      ${playBtn("w:" + id)}<button type="button" class="btn wide" data-equiz="${id}">Vyzkoušet se (${n} otázek)</button><p class="small muted">Umíš ${okIn(e)} z ${n}. Hotovo je od ${Math.ceil(n * .8)}.</p></div>`);
  }
  function showOral(id) {
    const o = oralOf(id);
    openLearn(`<div id="learn"><p class="small muted">${esc(window.EXAM_PARTS[o.part])} · ${o.how}</p><h2 tabindex="-1">${esc(o.q)}</h2>
      <p class="small">Mluv nahlas aspoň dvě minuty, jako bys seděla před komisí. Pak se podívej.</p>
      <button type="button" class="btn wide" data-oshow>Ukázat, co má zaznít</button>
      <div id="oans" hidden><h3 class="pickh">Body, které nesmí chybět</h3><ul class="snotes">${o.a.map(x => `<li>${nbUnits(esc(x))}</li>`).join("")}</ul>
        ${o.s ? `<h3 class="pickh">🎤 Celá odpověď před komisí</h3><div class="smore speech">${o.s.map(x => `<p>${nbUnits(esc(x))}</p>`).join("")}</div>` : ""}
        ${o.d ? `<h3 class="pickh">Na co se komise může doptat</h3>${o.d.map(([q, a]) => `<details class="xdet"><summary>${esc(q)}</summary><p>${nbUnits(esc(a))}</p></details>`).join("")}` : ""}${playBtn("o:" + id)}<div class="xnav"><button type="button" class="btn sec" data-ograde="0" data-oid="${id}">Ještě ne</button><button type="button" class="btn" data-ograde="1" data-oid="${id}">✓ Umím to říct</button></div></div></div>`);
  }
  // Losují se hlavně body, které ještě neumí
  function drawOral(not) {
    dayOral = "";
    const l = window.ORAL.filter(o => o.id !== not), todo = l.filter(o => !isOk(o.id));
    showOral(shuffle(todo.length ? todo : l)[0].id);
  }
  function modelCalc(m) {
    const bmr = 10 * m.kg + 6.25 * m.cm - 5 * m.age + (m.w ? -161 : 5), tdee = bmr * m.act, goal = tdee + m.k, b = m.kg * m.prot, t = goal * m.fat / 900, sum = { kcal: 0, b: 0, s: 0, t: 0 };
    const menu = m.menu.map(([n, ...x]) => { const l = []; for (let i = 0; i < x.length; i += 2) { const f = window.FOODS.find(y => y.n === x[i]); for (const k in sum) sum[k] += f[k] * x[i + 1] / 100; l.push(`${x[i]} ${x[i + 1]} g`); } return [n, l]; });
    return { bmi: m.kg / (m.cm / 100) ** 2, bmr, tdee, goal, b, t, s: (goal - b * 4 - t * 9) / 4, sum, menu };
  }
  // Čísla v obhajobě se berou z výpočtu, aby vždycky seděla
  const modelDef = (m, c) => (m.def || []).map(t => t.replace(/\{(\w+)\}/g, (_, k) => k === "bmi" ? r1(c.bmi) : r0(c[k])));
  function showModel(id) {
    const m = modelOf(id), c = modelCalc(m), row = (a, b, r) => `<tr><td>${a}${b ? `<br><span class="small muted">${b}</span>` : ""}</td><td><b>${r}</b></td></tr>`;
    openLearn(`<div id="learn"><h2 tabindex="-1">👤 ${esc(m.name)}</h2>
      <p><b>${m.w ? "Žena" : "Muž"}, ${m.age} let, ${m.cm} cm, ${m.kg} kg</b>, aktivita ${r1(m.act)}.</p><p>${esc(m.say)}</p>
      <p class="small"><b>Tvůj úkol:</b> spočítej BMI, bazální a celkový výdej, urči denní příjem a živiny, sestav jeden den a řekni, na co dáš pozor. Počítej ${r1(m.prot)} g bílkovin na kilo a ${m.fat} % energie z tuků.</p>
      <details class="xdet"><summary>Ukázat výpočet</summary><table class="xtab"><tbody>${row("BMI", "", r1(c.bmi))}${row("Bazální výdej", `10 × ${m.kg} + 6,25 × ${m.cm} − 5 × ${m.age} ${m.w ? "− 161" : "+ 5"}`, r0(c.bmr) + " kcal")}${row("Celkový výdej", `× ${r1(m.act)}`, r0(c.tdee) + " kcal")}${row("Denní příjem", m.k ? `${m.k > 0 ? "+" : "−"} ${Math.abs(m.k)} kcal podle cíle` : "stejně jako výdej", r0(c.goal) + " kcal")}${row("Bílkoviny", `${m.kg} × ${r1(m.prot)}`, r0(c.b) + " g")}${row("Tuky", `${m.fat} % energie ÷ 9`, r0(c.t) + " g")}${row("Sacharidy", "zbytek energie ÷ 4", r0(c.s) + " g")}</tbody></table></details>
      <details class="xdet"><summary>Ukázat jídelníček na den</summary><table class="xtab"><tbody>${c.menu.map(([n, l]) => `<tr><td><b>${esc(n)}</b><br>${nbUnits(l.map(esc).join(", "))}</td><td></td></tr>`).join("")}</tbody></table>
        <p class="small">Dohromady ${r0(c.sum.kcal)} kcal, ${r0(c.sum.b)} g bílkovin, ${r0(c.sum.t)} g tuku, ${r0(c.sum.s)} g sacharidů. Maso, rýže a těstoviny jsou v syrovém stavu.</p></details>
      <details class="xdet"><summary>Na co dát pozor</summary><ul class="snotes">${m.watch.map(x => `<li>${esc(x)}</li>`).join("")}</ul></details>
      ${m.def ? `<details class="xdet"><summary>🎤 Jak to obhájit před komisí</summary><div class="smore speech">${modelDef(m, c).map(x => `<p>${nbUnits(esc(x))}</p>`).join("")}</div></details>` : ""}
      <button type="button" class="btn wide" data-mdone="${id}">${isOk(id) ? "✓ Hotovo, zavřít" : "✓ Mám hotovo"}</button></div>`);
  }
  // ---------- poslech: čte po odstavcích, aby šlo zastavit a pokračovat tam, kde skončila ----------
  let PL = null;
  const playBtn = id => speech ? `<button type="button" class="btn sec wide" data-play="${id}">🔊 Přečíst nahlas</button>` : "";
  // Zkratky a značky se musí přečíst slovy
  const spoken = s => s.replace(/<[^>]+>/g, "").replace(/&nbsp;|\u00a0/g, " ").replace(/&amp;/g, "a").replace(/[„“]/g, "").replace(/→/g, ", ").replace(/ × /g, " krát ").replace(/ ÷ /g, " děleno ").replace(/ = /g, " je ").replace(/(\d) ?× ?/g, "$1krát ").replace(/g\/kg/g, "gramu na kilo").replace(/mg\/kg/g, "miligramu na kilo").replace(/mmol\/l/g, "milimolu na litr")
    .replace(/(\d) kcal/g, "$1 kilokalorií").replace(/(\d) kJ/g, "$1 kilojoulů").replace(/(\d) µg/g, "$1 mikrogramů").replace(/(\d) mg/g, "$1 miligramů").replace(/(\d) g(?![a-zá-ž])/g, "$1 gramů").replace(/(\d) kg/g, "$1 kilo").replace(/(\d) cm/g, "$1 centimetrů").replace(/(\d) l(?![a-zá-ž])/g, "$1 litru").replace(/(\d) ml/g, "$1 mililitrů").replace(/ °C/g, " stupňů").replace(/ %/g, " procent").replace(/−(?=\d)/g, "minus ").replace(/(\d) (?=\d{3}(?!\d))/g, "$1");
  function playList(id) {
    const [k, x] = id.split(":"), W = x => { const e = examW(x); return { n: e.name, p: [...e.notes, ...moreParts(e)] }; }, O = x => { const o = oralOf(x); return { n: o.q, p: [...(o.s || o.a), ...(o.d || []).map(x => x.join(" "))].map(esc) }; };
    if (k === "m") { const m = window.STUDY.find(y => y.id === x); return [{ n: m.name, p: [...m.notes, ...moreParts(m)] }]; }
    if (k === "w") return [W(x)];
    if (k === "o") return [O(x)];
    const w = planWeek(), p = window.EXAM_PLAN[w], l = p ? [...p.w.map(W), ...p.o.map(O)] : [];
    return l.length ? l : shuffle(window.ORAL).slice(0, 5).map(o => O(o.id));
  }
  function openPlayer(id) { PL = { l: playList(id), i: 0, j: -1, on: true, rate: PL ? PL.rate : 1, run: 0 }; drawPlayer(true); playNow(); keepAwake(); }
  function playNow() {
    const run = ++PL.run; speech.cancel(); if (!PL.on) return;
    const c = PL.l[PL.i], u = new SpeechSynthesisUtterance(spoken(PL.j < 0 ? c.n : c.p[PL.j]));
    u.lang = "cs-CZ"; u.rate = PL.rate;
    const v = speech.getVoices().find(x => /^cs/i.test(x.lang)); if (v) u.voice = v;
    u.onend = () => {
      if (!PL || PL.run !== run) return;
      if (PL.j < c.p.length - 1) PL.j++; else if (PL.i < PL.l.length - 1) { PL.i++; PL.j = -1; } else { PL.i = 0; PL.j = -1; PL.on = false; PL.end = true; }
      drawPlayer(); playNow();
    };
    u.onerror = e => { if (!PL || PL.run !== run || /interrupted|canceled/.test(e.error)) return; PL.on = false; PL.err = true; drawPlayer(); };
    speech.speak(PL.u = u); // odkaz drží větu v paměti, jinak ji některé prohlížeče zahodí a konec nepřijde
  }
  function drawPlayer(first) {
    const c = PL.l[PL.i], h = `<div id="learn" class="player"><p class="small muted">🎧 Poslech${PL.l.length > 1 ? ` · ${PL.i + 1} z ${PL.l.length}` : ""}</p><h2 tabindex="-1">${esc(c.n)}</h2>
      <div class="plbar"><button type="button" class="btn sec" data-pl="prev" aria-label="Předchozí odstavec">⏮</button><button type="button" class="btn" data-pl="toggle">${PL.on ? "⏸ Pauza" : PL.end ? "↻ Znovu" : "▶ Pokračovat"}</button><button type="button" class="btn sec" data-pl="next" aria-label="Další odstavec">⏭</button></div>
      <div class="row lchips" role="group" aria-label="Rychlost">${[[.8, "Pomalu"], [1, "Normálně"], [1.25, "Rychleji"]].map(([r, n]) => `<button type="button" class="chip${PL.rate === r ? " on" : ""}" aria-pressed="${PL.rate === r}" data-pl="rate" data-r="${r}">${n}</button>`).join("")}</div>
      ${PL.err ? `<p class="note" role="status">Čtení se nepovedlo. Zkontroluj, že má telefon český hlas a zapnutý zvuk.</p>` : ""}
      <ul class="snotes">${c.p.map((x, j) => `<li class="${j === PL.j ? "now" : ""}">${nbUnits(x)}</li>`).join("")}</ul>
      <p class="small muted">Nech appku otevřenou a displej nezamykej, jinak čtení přestane.</p></div>`;
    if (first) { $("#modalBody").innerHTML = h; if (!$("#modal").open) $("#modal").showModal(); $("#modal").scrollTop = 0; $("#learn h2").focus(); return; }
    const f = document.activeElement, k = f && f.dataset ? [f.dataset.pl, f.dataset.r] : []; $("#modalBody").innerHTML = h;
    const b = k[0] && [...document.querySelectorAll("[data-pl]")].find(x => x.dataset.pl === k[0] && x.dataset.r === k[1]); if (b) b.focus({ preventScroll: true });
    const li = $("#learn .now"); if (li) li.scrollIntoView({ block: "nearest" });
  }
  function playerClick(d) {
    const last = PL.l[PL.i].p.length - 1; PL.err = false;
    if (d.pl === "toggle") { PL.on = !PL.on; PL.end = false; }
    if (d.pl === "rate") PL.rate = +d.r;
    if (d.pl === "next") { if (PL.j < last) PL.j++; else if (PL.i < PL.l.length - 1) { PL.i++; PL.j = -1; } }
    if (d.pl === "prev") { if (PL.j >= 0) PL.j--; else if (PL.i) { PL.i--; PL.j = PL.l[PL.i].p.length - 1; } }
    drawPlayer(); playNow();
  }
  $("#modal").addEventListener("close", () => { PL = null; OM = null; clearInterval(omTick); });
  // ---------- ústní nanečisto: tři otázky z různých částí, na každou tři minuty ----------
  const OM_SEC = 180, OM_OK = 4;
  let OM = null, omTick = 0;
  const omLeft = () => { const s = OM_SEC - Math.floor((Date.now() - OM.t0) / 1000); return s >= 0 ? `zbývá ${mmss(s)}` : `přes čas ${mmss(-s)}`; };
  function startMock() {
    const parts = shuffle([...new Set(window.ORAL.map(o => o.part))]).slice(0, 3);
    OM = { ids: parts.map(p => { const l = shuffle(window.ORAL.filter(o => o.part === p)); return (l.find(o => !isOk(o.id)) || l[0]).id; }), i: 0, res: [] };
    mockAsk();
  }
  function mockAsk() {
    const o = oralOf(OM.ids[OM.i]); OM.t0 = Date.now(); OM.said = o.a.map(() => false);
    openLearn(`<div id="learn"><div class="row between small muted"><span>Otázka ${OM.i + 1} z ${OM.ids.length}</span><span id="omtime" role="timer">${omLeft()}</span></div><h2 tabindex="-1">${esc(o.q)}</h2>
      <p>🎤 Odpovídej nahlas, jako před komisí. Začni větou, o čem budeš mluvit, a pak jdi bod po bodu.</p><button type="button" class="btn wide" data-mock="done">Mám odpovězeno</button></div>`);
    keepAwake(); clearInterval(omTick); omTick = setInterval(() => { if (!OM || !$("#omtime")) return clearInterval(omTick); $("#omtime").textContent = omLeft(); }, 500);
  }
  function mockCheck() {
    const o = oralOf(OM.ids[OM.i]); clearInterval(omTick); OM.sec = Math.round((Date.now() - OM.t0) / 1000);
    openLearn(`<div id="learn"><p class="small muted">Otázka ${OM.i + 1} z ${OM.ids.length} · mluvila jsi ${mmss(OM.sec)}</p><h2 tabindex="-1">Co z toho zaznělo?</h2><p class="small">${esc(o.q)}</p>
      <div class="omlist">${o.a.map((x, j) => `<label><input type="checkbox" data-omsaid="${j}"><span>${nbUnits(esc(x))}</span></label>`).join("")}</div>
      <p class="small muted">Stačí smysl, ne přesná slova. Za zvládnutou beru otázku od ${OM_OK} bodů ze 6.</p><button type="button" class="btn wide" data-mock="next">${OM.i < OM.ids.length - 1 ? "Další otázka →" : "Ukázat výsledek"}</button></div>`);
  }
  function mockNext() {
    const id = OM.ids[OM.i], n = OM.said.filter(Boolean).length, all = OM.said.length;
    OM.res.push({ id, n, all, miss: oralOf(id).a.filter((_, j) => !OM.said[j]) }); S.study[id] = n >= OM_OK ? 1 : 0; save();
    if (++OM.i < OM.ids.length) return mockAsk();
    const R = OM.res, pc = Math.round(R.reduce((a, r) => a + r.n, 0) / R.reduce((a, r) => a + r.all, 0) * 100), ok = R.every(r => r.n >= OM_OK);
    S.study.oral = Math.max(S.study.oral || 0, pc); save(); OM = null;
    openLearn(`<div id="learn"><h2 tabindex="-1">${ok ? "🎉 Všechny tři zvládnuté" : "📝 Něco ještě doplň"}</h2><p>Zaznělo <b>${pc} %</b> bodů. Je to tvoje vlastní hodnocení, u zkoušky rozhoduje komise.</p>
      ${R.map(r => `<details class="xdet"${r.n < OM_OK ? " open" : ""}><summary>${r.n >= OM_OK ? "✅" : "🔁"} ${esc(oralOf(r.id).q)} <span class="small muted">${r.n} / ${r.all}</span></summary>${r.miss.length ? `<p class="small">Chybělo:</p><ul class="snotes">${r.miss.map(x => `<li>${nbUnits(esc(x))}</li>`).join("")}</ul>` : `<p class="small">Zaznělo všechno. 👏</p>`}</details>`).join("")}
      <button type="button" class="btn wide" data-mock>🎤 Další tři otázky</button></div>`);
  }
  $("#modal").addEventListener("change", e => { if (OM && e.target.dataset.omsaid != null) OM.said[+e.target.dataset.omsaid] = e.target.checked; });
  // Celý test: odpovědi se ukládají průběžně, takže jde zavřít appku a pokračovat. Čas běží, jen když je test otevřený.
  const SIM_SEC = 75 * 60;
  let simTick = 0;
  const simLeft = () => { const s = Math.max(0, SIM_SEC - S.sim.t); return `zbývá ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  function startSim() {
    if (!S.sim) {
      const ids = shuffle(window.EXAM.flatMap(e => shuffle(poolOf(e)).slice(0, e.test).map(id => [id, e.id])));
      S.sim = { ids, ord: ids.map(() => shuffle([0, 1, 2])), ans: ids.map(() => null), i: 0, t: 0 }; save();
    }
    showSim();
    clearInterval(simTick);
    simTick = setInterval(() => {
      if (!S.sim || !$("#simtime")) return clearInterval(simTick);
      S.sim.t++; $("#simtime").textContent = simLeft();
      if (S.sim.t >= SIM_SEC) endSim();
    }, 1000);
  }
  function showSim() {
    const T = S.sim, q = qOf(T.ids[T.i][0]), last = T.i === T.ids.length - 1, none = T.ans.filter(x => x == null).length;
    openLearn(`<div id="learn"><div class="row between small muted"><span>Otázka ${T.i + 1} z ${T.ids.length}</span><span id="simtime">${simLeft()}</span></div><h2 tabindex="-1">${esc(q[0])}</h2>
      <div class="lopts">${T.ord[T.i].map(k => `<button type="button" class="btn sec${T.ans[T.i] === k ? " picked" : ""}" aria-pressed="${T.ans[T.i] === k}" data-spick="${k}">${esc(q[1][k])}</button>`).join("")}</div>
      <div class="xnav"><button type="button" class="btn sec" data-sgo="-1"${T.i ? "" : " disabled"}>← Zpět</button><button type="button" class="btn sec" data-sgo="1"${last ? " disabled" : ""}>Další →</button></div>
      <button type="button" class="btn${last || !none ? "" : " sec"} wide" data-simend>Odevzdat test</button>${none ? `<p class="small muted">Bez odpovědi: ${none}</p>` : ""}</div>`);
  }
  function endSim() {
    clearInterval(simTick);
    const T = S.sim, by = {}, wrong = []; let ok = 0;
    T.ids.forEach(([id, e], i) => { const g = T.ans[i] === 0; by[e] = by[e] || [0, 0]; by[e][1]++; if (g) { ok++; by[e][0]++; } else wrong.push(id); if (T.ans[i] != null) note(id, g); });
    const pct = Math.floor(ok / T.ids.length * 100), weak = window.EXAM.filter(e => by[e.id][0] < by[e.id][1] / 2), pass = ok >= T.ids.length * .8 && !weak.length;
    S.study.full = Math.max(S.study.full || 0, pct); if (pass) S.study.pass = 1; S.sim = null; save();
    openLearn(`<div id="learn"><h2 tabindex="-1">${pass ? "🎉 Prošla bys" : "📝 Tentokrát by to nevyšlo"}</h2><p><b>${ok} z ${T.ids.length} správně (${pct} %)</b>. ${pass ? "Splnila jsi 80 % i polovinu v každém bodu." : pct >= 80 ? "Celkem to stačí, ale v některém bodu chybí polovina." : "Potřebuješ aspoň 60 správných odpovědí."}</p>
      ${weak.length ? `<p class="note">Zopakuj hlavně: <b>${weak.map(e => esc(e.name.toLowerCase())).join(", ")}</b></p>` : ""}
      <details class="xdet"><summary>Výsledek podle bodů</summary><table class="xtab"><tbody>${window.EXAM.map(e => `<tr><td>${esc(e.name)}</td><td>${weak.includes(e) ? "✗" : "✓"} ${by[e.id].join(" / ")}</td></tr>`).join("")}</tbody></table></details>
      ${wrong.length ? `<details class="xdet"><summary>Co bylo špatně (${wrong.length})</summary><ul class="snotes">${wrong.map(id => { const q = qOf(id); return `<li><b>${esc(q[0])}</b><br>${esc(q[1][0])}. ${esc(q[2])}</li>`; }).join("")}</ul></details>` : ""}</div>`);
    renderLearn();
  }
  const examPrint = () => `<h1>Příprava na zkoušku 69-042-N</h1><p>Výživový poradce / výživová poradkyně. Vlastní texty pro učení.</p>
    <section><h2>Plán na 16 týdnů</h2><ol>${window.EXAM_PLAN.map(p => `<li><b>${esc(p.name)}</b>: ${weekParts(p).map(x => esc(x.n)).join("; ")}. <i>${esc(p.task)}</i></li>`).join("")}</ol></section>
    ${[...window.EXAM, ...window.STUDY.filter(m => m.more)].map(e => `<section><h2>${esc(e.name)}</h2><ul>${e.notes.map(n => `<li>${n}</li>`).join("")}</ul>${moreParts(e).map(x => `<p>${x}</p>`).join("")}</section>`).join("")}
    ${window.ORAL.map(o => `<section><h2>${esc(o.q)}</h2><ul>${o.a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>${(o.s || []).map(x => `<p>${esc(x)}</p>`).join("")}${(o.d || []).map(([q, a]) => `<p><b>${esc(q)}</b> ${esc(a)}</p>`).join("")}</section>`).join("")}
    ${window.MODELS.map(m => { const c = modelCalc(m); return `<section><h2>Klient: ${esc(m.name)}</h2><p>${m.w ? "Žena" : "Muž"}, ${m.age} let, ${m.cm} cm, ${m.kg} kg. ${esc(m.say)}</p><p>BMI ${r1(c.bmi)}, bazální výdej ${r0(c.bmr)} kcal, celkový ${r0(c.tdee)} kcal, příjem ${r0(c.goal)} kcal, bílkoviny ${r0(c.b)} g, tuky ${r0(c.t)} g, sacharidy ${r0(c.s)} g.</p>${modelDef(m, c).map(x => `<p>${esc(x)}</p>`).join("")}</section>`; }).join("")}`;
  const cardPrint = () => `<h1>Karta klienta</h1><p>Cvičný vzor. Skutečnou kartu ukládej bezpečně a měj k ní souhlas klienta.</p>${[["Základní údaje", ["Jméno a kontakt", "Datum, věk, pohlaví", "Cíl klienta jeho slovy", "Souhlas se zpracováním údajů (datum, podpis)"]], ["Anamnéza", ["Nemoci a operace", "Léky a doplňky", "Alergie a intolerance", "Nemoci v rodině", "Práce, směny, stres, spánek", "Pohyb", "Dřívější diety", "Co jí rád / nerad", "Kardiostimulátor, těhotenství"]], ["Měření", ["Výška, váha, BMI", "Pas, boky, poměr", "Tuk, svaly, voda (přístroj, hodina, podmínky)"]], ["Výpočet", ["Bazální výdej a použitý vzorec", "Aktivita a celkový výdej", "Denní příjem podle cíle", "Bílkoviny, tuky, sacharidy"]], ["Závěr", ["Zhodnocení stavu", "Doporučení k odborníkovi", "První krok a datum kontroly"]]].map(([h, l]) => `<section><h2>${h}</h2>${l.map(x => `<div class="xline">${x}:</div>`).join("")}</section>`).join("")}`;
  function examClick(e) {
    const b = e.target.closest("[data-ew], [data-eo], [data-em], [data-equiz], [data-daily], [data-sim], [data-odraw], [data-oshow], [data-ograde], [data-mdone], [data-spick], [data-sgo], [data-simend], [data-eprint], [data-play], [data-pl], [data-mock], [data-dgo]"); if (!b) return;
    const d = b.dataset;
    if (d.dgo) return d.dgo === "q" ? startQuiz(examW(dayPlan().w).name, topicIds(dayPlan().w), false, "t") : dayGo(d.dgo);
    if (d.play) return openPlayer(d.play);
    if (d.pl) return PL && playerClick(d);
    if (d.mock != null) return !d.mock ? startMock() : !OM ? null : d.mock === "done" ? mockCheck() : mockNext();
    if (d.ew) return showCriterion(d.ew);
    if (d.eo) return showOral(d.eo);
    if (d.em) return showModel(d.em);
    if (d.equiz) { const x = examW(d.equiz); return startQuiz(x.name, shuffle(poolOf(x))); }
    if (d.daily != null) { const ids = dailyIds(); return ids.length ? startQuiz("Dnešní opakování", shuffle(ids), false, "r") : openLearn(`<div id="learn"><h2 tabindex="-1">✓ Dnes máš hotovo</h2><p>Všechno, co umíš, se ti vrátí za pár dní.</p></div>`); }
    if (d.sim != null) return startSim();
    if (d.odraw != null) return drawOral();
    if (d.oshow != null) { b.hidden = true; $("#oans").hidden = false; return; }
    if (d.ograde) { S.study[d.oid] = +d.ograde; save();
      if (dayOral !== d.oid) return drawOral(d.oid);
      dayOral = ""; dayMark("s"); openLearn(`<div id="learn"><h2 tabindex="-1">${+d.ograde ? "✓ Skvěle" : "Nevadí, otázka se ti vrátí"}</h2>${dayBtn()}</div>`); return renderLearn(); }
    if (d.mdone) { S.study[d.mdone] = 1; save(); return $("#modal").close(); }
    if (d.spick) { S.sim.ans[S.sim.i] = +d.spick; if (S.sim.i < S.sim.ids.length - 1) S.sim.i++; save(); return showSim(); }
    if (d.sgo) { S.sim.i += +d.sgo; save(); return showSim(); }
    if (d.simend != null) {
      const none = S.sim.ans.filter(x => x == null).length;
      if (none && b.dataset.sure == null) { b.dataset.sure = "1"; b.textContent = `Chybí ${none} odpovědí. Opravdu odevzdat?`; return; }
      return endSim();
    }
    if (d.eprint) return printHTML(d.eprint === "card" ? cardPrint() : examPrint());
  }
  $("#view").addEventListener("click", examClick);
  $("#modal").addEventListener("click", examClick);
  $("#view").addEventListener("change", e => {
    if (e.target.id !== "examDate") return;
    const v = e.target.value; if (v && !okDate(v)) return;
    S.study.date = v; save(); $("#pace").textContent = paceText();
  });
  $("#modal").addEventListener("close", () => { dayOral = ""; clearInterval(simTick); if (S.sim) save(); });
  // ---------- svalové partie ----------
  // Postava zepředu a zezadu. Klepnutí na sval otevře jeho kartu, seznam pod obrázkem dělá totéž.
  const BODY = "M60 5a10 10 0 1 0 .1 0M53 26h14l1 5 14 4 6 8-2 40 3 22-6 1-5-24-3-26-1 28 2 14-2 34-3 40h-9l-1-40-2-24-2 24-1 40h-9l-3-40-2-34 2-14-1-28-3 26-5 24-6-1 3-22-2-40 6-8 14-4z";
  const MUSCLE_SHAPES = {
    ramena: "M35 37a6 7 0 1 0 .1 0M85 37a6 7 0 1 0 .1 0", hrudnik: "M59 38c-8-3-17-1-17 6 0 8 10 10 17 7zM61 38c8-3 17-1 17 6 0 8-10 10-17 7z", biceps: "M35 53a4.5 10 0 1 0 .1 0M85 53a4.5 10 0 1 0 .1 0",
    bricho: "M51 56h18l-1 30q-8 6-16 0z", stehna: "M48 98a6.5 21 0 1 0 .1 0M72 98a6.5 21 0 1 0 .1 0", vnitrni: "M56.5 97a2.6 15 0 1 0 .1 0M63.5 97a2.6 15 0 1 0 .1 0",
    hornizada: "M60 28l15 9-15 22-15-22z", zada: "M43 44l15 19v12l-11-5zM77 44l-15 19v12l11-5z", triceps: "M35 48a4.5 12 0 1 0 .1 0M85 48a4.5 12 0 1 0 .1 0", bedra: "M54.5 77h4.5v12h-6zM61 77h4.5l1.5 12h-6z",
    zadek: "M52 91a8 7.5 0 1 0 .1 0M68 91a8 7.5 0 1 0 .1 0", hamstringy: "M50 108a6 16 0 1 0 .1 0M70 108a6 16 0 1 0 .1 0", lytka: "M50 144a5 13 0 1 0 .1 0M70 144a5 13 0 1 0 .1 0" };
  const bodySvg = (side, on, tap) => `<svg class="mbody" viewBox="20 0 80 190" aria-hidden="true"><path class="mb" d="${BODY}"/>${window.MUSCLES.filter(m => m.side === side).map(m => `<path class="mu${on(m) ? " on" : ""}" d="${MUSCLE_SHAPES[m.id]}"${tap ? ` data-muscle="${m.id}"` : ""}/>`).join("")}</svg>`;
  // Kolikrát za posledních 7 dní partie pracovala
  function muscleWeek() {
    const from = iso(tOf(todayISO()) - 6 * DAY_MS), ws = S.workouts.filter(w => w.date >= from && w.date <= todayISO());
    return Object.fromEntries(window.MUSCLES.map(m => [m.id, ws.filter(w => (w.ex || []).some(x => m.ex.includes(x.n))).length]));
  }
  // ---------- poznej sval: ukázat na postavě, pojmenovat vybarvený a poznat podle cviku ----------
  // S.study["poznej.<sval>"] = 1 uměla, 0 nevěděla. V kole je každý sval jednou, nejdřív ty, které neumí.
  let MG = null;
  const mgOf = id => window.MUSCLES.find(m => m.id === id), mgKnown = () => window.MUSCLES.filter(m => S.study["poznej." + m.id]).length;
  function mgStart(ids) {
    // cvik jen na jeden sval a bez názvu svalu, ať otázka odpověď neprozradí ani neplete
    const exOf = id => mgOf(id).ex.filter(n => window.MUSCLES.filter(m => m.ex.includes(n)).length === 1 && picOf(n) && !/hrud|ramen|bicep|tricep|břich|steh|zadek|lýtk/i.test(n));
    const kinds = shuffle(["find", "name", "lat", "la"]), l = shuffle(ids || window.MUSCLES.map(m => m.id)).sort((a, b) => (S.study["poznej." + a] ? 1 : 0) - (S.study["poznej." + b] ? 1 : 0));
    const exs = shuffle(l.filter(id => exOf(id).length)).slice(0, 3); let c = 0;
    MG = { i: 0, ok: 0, bad: [], l: l.map(id => {
      const k = exs.includes(id) ? "ex" : kinds[c++ % 4], n = k === "ex" ? shuffle(exOf(id))[0] : "";
      return { id, k, n, opt: k === "find" ? [] : shuffle([id, ...shuffle(window.MUSCLES.filter(m => m.id !== id).map(m => m.id)).slice(0, 3)]) };
    }) };
    drawMg();
  }
  function drawMg() {
    const q = MG.l[MG.i], a = MG.a;
    if (!q) {
      const all = window.MUSCLES.length, known = mgKnown();
      openLearn(`<div id="learn" class="mgame"><h2 tabindex="-1">${MG.bad.length ? `${MG.ok} z ${MG.l.length} správně` : "🎉 Všechno správně"}</h2><p>Poznáš ${known} z ${all} svalů.</p>
        ${MG.bad.length ? `<h3 class="pickh">Tyhle si ještě projdi</h3><ul class="llist">${MG.bad.map(id => `<li><button type="button" data-mgcard="${id}"><span aria-hidden="true">🔁</span><span>${esc(mgOf(id).name)}</span><span class="small muted">${esc(mgOf(id).lat)}</span></button></li>`).join("")}</ul><button type="button" class="btn wide" data-mg="bad">Zopakovat ${MG.bad.length} ${plural(MG.bad.length, "sval", "svaly", "svalů")}</button>` : ""}
        <button type="button" class="btn sec wide" data-mg="all">Nové kolo</button></div>`);
      return renderLearn();
    }
    const m = mgOf(q.id), good = a === q.id, lat = q.k === "lat" || q.k === "la", tech = x => q.k === "la" ? x.la : x.lat;
    const fig = s => { const t = bodySvg(s, x => a ? x.id === q.id : q.k !== "find" && x.id === q.id); return q.k === "find" && !a ? t.replace(' aria-hidden="true"', "").replace(/<path class="mu" d="([^"]+)"\/>/g, (_, d) => { const x = window.MUSCLES.find(y => MUSCLE_SHAPES[y.id] === d); return `<path class="mu" role="button" tabindex="0" aria-label="${esc(x.where)}" data-mgpick="${x.id}" d="${d}"/>`; }) : a && !good ? t.replace(`class="mu" d="${MUSCLE_SHAPES[a]}"`, `class="mu no" d="${MUSCLE_SHAPES[a]}"`) : t; };
    const figs2 = `<div class="mfig">${(q.k === "find" ? ["p", "z"] : [m.side]).map(s => `<figure>${fig(s)}<figcaption class="small muted">${s === "p" ? "zepředu" : "zezadu"}</figcaption></figure>`).join("")}</div>`;
    const ask = { find: `Ťukni na: ${m.name}`, name: "Který sval je zelený?", lat: "Jak se zelený sval jmenuje odborně?", la: "Jak se zelený sval jmenuje latinsky?", ex: `Co hlavně procvičí ${q.n.replace(" (sekundy)", "")}?` }[q.k];
    openLearn(`<div id="learn" class="mgame"><p class="small muted">Poznej sval · ${MG.i + 1} z ${MG.l.length}</p><div class="lbar"><i style="width:${pct(MG.i, MG.l.length)}%"></i></div><h2 tabindex="-1">${esc(ask)}</h2>
      ${q.k === "ex" && !a ? `<div class="gtop">${gymPic(q.n, "auto")}</div>` : figs2}
      ${q.opt.length ? `<div class="mgopt">${q.opt.map(id => `<button type="button" class="btn sec${a ? id === q.id ? " ok" : id === a ? " no" : "" : ""}" data-mgpick="${id}"${a ? " disabled" : ""}>${a && id === q.id ? "✓ " : a && id === a ? "✗ " : ""}${esc(lat ? Cap(tech(mgOf(id))) : mgOf(id).name)}</button>`).join("")}</div>` : ""}
      ${a ? `<div class="note" role="status"><b>${good ? "✓ Správně." : `✗ ${q.opt.length ? "Správně je" : `Tohle je ${esc(mgOf(a).name.toLowerCase())}. Zelený je`} ${esc((lat ? tech(m) : m.name).toLowerCase())}.`}</b> <span class="small">${esc(m.name)}, odborně ${esc(m.lat)}, latinsky <i lang="la">${esc(m.la)}</i>. ${esc(m.where)} ${esc(m.does)}</span></div><button type="button" class="btn wide" data-mg="next">${MG.i < MG.l.length - 1 ? "Další →" : "Výsledek"}</button>` : ""}</div>`);
  }
  // Ťuknutí kousek vedle úzkého svalu platí pro nejbližší sval
  function mgNear(e) {
    const hit = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.dataset && el.closest(".mgame svg") && el.dataset.mgpick; };
    for (let r = 0; r <= 16; r += 4) for (let k = 0; k < 8; k++) { const id = hit(e.clientX + r * Math.cos(k * Math.PI / 4), e.clientY + r * Math.sin(k * Math.PI / 4)); if (id) return id; }
  }
  function mgPick(id) {
    const q = MG && MG.l[MG.i]; if (!q || MG.a || !id) return;
    MG.a = id; const ok = id === q.id; if (ok) MG.ok++; else MG.bad.push(q.id);
    S.study["poznej." + q.id] = ok ? 1 : 0; save(); drawMg(); $('[data-mg="next"]').focus({ preventScroll: true }); $('[data-mg="next"]').scrollIntoView({ block: "nearest" });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-mg]"); if (b) {
      if (b.dataset.mg !== "next") return mgStart(b.dataset.mg === "bad" ? MG.bad : null);
      MG.i++; MG.a = ""; return drawMg();
    }
    const c = e.target.closest("[data-mgcard]"); if (c) return showMuscle(c.dataset.mgcard);
    const o = e.target.closest("button[data-mgpick]"); if (o) return mgPick(o.dataset.mgpick);
    if (e.target.closest(".mgame .mbody")) mgPick(e.target.dataset.mgpick || mgNear(e));
  });
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("path[data-mgpick]")) { e.preventDefault(); mgPick(e.target.dataset.mgpick); } });
  // ---------- držení těla: karty postav a hra ----------
  // Kresba: světlé tělo, zelená páteř, čárkovaná svislá osa. mark = kroužek kolem odchylky.
  const posSvg = (P, mark) => {
    const curve = l => l.map((c, i) => { if (!i) return `M${c[0]} ${c[1]}`; const a = l[i - 2] || l[i - 1], b = l[i - 1], d = l[i + 1] || c, k = (x, y, s) => (x + (y - s) / 6).toFixed(1); return `C${k(b[0], c[0], a[0])} ${k(b[1], c[1], a[1])} ${k(c[0], b[0], d[0])} ${k(c[1], b[1], d[1])} ${c[0]} ${c[1]}`; }).join("");
    const path = (d, w) => `<path class="pb" d="${d}" stroke-width="${w}"/>`, M = mark && P.mark ? `<circle class="pm" cx="${P.mark[0]}" cy="${P.mark[1]}" r="${P.mark[2]}"/>` : "";
    if (P.z === "b") {
      const [h, c7, th, lu, sa, kn, an] = P.p, off = ([x, y], n) => [x + n, y], trunk = [off(c7, 7), off(th, 10), off(lu, 7), off(sa, 8)], hip = trunk[3];
      return `<svg class="pfig" viewBox="0 0 100 200" aria-hidden="true">${path(curve([[h[0] - 4, h[1] + 4], off(c7, 4)]), 11)}<circle class="ph" cx="${h[0]}" cy="${h[1]}" r="12"/>${path(curve(trunk), 25)}${path(`M${hip[0]} ${hip[1]}L${kn[0]} ${kn[1]}L${an[0]} ${an[1]}`, 16)}${path(`M${an[0]} ${an[1] + 5}H${an[0] + 17}`, 8)}<path class="pl" d="M52 4V196"/><path class="ps" d="${curve([[h[0] - 9, h[1] + 6], c7, th, lu, sa])}"/>${M}</svg>`;
    }
    const [l, r] = P.sh, [pl, pr] = P.hip, leg = s => `M${50 + s * 9} ${(s < 0 ? pl : pr) + 2}L${50 + s * (P.knee + 2)} 147L${50 + s * P.ankle} 188`;
    return `<svg class="pfig" viewBox="0 0 100 200" aria-hidden="true"><circle class="ph" cx="50" cy="20" r="12"/>${path("M50 30V44", 11)}${path(`M31 ${l + 4}L69 ${r + 4}L62 ${pr}L38 ${pl}Z`, 12)}<path class="ph" d="M31 ${l + 4}L69 ${r + 4}L62 ${pr}L38 ${pl}Z"/>${path(`M27 ${l + 4}L20 ${l + 62}`, 9)}${path(`M73 ${r + 4}L80 ${r + 62}`, 9)}${path(leg(-1), 13)}${path(leg(1), 13)}<path class="pl" d="M50 4V196"/><path class="ps" d="${curve(P.spine)}"/><path class="ps" d="M25 ${l}L75 ${r}"/><path class="ps" d="M38 ${pl}L62 ${pr}"/>${M}</svg>`;
  };
  const posOf = id => window.POSTURES.find(x => x.id === id), posView = P => P.z === "b" ? "z boku" : "zezadu";
  const posKeys = () => [...window.POSTURES.map(x => "drzeni." + x.id), ...window.POSTURE_Q.map((_, i) => "drzeni.q" + i)], posKnown = () => posKeys().filter(k => S.study[k]).length;
  function postureCard() {
    return `<div class="card" id="postures"><h2>🧍 Držení těla</h2><p class="small muted">V testu patří k bodu, ze kterého je ${examW("z3a").test} otázek ze 75. Zelená čára je páteř, čárkovaná svislá osa.</p>
      <button type="button" class="btn wide" data-pg="all">🎯 Poznej držení (${posKnown()} / ${posKeys().length})</button>
      <div class="pgrid">${window.POSTURES.map(x => `<button type="button" data-posture="${x.id}">${posSvg(x)}<span>${esc(x.name)}</span></button>`).join("")}</div></div>`;
  }
  function showPosture(id) {
    const x = posOf(id), ex = (t, l) => l ? `<h3 class="pickh">${t}</h3>${l.map(n => { const name = n.startsWith("s:") ? `Protažení: ${window.MUSCLES.find(m => "s:" + m.id === n).name.toLowerCase()}` : n.replace(" (sekundy)", ""); return `<div class="mex">${gymPic(n, 1, name)}<div><b>${esc(name)}</b></div></div>`; }).join("")}` : "";
    openLearn(`<div id="learn" class="pcard"><p class="small muted">Pohled ${posView(x)}</p><h2 tabindex="-1">${esc(x.name)}</h2><p class="small muted">${esc(x.tech)}</p>
      <div class="mfig">${id === "ok" ? "" : `<figure>${posSvg(x, true)}<figcaption class="small muted">odchylka</figcaption></figure>`}<figure>${posSvg(x.z === "b" ? posOf("ok") : POS_BACK)}<figcaption class="small muted">správně</figcaption></figure></div>
      <p><b>Co vidíš:</b> ${esc(x.see)}</p>${x.short ? `<p><b>Zkrácené bývají:</b> ${esc(x.short)}.</p>` : ""}${x.weak ? `<p><b>Oslabené bývají:</b> ${esc(x.weak)}.</p>` : ""}<p class="note">${esc(x.note)}</p>${ex("🧘 Protáhnout", x.str)}${ex("💪 Posílit", x.sil)}
      ${id === "ok" ? "" : `<p class="small muted">Popisuj, co vidíš. Diagnózu určuje lékař nebo fyzioterapeut.</p>`}</div>`);
  }
  const POS_BACK = { z: "z", spine: [[50, 38], [50, 60], [50, 86], [50, 106]], sh: [47, 47], hip: [106, 106], knee: 9, ankle: 8 };
  // V kole jsou všechny postavy a čtyři otázky ke svalům a postupu, nejdřív ty, které neumí
  let PG = null;
  function pgStart(keys) {
    const A = window.POSTURES, un = (a, b) => (S.study[a] ? 1 : 0) - (S.study[b] ? 1 : 0), q = shuffle(window.POSTURE_Q.map((_, i) => "drzeni.q" + i)).sort(un).slice(0, 4);
    const l = keys ? shuffle(keys) : [...shuffle(A.map(x => "drzeni." + x.id)), ...q].sort(un);
    PG = { i: 0, ok: 0, bad: [], l: l.map(k => {
      const id = k.slice(7), x = posOf(id), Q = x ? null : window.POSTURE_Q[+id.slice(1)];
      if (Q) return { k, x: posOf(Q[0]), ask: Q[1], good: Q[2][0], opt: shuffle(Q[2]), why: Q[3] };
      const tech = id !== "ok" && Math.random() < .4, n = y => tech ? Cap(y.tech) : y.name, same = A.filter(y => y.z === x.z && y.id !== id), rest = [...shuffle(same)].slice(0, 3);
      return { k, x, ask: tech ? "Jak se to jmenuje odborně?" : "Co vidíš na postavě?", good: n(x), opt: shuffle([x, ...rest].map(n)), why: `${x.name}, odborně ${x.tech}. ${x.see}` };
    }) };
    drawPg();
  }
  function drawPg() {
    const q = PG.l[PG.i], a = PG.a;
    if (!q) {
      openLearn(`<div id="learn" class="mgame"><h2 tabindex="-1">${PG.bad.length ? `${PG.ok} z ${PG.l.length} správně` : "🎉 Všechno správně"}</h2><p>Z držení těla umíš ${posKnown()} z ${posKeys().length}.</p>
        ${PG.bad.length ? `<h3 class="pickh">Tohle si ještě projdi</h3><ul class="llist">${[...new Set(PG.bad.map(b => b.x.id))].map(id => `<li><button type="button" data-posture="${id}"><span aria-hidden="true">🔁</span><span>${esc(posOf(id).name)}</span><span class="small muted">${esc(posOf(id).tech)}</span></button></li>`).join("")}</ul><button type="button" class="btn wide" data-pg="bad">Zopakovat chyby (${PG.bad.length})</button>` : ""}
        <button type="button" class="btn sec wide" data-pg="all">Nové kolo</button></div>`);
      return renderLearn();
    }
    openLearn(`<div id="learn" class="mgame"><p class="small muted">Držení těla · ${PG.i + 1} z ${PG.l.length}</p><div class="lbar"><i style="width:${pct(PG.i, PG.l.length)}%"></i></div><h2 tabindex="-1">${esc(q.ask)}</h2>
      <div class="mfig"><figure>${posSvg(q.x, !!a)}<figcaption class="small muted">pohled ${posView(q.x)}</figcaption></figure></div>
      <div class="mgopt">${q.opt.map((o, i) => `<button type="button" class="btn sec${a ? o === q.good ? " ok" : o === a ? " no" : "" : ""}" data-pgpick="${i}"${a ? " disabled" : ""}>${a && o === q.good ? "✓ " : a && o === a ? "✗ " : ""}${esc(o)}</button>`).join("")}</div>
      ${a ? `<div class="note" role="status"><b>${a === q.good ? "✓ Správně." : "✗ Vedle."}</b> <span class="small">${esc(q.why)}</span></div><button type="button" class="btn wide" data-pg="next">${PG.i < PG.l.length - 1 ? "Další →" : "Výsledek"}</button>` : ""}</div>`);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-pg], [data-pgpick], [data-posture]"); if (!b) return; const d = b.dataset;
    if (d.posture) return showPosture(d.posture);
    if (d.pg) { if (d.pg !== "next") return pgStart(d.pg === "bad" ? PG.bad.map(x => x.k) : null); PG.i++; PG.a = ""; return drawPg(); }
    const q = PG && PG.l[PG.i]; if (!q || PG.a) return;
    PG.a = q.opt[+d.pgpick]; const ok = PG.a === q.good; if (ok) PG.ok++; else PG.bad.push(q);
    S.study[q.k] = ok ? 1 : 0; save(); drawPg(); const n = $('[data-pg="next"]'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest" });
  });
  // ---------- trávicí soustava: obrázek, karty orgánů a hra ----------
  // on = zelený orgán, no = špatný tip, tap = jde na orgány ťukat
  const DBODY = "M98 8C112 8 118 19 117 32C116 46 110 56 110 62Q110 72 128 78Q164 84 170 112L172 300H24L26 112Q32 84 68 78Q86 72 86 62C86 56 80 46 79 32C78 19 84 8 98 8Z", DORD = ["jicen", "tluste", "konecnik", "kycelnik", "lacnik", "slinivka", "dvanactnik", "zaludek", "zlucnik", "jatra", "usta"];
  const digOf = id => window.DIGEST.find(x => x.id === id), digKeys = () => [...window.DIGEST.map(x => "trav." + x.id), ...window.DIGEST_Q.map((_, i) => "trav.q" + i)], digKnown = () => digKeys().filter(k => S.study[k]).length;
  const digSvg = ({ on, no, tap, pick }) => `<svg class="dfig" viewBox="20 4 156 296" ${pick ? `role="group" aria-label="Trávicí soustava"` : `aria-hidden="true"`}><path class="db" d="${DBODY}"/>${DORD.map(id => { const x = digOf(id), c = id === on ? " on" : id === no ? " no" : ""; return `${x.w ? `<path class="dc" d="${x.d}" stroke-width="${x.w + 3}"/>` : ""}<path class="${x.w ? "dt" : "ds"}${c}" d="${x.d}"${x.w ? ` stroke-width="${x.w}"` : ""}${tap ? ` data-digest="${id}"` : pick ? ` role="button" tabindex="0" aria-label="${esc(x.where)}" data-dgpick="${id}"` : ""}/>`; }).join("")}</svg>`;
  function digestCard() {
    return `<div class="card" id="digest"><h2>🍽️ Trávicí soustava</h2><p class="small muted">Klepni na orgán a uvidíš, co se v něm tráví a co se vstřebává.</p><div class="mfig"><figure>${digSvg({ tap: 1 })}<figcaption class="small muted">pohled zepředu, pravá strana těla je vlevo</figcaption></figure></div>
      <button type="button" class="btn wide" data-dg="all">🎯 Poznej orgán (${digKnown()} / ${digKeys().length})</button>
      <button type="button" class="btn sec wide" data-digest="usta">▶ Projít cestu jídla</button>
      <details class="howto" data-ltopic="organy"${openTopics.has("organy") ? " open" : ""}><summary>Seznam orgánů</summary><ul class="llist">${window.DIGEST.map(x => `<li><button type="button" data-digest="${x.id}"><span aria-hidden="true">${x.aid ? "➕" : "⬇️"}</span><span>${esc(x.name)}</span><span class="small muted" lang="la">${esc(x.la)}</span></button></li>`).join("")}</ul><p class="small muted">⬇️ jídlo tudy prochází, ➕ pomocná žláza</p></details></div>`;
  }
  function showDigest(id) {
    const D = window.DIGEST, i = D.findIndex(x => x.id === id), x = D[i], p = D[i - 1], n = D[i + 1];
    openLearn(`<div id="learn"><p class="small muted">${i + 1} z ${D.length} · ${x.aid ? "pomocná žláza, jídlo jí neprochází" : "jídlo tudy prochází"}</p><div class="mhead">${digSvg({ on: id })}<div><h2 tabindex="-1">${esc(x.name)}</h2><p class="small muted">${x.lat === x.name.toLowerCase() ? "" : `${esc(x.lat)}<br>`}<i lang="la">${esc(x.la)}</i></p><p class="small">${esc(x.where)}</p></div></div>
      <p>${nbUnits(esc(x.does))}</p><p><b>Co se tráví:</b> ${nbUnits(esc(x.dig))}</p><p><b>Co se vstřebává:</b> ${nbUnits(esc(x.abs))}</p><p class="note">${nbUnits(esc(x.tip))}</p>
      <div class="row between">${p ? `<button type="button" class="btn sec" data-digest="${p.id}">← ${esc(p.name)}</button>` : "<span></span>"}${n ? `<button type="button" class="btn" data-digest="${n.id}">${esc(n.name)} →</button>` : `<button type="button" class="btn" data-dg="all">🎯 Poznej orgán</button>`}</div></div>`);
  }
  // V kole je 6 orgánů k pojmenování a 6 otázek, na které se odpovídá ťuknutím do obrázku. Nejdřív to, co neumí.
  let DG = null;
  function dgStart(keys) {
    const un = (a, b) => (S.study[a] ? 1 : 0) - (S.study[b] ? 1 : 0), all = digKeys(), six = q => shuffle(all.filter(k => /q\d+$/.test(k) === q)).sort(un).slice(0, 6), names = six(false), qs = six(true);
    DG = { i: 0, ok: 0, bad: [], l: (keys ? shuffle(keys) : names.flatMap((k, i) => [k, qs[i]])).map(k => {
      const v = k.slice(5), Q = /^q\d+$/.test(v) && window.DIGEST_Q[+v.slice(1)]; if (Q) return { k, id: Q[0], ask: Q[1], why: Q[2] };
      return { k, id: v, ask: "Který orgán je zelený?", opt: shuffle([v, ...shuffle(window.DIGEST.map(x => x.id).filter(x => x !== v)).slice(0, 3)]) };
    }) };
    drawDg();
  }
  function drawDg() {
    const q = DG.l[DG.i], a = DG.a;
    if (!q) {
      openLearn(`<div id="learn" class="mgame"><h2 tabindex="-1">${DG.bad.length ? `${DG.ok} z ${DG.l.length} správně` : "🎉 Všechno správně"}</h2><p>Z trávicí soustavy umíš ${digKnown()} z ${digKeys().length}.</p>
        ${DG.bad.length ? `<h3 class="pickh">Tohle si ještě projdi</h3><ul class="llist">${[...new Set(DG.bad.map(b => b.id))].map(id => `<li><button type="button" data-digest="${id}"><span aria-hidden="true">🔁</span><span>${esc(digOf(id).name)}</span><span class="small muted" lang="la">${esc(digOf(id).la)}</span></button></li>`).join("")}</ul><button type="button" class="btn wide" data-dg="bad">Zopakovat chyby (${DG.bad.length})</button>` : ""}
        <button type="button" class="btn sec wide" data-dg="all">Nové kolo</button></div>`);
      return renderLearn();
    }
    const x = digOf(q.id), good = a === q.id;
    openLearn(`<div id="learn" class="mgame"><p class="small muted">Trávicí soustava · ${DG.i + 1} z ${DG.l.length}</p><div class="lbar"><i style="width:${pct(DG.i, DG.l.length)}%"></i></div><h2 tabindex="-1">${esc(q.ask)}</h2>${q.opt || a ? "" : `<p class="small muted">Ťukni na orgán v obrázku.</p>`}
      <div class="mfig"><figure>${digSvg(a ? { on: q.id, no: a } : q.opt ? { on: q.id } : { pick: 1 })}</figure></div>
      ${q.opt ? `<div class="mgopt">${q.opt.map(id => `<button type="button" class="btn sec${a ? id === q.id ? " ok" : id === a ? " no" : "" : ""}" data-dgpick="${id}"${a ? " disabled" : ""}>${a && id === q.id ? "✓ " : a && id === a ? "✗ " : ""}${esc(digOf(id).name)}</button>`).join("")}</div>` : ""}
      ${a ? `<div class="note" role="status"><b>${good ? `✓ Správně, ${esc(x.name.toLowerCase())}.` : `✗ Správně je ${esc(x.name.toLowerCase())}${q.opt ? "" : `, tohle byl orgán: ${esc(digOf(a).name.toLowerCase())}`}.`}</b> <span class="small">${esc(q.why || `${x.where} ${x.does}`)}</span></div><button type="button" class="btn wide" data-dg="next">${DG.i < DG.l.length - 1 ? "Další →" : "Výsledek"}</button>` : ""}</div>`);
  }
  function dgPick(id) {
    const q = DG && DG.l[DG.i]; if (!q || DG.a || !id) return;
    DG.a = id; const ok = id === q.id; if (ok) DG.ok++; else DG.bad.push(q);
    S.study[q.k] = ok ? 1 : 0; save(); drawDg(); const n = $('[data-dg="next"]'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest" });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-dg], [data-dgpick], [data-digest]"), d = b && b.dataset;
    if (d && d.dg) { if (d.dg !== "next") return dgStart(d.dg === "bad" ? DG.bad.map(x => x.k) : null); DG.i++; DG.a = ""; return drawDg(); }
    if (d) return d.digest ? showDigest(d.digest) : dgPick(d.dgpick);
    // ťuknutí kousek vedle platí pro nejbližší orgán
    const f = e.target.closest && e.target.closest("svg.dfig"); if (!f || !f.querySelector("[data-dgpick], [data-digest]")) return;
    for (let r = 3; r <= 15; r += 3) for (let k = 0; k < 8; k++) { const t = document.elementFromPoint(e.clientX + r * Math.cos(k * Math.PI / 4), e.clientY + r * Math.sin(k * Math.PI / 4)), h = t && f.contains(t) && t.dataset; if (h && h.dgpick) return dgPick(h.dgpick); if (h && h.digest) return showDigest(h.digest); }
  });
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("path[data-dgpick]")) { e.preventDefault(); dgPick(e.target.dataset.dgpick); } });
  function musclesHTML() {
    const n = muscleWeek(), M = window.MUSCLES, miss = M.filter(m => !n[m.id]), any = miss.length < M.length, ok = studyDone(window.MUSCLE_QUIZ), all = window.MUSCLE_QUIZ.q.length;
    return `<div class="card"><h2>💪 Svalové partie</h2><p class="small muted">Klepni na sval. Zelené jsi procvičila za posledních 7 dní.</p>
      <div class="mfig"><figure>${bodySvg("p", m => n[m.id], true)}<figcaption class="small muted">zepředu</figcaption></figure><figure>${bodySvg("z", m => n[m.id], true)}<figcaption class="small muted">zezadu</figcaption></figure></div>
      ${any ? `<p class="small">${miss.length ? `Ještě chybí: <b>${miss.map(m => m.name.toLowerCase()).join(", ")}</b>.` : "🎉 Za týden jsi procvičila všechno."}</p>` : ""}
      <button type="button" class="btn wide" data-mg="all">🎯 Poznej sval (${mgKnown()} / ${M.length})</button>
      <button type="button" class="btn sec wide" data-squiz="svaly">Kvíz: svaly a cvičení (${ok} / ${all})</button>
      <ul class="llist">${M.map(m => `<li><button type="button" data-muscle="${m.id}"><span aria-hidden="true">${m.side === "p" ? "⬆️" : "⬇️"}</span><span>${esc(m.name)}</span><span class="small muted">${n[m.id] ? `✓ ${n[m.id]}× za týden` : ""}</span></button></li>`).join("")}</ul>
      <p class="small muted">⬆️ přední strana těla, ⬇️ zadní strana</p></div>${postureCard()}${formCard()}`;
  }
  // ---------- správně a špatně u cviků: karta, obrázky a hra ----------
  const formName = n => n.replace(" (sekundy)", "").replace(" (zvedání pánve)", "");
  function formCard() {
    return `<div class="card" id="forms"><h2>👀 Správně a špatně</h2><p class="small muted">Typická chyba u ${Object.keys(window.GYM_FORM).length} cviků vedle správného provedení.</p>
      <button type="button" class="btn wide" data-formgame>🎯 Najdi chybu${S.study.form ? ` (nejlíp ${S.study.form} z 10)` : ""}</button>
      <details class="howto" data-ltopic="forms"${openTopics.has("forms") ? " open" : ""}><summary>Ukázat cviky</summary><ul class="llist">${Object.entries(window.GYM_FORM).map(([n, F]) => `<li><button type="button" data-form="${esc(n)}"><span aria-hidden="true">🏋️</span><span>${esc(formName(n))}</span><span class="small muted">${esc(F.err)}</span></button></li>`).join("")}</ul></details></div>`;
  }
  function showForm(n) {
    const F = window.GYM_FORM[n], h = window.GYM_HOWTO[n];
    openLearn(`<div id="learn"><h2 tabindex="-1">${esc(formName(n))}</h2><p class="small muted">Pohled ${F.view || "z boku"}</p>${formBox(n)}<p><b>Chyba:</b> ${esc(F.err)}.</p><p class="note">${esc(F.good)}</p><h3 class="pickh">Jak na to</h3><ol class="small"><li>${esc(h[0])}</li><li>${esc(h[1])}</li></ol><p class="small">${gymVideo(n)}</p>
      <button type="button" class="btn sec wide" data-formgame>🎯 Najdi chybu</button></div>`);
  }
  // Ukáže se správná, nebo chybná poloha. Tři kola z deseti jsou správně, aby nestačilo vždycky hledat chybu.
  function formQs() {
    const G = window.GYM_FORM, N = shuffle(Object.keys(G)).slice(0, 10), FINE = "Je to správně";
    return shuffle(N.map((n, i) => {
      const F = G[n], bad = i > 2, other = shuffle(F.alt)[0];
      return { q: "Co vidíš na obrázku?", sub: formName(n), o: bad ? [F.err, FINE, other] : [FINE, F.err, other], why: bad ? F.good : `Chyba by byla: ${F.err.toLowerCase()}. ${F.good}`, html: `<p><b>${esc(formName(n))}</b> <span class="small muted">pohled ${F.view || "z boku"}</span></p><div class="gform one">${formSvg(n, bad, 0, "Obrázek cviku k posouzení")}</div>` };
    }));
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-form], [data-formgame]"); if (!b) return;
    if (b.dataset.form) return showForm(b.dataset.form);
    GM = { title: "Najdi chybu", icon: "👀", key: "form", again: "formgame", l: formQs(), i: 0, ok: 0, wrong: [] }; drawGame();
  });
  function showMuscle(id) {
    const m = window.MUSCLES.find(x => x.id === id), home = m.ex.filter(n => window.GYM_HOME.includes(n)), gym = m.ex.filter(n => !home.includes(n));
    const list = (t, l) => l.length ? `<h3 class="pickh">${t}</h3>${l.map(n => `<div class="mex">${gymPic(n, 1)}<div><b>${esc(n)}</b><br>${gymVideo(n)}${howTo(n)}</div></div>`).join("")}` : "";
    openLearn(`<div id="learn"><svg width="0" height="0" class="mdefs" aria-hidden="true"><defs><marker id="garr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--accent)"/></marker></defs></svg>
      <div class="mhead">${bodySvg(m.side, x => x.id === id)}<div><h2 tabindex="-1">${esc(m.name)}</h2><p class="small muted">${esc(m.lat)}<br><i lang="la">${esc(m.la)}</i></p><p class="small"><b>Kde:</b> ${esc(m.where)}</p><p class="small"><b>Co dělá:</b> ${esc(m.does)}</p></div></div>
      <p class="note">⚠️ <b>Častá chyba:</b> ${esc(m.err)}</p><p class="small">🧘 <b>Protažení po tréninku:</b> ${esc(m.stretch)}</p><div class="gtop">${gymPic("s:" + m.id, 1, `protažení, ${m.name.toLowerCase()}`)}</div>
      ${list("🏋️ Ve fitku", gym)}${list("🏠 Doma", home)}</div>`);
  }
  // ---------- cvičný klient ----------
  let CL = null;
  function newClient() {
    const r = (a, b, s) => a + s * Math.floor(Math.random() * ((b - a) / s + 1)), woman = Math.random() < .5, cm = woman ? r(158, 176, 2) : r(170, 190, 2);
    const kg = Math.round(r(22, 34, 1) * (cm / 100) ** 2), age = r(22, 65, 1), act = [1.4, 1.5, 1.6, 1.7][r(0, 3, 1)], loss = kg / (cm / 100) ** 2 >= 25, prot = loss ? 1.6 : 1.2;
    const bmr = 10 * kg + 6.25 * cm - 5 * age + (woman ? -161 : 5), tdee = bmr * act, goal = loss ? tdee - 500 : tdee;
    CL = { woman, cm, kg, age, act, loss, prot, ans: [
      ["bmi", "BMI", kg / (cm / 100) ** 2, .3, `${kg} ÷ (${r2(cm / 100)} × ${r2(cm / 100)})`, 1], ["bmr", "Bazální výdej (kcal)", bmr, 15, `10 × ${kg} + 6,25 × ${cm} − 5 × ${age} ${woman ? "− 161" : "+ 5"}`, 0],
      ["tdee", "Celkový výdej (kcal)", tdee, 30, `bazální výdej × ${r1(act)}`, 0], ["goal", "Denní příjem podle cíle (kcal)", goal, 30, loss ? "celkový výdej − 500" : "stejně jako výdej", 0],
      ["prot", "Bílkoviny (g)", kg * prot, 4, `${kg} × ${r1(prot)}`, 0]] };
    openLearn(`<div id="learn"><h2 tabindex="-1">🧮 Cvičný klient</h2>
      <p><b>${woman ? "Žena" : "Muž"}, ${age} let, ${cm} cm, ${kg} kg.</b> Aktivita ${r1(act)}. Cíl: ${loss ? "zhubnout, úbytek 500 kcal denně" : "udržet váhu"}. Bílkoviny ${r1(prot)} g na kilo.</p>
      <details class="howto"><summary>Nápověda</summary><p class="small">Mifflin: 10 × kg + 6,25 × cm − 5 × věk, žena − 161, muž + 5. BMI: kg děleno výškou v metrech na druhou.</p></details>
      <form id="clForm">${CL.ans.map(([k, n]) => `<label class="clrow"><span>${n}</span><input class="inp" inputmode="decimal" autocomplete="off" data-cl="${k}"></label><p class="small clres" data-clres="${k}"></p>`).join("")}
      <button class="btn wide">Zkontrolovat</button></form><div id="lres" role="status"></div></div>`);
  }
  const r2 = x => String(Math.round(x * 100) / 100).replace(".", ",");
  $("#modal").addEventListener("submit", e => {
    if (e.target.id !== "clForm") return; e.preventDefault();
    let ok = 0;
    for (const [k, , v, tol, how, dec] of CL.ans) {
      const inp = $(`[data-cl="${k}"]`), x = parseFloat(inp.value.replace(/\s/g, "").replace(",", ".")), good = Math.abs(x - v) <= tol; if (good) ok++;
      $(`[data-clres="${k}"]`).innerHTML = `<b>${good ? "✓ Správně" : `Vychází ${dec ? r1(v) : r0(v)}`}</b> (${how})`;
      inp.classList.toggle("bad", !good);
    }
    $("#lres").innerHTML = `<p><b>${ok} z ${CL.ans.length} správně.</b> ${ok === CL.ans.length ? "Přesně tohle se u zkoušky počítá." : "Oprav to podle postupu, nebo zkus dalšího."}</p><button type="button" class="btn sec wide" data-client>Další klient →</button>`;
  });
  $("#modal").addEventListener("click", e => { if (e.target.closest("[data-client]")) newClient(); });
  // ---------- co mi jde a kde získám nejvíc bodů: podle počtu otázek, které z bodu bývají v testu ----------
  const ptsOf = e => e.test * okIn(e) / poolOf(e).length, weakList = () => window.EXAM.slice().sort((a, b) => (b.test - ptsOf(b)) - (a.test - ptsOf(a))).filter(e => okIn(e) < poolOf(e).length);
  function weakCard() {
    const E = window.EXAM, max = E.reduce((a, e) => a + e.test, 0), have = E.reduce((a, e) => a + ptsOf(e), 0), w = weakList().slice(0, 3), P = Object.entries(window.EXAM_PARTS).map(([k, n]) => ({ n, l: E.filter(e => e.part === +k) })).filter(x => x.l.length);
    return `<div class="card" id="weakCard"><h2>📊 Co už mi jde</h2><p class="small">Bez hádání bys teď v testu měla asi <b>${r0(have)} z ${max} bodů</b>. Potřebuješ ${Math.ceil(max * .8)}.</p>
      <ul class="wbars">${P.map(x => { const v = r0(x.l.reduce((a, e) => a + ptsOf(e), 0) / x.l.reduce((a, e) => a + e.test, 0) * 100); return `<li><span class="small">${esc(x.n)}</span><b class="small">${v} %</b><div class="lbar"><i style="width:${v}%"></i></div></li>`; }).join("")}</ul>
      ${w.length ? `<h3 class="pickh">Tady získáš nejvíc bodů</h3><ul class="llist">${w.map(e => xli({ a: "ew", id: e.id, n: e.name, t: `${okIn(e)} / ${poolOf(e).length}`, ok: false })).join("")}</ul><button type="button" class="btn wide" data-weak>💪 Procvičit tyhle tři (10 otázek)</button>` : `<p class="note">🎉 Umíš všechny otázky.</p>`}</div>`;
  }
  // Nejdřív to, co nevěděla, potom to, co ještě neviděla
  const weakIds = () => shuffle([...new Set(weakList().slice(0, 3).flatMap(poolOf))].filter(id => S.study[id] !== 1)).sort((a, b) => (S.study[a] == null) - (S.study[b] == null)).slice(0, 10);

  // ---------- hry se třemi možnostmi: Tipni si a Přečti etiketu ----------
  // otázka = { q, o: [správně, špatně, špatně], why, html }; nejlepší výsledek je v S.study[key]
  let GM = null;
  function drawGame(ans) {
    const G = GM, x = G.l[G.i];
    if (!x) {
      if (G.ok > (S.study[G.key] || 0)) { S.study[G.key] = G.ok; save(); }
      openLearn(`<div id="learn"><h2 tabindex="-1">${G.ok >= 8 ? "🎉" : G.icon} ${G.ok} z ${G.l.length} správně</h2>${G.wrong.length ? `<h3 class="pickh">Tohle si zapamatuj</h3><ul class="snotes">${G.wrong.map(w => `<li><b>${esc(w.sub || w.q)}</b><br>${nbUnits(esc(w.o[0]))}. ${nbUnits(esc(w.why))}</li>`).join("")}</ul>` : "<p>Bez jediné chyby!</p>"}<button type="button" class="btn wide" data-${G.again}>Dalších 10</button></div>`);
      return renderLearn();
    }
    if (ans == null) x.ord = shuffle([0, 1, 2]);
    openLearn(`<div id="learn"><p class="small muted">${G.icon} ${G.title} · ${G.i + 1} z ${G.l.length}</p>${x.html || ""}<h2 tabindex="-1">${nbUnits(esc(x.q))}</h2>
      <div class="lopts">${x.ord.map(i => `<button type="button" class="btn sec${ans == null ? "" : i === 0 ? " right" : i === ans ? " wrong" : ""}" data-gopt="${i}"${ans == null ? "" : " disabled"}>${nbUnits(esc(x.o[i]))}</button>`).join("")}</div>
      <div id="lres" role="status">${ans == null ? "" : `<p><b>${ans === 0 ? "✓ Správně!" : "Kdepak."}</b> ${nbUnits(esc(x.why))}</p><button type="button" class="btn wide" data-gopt="next">${G.i + 1 < G.l.length ? "Další →" : "Ukázat výsledek"}</button>`}</div></div>`);
    if (ans != null) { const b = $('[data-gopt="next"]'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); }
  }
  const tens = x => Math.max(10, Math.round(x / 10) * 10);
  function tipQs() {
    const F = window.FOODS.filter(f => f.kcal >= 10), nm = f => f.n, per = f => `${nm(f)}: ${r0(f.kcal)} kcal a ${r1(f.b)} g bílkovin`, one = l => l[rnd(0, l.length - 1)], used = new Set();
    const pick = ok => { let f, k = 0; do f = one(F); while ((used.has(f.n) || !ok(f)) && ++k < 300); used.add(f.n); return f; };
    const kc = () => { const f = pick(() => true), v = tens(f.kcal), o = shuffle(v < 60 ? [v + 70, v + 160, v + 260] : [v * .4, v * .65, v * 1.5, v * 2].map(tens)).filter(x => Math.abs(x - v) >= 20).slice(0, 2); return { q: `Kolik kcal má zhruba 100 g? ${nm(f)}`, o: [v, ...o].map(x => `${x} kcal`), why: `Na 100 g: ${per(f)}.` }; };
    const top = (key, gap, q) => () => { const a = pick(f => f[key] >= (key === "b" ? 10 : 150)), l = [a]; while (l.length < 3) l.push(pick(f => f[key] <= a[key] * gap)); return { q, o: l.map(nm), why: `Na 100 g: ${l.map(per).join("; ")}.` }; };
    const swap = () => { const a = pick(f => f.kcal >= 380), b = pick(f => f.kcal <= 90 && f.dep === "Ovoce a zelenina"), g = tens(a.kcal * .3 / b.kcal * 100); return { q: `${nm(b)}: kolik gramů má stejně kcal jako 30 g potraviny ${nm(a)}?`, o: [g, tens(g / 2.2), tens(g / 5)].map(x => `asi ${x} g`), why: `Obojí má zhruba ${r0(a.kcal * .3)} kcal. Čím víc vody a vlákniny, tím větší porce za stejné kalorie.` }; };
    const T = [kc, top("b", .6, "Co má na 100 g nejvíc bílkovin?"), kc, swap, top("kcal", .7, "Co má na 100 g nejvíc kalorií?")];
    return Array.from({ length: 10 }, (_, i) => Object.assign(T[i % T.length](), { html: `<p class="small muted">Maso počítej syrové, rýži a těstoviny suché.</p>` }));
  }
  const LAB = window.LABELS.map(x => Object.assign({ kcal: Math.round(x.t * 9 + x.s * 4 + x.b * 4 + x.fib * 2) }, x));
  const labelHTML = x => `<div class="etik"><b>${x.i} ${esc(x.n)}</b> <span class="small muted">${x.pack} g</span><table class="xtab small"><caption class="small muted">Výživové údaje na 100 g</caption><tbody>${[["Energie", `${r0(x.t * 37 + x.s * 17 + x.b * 17 + x.fib * 8)} kJ / ${x.kcal} kcal`], ["Tuky", r1(x.t) + " g"], ["– z toho nasycené", r1(x.sat) + " g"], ["Sacharidy", r1(x.s) + " g"], ["– z toho cukry", r1(x.sug) + " g"], ["Vláknina", r1(x.fib) + " g"], ["Bílkoviny", r1(x.b) + " g"], ["Sůl", r2(x.salt) + " g"]].map(([a, b]) => `<tr><td>${a}</td><td>${nbUnits(b)}</td></tr>`).join("")}</tbody></table>
    <p class="small"><b>Složení:</b> ${esc(x.ing.join(", "))}.</p></div>`;
  function labelQs() {
    const out = [], C = window.CLAIMS, noAl = ["cukr", "sůl", "škrob", "řepkový olej", "voda", "kakao"];
    for (const x of shuffle(LAB)) {
      const yes = C.filter(c => c[1](x)), no = C.filter(c => !c[1](x)), kc = x.kcal * x.pack / 100, sg = x.sug * x.por / 100, l = [];
      l.push({ q: "Kolik kcal má celé balení?", o: [kc, ...(x.pack > 100 ? [x.kcal, kc * 1.6] : [x.kcal, kc / 2])].map(v => `asi ${r0(v)} kcal`), why: `Údaje jsou na 100 g, balení má ${x.pack} g: ${x.kcal} × ${x.pack} ÷ 100.` });
      if (yes.length && no.length > 1) { const y = shuffle(yes)[0], n = shuffle(no).slice(0, 2); l.push({ q: "Které tvrzení smí být na obalu?", o: [y, ...n].map(c => c[0]), why: `${y[0]}: ${y[2]}. Ostatní nevyšla: ${n.map(c => `${c[0].toLowerCase()} znamená ${c[2]}`).join(", ")}.` }); }
      if (x.ing.length > 2) l.push({ q: "Čeho je ve výrobku nejvíc?", o: [x.ing[0], ...shuffle(x.ing.slice(1)).slice(0, 2)].map(i => i.replace(/ \d+ %$/, "")), why: "Složení se píše od největšího množství po nejmenší." });
      if (sg >= 3) l.push({ q: `Kolik gramů cukrů má porce ${x.por} g?`, o: [sg, ...(x.por === 100 ? [sg / 2, sg * 2] : [Math.abs(x.sug - sg) >= 1 ? x.sug : sg * 1.6, sg / 2.5])].map(v => `asi ${r1(v)} g`), why: `${r1(x.sug)} × ${x.por} ÷ 100. Kostka cukru má asi 4 g.` });
      const al = x.al.length && noAl.filter(a => x.ing.some(i => i.includes(a))); if (al && al.length > 1) l.push({ q: "Co musí být ve složení zvýrazněné?", o: [x.al[0], ...shuffle(al).slice(0, 2)], why: `Zvýrazňují se alergeny. Tady: ${x.al.join(", ")}.` });
      out.push(...shuffle(l).slice(0, 2).map(y => Object.assign(y, { html: labelHTML(x) }))); if (out.length >= 10) break;
    }
    return out.slice(0, 10);
  }

  // ---------- výživa v obrázcích: nazorne.js ----------
  const CUBE = 4, cubes = g => r0(g / CUBE), ytUrl = id => `https://www.youtube.com/watch?v=${id}`;
  const cubeRow = n => n ? `<span class="cubes" aria-hidden="true">${"<i></i>".repeat(n)}</span>` : `<span class="small okt">bez cukru</span>`;
  const foodPic = n => recPic({ dish: n.replace(/ \(.*\)$| salátová$/, ""), items: [[n, 1]] });
  // Talíř: p = [[podíl, druh, nápis, obrázek]], druh z = zelenina, b = bílkovina, p = příloha, j = jiné
  function plateSvg(p, label) {
    let a = -Math.PI / 2; const sum = p.reduce((x, y) => x + y[0], 0) || 1, P = (r, t) => `${(100 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t)).toFixed(1)}`;
    const seg = p.filter(x => x[0] > 0).map(([v, k, , ico]) => {
      const w = Math.min(v / sum, .9999) * 2 * Math.PI, b = a + w, m = a + w / 2, d = `M100 100 L${P(74, a)} A74 74 0 ${w > Math.PI ? 1 : 0} 1 ${P(74, b)} Z`; a = b;
      return `<path class="pl-${k}" d="${d}"/>${v / sum > .07 ? `<text x="${(100 + 46 * Math.cos(m)).toFixed(1)}" y="${(100 + 46 * Math.sin(m) + 9).toFixed(1)}" text-anchor="middle" font-size="26">${ico}</text>` : ""}`;
    }).join("");
    return `<svg class="plate" viewBox="0 0 200 200" role="img" aria-label="${esc(label)}"><circle class="pl-rim" cx="100" cy="100" r="96"/><circle class="pl-in" cx="100" cy="100" r="78"/>${seg}</svg>`;
  }
  // Uvařená váha: suchá rýže, těstoviny a luštěniny zhruba zdvojnásobí až ztrojnásobí, maso čtvrtinu ztratí
  const PLATE_P = /brambor|batát|rýže \(|rýže |těstovin|kuskus|bulgur|pohanka|noky|chléb|rohlík|toast|bageta|tortilla|vločky|hranolky/i, PLATE_B = /kuřecí|krůtí|hovězí|vepřov|kachní|mleté|losos|treska|tuňák|krevet|vejce|tofu|šunka|tvaroh|skyr|cottage|čočka|fazole|cizrna|jogurt|mozzarella|eidam|sýr/i;
  function plateOf(items) {
    const o = { z: 0, b: 0, p: 0 };
    items.forEach(([n, g]) => { const f = FOOD[n]; if (!f || f.kcal > 500) return; const w = /such/i.test(n) ? g * 2.5 : /syrov/i.test(n) ? g * .75 : g; if (/passat/i.test(n)) o.z += w; else if (PLATE_P.test(n)) o.p += w; else if (PLATE_B.test(n)) o.b += w; else if (/Ovoce a zelenina|Mražené/.test(f.dep) || /kysané|okurka|kukuřice/i.test(n)) o.z += w; });
    return o;
  }
  const PICS0 = { talir: "🍽️ Talíř", ruka: "🖐️ Ruka", cukr: "🧊 Cukr", kcal: "🔥 100 kcal", bilk: "💪 Bílkoviny", vlak: "🌾 Vláknina" };
  const PICS = { ...PICS0, vit: "🍊 Vitaminy a minerály", metab: "⚡ Jak vzniká energie", horm: "🧪 Hormony", video: "🎬 Videa" };
  const picBar = (n, v, max, txt, sub) => `<div class="pbar">${foodPic(n)}<div><b>${esc(n.replace(/ \((syrov|okap|mraž|bez ).*\)$/, ""))}</b><i style="--w:${Math.max(3, Math.min(100, v / max * 100)).toFixed(1)}%"></i>${sub ? `<span class="small muted">${sub}</span>` : ""}</div><b class="pv">${txt}</b></div>`;
  function picBody(k) {
    if (k === "talir") {
      const A = planAt(tOf(todayISO())), W = A ? week(A.w, A.mon) : week(S.week), di = A ? (new Date(tOf(todayISO())).getDay() + 6) % 7 : S.day, d = W.days[di], ms = d.meals.filter(isMain).slice(0, 2);
      return `<p>Půlka talíře zelenina, čtvrtina bílkovina, čtvrtina příloha. Nemusíš nic vážit a zasytí tě to.</p>${plateSvg([[50, "z", "", "🥦"], [25, "b", "", "🍗"], [25, "p", "", "🥔"]], "Talíř: půlka zelenina, čtvrtina bílkovina, čtvrtina příloha")}
        <div class="plegend"><span><i class="pl-z"></i>zelenina</span><span><i class="pl-b"></i>bílkovina</span><span><i class="pl-p"></i>příloha</span></div>
        <h3 class="pickh">Jak vypadá ${A ? "dnešek" : esc(d.day.toLowerCase())}</h3><div class="plates">${ms.map(m => { const o = plateOf(m.items), sum = o.z + o.b + o.p || 1, pc = x => r0(x / sum * 100); return `<div>${plateSvg([[o.z, "z", "", "🥦"], [o.b, "b", "", "🍗"], [o.p, "p", "", "🥔"]], `${m.dish}: zelenina ${pc(o.z)} %, bílkovina ${pc(o.b)} %, příloha ${pc(o.p)} %`)}<b>${esc(m.dish)}</b><p class="small muted">zelenina ${pc(o.z)} %, bílkovina ${pc(o.b)} %, příloha ${pc(o.p)} %${pc(o.z) < 35 ? "<br>👉 Přidej hrst zeleniny navíc, kalorií skoro nepřibude." : ""}</p></div>`; }).join("")}</div>
        <p class="small muted">Počítá se přibližná váha po uvaření.</p>`;
    }
    if (k === "video") return `<div class="ytbox">${window.STUDY_VIDEOS.map(ytRow).join("")}<p class="small muted">Videa natočil někdo jiný. Když se v něčem liší od appky, drž se u zkoušky textu v appce.</p></div>`;
    if (k === "vit") return `<p>Kde co je, k čemu to tělo potřebuje a co hrozí, když to dlouho chybí.</p>${[["v", "Vitaminy"], ["m", "Minerály"]].map(([t, n]) => `<h3 class="pickh">${n}</h3><div class="vgrid">${window.VIT_PICS.filter(x => x[5] === t).map(([a, i, kde, co, nd]) => `<div class="vcard"><span class="vico" aria-hidden="true">${i}</span><b>${esc(a)}</b><p>${esc(kde)}</p><p class="small"><b>K čemu:</b> ${esc(co)}</p><p class="small"><b>Nedostatek:</b> ${esc(nd)}</p></div>`).join("")}</div>`).join("")}<p class="small muted">Nedostatek potvrdí jen lékař z krve, podle příznaků se poznat nedá.</p>`;
    if (k === "metab") { const n = window.METAB.nodes.find(x => x[0] === metabOn), i = window.METAB.nodes.indexOf(n), l = window.METAB.nodes.length; return `<p>Klepni na políčko, nebo projdi schéma šipkami.</p>${metabSvg(metabOn)}<div class="note" role="status"><b>${esc(n[1])}.</b> ${esc(n[4])}</div><div class="row lchips"><button type="button" class="btn sec" data-metab="${window.METAB.nodes[(i + l - 1) % l][0]}">← Předchozí</button><button type="button" class="btn sec" data-metab="${window.METAB.nodes[(i + 1) % l][0]}">Další →</button></div>`; }
    if (k === "horm") return `<p>Osm hormonů, na které se ptají nejčastěji.</p><div class="vgrid">${window.HORM_PICS.map(([a, i, kde, co, kdy]) => `<div class="vcard"><span class="vico" aria-hidden="true">${i}</span><b>${esc(a)}</b><p>${esc(co)}</p><p class="small"><b>Kde vzniká:</b> ${esc(kde)}</p><p class="small"><b>Kdy:</b> ${esc(kdy)}</p></div>`).join("")}</div>`;
    if (k === "ruka") return `<p>Když nemáš váhu po ruce. Větší člověk má větší ruku, takže mu vyjde i větší porce.</p>${window.HAND_PICS.map(([i, a, b, c]) => `<div class="hpic"><span aria-hidden="true">${i}</span><div><b>${esc(a)} = ${esc(b)}</b><p class="small muted">${esc(c)}</p></div></div>`).join("")}`;
    if (k === "cukr") return `<p>Jedna kostka je ${CUBE} g cukru. Volných cukrů má být za den nejvýš asi 50 g, tedy 12 kostek, a lepší je polovina.</p>${window.SUGAR_PICS.map(([i, n, g, t]) => `<div class="spic"><span aria-hidden="true">${i}</span><div><b>${esc(n)}</b>${cubeRow(cubes(g))}<span class="small muted">${g ? `${g} g, asi ${cubes(g)} ${plural(cubes(g), "kostka", "kostky", "kostek")}. ` : ""}${esc(t)}</span></div></div>`).join("")}<p class="small muted">Doporučení WHO pro volné cukry: pod 10 % energie, ideálně pod 5 %. Kostky jsou přepočtené pro 2 000 kcal.</p>`;
    if (k === "kcal") { const l = ["Okurka salátová", "Rajčata", "Jablko", "Skyr bílý", "Brambory", "Kuřecí prsa (syrová)", "Vejce", "Celozrnný chléb", "Eidam 30 %", "Mléčná čokoláda", "Vlašské ořechy", "Olivový olej"].filter(n => FOOD[n]).map(n => [n, 10000 / FOOD[n].kcal]).sort((a, b) => b[1] - a[1]); return `<p>Každý řádek má stejně, 100 kcal. Čím delší pruh, tím víc jídla za to dostaneš.</p>${l.map(([n, g]) => picBar(n, Math.sqrt(g), Math.sqrt(l[0][1]), `${g5(g)} g`)).join("")}<p class="small muted">Délka pruhů je kvůli přehlednosti zmenšená, řiď se gramy.</p>`; }
    if (k === "bilk") { const l = ["Kuřecí prsa (syrová)", "Tuňák ve vlastní šťávě (okapaný)", "Losos filet (syrový)", "Tvaroh netučný", "Skyr bílý", "Cottage sýr", "Vejce", "Eidam 30 %", "Hnědá čočka (suchá)", "Cizrna (okapaná)", "Arašídové máslo 100 %", "Celozrnný chléb"].filter(n => FOOD[n] && FOOD[n].b).map(n => [n, 2000 / FOOD[n].b]).map(([n, g]) => [n, g, FOOD[n].kcal * g / 100]).sort((a, b) => a[2] - b[2]); return `<p>Kolik toho sníš, abys měla 20 g bílkovin, a kolik kalorií s tím přijde. Nahoře jsou ty nejvýhodnější.</p>${l.map(([n, g, c]) => picBar(n, c, l[l.length - 1][2], `${g5(g)} g`, `${r0(c)} kcal`)).join("")}<p class="small muted">Pruh ukazuje kalorie: kratší je lepší.</p>`; }
    const V = window.FIBER, l = [["Červené fazole (okapané)", 120], ["Čočka", 0], ["Hnědá čočka (suchá)", 50], ["Ovesné vločky", 50], ["Celozrnný chléb", 80], ["Lesní ovoce (mražené)", 100], ["Brokolice", 150], ["Jablko", 150], ["Mrkev", 100], ["Cizrna (okapaná)", 100], ["Vlašské ořechy", 20], ["Rajčata", 150]].filter(([n, g]) => g && V[n]).map(([n, g]) => [n, g, V[n] * g / 100]).sort((a, b) => b[2] - a[2]);
    return `<p>Cíl je aspoň 25 g za den. Stačí pár kousků z tohoto seznamu. Přidávej po troškách a hodně pij.</p>${l.map(([n, g, v]) => picBar(n, v, l[0][2], `${r1(v)} g`, `porce ${g} g`)).join("")}`;
  }
  // q = uzel schovaný za otazník
  function metabSvg(on, q) {
    const N = window.METAB.nodes, at = k => N.find(n => n[0] === k), wd = n => Math.max(76, (n[0] === q ? 5 : n[1].length) * 6.7 + 15);
    return `<svg class="metab" viewBox="0 0 340 420" role="img" aria-label="Schéma: sacharidy, tuky a bílkoviny se přes acetyl-CoA mění na energii ATP"><defs><marker id="mar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z"/></marker></defs>${window.METAB.lines.map(([a, b]) => { const p = at(a), t = at(b), side = b === "acoa" && p[2] !== t[2]; return `<path class="ml" marker-end="url(#mar)" d="M${p[2]} ${p[3] + 17} ${side ? `L${p[2]} ${t[3]} L${t[2] + (p[2] < t[2] ? -1 : 1) * (wd(t) / 2 + 4)} ${t[3]}` : `L${t[2]} ${t[3] - 21}`}"/>`; }).join("")}${N.map(n => `<g class="mn mn-${n[0]}${n[0] === on ? " on" : ""}"${q ? "" : ` data-metab="${n[0]}"`}><rect x="${(n[2] - wd(n) / 2).toFixed(1)}" y="${n[3] - 17}" width="${wd(n).toFixed(1)}" height="34" rx="11"/><text x="${n[2]}" y="${n[3] + 5}" text-anchor="middle">${n[0] === q ? "?" : esc(n[1])}</text></g>`).join("")}</svg>`;
  }
  let metabOn = "acoa";
  document.addEventListener("click", e => { const b = e.target.closest("[data-metab]"); if (!b) return; metabOn = b.dataset.metab; showPics("metab"); });
  let picTab = "talir";
  function showPics(k) {
    picTab = PICS[k] ? k : picTab;
    openLearn(`<div id="learn" class="pics"><h2 tabindex="-1">🖼️ Výživa v obrázcích</h2><div class="row lchips" role="group" aria-label="Co ukázat">${Object.entries(PICS).map(([x, t]) => `<button type="button" class="chip${x === picTab ? " on" : ""}" aria-pressed="${x === picTab}" data-pics="${x}">${t}</button>`).join("")}</div>${picBody(picTab)}<button type="button" class="btn wide" data-picgame>🎲 Poznej z obrázku${S.study.pic ? ` (nejlíp ${S.study.pic} z 10)` : ""}</button></div>`);
    const on = $("#learn .lchips .on"); if (on) on.parentElement.scrollLeft = on.offsetLeft - 60; // vybraná část je v řádku vidět
  }
  // Hra z obrázků: kostky cukru, co chybí na talíři, a potravina podle toho, z čeho má energii
  function picQs() {
    const sug = shuffle(window.SUGAR_PICS.filter(x => x[2] >= 15)).slice(0, 3).map(([i, n, g, t]) => { const c = cubes(g), o = shuffle([Math.round(c / 2.5), Math.round(c * 1.8), c * 3].filter(x => Math.abs(x - c) >= 2)).slice(0, 2); return { q: `Kolik kostek cukru je tady? ${n}`, o: [c, ...o].map(x => `${x} ${plural(x, "kostka", "kostky", "kostek")}`), why: `${g} g cukrů, kostka má ${CUBE} g. ${t}`, html: `<div class="bigpic" aria-hidden="true">${i}</div>` }; });
    const miss = shuffle([
      ["Co na talíři chybí?", [[0, "z"], [45, "b", "", "🍗"], [55, "p", "", "🍚"]], ["Zelenina", "Příloha", "Maso"], "Zelenina má být zhruba půlka talíře."],
      ["Co na talíři chybí?", [[55, "z", "", "🥗"], [0, "b"], [45, "p", "", "🥖"]], ["Bílkovina", "Pečivo", "Zelenina"], "Bez bílkovin tě to nezasytí nadlouho. Přidej vejce, tuňáka nebo sýr."],
      ["Čeho je na talíři moc?", [[15, "z", "", "🥒"], [20, "b", "", "🥩"], [65, "p", "", "🍝"]], ["Přílohy", "Zeleniny", "Masa"], "Příloze stačí zhruba čtvrtina talíře."],
      ["Jak je talíř složený?", [[50, "z", "", "🥦"], [25, "b", "", "🐟"], [25, "p", "", "🥔"]], ["Dobře, nech ho tak", "Chybí bílkovina", "Chybí příloha"], "Půlka zelenina, čtvrtina bílkovina, čtvrtina příloha."],
      ["Čeho je na talíři málo?", [[20, "z", "", "🍅"], [40, "b", "", "🍗"], [40, "p", "", "🥔"]], ["Zeleniny", "Bílkovin", "Přílohy"], "Zelenina je jen pětina, má být zhruba půlka."]
    ]).slice(0, 3).map(([q, p, o, why]) => ({ q, o, why, html: plateSvg(p, "Talíř k otázce") }));
    const E = f => { const b = f.b * 4, s = f.s * 4, t = f.t * 9, x = b + s + t || 1; return [b / x, s / x, t / x]; }, F = ["Kuřecí prsa (syrová)", "Olivový olej", "Rýže basmati (suchá)", "Vejce", "Vlašské ořechy", "Jablko", "Skyr bílý", "Avokádo", "Celozrnný chléb", "Hnědá čočka (suchá)", "Eidam 30 %", "Tuňák ve vlastní šťávě (okapaný)", "Banán (bez slupky)", "Hořká čokoláda 70 %"].filter(n => FOOD[n]);
    const far = (a, b) => E(FOOD[a]).reduce((x, v, i) => x + Math.abs(v - E(FOOD[b])[i]), 0) > .5, nm = n => n.replace(/ \(.*\)$/, "").replace(/ \d+ %$/, "");
    const mac = shuffle(F).map(n => { const o = shuffle(F.filter(x => far(x, n))).slice(0, 2), e = E(FOOD[n]).map(x => r0(x * 100)); return o.length < 2 ? 0 : { q: "Která potravina to je?", o: [n, ...o].map(nm), why: `${nm(n)}: z bílkovin ${e[0]} %, ze sacharidů ${e[1]} %, z tuků ${e[2]} % energie.`, html: `<p class="small">Odkud má energii:</p><div class="macbar" role="img" aria-label="Bílkoviny ${e[0]} %, sacharidy ${e[1]} %, tuky ${e[2]} %"><i class="mb" style="flex:${e[0]}"></i><i class="ms" style="flex:${e[1]}"></i><i class="mt" style="flex:${e[2]}"></i></div><div class="plegend"><span><i class="mb"></i>bílkoviny ${e[0]} %</span><span><i class="ms"></i>sacharidy ${e[1]} %</span><span><i class="mt"></i>tuky ${e[2]} %</span></div>` }; }).filter(Boolean).slice(0, 4);
    const V = window.VIT_PICS, apart = (a, b) => ![...a[1]].some(c => c.codePointAt(0) > 0xff00 && b[1].includes(c)), vit = shuffle(V).slice(0, 3).map((x, i) => {
      if (i) { const o = shuffle(V.filter(y => y !== x && !/chudokrev/.test(x[4] + y[4]) && !/slabost/.test(x[4] + y[4]) && !(/kost/.test(x[4]) && /kost/.test(y[4])))).slice(0, 2); if (!/chudokrev|slabost/.test(x[4])) return { q: `Co hrozí, když dlouho chybí ${x[0][0].toLowerCase() + x[0].slice(1)}?`, o: [x, ...o].map(y => Cap(y[4])), why: `${x[0]} je hlavně tady: ${x[2]}.`, html: `<div class="bigpic" aria-hidden="true">${x[1]}</div>` }; }
      const o = shuffle(V.filter(y => y !== x && apart(x, y))).slice(0, 2); return { q: "Čeho je tady hodně?", o: [x, ...o].map(y => y[0]), why: `${x[0]}: ${x[2]}. K čemu je: ${x[3]}.`, html: `<div class="bigpic" aria-hidden="true">${x[1]}</div><p class="center small">${esc(x[2])}</p>` };
    });
    const M = window.METAB.nodes, met = shuffle(M.slice(3)).slice(0, 1).map(n => ({ q: "Co patří místo otazníku?", o: [n, ...shuffle(M.slice(3).filter(x => x !== n)).slice(0, 2)].map(x => x[1]), why: n[4], html: metabSvg("", n[0]) }));
    const H = window.HORM_PICS, hor = shuffle(H).slice(0, 2).map((h, i) => ({ q: i ? `Co dělá ${h[0]}?` : `Který hormon ${h[3]}?`, o: [h, ...shuffle(H.filter(x => x !== h)).slice(0, 2)].map(x => i ? Cap(x[3]) : x[0]), why: `${h[0]}: vzniká ${h[2]}, ${h[3]}. Přibývá ho ${h[4]}.`.replace(": vzniká ", ". Kde vzniká: ").replace(/, (?=zvyš|dlouh|sniž|zpom|stah|spou)/, ". Co dělá: ").replace("Přibývá ho", "Kdy:") }));
    return shuffle([...sug.slice(0, 2), ...miss.slice(0, 2), ...mac.slice(0, 1), ...vit.slice(0, 2), ...met, ...hor]);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-pics], [data-picgame]"); if (!b) return;
    if (b.dataset.pics != null) return showPics(b.dataset.pics);
    GM = { title: "Poznej z obrázku", icon: "🖼️", key: "pic", again: "picgame", l: picQs(), i: 0, ok: 0, wrong: [] }; drawGame();
  });
  const ytRow = ([id, t, who, info]) => `<a class="ytrow" target="_blank" rel="noopener" href="${ytUrl(id)}"><span aria-hidden="true">▶</span><span><b>${esc(t)}</b><br><span class="small muted">${esc([who, info].filter(Boolean).join(" · "))} · YouTube</span></span></a>`;
  const cookVids = dish => window.COOK_VIDEOS.filter(v => v[4].test(dish) && !(v[0] === "EJ9LRrYsb7o" && /sous-vide/i.test(dish))).slice(0, 2);

  // ---------- zkoušení do sluchátek: otázka, chvíle na odpověď, správně a proč; ruce zůstanou volné ----------
  let HQ = null, hqT = null;
  const HQ_N = 15, HQ_WAIT = [5, 8, 12];
  function hqStop() { clearTimeout(hqT); if (HQ) { HQ.run++; hush(); } }
  function hqStart() {
    const all = [...new Set([...window.EXAM.flatMap(poolOf), ...window.STUDY.flatMap(m => m.q.map((_, i) => `${m.id}.${i}`))])], first = dailyIds();
    HQ = { l: [...first, ...shuffle(all.filter(id => !first.includes(id) && S.study[id] !== 1)), ...shuffle(all.filter(id => !first.includes(id) && S.study[id] === 1))].slice(0, HQ_N), i: 0, st: "ask", on: true, run: 0, wait: HQ ? HQ.wait : 8, ok: 0, bad: 0 };
    hqGo(); keepAwake();
  }
  function hqSay(txt, then) {
    const run = ++HQ.run; hush();
    try {
      const u = HQ.u = new SpeechSynthesisUtterance(spoken(txt)), v = speech.getVoices().find(x => /^cs/i.test(x.lang)); u.lang = "cs-CZ"; if (v) u.voice = v;
      u.onend = () => { if (HQ && HQ.run === run) then(); };
      u.onerror = e => { if (!HQ || HQ.run !== run || /interrupted|canceled/.test(e.error)) return; HQ.on = false; HQ.err = true; drawHq(); };
      speech.speak(u);
    } catch (e) { HQ.on = false; HQ.err = true; drawHq(); }
  }
  function hqGo() {
    clearTimeout(hqT); HQ.err = false; const id = HQ.l[HQ.i]; if (!id) { drawHq(); return hqSay("Konec zkoušení. Dobrá práce!", () => {}); }
    if (HQ.st === "ask" && !(HQ.ord && HQ.ord.id === id)) HQ.ord = { id, o: shuffle([0, 1, 2]) };
    const q = qOf(id); drawHq(); if (!HQ.on) return;
    if (HQ.st === "ask") hqSay(`${HQ.i + 1}. otázka. ${q[0]} Možnosti: ${HQ.ord.o.map((k, n) => `${n === 2 ? "nebo " : ""}${q[1][k]}`).join(", ")}.`, () => { hqT = setTimeout(() => { HQ.st = "ans"; hqGo(); }, HQ.wait * 1000); });
    else hqSay(`Správně je: ${q[1][0]}. ${q[2]}`, () => { hqT = setTimeout(() => { HQ.i++; HQ.st = "ask"; hqGo(); }, 3500); });
  }
  function drawHq() {
    const id = HQ.l[HQ.i], q = id && qOf(id), f = document.activeElement, k = f && f.dataset && f.dataset.hq;
    const h = !q ? `<div id="learn"><h2 tabindex="-1">🎧 Hotovo, ${HQ.l.length} otázek</h2><p>${HQ.ok + HQ.bad ? `Označila jsi ${HQ.ok}× věděla a ${HQ.bad}× nevěděla. Co nešlo, přijde znovu v opakování.` : "Příště můžeš po odpovědi klepnout, jestli jsi ji věděla. Appka si to zapamatuje."}</p><button type="button" class="btn wide" data-hq="start">Dalších ${HQ_N}</button></div>`
      : `<div id="learn"><p class="small muted">🎧 Zkoušení do sluchátek · ${HQ.i + 1} z ${HQ.l.length}</p><h2 tabindex="-1">${esc(q[0])}</h2><ul class="snotes">${HQ.ord.o.map(n => `<li class="${HQ.st === "ans" && n === 0 ? "now" : ""}">${HQ.st === "ans" && n === 0 ? "✓ " : ""}${esc(q[1][n])}</li>`).join("")}</ul>
      ${HQ.st === "ans" ? `<p>${esc(q[2])}</p><div class="row lchips"><button type="button" class="btn sec" data-hq="bad">🔁 Nevěděla</button><button type="button" class="btn" data-hq="ok">✓ Věděla</button></div>` : `<p class="small muted">Odpověz si nahlas nebo v duchu.</p>`}
      <div class="row lchips"><button type="button" class="btn sec" data-hq="toggle">${HQ.on ? "⏸ Pauza" : "▶ Pokračovat"}</button><button type="button" class="btn sec" data-hq="next">${HQ.st === "ask" ? "Ukázat odpověď" : "Další →"}</button></div>
      ${HQ.err ? `<p class="note" role="status">Čtení se nepovedlo. Zkontroluj, že má telefon český hlas a zapnutý zvuk.</p>` : ""}
      <div class="row lchips" role="group" aria-label="Čas na odpověď">${HQ_WAIT.map(w => `<button type="button" class="chip${HQ.wait === w ? " on" : ""}" aria-pressed="${HQ.wait === w}" data-hq="w${w}">${w} s</button>`).join("")}</div>
      <p class="small muted">Tohle je čas na odpověď. Otázky jdou samy za sebou. Nech appku otevřenou a displej nezamykej.</p></div>`;
    $("#modalBody").innerHTML = h; if (!$("#modal").open) $("#modal").showModal();
    const b = k && $(`#learn [data-hq="${k}"]`); if (b) b.focus({ preventScroll: true }); else { $("#modal").scrollTop = 0; $("#learn h2").focus({ preventScroll: true }); }
  }
  $("#modal").addEventListener("close", () => { if (HQ) { hqStop(); HQ = null; if (S.tab === "learn") renderLearn(); } GM = null; });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-tipgame], [data-labels], [data-gopt], [data-hq], [data-weak]"); if (!b) return; const d = b.dataset;
    if (d.weak != null) return startQuiz("Kde získáš body", weakIds());
    if (d.tipgame != null) { GM = { title: "Tipni si", icon: "🥕", key: "tip", again: "tipgame", l: tipQs(), i: 0, ok: 0, wrong: [] }; return drawGame(); }
    if (d.labels != null) { GM = { title: "Přečti etiketu", icon: "🏷️", key: "label", again: "labels", l: labelQs(), i: 0, ok: 0, wrong: [] }; return drawGame(); }
    if (d.gopt) {
      if (!GM || !GM.l[GM.i]) return; if (d.gopt === "next") { GM.i++; return drawGame(); }
      const a = +d.gopt; if (a === 0) GM.ok++; else GM.wrong.push(GM.l[GM.i]); return drawGame(a);
    }
    if (d.hq === "start") { if (HQ) hqStop(); return hqStart(); }
    if (!HQ) return; const id = HQ.l[HQ.i], a = d.hq;
    if (a[0] === "w") { HQ.wait = +a.slice(1); return document.querySelectorAll('[data-hq^="w"]').forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); }
    hqStop();
    if (a === "toggle") HQ.on = !HQ.on;
    if (a === "ok" || a === "bad") { note(id, a === "ok"); HQ[a]++; save(); HQ.i++; HQ.st = "ask"; }
    if (a === "next") { if (HQ.st === "ask") HQ.st = "ans"; else { HQ.i++; HQ.st = "ask"; } }
    hqGo();
  });

  // ---------- pravda, nebo mýtus: deset náhodných tvrzení, S.study.myth = nejlepší výsledek ----------
  let MY = null;
  function drawMyth(ans) {
    if (MY.i >= MY.l.length) {
      if (MY.ok > (S.study.myth || 0)) { S.study.myth = MY.ok; save(); }
      openLearn(`<div id="learn"><h2 tabindex="-1">${MY.ok >= 8 ? "🎉" : "🤔"} ${MY.ok} z ${MY.l.length} správně</h2>${MY.wrong.length ? `<h3 class="pickh">Tohle si zapamatuj</h3><ul class="snotes">${MY.wrong.map(m => `<li><b>${esc(m[0])}</b><br>${m[1] ? "Pravda" : "Mýtus"}. ${esc(m[2])}</li>`).join("")}</ul>` : "<p>Tebe jen tak něco nezmate.</p>"}<button type="button" class="btn wide" data-myth>Dalších 10</button></div>`); return renderLearn();
    }
    const m = MY.l[MY.i];
    openLearn(`<div id="learn"><p class="small muted">${esc(m[3])} · ${MY.i + 1} z ${MY.l.length}</p><h2 tabindex="-1">${esc(m[0])}</h2>${ans == null ? `<div class="row"><button type="button" class="btn sec" data-mans="1">✓ Pravda</button><button type="button" class="btn sec" data-mans="0">✕ Mýtus</button></div>` : `<div role="status"><p class="flash"><b>${ans === m[1] ? "✓ Správně." : "Kdepak."} Je to ${m[1] ? "pravda" : "mýtus"}.</b> ${esc(m[2])}</p></div><button type="button" class="btn wide" data-mans="next">Další →</button>`}</div>`);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-myth], [data-mans]"); if (!b) return;
    if (b.dataset.myth != null) { MY = { l: shuffle(window.MYTHS).slice(0, 10), i: 0, ok: 0, wrong: [] }; return drawMyth(); }
    if (!MY || !MY.l[MY.i]) return;
    if (b.dataset.mans === "next") { MY.i++; return drawMyth(); }
    const a = +b.dataset.mans, m = MY.l[MY.i]; if (a === m[1]) MY.ok++; else MY.wrong.push(m); drawMyth(a);
  });
  // ---------- kartičky na pojmy: S.cards[pojem] = { b: krabička 0–4, d: kdy naposledy } ----------
  const CARD_GAP = [0, 1, 3, 7, 21], CARD_N = 12;
  const cardsKnown = () => window.TERMS.filter(t => (S.cards[t[0]] || {}).b >= 3).length;
  function cardsDue() {
    const today = todayISO(), seenToday = window.TERMS.filter(t => (S.cards[t[0]] || {}).d === today).length;
    const old = window.TERMS.filter(t => { const c = S.cards[t[0]]; return c && c.d !== today && iso(addDays(tOf(c.d), CARD_GAP[c.b] || 0)) <= today; });
    const fresh = window.TERMS.filter(t => !S.cards[t[0]]);
    return old.concat(shuffle(fresh)).slice(0, Math.max(0, CARD_N - seenToday));
  }
  let CD = null;
  function startCards() {
    const due = cardsDue(), l = due.length ? due : shuffle(window.TERMS).sort((a, b) => ((S.cards[a[0]] || {}).b || 0) - ((S.cards[b[0]] || {}).b || 0)).slice(0, CARD_N);
    CD = { l: shuffle(l), n: l.length, ok: 0, i: 0, seen: {} }; drawCard();
  }
  function drawCard(open) {
    if (!CD.l.length) { openLearn(`<div id="learn"><h2 tabindex="-1">🃏 Hotovo</h2><p><b>Napoprvé jsi věděla ${CD.ok} z ${CD.n}.</b> ${CD.ok === CD.n ? "Paráda!" : "Co nešlo, přijde znovu zítra."}</p><button type="button" class="btn sec wide" data-cards>Dalších ${CARD_N}</button></div>`); return renderLearn(); }
    const [n, t] = CD.l[0];
    openLearn(`<div id="learn"><p class="small muted">Kartičky · zbývá ${CD.l.length}</p><h2 tabindex="-1">${esc(n)}</h2>
      ${open ? `<p class="flash">${esc(t)}</p><div class="row"><button type="button" class="btn sec" data-card="0">🔁 Nevěděla</button><button type="button" class="btn" data-card="1">✓ Věděla</button></div>`
        : `<p class="small muted">Řekni si nahlas, co to znamená, a pak se podívej.</p><button type="button" class="btn wide" data-card="show">Ukázat odpověď</button>`}</div>`);
  }
  // ---------- rychlé počty: náhodné příklady, které se u zkoušky počítají ----------
  const rnd = (a, b, s = 1) => a + s * Math.floor(Math.random() * (Math.floor((b - a) / s) + 1));
  // [zadání, výsledek, povolená odchylka, jednotka, postup]
  const MATH = [
    () => { const b = rnd(10, 40, 5), c = rnd(20, 80, 5), f = rnd(5, 30, 5); return [`Jídlo má ${b} g bílkovin, ${c} g sacharidů a ${f} g tuků. Kolik má kcal?`, b * 4 + c * 4 + f * 9, 5, "kcal", `${b} × 4 + ${c} × 4 + ${f} × 9`]; },
    () => { const k = rnd(400, 2400, 100); return [`Na obalu je ${k} kJ. Kolik je to kcal?`, k / 4.184, Math.max(5, k * .008), "kcal", `${k} ÷ 4,18`]; },
    () => { const k = rnd(100, 600, 50); return [`Porce má ${k} kcal. Kolik je to kJ?`, k * 4.184, Math.max(10, k * .04), "kJ", `${k} × 4,18`]; },
    () => { const k = rnd(1600, 2400, 100), p = rnd(25, 35, 5); return [`Klient má ${k} kcal denně a ${p} % energie z tuků. Kolik gramů tuků to je?`, k * p / 900, 2, "g", `${k} × ${r2(p / 100)} ÷ 9`]; },
    () => { const k = rnd(1600, 2400, 100), f = rnd(40, 90, 10); return [`Jídelníček má ${k} kcal a ${f} g tuků. Kolik procent energie je z tuků?`, f * 900 / k, 1.1, "%", `${f} × 9 ÷ ${k} × 100`]; },
    () => { const kg = rnd(55, 100, 5), p = rnd(12, 20, 2) / 10; return [`Klientka váží ${kg} kg a má mít ${r1(p)} g bílkovin na kilo. Kolik gramů denně?`, kg * p, 2, "g", `${kg} × ${r1(p)}`]; },
    () => { const c = rnd(80, 400, 20), g = rnd(30, 180, 10); return [`Na 100 g je ${c} kcal. Kolik má porce ${g} g?`, c * g / 100, 4, "kcal", `${c} × ${g} ÷ 100`]; },
    () => { const na = rnd(2, 12) / 10; return [`Potravina má ${r1(na)} g sodíku na 100 g. Kolik je to gramů soli?`, na * 2.5, .1, "g", `${r1(na)} × 2,5`]; },
    () => { const p = rnd(66, 100, 2), b = rnd(92, 116, 2); return [`Pas ${p} cm, boky ${b} cm. Kolik je WHR (na dvě desetinná místa)?`, p / b, .011, "", `${p} ÷ ${b}`]; },
    () => { const d = rnd(300, 700, 50); return [`Klientka je každý den v deficitu ${d} kcal. Kolik kg tuku to zhruba dá za 4 týdny? (1 kg = 7 700 kcal)`, d * 28 / 7700, .11, "kg", `${d} × 28 ÷ 7 700`]; },
    () => { const ml = [200, 300, 500, 750][rnd(0, 3)], v = [5, 12, 13][rnd(0, 2)]; return [`Kolik kcal je z alkoholu v ${ml} ml nápoje s ${v} % alkoholu? (hustota 0,8 g/ml, 7 kcal na gram)`, ml * v / 100 * .8 * 7, 5, "kcal", `${ml} × ${r2(v / 100)} × 0,8 × 7`]; },
    () => { const g = rnd(40, 80, 10), t = 3; return [`Suchá rýže má 350 kcal na 100 g. Kolik kcal má ${g * t} g uvařené, když vařením ztrojnásobí váhu?`, g * 3.5, 4, "kcal", `${g * t} ÷ 3 = ${g} g suché, ${g} × 3,5`]; }
  ];
  MATH.push(
    () => { const kg = rnd(55, 110), cm = rnd(156, 188, 2); return [`Klient měří ${cm} cm a váží ${kg} kg. Jaké má BMI?`, kg / (cm / 100) ** 2, .3, "", `${kg} ÷ (${r2(cm / 100)} × ${r2(cm / 100)})`]; },
    () => { const kg = rnd(55, 90, 5), cm = rnd(160, 175, 5), a = rnd(25, 60, 5); return [`Spočítej bazální výdej ženy podle Mifflina: ${kg} kg, ${cm} cm, ${a} let.`, 10 * kg + 6.25 * cm - 5 * a - 161, 5, "kcal", `10 × ${kg} + 6,25 × ${cm} − 5 × ${a} − 161`]; },
    () => { const b = rnd(1300, 1700, 50), p = rnd(13, 17) / 10; return [`Bazální výdej je ${b} kcal, aktivita ${r1(p)}. Kolik je celkový výdej?`, b * p, 10, "kcal", `${b} × ${r1(p)}`]; },
    () => { const k = rnd(1600, 2400, 100), b = rnd(90, 130, 10), f = rnd(50, 70, 10); return [`Plán má ${k} kcal, ${b} g bílkovin a ${f} g tuků. Kolik gramů zbývá na sacharidy?`, (k - b * 4 - f * 9) / 4, 3, "g", `(${k} − ${b} × 4 − ${f} × 9) ÷ 4`]; },
    () => { const a = rnd(70, 110, 5), z = rnd(3, 9); return [`Klientka vážila ${a} kg a zhubla ${z} kg. Kolik procent původní váhy to je?`, z / a * 100, .2, "%", `${z} ÷ ${a} × 100`]; },
    () => { const c = rnd(20, 60, 5), g = rnd(20, 60, 10); return [`Limonáda má ${r1(c / 5)} g cukru na 100 ml. Kolik gramů cukru je v ${g * 10} ml?`, c / 5 * g / 10, 1, "g", `${r1(c / 5)} × ${g * 10} ÷ 100`]; },
    () => { const p = rnd(30, 90, 10), b = rnd(8, 24, 2), g = rnd(150, 500, 50); return [`Balení ${g} g stojí ${p} Kč a má ${b} g bílkovin na 100 g. Kolik korun stojí 10 g bílkovin?`, p / (g * b / 100) * 10, .3, "Kč", `${p} ÷ (${g} × ${b} ÷ 100) × 10`]; }
  );
  let MT = null;
  function newMath(first) {
    if (first || !MT) MT = { n: 0, ok: 0, last: -1 };
    let k; do k = rnd(0, MATH.length - 1); while (k === MT.last); MT.last = k; MT.q = MATH[k](); MT.done = false;
    openLearn(`<div id="learn"><p class="small muted">Rychlé počty${MT.n ? ` · správně ${MT.ok} z ${MT.n}` : ""}</p><h2 tabindex="-1" class="mathq">${nbUnits(esc(MT.q[0]))}</h2>
      <form id="mathForm"><label class="clrow"><span>Výsledek${MT.q[3] ? ` (${MT.q[3]})` : ""}</span><input class="inp" id="mathIn" inputmode="decimal" autocomplete="off" required></label><button class="btn wide">Zkontrolovat</button></form><div id="lres" role="status"></div></div>`);
  }
  $("#modal").addEventListener("submit", e => {
    if (e.target.id !== "mathForm") return; e.preventDefault(); const [, v, tol, u, how] = MT.q, x = parseFloat($("#mathIn").value.replace(/\s/g, "").replace(",", ".")), ok = Math.abs(x - v) <= tol + 1e-9;
    if (!MT.done) { MT.done = true; MT.n++; if (ok) MT.ok++; }
    const res = v < 10 ? r2(v) : v < 100 ? r1(v) : r0(v);
    $("#mathIn").classList.toggle("bad", !ok); $("#lres").innerHTML = `<p><b>${ok ? "✓ Správně!" : `Vychází ${res}${u ? ` ${u}` : ""}.`}</b> Postup: ${how} = ${res}${u ? ` ${u}` : ""}.</p><button type="button" class="btn wide" data-math="next">Další příklad →</button>`;
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-cards], [data-card], [data-math]"); if (!b) return; const d = b.dataset;
    if (d.cards != null) return startCards();
    if (d.math != null) return newMath(d.math !== "next");
    if (!CD || !CD.l.length) return;
    if (d.card === "show") return drawCard(true);
    const t = CD.l.shift(), k = t[0], first = !CD.seen[k], ok = d.card === "1", old = S.cards[k] || { b: 0 };
    if (first) { CD.seen[k] = 1; if (ok) CD.ok++; S.cards[k] = { b: ok ? Math.min(4, old.b + 1) : 0, d: todayISO() }; save(); }
    if (!ok) CD.l.splice(Math.min(3, CD.l.length), 0, t); // za chvíli znovu
    drawCard();
  });
  function startQuiz(title, ids, exam, step) { QZ = { title, ids, exam, step, i: 0, ok: 0, wrong: [] }; showQ(); }
  function showQ() {
    if (QZ.i >= QZ.ids.length) {
      const pct = r0(QZ.ok / QZ.ids.length * 100);
      if (QZ.step) dayMark(QZ.step);
      if (QZ.exam) { S.study.exam = Math.max(S.study.exam || 0, pct); save(); }
      openLearn(`<div id="learn"><h2 tabindex="-1">${QZ.exam ? pct >= 80 ? "🎉 Zkouška nanečisto by vyšla" : "📝 Ještě kousek" : "Hotovo"}</h2><p><b>${QZ.ok} z ${QZ.ids.length} správně (${pct} %)</b>${QZ.exam ? ". Na skutečném testu potřebuješ 80 %." : ""}</p>
        ${QZ.wrong.length ? `<h3 class="pickh">Tohle si zopakuj</h3><ul class="snotes">${QZ.wrong.map(id => { const q = qOf(id); return `<li><b>${esc(q[0])}</b><br>${esc(q[1][0])}. ${esc(q[2])}</li>`; }).join("")}</ul>` : ""}${QZ.step ? dayBtn() : ""}</div>`);
      return renderLearn();
    }
    const q = qOf(QZ.ids[QZ.i]);
    openLearn(`<div id="learn"><p class="small muted">${esc(QZ.title)} · otázka ${QZ.i + 1} z ${QZ.ids.length}</p><h2 tabindex="-1">${esc(q[0])}</h2>
      <div class="lopts">${shuffle([0, 1, 2]).map(i => `<button type="button" class="btn sec" data-sans="${i}">${esc(q[1][i])}</button>`).join("")}</div><div id="lres" role="status"></div></div>`);
  }
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-squiz], [data-sans], [data-snext]"); if (!b) return;
    const d = b.dataset;
    if (d.squiz) { const m = bank(d.squiz); return startQuiz(m.name, shuffle(m.q.map((_, i) => `${m.id}.${i}`))); }
    if (d.snext != null) { QZ.i++; return showQ(); }
    const id = QZ.ids[QZ.i], q = qOf(id), ok = d.sans === "0";
    note(id, ok); if (ok) QZ.ok++; else QZ.wrong.push(id); save();
    document.querySelectorAll("[data-sans]").forEach(x => { x.disabled = true; if (x.dataset.sans === "0") x.classList.add("right"); else if (x === b) x.classList.add("wrong"); });
    $("#lres").innerHTML = `<p><b>${ok ? "✓ Správně!" : `Správně je: ${esc(q[1][0])}.`}</b> ${esc(q[2])}</p><button type="button" class="btn wide" data-snext>${QZ.i + 1 < QZ.ids.length ? "Další otázka →" : "Ukázat výsledek"}</button>`;
    $("[data-snext]").focus();
  });
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-lesson], [data-lpart], [data-study], [data-exam], [data-badq], [data-muscle], [data-client], [data-squiz]"); if (!b) return;
    const d = b.dataset;
    if (d.muscle) return showMuscle(d.muscle);
    if (d.client != null) return newClient();
    if (d.squiz) { const m = bank(d.squiz); return startQuiz(m.name, shuffle(m.q.map((_, i) => `${m.id}.${i}`))); }
    if (d.lesson) return showLesson(d.lesson);
    if (d.study) return showStudy(d.study);
    if (d.exam != null) { // 24 náhodných témat, z každého jedna otázka
      return startQuiz("Zkouška nanečisto", shuffle(window.STUDY).slice(0, 24).map(m => shuffle(m.q.map((_, i) => `${m.id}.${i}`))[0]), true);
    }
    if (d.badq != null) return startQuiz("Moje chyby", shuffle(badQ()));
    learnPart = d.lpart; renderLearn(); $(`[data-lpart="${learnPart}"]`).focus();
  });
  // Výsledek hledání z podrobného výkladu: otevře téma rovnou u toho odstavce
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-fh]"), h = b && [...document.querySelectorAll("#learn .smore h4")].find(x => x.textContent === b.dataset.fh); if (!h) return;
    h.tabIndex = -1; h.focus(); h.scrollIntoView({ block: "start" });
  });
  $("#modal").addEventListener("close", () => { if (S.tab === "learn") renderLearn(); });
  function showLesson(id) {
    const l = lesson = window.LESSONS.find(x => x.id === id); if (!l) return;
    const T = window.LESSON_TOPICS[l.t], [q, opts] = l.q;
    openLearn(`<div id="learn"><div class="row between"><span class="small muted">Lekce na minutu</span>${speech ? `<button type="button" class="chip" data-lsay>🔊 Přečíst nahlas</button>` : ""}</div>
      <h2 tabindex="-1">${T.icon} ${esc(l.name)}</h2>
      ${l.p.map(x => `<p>${esc(x)}</p>`).join("")}
      <p class="note">👉 <b>Zkus dnes:</b> ${esc(l.tip)}</p>
      <h3 class="pickh">${esc(q)}</h3>
      <div class="lopts">${opts.map((o, i) => `<button type="button" class="btn sec" data-lans="${i}">${esc(o)}</button>`).join("")}</div>
      <div id="lres" role="status"></div>
      <details class="howto"><summary>Odkud to je</summary><ul class="small">${T.src.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join("")}</ul>
        <p class="small muted">Obecné informace, nenahrazují lékaře. Zdroje jsou v angličtině.</p></details></div>`);
  }
  $("#modal").addEventListener("close", hush);
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-lesson], [data-lsay], [data-lans]"); if (!b) return;
    const d = b.dataset;
    if (d.lesson) return showLesson(d.lesson);
    if (d.lsay != null) {
      if (speech.speaking) { hush(); b.textContent = "🔊 Přečíst nahlas"; return; }
      const u = new SpeechSynthesisUtterance([lesson.name, ...lesson.p, "Zkus dnes: " + lesson.tip].join(". ").replace(/\.\./g, ".")); u.lang = "cs-CZ";
      u.onend = u.onerror = () => { b.textContent = "🔊 Přečíst nahlas"; };
      speech.speak(u); b.textContent = "⏹ Zastavit"; return;
    }
    const i = +d.lans, right = lesson.q[2], ok = i === right;
    S.learned[lesson.id] = { d: todayISO(), ok }; save();
    document.querySelectorAll("[data-lans]").forEach((x, j) => { x.disabled = true; if (j === right) x.classList.add("right"); else if (j === i) x.classList.add("wrong"); });
    $("#lres").innerHTML = `<p><b>${ok ? "✓ Správně!" : `Správně je: ${esc(lesson.q[1][right])}.`}</b> ${esc(lesson.q[3])}</p><button type="button" class="btn wide" data-lesson="${nextLesson(lesson.id).id}">Další lekce →</button>`;
  });
  // ---------- nový týden tlačítkem ----------
  function genWeek(prep) {
    const T = targets(), target = T ? T.kcal : 1630;
    const pools = { "Snídaně": [], "Svačina": [], "Oběd / večeře": [] };
    catalog().forEach(e => { if (!airHidden(e) && !noGood(e.dish, e.meal) && e.items.length && pools[e.meal]) pools[e.meal].push(e); });
    const used = new Set(), gm = monthOf(weekStart(S.week)); // jídla v sezóně mají přednost
    const HAM = /šunk|slanin|párk/i, FISH = /^(Losos|Treska|Tuňák|Krevety)/, hamOf = e => e.items.reduce((a, [n, g]) => a + (HAM.test(n) ? g : 0), 0);
    let ham = 0, fish = 0, len = 1; // šunky do 200 g týdně (rezerva, porce se pak ještě zvětší), ryba aspoň dva dny
    const pick = (cat, noMilk, wantFish) => {
      let all = pools[cat]; { const p = all.filter(e => !hamOf(e) || ham + hamOf(e) * len <= 140); if (p.length) all = p; }
      if (wantFish) { const p = all.filter(e => e.items.some(x => FISH.test(x[0]))); if (p.length) all = p; } if (noMilk) { const p = all.filter(e => !isMilk(e.items)); if (p.length) all = p; } // radši zopakovat jídlo než dvakrát mléčné
      let pool = all.filter(e => !used.has(e.dish)); if (!pool.length) pool = all;
      const e = pickDish(pool, gm);
      ham += hamOf(e) * len; if (e.items.some(x => FISH.test(x[0]))) fish += len;
      used.add(e.dish); return e;
    };
    const mk = (slot, e, hus, note) => ({ meal: slot, dish: e.dish, note: note || "", husband: hus, items: JSON.parse(JSON.stringify(e.items)) });
    const groups = prep ? [[0, 1], [2, 3], [4, 5], [6]] : [[0], [1], [2], [3], [4], [5], [6]];
    const days = DAY_NAMES.map(d => ({ day: d, meals: [] }));
    for (const g of groups) {
      len = g.length;
      const b = pick("Snídaně"), l = pick("Oběd / večeře"), dn = pick("Oběd / večeře", false, fish < 2 && g[0] >= 2);
      const s1 = pick("Svačina", isMilk(b.items)), s2 = pick("Svačina", isMilk(b.items) || isMilk(s1.items)), ahead = PREP_AHEAD.test(b.dish);
      g.forEach((di, j) => {
        const two = g.length === 2, first = j === 0;
        const cook = two ? (first ? "Vař dvojnásobek (pro 2 dny), půlku dej do krabiček." : "Ze včerejška, stačí ohřát.") : "";
        days[di].meals = [
          mk("Snídaně", b, false, two && ahead ? (first ? "Připrav rovnou na 2 rána." : "Připraveno ze včerejška.") : ""),
          mk("Svačina", s1, false),
          mk("Oběd", l, true, cook),
          mk("Svačina 2", s2, false),
          mk("Večeře", dn, false, cook)];
      });
      fitDays(g.map(i => days[i]), target, (targets() || { b: 0 }).b);
    }
    return { name: `Týden ${allWeeks().length + 1}${prep ? " – vaření na 2 dny" : ""}`, days };
  }
  function showGen() {
    const nf = new Set([S.fav, S.favHus].flatMap(o => Object.keys(o).filter(d => o[d] === 1))).size, nd = catalog().filter(e => noGood(e.dish, e.meal)).length;
    $("#modalBody").innerHTML = `<h2>✨ Nový týden</h2>
      <p>Sestavím nový týden z receptů v appce a gramy nastavím tak, aby každý den seděl na tvůj cíl${targets() ? ` (${r0(targets().kcal)} kcal)` : ""}.</p>
      <label class="row" style="margin:10px 0"><input type="checkbox" id="genPrep" checked> Dva dny po sobě stejné jídlo (Po a Út, St a Čt, Pá a So, neděle zvlášť)</label>
      ${saleList().length ? `<p class="small">🏷️ Přednost dostanou jídla s tím, co je v akci: <b>${saleList().map(n => esc(searchName(n))).join(", ")}</b>.</p>` : `<p class="small muted">🏷️ Tip: v Nákupu si označ, co je v akci, a já dám přednost jídlům s tím.</p>`}
      <p class="small muted">Častěji vyberu recepty s ❤️ (máš jich ${nf}) a tvoje vlastní. Recepty s 👎 (${nd}) vynechám, i když nechutnaly jen jednomu z vás. Nový týden se přidá za ostatní a můžeš ho upravovat jako kterýkoli jiný.</p>
      <button class="btn" type="button" data-m="gen">Sestavit týden</button>`;
    $("#modal").showModal();
  }

  $("#view").addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.startshop != null) { S.week = 0; return setTab("shop"); }
    if (t.dataset.go) return setTab(t.dataset.go);
    if (t.dataset.pv) { S.planView = t.dataset.pv; save(true); return render(); }
    if (t.dataset.season != null) return showSeason(seasonOf(weekStart(S.week)));
    if (t.dataset.today != null) { goToday(); S.planView = "day"; save(true); return render(); }
    if (t.dataset.meat != null) { meatW = S.week; return showMeat(); }
    if (t.dataset.sunday != null) return showSunday();
    if (t.dataset.oneshop != null) { S.oneShop = !S.oneShop; save(); return render(); }
    if (t.dataset.cookprint != null) return printHTML(sheet(cookPrintHTML(S.week)), true);
    if (t.dataset.print != null) return printHTML(sheet(weekPrintHTML(S.week)), true);
    if (t.dataset.printrec != null) return printHTML(recipesHTML(S.week));
    if (t.dataset.report != null) return printReport();
    if (t.dataset.gen != null) return showGen();
    if (t.dataset.scale != null) return scaleAllWeeks();
    if (t.dataset.quickx != null) return addQuick(+t.dataset.quickx);
    if (t.dataset.calib != null) return setCalib(+t.dataset.calib);
    if (t.dataset.monthday) { [S.week, S.day] = t.dataset.monthday.split(".").map(Number); S.planView = "day"; save(true); render(); return window.scrollTo(0, 0); }
    if (t.dataset.cell != null) { S.day = +t.dataset.cell; S.planView = "day"; save(true); render(); return window.scrollTo(0, 0); }
    if (t.dataset.day != null) { S.day = +t.dataset.day; save(true); return render(); }
    if (t.dataset.eat != null) {
      const key = dayKey(S.week, S.day), mi = t.dataset.eat;
      const o = S.eaten[key] = S.eaten[key] || {}; o[mi] = !o[mi]; if (!o[mi]) delete o[mi];
      if (!Object.keys(o).length) delete S.eaten[key];
      save(); render();
      if (o[mi] && eatenCount(key) === week(S.week).days[S.day].meals.length) { say("Celý den splněný, skvělá práce! 🎉"); confetti(); }
      return;
    }
    if (t.dataset.vote != null) { const bad = setVote(t.dataset.who, t.dataset.dish, +t.dataset.v); render(); return bad ? say("Zapsáno. Do nových týdnů to nedám a příště nabídnu výměnu.") : undefined; }
    if (t.dataset.swapbad != null) return swapDisliked(+t.dataset.swapbad);
    if (t.dataset.alt != null) return openAlt(t.dataset.alt);
    if (t.dataset.altdel != null) {
      const key = dayKey(S.week, S.day), v = t.dataset.altdel;
      return withUndo(v[0] === "x" ? "Smazáno" : "Zrušeno, platí jídlo z plánu", () => {
        const o = S.ate[key]; if (!o) return;
        if (v[0] === "x") o.x.splice(+v.slice(1), 1); else delete o[v];
        if (o.x && !o.x.length) delete o.x; if (!Object.keys(o).length) delete S.ate[key];
      });
    }
    if (t.dataset.even != null) return evenOut();
    if (t.dataset.pdel != null) { if (!confirm("Smazat tuhle fotku? Nejde to vrátit.")) return; return photoDel(+t.dataset.pdel).then(drawPhotos); }
    if (t.dataset.gymadd != null) {
      const key = dayKey(S.week, S.day), G = gymPlan(week(S.week).days[S.day]); if (!G) return;
      return withUndo(`Přidáno ${r0(G.g)} g ${G.food.toLowerCase()} 💪`, () => {
        const m = editableWeek(S.week).days[S.day].meals[G.mi], it = m.items.find(i => i[0] === G.food);
        if (it) it[1] += G.g; else m.items.push([G.food, G.g]);
        S.gymAdd[key] = true;
      });
    }
    if (t.dataset.wskip != null) { S.weighSkip = todayISO(); save(true); return render(); }
    if (t.dataset.out != null) return openOut();
    if (t.dataset.pause != null) return showPause();
    if (t.dataset.resume != null) return endPause();
    if (t.dataset.sumnav != null) { sumMon = shownSumMonday() + (+t.dataset.sumnav) * 7 * DAY_MS; const c = $("#sumcard"); if (c) c.innerHTML = `<h2>Týden v kostce</h2>${summaryHTML(sumMon)}`; return; }
    if (t.dataset.monthnav != null) {
      const d = t.dataset.monthnav; sumMonth = monthStart(shownMonth(), +d); $("#monthcard").outerHTML = monthCard();
      const x = $(`#monthcard [data-monthnav="${d}"]`); return (x.disabled ? $(`#monthcard [data-monthnav="${-d}"]`) : x).focus();
    }
    if (t.dataset.monthprint != null) { const m = shownMonth(); return printHTML(`<header class="rp-head"><h1>${monthName(m)}</h1><div>Měsíc v kostce</div></header>${monthHTML(m)}`); }
    if (t.dataset.sumhide != null) { S.sumSeen = iso(defaultSumMonday()); save(true); return render(); }
    if (t.dataset.sumshow != null) { S.sumSeen = iso(defaultSumMonday()); save(true); sumMon = null; render(); $("#modalBody").innerHTML = `<h2>Týden v kostce</h2>${summaryHTML(defaultSumMonday())}`; return $("#modal").showModal(); }
    if (t.dataset.fm) { foodMode = t.dataset.fm; return render(); }
    if (t.dataset.cm) { chartMode = t.dataset.cm; return render(); }
    if (t.dataset.showm != null) { const i = t.dataset.showm; shownMeals.add(mealId(+i)); render(); const b = $(`[data-eat="${i}"]`); if (b) b.focus({ preventScroll: true }); return; }
    if (t.dataset.morem != null) { const i = t.dataset.morem, id = mealId(+i); if (openMeals.has(id) || moreMeals.has(id)) { openMeals.delete(id); moreMeals.delete(id); } else { moreMeals.add(id); shownMeals.add(id); } render(); const b = $(`[data-morem="${i}"]`); if (b) b.focus({ preventScroll: true }); return; }
    if (t.dataset.fold != null) { const id = mealId(+t.dataset.fold); openMeals.delete(id) || openMeals.add(id); return render(); }
    if (t.dataset.more != null) {
      e.preventDefault(); const n = t.dataset.more, on = !openShop.has(n); on ? openShop.add(n) : openShop.delete(n);
      t.closest(".shop-item").classList.toggle("open", on); t.setAttribute("aria-expanded", on); return;
    }
    if (t.dataset.tile) { openTile = openTile === t.dataset.tile ? null : t.dataset.tile; return render(); }
    if (t.dataset.water) {
      const k = todayISO(), n = +t.dataset.water, cur = S.water[k] || 0;
      S.water[k] = n === cur ? n - 1 : n; if (!S.water[k]) delete S.water[k];
      save(); return render();
    }
    if (t.dataset.step) {
      const [mi, ii, d] = t.dataset.step.split(".").map(Number);
      const it = editableWeek(S.week).days[S.day].meals[mi].items[ii];
      it[1] = Math.max(0, (+it[1] || 0) + d); save(); return render();
    }
    if (t.dataset.hussize) { S.profile.husband = +t.dataset.hussize; save(); return render(); }
    if (t.dataset.husmeals) { S.profile.husMeals = t.dataset.husmeals; save(); return render(); }
    if (t.dataset.add != null) {
      const mi = +t.dataset.add; editableWeek(S.week).days[S.day].meals[mi].items.push(["", 100]); save(); render();
      const ins = document.querySelectorAll(`.meals .meal:nth-child(${mi + 1}) input.food`); if (ins.length) ins[ins.length - 1].focus();
      return;
    }
    if (t.dataset.del != null) {
      const [mi, ii] = t.dataset.del.split(".").map(Number);
      const name = week(S.week).days[S.day].meals[mi].items[ii][0] || "potravina";
      return withUndo(`Odebráno: ${name}`, () => editableWeek(S.week).days[S.day].meals[mi].items.splice(ii, 1));
    }
    if (t.dataset.recipe != null) {
      const mi = +t.dataset.recipe, wk = week(S.week), m = wk.days[S.day].meals[mi], nx = wk.days[S.day + 1];
      return showRecipe(m.dish, m, nx && nx.meals[mi] && nx.meals[mi].dish === m.dish ? 2 : 1);
    }
    if (t.dataset.reset != null) { const w = S.week; return withUndo(`${week(w).name} vrácen do původní podoby`, () => { delete S.plans[planKey(w)]; }); }
    if (t.dataset.delweek != null) {
      const w = S.week, name = week(w).name;
      return withUndo(`Smazán: ${name}`, () => {
        S.customWeeks.splice(w - BUILTIN, 1);
        const shop = {}, extra = {};
        for (const k in S.shop) { const i = +k; if (i < w) shop[i] = S.shop[k]; else if (i > w) shop[i - 1] = S.shop[k]; }
        for (const k in S.shopExtra) { const i = +k; if (i < w) extra[i] = S.shopExtra[k]; else if (i > w) extra[i - 1] = S.shopExtra[k]; }
        S.shop = shop; S.shopExtra = extra; S.week = Math.max(0, w - 1);
      });
    }
    if (t.dataset.openrec != null) return showRecipe(t.dataset.openrec);
    if (t.dataset.rescue != null) return showRescue(+t.dataset.rescue);
    if (t.dataset.eatout != null) return openOut(+t.dataset.eatout);
    if (t.dataset.leftopen != null) return showLeft();
    if (t.dataset.newrec != null) return openEditor(null);
    if (t.dataset.wdel != null) { const dd = t.dataset.wdel; return withUndo(`Smazáno vážení z ${fmtDate(dd)}`, () => { tomb("w:" + dd); S.weights = S.weights.filter(w => w.date !== dd); }); }
    if (t.dataset.cycdel != null) { const d = t.dataset.cycdel; cycOpen = true; return withUndo("Datum smazané", () => { tomb("y:" + d); S.cycle = S.cycle.filter(c => c.date !== d); }); }
    if (t.dataset.mdel != null) { const dd = t.dataset.mdel; return withUndo(`Smazány míry z ${fmtDate(dd)}`, () => { tomb("m:" + dd); S.measures = S.measures.filter(w => w.date !== dd); }); }
    if (t.dataset.shopreset != null) {
      const w = S.week, any = shopCounts().done > 0;
      return withUndo(any ? "Zaškrtnutí zrušeno" : lateKeys(w).length ? "Velký nákup zaškrtnutý, zbývá čtvrteční dokup" : "Všechno zaškrtnuté", () => {
        if (any) { Object.keys(S.shop[w] || {}).forEach(n => noteStock(n, w, false)); delete S.shop[w]; (S.shopExtra[w] || []).forEach(x => { x.done = false; }); }
        else { S.shop[w] = {}; Object.keys(firstList(w)).forEach(n => { S.shop[w][n] = true; noteStock(n, w, true); }); if (bagCount(w)) S.shop[w][BAGS] = true; spices(w).forEach(x => { S.shop[w][x.n] = true; }); (S.shopExtra[w] || []).forEach(x => { x.done = true; }); }
      });
    }
    if (t.dataset.xdel != null) { const w = S.week, i = +t.dataset.xdel; return withUndo("Položka smazána", () => { S.shopExtra[w].splice(i, 1); }); }
    if (t.dataset.share != null) return shareShop();
    if (t.dataset.stock != null) { e.preventDefault(); return editStock(t.dataset.stock); }
    if (t.dataset.price != null) { e.preventDefault(); return editPrice(t.dataset.price); }
    if (t.dataset.sale != null) { e.preventDefault(); return editSale(t.dataset.sale); }
    if (t.dataset.home != null) {
      e.preventDefault(); const n = t.dataset.home, was = !!S.pantry[n];
      return withUndo(was ? `${n.replace(/ \(.*\)$/, "")} je zpátky v nákupu` : `${n.replace(/ \(.*\)$/, "")}: mám doma`, () => {
        if (was) { delete S.pantry[n]; tomb("p:" + n); } else { S.pantry[n] = true; delete S.del["p:" + n]; }
      });
    }
    if (t.dataset.shopprint != null) return printHTML(sheet(shopPrintHTML()));
    if (t.dataset.walkkind) { walkKind = t.dataset.walkkind; t.parentElement.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === t)); return; }
    if (t.dataset.kdel != null) return withUndo("Chození smazané", () => { tomb("k:" + t.dataset.kdel); S.walks = S.walks.filter(w => w.id !== +t.dataset.kdel); });
    if (t.dataset.gymopen != null) { gymOpen = true; keepTyped(render); const b = $("[data-gymsel].on"); if (b) b.focus({ preventScroll: true }); return; }
    if (t.dataset.gymsel) { gymSel = t.dataset.gymsel; return render(); }
    if (t.dataset.gdel != null) { const i = +t.dataset.gdel; return withUndo("Trénink smazán", () => { const g = S.workouts[i]; if (g) tomb(gKey(g)); S.workouts.splice(i, 1); }); }
    if (t.dataset.gymsave != null) return saveWorkout();
    if (t.dataset.gadd != null) return openPicker(null, t.dataset.gadd);
    if (t.dataset.gwstart) return startGuide(t.dataset.gwstart, t.dataset.short != null);
    if (t.dataset.gnote) {
      const n = t.dataset.gnote, v = prompt(isBand(n) ? `Která guma: ${n}\nNapř. zelená` : `Nastavení stroje: ${n}\nNapř. sedačka 4, válec 2`, S.gymNotes[n] || ""); if (v == null) return;
      S.gymNotes[n] = v.trim().slice(0, 80); save(); return keepTyped(render);
    }
    if (t.dataset.mday != null) return cycleDay(+t.dataset.mday);
    if (t.dataset.gswap != null) return openPicker(+t.dataset.gswap);
    if (t.dataset.gmove) { const [i, d] = t.dataset.gmove.split(".").map(Number); return changeTrain("Pořadí změněné", l => { l.splice(i + d, 0, l.splice(i, 1)[0]); }); }
    if (t.dataset.gout != null) return changeTrain("Cvik odebraný", l => { l.splice(+t.dataset.gout, 1); });
    if (t.dataset.gedit != null) { gymEdit = !gymEdit; gymSel = $("[data-gymsel].on").dataset.gymsel; return keepTyped(render); }
    if (t.dataset.greset != null) { const sel = $("[data-gymsel].on").dataset.gymsel; gymSel = sel; return withUndo("Původní cviky vrácené", () => { S.train = null; }); }
    if (t.dataset.theme) { S.theme = t.dataset.theme; save(true); applyTheme(); return renderApp(); }
    if (t.dataset.accent) { S.accent = t.dataset.accent; save(true); applyTheme(); return renderApp(); }
    if (t.dataset.install != null) return doInstall();
    if (t.dataset.export != null) return exportData();
    if (t.dataset.send != null) return sendData();
    if (t.dataset.snooze != null) { S.backupSnooze = Date.now(); save(true); return render(); }
    const fa = t.dataset.file;
    if (fa === "create") return createFile();
    if (fa === "open") return openFile();
    if (fa === "grant") return grantFile();
    if (fa === "now") return writeFile();
    if (fa === "off") return disconnectFile();
  });
  $("#view").addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.g) { const [mi, ii] = t.dataset.g.split(".").map(Number); editableWeek(S.week).days[S.day].meals[mi].items[ii][1] = Math.max(0, +t.value || 0); save(); return render(); }
    if (t.dataset.food) {
      const [mi, ii] = t.dataset.food.split(".").map(Number);
      const hit = matchFood(t.value);
      if (hit) { editableWeek(S.week).days[S.day].meals[mi].items[ii][0] = hit; save(); }
      return render();
    }
    if (t.dataset.shop) { S.shop[S.week] = S.shop[S.week] || {}; S.shop[S.week][t.dataset.shop] = t.checked; noteStock(t.dataset.shop, S.week, t.checked); save(); t.closest(".shop-item").classList.toggle("done", t.checked); updateShopCount(); if (shopMode() && t.checked) { const n = t.dataset.shop, w = S.week; say(`${searchName(n.replace(LATE, ""))}: v košíku`, () => { delete S.shop[w][n]; noteStock(n, w, false); save(); render(); }); } return; }
    if (t.dataset.xshop != null) { const x = S.shopExtra[S.week][+t.dataset.xshop]; x.done = t.checked; save(); t.closest(".shop-item").classList.toggle("done", t.checked); return updateShopCount(); }
    if (t.dataset.gd != null) { const f = t.dataset.gf, set = new Set(dayList(f)); t.checked ? set.add(+t.dataset.gd) : set.delete(+t.dataset.gd); S.profile[f] = [...set].sort().join(","); t.parentElement.classList.toggle("on", t.checked); return save(); }
    if (t.dataset.p === "planStart" && !okDate(t.value)) return; // ještě se píše, dořeší focusout
    if (t.dataset.p) { S.profile[t.dataset.p] = t.value; if (t.dataset.p === "planStart") { goToday(); save(); return render(); } save(); return renderProfileTargets(); }
    if (t.id === "dealsFile") { const f = t.files[0]; t.value = ""; return importData(f); }
    if (t.id === "importFile") { const f = t.files[0]; t.value = ""; return importData(f); }
    if (t.dataset.fphin != null) { const f = t.files[0]; t.value = ""; return addFoodPhoto(f, t.dataset.k, t.dataset.fphin); }
    if (t.id === "photoIn") { const f = t.files[0]; t.value = ""; return addPhoto(f); }
    if (t.dataset.cmp) { const v = +t.value; if (t.dataset.cmp === "a") cmpA = v; else cmpB = v; return drawPhotos(); }
  });
  $("#view").addEventListener("input", e => { // jiný den = jeho poznámka; rozepsaný text zůstane
    const n = $("#tnote"); if (e.target.id === "gdate" && n && n.value === n.defaultValue) n.value = n.defaultValue = trainerNote(e.target.value);
  });
  $("#view").addEventListener("focusout", e => {
    const t = e.target; if (t.id !== "p_planStart" || t.value === S.profile.planStart) return;
    if (!t.value && !t.validity.badInput) { S.profile.planStart = ""; save(); return render(); }
    if (!okDate(t.value)) { t.value = S.profile.planStart; say("Zadej celé datum s rokem 2026 nebo pozdějším."); }
  });
  $("#view").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target;
    if (f.id === "cycForm") return addCycle();
    if (f.id === "wform") {
      const date = $("#wdate").value, kg = parseFloat($("#wkg").value.replace(",", "."));
      if (!okDate(date) || !kg) return;
      S.weights = S.weights.filter(w => w.date !== date).concat({ date, kg });
      save(); render();
    } else if (f.id === "kform") {
      const min = Math.round(+$("#kmin").value), date = $("#kdate").value, kind = $("[data-walkkind].on").dataset.walkkind;
      if (!okDate(date) || !(min > 0)) return;
      let id = Date.now(); while (S.walks.some(w => w.id === id)) id++;
      withUndo(`Zapsáno ${min} minut 🚶`, () => { S.walks.push({ id, date, min, kind }); });
    } else if (f.id === "qwform") {
      const kg = parseFloat($("#qwkg").value.replace(",", ".")); if (!kg) return;
      const ws = sortedWeights(), prev = ws.filter(w => w.date < todayISO()).pop();
      S.weights = S.weights.filter(w => w.date !== todayISO()).concat({ date: todayISO(), kg });
      save(); render();
      const d = prev ? kg - prev.kg : null;
      say(d == null ? "Zapsáno, tohle je tvůj start 💪" : d < 0 ? `Zapsáno: −${r1(-d)} kg od minula 🎉` : d > 0 ? `Zapsáno: +${r1(d)} kg. ${waterDay(todayISO()) ? "Teď to může být jen voda kvůli cyklu, nic neměň." : "Nevadí, váha kolísá, sleduj spíš trend."}` : "Zapsáno, váha drží.");
    } else if (f.id === "mform") {
      const date = $("#mdate").value, v = id => { const x = parseFloat(($(id).value || "").replace(",", ".")); return isNaN(x) ? null : x; };
      const m = { date, pas: v("#mpas"), boky: v("#mboky"), stehno: v("#msteh") };
      if (!okDate(date) || (m.pas == null && m.boky == null && m.stehno == null)) return;
      S.measures = S.measures.filter(x => x.date !== date).concat(m);
      save(); render();
    } else if (f.id === "xform") {
      const n = $("#xname").value.trim(); if (!n) return;
      (S.shopExtra[S.week] = S.shopExtra[S.week] || []).push({ n, done: false });
      save(); render(); $("#xname").focus();
    }
  });

  // ---------- recepty ----------
  const recCat = m => m.startsWith("Svačina") ? "Svačina" : m === "Snídaně" ? "Snídaně" : "Oběd / večeře";
  const byCz = new Intl.Collator("cs").compare; // localeCompare s "cs" si řazení připravuje pokaždé znovu, je mnohem pomalejší
  function catalogMap() {
    const map = new Map();
    S.myRecipes.forEach(r => map.set(r.dish, Object.assign({}, r, { isMine: true, where: new Set() })));
    (window.MORE_RECIPES || []).forEach(r => { if (!map.has(r.dish)) map.set(r.dish, Object.assign({}, r, { isNew: !!r.fresh, where: new Set() })); });
    allWeeks().forEach((_, wi) => week(wi).days.forEach(d => d.meals.forEach(m => {
      let e = map.get(m.dish);
      if (!e) map.set(m.dish, e = { dish: m.dish, meal: recCat(m.meal), items: m.items, steps: window.RECIPES[m.dish], where: new Set() });
      e.where.add(`T${wi + 1} ${d.day.slice(0, 2)}`);
    })));
    return map;
  }
  const catalog = () => [...catalogMap().values()].sort((a, b) => byCz(a.dish, b.dish));
  const catEntry = dish => catalogMap().get(dish);
  let recFilter = "Vše", recQuery = "";
  // Kolik čeho do hrnce: pro mě, pro manžela a celkem (případně na 2 dny)
  let RC = null;
  const pcs = (n, g) => { const f = FOOD[n]; return f && f.pc ? ` <span class="muted">≈ ${r1(Math.round(g / f.pc * 2) / 2)} ks</span>` : ""; };
  const g5 = g => Math.round(g / 5) * 5;
  function rcTable() {
    const k = husK() || 1.5, { items, two, days, canDays } = RC;
    const mult = (1 + (two ? k : 0)) * days, list = items.filter(i => i[0] && i[1]), n = nutr(list);
    const tot = list.reduce((a, [, g]) => a + g * mult, 0);
    return `<div class="row rcopts">
        <div class="seg"><button type="button" data-m="rc2" data-v="0" class="${two ? "" : "on"}">Jen já</button><button type="button" data-m="rc2" data-v="1" class="${two ? "on" : ""}">Pro nás dva</button></div>
        ${canDays ? `<div class="seg"><button type="button" data-m="rcd" data-v="1" class="${days === 1 ? "on" : ""}">Na 1 den</button><button type="button" data-m="rcd" data-v="2" class="${days === 2 ? "on" : ""}">Na 2 dny</button></div>` : ""}
      </div>
      <div class="small muted" style="margin:8px 0">Moje porce: <b>${r0(n.kcal)} kcal</b> · bílkoviny ${r0(n.b)} g · sacharidy ${r0(n.s)} g · tuky ${r0(n.t)} g${eatCost(list) ? ` · asi ${kc1(eatCost(list))}` : ""}${eatCost(list) && mult > 1 ? `<br>Celý hrnec: asi <b>${kc1(eatCost(list, mult))}</b>` : ""}</div>
      <table class="items rctable"><tr class="muted small"><td>Surovina</td><td class="k">${me()}</td>${two ? `<td class="k">${hus()}</td>` : ""}<td class="k">do hrnce${days === 2 ? " (2 dny)" : ""}</td></tr>` +
      list.map(([nm, g]) => `<tr><td>${esc(nm)}</td><td class="k">${r0(g)} g</td>${two ? `<td class="k">${r0(g5(g * k))} g</td>` : ""}<td class="k"><b>${grams(g5(g * mult))}</b>${pcs(nm, g * mult)}</td></tr>`).join("") +
      `</table>
      <div class="small muted" style="margin-top:6px">Celkem do hrnce asi ${grams(g5(tot))} surovin.${days === 2 ? " Polovinu dej do krabiček na zítra." : ""}${two ? ` ${Cap(hus())} má porci ${kx(k)} větší.` : ""}</div>`;
  }
  // Sous-vide varianta: jen pro celé kusy masa a ryb, ne pro mleté, karbanátky a řízky ve strouhance
  function svOf(dish, items) {
    if (/karbanát|řízek|řízk|fritéz|vývar|polévk|guláš/i.test(dish)) return null;
    const it = (items || []).find(i => (window.SOUSVIDE || {})[i[0]]);
    return it ? window.SOUSVIDE[it[0]] : null;
  }
  const svMin = t => (+(/(\d+) h/.exec(t) || [])[1] || 0) * 60 + (+(/(\d+) min/.exec(t) || [])[1] || 0);
  function svPlan() {
    const out = $("#svOut"), m = /^(\d\d):(\d\d)/.exec($("#svEat").value); if (!m) { out.innerHTML = ""; return; }
    const eat = +m[1] * 60 + +m[2], put = eat - 10 - +$("#svThick").value;
    const at = x => { const y = (x + 1440) % 1440; return `${Math.floor(y / 60)}:${String(y % 60).padStart(2, "0")}${x < 0 ? " (den předem)" : ""}`; };
    const rows = [[put - 30, "zapni ohřev vody"], [put, "vlož sáček"], [eat - 40, "začni s přílohou"], [eat - 10, "vyndej maso a dokonči ho"]];
    out.innerHTML = rows.sort((a, b) => a[0] - b[0]).map(([t, x]) => `<li><b>${at(t)}</b> ${x}</li>`).join("");
  }
  $("#modal").addEventListener("input", e => { if (e.target.id === "svEat" || e.target.id === "svThick") svPlan(); });
  function svHtml(dish, items, slot) {
    const sv = svOf(dish, items); if (!sv) return "";
    const own = /sous-vide/i.test(dish);
    const end = own ? "Dokonči podle postupu výš."
      : sv.long ? "Šťávu ze sáčku nech projít varem a použij ji na omáčku. Maso nakrájej nebo natrhej vidličkami a přidej ho nakonec."
      : /tortill|wrap|quesadill/i.test(dish) ? "Nakrájej na plátky a dej do tortilly. Opékat už nemusíš."
      : /kari|paprice|omáč|rizot|stir-fry|kelé|těstovin|nudličk|kuskus|ragú/i.test(dish) ? "Zbytek uvař podle postupu výš, ale bez masa. Maso nakrájej, přidej úplně nakonec a jen prohřej."
      : sv.fish ? "Opatrně osuš a jez rovnou, nebo opeč 30 sekund na rozpálené pánvi. Přílohu připrav podle postupu výš."
      : "Osuš papírovou utěrkou a opeč 30–60 sekund z každé strany na rozpálené pánvi, nejlíp na lžičce ghí. Přílohu připrav podle postupu výš.";
    return `<details class="sv"${own ? " open" : ""}><summary>🌡️ ${own ? "Jak na sous-vide" : "Připravit v sous-vide"}: ${sv.t} °C</summary>
      <ol class="steps">
        <li>${sv.frozen ? "Rybu nech přes noc rozmrazit v lednici. " : ""}Ohřej lázeň na <b>${sv.t} °C</b>. Maso vlož, až když má voda teplotu.</li>
        <li>Osol a okořeň ${sv.name}. Česnek dej sušený, syrový do sáčku nepatří. Kousky naskládej vedle sebe v jedné vrstvě a zavakuuj.</li>
        <li>Změř nejtlustší místo a vař podle tabulky. Sáček musí být celý pod vodou. Když je kousek mezi dvěma řádky, platí delší čas.</li>
        <li>${end}</li>
      </ol>${sv.long ? `<p class="note">🕗 <b>Tenhle kus se vaří dlouho, aby změkl.</b> Dej ho vařit den předem, nádobu přikryj a občas zkontroluj, jestli je sáček celý pod vodou.</p>` : ""}
      <table class="svtable"><tr class="muted small"><td>Tloušťka</td><td>Čas při ${sv.t} °C</td></tr>${sv.times.map(([a, b]) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`).join("")}</table>
      <h3>Kdy začít</h3>
      <div class="row svplan"><label>Jíme v <input class="inp" type="time" id="svEat" value="${/^Oběd$/.test(slot) ? "12:00" : "18:00"}"></label>
        <label>Tloušťka <select class="inp" id="svThick">${sv.times.map(([a, b], i) => `<option value="${svMin(b)}"${i === Math.min(1, sv.times.length - 1) ? " selected" : ""}>${a}</option>`).join("")}</select></label></div>
      <ul id="svOut" aria-live="polite"></ul>
      <p class="small"><b>Na zítra:</b> sáček neotvírej, dej ho hned na 30 minut do vody s ledem a pak do lednice. Sněz do 3 dnů, nebo zamraz. Před jídlem pořádně prohřej, uvnitř aspoň na 70 °C. Na studeno jen rovnou z lednice.</p>
      <p class="small muted">Časy platí pro maso z lednice, ne zmrzlé. Nezkracuj je a teplotu nesnižuj. Mleté maso takhle nevař. Pro těhotné, malé děti a lidi s oslabenou imunitou maso propeč běžně.</p></details>`;
  }
  // Horkovzdušná fritéza: suché pečení, ne omáčky, rizota a jídla z hrnce
  const airHidden = e => e.air && !S.profile.airfryer;
  function airOf(dish, items) {
    const own = /fritéz/i.test(dish);
    if (!own && (/sous-vide|kari|paprice|omáč|rizot|kelé|stir-fry|nudličk|ragú|chilli|polév|kaší|pekáčk|těstovin|noky|salát(?!em)|fazole|kuskus|bulgur/i.test(dish) || !/peče|řízek|karbanát|plátek|panenka s|losos s|treska s|kuřecí prsa s|kuřecí stehna s/i.test(dish))) return null;
    const rows = (items || []).filter(([n]) => window.AIRFRY[n]).map(([n]) => { const x = window.AIRFRY_DISH.find(([re, f]) => f === n && re.test(dish)); return x ? x[2] : window.AIRFRY[n]; }).filter(Boolean);
    return rows.length && (own || rows.some(r => r.core) || /batát/i.test(dish)) ? rows.sort((a, b) => b.max - a.max) : null;
  }
  function airHtml(dish, items) {
    const own = /fritéz/i.test(dish), rows = own || S.profile.airfryer ? airOf(dish, items) : null; if (!rows) return "";
    return `<details class="sv air"${own ? " open" : ""}><summary>🍟 ${own ? "Teploty a časy ve fritéze" : "Připravit ve fritéze"}</summary>
      <table class="svtable airtable"><tr class="muted small"><td>Co</td><td>Teplota</td><td>Čas</td></tr>${rows.map(r => `<tr><td>${esc(r.name)}${r.core ? `<br><span class="small muted">uvnitř aspoň ${r.core} °C${r.rest ? `, pak ${r.rest} min odpočinek` : ""}</span>` : ""}</td><td>${r.t} °C</td><td><b>${r.min}–${r.max} min</b></td></tr>`).join("")}</table>
      <ol class="steps">
        <li>Fritézu 3 minuty předehřej.</li>
        <li>Jídlo polož v jedné vrstvě a koš nepřeplňuj. Porce pro dva peč radši nadvakrát.</li>
        ${rows.length > 1 ? "<li>Začni tím, co trvá nejdéle, a ostatní přidej později. V jednom koši nastav teplotu pro maso a přílohu nech o pár minut déle.</li>" : ""}
        <li>V polovině maso otoč a zeleninu protřes.</li>
        ${rows.some(r => r.core) ? "<li>Maso zkontroluj teploměrem v nejtlustším místě. Rozhoduje teplota, ne čas.</li>" : ""}
      </ol>
      <p class="small muted">Časy jsou orientační a liší se podle fritézy. Napoprvé zkontroluj jídlo dřív.</p></details>`;
  }
  // ---------- maso na celý týden: naložit, zavakuovat, zamrazit ----------
  const MARINADES = [
    [/kari/i, "kari koření a trocha sušeného zázvoru"], [/paprice/i, "sladká paprika a mletý kmín"], [/sladkokysel/i, "sušený zázvor a sušený česnek"],
    [/tortill|wrap|quesadill/i, "uzená paprika, římský kmín a sušený česnek"], [/losos|tresk/i, "pažitka, pepř a citronová kůra"], [/panenk/i, "lžička hořčice a tymián"],
    [/těstovin|rizot|špaget/i, "oregano, bazalka a sušený česnek"], [/pohank|čočk/i, "majoránka a sušený česnek"], [/kuskus/i, "mletý koriandr, kurkuma a sušený česnek"],
    [/steak|hovězí/i, "hrubý pepř, tymián a sušený česnek"], [/vepřov/i, "kmín, sladká paprika a sušený česnek"], [/kachn/i, "majoránka a mletý kmín"],
    [/pečená/i, "sladká paprika, tymián a sušený česnek"], [/./, "pepř, sušený česnek a tymián"]];
  const meatKey = (t, w) => t == null ? `w${w}` : iso(mondayOf(t));
  // Jeden sáček = jedno jídlo na jeden den, případně i pro manžela.
  function meatBags(wk) {
    const out = [], k = husK();
    wk.days.forEach((day, di) => [2, 4].forEach(mi => {
      const m = day.meals[mi]; if (!m) return;
      m.items.filter(([n, g]) => g > 0 && /\(syrov|^(Treska|Krevety)/.test(n)).forEach(([n, g]) => {
        const sum = g5(g * (1 + (isHus(m) ? k : 0))), prev = out.find(b => b.mi === mi && b.food === n && b.m.dish === m.dish && b.g === sum && b.days[b.days.length - 1] === di - 1);
        if (prev) return prev.days.push(di);
        const sv = svOf(m.dish, m.items);
        out.push({ m, mi, food: n, me: g, hus: isHus(m) ? husG(g) : 0, g: sum, days: [di], name: searchName(n).toLowerCase(), sv: sv === window.SOUSVIDE[n] ? sv : null, frozen: /mražen/i.test(n) });
      });
    }));
    return out;
  }
  let meatW = null, meatMode = "raw";
  const spoon = g => { const h = Math.max(1, Math.round(g / 300)); return h === 1 ? "½ lžičky" : h === 2 ? "1 lžička" : `${Math.floor(h / 2)}${h % 2 ? "½" : ""} lžičky`; };
  function showMeat() {
    const w = meatW, wk = week(w), t = dayDate(w, 0), key = meatKey(t, w), bags = meatBags(wk), D = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"], raw = meatMode === "raw", on = S.meat[key];
    const sv = bags.filter(b => b.sv && !b.frozen), rest = bags.filter(b => !b.sv && !b.frozen), fr = bags.filter(b => b.frozen);
    const count = b => b.days.length > 1 ? `${b.days.length} sáčky po ${grams(b.g)}` : `1 sáček ${grams(b.g)}`;
    const row = (b, x) => `<li><b>${b.days.map(d => D[d]).join(" + ")}: ${esc(b.m.dish)}</b><br>${esc(b.name)}, ${count(b)}${b.hus ? ` <span class="small muted">(${me()} ${grams(b.me)} + ${hus()} ${grams(b.hus)})</span>` : ""}${x ? `<br><span class="small">${x}</span>` : ""}</li>`;
    const eve = D.map((_, d) => [d, bags.filter(b => b.days.includes(d))]).filter(([d, l]) => d && l.length);
    $("#modalBody").innerHTML = `<div id="meat"><h2>🧊 Maso na celý týden</h2>
      <div class="row between"><b>${esc(wk.name)}${t != null ? ` (${fmtDM(t)}–${fmtDM(dayDate(w, 6))})` : ""}</b><button type="button" class="chip" data-meatnext>Další týden →</button></div>
      <p class="small muted">V neděli všechno nachystáš a pak jen večer vyndáš sáček na zítřek. Jeden sáček je jedno jídlo na jeden den. ${husSlot("Večeře") ? "Obědy i večeře jsou pro vás oba." : "Obědy jsou pro vás oba, večeře jen pro tebe."}</p>
      <div class="seg">${[["raw", "Naložit syrové"], ["cooked", "Uvařit předem"]].map(([v, n]) => `<button type="button" data-meatmode="${v}" class="${v === meatMode ? "on" : ""}" aria-pressed="${v === meatMode}">${n}</button>`).join("")}</div>
      <ol class="steps">${(raw ? ["Použij čerstvé maso, ne už jednou rozmrazené.", "Osol ho, okořeň podle seznamu a dej do sáčku v jedné vrstvě, ať je placatý. Syrový česnek do sáčku nedávej.", "Zavakuuj a napiš na něj jídlo a den.", "Sáčky na pondělí dej do lednice, ostatní hned do mrazáku. Spotřebuj je do měsíce."]
        : ["Osol, okořeň, zavakuuj v jedné vrstvě a popiš sáčky.", "Vař od nejnižší teploty po nejvyšší. Časy podle tloušťky najdeš u každého jídla.", "Sáčky neotvírej a hned je dej na 30 minut do vody s ledem.", "Na pondělí a úterý do lednice, ostatní do mrazáku. Spotřebuj je do měsíce."]).map(x => `<li>${x}</li>`).join("")}</ol>
      ${sv.length ? `<h3 class="pickh">🌡️ Do sous-vide</h3><ul class="mlist">${(raw ? sv : sv.slice().sort((a, b) => a.sv.t - b.sv.t)).map(b => row(b, `Na sáček ${spoon(b.g)} soli, ${MARINADES.find(([r]) => r.test(b.m.dish))[1]}.<br><b>${b.sv.t} °C</b>: ${b.sv.times.map(([a, c]) => `${a} ${c}`).join(", ")}`)).join("")}</ul>` : ""}
      ${rest.length ? `<h3 class="pickh">🍳 Jen zamrazit</h3><p class="small muted">Mleté maso, karbanátky a řízky do sous-vide nepatří. Zamraz je syrové a neochucené v placatém sáčku a pak je uvař podle receptu.</p><ul class="mlist">${rest.map(b => row(b)).join("")}</ul>` : ""}
      ${fr.length ? `<h3 class="pickh">❄️ Kup mražené</h3><ul class="mlist">${fr.map(b => row(b, "Nech v původním obalu v mrazáku.")).join("")}</ul>` : ""}
      ${bags.length ? `<h3 class="pickh">🌙 Kdy co vyndat</h3><ul class="mlist small">${eve.map(([d, l]) => `<li><b>${D[d - 1]} večer:</b> ${l.map(b => `${esc(b.name)} (${esc(b.m.dish)})`).join(", ")}</li>`).join("")}</ul>` : `<p>V tomhle týdnu žádné syrové maso není.</p>`}
      <p class="small"><b>V den jídla:</b> ${raw ? "maso musí být úplně rozmrzlé, časy platí jen pro maso z lednice. Dej sáček do lázně, pak maso krátce opeč." : "ohřej ho tak, aby bylo uvnitř aspoň 70 °C, třeba v omáčce nebo na pánvi."} Rozmrazuj jen v lednici, ne na lince. Rozmrzlé maso uvař do 24 hodin a znovu ho nemraz.</p>
      <label class="row meaton"><input type="checkbox" data-meaton${on ? " checked" : ""}> <span>Mám nachystáno, připomínej mi v jídelníčku, co večer vyndat</span></label></div>`;
    if (!$("#modal").open) $("#modal").showModal();
  }
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-meatnext], [data-meatmode]"); if (!b) return;
    if (b.dataset.meatmode) { meatMode = b.dataset.meatmode; showMeat(); return $(`[data-meatmode="${meatMode}"]`).focus(); }
    meatW = (meatW + 1) % allWeeks().length; showMeat(); $("[data-meatnext]").focus();
  });
  $("#modal").addEventListener("change", e => {
    if (e.target.dataset.meaton == null) return;
    S.meat[meatKey(dayDate(meatW, 0), meatW)] = e.target.checked; save(); render();
  });
  function showRecipe(dish, meal, cookDays) {
    const entry = catEntry(dish);
    const steps = (entry && entry.steps) || window.RECIPES[dish];
    const fromCatalog = !meal;
    if (!meal && entry) meal = { items: entry.items, meal: entry.meal };
    let h = `<div class="rhero">${recPic({ dish, items: (meal && meal.items) || (entry && entry.items) || [] })}<h2>${esc(dish)}${entry && entry.isMine ? ` <span class="mine">můj recept</span>` : ""}</h2></div>
      <div class="row favrow">${voteRow(dish, "me", 'data-m="fav"')}${husSlot((meal && meal.meal) || (entry && entry.meal)) ? voteRow(dish, "hus", 'data-m="fav"') : ""}
      ${entry && entry.isMine ? `<button class="chip" type="button" data-m="edit" data-dish="${esc(dish)}">✏️ Upravit</button><button class="chip" type="button" data-m="delmine" data-dish="${esc(dish)}">🗑 Smazat</button>` : ""}</div>`;
    if (meal) {
      RC = { items: meal.items, two: isHus(meal), days: cookDays || 1, canDays: (cookDays || 1) > 1 || /Oběd|Večeře|večeře/.test(meal.meal || (entry && entry.meal) || "") };
      h += `<div id="rcBox">${rcTable()}</div>`;
    } else RC = null;
    if (steps && steps.length > 1 && RC) h += `<button type="button" class="btn wide" data-ck="start" data-dish="${esc(dish)}" style="margin-top:12px">▶ Vařit krok za krokem</button>`;
    h += steps && steps.length ? `<ol class="steps">${steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : `<p class="muted">Bez vaření, stačí připravit a sníst.</p>`;
    const vids = cookVids(dish); if (vids.length) h += `<div class="ytbox"><h3 class="pickh">🎬 Podívej se na video</h3>${vids.map(ytRow).join("")}<p class="small muted">Postup ve videu se může trochu lišit. Gramy drž podle appky.</p></div>`;
    h += svHtml(dish, meal ? meal.items : entry && entry.items, meal && meal.meal) + airHtml(dish, meal ? meal.items : entry && entry.items);
    if (fromCatalog && entry) {
      const wk = week(S.week), slots = wk.days[0].meals.map(m => m.meal);
      const defSlot = entry.meal === "Snídaně" ? 0 : entry.meal === "Svačina" ? 1 : 2;
      h += `<div class="insert"><h3>Dát do jídelníčku</h3>
        <div class="row">
          <select class="inp" id="insDay" aria-label="Den">${wk.days.map((d, i) => `<option value="${i}"${i === S.day ? " selected" : ""}>${esc(d.day)}</option>`).join("")}</select>
          <select class="inp" id="insMeal" aria-label="Jídlo">${slots.map((s, i) => `<option value="${i}"${i === defSlot ? " selected" : ""}>${esc(s)}</option>`).join("")}</select>
          <button class="btn" type="button" id="insGo" data-dish="${esc(dish)}">Vložit</button>
        </div>
        <div class="small muted">Nahradí jídlo v ${esc(wk.name.toLowerCase())}. Nákupní seznam se sám přepočítá. Změnu jde vrátit tlačítkem Zpět.</div></div>`;
    }
    if ("wakeLock" in navigator) h += `<p class="small muted" style="margin-top:10px">📱 Dokud máš recept otevřený, obrazovka nezhasne.</p>`;
    $("#modalBody").innerHTML = h;
    if ($("#svOut")) svPlan();
    if (!$("#modal").open) $("#modal").showModal(); keepAwake();
  }

  // --- editor vlastního receptu ---
  let ED = null;
  function openEditor(dish) {
    const src = dish ? S.myRecipes.find(r => r.dish === dish) : null;
    ED = src ? { orig: src.dish, dish: src.dish, meal: src.meal, items: JSON.parse(JSON.stringify(src.items)), steps: (src.steps || []).join("\n") }
      : { orig: null, dish: "", meal: "Oběd / večeře", items: [["", 100]], steps: "" };
    drawEditor();
    if (!$("#modal").open) $("#modal").showModal();
  }
  function drawEditor() {
    const n = nutr(ED.items);
    $("#modalBody").innerHTML = `<h2>${ED.orig ? "Upravit recept" : "Nový vlastní recept"}</h2>
      <p class="small muted">Uloží se jen u tebe (v prohlížeči a ve tvém souboru s daty), na internet nejde.</p>
      <div class="ed">
        <label>Název<input class="inp edin" id="edName" value="${esc(ED.dish)}" placeholder="např. Kuřecí nudle podle mě"></label>
        <label>Typ jídla<select class="inp edin" id="edMeal">${["Snídaně", "Svačina", "Oběd / večeře"].map(c => `<option${c === ED.meal ? " selected" : ""}>${c}</option>`).join("")}</select></label>
        <div><b>Suroviny</b> <span class="small muted">(moje porce)</span></div>
        <table class="items">${ED.items.map(([fn, g], i) => `<tr>
          <td><input class="food" list="foodlist" value="${esc(fn)}" data-edf="${i}" placeholder="Napiš potravinu…" autocomplete="off"></td>
          <td class="g"><span class="gin"><input type="number" inputmode="numeric" min="0" step="5" value="${g}" data-edg="${i}"> g</span></td>
          <td class="x"><button class="icon-btn" type="button" data-m="edDel" data-i="${i}" aria-label="Odebrat">✕</button></td></tr>`).join("")}</table>
        <button class="chip" type="button" data-m="edAdd">+ surovina</button>
        <div class="small" id="edKcal" style="margin-top:6px">Celkem <b>${r0(n.kcal)} kcal</b> · bílkoviny ${r0(n.b)} g · sacharidy ${r0(n.s)} g · tuky ${r0(n.t)} g</div>
        <label>Postup <span class="small muted">(každý krok na nový řádek)</span><textarea class="inp edin" id="edSteps" rows="5">${esc(ED.steps)}</textarea></label>
        <div class="small muted">Potravinu vyber ze seznamu. Když tam nějaká chybí, napiš mi a přidám ji.</div>
        <button class="btn" type="button" data-m="edSave">Uložit recept</button>
      </div>`;
  }
  function edSync() {
    if (!ED || !$("#edName")) return;
    ED.dish = $("#edName").value; ED.meal = $("#edMeal").value; ED.steps = $("#edSteps").value;
  }
  $("#modal").addEventListener("change", e => {
    const t = e.target; if (!ED) return;
    if (t.dataset.edf != null) { const hit = matchFood(t.value); ED.items[+t.dataset.edf][0] = hit || ""; edSync(); drawEditor(); }
    if (t.dataset.edg != null) { ED.items[+t.dataset.edg][1] = Math.max(0, +t.value || 0); edSync(); drawEditor(); }
  });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "insGo") {
      const entry = catEntry(b.dataset.dish), d = +$("#insDay").value, mi = +$("#insMeal").value;
      $("#modal").close();
      S.day = d; S.planView = "day"; S.tab = "plan";
      document.querySelectorAll(".tabs button[data-tab]").forEach(x => x.classList.toggle("active", x.dataset.tab === "plan"));
      // Po a Út, St a Čt, Pá a So jí stejně, takže výměna platí pro oba dny. Den, který už byl, zůstane.
      const old = week(S.week).days[d].meals[mi].dish, d2 = d === 6 ? -1 : d ^ 1, m2 = d2 >= 0 && week(S.week).days[d2].meals[mi];
      const t2 = d2 >= 0 ? dayDate(S.week, d2) : null, both = !!m2 && m2.dish === old && !(t2 != null && t2 < tOf(todayISO()));
      withUndo(`Vloženo${both ? " na oba dny" : ""}: ${entry.dish}`, () => {
        const days = editableWeek(S.week).days;
        (both ? [d, d2] : [d]).forEach(x => {
          const m = days[x].meals[mi];
          m.dish = entry.dish; m.items = JSON.parse(JSON.stringify(entry.items)); m.note = "";
          m.husband = /Oběd/.test(m.meal);
        });
      });
      return window.scrollTo(0, 0);
    }
    const a = b.dataset.m; if (!a) return;
    if (a === "fav") {
      const v = +b.dataset.v, d = b.dataset.dish, who = b.dataset.who;
      setVote(who, d, v); document.querySelectorAll(`#modal [data-who="${who}"]`).forEach(x => { const on = votes(who)[d] === +x.dataset.v; x.classList.toggle("on", on); x.classList.toggle("bad", on && +x.dataset.v < 0); x.setAttribute("aria-pressed", on); });
      if (S.tab === "plan") render(); if (S.tab === "recipes") drawRecList();
    } else if (a === "edit") { openEditor(b.dataset.dish); }
    else if (a === "delmine") {
      const d = b.dataset.dish; $("#modal").close();
      withUndo(`Recept smazán: ${d}`, () => { tomb("r:" + d); S.myRecipes = S.myRecipes.filter(r => r.dish !== d); });
    } else if (a === "edAdd") { edSync(); ED.items.push(["", 100]); drawEditor(); const f = document.querySelectorAll("[data-edf]"); f[f.length - 1].focus(); }
    else if (a === "edDel") { edSync(); ED.items.splice(+b.dataset.i, 1); if (!ED.items.length) ED.items.push(["", 100]); drawEditor(); }
    else if (a === "edSave") {
      edSync();
      const dish = ED.dish.trim(), items = ED.items.filter(i => i[0] && i[1]);
      if (!dish) return alert("Napiš název receptu.");
      if (!items.length) return alert("Přidej aspoň jednu surovinu s gramy.");
      if (dish !== ED.orig && catEntry(dish)) return alert("Recept s tímhle názvem už existuje, zvol jiný.");
      const rec = { dish, meal: ED.meal, items, steps: ED.steps.split("\n").map(s => s.trim()).filter(Boolean) };
      S.myRecipes = S.myRecipes.filter(r => r.dish !== ED.orig).concat(rec);
      if (ED.orig && ED.orig !== dish) [S.fav, S.favHus].forEach(o => { if (o[ED.orig]) { o[dish] = o[ED.orig]; delete o[ED.orig]; } });
      ED = null; save();
      if (S.tab === "recipes") render();
      showRecipe(dish); say("Recept uložený");
    } else if (a === "gen") {
      const prep = $("#genPrep").checked; $("#modal").close();
      withUndo("Nový týden je hotový", () => {
        S.customWeeks.push(genWeek(prep));
        S.week = allWeeks().length - 1; S.day = 0; S.planView = "day"; S.tab = "plan";
        document.querySelectorAll(".tabs button[data-tab]").forEach(x => x.classList.toggle("active", x.dataset.tab === "plan"));
      });
      window.scrollTo(0, 0);
    }
  });
  $("#modal").addEventListener("close", () => { ED = null; });
  // ---------- žebříčky potravin a omáčky ----------
  const TOPS = { b: ["💪 Bílkoviny", "Kolik gramů bílkovin je v běžné porci."], v: ["🌾 Vláknina", "Kolik gramů vlákniny je v běžné porci. Cíl je aspoň 25 g denně."], low: ["🥗 Hodně za málo", "Čím se zasytíš a skoro nic to nestojí: nejmíň kalorií na 100 g."], cheap: ["💰 Levné bílkoviny", "Kolik stojí 20 g bílkovin podle cen, které má appka."], fat: ["🥑 Pozor na lžičku", "Zdravé i méně zdravé, ale vydatné: nejvíc kalorií v malém množství."] };
  const portion = f => /Olivový|Máslo$|^Ghí|Majonéza|Med$|Arašídové|Pesto|Džem/.test(f.n) ? 15 : /^Vlašské|^Mandle|čokoláda/.test(f.n) ? 30 : /^Chia/.test(f.n) ? 15 : /\(suchá\)|\(suché\)|\(suchý\)|vločky|Müsli|Corn/.test(f.n) ? 60 : /prášek/.test(f.n) ? 30 : /Parmazán/.test(f.n) ? 20 : /^Avokádo/.test(f.n) ? 75 : /Eidam|Gouda|ermelín|Mozzarella|Párky|šunka|Šunka|Balkán|Lučina|Hummus|Slanina|tvarůžky/.test(f.n) ? 50 : /chléb|Chléb|ohlík|Bageta|tortilla|chlebíčky/.test(f.n) ? 60 : /^Vejce/.test(f.n) ? 110 : f.dep === "Maso a ryby" || /syrov|filé|Krevety|Tuňák/.test(f.n) ? 130 : 150;
  function showTops(k = "b") {
    const l = window.FOODS.filter(f => f.dep !== "Hotová jídla a mlsání" && !/^(Česnek|Hořčice|Sójová|Kečup)/.test(f.n)), g = portion, per = (f, x) => (f[x] || 0) * g(f) / 100, cost = f => f.b >= 5 && f.b * 4 / f.kcal >= .2 && basePerKg(f.n) > 0 ? basePerKg(f.n) * 2 / f.b : 0;
    const row = { b: f => [per(f, "b"), `${r0(per(f, "b"))} g`], v: f => [per(f, "v"), `${r1(per(f, "v"))} g`], low: f => [-f.kcal, `${r0(f.kcal)} kcal`], cheap: f => [cost(f) ? -cost(f) : -1e9, `${r0(cost(f))} Kč`], fat: f => [f.t >= 14 && f.dep !== "Maso a ryby" && !/syrov/.test(f.n) ? f.kcal : 0, `${r0(per(f, "kcal"))} kcal`] }[k];
    const top = l.map(f => ({ f, x: row(f) })).filter(o => o.x[0] && o.x[0] > -1e9).sort((a, b) => b.x[0] - a.x[0]).slice(0, 12);
    $("#modalBody").innerHTML = `<div id="tops"><h2 tabindex="-1">📊 Kde co najdu</h2><div class="row lchips">${Object.entries(TOPS).map(([id, t]) => `<button type="button" class="chip${id === k ? " on" : ""}" aria-pressed="${id === k}" data-tops="${id}">${t[0]}</button>`).join("")}</div>
      <p class="small muted">${TOPS[k][1]}</p><table class="wlist">${top.map(({ f, x }, i) => `<tr><td>${i + 1}.</td><td>${esc(f.n)}${k === "low" || k === "cheap" ? "" : `<div class="small muted">${g(f)} g${k === "fat" ? "" : `, ${r0(per(f, "kcal"))} kcal`}</div>`}</td><td><b>${x[1]}</b></td></tr>`).join("")}</table></div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#tops h2").focus({ preventScroll: true });
  }
  function showSauces() {
    $("#modalBody").innerHTML = `<div id="sauces"><h2 tabindex="-1">🥣 Omáčky a zálivky</h2><p class="small muted">Do 60 kcal na porci. Obyčejné kuře s rýží s nimi chutná pokaždé jinak.</p>${window.SAUCES.map(([n, to, items, how]) => { const x = nutr(items); return `<details class="case"><summary>${esc(n)} <span class="small muted">${r0(x.kcal)} kcal</span></summary><p class="small"><b>Hodí se k:</b> ${esc(to)}</p><p class="small"><b>Na porci:</b> ${items.map(([f, g]) => `${esc(f)} ${g} g`).join(", ")}</p><p>${esc(how)}</p></details>`; }).join("")}<p class="small muted">Kalorie si k jídlu přičti v Jídelníčku přes „Snědla jsem něco navíc“.</p></div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#sauces h2").focus({ preventScroll: true });
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-tops], [data-sauces]"); if (b) b.dataset.tops != null ? showTops(b.dataset.tops || "b") : showSauces(); });
  function renderRecipes() {
    const cats = ["Vše", "Snídaně", "Svačina", "Oběd / večeře", "💰 Levné", "🌱 V sezóně", "🌡️ Sous-vide", "🍟 Fritéza", "❤️ Oblíbené", "Moje", "Nové"];
    $("#view").innerHTML = `<div class="row" style="margin-bottom:10px"><input class="inp search" id="rsearch" placeholder="Hledat recept…" aria-label="Hledat recept, třeba kuřecí nebo toast" value="${esc(recQuery)}" style="flex:1;margin:0">
      <button class="btn" data-newrec>+ Vlastní recept</button></div>
      <button class="btn sec wide" data-leftopen style="margin:0 0 10px">🥕 Co se zbytky? Najdi recept</button>
      <div class="filters">${cats.map(c => `<button class="chip${c === recFilter ? " on" : ""}" data-rf="${c}">${c === "Nové" ? "✨ Nové" : c === "Moje" ? "✍️ Moje" : c}</button>`).join("")}</div>
      <label class="card airown" id="airown" hidden><input type="checkbox" id="airfryer"${S.profile.airfryer ? " checked" : ""}><span><b>Už mám fritézu</b><br><span class="small muted">Zapni to, až ji budeš mít. Recepty se pak objeví i v ostatních filtrech a v novém týdnu a jídla z plánu dostanou postup do fritézy.</span></span></label>
      <div class="row lchips"><button type="button" class="chip" data-tops>📊 Kde co najdu</button><button type="button" class="chip" data-sauces>🥣 Omáčky a zálivky</button></div>
      <div id="rcount" class="small muted"></div>
      <div id="rlist" class="reclist"></div>
      <button type="button" class="btn sec wide" id="rmore" hidden></button>`;
    $("#rmore").addEventListener("click", moreRecs);
    $("#airfryer").addEventListener("change", e => { S.profile.airfryer = e.target.checked; save(); drawRecList(); });
    $("#rsearch").addEventListener("input", e => { recQuery = e.target.value; recLimit = REC_STEP; drawRecList(); });
    $("#view").querySelectorAll("[data-rf]").forEach(b => b.addEventListener("click", () => {
      recFilter = b.dataset.rf; recLimit = REC_STEP;
      $("#view").querySelectorAll("[data-rf]").forEach(x => x.classList.toggle("on", x === b));
      drawRecList();
    }));
    drawRecList();
  }
  // Obrázek receptu podle hlavní suroviny: [hledané slovo, obrázek, odstín pozadí]
  const REC_PICS = [[/polévk|vývar|guláš|krém|šakšuk/, "🍲", 15], [/tacos/, "🌮", 40], [/falafel/, "🧆", 35], [/muffin/, "🧁", 32], [/sušenk/, "🍪", 30], [/nudle/, "🍜", 20], [/noky/, "🥟", 40], [/lečo/, "🍲", 10], [/meloun/, "🍉", 350], [/nektarink/, "🍑", 20], [/kefír/, "🥛", 205], [/omelet|míchaná/, "🍳", 45], [/burger/, "🍔", 28], [/pizza/, "🍕", 12], [/tortill|wrap|burrit|quesadill/, "🌯", 35], [/toast|sendvič/, "🥪", 40], [/lívan/, "🥞", 32], [/koktejl/, "🥤", 340], [/krevet/, "🍤", 15],
    [/ovesná kaše|chia|müsli/, "🥣", 30], [/těstovin|špaget/, "🍝", 10], [/salát(?!em)|caprese/, "🥗", 110], [/losos|tresk|tuňák/, "🐟", 200], [/čočk|fazole|chilli/, "🍲", 20], [/kuř|krůt/, "🍗", 25], [/vepřov|hověz|mlet/, "🥩", 355],
    [/rýže/, "🍚", 210], [/květák|brokolic/, "🥦", 120], [/vejc|vajíč/, "🥚", 45], [/chléb|chleb|rohlík/, "🍞", 35], [/banán/, "🍌", 52], [/jablk/, "🍎", 0], [/hrušk/, "🍐", 80], [/jahod/, "🍓", 350], [/kiwi/, "🥝", 95], [/pomeranč|mandarin/, "🍊", 28], [/hrozn/, "🍇", 280], [/ovoce/, "🫐", 235],
    [/mrkev|mrkv/, "🥕", 25], [/okurk/, "🥒", 115], [/rajč/, "🍅", 5], [/paprik/, "🫑", 100], [/sýr/, "🧀", 48], [/batát|brambor/, "🥔", 35], [/skyr|tvaroh|cottage|jogurt|mlék|smetan/, "🥛", 205], [/cibul|česnek/, "🧅", 30], [/zelí|kapust/, "🥬", 110], [/cizrn/, "🫘", 30], [/vločk/, "🥣", 30], [/eidam|gouda|hermel|mozzar|parmaz/, "🧀", 48], [/čokolád/, "🍫", 20], [/ořech|mandl|arašíd/, "🥜", 32], [/olej|olivov/, "🫒", 75]];
  function recPic(e) {
    const find = s => REC_PICS.find(([re]) => re.test(s.toLowerCase()));
    const p = find(e.dish) || find([...e.items].sort((a, b) => b[1] - a[1]).map(x => x[0]).join(" ")) || [0, "🍽️", 90];
    return `<span class="recpic" style="--h:${p[2]}" aria-hidden="true">${p[1]}</span>`;
  }
  // Najednou se ukáže jen kousek seznamu. Hledání a filtry prochází vždycky všechny recepty.
  function moreRecs() {
    const n = recLimit; recLimit += REC_STEP; drawRecList();
    const b = document.querySelectorAll("#rlist [data-openrec]")[n]; if (b) b.focus({ preventScroll: true });
  }
  // Levné = zhruba nejlevnější třetina v každé skupině, cena je za jednu moji porci
  const CHEAP = { "Snídaně": 28, "Svačina": 18, "Oběd / večeře": 50 };
  const kc1 = x => `${Math.max(1, r0(x))} Kč`;
  function drawRecList() {
    if (!$("#rlist")) return;
    const q = fold(recQuery), air = recFilter === "🍟 Fritéza";
    $("#airown").hidden = !air;
    const ok = e => air ? !!e.air || S.profile.airfryer && !!airOf(e.dish, e.items) : airHidden(e) ? false : recFilter === "Vše" || recFilter === "🌱 V sezóně" ? recFilter === "Vše" || inSeason(e.items) : (recFilter === "💰 Levné" ? eatCost(e.items) > 0 && eatCost(e.items) <= (CHEAP[e.meal] || 45) : recFilter === "Nové" ? e.isNew : recFilter === "Moje" ? e.isMine : recFilter === "🌡️ Sous-vide" ? !!svOf(e.dish, e.items) : recFilter === "❤️ Oblíbené" ? S.fav[e.dish] === 1 : e.meal === recFilter);
    const list = catalog().filter(e => ok(e) && (fold(e.dish).includes(q) || e.items.some(([n]) => fold(n).includes(q))));
    $("#rcount").textContent = `${list.length} ${plural(list.length, "recept", "recepty", "receptů")}`;
    $("#rlist").innerHTML = list.slice(0, recLimit).map(e => {
      const n = nutr(e.items), f = S.fav[e.dish];
      return `<button class="card rec${f === -1 ? " disliked" : ""}" data-openrec="${esc(e.dish)}">${recPic(e)}<span class="recb">
        <span class="rec-top"><span class="tag">${esc(e.meal)}</span>${e.isMine ? `<span class="new mine">můj</span>` : e.isNew ? `<span class="new">nové</span>` : ""}${f === 1 ? "❤️" : f === -1 ? "👎" : ""}${S.favHus[e.dish] ? `<span class="small">${hus()} ${S.favHus[e.dish] === 1 ? "❤️" : "👎"}</span>` : ""}<span class="kc">${r0(n.kcal)} kcal · ${r0(n.b)} g bílk.${eatCost(e.items) ? ` · ${kc1(eatCost(e.items))}` : ""}</span></span>
        <span class="rec-n">${esc(e.dish)}</span><span class="muted">${e.where.size ? "V jídelníčku: " + [...e.where].slice(0, 6).join(" · ") + (e.where.size > 6 ? " …" : "") : "Zatím není v jídelníčku"}</span></span></button>`;
    }).join("") || `<div class="empty muted">${recFilter === "Moje" ? "Zatím nemáš žádný vlastní recept. Přidej ho tlačítkem + Vlastní recept." : recFilter === "❤️ Oblíbené" ? "Zatím nic. Otevři recept a dej mu ❤️." : "Nic nenalezeno."}</div>`;
    const rest = list.length - recLimit, m = $("#rmore"); m.hidden = rest <= 0; m.textContent = `Ukázat další (zbývá ${rest})`;
  }

  // ---------- nákup ----------
  function shoppingList(wi, from = 0, to = 6, monday = dayDate(wi, 0, true)) {
    const k = husK(), agg = {};
    const mon = monday, days = (mon == null ? week(wi) : week(wi, mon)).days.filter((d, i) => i >= from && i <= to && (mon == null || !pauseOn(iso(mon + i * DAY_MS)))); // na dny pauzy se nenakupuje
    for (const d of days) for (const m of d.meals) for (const [n, g] of m.items) {
      if (!FOOD[n] || !g) continue;
      const a = agg[n] = agg[n] || { me: 0, hus: 0 };
      a.me += g; if (isHus(m)) a.hus += g * k;
    }
    return agg;
  }
  // Co je potřeba koupit: bez věcí, které mám doma
  // S.fridge[pondělí][potravina] = na tenhle týden je toho doma dost, gramy nikdo nevážil
  const enough = (n, mon) => mon != null && !!(S.fridge[iso(mon)] || {})[n];
  function buyList(wi) {
    const a = shoppingList(wi), needs = {};
    for (const n in a) {
      if (S.pantry[n] || enough(n, dayDate(wi, 0, true))) { delete a[n]; continue; }
      const need = a[n].me + a[n].hus, home = stockAt(n, dayDate(wi, 0, true), needs); if (!home) continue;
      const buy = need - home;
      if (buy <= need * 0.05) { delete a[n]; continue; } // pár gramů chybí, kvůli tomu se nové balení nekupuje
      a[n] = { me: a[n].me * buy / need, hus: a[n].hus * buy / need, need, home };
    }
    return a;
  }
  // ---------- zbytky z minulých týdnů ----------
  // S.stock[potravina][pondělí] = kolik gramů je doma na začátku toho týdne. Jen trvanlivé, mražené a maso (zbytek balení jde po nákupu do mrazáku), jiné čerstvé by se zkazilo.
  const WEEK_MS = 7 * DAY_MS;
  const keeps = n => !!FOOD[n] && (FOOD[n].dep === "Trvanlivé" || FOOD[n].dep === "Mražené" || isMeat(n));
  function stockAt(n, mon, needs = {}) {
    const rec = S.stock[n]; if (!rec || mon == null || !keeps(n)) return 0;
    const from = Object.keys(rec).filter(d => okDate(d) && d <= iso(mon) && rec[d] >= 0).sort().pop(); if (!from || isMeat(n) && mon - tOf(from) > 84 * DAY_MS) return 0; // maso v mrazáku nejdéle 3 měsíce
    let g = +rec[from] || 0;
    // týdny, na které se pak nic nedokupovalo, zásobu snědí
    for (let t = tOf(from); t < mon && g > 0; t = addDays(t, 7)) {
      const k = iso(t), A = planAt(t), l = needs[k] = needs[k] || (A ? shoppingList(A.w, 0, 6, t) : {});
      if (l[n]) g -= l[n].me + l[n].hus;
    }
    return g > 0 ? g : 0;
  }
  // co z masa zbyde nad plán týdne a má jít do mrazáku na příště
  function meatOver(agg) {
    const l = Object.keys(agg).filter(isMeat).map(n => [n, Math.round((packs(n, sumG(agg[n])) * 1000 - sumG(agg[n])) / 10) * 10]).filter(x => x[1] >= 80);
    return l.length ? ` <b>Navíc na příště zamraz:</b> ${l.map(([n, g]) => `${esc(searchName(n).toLowerCase())} ${grams(g)}`).join(", ")}. Příští týden to appka odečte.` : "";
  }
  function noteStock(n, wi, bought) {
    const mon = dayDate(wi, 0, true); if (mon == null || !keeps(n)) return;
    const next = iso(addDays(mon, 7)), rec = S.stock[n] || {}, a = buyList(wi)[n], all = shoppingList(wi)[n];
    if (bought && a && all) { rec[next] = Math.max(0, Math.round((a.home || 0) + packs(n, a.me + a.hus) * 1000 - all.me - all.hus)); } else delete rec[next];
    Object.keys(rec).sort().slice(0, -4).forEach(d => delete rec[d]);
    if (Object.keys(rec).length) S.stock[n] = rec; else delete S.stock[n];
  }
  function editStock(n) {
    const mon = dayDate(S.week, 0, true), cur = Math.round(stockAt(n, mon));
    const v = prompt(`Kolik gramů máš doma: ${searchName(n)}?\nU tekutin počítej ml jako gramy, u konzerv bez nálevu. Nula = nic nezbylo.`, cur); if (v === null) return;
    const x = parseFloat(String(v).replace(",", ".")); if (!(x >= 0 && x < 100000)) return;
    withUndo(`${searchName(n)}: doma ${grams(x)}`, () => {
      const k = iso(mon); if (S.fridge[k]) { const { [n]: _, ...rest } = S.fridge[k]; S.fridge = { ...S.fridge, [k]: rest }; }
      if (keeps(n)) S.stock = { ...S.stock, [n]: { ...S.stock[n], [k]: Math.round(x) } };
      if ((S.shop[S.week] || {})[n]) noteStock(n, S.week, true);
    });
  }
  // Nákup na dvakrát: ovoce a zelenina, které do pátku až neděle nevydrží, se dokoupí do čtvrtka. Celkem je to stejně balení jako najednou.
  const FRESH = /^(Banán|Brokolice|Cuketa|Ledový salát|Okurka salátová|Paprika|Rajčata|Cherry|Jahody|Hroznové|Rukola|Polníček|Ředkvičky|Nektarinka|Avokádo)/, LATE = "|2";
  const unitOf = n => FOOD[n].pc === FOOD[n].pack ? FOOD[n].pc : packG(n), sumG = a => a ? a.me + a.hus : 0;
  function lateList(wi) {
    const out = {}; if (S.oneShop) return out;
    const all = buyList(wi), a = shoppingList(wi, 0, 3), b = shoppingList(wi, 4, 6);
    for (const n in all) if (FRESH.test(n) && b[n]) { const u = unitOf(n), k = packN(sumG(all[n]), u) - (a[n] ? packN(sumG(a[n]), u) : 0); if (k > 0) out[n] = { first: a[n], g: sumG(b[n]), k }; }
    return out;
  }
  function firstList(wi) { const all = buyList(wi), L = lateList(wi); for (const n in L) if (L[n].first) all[n] = L[n].first; else delete all[n]; return all; }
  const lateKeys = wi => Object.keys(lateList(wi)).sort((a, b) => a.localeCompare(b, "cs"));
  const lateDay = wi => { const t = dayDate(wi, 3, true); return t == null ? "do čtvrtka" : `do čtvrtka ${fmtDM(t)}`; };
  // Sáčky na sous-vide: každá porce má vlastní
  const BAGS = "Vakuovací sáčky";
  // Jídla, na která se v tom týdnu nakupuje (bez dnů pauzy)
  function shopMeals(wi) {
    const mon = dayDate(wi, 0, true), wk = mon == null ? week(wi) : week(wi, mon);
    return wk.days.filter((d, i) => mon == null || !pauseOn(iso(mon + i * DAY_MS))).flatMap(d => d.meals);
  }
  const allSpices = wi => { let map; return window.spicesFor(shopMeals(wi), d => window.RECIPES[d] || ((map = map || catalogMap()).get(d) || {}).steps); };
  const spices = wi => allSpices(wi).filter(x => !S.pantry[x.n]);
  function bagCount(wi) {
    if (S.pantry[BAGS]) return 0;
    return shopMeals(wi).filter(m => /sous-vide/i.test(m.dish)).reduce((a, m) => a + (isHus(m) ? 2 : 1), 0);
  }
  function qtyOf(n, g, k = packN(g, unitOf(n), tolOf(n))) { // k = kolik balení opravdu objednáš
    const f = FOOD[n], x = rohlikItem(n);
    if (f.pc === f.pack) return `cca ${k} ks`;
    return `${k}× ${x && x.g && x.g !== f.pack ? grams(x.g) : f.packDesc.replace(/^1 (?!kg|l$)/, "")}`;
  }
  // Cena: kupuješ celá balení, takže se počítá zaokrouhleno nahoru na balení.
  // Sezóna: "in" = teď levné, "off" = mimo sezónu a znatelně dražší
  function seasonState(n, m = monthOf(weekStart(S.week))) { const x = window.SEASON_FOOD[n]; return !x ? "" : x[0].includes(m) ? "in" : x[2] >= 1.2 ? "off" : ""; }
  const seasonPrice = n => { const x = window.SEASON_FOOD[n]; return !x ? 1 : x[0].includes(monthOf(weekStart(S.week))) ? x[1] : x[2]; };
  const inSeason = (items, m) => items.some(([n, g]) => g >= 60 && seasonState(n, m) === "in") && !items.some(([n, g]) => g >= 50 && seasonState(n, m) === "off");
  const outSeason = (items, m) => items.some(([n, g]) => g >= 50 && seasonState(n, m) === "off");
  // Přednost: vlastní cena, potom cena z Rohlíku (z načteného přehledu), potom orientační průměr.
  const basePerKg = n => S.prices[n] != null ? S.prices[n] : S.shopPrices[n] != null ? S.shopPrices[n] : (window.PRICES || {})[n] == null ? undefined : window.PRICES[n] * seasonPrice(n);
  // Akce: platí do data "until" (standardně týden), cena v akci je v Kč/kg
  const onSale = n => { const x = S.sale[n]; return x && x.until >= todayISO() ? x : null; };
  const pricePerKg = n => { const x = onSale(n); return x && x.p ? x.p : basePerKg(n); };
  const packG = n => { const x = rohlikItem(n); return x && x.g ? x.g : FOOD[n].pack; };
  const packs = (n, g) => packN(g, packG(n), tolOf(n)) * packG(n) / 1000;
  function costOf(n, g) { const p = pricePerKg(n); if (p == null) return null; return packs(n, g) * p; }
  function saleSaved() {
    const agg = buyList(S.week); let x = 0;
    for (const n in agg) { const sl = onSale(n), b = basePerKg(n); if (sl && sl.p && b && b > sl.p) x += packs(n, agg[n].me + agg[n].hus) * (b - sl.p); }
    return x;
  }
  const saleList = () => Object.keys(S.sale).filter(n => FOOD[n] && onSale(n));
  // hledání v akčních letácích všech obchodů (jen zboží v akci)
  const kupiUrl = n => "https://www.kupi.cz/hledej?f=" + encodeURIComponent(searchName(n)) + "&vse=0";
  const searchName = n => n.replace(/\s*\(.*?\)/g, "").replace(/\s+\d+([,.]\d+)?\s*%/, "").replace(/ (výběrová|nejvyšší jakosti|bez kůže a kosti|filé|filet|natural|okapaná|okapané|okapaný)(\s.*)?$/, "").trim();
  // Přehled akcí připravený do souboru: { app: "jidelnicek-akce", prices: {potravina: Kč/kg}, sale: {potravina: {p, until, shop, name, url}} }
  function importDeals(d) {
    const okP = x => typeof x === "number" && x > 0 && x < 10000, sale = {}, prices = {}, own = k => Object.keys(d[k] || {}).filter(n => Object.hasOwn(FOOD, n));
    for (const n of own("prices")) if (okP(d.prices[n])) prices[n] = d.prices[n];
    for (const n of own("sale")) {
      const x = d.sale[n] || {};
      if (!/^\d{4}-\d\d-\d\d$/.test(x.until) || x.until < todayISO()) continue;
      sale[n] = { p: okP(x.p) ? x.p : null, until: x.until, shop: String(x.shop || "").slice(0, 30), name: String(x.name || "").slice(0, 90), url: /^https:\/\/www\.rohlik\.cz\//.test(x.url) ? x.url : "" };
    }
    const c = Object.keys(sale).length;
    withUndo(c ? `🏷️ Načteno ${c} ${plural(c, "akce", "akce", "akcí")}.` : "Ceny jsou načtené, žádná akce teď neplatí.", () => { Object.assign(S.sale, sale); Object.assign(S.shopPrices, prices); });
  }
  const saleInfo = x => `v akci${x.shop ? " · " + esc(x.shop) : ""} do ${fmtDM(tOf(x.until))}`;
  function editSale(n) {
    const f = FOOD[n], cur = onSale(n);
    if (cur) return withUndo(`${searchName(n)} už není v akci`, () => { delete S.sale[n]; });
    const base = basePerKg(n), per = base != null ? Math.round(base * f.pack / 1000) : null;
    const v = prompt(`${n} je v akci? Za kolik (${f.packDesc})?${per ? `\nBěžně asi ${per} Kč.` : ""}\nNech prázdné, pokud cenu nevíš – jen se to označí.`, "");
    if (v === null) return;
    const x = parseFloat(String(v).replace(",", "."));
    S.sale[n] = { p: x > 0 ? x / f.pack * 1000 : null, until: iso(tOf(todayISO()) + 6 * DAY_MS) };
    save(); render();
    say(`🏷️ ${searchName(n)}: v akci do ${fmtDM(tOf(S.sale[n].until))} ✨ Nový týden ho teď vybere častěji.`);
  }
  const NARROW = matchMedia("(max-width: 600px)");
  const openShop = new Set(); // rozbalené položky nákupu
  let saleOpen = null; // null = na počítači otevřené, v mobilu sbalené
  $("#view").addEventListener("toggle", e => { if (e.target.id === "saleBox") saleOpen = e.target.open; }, true);
  // Čím nahradit nejdražší položky, úspora při stejném množství
  const CHEAPER = { "Losos filet (syrový)": "Treska filé (mražená)", "Vepřová panenka (syrová)": "Kuřecí stehna bez kůže a kosti (syrová)", "Krůtí prsa (syrová)": "Kuřecí stehna bez kůže a kosti (syrová)", "Kuřecí prsa (syrová)": "Kuřecí stehna bez kůže a kosti (syrová)", "Hovězí mleté libové (syrové)": "Krůtí prsa (syrová)", "Hovězí zadní (syrové)": "Vepřová panenka (syrová)", "Krevety (mražené)": "Treska filé (mražená)", "Šunka vepřová nejvyšší jakosti": "Vejce", "Krůtí šunka výběrová": "Vejce", "Tuňák ve vlastní šťávě (okapaný)": "Vejce" };
  function cheaper(n, g) {
    const to = CHEAPER[n]; if (!to) return "";
    const d = costOf(n, g) - costOf(to, g); return d >= 30 ? `<br>Levněji: ${esc(searchName(to).toLowerCase())}, asi −${kc(d)}` : "";
  }
  function saleCard(agg) {
    const top = Object.keys(agg).map(n => [n, costOf(n, agg[n].me + agg[n].hus) || 0]).filter(x => x[1] >= 40).sort((a, b) => b[1] - a[1]).filter(([n], i) => i < 6 || onSale(n));
    const sl = saleList(), sv = saleSaved();
    return `<details class="card salecard no-print" id="saleBox"${(saleOpen == null ? !NARROW.matches : saleOpen) ? " open" : ""}><summary><h2>🏷️ Ušetřit podle akcí</h2>${sv >= 5 ? `<span class="small okt">−${kc(sv)}</span>` : ""}</summary>
      <label class="btn sec">📥 Načíst akce<input type="file" id="dealsFile" accept="application/json,.json" hidden></label>
      <p class="small muted" style="margin:6px 0 8px">Nejdražší položky tohoto týdne. <b>Rohlík ↗</b> ukáže slevy na Rohlíku, <b>jinde ↗</b> letáky ostatních obchodů. Když najdeš akci, dej <b>🏷️ V akci</b> a napiš cenu. Nebo načti připravený čtvrteční přehled ze složky Akce.</p>
      ${top.map(([n, c]) => `<div class="saleitem${onSale(n) ? " on" : ""}"><span class="n">${esc(searchName(n))}<br><span class="small muted">${onSale(n) ? saleInfo(onSale(n)) + (onSale(n).name ? `<br>${esc(onSale(n).name)}` : "") : `asi ${kc(c)}${cheaper(n, agg[n].me + agg[n].hus)}`}</span></span>
        <a class="rohlik" href="${esc(rohlikSale(n))}" target="_blank" rel="noopener">Rohlík ↗</a><a class="rohlik" href="${kupiUrl(n)}" target="_blank" rel="noopener">jinde ↗</a><button type="button" class="chip${onSale(n) ? " on" : ""}" data-sale="${esc(n)}">${onSale(n) ? "🏷️ v akci ✓" : "🏷️ V akci"}</button></div>`).join("")}
      ${sv >= 5 ? `<div class="okline" style="margin-top:8px">Díky akcím ušetříš tenhle týden asi <b>${kc(sv)}</b>. 🎉</div>` : ""}
      ${sl.length ? `<p class="small muted" style="margin:8px 0 0">V akci máš: ${sl.map(n => esc(searchName(n))).join(", ")}. ✨ Nový týden dá přednost jídlům s nimi.</p>` : ""}
      <p class="small muted" style="margin:8px 0 0">💡 Maso, rybu a sýr v akci klidně kup do zásoby a zamraz (sýr nastrouhaný). Vydrží 2–3 měsíce.</p></details>`;
  }
  function shopCost() {
    const agg = buyList(S.week), late = lateList(S.week), checked = S.shop[S.week] || {}; let total = 0, left = 0, missing = 0, eaten = 0;
    for (const n in agg) { const c = costOf(n, agg[n].me + agg[n].hus); if (c == null) { missing++; continue; } total += c; eaten += Math.min(c, pricePerKg(n) * (agg[n].me + agg[n].hus) / 1000); const L = late[n], c1 = !L ? c : L.first ? Math.min(c, costOf(n, sumG(L.first))) : 0; if (!checked[n]) left += c1; if (L && !checked[n + LATE]) left += c - c1; }
    return { total, left, missing, eaten };
  }
  const kc = x => r0(Math.round(x / 10) * 10) + " Kč";
  function shopCounts() {
    const checked = S.shop[S.week] || {}, extra = S.shopExtra[S.week] || [];
    const names = Object.keys(firstList(S.week)).concat(lateKeys(S.week).map(n => n + LATE), bagCount(S.week) ? BAGS : [], spices(S.week).map(x => x.n));
    return { total: names.length + extra.length, done: names.filter(n => checked[n]).length + extra.filter(x => x.done).length };
  }
  const tickAllTxt = () => lateKeys(S.week).length ? "✓ Zaškrtnout velký nákup" : "✓ Zaškrtnout vše";
  // Od středy do neděle je dokup na řadě, dokud není celý odškrtnutý
  const lateTodo = w => [2, 3, 4, 5, 6].some(d => isToday(w, d)) ? lateKeys(w).filter(n => !(S.shop[w] || {})[n + LATE]) : [];
  function lateBanner() {
    const l = lateTodo(S.week); if (!l.length || !Object.keys(S.shop[S.week] || {}).length || pauseOn(todayISO())) return "";
    const when = isToday(S.week, 2) ? "Do zítřka" : isToday(S.week, 3) ? "Dnes" : "Ještě";
    return `<div class="card notice small no-print" id="lateBanner"><span>🥬 <b>${when} dokup čerstvé:</b> ${l.map(n => esc(searchName(n).toLowerCase())).join(", ")}.</span> <button class="btn sec" data-af="${APP_MAP.findIndex(m => m[3] === "#late")}">Otevřít</button></div>`;
  }
  const spLeftTxt = () => { const n = spices(S.week).filter(x => !(S.shop[S.week] || {})[x.n]).length; return n ? `(${n})` : "✓"; };
  function updateShopCount() {
    if ($("#spLeft")) $("#spLeft").textContent = spLeftTxt();
    shopModeLeft();
    const c = shopCounts(), el = $("#shopCount"), bar = $("#shopBar");
    if (el) el.innerHTML = `${c.done}<span> / ${c.total} v košíku</span>`;
    if (bar) bar.style.width = pct(c.done, c.total) + "%";
    const all = $("#shopAll"); if (all) all.textContent = c.done ? "↺ Zrušit zaškrtnutí" : tickAllTxt();
    const pc = $("#shopPrice"); if (pc) pc.innerHTML = priceLine();
  }
  // Jsem v obchodě: ukáže jen to, co ještě chybí. Platí do konce dne a jen v tomhle zařízení.
  const SHOP_KEY = "jidelnicek-obchod";
  const shopMode = () => { try { return localStorage.getItem(SHOP_KEY) === todayISO(); } catch (e) { return false; } };
  function setShopMode(on) {
    try { on ? localStorage.setItem(SHOP_KEY, todayISO()) : localStorage.removeItem(SHOP_KEY); } catch (e) { /* plné úložiště */ }
    if (on) keepAwake(); else releaseWake();
    render(); window.scrollTo(0, 0); $("#shopModeBtn").focus({ preventScroll: true });
  }
  function shopModeLeft() {
    const el = $("#shopDone"); if (!el) return;
    const lateOff = $("#late.latewait"), n = [...document.querySelectorAll("#view .shop-item:not(.done):not(.home)")].filter(x => !x.closest(".latewait")).length;
    document.querySelectorAll("#view .shop-card").forEach(c => c.classList.toggle("alldone", !c.querySelector(".shop-item:not(.done):not(.home)")));
    el.innerHTML = n ? `Zbývá <b>${n}</b> ${plural(n, "věc", "věci", "věcí")}. Co dáš do košíku, zmizí.` : `🎉 <b>Všechno máš v košíku.</b>${lateOff ? " Čerstvé na konec týdne dokup ve čtvrtek." : ""}`;
  }
  function renderShop() {
    const inShop = shopMode(); $("#view").classList.toggle("inshop", inShop); if (inShop) spOpen = true;
    const all0 = buyList(S.week), agg = firstList(S.week), late = lateList(S.week), checked = S.shop[S.week] || {}, extra = S.shopExtra[S.week] || [];
    const byDep = {};
    Object.keys(agg).forEach(n => (byDep[FOOD[n].dep] = byDep[FOOD[n].dep] || []).push(n));
    const c = shopCounts();
    let h = `<div class="card hero"><div class="hero-top"><div><div class="eyebrow">${esc(week(S.week).name)} · ${me()} + ${hus()}</div>
      <div class="big" id="shopCount">${c.done}<span> / ${c.total} v košíku</span></div></div>
      <div class="pricebox" id="shopPrice">${priceLine()}</div></div>
      <div class="bar no-print"><i id="shopBar" style="width:${pct(c.done, c.total)}%"></i></div>${inShop ? `<p id="shopDone" role="status" style="margin:10px 0 0"></p>` : ""}
      <div class="row no-print" style="margin-top:10px"><button class="btn${inShop ? "" : " sec"}" data-shopmode id="shopModeBtn" aria-pressed="${inShop}">${inShop ? "✕ Ukázat celý seznam" : "🛒 Jsem v obchodě"}</button>${S.week < BUILTIN ? `<button class="btn sec" data-two>🗓️ Na 14 dní</button>` : ""}<button class="btn sec" data-share>${MOBILE ? "📤 Sdílet seznam" : "📤 Poslat do mobilu"}</button><button class="btn sec" data-shopprint>🖨️ Vytisknout</button><button class="btn sec" data-shopreset id="shopAll">${c.done ? "↺ Zrušit zaškrtnutí" : tickAllTxt()}</button></div>
      <div class="no-print husmeals"><div class="small muted" id="husLbl">Která jídla má i ${hus()}</div><div class="seg" role="group" aria-labelledby="husLbl">${HUS_MODES.map(([v, n]) => `<button type="button" data-husmeals="${v}" class="${v === S.profile.husMeals ? "on" : ""}" aria-pressed="${v === S.profile.husMeals}">${n}</button>`).join("")}</div>
        ${okHusKcal() ? `<p class="small" id="husAuto" style="margin:10px 0 0">${Cap(hus())} má porci <b>${kx(husK())}</b> proti tvojí, podle ${r0(okHusKcal())} kcal denně. <button type="button" class="chip" data-go="profile">Změnit</button></p>` : `<div class="small muted" id="husSz" style="margin-top:10px">Jeho porce proti tvojí</div><div class="seg" role="group" aria-labelledby="husSz">${HUS_SIZES.map(v => `<button type="button" data-hussize="${v}" class="${v === S.profile.husband ? "on" : ""}" aria-pressed="${v === S.profile.husband}">${String(v).replace(".", ",")}×</button>`).join("")}</div>`}</div></div>${saleCard(all0)}<div class="shop">`;
    const lk = lateKeys(S.week);
    const lateTop = lateTodo(S.week).length > 0, lateHTML = !lk.length ? "" : `<div class="card shop-card${lateTop ? "" : " latewait"}" id="late"><div class="shop-dep">🥬 Dokup ${lateDay(S.week)}</div>
      <p class="small muted" style="margin:4px 0 6px">Čerstvé na pátek až neděli, ať ti to nezvadne. Do ceny je to už započítané.</p>${lk.map(n => `<label class="shop-item buy open${checked[n + LATE] ? " done" : ""}">
      <input type="checkbox" data-shop="${esc(n + LATE)}"${checked[n + LATE] ? " checked" : ""}>
      <span class="n">${esc(n)}<button type="button" class="homebtn no-print" data-home="${esc(n)}" title="Tohle mám doma, nekupovat">🏠</button><span class="small muted gr">${grams(late[n].g)}${late[n].k * unitOf(n) < late[n].g * .92 ? ", část ti zbyde z prvního nákupu" : ""}</span></span>
      <span class="q"><b>${esc(qtyOf(n, 0, late[n].k))}</b><a class="rohlik no-print" href="${rohlikUrl(n)}" target="_blank" rel="noopener">Rohlík ↗</a></span></label>`).join("")}
      <button type="button" class="chip no-print" data-oneshop style="margin-top:8px">Koupit všechno najednou</button></div>`;
    if (lateTop) h += lateHTML;
    for (const d of DEP_ORDER) {
      if (!byDep[d]) continue;
      h += `<div class="card shop-card"><div class="shop-dep">${esc(d)}</div>`;
      if (d === "Maso a ryby" && !S.meat[meatKey(dayDate(S.week, 0), S.week)]) h += `<p class="small muted no-print" id="freezeTip" style="margin:4px 0 6px">🧊 V lednici nech jen maso, které uvaříš do pondělí. Zbytek dej hned po nákupu do mrazáku, po porcích na jeden den.${meatOver(agg)}</p>`;
      byDep[d].sort((a, b) => a.localeCompare(b, "cs")).forEach(n => {
        const a = agg[n], g = a.me + a.hus;
        h += `<label class="shop-item buy${checked[n] ? " done" : ""}${openShop.has(n) ? " open" : ""}">
          <input type="checkbox" data-shop="${esc(n)}"${checked[n] ? " checked" : ""}>
          <span class="n">${esc(n)}<button type="button" class="homebtn no-print" data-home="${esc(n)}" title="Tohle mám doma, nekupovat">🏠</button>${a.home ? `<span class="small okt" style="display:block">na týden ${grams(a.need)}, ${isMeat(n) ? "v mrazáku" : "doma"} asi ${grams(a.home)} <button type="button" class="stockbtn no-print" data-stock="${esc(n)}">opravit</button></span>` : ""}<span class="small muted gr">${a.home ? "koupit " : ""}${grams(g)}${a.hus ? ` (${me()} ${grams(a.me)} + ${hus()} ${grams(a.hus)})` : ""}</span>${rohlikRow(n, g)}</span>
          <span class="q"><b>${onSale(n) ? `<span class="onsale" title="V akci">🏷️ </span>` : ""}${seasonState(n) === "in" ? `<span title="Teď v sezóně">🌱 </span>` : ""}${esc(qtyOf(n, g))}</b><span class="qlinks no-print"><a class="rohlik" href="${rohlikUrl(n)}" target="_blank" rel="noopener" title="${rohlikItem(n) ? "Otevřít výrobek na Rohlik.cz" : "Hledat na Rohlik.cz"}">Rohlík ↗</a><a class="rohlik" href="${esc(rohlikSale(n))}" target="_blank" rel="noopener" title="Co je z toho na Rohlíku v akci">Akce ↗</a></span>${(() => { const c = costOf(n, g), sl = onSale(n); return `<span class="qlinks"><button type="button" class="salebtn no-print${sl ? " on" : ""}" data-sale="${esc(n)}" title="${sl ? saleInfo(sl) + " – klikni pro zrušení" : "Označit, že je v akci"}">🏷️</button><button type="button" class="pricebtn${sl && sl.p ? " sale" : ""}" data-price="${esc(n)}" title="Klikni a napiš svou cenu">${c == null ? "cena?" : "~" + kc(c)}${S.prices[n] != null ? " ✎" : ""}</button></span>`; })()}</span><button type="button" class="more no-print" data-more="${esc(n)}" aria-expanded="${openShop.has(n)}" aria-label="Podrobnosti: ${esc(n)}">▾</button></label>`;
      });
      h += `</div>`;
    }
    if (lk.length) h += lateTop ? "" : lateHTML;
    else if (S.oneShop) h += `<div class="card shop-card no-print"><button type="button" class="chip" data-oneshop>🥬 Rozdělit na dva nákupy</button><p class="small muted" style="margin:6px 0 0">Rajčata, okurky a další čerstvé věci na konec týdne se přesunou do malého dokupu ve čtvrtek.</p></div>`;
    const bags = bagCount(S.week);
    if (bags) h += `<div class="card shop-card"><div class="shop-dep">Na sous-vide</div><label class="shop-item buy open${checked[BAGS] ? " done" : ""}">
      <input type="checkbox" data-shop="${BAGS}"${checked[BAGS] ? " checked" : ""}>
      <span class="n">${BAGS}<button type="button" class="homebtn no-print" data-home="${BAGS}" title="Tohle mám doma, nekupovat">🏠</button><span class="small muted" style="display:block">Každá porce zvlášť. Do ceny se nepočítají.</span></span>
      <span class="q"><b>${bags} ks</b></span></label></div>`;
    const sp = spices(S.week);
    if (sp.length) h += `<details class="card shop-card" id="spices"${spOpen ? " open" : ""}><summary class="shop-dep">Koření a dochucení <span class="small muted" id="spLeft">${spLeftTxt()}</span></summary>
      <p class="small muted" style="margin:4px 0 6px">Je v postupech, ale ne v surovinách. Co máš doma, označ 🏠. Do ceny se nepočítá a sůl s pepřem tu nejsou.</p>${sp.map(x => `<label class="shop-item buy open${checked[x.n] ? " done" : ""}">
      <input type="checkbox" data-shop="${esc(x.n)}"${checked[x.n] ? " checked" : ""}>
      <span class="n">${esc(x.n)}<button type="button" class="homebtn no-print" data-home="${esc(x.n)}" title="Tohle mám doma, nekupovat">🏠</button><span class="small muted" style="display:block">${x.dishes.slice(0, 2).map(esc).join(", ")}${x.dishes.length > 2 ? ` a další (${x.dishes.length - 2})` : ""}</span></span>
      <span class="q"><a class="rohlik no-print" href="${rohlikUrl(x.n)}" target="_blank" rel="noopener" title="Hledat na Rohlik.cz">Rohlík ↗</a></span></label>`).join("")}</details>`;
    h += `<div class="card shop-card"><div class="shop-dep">Vlastní položky</div>` +
      extra.map((x, i) => `<label class="shop-item${x.done ? " done" : ""}"><input type="checkbox" data-xshop="${i}"${x.done ? " checked" : ""}><span class="n">${esc(x.n)}</span>
        <button class="icon-btn no-print" type="button" data-xdel="${i}" aria-label="Smazat">✕</button></label>`).join("") +
      `<form id="xform" class="row no-print" style="margin-top:8px"><input class="inp" id="xname" placeholder="např. pečivo, drogerie…" style="flex:1;text-align:left;width:auto"><button class="btn sec">Přidat</button></form></div>`;
    const all = shoppingList(S.week), home = [...new Set(Object.keys(all).concat(S.pantry[BAGS] ? BAGS : [], window.SPICES.map(x => x[0])))].filter(n => S.pantry[n]).sort((a, b) => a.localeCompare(b, "cs"));
    const mon = dayDate(S.week, 0, true), cover = Object.keys(all).filter(n => !all0[n] && !S.pantry[n]).sort((a, b) => a.localeCompare(b, "cs"));
    if (cover.length) h += `<div class="card shop-card no-print" id="stockCard"><div class="shop-dep">🥫 Zbylo z minula, nekupuj</div>
      <p class="small muted" style="margin:4px 0 6px">Spočítané z toho, co jsi minule odškrtla. Kdyby to nesedělo, oprav číslo.</p>${cover.map(n => `<div class="shop-item home"><span class="n">${esc(n)}<br><span class="small muted">na týden ${grams(all[n].me + all[n].hus)}, ${enough(n, mon) ? "máš doma dost" : `${isMeat(n) ? "v mrazáku" : "doma"} asi ${grams(stockAt(n, mon))}`}</span></span><button type="button" class="chip" data-stock="${esc(n)}">Opravit</button></div>`).join("")}</div>`;
    h += `<div class="card shop-card no-print"><div class="shop-dep">🏠 Mám doma</div>` + (home.length
      ? `<p class="small muted" style="margin:4px 0 6px">Tohle se nepočítá do nákupu ani do ceny. Platí pro všechny týdny.</p>` + home.map(n => `<div class="shop-item home"><span class="n">${esc(n)}${all[n] ? `<br><span class="small muted">na týden ${grams(all[n].me + all[n].hus)}</span>` : ""}</span><button type="button" class="chip" data-home="${esc(n)}">Došlo, koupit</button></div>`).join("")
      : `<p class="small muted" style="margin:4px 0 0">Olej, med, rýži nebo vločky máš možná doma. Klikni u nich na 🏠 a nebudou se počítat do nákupu ani do ceny.</p>`) + `</div>`;
    h += `</div><p class="small muted">Množství je na celý týden. Balení je zaokrouhlené nahoru, něco ti zbyde na další týden. Ceny jsou ${Object.keys(S.shopPrices).length ? "z Rohlíku podle posledního načteného přehledu, zbytek je" : ""} orientační průměr supermarketů. Když znáš svou cenu, klikni na ni a přepiš ji.</p>`;
    $("#view").innerHTML = h; shopModeLeft();
  }
  // Odkaz na hledání na Rohlik.cz (bez "(syrová)" apod., ať hledání najde zboží)
  // Zboží v akci na Rohlíku. Když je z přehledu známý konkrétní výrobek, vede odkaz rovnou na něj.
  const rohlikSale = n => { const x = onSale(n); return x && x.url || "https://www.rohlik.cz/hledat/sales/sales?q=" + encodeURIComponent(searchName(n)) + "&companyId=1"; };
  const rohlikRow = (n, g) => {
    const x = rohlikItem(n), q = rohlikQty(n, g); if (!x) return "";
    return `<span class="small muted gr rk no-print">Na Rohlíku: ${q ? `<b>${q}×</b> ` : ""}${esc(x.name)}${x.g ? `, ${grams(x.g)}` : ""} · <a class="rohlik" href="${rohlikFind(n)}" target="_blank" rel="noopener">není? hledat jiné ↗</a></span>`;
  };
  const rohlikItem = n => Object.prototype.hasOwnProperty.call(window.ROHLIK || {}, n) ? window.ROHLIK[n] : null;
  const rohlikUrl = n => { const x = rohlikItem(n); return x ? x.url : rohlikFind(n); };
  // 8 % chybějících gramů se nevyplatí řešit dalším balením
  const rohlikQty = (n, g) => { const x = rohlikItem(n); return x && x.g ? packN(g, x.g, tolOf(n)) : 0; };
  const rohlikFind = n => "https://www.rohlik.cz/hledat?q=" + encodeURIComponent(n.replace(/\s*\(.*?\)/g, "").replace(/\s+\d+([,.]\d+)?\s*%/, "").trim()) + "&companyId=1";
  function priceLine() {
    const P = shopCost(); if (!P.total) return "";
    const sv = saleSaved();
    return `<div class="eyebrow">Odhad ceny</div><div class="pv">~${kc(P.total)}</div>${P.total - P.eaten >= 100 ? `<div class="small muted">z toho ~${kc(P.total - P.eaten)} zbyde na příště</div>` : ""}${sv >= 5 ? `<div class="small okt">🏷️ s akcemi −${kc(sv)}</div>` : ""}${P.left && P.left < P.total - 5 ? `<div class="small muted">zbývá koupit ~${kc(P.left)}</div>` : ""}`;
  }
  function editPrice(n) {
    const f = FOOD[n], cur = pricePerKg(n), per = cur != null ? Math.round(cur * f.pack / 1000) : "";
    const v = prompt(`Kolik stojí ${n} (${f.packDesc})? Napiš cenu v Kč.
Prázdné = vrátit původní odhad.`, per);
    if (v === null) return;
    const x = parseFloat(String(v).replace(",", "."));
    if (String(v).trim() === "") delete S.prices[n]; else if (x > 0) S.prices[n] = x / f.pack * 1000; else return;
    save(); render();
  }
  function shopText() {
    const agg = firstList(S.week), late = lateList(S.week), checked = S.shop[S.week] || {}, extra = S.shopExtra[S.week] || [];
    const byDep = {};
    Object.keys(agg).filter(n => !checked[n]).forEach(n => (byDep[FOOD[n].dep] = byDep[FOOD[n].dep] || []).push(n));
    let t = `🛒 Nákup – ${week(S.week).name}\n`;
    for (const d of DEP_ORDER) {
      if (!byDep[d]) continue;
      t += `\n${d}:\n` + byDep[d].sort((a, b) => a.localeCompare(b, "cs")).map(n => `▢ ${n.replace(/ \(.*\)$/, "")} – ${qtyOf(n, agg[n].me + agg[n].hus)}`).join("\n") + "\n";
    }
    const lk = lateKeys(S.week).filter(n => !checked[n + LATE]);
    if (lk.length) t += `\nDokup ${lateDay(S.week)}:\n` + lk.map(n => `▢ ${n.replace(/ \(.*\)$/, "")} – ${qtyOf(n, 0, late[n].k)}`).join("\n") + "\n";
    if (bagCount(S.week) && !checked[BAGS]) t += `\nNa sous-vide:\n▢ ${BAGS} – ${bagCount(S.week)} ks\n`;
    const sp = spices(S.week).filter(x => !checked[x.n]); if (sp.length) t += `\nKoření a dochucení:\n` + sp.map(x => `▢ ${x.n}`).join("\n") + "\n";
    const ex = extra.filter(x => !x.done);
    if (ex.length) t += `\nDalší:\n` + ex.map(x => `▢ ${x.n}`).join("\n") + "\n";
    const P = shopCost(); if (P.left) t += `\nOdhad ceny: ~${kc(P.left)}\n`;
    return t;
  }
  async function shareShop() {
    const text = shopText();
    if (navigator.share) {
      try { await navigator.share({ title: "Nákup", text }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); say("Seznam je zkopírovaný. Vlož ho do zprávy (Ctrl+V)."); }
    catch (e) { $("#modalBody").innerHTML = `<h2>Nákupní seznam</h2><p class="small muted">Označ text a zkopíruj ho.</p><textarea class="inp" rows="16" style="width:100%;text-align:left">${esc(text)}</textarea>`; $("#modal").showModal(); }
  }

  // ---------- váha a postup ----------
  function progress(ws, goal) {
    const first = ws[0], last = ws[ws.length - 1], start = first.kg;
    const days = (tOf(last.date) - tOf(first.date)) / DAY_MS;
    const T = targets();
    const pace = days >= 7 && start > last.kg ? (start - last.kg) / days * 7 : null; // kg/týden
    const planPace = T ? T.perWeek : null;
    const usePace = pace || planPace;
    const cut = tOf(last.date) - 28 * DAY_MS;
    let base = first; for (const w of ws) if (tOf(w.date) <= cut) base = w;
    const monthDays = Math.round((tOf(last.date) - tOf(base.date)) / DAY_MS);
    const ms = [];
    if (goal && goal < start) for (let m = goal; m < start; m += 10) ms.unshift(m);
    const items = ms.map(m => {
      const hit = ws.find(w => w.kg <= m);
      const eta = !hit && usePace ? tOf(last.date) + (last.kg - m) / usePace * 7 * DAY_MS : null;
      return { m, hit, eta };
    });
    const next = items.find(i => !i.hit);
    const planNow = planPace ? start - planPace * days / 7 : null;
    return { first, last, start, pace, planPace, usePace, base, monthDays, items, next, planNow };
  }
  function adherenceCard() {
    const P = planInfo();
    if (!P) return `<div class="card"><h2>Jak dodržuju plán</h2><p class="small muted">Nastav v Profilu, kdy začíná Týden 1. Pak tu uvidíš, kolik jídel jsi snědla podle plánu a kolik dní v řadě ti to vychází.</p></div>`;
    if (beforePlan()) return `<div class="card"><h2>Jak dodržuju plán</h2><p class="small muted">Počítat se začne od ${fmtDM(P.start)}.</p></div>`;
    const today = tOf(todayISO());
    const dayOf = planDay;
    const cells = [];
    for (let i = 6; i >= 0; i--) {
      const t = today - i * DAY_MS, d = dayOf(t), total = d ? d.meals.length : 5, n = eatenCount(iso(t));
      cells.push(!d ? { t, n: 0, total: 0, off: true, pre: true } : pauseOn(iso(t)) ? { t, n: 0, total: 0, off: true } : { t, n, total });
    }
    let streak = 0;
    for (let i = 0; i < 400; i++) {
      const t = today - i * DAY_MS, d = dayOf(t); if (!d) break;
      if (pauseOn(iso(t))) continue; // pauza řadu nepřeruší ani neprodlouží
      const full = eatenCount(iso(t)) >= d.meals.length;
      if (full) streak++; else if (i > 0) break;
    }
    const meals = cells.reduce((a, c) => a + c.n, 0), all = cells.reduce((a, c) => a + c.total, 0);
    const wdays = []; for (let i = 0; i < 7; i++) wdays.push(S.water[iso(today - i * DAY_MS)] || 0);
    const wavg = wdays.reduce((a, b) => a + b, 0) / (cells.filter(c => !c.pre).length || 1);
    return `<div class="card"><h2>Jak dodržuju plán</h2>
      <div class="stats">
        <div class="stat"><div class="v good">${streak} 🔥</div><div class="l">${plural(streak, "den", "dny", "dní")} v řadě podle plánu</div></div>
        <div class="stat"><div class="v">${all ? r0(pct(meals, all)) + " %" : "–"}</div><div class="l">jídel za posledních 7 dní</div></div>
      </div>
      <div class="week7">${cells.map(c => `<div class="d7${c.off ? " off" : c.n >= c.total ? " full" : c.n ? " part" : ""}" title="${fmtDM(c.t)}: ${c.pre ? "před začátkem" : c.off ? "pauza" : `${c.n} z ${c.total}`}"><i style="height:${pct(c.n, c.total)}%"></i><span>${c.off && !c.pre ? "⏸ " : ""}${DAY_SHORT[(new Date(c.t).getDay() + 6) % 7]}</span></div>`).join("")}</div>
      <p class="small muted">Jídla si odškrtáváš v Jídelníčku tlačítkem „Snědla jsem“. Voda za posledních 7 dní: v průměru ${r1(wavg)} sklenic denně.</p></div>`;
  }
  // ---------- zkušební kousek oblečení: S.fitTry[datum] = { v: jak sedí 1–5 (0 = smazáno), at } ----------
  const FIT_LV = ["", "Neobléknu", "Nedopnu", "Dopnu, ale těsné", "Akorát", "Volné"];
  const fitRows = () => Object.keys(S.fitTry).filter(d => okDate(d) && FIT_LV[S.fitTry[d].v]).sort();
  function whyCard() {
    return `<div class="card" id="whyCard"><h2>💛 Proč to dělám</h2><p class="small muted">Napiš si důvod, který je opravdu tvůj. V pondělí a ve čtvrtek ti ho připomenu nad jídelníčkem. Zůstává jen v tvých datech.</p><textarea class="inp" id="whyIn" rows="2" maxlength="200" aria-label="Proč to dělám" placeholder="např. chci vyjít schody bez zadýchání">${esc(S.why)}</textarea></div>`;
  }
  const whyBanner = () => S.why && [1, 4].includes(new Date(tOf(todayISO())).getDay()) ? `<p class="small whyline">💛 <b>Proč to dělám:</b> ${esc(S.why)}</p>` : "";
  $("#view").addEventListener("change", e => { if (e.target.id === "whyIn") { S.why = e.target.value.trim(); save(); say(S.why ? "Uloženo 💛" : "Důvod smazaný"); } });
  function fitCard() {
    const l = fitRows(), last = l[l.length - 1], ago = last ? Math.round((tOf(todayISO()) - tOf(last)) / DAY_MS) : null, up = l.length > 1 ? S.fitTry[last].v - S.fitTry[l[0]].v : 0;
    return `<div class="card" id="fitCard"><h2>👖 Zkušební kousek</h2><p class="small muted">Vyber si džíny nebo sukni, které jsou ti teď těsné, a jednou za měsíc je zkus. Ukážou změnu, i když váha zrovna stojí.</p>
      <label class="rwin small"><span>Co zkouším</span><input class="inp" type="text" id="fitName" maxlength="60" value="${esc(S.fitName)}" placeholder="např. modré džíny"></label>
      ${up > 0 ? `<p><b class="okt">🎉 Sedí líp než na začátku:</b> ${esc(FIT_LV[S.fitTry[l[0]].v].toLowerCase())} → ${esc(FIT_LV[S.fitTry[last].v].toLowerCase())}.</p>` : ""}
      <p class="small">${last === todayISO() ? "Dnes máš zapsáno. Klepnutím to změníš." : ago == null ? "Jak ti to sedí teď?" : ago >= 28 ? `<b>Naposledy před ${ago} dny. Zkus to znovu:</b>` : `Další zkouška za ${28 - ago} ${plural(28 - ago, "den", "dny", "dní")}. Zapsat můžeš i dřív:`}</p>
      <div class="painchips" role="group" aria-label="Jak to sedí">${FIT_LV.map((t, i) => i ? `<button type="button" class="chip${last === todayISO() && S.fitTry[last].v === i ? " on" : ""}" data-fit="${i}">${t}</button>` : "").join("")}</div>
      ${l.length ? `<table class="wlist">${l.slice().reverse().map(d => `<tr><td>${fmtDate(d)}</td><td><b>${FIT_LV[S.fitTry[d].v]}</b></td><td><button type="button" class="icon-btn" data-fitdel="${d}" aria-label="Smazat ${fmtDate(d)}">✕</button></td></tr>`).join("")}</table>` : ""}</div>`;
  }
  const fitDraw = () => { const c = $("#fitCard"); if (c) c.outerHTML = fitCard(); };
  $("#view").addEventListener("change", e => { if (e.target.id === "fitName") { S.fitName = e.target.value.trim(); save(); } });
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-fit], [data-fitdel]"); if (!b) return; const d = b.dataset.fitdel || todayISO(), old = S.fitTry[d], v = b.dataset.fit ? +b.dataset.fit : 0;
    S.fitTry[d] = { v, at: Date.now() }; save(); fitDraw(); if (v) $(`[data-fit="${v}"]`).focus();
    if (!v) say(`Smazáno z ${fmtDate(d)}`, () => { S.fitTry[d] = { v: old.v, at: Date.now() }; save(); fitDraw(); });
  });
  function measuresCard() {
    const ms = [...S.measures].sort((a, b) => a.date.localeCompare(b.date));
    const first = ms[0], last = ms[ms.length - 1];
    const cols = [["pas", "Pas"], ["boky", "Boky"], ["stehno", "Stehno"]];
    const firstOf = k => { const x = ms.find(m => m[k] != null); return x ? x[k] : null; };
    const lastOf = k => { for (let i = ms.length - 1; i >= 0; i--) if (ms[i][k] != null) return ms[i][k]; return null; };
    let sum = "";
    if (ms.length >= 2) sum = `<div class="mchg">${cols.map(([k, l]) => { const a = firstOf(k), b = lastOf(k); if (a == null || b == null) return ""; const d = b - a; return `<div class="stat"><div class="v ${d < 0 ? "good" : ""}">${d < 0 ? "−" : d > 0 ? "+" : "±"}${r1(Math.abs(d))}</div><div class="l">${l} (cm) od ${fmtDM(tOf(first.date))}</div></div>`; }).join("")}</div>`;
    return `<div class="card"><h2>Míry</h2>
      <form id="mform" class="mform">
        <label>Datum<input class="inp" type="date" id="mdate" min="${DATE_MIN}" value="${todayISO()}" max="${todayISO()}"></label>
        <label>Pas (cm)<input class="inp" type="number" id="mpas" step="0.5" inputmode="decimal" placeholder="${last && last.pas != null ? r1(last.pas) : ""}"></label>
        <label>Boky (cm)<input class="inp" type="number" id="mboky" step="0.5" inputmode="decimal" placeholder="${last && last.boky != null ? r1(last.boky) : ""}"></label>
        <label>Stehno (cm)<input class="inp" type="number" id="msteh" step="0.5" inputmode="decimal" placeholder="${last && last.stehno != null ? r1(last.stehno) : ""}"></label>
        <button class="btn">Uložit</button>
      </form>
      <div class="small muted" style="margin:6px 0 10px">Měř se jednou za 2 týdny ráno: pas v úrovni pupíku, boky v nejširším místě, stehno uprostřed. I když váha stojí, centimetry často ubývají.</div>
      ${sum}
      ${ms.length ? `<table class="wlist"><tr class="muted small"><td>Datum</td><td>Pas</td><td>Boky</td><td>Stehno</td><td></td></tr>${ms.slice().reverse().map(m => `<tr><td>${fmtDate(m.date)}</td>${cols.map(([k]) => `<td>${m[k] != null ? r1(m[k]) : "–"}</td>`).join("")}<td><button class="icon-btn" data-mdel="${m.date}" aria-label="Smazat">✕</button></td></tr>`).join("")}</table>` : ""}
    </div>`;
  }
  // ---------- postup druhého a InBody (tuk, svaly, útrobní tuk) ----------
  let progWho = "me", bodyMode = "fat";
  const whoSeg = () => `<div class="card seg2 no-print"><div class="seg" role="group" aria-label="Čí postup">${[["me", S.profile.meName ? Cap(me()) : "Já"], ["hus", Cap(hus())]].map(([k, l]) => `<button type="button" data-who="${k}" class="${progWho === k ? "on" : ""}" aria-pressed="${progWho === k}">${l}</button>`).join("")}</div></div>`;
  const bodyOf = w => S.body.filter(x => x.w === w).sort((a, b) => a.date.localeCompare(b.date)), fatKg = x => x.kg * x.f / 100;
  const BODY_MODES = [["fat", "Tuk", fatKg, " kg"], ["mus", "Svaly", x => x.m, " kg"], ["vis", "Útrobní tuk", x => x.v, ""]];
  const bdl = (v, good, unit = "") => `<span class="${Math.abs(v) < .05 ? "" : (v < 0) === (good < 0) ? "neg" : "pos"}">${sgn(v)}${unit}</span>`;
  function bodyCard(w) {
    const bs = bodyOf(w), L = bs[bs.length - 1], P = bs[bs.length - 2], modes = BODY_MODES.filter(m => bs.filter(x => m[2](x) != null).length >= 2);
    if (modes.length && !modes.some(m => m[0] === bodyMode)) bodyMode = modes[0][0];
    const inp = (id, l, a) => `<label class="small">${l}<input class="inp" id="${id}" type="number" inputmode="decimal" step="0.1" ${a}></label>`;
    let say1 = "";
    if (P) {
      const df = fatKg(L) - fatKg(P), dm = L.m != null && P.m != null ? L.m - P.m : null;
      say1 = df < -.5 ? (dm != null && dm < -1 ? "Tuk jde dolů, ale svaly taky. Hlídej bílkoviny a posilovnu, a kdyby ubývalo víc než kilo týdně, přidej jídlo." : "Tuk jde dolů a svaly drží. Přesně takhle to má být. 💪") : df > .5 ? "Tuku od minula přibylo. Důležité je, co ukáže příští měření." : "Od minula je to skoro stejné.";
    }
    return `<div class="card" id="body"><h2>🧬 InBody</h2>
      ${L ? `<table class="wlist btab"><tr><th></th><th>${fmtDate(L.date)}</th><th>${P ? "od minula" : ""}</th></tr>
        <tr><td>Tuk</td><td><b>${r1(fatKg(L))} kg</b> (${r1(L.f)} %)</td><td>${P ? bdl(fatKg(L) - fatKg(P), -1, " kg") : ""}</td></tr>
        ${L.m != null ? `<tr><td>Svaly</td><td><b>${r1(L.m)} kg</b></td><td>${P && P.m != null ? bdl(L.m - P.m, 1, " kg") : ""}</td></tr>` : ""}
        ${L.v != null ? `<tr><td>Útrobní tuk</td><td><b>${r0(L.v)}</b> <span class="small muted">norma 1–9</span></td><td>${P && P.v != null ? bdl(L.v - P.v, -1) : ""}</td></tr>` : ""}</table>
        ${say1 ? `<p class="small">${say1}</p>` : ""}
        ${modes.length ? `<div class="seg" style="margin-top:10px">${modes.map(m => `<button type="button" data-bm="${m[0]}" class="${bodyMode === m[0] ? "on" : ""}" aria-pressed="${bodyMode === m[0]}">${m[1]}</button>`).join("")}</div><div class="chart" id="bodyChart" style="margin-top:8px"></div>` : ""}` : `<p class="small muted">Přepiš čísla z papíru. Další měření má smysl za 8 až 12 týdnů, vždycky ráno nalačno.</p>`}
      <details class="howto"${L ? "" : " open"}><summary>+ Přidat měření</summary><form id="bform" data-w="${w}" class="bform">
        <label class="small">Datum<input class="inp" type="date" id="bdate" min="${DATE_MIN}" max="${todayISO()}" value="${todayISO()}" required></label>
        ${inp("bkg", "Váha (kg)", 'min="30" max="300" required')}${inp("bf", "Tuk (%)", 'min="3" max="75" required')}${inp("bm", "Kosterní svaly (kg)", 'min="10" max="90"')}${inp("bv", "Útrobní tuk (úroveň)", 'min="1" max="40"')}
        <button class="btn">Uložit</button></form></details>
      ${bs.length ? `<details class="howto"><summary>Všechna měření (${bs.length})</summary><table class="wlist">${bs.slice().reverse().map(x => `<tr><td>${fmtDate(x.date)}</td><td>${r1(x.kg)} kg · tuk ${r1(x.f)} %</td><td><button class="icon-btn" data-bdel="${x.date}" data-w="${w}" aria-label="Smazat měření ${fmtDate(x.date)}">✕</button></td></tr>`).join("")}</table></details>` : ""}</div>`;
  }
  const drawBody = w => { const m = BODY_MODES.find(x => x[0] === bodyMode), box = $("#bodyChart"); if (box) drawLine(box, bodyOf(w).filter(x => m[2](x) != null).map(x => ({ t: tOf(x.date), v: m[2](x) })), m[1], m[3]); };
  function drawLine(box, xs, name, unit) {
    const W = Math.max(260, Math.round(box.clientWidth || 600)), H = 180, L = 40, R = 26, T = 26, B = 26, vs = xs.map(x => x.v), a = Math.min(...vs), b = Math.max(...vs), pad = Math.max(.5, (b - a) * .15), lo = a - pad, hi = b + pad, span = xs[xs.length - 1].t - xs[0].t || 1;
    const X = t => L + (t - xs[0].t) / span * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B), step = [.5, 1, 2, 5, 10, 20].find(s => (hi - lo) / s <= 4) || 50; let g = "";
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${r1(v)}</text>`;
    g += `<path d="M${xs.map(x => `${X(x.t).toFixed(1)},${Y(x.v).toFixed(1)}`).join("L")}" fill="none" stroke="var(--green-2)" stroke-width="2.5" stroke-linejoin="round"/>`;
    const every = Math.ceil(xs.length / 6), few = xs.length <= 6;
    xs.forEach((x, i) => { const end = i === xs.length - 1; g += `<circle cx="${X(x.t)}" cy="${Y(x.v)}" r="4" fill="var(--green-2)" stroke="var(--card)" stroke-width="2"/>${few || end || i === 0 ? `<text x="${X(x.t) + (i ? 0 : 3)}" y="${Y(x.v) - 10}" text-anchor="${i ? "middle" : "start"}" font-size="12" font-weight="700" fill="var(--text)">${r1(x.v)}</text>` : ""}`; });
    g += `<text x="${L}" y="${H - 6}" font-size="11" fill="var(--muted)">${fmtDate(iso(xs[0].t))}</text><text x="${W - 4}" y="${H - 6}" text-anchor="end" font-size="11" fill="var(--muted)">${fmtDate(iso(xs[xs.length - 1].t))}</text>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}: ${xs.map(x => `${fmtDate(iso(x.t))} ${r1(x.v)}${unit}`).join(", ")}">${g}</svg>`;
  }
  const husWs = () => S.husW.slice().sort((a, b) => a.date.localeCompare(b.date));
  // Po 3 týdnech vážení porovná tempo s cílem a navrhne ±150 kcal. První týden se nepočítá, když je dost dalších vážení (odchází voda).
  function husAdvice() {
    const p = S.profile, k = okHusKcal(); if (!k) return null;
    let ws = husWs().filter(w => !p.husAdjAt || w.date >= p.husAdjAt); if (ws.length < 3) return null;
    const last = ws[ws.length - 1], days = w => (tOf(last.date) - tOf(w.date)) / DAY_MS; if (days(ws[0]) < 20) return null;
    const cut = ws.filter(w => days(w) <= 35 && tOf(w.date) - tOf(ws[0].date) >= 6 * DAY_MS); if (cut.length >= 3 && days(cut[0]) >= 13) ws = cut;
    const xs = ws.map(w => tOf(w.date) / DAY_MS / 7), mx = xs.reduce((a, b) => a + b, 0) / xs.length, mk = ws.reduce((a, w) => a + w.kg, 0) / ws.length;
    const rate = xs.reduce((a, x, i) => a + (x - mx) * (ws[i].kg - mk), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0), goal = +p.husGoal || 0;
    let d = 0;
    if (goal < 0) d = rate > -.2 ? -150 : rate < -.01 * last.kg ? 150 : 0; else if (goal > 0) d = rate < .1 ? 150 : rate > .5 ? -150 : 0; else d = rate > .25 ? -150 : rate < -.25 ? 150 : 0;
    const to = Math.max(1500, Math.min(5000, k + d)); return { rate, d: to - k, to };
  }
  function renderHus() {
    const ws = husWs(), F = ws[0], L = ws[ws.length - 1], A = husAdvice(), k = okHusKcal(), name = Cap(hus()), goal = +S.profile.husGoal || 0, first = F && goal < 0 ? Math.round(F.kg * .95) : null;
    const stat = (v, l, cls) => `<div class="stat"><div class="v ${cls || ""}">${v}</div><div class="l">${l}</div></div>`;
    let left = whoSeg() + `<div class="card"><h2>${name}: zapsat vážení</h2><form id="hform" class="row">
        <input class="inp" type="date" id="hdate" min="${DATE_MIN}" max="${todayISO()}" value="${todayISO()}" required aria-label="Datum vážení" style="width:auto;text-align:left">
        <input class="inp" type="number" id="hkg" step="0.1" min="30" max="300" placeholder="kg" required inputmode="decimal" aria-label="Váha v kg" style="width:96px"><button class="btn">Uložit</button></form>
        <div class="small muted" style="margin-top:8px">Jednou týdně, ráno nalačno, na stejné váze.</div></div>`;
    if (A) left += `<div class="card notice" id="husAdv"><h2 style="margin:0">${A.d ? `Upravit porci na ${r0(A.to)} kcal?` : "Porce sedí ✓"}</h2><p class="small">Váha se mění v průměru o <b>${sgn(A.rate)} kg za týden</b>. ${A.d ? `Pro cíl „${HUS_GOAL.find(x => x[0] === goal)?.[1] || "Držet váhu"}“ zkus o ${Math.abs(A.d)} kcal ${A.d < 0 ? "míň" : "víc"}. Přepočítají se jeho gramy i nákup.` : "Nic neměň, za 3 týdny se podíváme znovu."}</p>
        <div class="row">${A.d ? `<button type="button" class="btn" data-husadj="1">Upravit porci</button><button type="button" class="btn sec" data-husadj="0">Nechat, jak je</button>` : `<button type="button" class="btn sec" data-husadj="0">Rozumím</button>`}</div></div>`;
    if (L) {
      const lost = F.kg - L.kg, sign = x => (x > 0 ? "−" : x < 0 ? "+" : "±") + r1(Math.abs(x));
      left += `<div class="card stats">${stat(r1(L.kg), "kg teď")}${stat(sign(lost), "kg celkem", goal < 0 && lost > 0 ? "good" : "")}${first ? stat(L.kg > first ? r1(L.kg - first) : "✓", `kg do prvního cíle (${first})`) : ""}${stat(k ? r0(k) : "–", "kcal denně")}</div>`;
      if (!A && k) left += `<p class="small muted" style="margin:0 4px 14px">Jestli porce sedí, appka poradí po 3 týdnech a aspoň 3 váženích.</p>`;
    } else left += `<div class="card empty muted">Zatím žádné vážení. První zapiš v den, kdy začínáte.</div>`;
    if (!k) left += `<div class="card small">Nejdřív mu v Profilu spočítej kalorie, ať má appka co upravovat. <button type="button" class="chip" data-go="profile">Otevřít Profil</button></div>`;
    let right = ws.length >= 2 ? `<div class="card"><h2>Vývoj váhy</h2><div class="chart" id="husChart"></div></div>` : "";
    right += bodyCard("hus");
    if (ws.length) right += `<div class="card"><h2>Vážení</h2><table class="wlist">${ws.slice().reverse().map((w, i, l) => `<tr><td>${fmtDate(w.date)}</td><td><b>${r1(w.kg)} kg</b></td><td>${l[i + 1] ? sgn(w.kg - l[i + 1].kg) : "start"}</td><td><button class="icon-btn" data-hdel="${w.date}" aria-label="Smazat vážení ${fmtDate(w.date)}">✕</button></td></tr>`).join("")}</table></div>`;
    $("#view").innerHTML = `<div class="cols"><div>${left}</div><div>${right}</div></div>`;
    if ($("#husChart")) drawLine($("#husChart"), ws.map(w => ({ t: tOf(w.date), v: w.kg })), "Váha", " kg");
    drawBody("hus");
  }
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-who], [data-bm], [data-bdel], [data-hdel], [data-husadj]"); if (!b) return; const d = b.dataset;
    if (d.who) { progWho = d.who; render(); const n = $(`[data-who="${d.who}"]`); if (n) n.focus({ preventScroll: true }); return; }
    if (d.bm) { bodyMode = d.bm; drawBody(progWho); document.querySelectorAll("[data-bm]").forEach(x => { const on = x.dataset.bm === bodyMode; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); return; }
    if (d.bdel) return withUndo("Měření smazané", () => { tomb(bKey({ w: d.w, date: d.bdel })); S.body = S.body.filter(x => !(x.w === d.w && x.date === d.bdel)); });
    if (d.hdel) return withUndo("Vážení smazané", () => { tomb(hKey({ date: d.hdel })); S.husW = S.husW.filter(x => x.date !== d.hdel); });
    const A = husAdvice(); if (!A) return; const yes = d.husadj === "1" && A.d;
    withUndo(yes ? `Nově ${r0(A.to)} kcal, porce i nákup jsou přepočítané` : "Porce zůstává, za 3 týdny znovu", () => { if (yes) { S.profile.husKcal = String(A.to); S.profile.husAdj = (+S.profile.husAdj || 0) + A.d; } S.profile.husAdjAt = todayISO(); });
  });
  $("#view").addEventListener("submit", e => {
    const v = id => { const x = parseFloat(String($(id).value).replace(",", ".")); return x >= 0 ? x : null; };
    if (e.target.id === "hform") { e.preventDefault(); const x = { date: $("#hdate").value, kg: v("#hkg") }; withUndo(`Zapsáno ${r1(x.kg)} kg`, () => { S.husW = S.husW.filter(w => w.date !== x.date).concat(x); }); }
    if (e.target.id === "bform") { e.preventDefault(); const x = { w: e.target.dataset.w, date: $("#bdate").value, kg: v("#bkg"), f: v("#bf"), m: v("#bm"), v: v("#bv") }; withUndo("Měření uložené", () => { S.body = S.body.filter(y => bKey(y) !== bKey(x)).concat(x); }); }
  });

  function renderWeight() { weightView(); jumpBar(); }
  function weightView() {
    if (progWho === "hus") return renderHus();
    const ws = sortedWeights(), goal = num(S.profile.goal), hgt = num(S.profile.height);
    const form = `<div class="card"><h2>Zapsat vážení</h2>
      <form id="wform" class="row">
        <input class="inp" type="date" id="wdate" min="${DATE_MIN}" aria-label="Datum vážení" value="${todayISO()}" max="${todayISO()}" required style="width:auto;text-align:left">
        <input class="inp" type="number" id="wkg" aria-label="Váha v kg" step="0.1" min="30" max="300" placeholder="kg" required inputmode="decimal" style="width:96px">
        <button class="btn">Uložit</button>
      </form>
      <div class="small muted" style="margin-top:8px">Važ se jednou týdně, ve stejný den ráno nalačno.</div></div>`;
    const fileHint = fileState !== "ok" && !(MOBILE && fileState === "unsupported") ? `<div class="card notice">${fileState === "permission"
      ? `<span>Tvůj soubor s daty je potřeba znovu připojit.</span> <button class="btn" data-file="grant">Připojit soubor</button>`
      : fileState === "unsupported" ? `<span>Tenhle prohlížeč ukládá jen u sebe. Pro ukládání do souboru otevři appku v Chromu nebo Edge na počítači.</span>`
      : `<span>Tvoje data jsou zatím uložená jen v prohlížeči. Nastav si ukládání do souboru, ať o postup nepřijdeš.</span> <button class="btn" data-go="profile">Nastavit</button>`}</div>` : "";
    let left = whoSeg() + fileHint + form + waterNote() + cycleCard() + portionBanner(), right = "";
    if (!ws.length) {
      left += `<div class="card empty muted">Zatím žádné vážení. Zapiš první, to bude tvůj start.</div>`;
    } else {
      const P = progress(ws, goal), lost = P.start - P.last.kg, monthLost = P.base.kg - P.last.kg;
      const toGoal = goal ? Math.max(0, P.last.kg - goal) : null;
      const stat = (v, l, cls) => `<div class="stat"><div class="v ${cls || ""}">${v}</div><div class="l">${l}</div></div>`;
      const sign = x => (x > 0 ? "−" : x < 0 ? "+" : "±") + r1(Math.abs(x));
      left += `<div class="card stats">
          ${stat(r1(P.last.kg), "kg teď")}
          ${stat(sign(lost), "kg celkem", lost > 0 ? "good" : "")}
          ${stat(P.monthDays ? sign(monthLost) : "–", P.monthDays ? `za posledních ${P.monthDays} dní` : "za poslední měsíc", monthLost > 0 ? "good" : "")}
          ${stat(toGoal != null ? r1(toGoal) : "–", "kg do cíle")}
        </div>`;
      if (lost >= .25) { const n = Math.floor(lost / .25 + 1e-6); left += `<div class="card butter"><h2>🧈 Kolik už je dole</h2><p>To je jako <b>${n} ${plural(n, "kostka", "kostky", "kostek")} másla</b> po 250 g.</p><div class="bpacks" aria-hidden="true">${"<i></i>".repeat(Math.min(n, 120))}</div><p class="small muted">Na začátku je v tom i voda, to je v pořádku.</p></div>`; }
      if (goal && P.start > goal) {
        const done = pct(lost, P.start - goal);
        left += `<div class="card"><h2>Cesta k cíli</h2>
          <div class="journey"><div class="bar big"><i style="width:${done}%"></i></div>
          <div class="row between small muted"><span>start ${r1(P.start)} kg</span><span><b>${r0(done)} %</b> hotovo</span><span>cíl ${r1(goal)} kg</span></div></div>
          <ol class="milestones">${P.items.map(i => `<li class="${i.hit ? "done" : i === P.next ? "next" : ""}">
            <span class="dot">${i.hit ? "✓" : ""}</span><span class="mk">${r1(i.m)} kg${i.m === goal ? " · cíl" : ""}</span>
            <span class="md">${i.hit ? "splněno " + fmtDate(i.hit.date) : i.eta ? "odhad " + fmtMonth(i.eta) : ""}${i === P.next ? ` · zbývá ${r1(P.last.kg - i.m)} kg` : ""}</span></li>`).join("")}</ol>
          <p class="small muted">${P.pace ? `Hubneš v průměru <b>${r1(P.pace)} kg za týden</b>.` : P.planPace ? `Odhad počítá s plánem ${r1(P.planPace)} kg za týden, dokud nebude víc vážení.` : ""}
          ${P.planNow != null && P.pace ? (P.last.kg <= P.planNow ? ` Jsi o ${r1(P.planNow - P.last.kg)} kg napřed oproti plánu. 💪` : ` Oproti plánu je to o ${r1(P.last.kg - P.planNow)} kg pomaleji, nevadí, hlavně vydržet.`) : ""}
          ${hgt ? ` BMI ${r1(P.last.kg / (hgt / 100) ** 2)}.` : ""}</p></div>`;
      }
    }
    const modes = chartModes(ws);
    if (modes.length) {
      if (!modes.some(m => m[0] === chartMode)) chartMode = modes[0][0];
      const Pw = ws.length >= 2 ? progress(ws, goal) : {};
      const leg = chartMode === "w" ? `<span><i class="lg-line"></i>moje váha</span>${Pw.planPace ? `<span><i class="lg-dash"></i>plán</span>` : ""}${goal ? `<span><i class="lg-goal"></i>další mezicíl</span>` : ""}`
        : chartMode === "t" ? `<span><i class="lg-bar good"></i>dole za týden</span><span><i class="lg-bar bad"></i>nahoru</span>`
        : MEAS_SER.filter(([k]) => S.measures.some(m => m[k] != null)).map(([k, l, c]) => `<span><i class="lg-line" style="border-color:${c}"></i>${l}</span>`).join("");
      right += `<div class="card"><div class="row between"><h2 style="margin:0">${chartMode === "m" ? "Úbytek centimetrů" : chartMode === "t" ? "Změna po týdnech" : "Vývoj váhy"}</h2>
          ${modes.length > 1 ? `<div class="seg">${modes.map(([k, l]) => `<button type="button" data-cm="${k}" class="${chartMode === k ? "on" : ""}">${l}</button>`).join("")}</div>` : ""}</div>
          <div class="chart" id="chart" style="margin-top:10px"></div><div class="legend small muted">${leg}</div>
          ${chartMode === "t" ? `<p class="small muted" style="margin:6px 0 0">Výkyv nahoru o pár set gramů je normální (voda, sůl, cyklus). Rozhoduje trend za víc týdnů.</p>` : ""}</div>`;
    }
    if (!modes.length) { const pl = planLine(ws, goal); right += `<div class="card"><h2>Vývoj váhy</h2>${pl ? `<div class="chart" id="planChart"></div><div class="legend small muted"><span><i class="lg-dash"></i>plán podle tvého cíle</span>${ws.length ? `<span><i class="lg-line"></i>první vážení</span>` : ""}</div>` : ""}<p class="small muted">Graf tvojí váhy se ukáže po druhém vážení.${pl ? " Zatím vidíš, jak by to mohlo jít. Skutečnost bude kolísat a obvykle se časem zpomalí." : ""}</p></div>`; }
    right += habitCards();
    left += rewardCard() + calibCard() + summaryCard() + monthCard() + adherenceCard() + badgesCard();
    right = `<div class="card"><div class="row between"><div><h2 style="margin:0">Přehled do PDF</h2><div class="small muted">Váha, míry, dodržování a tréninky na jednom papíře.</div></div><button class="btn" data-report>📄 Vytvořit PDF</button></div></div>` + right;
    right += bodyCard("me") + measuresCard() + fitCard() + whyCard() + `<div class="card" id="photos"></div>`;
    if (ws.length) right += `<div class="card"><h2>Vážení</h2><table class="wlist">` +
      ws.slice().reverse().map((w, i, arr) => {
        const prev = arr[i + 1], diff = prev ? w.kg - prev.kg : null;
        return `<tr><td>${fmtDate(w.date)}${waterDay(w.date) ? ` <span role="img" aria-label="kolem menstruace" title="Kolem menstruace, váha může být výš">🌸</span>` : ""}</td><td><b>${r1(w.kg)} kg</b></td>
          <td class="${diff > 0 ? "pos" : diff < 0 ? "neg" : ""}">${diff == null ? "start" : (diff > 0 ? "+" : diff < 0 ? "−" : "±") + r1(Math.abs(diff))}</td>
          <td><button class="icon-btn" data-wdel="${w.date}" aria-label="Smazat">✕</button></td></tr>`;
      }).join("") + `</table></div>`;
    $("#view").innerHTML = `<div class="cols"><div>${left}</div><div>${right}</div></div>`;
    redrawChart();
    drawBody("me");
    drawPhotos();
  }
  let chartMode = "w", foodMode = "d";
  // ---------- grafy jídla a pohybu ----------
  const weekOf = t => tOf(iso(mondayOf(t))); // vždy poledne, i přes změnu času
  const planStartT = () => { const P = planInfo(); return P ? P.start : null; };
  // Snědené kalorie: jen dny, kdy je něco odškrtnuté. Prázdný den není nula, jen chybí zápis.
  function foodDays(from) {
    const today = tOf(todayISO()), out = [];
    for (let t = from; t <= today; t = addDays(t, 1)) { const d = planDay(t), e = d && dayEaten(iso(t), d); out.push({ t, v: e && e.kcal > 0 ? e.kcal : null, now: t === today }); }
    return out;
  }
  const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
  // Před druhým vážením: předpokládaná cesta k cíli z údajů v Profilu, nejvýš půl roku dopředu
  function planLine(ws, goal) {
    const T = targets(), kg = ws.length ? ws[0].kg : num(S.profile.weight); if (!T || !(T.perWeek > 0) || !kg || !goal || goal >= kg) return null;
    const t0 = ws.length ? tOf(ws[0].date) : planStartT() || tOf(todayISO()), weeks = Math.min(26, (kg - goal) / T.perWeek);
    return { t0, t1: t0 + weeks * 7 * DAY_MS, a: kg, b: kg - weeks * T.perWeek, dot: ws.length > 0 };
  }
  function drawPlan(box, p) {
    const W = Math.max(280, Math.round(box.clientWidth || 600)), H = 190, L = 36, R = 14, T = 20, B = 28, lo = Math.floor(p.b - 1), hi = Math.ceil(p.a + 1), step = Math.max(1, Math.ceil((hi - lo) / 5));
    const Y = v => T + (hi - v) / (hi - lo) * (H - T - B); let g = "";
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}</text>`;
    g += `<line x1="${L}" y1="${Y(p.a)}" x2="${W - R}" y2="${Y(p.b)}" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 5"/>${p.dot ? `<circle cx="${L}" cy="${Y(p.a)}" r="5" fill="var(--green-2)" stroke="var(--card)" stroke-width="2"/>` : ""}
      <text x="${W - R}" y="${Y(p.b) - 32}" text-anchor="end" font-size="12" font-weight="700" fill="var(--text)">asi ${r0(p.b)} kg</text>
      <text x="${L}" y="${H - 8}" font-size="11" fill="var(--muted)">${fmtDate(iso(p.t0))}</text><text x="${W - R}" y="${H - 8}" text-anchor="end" font-size="11" fill="var(--muted)">${fmtDate(iso(p.t1))}</text>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Plán váhy: ${fmtDate(iso(p.t0))} ${r1(p.a)} kg, ${fmtDate(iso(p.t1))} asi ${r0(p.b)} kg">${g}</svg>`;
  }
  // Ukázka, dokud v grafu nic není. Čísla jsou vymyšlená a nikam se neukládají.
  const demoBox = ids => `<div class="demo"><span class="demotag">Ukázka, ne tvoje data</span>${ids.map(([id, l]) => `<div class="small muted">${l}</div><div class="chart" id="${id}"></div>`).join("")}</div>`;
  function drawDemos() {
    const st = planStartT() || weekOf(tOf(todayISO())), tg = targets(), k = tg ? tg.kcal : 1600, xs = (a, days) => a.map((v, i) => ({ t: addDays(st, i * days), v }));
    if ($("#planChart")) drawPlan($("#planChart"), planLine(sortedWeights(), num(S.profile.goal)));
    if ($("#foodDemo")) drawBars($("#foodDemo"), xs([.98, 1.03, .95, 1, 1.12, .97, 1.01].map(x => r5(k * x)), 1), { h: 150, min: 500, steps: [500, 1000, 2000], goal: k, unit: "kcal", aria: "Ukázka grafu jídla", tip: () => "Ukázka" });
    if ($("#gymDemo")) drawBars($("#gymDemo"), xs([1, 2, 2, 1, 2, 2], 7), { h: 120, min: 2, steps: [1], goal: 2, aria: "Ukázka grafu tréninků", tip: () => "Ukázka" });
    if ($("#walkDemo")) drawBars($("#walkDemo"), xs([30, 30, 50, 60, 60, 80], 7), { h: 130, min: 30, steps: [30], aria: "Ukázka grafu chození", tip: () => "Ukázka" });
  }
  function foodData() {
    const st = planStartT(), today = tOf(todayISO()); if (st == null || today < st) return [];
    if (foodMode === "d") return foodDays(Math.max(st, addDays(today, -13)));
    const by = new Map(); // týdenní průměr bez dneška, ten ještě není celý
    foodDays(Math.max(st, addDays(weekOf(today), -77))).forEach(x => { const m = weekOf(x.t), a = by.get(m) || []; if (x.v && !x.now) a.push(x.v); by.set(m, a); });
    return [...by].map(([t, a]) => ({ t, n: a.length, v: a.length ? a.reduce((x, y) => x + y, 0) / a.length : null }));
  }
  function moveData() {
    const st = planStartT(), mon = weekOf(tOf(todayISO())); if (st != null && mon < st) return [];
    let t = addDays(mon, -49); if (st != null) t = Math.max(t, st);
    const out = [];
    for (; t <= mon; t = addDays(t, 7)) { const a = iso(t), b = iso(addDays(t, 6)); out.push({ t, gym: S.workouts.filter(w => isGymW(w) && w.date >= a && w.date <= b).length, walk: walkMin(a, b), now: t === mon }); }
    return out;
  }
  function habitCards() {
    const food = foodData(), move = moveData(), P = planInfo();
    const wait = P && P.since < 0 ? `Graf se začne plnit od ${fmtDM(P.start)}` : "";
    const hasF = food.some(x => x.v), hasM = move.some(x => x.gym || x.walk);
    return `<div class="card"><div class="row between"><h2 style="margin:0">Kolik jím</h2><div class="seg"><button type="button" data-fm="d" class="${foodMode === "d" ? "on" : ""}">Po dnech</button><button type="button" data-fm="w" class="${foodMode === "w" ? "on" : ""}">Po týdnech</button></div></div>
        ${hasF ? `<div class="small muted" style="margin-top:8px">${foodMode === "d" ? "Snědené kalorie za den" : "Průměr kalorií na den"}</div><div class="chart" id="foodChart"></div><p class="small muted" style="margin:6px 0 0">Počítá se z odškrtnutých jídel. Kde sloupec chybí, nemáš zápis.</p>`
        : `<p class="small muted">${wait || (P ? "Odškrtávej v Jídelníčku snědená jídla a tady uvidíš kalorie proti svému cíli." : "Nastav v Profilu, kdy začíná Týden 1.")}</p>${demoBox([["foodDemo", "Snědené kalorie za den"]])}`}</div>
      <div class="card"><h2>Kolik se hýbu</h2>${hasM ? `<div class="small muted">Tréninky za týden</div><div class="chart" id="gymChart"></div><div class="small muted" style="margin-top:10px">Minuty chození za týden</div><div class="chart" id="walkChart"></div>`
        : `<p class="small muted">${wait || "Zapisuj ve Fitku tréninky a chození a tady uvidíš, jak ti to jde po týdnech."}</p>${demoBox([["gymDemo", "Tréninky za týden"], ["walkDemo", "Minuty chození za týden"]])}`}</div>`;
  }
  // Sloupce od nuly. x = {t, v, label, now}; goal = přerušovaná čára s cílem.
  function drawBars(box, xs, o) {
    const W = Math.max(280, Math.round(box.clientWidth || 600)), H = o.h || 180, L = 44, R = 12, T = 20, B = 26;
    const top = Math.max(o.min, o.goal || 0, ...xs.map(x => x.v || 0)), step = o.steps.find(s => top / s <= 4) || o.steps[o.steps.length - 1], hi = Math.ceil(top * 1.02 / step) * step;
    const Y = v => T + (1 - v / hi) * (H - T - B), slot = (W - L - R) / xs.length, bw = Math.min(30, slot * 0.62), every = Math.ceil(xs.length / Math.floor((W - L - R) / 44));
    let g = "";
    for (let v = 0; v <= hi; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${r0(v)}</text>`;
    const pts = xs.map((x, i) => {
      const cx = L + slot * (i + .5), y = Y(x.v || 0), h = Y(0) - y, r = Math.min(4, h / 2);
      if (x.v) g += `<path class="hbar" d="M${cx - bw / 2},${Y(0)}V${y + r}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}V${Y(0)}Z" fill="var(--green-2)"${x.now ? ' fill-opacity=".55"' : ""}/>`;
      if ((xs.length - 1 - i) % every === 0) g += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--muted)">${fmtDM(x.t)}</text>`;
      return [cx, y];
    });
    if (o.goal) g += `<line x1="${L}" x2="${W - R}" y1="${Y(o.goal)}" y2="${Y(o.goal)}" stroke="var(--text)" stroke-width="1.5" stroke-dasharray="5 5"/><text x="${W - R}" y="${T - 7}" text-anchor="end" font-size="11" fill="var(--text)">- - cíl ${r0(o.goal)}${o.unit ? " " + o.unit : ""}</text>`;
    g += `<line id="cross" y1="${T}" y2="${H - B}" stroke="var(--muted)" stroke-width="1" style="display:none"/>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria + ": " + xs.map(x => `${fmtDM(x.t)} ${x.v == null ? "bez zápisu" : r0(x.v)}`).join(", "))}">${g}<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg><div class="tip"></div>`;
    chartHover(box, W, H, T, B, pts, i => o.tip(xs[i]));
  }
  function drawHabits() {
    const tg = targets(), wk = x => `Týden od ${fmtDM(x.t)}${x.now ? " (ještě běží)" : ""}`;
    if ($("#foodChart")) drawBars($("#foodChart"), foodData(), { min: 500, steps: [250, 500, 1000, 2000], goal: tg && tg.kcal, unit: "kcal", aria: foodMode === "d" ? "Snědené kalorie po dnech" : "Průměr kalorií po týdnech",
      tip: x => `${foodMode === "d" ? fmtDate(iso(x.t)) + (x.now ? " (zatím)" : "") : `Týden od ${fmtDM(x.t)}`}: ${x.v ? r0(x.v) + " kcal" + (x.n ? ` (${x.n} ${plural(x.n, "den", "dny", "dní")})` : "") : "bez zápisu"}` });
    if ($("#gymChart")) {
      const m = moveData();
      drawBars($("#gymChart"), m.map(x => ({ t: x.t, v: x.gym, now: x.now })), { h: 130, min: 2, steps: [1, 2, 5], goal: 2, aria: "Tréninky po týdnech", tip: x => `${wk(x)}: ${x.v} ${plural(x.v, "trénink", "tréninky", "tréninků")}` });
      drawBars($("#walkChart"), m.map(x => ({ t: x.t, v: x.walk, now: x.now })), { h: 150, min: 30, steps: [15, 30, 60, 120, 240, 480], aria: "Minuty chození po týdnech", tip: x => `${wk(x)}: ${r0(x.v)} min` });
    }
  }
  const MEAS_SER = [["pas", "Pas", "#3f9a5c"], ["boky", "Boky", "#6b6fd6"], ["stehno", "Stehno", "#d98a1f"]];
  function weekSteps(ws) {
    const by = new Map(); ws.forEach(w => by.set(mondayOf(tOf(w.date)), w));
    const g = [...by.entries()].sort((a, b) => a[0] - b[0]), out = [];
    for (let i = 1; i < g.length; i++) out.push({ t: g[i][0], kg: g[i][1].kg, d: g[i][1].kg - g[i - 1][1].kg });
    return out.slice(-12);
  }
  function chartModes(ws) {
    const m = [];
    if (ws.length >= 2) m.push(["w", "Váha"]);
    if (weekSteps(ws).length >= 1) m.push(["t", "Po týdnech"]);
    if (MEAS_SER.some(([k]) => S.measures.filter(x => x[k] != null).length >= 2)) m.push(["m", "Míry"]);
    return m;
  }
  // společné najetí myší / prstem: nejbližší bod podle x
  function chartHover(box, W, H, T, B, pts, text) {
    const svg = box.querySelector("svg"), tip = box.querySelector(".tip"), hov = box.querySelector("#hov"), cross = box.querySelector("#cross");
    const move = ev => {
      const rc = svg.getBoundingClientRect(), mx = (ev.clientX - rc.left) / rc.width * W;
      let bi = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - mx) < Math.abs(pts[bi][0] - mx)) bi = i; });
      const [px, py] = pts[bi];
      if (hov) { hov.setAttribute("cx", px); hov.setAttribute("cy", py); hov.style.display = ""; }
      cross.setAttribute("x1", px); cross.setAttribute("x2", px); cross.style.display = "";
      tip.textContent = text(bi); tip.style.display = "block"; tip.style.top = (py / H * rc.height) + "px";
      const tw = tip.offsetWidth / 2; tip.style.left = Math.max(tw, Math.min(rc.width - tw, px / W * rc.width)) + "px";
    };
    svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", () => { tip.style.display = "none"; if (hov) hov.style.display = "none"; cross.style.display = "none"; });
  }
  const sgn = d => (d > 0 ? "+" : d < 0 ? "−" : "±") + r1(Math.abs(d));
  function drawWeekBars(ws) {
    const box = $("#chart"), st = weekSteps(ws);
    const W = Math.max(280, Math.round(box.clientWidth || 600)), H = Math.round(Math.min(260, Math.max(180, W * 0.42))), L = 36, R = 12, T = 18, B = 28;
    const raw = Math.max(...st.map(x => Math.abs(x.d))), mx = raw <= 1 ? 1 : Math.ceil(raw);
    const Y = v => T + (mx - v) / (2 * mx) * (H - T - B), slot = (W - L - R) / st.length, bw = Math.min(34, slot * 0.6);
    let g = "";
    const tk = mx <= 1 ? 0.5 : mx <= 4 ? 1 : 2, ticks = []; for (let v = -mx; v <= mx + 1e-9; v += tk) ticks.push(Math.round(v * 10) / 10);
    for (const v of ticks) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"${v === 0 ? ' stroke-width="1.5" stroke="var(--muted)"' : ""}/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v > 0 ? "+" : v < 0 ? "−" : ""}${r1(Math.abs(v))}</text>`;
    const pts = st.map((x, i) => {
      const cx = L + slot * (i + .5), y0 = Y(0), y1 = Y(x.d), top = Math.min(y0, y1), h = Math.max(2, Math.abs(y1 - y0)), c = x.d > 0 ? "var(--warn)" : "var(--ok)";
      const rr = Math.min(4, h / 2);
      // zaoblený jen konec sloupce, u nuly rovně
      const path = x.d > 0 ? `M${cx - bw / 2},${y0} V${top + rr} Q${cx - bw / 2},${top} ${cx - bw / 2 + rr},${top} H${cx + bw / 2 - rr} Q${cx + bw / 2},${top} ${cx + bw / 2},${top + rr} V${y0} Z`
        : `M${cx - bw / 2},${y0} V${top + h - rr} Q${cx - bw / 2},${top + h} ${cx - bw / 2 + rr},${top + h} H${cx + bw / 2 - rr} Q${cx + bw / 2},${top + h} ${cx + bw / 2},${top + h - rr} V${y0} Z`;
      g += `<path d="${path}" fill="${c}"/>`;
      if (st.length <= 8 || i === st.length - 1) g += `<text x="${cx}" y="${x.d > 0 ? top - 5 : top + h + 13}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text)">${sgn(x.d)}</text>`;
      if (st.length <= 8 || i === 0 || i === st.length - 1) g += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--muted)">${fmtDM(x.t)}</text>`;
      return [cx, y1];
    });
    g += `<line id="cross" y1="${T}" y2="${H - B}" stroke="var(--muted)" stroke-width="1" style="display:none"/>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Změna váhy po týdnech">${g}<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg><div class="tip"></div>`;
    chartHover(box, W, H, T, B, pts, i => `Týden od ${fmtDM(st[i].t)}: ${sgn(st[i].d)} kg (${r1(st[i].kg)} kg)`);
  }
  function drawMeasures() {
    const box = $("#chart"), ms = [...S.measures].sort((a, b) => a.date.localeCompare(b.date));
    // od prvního měření (pas, boky a stehno mají jiné rozsahy, takže se porovnává úbytek)
    const ser = MEAS_SER.map(([k, l, c]) => { const f = ms.filter(m => m[k] != null); return { k, l, c, p: f.map(m => [tOf(m.date), m[k] - f[0][k]]) }; }).filter(x => x.p.length);
    const W = Math.max(280, Math.round(box.clientWidth || 600)), H = Math.round(Math.min(300, Math.max(190, W * 0.5))), L = 36, R = 82, T = 14, B = 28;
    const all = ser.flatMap(x => x.p), x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0]));
    const lo = Math.floor(Math.min(-1, ...all.map(p => p[1])) - 0.5), hi = Math.max(1, Math.ceil(Math.max(...all.map(p => p[1])) + 0.5));
    const X = t => L + (x1 === x0 ? .5 : (t - x0) / (x1 - x0)) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    const step = Math.max(1, Math.ceil((hi - lo) / 5));
    let g = "";
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}</text>`;
    g += `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--muted)" stroke-width="1.5"/>`;
    g += `<text x="${L}" y="${H - 8}" font-size="11" fill="var(--muted)">${fmtDate(ms[0].date)}</text><text x="${W - R}" y="${H - 8}" font-size="11" text-anchor="end" fill="var(--muted)">${fmtDate(ms[ms.length - 1].date)}</text>`;
    const labY = [];
    for (const x of ser) {
      const pts = x.p.map(p => [X(p[0]), Y(p[1])]);
      g += `<polyline fill="none" stroke="${x.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(p => p.join(",")).join(" ")}"/>`;
      g += pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${x.c}" stroke="var(--card)" stroke-width="2"/>`).join("");
      let ly = pts[pts.length - 1][1] + 4; while (labY.some(y => Math.abs(y - ly) < 13)) ly += 13; labY.push(ly);
      g += `<text x="${pts[pts.length - 1][0] + 8}" y="${ly}" font-size="11" fill="var(--text)">${x.l} ${sgn(x.p[x.p.length - 1][1])} cm</text>`;
    }
    g += `<line id="cross" y1="${T}" y2="${H - B}" stroke="var(--muted)" stroke-width="1" style="display:none"/>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Graf vývoje měr">${g}<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg><div class="tip"></div>`;
    const dates = ms.map(m => [X(tOf(m.date)), T + 10]);
    chartHover(box, W, H, T, B, dates, i => `${fmtDate(ms[i].date)}: ` + MEAS_SER.filter(([k]) => ms[i][k] != null).map(([k, l]) => `${l.toLowerCase()} ${r1(ms[i][k])}`).join(", ") + " cm");
  }
  function redrawChart() {
    drawHabits(); drawDemos();
    if (!$("#chart")) return;
    const ws = sortedWeights();
    chartMode === "t" ? drawWeekBars(ws) : chartMode === "m" ? drawMeasures() : drawChart(ws, num(S.profile.goal));
  }
  function drawChart(ws, goal) {
    const box = $("#chart");
    const W = Math.max(280, Math.round(box.clientWidth || 600)), H = Math.round(Math.min(300, Math.max(190, W * 0.5))), L = 36, R = 12, T = 16, B = 28;
    const P = progress(ws, goal);
    const xs = ws.map(w => tOf(w.date));
    const x0 = xs[0], x1 = xs[xs.length - 1];
    const plan = P.planPace ? [[x0, P.start], [x1, P.start - P.planPace * (x1 - x0) / DAY_MS / 7]] : null;
    const ref = P.next ? P.next.m : null;
    let lo = Math.min(...ws.map(w => w.kg)), hi = Math.max(...ws.map(w => w.kg));
    if (plan) lo = Math.min(lo, plan[1][1]);
    if (ref && ref >= lo - 6) lo = Math.min(lo, ref);
    lo = Math.floor(lo - 1); hi = Math.ceil(hi + 1);
    const X = t => L + (x1 === x0 ? 0.5 : (t - x0) / (x1 - x0)) * (W - L - R);
    const Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    const step = Math.max(1, Math.ceil((hi - lo) / 5));
    let g = `<defs><linearGradient id="fillg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--green-2)" stop-opacity=".22"/><stop offset="1" stop-color="var(--green-2)" stop-opacity="0"/></linearGradient></defs>`;
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step)
      g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}</text>`;
    if (ref && ref >= lo) g += `<line x1="${L}" x2="${W - R}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="2 4" stroke-linecap="round"/><text x="${W - R}" y="${Y(ref) - 6}" text-anchor="end" font-size="11" fill="var(--muted)">mezicíl ${r1(ref)} kg</text>`;
    if (plan) g += `<line x1="${X(plan[0][0])}" y1="${Y(plan[0][1])}" x2="${X(plan[1][0])}" y2="${Y(plan[1][1])}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 5"/>`;
    const pts = ws.map((w, i) => [X(xs[i]), Y(w.kg)]);
    g += `<text x="${L}" y="${H - 8}" font-size="11" fill="var(--muted)">${fmtDate(ws[0].date)}</text><text x="${W - R}" y="${H - 8}" font-size="11" text-anchor="end" fill="var(--muted)">${fmtDate(ws[ws.length - 1].date)}</text>`;
    const line = pts.map(p => p.join(",")).join(" ");
    g += `<polygon fill="url(#fillg)" points="${pts[0][0]},${H - B} ${line} ${pts[pts.length - 1][0]},${H - B}"/>`;
    g += `<polyline fill="none" stroke="var(--green-2)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${line}"/>`;
    g += pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 5 : 4}" fill="var(--green-2)" stroke="var(--card)" stroke-width="2"/>`).join("");
    g += `<line id="cross" y1="${T}" y2="${H - B}" stroke="var(--muted)" stroke-width="1" style="display:none"/><circle id="hov" r="7" fill="none" stroke="var(--text)" stroke-width="2" style="display:none"/>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Graf vývoje váhy">${g}<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg><div class="tip"></div>`;
    const svg = box.querySelector("svg"), tip = box.querySelector(".tip"), hov = box.querySelector("#hov"), cross = box.querySelector("#cross");
    const move = ev => {
      const rc = svg.getBoundingClientRect(), mx = (ev.clientX - rc.left) / rc.width * W;
      let bi = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - mx) < Math.abs(pts[bi][0] - mx)) bi = i; });
      const [px, py] = pts[bi];
      hov.setAttribute("cx", px); hov.setAttribute("cy", py); hov.style.display = "";
      cross.setAttribute("x1", px); cross.setAttribute("x2", px); cross.style.display = "";
      tip.style.display = "block"; tip.style.left = (px / W * rc.width) + "px"; tip.style.top = (py / H * rc.height) + "px";
      const prev = ws[bi - 1], d = prev ? ws[bi].kg - prev.kg : null;
      tip.textContent = `${fmtDate(ws[bi].date)}: ${r1(ws[bi].kg)} kg${d != null ? ` (${d > 0 ? "+" : d < 0 ? "−" : "±"}${r1(Math.abs(d))})` : ""}`;
    };
    svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", () => { tip.style.display = "none"; hov.style.display = "none"; cross.style.display = "none"; });
  }

  // ---------- dny s fitkem: víc bílkovin ----------
  const dayList = f => String(S.profile[f] || "").split(",").filter(x => x !== "").map(Number);
  const gymDayList = () => dayList("gymDays"), walkDayList = () => dayList("walkDays"), trainerDayList = () => dayList("trainerDays");
  const walkMin = (a, b = a) => S.walks.filter(w => w.date >= a && w.date <= b).reduce((s, w) => s + w.min, 0);
  let homeKey = "D";
  const trainSel = () => { const k = $("[data-gymsel].on").dataset.gymsel; return k === "D" ? homeKey : k; };
  const planName = p => p === "T" ? "S trenérem" : p === "D" ? "Doma" : isHome(p) ? `Doma: ${homePlan(p).name}` : "Trénink " + p;
  function isGymDay(w, d) {
    if (gymDayList().includes(d) || trainerDayList().includes(d)) return true;
    const t = dayDate(w, d); return t != null && S.workouts.some(x => isGymW(x) && x.date === iso(t));
  }
  const PROT_SRC = ["Skyr bílý", "Tvaroh netučný", "Tvaroh polotučný", "Cottage sýr", "Řecký jogurt 2 %"];
  function gymPlan(day) {
    const mi = day.meals.findIndex(m => /^Svačina 2/.test(m.meal)) >= 0 ? day.meals.findIndex(m => /^Svačina 2/.test(m.meal)) : day.meals.findIndex(m => /^Svačina/.test(m.meal));
    if (mi < 0) return null;
    const m = day.meals[mi], has = m.items.find(i => PROT_SRC.includes(i[0]));
    const milk = day.meals.some(x => /Snídaně|Svačina/.test(x.meal) && isMilk(x.items)); // druhý jogurt za den nepřidávat
    const food = has ? has[0] : milk ? "Krůtí šunka výběrová" : "Skyr bílý", g = has ? 100 : milk ? 80 : 150, f = FOOD[food];
    return { mi, m, food, g, kcal: f.kcal * g / 100, b: f.b * g / 100 };
  }
  function gymCard(day, key) {
    if (!isGymDay(S.week, S.day) || pauseOn(key)) return "";
    const G = gymPlan(day), done = S.gymAdd[key];
    return `<div class="card gymtip"><div class="row between"><div><b>🏋️ ${isToday(S.week, S.day) ? "Dnes je" : "Tenhle den je"} fitko</b>
      <div class="small muted">Po tréninku svaly potřebují bílkoviny. Pomůže to hubnout tuk, ne svaly.</div></div>
      ${done ? `<span class="pill ok">✓ Bílkoviny přidané</span>` : G ? `<button class="btn" data-gymadd>+ ${r0(G.g)} g ${esc(G.food.toLowerCase())} ke svačině</button>` : ""}</div>
      ${!done && G ? `<div class="small" style="margin-top:6px">Přidá to ${r0(G.b)} g bílkovin a ${r0(G.kcal)} kcal do jídla ${esc(G.m.meal.toLowerCase())} (${esc(G.m.dish)}). Trénink spálí víc, takže se to do dne v klidu vejde.</div>` : ""}
      ${fuelBox("gym", S.week, S.day)}</div>`;
  }

  // ---------- jídlo kolem pohybu: co sníst před fitkem, během a cvičením doma a co potom ----------
  const FUEL_KINDS = { gym: ["🏋️", "Fitko", "fitkem", "fitku"], run: ["🏃", "Běh", "během", "běhu"], home: ["🏠", "Cvičení doma", "cvičením doma", "cvičení doma"] };
  const FUEL_TIMES = { r: "Ráno", o: "Odpoledne", v: "Večer" };
  const fuelTime = k => FUEL_TIMES[S.fuel[k]] ? S.fuel[k] : k === "gym" ? "r" : "o";
  // [kdy, co, 1 = až potom]
  function fuelSteps(k, w, d) {
    const day = week(w).days[d], t = dayDate(w, d), prev = d ? week(w).days[d - 1] : t != null ? planDay(addDays(t, -1)) : null;
    const dish = (x, re) => { const m = x && x.meals.filter(q => re.test(q.meal)).pop(); return m ? `<b>${esc(m.dish)}</b>` : "jídlo podle plánu"; }, run = k === "run", time = fuelTime(k);
    const drink = run ? "Do půl hodiny běhu pít nemusíš. V horku si vezmi vodu s sebou." : "Voda po doušcích, mezi sériemi.";
    if (time === "r") return [["Večer předem", `${dish(prev, /Večeře/)}, normální porce. Energii na ráno máš z ní.`], ["Po probuzení", `Sklenice vody. ${run ? "Krátký běh zvládneš i bez jídla." : "Jíst nemusíš, s plným žaludkem se cvičí špatně."} Když ti bývá slabo, dej si 20–30 minut předem půl banánu nebo suchar.`], ["Při tom", drink], ["Potom", `Snídaně: ${dish(day, /Snídaně/)}. Nejlíp do dvou hodin, nachystej si ji už večer.`, 1]];
    if (time === "o") return [["2–3 hodiny předem", `Oběd: ${dish(day, /Oběd/)}.`], ["Asi hodinu předem", `Svačina: ${dish(day, /^Svačina/)}. ${run ? "Když ti při běhu těžkne žaludek, sněz jen půlku a zbytek po běhu." : "Když na ni nemáš chuť, nech si ji na potom."}`], ["Při tom", drink], ["Potom", `Večeře: ${dish(day, /Večeře/)}. Nejlíp do dvou hodin.`, 1]];
    return [["Asi 2 hodiny předem", `Svačina: ${dish(day, /^Svačina/)}. Oběd i svačinu sněz normálně, ať nejdeš hladová.`], ["Při tom", drink], ["Potom", `Večeře: ${dish(day, /Večeře/)}. Sněz ji až po ${FUEL_KINDS[k][3]}, i když je později. Nevynechávej ji.`, 1]];
  }
  const fuelList = l => `<ul class="fuel">${l.map(([a, b, z]) => `<li${z ? ' class="after"' : ""}><b>${a}:</b> ${b}</li>`).join("")}</ul>`;
  const fuelBox = (k, w, d) => `<details class="howto small fuelbox" open><summary>🍽️ Co jíst před ${FUEL_KINDS[k][2]} a potom</summary>${fuelList(fuelSteps(k, w, d))}<p>Počítám s tím, že to bude <b>${FUEL_TIMES[fuelTime(k)].toLowerCase()}</b>. Když se ti zamotá hlava, přestaň, sedni si a napij se.</p><button type="button" class="chip" data-fuel>Změnit čas a ukázat celý týden</button></details>`;
  const fuelKinds = (w, d) => [isGymDay(w, d) && "gym", runsNow() && (runDays() || []).includes(d) && "run", dayList("homeDays").includes(d) && "home"].filter(Boolean);
  // Karta v jídelníčku pro dny s během nebo cvičením doma, fitko má svoji
  function fuelCard(key) { return pauseOn(key) ? "" : fuelKinds(S.week, S.day).filter(k => k !== "gym").map(k => `<div class="card gymtip"><b>${FUEL_KINDS[k][0]} ${isToday(S.week, S.day) ? "Dnes" : "Tenhle den"}: ${FUEL_KINDS[k][1].toLowerCase()}</b>${fuelBox(k, S.week, S.day)}</div>`).join(""); }
  const FUEL_RULES = ["Kalorie za cvičení nedojídej. Hodinky a stroje je často přehánějí.", "Po tréninku stačí normální jídlo s bílkovinami, prášek ani speciální tyčinky nepotřebuješ.", "Těsně před během vynech smažené, luštěniny a velkou porci syrové zeleniny. Těžknou v žaludku.", "Před krátkou procházkou nebo chůzí na pásu nemusíš řešit nic. Po jídle je naopak chůze příjemná.", "Kafe klidně, jen ne místo vody.", "Bereš léky na cukrovku nebo na tlak? Zeptej se lékaře, jestli můžeš cvičit nalačno."];
  function fuelWeek() {
    const rows = week(S.week).days.map((x, d) => [d, fuelKinds(S.week, d)]).filter(([, l]) => l.length), ex = (runDays() || [])[0];
    return `${rows.length ? rows.map(([d, l]) => l.map(k => `<div class="fuelday"><h3 class="pickh">${DAY_SHORT[d]} · ${FUEL_KINDS[k][0]} ${FUEL_KINDS[k][1]}, ${FUEL_TIMES[fuelTime(k)].toLowerCase()}</h3>${fuelList(fuelSteps(k, S.week, d))}</div>`).join("")).join("") : `<p>V Profilu zatím nemáš vybrané dny na cvičení.</p>`}
      ${!runsNow() && ex != null ? `<div class="fuelday" id="fuelRun"><h3 class="pickh">🏃 Až začneš běhat, ${FUEL_TIMES[fuelTime("run")].toLowerCase()}</h3><p class="small">Ukázka na jídlech z tohohle týdne (${DAY_SHORT[ex]}).</p>${fuelList(fuelSteps("run", S.week, ex))}</div>` : ""}
      <h3 class="pickh">Na co myslet</h3><ul class="small">${FUEL_RULES.map(x => `<li>${x}</li>`).join("")}</ul>`;
  }
  function showFuel() {
    $("#modalBody").innerHTML = `<div id="fuel"><h2 tabindex="-1">🍽️ Jídlo kolem pohybu</h2><p class="small">${esc(week(S.week).name)}. Nic nevař navíc, jen si jídla z plánu dobře načasuj.</p>
      ${Object.entries(FUEL_KINDS).map(([k, v]) => `<div class="fueltime" role="group" aria-label="${v[1]}: kdy"><b class="small">${v[0]} ${v[1]}</b><div>${Object.entries(FUEL_TIMES).map(([t, n]) => `<button type="button" class="chip${fuelTime(k) === t ? " on" : ""}" data-fueltime="${k}.${t}" aria-pressed="${fuelTime(k) === t}">${n}</button>`).join("")}</div></div>`).join("")}
      ${fuelWeek()}<button type="button" class="btn sec wide" data-fuelprint>🖨️ Vytisknout</button></div>`;
    if (!$("#modal").open) $("#modal").showModal();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-fuel], [data-fueltime], [data-fuelprint]"); if (!b) return;
    if (b.dataset.fuel != null) { showFuel(); $("#modal").scrollTop = 0; return $("#fuel h2").focus({ preventScroll: true }); }
    if (b.dataset.fuelprint != null) return printHTML(sheet(`<h1>🍽️ Jídlo kolem pohybu</h1><div class="cp-n">${esc(week(S.week).name)}</div>${fuelWeek()}`));
    const [k, t] = b.dataset.fueltime.split("."); S.fuel = Object.assign({}, S.fuel, { [k]: t, at: Date.now() }); save(); render(); showFuel(); $(`[data-fueltime="${k}.${t}"]`).focus({ preventScroll: true });
  });

  // ---------- než začneš: příprava před Týdnem 1, zmizí po prvním dni nebo když je vše hotové ----------
  function startCard() {
    const P = planInfo(); if (!P || P.since > 0) return "";
    const T = targets(), names = Object.keys(firstList(0)), got = S.shop[0] || {}, left = names.filter(n => !got[n]).length, from = iso(addDays(P.start, -3));
    const steps = [
      [!!T, "Vyplnit Profil", "Výška, věk, váha a cílová váha.", `<button class="btn sec" data-go="profile">Vyplnit</button>`],
      [!!T && S.fitKcal > 0 && Math.abs(S.fitKcal - T.kcal) <= 60, "Přizpůsobit porce", T ? `Gramy v jídelníčku podle cíle ${r0(T.kcal)} kcal.` : "Půjde to, až bude vyplněný Profil.", T ? `<button class="btn sec" data-scale>Přizpůsobit</button>` : ""],
      [!left, "Nakoupit na Týden 1", left ? `Zbývá ${left} ${plural(left, "potravina", "potraviny", "potravin")}. Koření a čtvrteční dokup jsou v nákupu zvlášť.` : "Všechno je odškrtnuté.", `<button class="btn sec" data-startshop>Otevřít nákup</button>`],
      [S.weights.some(w => w.date >= from), "První vážení", `V den startu ${fmtDM(P.start)} ráno nalačno.`, `<button class="btn sec" data-go="weight">Zapsat</button>`]
    ];
    if (!steps[3][0] && weighBanner()) steps.pop(); // zapsat váhu jde rovnou v kartě vážení
    const done = steps.filter(x => x[0]).length; if (done === steps.length) return "";
    const n = -P.since;
    return `<div class="card no-print" id="startCard"><div class="row between"><h2 style="margin:0">${n ? `Začínáš za ${n} ${plural(n, "den", "dny", "dní")}` : "Dnes začínáš 🎉"}</h2><span class="small muted">hotovo ${done} z ${steps.length}</span></div>
      <ul class="startlist">${steps.map(([ok, t, d, b]) => `<li class="${ok ? "done" : ""}"><span class="sc" aria-hidden="true">${ok ? "✓" : ""}</span><div><b>${t}</b>${ok ? `<span class="sr-only"> (hotovo)</span>` : `<div class="small muted">${d}</div>`}</div>${ok ? "" : b}</li>`).join("")}</ul></div>`;
  }

  // ---------- připomínka vážení ----------
  function weighDayNum() {
    if (S.profile.weighDay !== "" && S.profile.weighDay != null) return +S.profile.weighDay;
    const P = planInfo(), ws = sortedWeights().filter(w => !P || tOf(w.date) >= P.start - 3 * DAY_MS); return ws.length ? (new Date(tOf(ws[ws.length - 1].date)).getDay() + 6) % 7 : 0;
  }
  function weighBanner() {
    const P = planInfo(); if (P && P.since < 0) return ""; // před startem se neváží, první vážení hlídá karta Než začneš
    const today = todayISO(), ws = sortedWeights(), last = ws[ws.length - 1];
    if ((last && last.date === today) || S.weighSkip === today || pauseOn(today)) return "";
    const wd = (new Date(tOf(today)).getDay() + 6) % 7, ago = last ? Math.round((tOf(today) - tOf(last.date)) / DAY_MS) : null;
    const isDay = wd === weighDayNum(), late = ago != null && ago >= 8;
    if (!isDay && !late) return "";
    return `<div class="card notice weigh"><span>⚖️ ${isDay ? "Dnes je den vážení." : `Naposledy ses vážila před ${ago} dny.`} Ráno nalačno, po záchodě.${last ? ` Minule ${r1(last.kg)} kg.` : ""}</span>
      <form id="qwform" class="row"><input class="inp" type="number" id="qwkg" step="0.1" min="30" max="300" placeholder="kg" inputmode="decimal" required style="width:90px"><button class="btn">Zapsat</button><button class="btn sec" type="button" data-wskip>Dnes ne</button></form></div>`;
  }

  // ---------- jím venku: co si dát a rovnou to zapsat ----------
  // OUT = kam jdu (i) a kam se to zapíše (to: číslo jídla, nebo "x" = navíc)
  let OUT = { i: 0, to: "x" };
  const outFree = mi => { const k = dayKey(S.week, S.day); return !(S.eaten[k] || {})[mi] && !(S.ate[k] || {})[mi]; };
  function openOut(mi) {
    const slots = week(S.week).days[S.day].meals.map((m, k) => k).filter(k => outFree(k) && /^(Oběd|Večeře)/.test(week(S.week).days[S.day].meals[k].meal));
    OUT = { i: OUT.i, to: mi != null ? mi : slots.length ? slots[0] : "x" }; showOut();
  }
  function showOut(focus) {
    const o = window.EATOUT[OUT.i], day = week(S.week).days[S.day], m = OUT.to === "x" ? null : day.meals[OUT.to], K = m ? nutr(m.items).kcal : 0;
    const to = day.meals.map((x, k) => [k, x.meal]).filter(([k, n]) => outFree(k) && /^(Oběd|Večeře)/.test(n)).concat([["x", "Navíc"]]);
    const cmp = kcal => !m ? "Zapíše se jako jídlo navíc." : Math.abs(kcal - K) <= 50 ? "Vyjde to stejně jako plánované jídlo." : `Celá porce má asi o ${r0(Math.abs(kcal - K))} kcal ${kcal > K ? "víc" : "míň"} než plánované jídlo.`;
    const group = (ok, t) => { const l = o.d.map((d, k) => [d, k]).filter(([d]) => d[3] === ok); return l.length ? `<h3 class="pickh">${t}</h3>${l.map(([[n, kcal, b, , tip], k]) => `<details class="card rescue"><summary><b>${esc(n)}</b><span class="small muted">asi ${r0(kcal)} kcal · ${b} g bílkovin</span></summary>
        <p class="small">💡 ${esc(tip)}</p><p class="small muted">${cmp(kcal)}</p>
        <div class="outb"><button type="button" class="btn" data-outd="${k}">Zapsat celé</button><button type="button" class="btn sec" data-outd="${k}" data-half="1">Zapsat půlku</button></div></details>`).join("")}` : ""; };
    const list = (c, t, l) => l ? `<div class="${c}"><b>${t}</b><ul>${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
    $("#modalBody").innerHTML = `<div id="out"><h2 tabindex="-1">🍴 Jím venku</h2>
      <div class="outtabs" role="group" aria-label="Kam jdeš">${window.EATOUT.map((x, k) => `<button class="chip${k === OUT.i ? " on" : ""}" type="button" data-outi="${k}" aria-pressed="${k === OUT.i}">${x.icon} ${esc(x.name)}</button>`).join("")}</div>
      <div class="small muted">${isToday(S.week, S.day) ? "Dnes" : esc(day.day)} zapsat jako:</div>
      <div class="outtabs" role="group" aria-label="Zapsat jako">${to.map(([k, n]) => `<button class="chip${k === OUT.to ? " on" : ""}" type="button" data-outto="${k}" aria-pressed="${k === OUT.to}">${esc(n)}</button>`).join("")}</div>
      <p class="small"><b>💡 Tip:</b> ${esc(o.tip)}</p>
      ${group(2, "👍 Dobrá volba")}${group(1, "👌 Jde to")}${group(0, "🍴 Radši půlku")}
      ${o.good ? `<details class="card rescue outcard"><summary><b>Další rady a na co pozor</b></summary>${list("outgood", "👍 Dobrá volba", o.good)}${list("outbad", "⚠️ Pozor na", o.avoid)}</details>` : ""}
      <button class="btn sec wide" type="button" data-outlog>📝 Není to tu, zapíšu ručně</button>
      <p class="small muted">Kalorie jsou hrubý odhad na běžnou porci, každý podnik vaří jinak. Uvařené jídlo z plánu dej do lednice a sněz ho do dvou dnů od uvaření. Když se den nepovede, nic nedoháněj hladověním, zítra jeď normálně podle plánu.</p></div>`;
    if (!$("#modal").open) $("#modal").showModal(); if (!focus) $("#modal").scrollTop = 0; $(focus || "#out h2").focus({ preventScroll: true });
  }
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-outi], [data-outto], [data-outd], [data-outlog]"); if (!b) return; const d = b.dataset;
    if (d.outi != null) { OUT.i = +d.outi; return showOut(`[data-outi="${d.outi}"]`); }
    if (d.outto != null) { OUT.to = d.outto === "x" ? "x" : +d.outto; return showOut(`[data-outto="${d.outto}"]`); }
    const to = OUT.to, key = dayKey(S.week, S.day); $("#modal").close();
    if (d.outlog != null) return openAlt(to);
    const [n, kcal, prot] = window.EATOUT[OUT.i].d[+d.outd], f = d.half ? .5 : 1;
    const entry = { name: n + (d.half ? " (půlka)" : ""), items: [], kcal: Math.round(kcal * f), b: Math.round(prot * f) };
    withUndo(to === "x" ? "Zapsáno" : "Zapsáno, jídlo je odškrtnuté", () => {
      const o = S.ate[key] = S.ate[key] || {};
      if (to === "x") (o.x = o.x || []).push(entry); else { o[to] = entry; (S.eaten[key] = S.eaten[key] || {})[to] = true; }
    });
  });

  // ---------- pauza ----------
  const pauseSpan = p => p.to === p.from ? fmtDM(tOf(p.from)) : `${fmtDM(tOf(p.from))} – ${p.to ? fmtDM(tOf(p.to)) : "zatím bez konce"}`;
  function pauseBanner() {
    const p = pauseOn(todayISO()); if (!p) return "";
    const back = p.to ? addDays(tOf(p.to), 1) : null, A = back && planAt(back);
    return `<div class="card notice" id="pauseBanner"><span>⏸️ <b>Plán má pauzu</b> (${pauseSpan(p)}). Nic se nepočítá jako nesplněné.${A ? ` Pokračuješ ${fmtDM(back)}: ${esc(week(A.w, A.mon).name)}, ${DAY_NAMES[A.d].toLowerCase()}.` : ""}</span>
      <button class="btn" data-resume>▶ Pokračovat dnes</button><button class="btn sec" data-pause>Upravit</button></div>`;
  }
  function showPause(msg) {
    const list = [...S.pauses].sort((a, b) => b.from.localeCompare(a.from)).slice(0, 6), P = planInfo(), min = iso(P.start), today = todayISO();
    $("#modalBody").innerHTML = `<h2>⏸️ Pauza plánu</h2>
      <p class="small">Na nemoc, dovolenou nebo když to prostě nejde. Dny pauzy se nepočítají jako nesplněné, nepřeruší ti řadu a nenakupuje se na ně.</p>
      <form id="pauseForm" novalidate><div class="pform">
        <label for="pzFrom">Od</label><input class="inp" type="date" id="pzFrom" min="${min}" max="${DATE_MAX}" value="${today < min ? min : today}" required>
        <label for="pzTo">Do (včetně)</label><input class="inp" type="date" id="pzTo" min="${min}" max="${DATE_MAX}">
      </div>
      <p class="small muted">Nevíš, jak dlouho to bude? Nech „Do“ prázdné a pak klepni na Pokračovat dnes.</p>
      <p class="small err" id="pzMsg" role="alert">${msg || ""}</p>
      <button class="btn wide">Uložit pauzu</button></form>
      ${list.length ? `<h3>Moje pauzy</h3><ul class="pauses">${list.map(p => `<li><span>${pauseSpan(p)}</span><button class="btn sec" type="button" data-pzdel="${esc(p.id)}" aria-label="Zrušit pauzu ${pauseSpan(p)}">Zrušit</button></li>`).join("")}</ul>` : ""}
      <p class="small muted">Když pauza zabere v týdnu 4 a víc dní, celý týden si po ní zopakuješ. Po kratší pauze jede jídelníček dál podle kalendáře.</p>`;
    if (!$("#modal").open) $("#modal").showModal();
  }
  function addPause() {
    const from = $("#pzFrom").value, to = $("#pzTo").value, err = m => { $("#pzMsg").textContent = m; };
    if (!okDate(from) || $("#pzTo").validity.badInput || (to && !okDate(to))) return err("Zadej celé datum.");
    if (to && to < from) return err("Konec pauzy je dřív než začátek.");
    if (!to && from > todayISO()) return err("U pauzy dopředu vyplň i konec.");
    if (S.pauses.some(p => p.from <= (to || "9999") && from <= (p.to || "9999"))) return err("V tomhle termínu už pauzu máš. Nejdřív ji zruš.");
    $("#modal").close();
    withUndo("Pauza je uložená.", () => { S.pauses = S.pauses.concat({ id: Date.now().toString(36), from, to, at: Date.now() }); goToday(); });
  }
  // Pokračovat dnes: pauza skončí včera. Když začala dnes, zruší se celá.
  function endPause() {
    const p = pauseOn(todayISO()); if (!p) return;
    const to = iso(addDays(tOf(todayISO()), -1));
    withUndo("Pauza skončila, jede se dál. 💪", () => {
      if (to < p.from) { tomb(zKey(p)); S.pauses = S.pauses.filter(x => x !== p); }
      else S.pauses = S.pauses.map(x => x === p ? Object.assign({}, p, { to, at: Date.now() }) : x);
      goToday();
    });
  }
  $("#modal").addEventListener("submit", e => { if (e.target.id === "pauseForm") { e.preventDefault(); addPause(); } });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-pzdel]"); if (!b) return;
    const p = S.pauses.find(x => x.id === b.dataset.pzdel); if (!p) return;
    $("#modal").close();
    withUndo("Pauza je zrušená.", () => { tomb(zKey(p)); S.pauses = S.pauses.filter(x => x !== p); goToday(); });
  });

  // ---------- týden v kostce ----------
  function planDay(t) { const A = planAt(t); return A && week(A.w, A.mon).days[A.d]; }
  const defaultSumMonday = () => { const t = tOf(todayISO()), m = mondayOf(t); return new Date(t).getDay() === 0 ? m : m - 7 * DAY_MS; };
  // Hodnotí se až od prvního dne plánu
  const firstSumMonday = () => { const P = planInfo(); return P ? mondayOf(P.start) : 0; };
  const shownSumMonday = () => Math.max(sumMon == null ? defaultSumMonday() : sumMon, firstSumMonday());
  const beforePlan = () => { const P = planInfo(); return !!P && P.since < 0; };
  let sumMon = null;
  function weekSummary(mon) {
    const today = tOf(todayISO()), end = mon + 6 * DAY_MS, upto = Math.min(end, today), a = iso(mon), b = iso(end);
    let days = 0, meals = 0, planned = 0, full = 0, over = 0, water = 0, alts = 0, off = 0;
    for (let t = mon; t <= upto; t += DAY_MS) {
      if (pauseOn(iso(t))) { off++; continue; }
      const d = planDay(t); if (!d) continue;
      days++; water += S.water[iso(t)] || 0;
      const k = iso(t), DE = dayEaten(k, d);
      planned += d.meals.length; meals += DE.n; if (DE.n >= d.meals.length) full++; over += DE.over;
      const al = S.ate[k] || {}; alts += Object.keys(al).filter(x => x !== "x").length + (al.x || []).length;
    }
    const ws = sortedWeights(), inW = ws.filter(w => w.date >= a && w.date <= b), before = ws.filter(w => w.date < a);
    const wNow = inW.length ? inW[inW.length - 1] : null, pre = wNow ? ws.filter(w => w.date < wNow.date) : before, wPrev = pre.length ? pre[pre.length - 1] : null;
    const gyms = S.workouts.filter(w => isGymW(w) && w.date >= a && w.date <= b).length;
    const ms = [...S.measures].sort((x, y) => x.date.localeCompare(y.date)).filter(m => m.pas != null);
    const pasNow = ms.filter(m => m.date >= a && m.date <= b).pop(), pasPrev = ms.filter(m => m.date < a).pop();
    const walked = walkMin(a, b);
    return { mon, end, walked, off, days, meals, planned, full, over, water: days ? water / days : 0, alts, wNow, wPrev, gyms, pasNow, pasPrev, done: upto >= end };
  }
  function summaryHTML(mon) {
    const W = weekSummary(mon), tips = [], good = [], ch = chalOf(mon), nl = notesIn(iso(mon), iso(W.end)).reverse();
    const dW = W.wNow && W.wPrev ? W.wNow.kg - W.wPrev.kg : null;
    if (dW != null && dW < 0) good.push(`zhubla jsi ${r1(-dW)} kg`);
    if (W.full >= 5) good.push(`${W.full} ${plural(W.full, "den", "dny", "dní")} přesně podle plánu`);
    if (W.gyms >= 2) good.push("oba tréninky splněné");
    if (W.water >= 7) good.push("piješ dost vody");
    if (!W.wNow && !W.off) tips.push("Zvaž se jednou týdně, ideálně ve stejný den ráno.");
    else if (dW != null && dW >= 0 && !W.off) tips.push(waterWhy(W.wNow.date) ? `Váha tenhle týden nespadla. ${waterWhy(W.wNow.date)}, takže to může být jen voda. Nic neměň a počkej na další vážení.` : "Váha tenhle týden nespadla. To se stává (voda, cyklus, sůl). Když to vydrží 2 týdny, zkontroluj jídla navíc a porce.");
    if (W.done && W.planned && W.meals / W.planned < 0.7) tips.push("Odškrtávej si jídla, i když se nepovedou. Pak víš, kde to drhne.");
    if (W.over > 700) tips.push(`Jídla navíc a změny daly dohromady asi +${r0(W.over)} kcal. Zkus si připravit svačinu dopředu, ať nesáhneš po sladkém.`);
    if (W.done && W.gyms < 2 && !W.off) tips.push(`Fitko: ${W.gyms} z 2 tréninků. ${gymDayList().length || trainerDayList().length ? "Příští týden zase " + [...new Set(gymDayList().concat(trainerDayList()))].sort().map(i => DAY_SHORT[i]).join(" a ") + "." : "Naplánuj si pevné dny, třeba úterý a čtvrtek."}`);
    const wg = walkGoal(mon);
    if (W.walked >= wg) good.push("cíl chůze splněný");
    else if (W.done && !W.off) tips.push(`Chůze: ${W.walked} z ${wg} minut. Stačí přidat ${Math.ceil((wg - W.walked) / 5)} minut v pracovní den.`);
    if (W.done && W.days && W.water < 6) tips.push(`Vody v průměru ${r1(W.water)} ${W.water >= 1 && W.water < 5 || r1(W.water).includes(",") ? "sklenice" : "sklenic"} denně. Zkus mít láhev pořád na stole.`);
    if (W.off) tips.push(`⏸️ Pauza: ${W.off} ${plural(W.off, "den", "dny", "dní")}. Tyhle dny se nehodnotí.`);
    if (!tips.length) tips.push(W.done ? "Jen tak dál, tenhle týden byl skvělý! 💪" : "Týden ještě běží, zhodnotím ho v neděli.");
    const st = (v, l, cls) => `<div class="stat"><div class="v ${cls || ""}">${v}</div><div class="l">${l}</div></div>`;
    return `<div class="row between"><button class="icon-btn" data-sumnav="-1" aria-label="Předchozí týden"${W.mon <= firstSumMonday() ? " disabled" : ""}>‹</button>
        <b>${fmtDM(W.mon)}–${fmtDM(W.end)}${W.done ? "" : " (probíhá)"}</b>
        <button class="icon-btn" data-sumnav="1" aria-label="Další týden"${W.end >= tOf(todayISO()) ? " disabled" : ""}>›</button></div>
      <div class="stats">
        ${st(dW != null ? (dW < 0 ? "−" : dW > 0 ? "+" : "±") + r1(Math.abs(dW)) + " kg" : W.wNow ? r1(W.wNow.kg) + " kg" : "–", dW != null ? "váha za týden" : "vážení", dW != null && dW < 0 ? "good" : "")}
        ${st(W.planned ? r0(pct(W.meals, W.planned)) + " %" : "–", "jídel podle plánu")}
        ${st(`${W.full}/${W.days}`, "dní celých")}
        ${st(`${W.gyms}/2`, "tréninky", W.gyms >= 2 ? "good" : "")}
        ${W.walked ? st(W.walked, "minut chození") : ""}
        ${st(r1(W.water), "sklenic vody denně")}
        ${W.pasNow && W.pasPrev ? st((W.pasNow.pas - W.pasPrev.pas <= 0 ? "−" : "+") + r1(Math.abs(W.pasNow.pas - W.pasPrev.pas)) + " cm", "pas", W.pasNow.pas < W.pasPrev.pas ? "good" : "") : ""}
      </div>
      ${good.length ? `<p class="small"><b>Povedlo se:</b> ${good.join(", ")}. 🎉</p>` : ""}
      <ul class="tips small">${tips.map(t => `<li>${t}</li>`).join("")}</ul>
      ${ch ? `<p class="small" id="sumChal"><b>🏆 Výzva:</b> ${ch.c.i} ${esc(ch.c.name)}, ${ch.d.length} z ${ch.c.n}${ch.d.length >= ch.c.n ? " 🎉" : ""}</p>` : ""}
      ${nl.length ? `<div class="small" id="sumNotes"><b>📝 Poznámky:</b><ul class="tips">${nl.map(x => `<li>${esc(x.t)} <span class="muted">(${fmtDM(tOf(x.date))})</span></li>`).join("")}</ul></div>` : ""}`;
  }
  function summaryCard() {
    if (!planInfo()) return "";
    if (beforePlan()) return `<div class="card" id="sumcard"><h2>Týden v kostce</h2><p class="small muted">Hodnotit začnu od ${fmtDM(planInfo().start)}, až začne Týden 1.</p></div>`;
    const mon = shownSumMonday();
    return `<div class="card" id="sumcard"><h2>Týden v kostce</h2>${summaryHTML(mon)}</div>`;
  }
  function summaryBanner() {
    const P = planInfo(); if (!P) return "";
    const today = tOf(todayISO()), wd = new Date(today).getDay(); if (wd !== 0 && wd !== 1) return "";
    const mon = defaultSumMonday(); if (S.sumSeen === iso(mon) || mon < P.start || [0, 1, 2, 3, 4, 5, 6].every(i => pauseOn(iso(mon + i * DAY_MS)))) return "";
    return `<div class="card notice small"><span>📊 Shrnutí týdne ${fmtDM(mon)}–${fmtDM(mon + 6 * DAY_MS)} je hotové.</span><button class="btn" data-sumshow>Ukázat</button><button class="btn sec" data-sumhide>Skrýt</button></div>`;
  }

  // ---------- cyklus u váhy ----------
  // S.cycle = [{date}] = první dny menstruace. Slouží jen k vysvětlení váhy, plodné dny se nepočítají.
  const CYC = { before: 5, after: 3, near: 3, min: 15, def: 28 };
  const dayGap = (a, b) => Math.round((tOf(b) - tOf(a)) / DAY_MS);
  // Dva zápisy těsně po sobě (třeba z mobilu a z počítače) jsou jeden začátek
  const cycleStarts = () => S.cycle.map(c => c.date).sort().reduce((l, d) => (l.length && dayGap(l[l.length - 1], d) < CYC.min ? l : l.concat(d)), []);
  function cycleLen(l = cycleStarts()) {
    const g = l.slice(1).map((d, i) => dayGap(l[i], d)).filter(x => x >= 20 && x <= 45).slice(-6).sort((a, b) => a - b);
    return g.length ? g[Math.floor(g.length / 2)] : CYC.def;
  }
  // Kdy tělo často drží vodu: pár dní před menstruací ("before") a na jejím začátku ("start")
  function waterDay(date) {
    const l = cycleStarts(); if (!l.length) return "";
    const cur = l.filter(d => d <= date).pop(), next = l.find(d => d > date) || iso(addDays(tOf(l[l.length - 1]), cycleLen(l)));
    if (cur && dayGap(cur, date) <= CYC.after) return "start";
    const left = dayGap(date, next); // odhad platí ještě 3 dny po termínu, pak už se nehádá
    return left <= CYC.before && left >= -3 ? "before" : "";
  }
  const waterWhy = date => ({ start: "Vážila ses na začátku menstruace", before: "Vážila ses krátce před menstruací" })[waterDay(date)] || "";
  // Poslední vážení proti vážení ve stejné části minulého cyklu
  function cycleCompare() {
    const l = cycleStarts(), ws = sortedWeights(), w = ws[ws.length - 1]; if (!w) return null;
    const i = l.filter(d => d <= w.date).length - 1; if (i < 1 || dayGap(l[i], w.date) > 45) return null;
    const goal = iso(addDays(tOf(l[i - 1]), dayGap(l[i], w.date)));
    const old = ws.filter(x => x.date < l[i] && Math.abs(dayGap(x.date, goal)) <= CYC.near).sort((a, b) => Math.abs(dayGap(a.date, goal)) - Math.abs(dayGap(b.date, goal)))[0];
    return old ? { old, now: w, d: w.kg - old.kg } : null;
  }
  // Uklidnění u posledního vážení, když váha stoupla
  function waterNote() {
    const ws = sortedWeights(), w = ws[ws.length - 1], p = ws[ws.length - 2]; if (!w || !p || w.kg <= p.kg || !waterWhy(w.date)) return "";
    return `<div class="card notice small" id="waterNote"><span>🌸 Váha je o ${r1(w.kg - p.kg)} kg výš. ${waterWhy(w.date)}, takže to může být jen voda. Nic neměň a počkej na další vážení.</span></div>`;
  }
  let cycOpen = false;
  function cycleCard() {
    const l = cycleStarts(), last = l[l.length - 1], today = todayISO(), ago = last ? dayGap(last, today) : 0, len = cycleLen(l), C = cycleCompare();
    const exp = last ? addDays(tOf(last), len) : 0;
    return `<details class="card" id="cycle"${cycOpen ? " open" : ""}><summary><b>🌸 Cyklus u váhy</b>${last && ago <= len + 3 ? `<span class="small muted"> · ${ago + 1}. den</span>` : ""}</summary>
      <p class="small">Před menstruací a na jejím začátku tělo často drží vodu a váha na pár dní stoupne. Zapiš si první den a appka ti to u vážení připomene.</p>
      <form id="cycForm" class="row" novalidate><input class="inp" type="date" id="cycDate" min="${DATE_MIN}" max="${today}" value="${today}" aria-label="První den menstruace" style="width:auto;text-align:left"><button class="btn">Zapsat první den</button></form>
      <p class="small err" id="cycMsg" role="alert"></p>
      ${C ? `<div class="advice small"><b>Stejná část minulého cyklu:</b> ${fmtDM(tOf(C.old.date))} ${r1(C.old.kg)} kg, ${fmtDM(tOf(C.now.date))} ${r1(C.now.kg)} kg. To je ${C.d < 0 ? `<b>o ${r1(-C.d)} kg míň</b> 🎉` : C.d > 0 ? `o ${r1(C.d)} kg víc` : "stejně"}. Tohle srovnání bývá férovější než týden po týdnu.</div>` : ""}
      ${last ? ago > 90 ? `<p class="small"><b>Od posledního zápisu uplynuly víc než 3 měsíce.</b> Jestli jsi jen zapomněla, doplň datum. Jestli menstruace opravdu vynechala, zajdi ke gynekologovi.</p>`
        : ago > len + 7 ? `<p class="small">Poslední zápis je z ${fmtDM(tOf(last))} Jestli už začal další cyklus, doplň datum.</p>`
        : `<p class="small">Další čekej zhruba kolem <b>${fmtDM(exp)}</b> ${l.length > 1 ? `Počítám s ${len} dny.` : `Zatím počítám s ${CYC.def} dny, po dalším zápisu to upřesním.`} Váha může být výš asi od ${fmtDM(addDays(exp, -CYC.before))}</p>` : ""}
      ${S.cycle.length ? `<ul class="pauses">${[...S.cycle].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map(c => `<li><span>${fmtDate(c.date)}</span><button class="icon-btn" type="button" data-cycdel="${c.date}" aria-label="Smazat ${fmtDate(c.date)}">✕</button></li>`).join("")}</ul>` : ""}
      <p class="small muted">Je to jen odhad kvůli váze, ne kalendář plodných dnů ani ochrana před otěhotněním. Datum se ukládá k tvým ostatním údajům, na web se neposílá.</p></details>`;
  }
  document.addEventListener("toggle", e => { if (e.target.id === "cycle") cycOpen = e.target.open; }, true);
  function addCycle() {
    const date = $("#cycDate").value, err = m => { $("#cycMsg").textContent = m; };
    if (!okDate(date) || date > todayISO()) return err("Zadej datum, které už bylo.");
    const near = S.cycle.find(c => Math.abs(dayGap(c.date, date)) < CYC.min);
    if (near) return err(`${fmtDate(near.date)} už máš zapsané. Jestli je datum špatně, nejdřív ho smaž.`);
    cycOpen = true; withUndo("Zapsáno 🌸", () => { S.cycle = S.cycle.concat({ date }); });
  }

  // ---------- měsíc v kostce ----------
  const monthStart = (t, n = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + n, 1, 12).getTime(); };
  let sumMonth = null;
  // Prvních pět dní se ukazuje ještě minulý měsíc, ať je co zhodnotit
  function shownMonth() {
    const now = tOf(todayISO()), first = monthStart(planInfo().start), def = new Date(now).getDate() <= 5 ? monthStart(now, -1) : monthStart(now);
    return Math.min(monthStart(now), Math.max(first, sumMonth == null ? def : sumMonth));
  }
  function monthSummary(m) {
    const today = tOf(todayISO()), start = planInfo().start, end = addDays(monthStart(m, 1), -1), a = iso(m), b = iso(end), T = targets();
    const plan = [...new Set(gymDayList().concat(trainerDayList()))], R = { m, end, done: end < today, cells: [], days: 0, meals: 0, planned: 0, full: 0, water: 0, off: 0, gymPlan: 0, kcal: 0, T };
    for (let t = m; t <= end; t = addDays(t, 1)) {
      const k = iso(t), c = { t, k, st: "", gym: S.workouts.some(w => isGymW(w) && w.date === k) }; R.cells.push(c);
      if (t < start || t > today) continue;
      if (pauseOn(k)) { c.st = "off"; R.off++; continue; }
      const d = planDay(t); if (!d) continue;
      const DE = dayEaten(k, d), full = DE.n >= d.meals.length;
      if (t === today && !full) { c.st = DE.n ? "part" : ""; continue; } // dnešek se počítá, až bude celý
      c.st = full ? "full" : DE.n ? "part" : "none";
      R.days++; R.meals += DE.n; R.planned += d.meals.length; R.water += S.water[k] || 0;
      if (full) { R.full++; R.kcal += DE.kcal; }
      if (plan.includes((new Date(t).getDay() + 6) % 7)) R.gymPlan++;
    }
    if (!plan.length) R.gymPlan = Math.round(R.days / 7 * 2);
    // Změna od posledního zápisu před měsícem, jinak od prvního zápisu v měsíci
    const diff = (l, key) => { const v = l.filter(x => x[key] != null), i = v.filter(x => x.date >= a && x.date <= b), to = i[i.length - 1], from = v.filter(x => x.date < a).pop() || i[0]; return to && from !== to ? { d: to[key] - from[key], to: to[key], date: to.date, n: Math.round((tOf(to.date) - tOf(from.date)) / DAY_MS) } : to ? { d: null, to: to[key] } : null; };
    const ms = [...S.measures].sort((x, y) => x.date.localeCompare(y.date)), inM = S.workouts.filter(w => w.date >= a && w.date <= b);
    R.kg = diff(sortedWeights(), "kg"); R.meas = MEAS_SER.map(([k, l]) => [l, diff(ms, k)]).filter(x => x[1] && x[1].d != null);
    R.gyms = inM.filter(isGymW).length; R.home = inM.length - R.gyms; R.walked = walkMin(a, b);
    const old = records(S.workouts.filter(w => w.date < a)), now = records(inM);
    R.rec = Object.keys(now).filter(n => old[n] && now[n].v > old[n].v).map(n => `${n.replace(/ \(.*\)$/, "")} ${recStr(n, now[n].v)}`);
    return R;
  }
  function monthTip(R) {
    const pace = R.kg && R.kg.d != null && R.kg.n >= 14 ? -R.kg.d / R.kg.n * 7 : null, wg = Math.round(walkGoal(R.m) / 7 * R.days);
    if (pace > 1.2) return "Hubneš hodně rychle. Nevynechávej jídla, hlavně maso, skyr a tvaroh. Když jsi unavená, poraď se s lékařem.";
    if (!R.kg) return "Zvaž se aspoň jednou týdně, ať je vidět, jak to jde.";
    if (pct(R.meals, R.planned) < 70) return "Odškrtávej si jídla každý den, i ta nepovedená. Pak bude vidět, co změnit.";
    if (pace != null && pace <= 0 && R.kg.n >= 21) return waterWhy(R.kg.date) ? `Váha tenhle měsíc neklesla. ${waterWhy(R.kg.date)}, takže počkej ještě na další vážení.` : "Váha tenhle měsíc neklesla. Podívej se na jídla navíc a na to, jestli porce sedí na gramy.";
    if (R.gyms < R.gymPlan * .75) return `Naplánuj si tréninky dopředu. Tenhle měsíc jich bylo ${R.gyms} z ${R.gymPlan}.`;
    if (R.walked < wg * .75) return "Přidej chůzi. Stačí 15 minut v pracovní den.";
    if (R.water / R.days < 6) return "Pij víc vody. Měj láhev pořád na očích.";
    return "Pokračuj stejně, tohle funguje.";
  }
  const monthName = m => { const d = new Date(m), n = MONTHS[d.getMonth()]; return `${n[0].toUpperCase()}${n.slice(1)} ${d.getFullYear()}`; };
  const DAY_ST = { full: ["✓", "celý podle plánu"], part: ["◐", "jen část jídel"], none: ["–", "nic odškrtnuté"], off: ["⏸", "pauza"] };
  function monthHTML(m) {
    const R = monthSummary(m), chg = (x, u) => (x < 0 ? "−" : x > 0 ? "+" : "±") + r1(Math.abs(x)) + " " + u;
    const st = (v, l, good) => `<div class="stat"><div class="v${good ? " good" : ""}">${v}</div><div class="l">${l}</div></div>`;
    const P = R.done && monthStart(R.m, -1) >= monthStart(planInfo().start) ? monthSummary(monthStart(R.m, -1)) : null, cmp = [];
    if (P && P.days && R.days) {
      const x = r0(pct(P.meals, P.planned)), y = r0(pct(R.meals, R.planned)); cmp.push(`jídla podle plánu ${x} % → ${y} %`);
      cmp.push(`voda ${r1(P.water / P.days)} → ${r1(R.water / R.days)} sklenic denně`, `tréninky ${P.gyms} → ${R.gyms}`);
      if (P.kg && P.kg.d != null && R.kg && R.kg.d != null) cmp.unshift(`váha ${chg(P.kg.d, "kg")} → ${chg(R.kg.d, "kg")}`);
    }
    return `<div class="stats">
        ${R.kg ? R.kg.d != null ? st(chg(R.kg.d, "kg"), `váha, teď ${r1(R.kg.to)} kg`, R.kg.d < 0) : st(r1(R.kg.to) + " kg", "první vážení") : st("–", "vážení")}
        ${R.meas.map(([l, x]) => st(chg(x.d, "cm"), l.toLowerCase(), x.d < 0)).join("")}
        ${R.days ? st(r0(pct(R.meals, R.planned)) + " %", "jídel podle plánu") + st(`${R.full}/${R.days}`, "dní celých") : ""}
        ${st(R.gymPlan ? `${R.gyms}/${R.gymPlan}` : R.gyms, "tréninky ve fitku", R.gyms && R.gyms >= R.gymPlan)}
        ${R.home ? st(R.home, "cvičení doma") : ""}${R.walked ? st(R.walked, "minut chození") : ""}
        ${R.days ? st(r1(R.water / R.days), "sklenic vody denně") : ""}
        ${R.full ? st(r0(R.kcal / R.full), `kcal v celých dnech${R.T && !R.done ? `, cíl ${r0(R.T.kcal)}` : ""}`) : ""}
      </div>
      <div class="mcal" role="list" aria-label="Dny v měsíci">${DAY_SHORT.map(d => `<span class="mh" aria-hidden="true">${d}</span>`).join("")}${"<span aria-hidden=\"true\"></span>".repeat((new Date(R.m).getDay() + 6) % 7)}${R.cells.map(c => `<span role="listitem" class="md-${c.st || "x"}${c.k === todayISO() ? " now" : ""}" aria-label="${fmtDM(c.t)}${c.st ? " " + DAY_ST[c.st][1] : ""}${c.gym ? ", trénink" : ""}"><small>${new Date(c.t).getDate()}</small><b>${c.st ? DAY_ST[c.st][0] : ""}</b><i>${c.gym ? "🏋️" : ""}</i></span>`).join("")}</div>
      <p class="small muted">✓ celý den podle plánu · ◐ jen část jídel · – nic odškrtnuté${R.off ? " · ⏸ pauza, nehodnotí se" : ""} · 🏋️ trénink</p>
      ${R.rec.length ? `<p class="small"><b>🏆 Nové rekordy:</b> ${esc(R.rec.slice(0, 4).join(", "))}${R.rec.length > 4 ? ` a ${R.rec.length - 4} další` : ""}.</p>` : ""}
      ${cmp.length ? `<p class="small"><b>Proti minulému měsíci:</b> ${cmp.join(", ")}.</p>` : ""}
      ${R.days >= 7 ? `<p class="small"><b>💡 ${R.done ? "Na další měsíc" : "Teď"}:</b> ${monthTip(R)}</p>` : `<p class="small muted">Rada se ukáže, až bude za sebou aspoň 7 dní.</p>`}`;
  }
  function monthCard() {
    const P = planInfo(); if (!P) return "";
    if (beforePlan()) return `<div class="card" id="monthcard"><h2>Měsíc v kostce</h2><p class="small muted">První bude ${MONTHS[new Date(P.start).getMonth()]}. Váha, míry, tréninky a dodržené dny se tu začnou plnit od ${fmtDM(P.start)}</p></div>`;
    const m = shownMonth();
    return `<div class="card" id="monthcard"><div class="row between"><h2 style="margin:0">Měsíc v kostce</h2><button class="chip" data-monthprint>🖨️ PDF</button></div>
      <div class="row between"><button class="icon-btn" data-monthnav="-1" aria-label="Předchozí měsíc"${m <= monthStart(P.start) ? " disabled" : ""}>‹</button>
        <b aria-live="polite">${monthName(m)}${monthStart(m, 1) > tOf(todayISO()) ? " (probíhá)" : ""}</b>
        <button class="icon-btn" data-monthnav="1" aria-label="Další měsíc"${m >= monthStart(tOf(todayISO())) ? " disabled" : ""}>›</button></div>
      ${monthHTML(m)}</div>`;
  }

  // ---------- odměny za mezicíle ----------
  // S.rewards[k] = { n: co si dopřeju, got: kdy jsem si to dopřála, at: poslední změna }. k = shozená kila, "m" = první měsíc, "goal" = cíl.
  const rwText = k => String((S.rewards[k] || {}).n || "");
  function rewardSteps() {
    const ws = sortedWeights(), P = planInfo(), goal = num(S.profile.goal), start = ws.length ? ws[0].kg : num(S.profile.weight), today = todayISO(), out = [];
    if (P) { const t = addDays(P.start, 28), d = iso(t); out.push({ k: "m", name: "První 4 týdny vydržím", hit: d <= today ? d : "", when: `od ${fmtDM(t)}` }); }
    if (!goal || !start || goal >= start) return out;
    const at = kg => (ws.find(w => w.kg <= kg + .001) || {}).date || "", total = start - goal;
    for (const kg of [3, 5, 10, 15, 20, 25, 30, 40, 50]) if (kg < total - 1) out.push({ k: String(kg), name: `${kg} kg dole`, hit: at(start - kg) });
    out.push({ k: "goal", name: `Cíl ${r1(goal)} kg`, hit: at(goal) });
    return out;
  }
  const RW_IDEAS = ["třeba masáž", "třeba nové legíny", "třeba kino", "třeba kadeřnice", "třeba kniha", "třeba výlet", "třeba nové džíny"];
  const rewardList = () => {
    const l = rewardSteps().filter(x => rwText(x.k));
    return l.length ? `<ul class="rwlist">${l.map(x => { const got = S.rewards[x.k].got; return `<li class="${got ? "got" : x.hit ? "hit" : ""}"><span aria-hidden="true">${got ? "✅" : x.hit ? "🎁" : "🔒"}</span><span><b>${esc(rwText(x.k))}</b><small>${esc(x.name)}${got ? ` · užito ${fmtDate(got)}` : x.hit ? " · máš splněno!" : x.when ? ` · ${x.when}` : ""}</small></span>${x.hit && !got ? `<button type="button" class="btn" data-rwgot="${x.k}">Užito</button>` : ""}</li>`; }).join("")}</ul>` : `<p class="small muted">Napiš si, čím si uděláš radost, a já ti to připomenu, až to splníš.</p>`;
  };
  function rewardCard() {
    const st = rewardSteps(); if (!st.length) return "";
    return `<div class="card" id="rewards"><h2>🎁 Moje odměny</h2><div id="rwList">${rewardList()}</div>
      <details class="howto small"><summary>✏️ Napsat odměny</summary><p>Nejlepší je něco jiného než jídlo. Prázdné řádky nevadí.</p>
      ${st.map((x, i) => `<label class="rwin"><span>${esc(x.name)}</span><input class="inp" type="text" maxlength="60" data-rw="${x.k}" value="${esc(rwText(x.k))}" placeholder="${RW_IDEAS[i % RW_IDEAS.length]}"></label>`).join("")}</details></div>`;
  }
  function rewardBanner() {
    const x = rewardSteps().find(y => y.hit && rwText(y.k) && !S.rewards[y.k].got); if (!x) return "";
    return `<div class="card notice"><span><b>🎁 ${esc(x.name)}: splněno!</b> Zasloužíš si: ${esc(rwText(x.k))}.</span> <button type="button" class="btn" data-rwgot="${x.k}">Užito</button></div>`;
  }
  $("#view").addEventListener("change", e => {
    const k = e.target.dataset.rw; if (k == null) return;
    const n = e.target.value.trim(), o = S.rewards[k] || {}; if (n === rwText(k)) return;
    S.rewards[k] = { n, got: n ? o.got || "" : "", at: Date.now() }; save(); $("#rwList").innerHTML = rewardList();
  });
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-rwgot]"); if (!b) return; const k = b.dataset.rwgot, o = S.rewards[k];
    const redo = () => { save(); if ($("#rwList")) $("#rwList").innerHTML = rewardList(); if ($("#rwBox")) $("#rwBox").innerHTML = rewardBanner(); };
    S.rewards[k] = { n: o.n, got: todayISO(), at: Date.now() }; redo(); confetti();
    say("Užij si to, zasloužíš si to! 🎉", () => { S.rewards[k] = { n: o.n, got: "", at: Date.now() }; redo(); });
  });

  // ---------- úvodní karta, strom, návyky a rytmus ----------
  // Body se neukládají, počítají se ze zápisů. Nic se neodečítá: za vynechaný den strom neuvadne.
  const HABIT_TIPS = [["😴", "Spánek aspoň 7 hodin"], ["🧘", "Protažení"], ["🗨️", "10 minut angličtiny"], ["🧴", "Péče o pleť"], ["📖", "Čtení"], ["🌿", "Chvilka klidu"]], HABIT_MAX = 8, GROW_WEEKS = 12;
  const habits = () => S.habits.filter(x => !x.off), habitOn = (k, id) => ((S.habitLog[k] || {})[id] || 0) > 0;
  const dayName = k => new Date(tOf(k)).toLocaleDateString("cs-CZ", { weekday: "long", day: "numeric", month: "long" });
  function growSets() {
    const set = l => new Set(l.map(x => x.date)), lessons = new Set(Object.values(S.learned).map(x => x && x.d));
    return { gym: set(S.workouts), walk: set(S.walks), learn: k => !!S.learnDays[k] || lessons.has(k) };
  }
  // [ikona, za co, body]
  function dayPts(k, G = growSets()) {
    const meals = Math.min(6, eatenCount(k)), w = S.water[k] || 0, hab = Math.min(HABIT_MAX, Object.values(S.habitLog[k] || {}).filter(v => v > 0).length);
    return [["🍽️", `Jídlo podle plánu (${meals}×)`, meals], ["💧", w >= WATER_GOAL ? "Voda splněná" : "Půlka vody", w >= WATER_GOAL ? 2 : w >= WATER_GOAL / 2 ? 1 : 0], ["🏋️", "Cvičení", G.gym.has(k) ? 4 : 0], ["🚶", "Procházka nebo běh", G.walk.has(k) ? 3 : 0], ["🎓", "Učení", G.learn(k) ? 3 : 0], ["✅", `Návyky (${hab}×)`, hab]].filter(x => x[2]);
  }
  const sumPts = l => l.reduce((a, x) => a + x[2], 0), shade = p => p >= 12 ? 4 : p >= 8 ? 3 : p >= 4 ? 2 : p ? 1 : 0;
  // Na úroveň n je potřeba 5 · n · (n − 1) bodů: 10, 30, 60, 100…
  const needPts = n => 5 * n * (n - 1);
  function growth() {
    const G = growSets(), t = todayISO(), days = new Set([S.eaten, S.water, S.habitLog, S.learnDays].flatMap(Object.keys).concat([...G.gym, ...G.walk], Object.values(S.learned).map(x => x && x.d)).filter(k => okDate(k) && k <= t));
    let pts = 0, flowers = 0; for (const k of days) { const p = sumPts(dayPts(k, G)); pts += p; if (p >= 8) flowers++; }
    let lv = 1; while (pts >= needPts(lv + 1)) lv++;
    return { pts, flowers, lv, left: needPts(lv + 1) - pts, part: pct(pts - needPts(lv), needPts(lv + 1) - needPts(lv)) };
  }
  // Strom roste s úrovní a kvete za dny aspoň s 8 body. Tvar je pořád stejný, jen přibývají větve.
  function treeSvg({ lv, flowers }, big) {
    const depth = Math.min(7, 1 + Math.floor(lv / 2)), grow = Math.min(1, .45 + lv * .045), wood = [], tips = []; let seed = 7;
    const rnd1 = () => (seed = seed * 16807 % 2147483647) / 2147483647, f = x => x.toFixed(1);
    const arm = (x, y, a, len, d) => {
      const X = x + Math.sin(a) * len, Y = y - Math.cos(a) * len, bend = (rnd1() - .5) * len * .35;
      wood.push(`<path d="M${f(x)} ${f(y)}Q${f((x + X) / 2 + bend)} ${f((y + Y) / 2)} ${f(X)} ${f(Y)}" stroke-width="${f(1.2 + d * 1.15 * grow)}"/>`);
      if (d <= 3) tips.push([X, Y]); if (d <= 1) return;
      const s = .36 + rnd1() * .22, k = .7 + rnd1() * .08; arm(X, Y, a - s, len * k, d - 1); arm(X, Y, a + s * (.8 + rnd1() * .4), len * (k + .03), d - 1);
      if (d === depth - 1 && d > 2) arm(X, Y, a + (rnd1() - .5) * .3, len * .72, d - 1);
    };
    arm(80, 138, 0, (lv < 2 ? 24 : 40) * grow, depth);
    const leaf = lv < 2 ? `<path class="tl" d="M80 ${f(138 - 24 * grow)}q-15 -2 -17 -13q14 -1 17 13q3 -14 17 -13q-2 11 -17 13z"/>` : tips.map(([x, y], i) => `<circle class="tl${i % 3 ? "" : " b"}" cx="${f(x)}" cy="${f(y)}" r="${f(depth < 4 ? 7 : 5.5)}"/>`).join("");
    const n = lv < 2 ? 0 : Math.min(flowers, Math.floor(tips.length * .7), 45), step = tips.length > 1 ? [37, 23, 11, 7, 1].find(q => tips.length % q || q === 1) : 1;
    const bloom = Array.from({ length: n }, (_, i) => tips[i * step % tips.length]).map(([x, y]) => `<g transform="translate(${f(x)} ${f(y)})"><circle class="tf" cx="-2.1" r="2.3"/><circle class="tf" cx="2.1" r="2.3"/><circle class="tf" cy="-2.1" r="2.3"/><circle class="tf" cy="2.1" r="2.3"/><circle class="tc" r="1.3"/></g>`).join("");
    const top = big ? Math.max(0, Math.floor(Math.min(112, ...tips.map(t => t[1])) - 14)) : 0; // v okně bez prázdného místa nad malým stromem
    return `<svg class="tree" viewBox="0 ${top} 160 ${150 - top}"${big ? ` style="height:${Math.round((150 - top) * 1.6)}px"` : ""} aria-hidden="true"><ellipse class="tg" cx="80" cy="140" rx="48" ry="6"/><g class="tw">${wood.join("")}</g>${leaf}${bloom}</svg>`;
  }
  const habitChips = k => habits().map(x => `<button type="button" class="chip hab${habitOn(k, x.id) ? " on" : ""}" data-habit="${esc(x.id)}" data-hday="${k}" aria-pressed="${habitOn(k, x.id)}">${habitOn(k, x.id) ? "✓" : esc(x.i)} ${esc(x.n)}</button>`).join("");
  // Jméno v 5. pádu: jen u jmen na -a, ostatní nechá být
  const callMe = () => { const n = nameOf("meName", ""); return n ? ", " + esc(n.replace(/a$/, "o")) : ""; };
  let grewFrom = 0;
  function helloCard(P) {
    if (!P || S.planView === "week" || P.since >= 0 && !isToday(S.week, S.day)) return "";
    const k = todayISO(), h = new Date().getHours(), [ico, hi] = h < 4 || h >= 22 ? ["🌙", "Dobrou noc"] : h < 10 ? ["🌅", "Dobré ráno"] : h < 18 ? ["☀️", "Dobrý den"] : ["🌇", "Dobrý večer"], g = growth(), d = P.since >= 0 && planDay(tOf(k)), H = habits(), grew = grewFrom && g.lv > grewFrom; grewFrom = grewFrom || g.lv;
    const facts = [d && !pauseOn(k) ? `🍽️ ${eatenCount(k)} z ${d.meals.length} jídel` : "", `💧 ${S.water[k] || 0} z ${WATER_GOAL}`, H.length ? `✅ ${H.filter(x => habitOn(k, x.id)).length} z ${H.length} návyků` : ""].filter(Boolean);
    return `<div class="card hello no-print"><button type="button" class="treeb" data-grow aria-label="Můj strom, úroveň ${g.lv}">${treeSvg(g)}<span>úroveň ${g.lv}</span></button><div><b class="hi">${ico} ${hi}${callMe()}!</b><div class="small muted">${Cap(dayName(k))}</div><div class="small hfacts">${facts.map(x => `<span>${x}</span>`).join("")}</div>${grew ? `<div class="small okt">🎉 Strom povyrostl!</div>` : ""}<div class="habs">${H.length ? habitChips(k) : `<button type="button" class="chip" data-grow="add">＋ Přidat návyk</button>`}</div></div></div>`;
  }
  let growDay = "";
  function showGrow(focus) {
    const t = todayISO(), g = growth(), G = growSets(), H = habits(), from = addDays(mondayOf(tOf(t)), -7 * (GROW_WEEKS - 1)), left = HABIT_TIPS.filter(x => !H.some(y => y.n === x[1]));
    if (!okDate(growDay) || growDay > t || tOf(growDay) < from) growDay = t;
    const P = dayPts(growDay, G), cells = []; let act = 0;
    for (let d = 0; d < 7; d++) { cells.push(`<span class="small muted" aria-hidden="true">${d % 2 ? "" : DAY_SHORT[d]}</span>`); for (let w = 0; w < GROW_WEEKS; w++) { const k = iso(addDays(from, w * 7 + d)), p = k > t ? 0 : sumPts(dayPts(k, G)); if (p) act++; cells.push(k > t ? "<i></i>" : `<button type="button" class="rc s${shade(p)}${k === growDay ? " sel" : ""}" data-gday="${k}" aria-pressed="${k === growDay}" aria-label="${esc(dayName(k))}: ${p} ${plural(p, "bod", "body", "bodů")}"></button>`); } }
    const add = H.length < HABIT_MAX ? `<form id="habForm" class="row"><input class="inp" id="habNew" maxlength="40" placeholder="Nový návyk" aria-label="Nový návyk" autocomplete="off"><button class="btn sec">Přidat</button></form>${left.length ? `<div class="habs" role="group" aria-label="Návrhy">${left.map(x => `<button type="button" class="chip" data-habtip="${esc(x[1])}">＋ ${x[0]} ${esc(x[1])}</button>`).join("")}</div>` : ""}` : `<p class="small muted">Víc než ${HABIT_MAX} návyků najednou se těžko drží.</p>`;
    openLearn(`<div id="learn" class="grow"><h2 tabindex="-1">🌱 Můj strom</h2><div class="center">${treeSvg(g, 1)}</div><p class="center"><b>Úroveň ${g.lv}</b> · ${g.pts} ${plural(g.pts, "bod", "body", "bodů")}<br><span class="small muted">Do další úrovně chybí ${g.left}. Rozkvetlé dny: ${g.flowers}.</span></p><div class="lbar"><i style="width:${r0(g.part)}%"></i></div>
      <details class="howto"><summary>Za co strom roste</summary><ul class="small"><li>🍽️ jídlo podle plánu: 1 bod za každé</li><li>💧 voda: 2 body, za půlku 1</li><li>🏋️ cvičení: 4 body</li><li>🚶 procházka nebo běh: 3 body</li><li>🎓 učení: 3 body</li><li>✅ každý návyk: 1 bod</li></ul><p class="small">Za den s 8 a více body strom vykvete. Body se nikdy neodečítají za vynechaný den, a za vynechané jídlo žádné nejsou.</p></details>
      <h3 class="pickh" id="habH">✅ Moje návyky</h3><p class="small muted">${growDay === t ? "Dnes" : Cap(dayName(growDay))}${H.length ? ", klepni na to, co máš hotové." : ""}</p><div class="habs">${habitChips(growDay) || `<span class="small">Zatím žádný nemáš. Začni jedním nebo dvěma.</span>`}</div>
      ${H.length ? `<details class="howto" data-ltopic="habedit"${openTopics.has("habedit") ? " open" : ""}><summary>Přidat nebo odebrat návyk</summary>${add}<ul class="llist">${H.map(x => `<li><button type="button" data-habdel="${esc(x.id)}"><span aria-hidden="true">✕</span><span>${esc(x.n)}</span><span class="small muted">odebrat</span></button></li>`).join("")}</ul></details>` : add}
      <h3 class="pickh">📅 Můj rytmus</h3><p class="small muted">Posledních ${GROW_WEEKS} týdnů, aktivních dnů: ${act}. Klepni na den.</p><div class="rhythm" role="group" aria-label="Dny za posledních ${GROW_WEEKS} týdnů">${cells.join("")}</div>
      <p class="small rleg muted">méně <i class="rc s0"></i><i class="rc s1"></i><i class="rc s2"></i><i class="rc s3"></i><i class="rc s4"></i> více</p>
      <div class="note" id="growInfo" role="status"><b>${Cap(dayName(growDay))}: ${sumPts(P)} ${plural(sumPts(P), "bod", "body", "bodů")}</b>${P.length ? `<ul class="small">${P.map(x => `<li>${x[0]} ${esc(x[1])}: ${x[2]}</li>`).join("")}</ul>` : `<div class="small">Nic zapsaného. To nevadí, strom zůstává, jaký je.</div>`}</div></div>`);
    const f = focus && $(focus); if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: "center" }); }
  }
  const redrawGrow = f => { save(); if (S.tab === "plan") render(); if ($("#modal").open && $(".grow")) showGrow(f); };
  function addHabit(n, i) {
    n = n.trim().slice(0, 40); if (!n) return; if (habits().some(x => fold(x.n) === fold(n))) return say("Tenhle návyk už máš.");
    if (habits().length >= HABIT_MAX) return; const old = S.habits.find(x => x.off && fold(x.n) === fold(n)); // vrácený návyk má i svou historii
    if (old) { delete old.off; old.at = Date.now(); } else S.habits.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n, i: i || "⭐", at: Date.now() });
    openTopics.add("habedit"); redrawGrow("#habNew");
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-grow], [data-habit], [data-gday], [data-habtip], [data-habdel]"); if (!b) return; const d = b.dataset;
    if (d.grow != null) { growDay = ""; return showGrow(d.grow ? "#habNew" : ""); }
    if (d.gday) { growDay = d.gday; return showGrow(`[data-gday="${d.gday}"]`); }
    if (d.habtip) return addHabit(d.habtip, HABIT_TIPS.find(x => x[1] === d.habtip)[0]);
    if (d.habdel) { const x = S.habits.find(y => y.id === d.habdel); x.off = 1; x.at = Date.now(); redrawGrow("#habH"); return say("Návyk odebraný, historie zůstala", () => { delete x.off; x.at = Date.now(); const y = S.habits.find(z => z.id === x.id); if (y && y !== x) { delete y.off; y.at = x.at; } redrawGrow(); }); }
    const on = !habitOn(d.hday, d.habit), inModal = !!b.closest("#modal"), sel = `${inModal ? "#modal" : "#helloBox"} [data-habit="${d.habit}"]`;
    S.habitLog[d.hday] = Object.assign({}, S.habitLog[d.hday], { [d.habit]: on ? Date.now() : -Date.now() }); redrawGrow(sel);
    if (!inModal) { const f = $(sel); if (f) f.focus({ preventScroll: true }); }
  });
  $("#modal").addEventListener("submit", e => { if (e.target.id !== "habForm") return; e.preventDefault(); addHabit($("#habNew").value); });
  // ---------- odznaky ----------
  const BADGES = [
    ["w1", "⚖️", "První vážení", "Zapiš první vážení.", c => c.weighs >= 1],
    ["kg1", "🌱", "První kilo dole", "Zhubni 1 kg.", c => c.lost >= 1],
    ["kg5", "🥉", "5 kg dole", "Zhubni 5 kg.", c => c.lost >= 5],
    ["kg10", "🥈", "10 kg dole", "Zhubni 10 kg.", c => c.lost >= 10],
    ["kg15", "🥇", "15 kg dole", "Zhubni 15 kg.", c => c.lost >= 15],
    ["half", "🏔️", "V polovině cesty", "Zhubni polovinu toho, co chceš.", c => c.toLose > 0 && c.lost >= c.toLose / 2],
    ["kg20", "🏅", "20 kg dole", "Zhubni 20 kg.", c => c.lost >= 20],
    ["kg30", "🏆", "30 kg dole", "Zhubni 30 kg.", c => c.lost >= 30],
    ["goal", "👑", "Cíl splněný!", "Dosáhni cílové váhy.", c => c.toLose > 0 && c.lost >= c.toLose],
    ["bmi35", "📉", "BMI pod 35", "Dostaň BMI pod 35.", c => c.bmi && c.bmi < 35 && c.bmi0 >= 35],
    ["bmi30", "✨", "BMI pod 30", "Dostaň BMI pod 30.", c => c.bmi && c.bmi < 30 && c.bmi0 >= 30],
    ["d1", "✅", "První den podle plánu", "Odškrtni všechna jídla jednoho dne.", c => c.fullDays >= 1],
    ["s3", "🔥", "3 dny v řadě", "3 dny za sebou podle plánu.", c => c.streak >= 3],
    ["s7", "🔥", "Celý týden", "7 dní za sebou podle plánu.", c => c.streak >= 7],
    ["s14", "💪", "14 dní v řadě", "14 dní za sebou podle plánu.", c => c.streak >= 14],
    ["s30", "🌟", "Měsíc v řadě", "30 dní za sebou podle plánu.", c => c.streak >= 30],
    ["d30", "📅", "30 dní podle plánu", "Celkem 30 dní podle plánu.", c => c.fullDays >= 30],
    ["g1", "🏋️", "První trénink", "Zapiš první trénink.", c => c.gyms >= 1],
    ["gw", "📆", "Týden se 2 tréninky", "Dva tréninky v jednom týdnu.", c => c.gymWeek],
    ["g10", "💥", "10 tréninků", "Odcvič 10 tréninků.", c => c.gyms >= 10],
    ["g25", "🦾", "25 tréninků", "Odcvič 25 tréninků.", c => c.gyms >= 25],
    ["g50", "🏆", "50 tréninků", "Odcvič 50 tréninků.", c => c.gyms >= 50],
    ["r1", "🏃", "První běh", "Zapiš první běh.", c => c.runs >= 1],
    ["r10", "👟", "10 běhů", "Zaběhni si desetkrát.", c => c.runs >= 10],
    ["rhalf", "⛰️", "Půlka plánu běhu", `Dokonči prvních ${window.RUN_PLAN.length / 2} kroků plánu.`, c => c.runSteps >= RUNS.length / 2],
    ["rall", "🎽", "Celý plán běhu", `Dokonči všech ${window.RUN_PLAN.length} kroků plánu.`, c => c.runSteps >= RUNS.length],
    ["km3", "🥉", "3 km na jeden běh", "Zapiš běh dlouhý aspoň 3 km.", c => c.runKm >= 3],
    ["km5", "🥇", "5 km na jeden běh", "Zapiš běh dlouhý aspoň 5 km.", c => c.runKm >= 5],
    ["m1", "📏", "První míry", "Zapiš míry.", c => c.meas >= 1],
    ["p5", "👖", "−5 cm v pase", "Uber 5 cm v pase.", c => c.pas >= 5],
    ["p10", "👗", "−10 cm v pase", "Uber 10 cm v pase.", c => c.pas >= 10],
    ["wat7", "💧", "Týden pitného režimu", "7 dní za sebou 8 sklenic vody.", c => c.waterRun >= 7],
    ["rec", "👩‍🍳", "Vlastní recept", "Ulož si vlastní recept.", c => c.recipes >= 1]
  ];
  function badgeCtx() {
    const ws = sortedWeights(), goal = num(S.profile.goal), hgt = num(S.profile.height);
    const start = ws.length ? Math.max(ws[0].kg, num(S.profile.weight) || 0) : null, last = ws.length ? ws[ws.length - 1].kg : null;
    const c = { weighs: ws.length, lost: ws.length ? start - Math.min(...ws.map(w => w.kg)) : 0, toLose: start && goal ? start - goal : 0,
      bmi: last && hgt ? last / (hgt / 100) ** 2 : null, bmi0: start && hgt ? start / (hgt / 100) ** 2 : null, gyms: S.workouts.length, meas: S.measures.length, recipes: S.myRecipes.length,
      fullDays: 0, streak: 0, waterRun: 0, pas: 0, gymWeek: false, runs: 0, runKm: 0, runSteps: 0 };
    const rs = S.walks.filter(w => w.kind === "beh"); c.runs = rs.length; c.runKm = Math.max(0, ...rs.map(w => w.km || 0)); while (c.runSteps < RUNS.length && runCount(c.runSteps + 1) >= 2) c.runSteps++;
    const P = planInfo(), today = tOf(todayISO());
    if (P) { let run = 0; for (let t = Math.max(P.start, today - 400 * DAY_MS); t <= today; t += DAY_MS) { const d = planDay(t); if (d && eatenCount(iso(t)) >= d.meals.length) { c.fullDays++; run++; c.streak = Math.max(c.streak, run); } else if (t < today && !pauseOn(iso(t))) run = 0; } }
    const wk = Object.keys(S.water).sort(); let wr = 0, prev = null;
    for (const k of wk) { if (S.water[k] >= WATER_GOAL) { wr = prev && tOf(k) - tOf(prev) === DAY_MS ? wr + 1 : 1; prev = k; c.waterRun = Math.max(c.waterRun, wr); } else { wr = 0; prev = null; } }
    const pm = [...S.measures].filter(m => m.pas != null).sort((a, b) => a.date.localeCompare(b.date));
    if (pm.length) c.pas = pm[0].pas - Math.min(...pm.map(m => m.pas));
    const perW = {}; for (const w of S.workouts.filter(isGymW)) { const m = iso(mondayOf(tOf(w.date))); perW[m] = (perW[m] || 0) + 1; }
    c.gymWeek = Object.values(perW).some(n => n >= 2);
    return c;
  }
  function checkBadges() {
    const c = badgeCtx(), fresh = BADGES.filter(b => b[4](c) && !S.badges[b[0]]);
    if (!fresh.length) return;
    fresh.forEach(b => { S.badges[b[0]] = todayISO(); });
    save(true); scheduleWrite(); // odznak není změna od uživatelky, novější Profil z jiného zařízení má přednost
    confetti();
    say(`🏅 Nový odznak: ${fresh[fresh.length - 1][2]}${fresh.length > 1 ? ` (a ${fresh.length - 1} ${plural(fresh.length - 1, "další", "další", "dalších")})` : ""}`);
  }
  function badgesCard() {
    const one = b => { const d = S.badges[b[0]]; return `<div class="badge${d ? " got" : ""}" title="${esc(d ? b[2] + " · " + fmtDate(d) : b[3])}"><span class="bi">${d ? b[1] : "🔒"}</span><span class="bn">${esc(b[2])}</span><span class="bd">${d ? fmtDate(d) : esc(b[3])}</span></div>`; };
    const b0 = badgeCtx().bmi0, got = BADGES.filter(b => S.badges[b[0]]);
    // Odznak za BMI, pod kterým byla už na začátku, získat nejde, tak se nenabízí.
    const rest = BADGES.filter(b => !S.badges[b[0]] && !(b0 && (b[0] === "bmi35" && b0 < 35 || b[0] === "bmi30" && b0 < 30)));
    return `<div class="card"><h2>Odznaky <span class="small muted">${got.length} z ${got.length + rest.length}</span></h2>
      ${got.length ? `<div class="badges">${got.map(one).join("")}</div>` : `<p class="small muted">Zatím žádný. První získáš za první vážení nebo za celý den podle plánu.</p>`}
      ${rest.length ? `<details class="small" style="margin-top:10px"><summary>Další odznaky, které můžeš získat (${rest.length})</summary><div class="badges" style="margin-top:8px">${rest.map(one).join("")}</div></details>` : ""}</div>`;
  }


  // ---------- fotky postupu (jen v tomhle zařízení, v IndexedDB; do souboru ani na internet nejdou) ----------
  const photoDb = () => new Promise((res, rej) => { const r = indexedDB.open("jidelnicek-fotky", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function photoAll() { const db = await photoDb(); return new Promise(res => { const q = db.transaction("p").objectStore("p").getAll(); q.onsuccess = () => res((q.result || []).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)); q.onerror = () => res([]); }); }
  // Obrázek se ukládá jako ArrayBuffer: Safari umí uložení Blobu odmítnout. Starší fotky mají p.blob.
  async function photoPut(v) { const db = await photoDb(); return new Promise((res, rej) => { const tx = db.transaction("p", "readwrite"); tx.objectStore("p").put(v); tx.oncomplete = res; tx.onerror = tx.onabort = () => rej(tx.error); }); }
  async function photoDel(id) { const db = await photoDb(); return new Promise(res => { const tx = db.transaction("p", "readwrite"); tx.objectStore("p").delete(id); tx.oncomplete = res; tx.onerror = res; }); }
  // zmenší fotku na max. 1200 px, ať nezabírá místo
  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const sc = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); c.toBlob(b => b ? res(b) : rej(new Error("x")), "image/jpeg", 0.85); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("x")); };
      img.src = url;
    });
  }
  let photoUrls = [], cmpA = null, cmpB = null;
  async function drawPhotos() {
    const el = $("#photos"); if (!el) return;
    if (!("indexedDB" in window)) { el.innerHTML = `<h2>📸 Fotky postupu</h2><p class="small muted">Tenhle prohlížeč fotky ukládat neumí.</p>`; return; }
    photoUrls.forEach(u => URL.revokeObjectURL(u)); photoUrls = [];
    const ph = await photoAll(); if (!$("#photos")) return;
    const url = p => { const u = URL.createObjectURL(p.blob || new Blob([p.buf], { type: "image/jpeg" })); photoUrls.push(u); return u; };
    const urls = Object.fromEntries(ph.map(p => [p.id, url(p)]));
    const last = ph[ph.length - 1], ago = last ? Math.round((tOf(todayISO()) - tOf(last.date)) / DAY_MS) : null;
    if (!ph.find(p => p.id === cmpA)) cmpA = ph.length ? ph[0].id : null;
    if (!ph.find(p => p.id === cmpB)) cmpB = last ? last.id : null;
    const wAt = d => { const w = sortedWeights().filter(x => x.date <= d).pop(); return w ? ` · ${r1(w.kg)} kg` : ""; };
    const opt = sel => ph.map(p => `<option value="${p.id}"${p.id === sel ? " selected" : ""}>${fmtDate(p.date)}</option>`).join("");
    const A = ph.find(p => p.id === cmpA), B = ph.find(p => p.id === cmpB);
    el.innerHTML = `<div class="row between"><h2 style="margin:0">📸 Fotky postupu</h2>
        <label class="btn">+ Přidat fotku<input type="file" id="photoIn" accept="image/*" hidden></label></div>
      <p class="small muted">Fotky zůstávají jen v tomhle zařízení. Neposílají se na internet a nejsou ani v souboru s daty, ani v záloze. Foť se jednou za měsíc, ve stejném oblečení, na stejném místě a ve stejném světle.</p>
      ${ago != null && ago >= 30 ? `<div class="advice small">📸 Poslední fotka je ${ago} dní stará. Je čas na novou!</div>` : ""}
      ${ph.length >= 2 && A && B ? `<div class="cmp">
          <div><select class="inp" data-cmp="a">${opt(cmpA)}</select><img src="${urls[A.id]}" alt="Fotka ${fmtDate(A.date)}"><div class="small muted center">${wAt(A.date).replace(" · ", "") || "&nbsp;"}</div></div>
          <div><select class="inp" data-cmp="b">${opt(cmpB)}</select><img src="${urls[B.id]}" alt="Fotka ${fmtDate(B.date)}"><div class="small muted center">${wAt(B.date).replace(" · ", "") || "&nbsp;"}</div></div></div>` : ""}
      ${ph.length ? `<div class="thumbs">${ph.slice().reverse().map(p => `<figure><img src="${urls[p.id]}" alt="Fotka ${fmtDate(p.date)}"><figcaption>${fmtDate(p.date)}<button class="icon-btn" type="button" data-pdel="${p.id}" aria-label="Smazat fotku">✕</button></figcaption></figure>`).join("")}</div>`
        : `<p class="small">Zatím tu žádná fotka není. Přidej první, za pár měsíců uvidíš rozdíl vedle sebe.</p>`}`;
  }
  async function addPhoto(file) {
    if (!file) return;
    try { const blob = await shrink(file); await photoPut({ id: Date.now(), date: todayISO(), buf: await blob.arrayBuffer() }); cmpB = null; say("Fotka uložená jen v tomhle zařízení 📸"); drawPhotos(); }
    catch (e) { alert("Fotku se nepodařilo uložit."); }
  }

  // ---------- fotky jídel (vlastní databáze jen v tomhle zařízení, stejně jako fotky postupu) ----------
  const FOOD_DB = "indexedDB" in window;
  let foodUrls = [], foodRun = 0, diaryUrls = [], diaryDays = 14;
  const foodDb = () => new Promise((res, rej) => { const r = indexedDB.open("jidelnicek-fotky-jidla", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "id" }).createIndex("key", "key"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function foodTx(mode, fn) { const db = await foodDb(); try { return await new Promise((res, rej) => { const tx = db.transaction("p", mode), q = fn(tx.objectStore("p")); tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error); }); } finally { db.close(); } }
  const foodOf = key => foodTx("readonly", s => s.index("key").getAll(key)), foodUrl = (p, list) => { const u = URL.createObjectURL(new Blob([p.buf], { type: "image/jpeg" })); list.push(u); return u; };
  const freeUrls = list => { list.forEach(u => URL.revokeObjectURL(u)); list.length = 0; };
  const photoBtn = (key, mi) => FOOD_DB ? `<label class="chip fphbtn">📷 Vyfotit<input type="file" accept="image/*" data-fphin="${mi}" data-k="${esc(key)}" aria-label="Vyfotit jídlo"></label>` : "";
  async function drawFoodPhotos(key) {
    const run = ++foodRun; if (!FOOD_DB) return;
    let ps = []; try { ps = await foodOf(key); } catch (e) { return; }
    if (run !== foodRun) return; // mezitím se překreslil jiný den
    freeUrls(foodUrls);
    document.querySelectorAll("#view [data-fph]").forEach(el => { el.innerHTML = ps.filter(p => p.mi === el.dataset.fph).map(p => `<button type="button" data-fopen="${p.id}" aria-label="Ukázat fotku: ${esc(p.name)}"><img src="${foodUrl(p, foodUrls)}" alt=""></button>`).join(""); });
  }
  async function addFoodPhoto(file, key, mi) {
    if (!file) return;
    const m = mi === "x" ? null : week(S.week).days[S.day].meals[+mi], a = (S.ate[key] || {})[mi];
    try {
      const blob = await shrink(file);
      const p = { id: Date.now(), key, mi: String(mi), date: okDate(key) ? key : todayISO(), name: m ? (a && a.name) || m.dish : "Něco navíc", buf: await blob.arrayBuffer() };
      await foodTx("readwrite", s => s.put(p));
      say("Fotka uložená jen v tomhle zařízení 📷"); if (S.tab === "plan") drawFoodPhotos(dayKey(S.week, S.day));
    } catch (e) { alert("Fotku se nepodařilo uložit. Možná je v telefonu málo místa."); }
  }
  async function showFood(id) {
    const p = await foodTx("readonly", s => s.get(+id)).catch(() => null); if (!p) return;
    freeUrls(diaryUrls); const f = new File([p.buf], "jidlo.jpg", { type: "image/jpeg" }), can = navigator.canShare && navigator.canShare({ files: [f] });
    $("#modalBody").innerHTML = `<div id="foodPh"><h2>${esc(p.name)}</h2><p class="small muted">${fmtDate(p.date)}</p><img class="fbig" src="${foodUrl(p, diaryUrls)}" alt="Fotka jídla: ${esc(p.name)}">
      <div class="row" style="margin-top:10px">${can ? `<button type="button" class="btn sec" id="fshare">📤 Poslat</button>` : ""}<button type="button" class="btn sec" data-fdiary>🖼️ Fotodeník</button><button type="button" class="btn sec" data-fdel="${p.id}">Smazat</button></div></div>`;
    if (can) $("#fshare").onclick = () => navigator.share({ files: [f] }).catch(() => {});
    if (!$("#modal").open) $("#modal").showModal();
  }
  async function showDiary() {
    const from = iso(tOf(todayISO()) - (diaryDays - 1) * DAY_MS), all = await foodTx("readonly", s => s.getAll()).catch(() => []), ps = all.filter(p => p.date >= from), days = [...new Set(ps.map(p => p.date))].sort().reverse();
    freeUrls(diaryUrls);
    $("#modalBody").innerHTML = `<div id="diary"><h2>🖼️ Fotodeník</h2><p class="small muted">Fotky zůstávají jen v tomhle telefonu. Nejsou v souboru s daty ani v záloze.</p>
      ${days.map(d => `<h3>${fmtDate(d)}</h3><div class="thumbs">${ps.filter(p => p.date === d).map(p => `<figure><button type="button" data-fopen="${p.id}" aria-label="Ukázat fotku: ${esc(p.name)}"><img src="${foodUrl(p, diaryUrls)}" alt=""></button><figcaption>${esc(p.name)}</figcaption></figure>`).join("")}</div>`).join("") || `<p>${all.length ? "Za tuhle dobu tu žádná fotka není." : "Zatím tu nic není. U jídla klepni na 📷 Vyfotit."}</p>`}
      ${all.length > ps.length ? `<button type="button" class="btn sec wide" data-fmore style="margin-top:12px">Ukázat starší</button>` : ""}</div>`;
    if (!$("#modal").open) $("#modal").showModal();
  }
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-fopen], [data-fdiary], [data-fmore], [data-fdel]"); if (!b) return; const d = b.dataset;
    if (d.fopen) return showFood(d.fopen);
    if (d.fdiary != null) { diaryDays = 14; return showDiary(); }
    if (d.fmore != null) { diaryDays += 60; return showDiary(); }
    if (!confirm("Smazat fotku? Vrátit to nepůjde.")) return;
    await foodTx("readwrite", s => s.delete(+d.fdel)).catch(() => {}); $("#modal").close(); say("Fotka smazaná"); if (S.tab === "plan") drawFoodPhotos(dayKey(S.week, S.day));
  });
  $("#modal").addEventListener("close", () => freeUrls(diaryUrls));

  // ---------- hodinky: S.watch[den] = { s kroky, m minuty cvičení, k aktivní kcal, at }. Čtou se ze schránky, kam je dá zkratka v iPhonu. ----------
  const SC_NAME = "Jídelníček";
  let watchManual = false, watchMsg = "";
  function watchTile(key) { const x = S.watch[key]; return x && x.s != null ? `<button class="tile" data-go="gym"><span class="ti">⌚</span><span><b>${r0(x.s)}</b><small>kroků${x.m ? ` · ${r0(x.m)} min` : ""}</small></span></button>` : ""; }
  function watchCard() {
    const t0 = tOf(todayISO()), days = Array.from({ length: 7 }, (_, i) => iso(addDays(t0, -i))).filter(d => S.watch[d]), st = days.filter(d => S.watch[d].s != null), avg = st.length ? st.reduce((a, d) => a + S.watch[d].s, 0) / st.length : 0;
    const c = (v, u) => v == null ? "–" : `${r0(v)}${u}`;
    return `<div class="card" id="watch"><h2 style="margin:0">⌚ Apple Watch</h2>
      <p class="small muted" style="margin:6px 0">Kroky, minuty cvičení a spálené kalorie ze Zdraví v iPhonu.</p>
      <div class="row">${IOS ? `<a class="btn sec" href="shortcuts://run-shortcut?name=${encodeURIComponent(SC_NAME)}">1. Spustit zkratku</a>` : ""}<button type="button" class="btn" data-watch="load">${IOS ? "2. " : ""}Načíst z hodinek</button></div>
      <div class="small" role="status" id="watchMsg" style="margin-top:6px">${esc(watchMsg)}</div>
      ${watchManual ? `<form id="watchForm" style="margin-top:8px"><label class="small" for="watchTxt">Podrž prst v poli, dej Vložit a potom Uložit.</label><textarea class="inp edin" id="watchTxt" rows="4"></textarea><button class="btn sec">Uložit</button></form>` : ""}
      ${days.length ? `<table class="wlist"><tr><th>Den</th><th>Kroky</th><th>Cvičení</th><th>Aktivně</th></tr>${days.map(d => { const x = S.watch[d]; return `<tr><td>${fmtDM(tOf(d))}</td><td>${c(x.s, "")}</td><td>${c(x.m, " min")}</td><td>${c(x.k, " kcal")}</td></tr>`; }).join("")}</table>
        ${avg ? `<p class="small" style="margin:6px 0 0">Průměr <b>${r0(avg)}</b> kroků za den.</p>` : ""}<p class="small muted" style="margin:6px 0 0">Kalorie z hodinek jsou jen odhad. K jídlu si je nepřidávej, pohyb už máš v cíli započítaný.</p>` : ""}
      <details class="howto small" id="watchHow"><summary>Jak si zkratku udělat (jednou, asi 5 minut)</summary><ol>
        <li>Na iPhonu otevři aplikaci <b>Zkratky</b> a klepni na <b>+</b>. Zkratku pojmenuj přesně <b>${SC_NAME}</b>.</li>
        <li>Do hledání akcí napiš <b>zdraví</b> a přidej akci, která <b>hledá vzorky</b> ze Zdraví (anglicky Find Health Samples).</li>
        <li>Nastav typ <b>Kroky</b>, datum zahájení <b>je dnes</b>, zdroj <b>tvoje Apple Watch</b> a seskupit podle <b>dne</b>.</li>
        <li>Stejnou akci přidej ještě dvakrát: typ <b>Minuty cvičení</b> a typ <b>Aktivní energie</b> v kcal.</li>
        <li>Přidej akci <b>Text</b>. Zkopíruj do ní vzor tlačítkem dole a za každou dvojtečku vlož proměnnou: k datu <b>Aktuální datum</b>, k ostatním výsledek správného hledání.</li>
        <li>Nakonec přidej akci <b>Zkopírovat do schránky</b>.</li>
        <li>Zkratku spusť a <b>povol jí čtení</b> ze Zdraví. Pak se vrať sem a klepni na Načíst z hodinek.</li></ol>
        <button type="button" class="chip" data-watch="tpl">📋 Zkopírovat vzor do akce Text</button>
        <p>Poprvé porovnej kroky s aplikací Zdraví. Když jich je tu skoro dvojnásobek, chybí u hledání zdroj Apple Watch a počítá se i telefon.</p>
        <p>Máš chytrou váhu, která píše do Zdraví? Přidej hledání typu Hmotnost pro dnešek a do textu řádek <b>váha:</b>. Den, který už zvážený máš, se nepřepíše.</p></details></div>`;
  }
  function watchSave(text) {
    const r = window.parseWatch(text), fail = m => { watchMsg = m; render(); };
    if (!r) return fail("Ve schránce nejsou údaje z hodinek. Nejdřív spusť zkratku, potom zkus Načíst znovu.");
    if (r.date === false) return fail("Datum ze zkratky nejde přečíst. Dej v ní za „datum:“ proměnnou Aktuální datum.");
    const d = r.date || todayISO(); if (!okDate(d) || d > todayISO()) return fail("Datum ze zkratky nesedí. Zkontroluj datum v telefonu.");
    const w = r.kg != null && !S.weights.some(x => x.date === d), parts = [r.steps != null && `${r0(r.steps)} kroků`, r.min != null && `cvičení ${r.min} min`, r.kcal != null && `${r0(r.kcal)} kcal`, w && `váha ${r1(r.kg)} kg`].filter(Boolean);
    if (!parts.length) return fail("Váhu na ten den už máš zapsanou, nechávám ji.");
    watchManual = false; watchMsg = `Načteno ${fmtDate(d)}: ${parts.join(", ")}.`;
    withUndo("Údaje z hodinek načtené ⌚", () => {
      const x = Object.assign({}, S.watch[d], { at: Date.now() }); if (r.steps != null) x.s = r.steps; if (r.min != null) x.m = r.min; if (r.kcal != null) x.k = r.kcal;
      if (r.steps != null || r.min != null || r.kcal != null) S.watch = { ...S.watch, [d]: x };
      if (w) S.weights = S.weights.concat({ date: d, kg: r.kg });
    }, () => { watchMsg = ""; });
  }
  $("#view").addEventListener("click", async e => {
    const b = e.target.closest("[data-watch]"); if (!b) return;
    if (b.dataset.watch === "tpl") { try { await navigator.clipboard.writeText("datum: \nkroky: \ncvičení: \nenergie: "); say("Vzor je zkopírovaný"); } catch (x) { alert("Kopírování nejde. Napiš do akce Text čtyři řádky: datum:, kroky:, cvičení:, energie:"); } return; }
    let t = null; try { t = await navigator.clipboard.readText(); } catch (x) { /* nepovolené vložení */ }
    if (t == null) { watchManual = true; watchMsg = ""; render(); return $("#watchTxt") && $("#watchTxt").focus(); }
    watchSave(t);
  });
  $("#view").addEventListener("submit", e => { if (e.target.id === "watchForm") { e.preventDefault(); watchSave($("#watchTxt").value); } });

  // ---------- přehled do PDF ----------
  function reportChart(ws, goal) {
    const W = 680, H = 220, L = 40, R = 14, T = 12, B = 26;
    const xs = ws.map(w => tOf(w.date)), x0 = xs[0], x1 = xs[xs.length - 1];
    let lo = Math.min(...ws.map(w => w.kg)), hi = Math.max(...ws.map(w => w.kg));
    lo = Math.floor(lo - 1); hi = Math.ceil(hi + 1);
    const X = t => L + (x1 === x0 ? 0.5 : (t - x0) / (x1 - x0)) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    const step = Math.max(1, Math.ceil((hi - lo) / 5));
    let g = "";
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#ddd"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#555">${v}</text>`;
    const pts = ws.map((w, i) => `${X(xs[i])},${Y(w.kg)}`).join(" ");
    g += `<polyline fill="none" stroke="#2e7d46" stroke-width="2" stroke-linejoin="round" points="${pts}"/>`;
    g += ws.map((w, i) => `<circle cx="${X(xs[i])}" cy="${Y(w.kg)}" r="3.5" fill="#2e7d46"/>`).join("");
    g += `<text x="${L}" y="${H - 6}" font-size="11" fill="#555">${fmtDate(ws[0].date)}</text><text x="${W - R}" y="${H - 6}" font-size="11" text-anchor="end" fill="#555">${fmtDate(ws[ws.length - 1].date)}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${g}</svg>`;
  }
  function reportHTML() {
    const ws = sortedWeights(), goal = num(S.profile.goal), hgt = num(S.profile.height);
    const sign = x => (x > 0 ? "−" : x < 0 ? "+" : "±") + r1(Math.abs(x));
    let h = `<header class="rp-head"><h1>Můj postup</h1><div>Přehled ke dni ${fmtDate(todayISO())}</div></header>`;
    if (ws.length) {
      const P = progress(ws, goal), lost = P.start - P.last.kg;
      const cell = (v, l) => `<div class="rp-stat"><b>${v}</b><span>${l}</span></div>`;
      h += `<section><h2>Váha</h2><div class="rp-stats">
        ${cell(r1(P.start) + " kg", "start " + fmtDate(ws[0].date))}${cell(r1(P.last.kg) + " kg", "teď")}${cell(sign(lost) + " kg", "celkem")}
        ${goal ? cell(r1(Math.max(0, P.last.kg - goal)) + " kg", "do cíle " + r1(goal) + " kg") : ""}${P.pace ? cell(r1(P.pace) + " kg", "průměrně za týden") : ""}${hgt ? cell(r1(P.last.kg / (hgt / 100) ** 2), "BMI") : ""}
      </div>${ws.length >= 2 ? reportChart(ws, goal) : ""}
      <table class="rp-t"><tr><th>Datum</th><th>Váha</th><th>Změna</th></tr>${ws.map((w, i) => { const d = i ? w.kg - ws[i - 1].kg : null; return `<tr><td>${fmtDate(w.date)}</td><td>${r1(w.kg)} kg</td><td>${d == null ? "start" : (d > 0 ? "+" : d < 0 ? "−" : "±") + r1(Math.abs(d))}</td></tr>`; }).join("")}</table></section>`;
    }
    const ms = [...S.measures].sort((a, b) => a.date.localeCompare(b.date));
    if (ms.length) {
      const cols = [["pas", "Pas"], ["boky", "Boky"], ["stehno", "Stehno"]];
      const ch = k => { const v = ms.filter(m => m[k] != null); if (v.length < 2) return "–"; return sign(v[0][k] - v[v.length - 1][k]) + " cm"; };
      h += `<section><h2>Míry (cm)</h2><table class="rp-t"><tr><th>Datum</th>${cols.map(c => `<th>${c[1]}</th>`).join("")}</tr>
        ${ms.map(m => `<tr><td>${fmtDate(m.date)}</td>${cols.map(([k]) => `<td>${m[k] != null ? r1(m[k]) : "–"}</td>`).join("")}</tr>`).join("")}
        <tr class="rp-sum"><td>Změna</td>${cols.map(([k]) => `<td>${ch(k)}</td>`).join("")}</tr></table></section>`;
    }
    const Pi = planInfo();
    if (Pi) {
      const today = tOf(todayISO()); let meals = 0, all = 0, full = 0, days = 0, water = 0;
      const marked = Object.keys(S.eaten).filter(k => /^\d{4}-/.test(k) && eatenCount(k)).sort()[0];
      for (let i = 0; i < 30; i++) {
        const t = today - i * DAY_MS, s = Math.round((t - Pi.start) / DAY_MS); if (s < 0 || !marked || iso(t) < marked) break;
        if (pauseOn(iso(t))) continue;
        const d = planDay(t), n = eatenCount(iso(t));
        days++; meals += n; all += d.meals.length; if (n >= d.meals.length) full++; water += S.water[iso(t)] || 0;
      }
      if (days) h += `<section><h2>Dodržování plánu (posledních ${days} ${plural(days, "den", "dny", "dní")})</h2><div class="rp-stats">
        <div class="rp-stat"><b>${r0(pct(meals, all))} %</b><span>snědených jídel podle plánu</span></div>
        <div class="rp-stat"><b>${full}</b><span>${plural(full, "den", "dny", "dní")} celý podle plánu</span></div>
        <div class="rp-stat"><b>${r1(water / days)}</b><span>sklenic vody denně</span></div></div></section>`;
    }
    const wo = [...S.workouts].sort((a, b) => a.date.localeCompare(b.date));
    if (wo.length) {
      const names = [...new Set(wo.flatMap(w => w.ex.map(e => e.n)))];
      const rows = names.map(n => { const v = wo.map(w => w.ex.find(e => e.n === n)).filter(Boolean); const f = v[0], l = v[v.length - 1]; const u = isTime(n) ? " s" : byReps(n) ? " opak." : " kg"; const val = e => isTime(n) || byReps(n) ? Math.max(...e.reps) : e.kg; return `<tr><td>${esc(n)}</td><td>${r1(val(f))}${u}</td><td>${r1(val(l))}${u}</td><td>${v.length}×</td></tr>`; }).join("");
      h += `<section><h2>Fitko · ${wo.length} ${plural(wo.length, "trénink", "tréninky", "tréninků")} od ${fmtDate(wo[0].date)}</h2>
        ${rows ? `<table class="rp-t"><tr><th>Cvik</th><th>Na začátku</th><th>Teď</th><th>Odcvičeno</th></tr>${rows}</table>` : ""}</section>`;
    }
    if (h.indexOf("<section>") < 0) h += `<p>Zatím tu nic není. Zapiš si vážení, míry nebo trénink.</p>`;
    return h;
  }
  // Týden na papír: přehled a pod ním každé jídlo jednou, s porcemi zvlášť a postupem
  function recipesHTML(w) {
    const wk = week(w), a = dayDate(w, 0), D = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"], groups = [];
    wk.days.forEach((d, di) => d.meals.forEach((m, mi) => {
      const g = groups.find(x => x.m.dish === m.dish && x.mi === mi && x.days[x.days.length - 1] === di - 1 && JSON.stringify(x.m.items) === JSON.stringify(m.items));
      if (g) g.days.push(di); else groups.push({ m, mi, days: [di] });
    }));
    const slots = wk.days[0].meals.map(m => m.meal), seen = new Set();
    return `<div class="rp-head"><h1>${esc(wk.name)}</h1><span>${a != null ? `${fmtDM(a)}–${fmtDM(dayDate(w, 6))}` : ""}</span></div>
      <table class="rp-t"><tr><th></th>${slots.map(x => `<th>${esc(x)}</th>`).join("")}</tr>${wk.days.map((d, di) => `<tr><th>${D[di]}</th>${d.meals.map(m => `<td>${esc(m.dish)}</td>`).join("")}</tr>`).join("")}</table>
      ${groups.sort((x, y) => x.days[0] - y.days[0] || x.mi - y.mi).map(({ m, days }) => {
        const n = nutr(m.items), e = catEntry(m.dish), again = seen.has(m.dish), steps = again ? null : window.RECIPES[m.dish] || (e && e.steps); seen.add(m.dish);
        const k = isHus(m) ? 1 + husK() : 1, pot = isHus(m) || days.length > 1;
        return `<section class="rp-rec"><h2>${days.map(d => D[d]).join(" + ")} · ${esc(m.meal)}: ${esc(m.dish)}</h2>
          <table class="rp-t"><tr><th>Surovina</th><th>${me()}</th>${isHus(m) ? `<th>${hus()}</th>` : ""}${pot ? `<th>celkem${days.length > 1 ? ` na ${days.length} dny` : ""}</th>` : ""}</tr>
          ${m.items.filter(i => i[0] && i[1]).map(([f, g]) => `<tr><td>${esc(f)}</td><td>${grams(g)}</td>${isHus(m) ? `<td>${grams(husG(g))}</td>` : ""}${pot ? `<td><b>${grams(g5(g * k * days.length))}</b></td>` : ""}</tr>`).join("")}</table>
          <p>${S.profile.meName ? Cap(me()) : "Moje porce"}: ${r0(n.kcal)} kcal, ${r0(n.b)} g bílkovin.${m.note ? ` ${esc(noteOf(m))}` : ""}</p>
          ${steps && steps.length ? `<ol>${steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : again ? "<p>Postup je výš.</p>" : ""}</section>`;
      }).join("")}`;
  }
  const printReport = () => printHTML(reportHTML());
  // Týden na jeden list: stejné dny vedle sebe mají společný sloupec a každý svůj sloupec gramů
  function dayGroups(wk) {
    const sig = d => JSON.stringify(d.meals.map(m => [m.meal, m.dish, m.items])), out = [];
    wk.days.forEach((d, i) => { const g = out[out.length - 1]; if (g && sig(wk.days[g[0]]) === sig(d)) g.push(i); else out.push([i]); });
    return out;
  }
  const shortFood = n => esc(n.replace(/ \(.*\)$/, "").replace(/ bez kůže a kosti$/, "").replace(/ (nejvyšší jakosti|celozrnný|polotučné 1,5 %|100 %|ve vlastní šťávě)$/, ""));
  function weekPrintHTML(w) {
    const wk = week(w), a = dayDate(w, 0), T = targets(), G = dayGroups(wk), date = i => a != null ? ` ${fmtDM(dayDate(w, i))}` : "";
    const cell = m => { if (!m) return "<td></td>"; const h = isHus(m), n = nutr(m.items);
      return `<td><b class="wp-d">${esc(m.dish)}</b><table class="wp-i"><tr class="wp-n"><td>${r0(n.kcal)} kcal</td><td>${me()}</td>${h ? `<td>${hus()}</td>` : ""}</tr>${m.items.filter(i => i[0] && i[1]).map(([f, g]) => `<tr><td>${shortFood(f)}</td><td>${r0(g)}</td>${h ? `<td>${r0(husG(g))}</td>` : ""}</tr>`).join("")}</table></td>`; };
    return `<div class="rp-head"><h1>${esc(wk.name)}</h1><span>${a != null ? `${fmtDM(a)}–${fmtDM(dayDate(w, 6))} · ` : ""}gramy na jeden den, syrové a suché${T ? ` · ${Cap(me())}: ${r0(T.kcal)} kcal` : ""}${okHusKcal() && S.profile.husMeals === "all" ? ` · ${Cap(hus())}: ${r0(okHusKcal())} kcal` : ""}</span></div>
      <table class="wp" style="--nw:${Math.max(3.6, .7 * Math.max(nameOf("meName", "já").length, nameOf("husName", "manžel").length) + .6).toFixed(1)}em"><tr><th></th>${G.map(g => `<th>${g.map(i => `${DAY_SHORT[i]}${date(i)}`).join(" + ")}</th>`).join("")}</tr>
      ${wk.days[0].meals.map((x, mi) => `<tr><th>${esc(x.meal)}</th>${G.map(g => cell(wk.days[g[0]].meals[mi])).join("")}</tr>`).join("")}
      <tr class="wp-sum"><th>Celkem</th>${G.map(g => { const n = nutr(wk.days[g[0]].meals.flatMap(m => m.items)); const all = wk.days[g[0]].meals.every(isHus), h = all && nutr(wk.days[g[0]].meals.flatMap(m => m.items.map(([f, x]) => [f, husG(x)])));
        return `<td>${all ? `${Cap(me())}: ` : ""}${r0(n.kcal)} kcal, ${r0(n.b)} g bílkovin${h ? `<br>${Cap(hus())}: ${r0(h.kcal)} kcal, ${r0(h.b)} g bílkovin` : ""}</td>`; }).join("")}</tr></table>`;
  }
  // Nákup na papír: jen to, co ještě není v košíku
  function shopPrintHTML() {
    const w = S.week, agg = firstList(w), late = lateList(w), done = S.shop[w] || {}, a = dayDate(w, 0, true), dep = {}, P = shopCost(), bags = bagCount(w);
    Object.keys(agg).filter(n => !done[n]).sort((x, y) => x.localeCompare(y, "cs")).forEach(n => (dep[FOOD[n].dep] = dep[FOOD[n].dep] || []).push(n));
    const li = (n, q, g) => `<li><i></i><span>${esc(n)}${g ? ` <small>${g}</small>` : ""}</span><b>${q}</b></li>`;
    const ex = (S.shopExtra[w] || []).filter(x => !x.done), lk = lateKeys(w).filter(n => !done[n + LATE]), sp = spices(w).filter(x => !done[x.n]);
    return `<div class="rp-head"><h1>Nákup: ${esc(week(w).name)}</h1><span>${a != null ? `${fmtDM(a)}–${fmtDM(dayDate(w, 6, true))}` : ""}${P.left ? ` · asi ${kc(P.left)}` : ""}</span></div>
      <div class="sp">${DEP_ORDER.filter(d => dep[d]).map(d => `<section><h2>${esc(d)}</h2><ul>${dep[d].map(n => li(n.replace(/ \((syrov|such|mražen|bez slupky).*\)$/, ""), esc(qtyOf(n, agg[n].me + agg[n].hus)), grams(agg[n].me + agg[n].hus))).join("")}</ul></section>`).join("")}
      ${lk.length ? `<section><h2>Dokup ${lateDay(w)}</h2><ul>${lk.map(n => li(n.replace(/ \(.*\)$/, ""), esc(qtyOf(n, 0, late[n].k)), grams(late[n].g))).join("")}</ul></section>` : ""}
      ${sp.length ? `<section><h2>Koření a dochucení</h2><ul>${sp.map(x => li(x.n, "")).join("")}</ul></section>` : ""}${ex.length || bags && !done[BAGS] ? `<section><h2>Další</h2><ul>${bags && !done[BAGS] ? li(BAGS, `${bags} ks`) : ""}${ex.map(x => li(x.n, "")).join("")}</ul></section>` : ""}</div>`;
  }
  // Co kdy uvařit na papír. Večery podle poznámek u jídel: oběd s „Uvař už“ se vaří večer předem, maso se vyndá z mrazáku o večer dřív.
  const RAW = /\(syrov|^(Treska|Krevety)/, isFrozen = n => /mražen|^(Treska|Krevety)/i.test(n);
  function cookPlan(w, mon) {
    const wk = mon == null ? week(w) : week(w, mon), t = mon == null ? dayDate(w, 0) : mon, bags = S.meat[meatKey(t, w)] ? meatBags(wk) : null, D = Array.from({ length: 8 }, () => ({ cook: [], thaw: {}, prep: [] })), keep = {}, freeze = {};
    const put = (o, n, g) => { o[n] = (o[n] || 0) + g; };
    wk.days.forEach((day, d) => cookInfo(wk, d).cook.forEach(c => {
      const mi = day.meals.indexOf(c.m), eve = !isMain(c.m) || mi === 2 && !bags && /^Uvař už/.test(c.m.note || ""), at = eve ? d - 1 : d; // -1 = neděle před začátkem týdne
      (isMain(c.m) ? D[at + 1].cook : D[at + 1].prep).push(Object.assign({ d, eve, lunch: mi === 2 }, c));
      if (!bags && isMain(c.m)) c.m.items.forEach(([n, g]) => { if (!g || !RAW.test(n)) return; g *= c.mult;
        if (at > 0 || at === 0 && isFrozen(n)) put(D[at].thaw, n, g); if (!isFrozen(n)) put(at > 0 ? freeze : keep, n, g); });
    }));
    if (bags) bags.forEach(b => b.days.forEach(d => { if (d) put(D[d].thaw, b.food, b.g); }));
    return { D, keep, freeze, bags: !!bags };
  }
  function cookPrintHTML(w) {
    const wk = week(w), a = dayDate(w, 0), P = cookPlan(w), T = targets(), L = lateKeys(w), late = lateList(w);
    const short = n => searchName(n).toLowerCase(), amt = (n, g) => `${esc(short(n))} ${n === "Vejce" ? `${Math.max(1, Math.round(g / FOOD[n].pc))} ks` : grams(g5(g))}`, spice = m => { const x = window.spicesFor([m], d => window.RECIPES[d] || (catEntry(d) || {}).steps).map(y => y.n.toLowerCase()); return x.length ? ` Dochuť: ${esc(x.join(", "))}.` : ""; }, list = o => Object.keys(o).map(n => `${esc(short(n))} ${grams(g5(o[n]))}`).join(", "), p = x => `<p>${x}</p>`;
    const cookLine = c => { const sv = /sous-vide/i.test(c.m.dish) && svOf(c.m.dish, c.m.items), s = sv && sv.times[Math.min(1, sv.times.length - 1)], two = c.days === 2, items = c.m.items.filter(i => i[0] && i[1]);
      return p(`<b>${c.lunch && !c.eve ? "Na oběd" : "Večer"}: ${esc(c.m.dish)}</b> ${two ? `na ${DAY_SHORT[c.d]} a ${DAY_SHORT[c.d + 1]}` : `na ${DAY_SHORT[c.d]}`}: ${items.map(([n, g]) => amt(n, g * c.mult)).join(", ")}.${spice(c.m)}${s ? ` Sous-vide ${sv.t} °C, ${s[1]} (maso ${s[0]}).` : ""}${two && sv ? " Maso na druhý den nech v sáčku a zchlaď ho 30 minut ve vodě s ledem." : ""}${two && c.eve && items.some(([n]) => /rýže/i.test(n)) ? " Rýži na druhý den zamraz." : ""}`); };
    const prepLine = c => p(`<b>Připrav ${c.m.meal === "Snídaně" ? "snídani" : "svačinu"}: ${esc(c.m.dish)}</b> na ${DAY_SHORT[c.d]}${c.days === 2 ? ` a ${DAY_SHORT[c.d + 1]}` : ""}. ${esc(noteOf(c.m))} <span class="cp-s">Celkem ${c.m.items.filter(i => i[0] && i[1]).map(([n, g]) => amt(n, g * c.mult)).join(", ")}.${spice(c.m)}</span>`);
    const day = (x, i) => { const d = i - 1, th = Object.keys(x.thaw).length, act = d < 0 ? [] : [d === weighDayNum() ? "ráno nalačno se zvaž" : "", trainerDayList().includes(d) ? "fitko s trenérem" : gymDayList().includes(d) ? "fitko" : "", walkDayList().includes(d) ? "procházka" : ""].filter(Boolean);
      const body = [act.length ? p(esc(Cap(act.join(", "))) + ".") : "", d === 3 && L.length ? p(`<b>Dokup:</b> ${L.map(n => `${esc(short(n))} ${esc(qtyOf(n, 0, late[n].k))}`).join(", ")}.`) : "", ...x.cook.map(cookLine), ...x.prep.map(prepLine), th ? p(`<b>Z mrazáku do lednice:</b> ${list(x.thaw)}.`) : ""].join("");
      return `<section><h2>${d < 0 ? "Neděle předem" : DAY_NAMES[d]}${a != null ? ` ${fmtDM(a + d * DAY_MS)}` : ""}</h2>${body || p("Nevaříš, všechno máš hotové.")}${body && d >= 0 && !x.cook.length ? p("Dnes nic nevaříš.") : ""}</section>`; };
    const buy = [Object.keys(P.keep).length ? `V lednici nech: ${list(P.keep)}. Zkontroluj, že datum spotřeby vydrží do dne vaření.` : "", Object.keys(P.freeze).length ? `Do mrazáku: ${list(P.freeze)}.` : ""].filter(Boolean).join(" ");
    return `<div class="rp-head"><h1>Co kdy uvařit: ${esc(wk.name)}</h1><span>${a != null ? `${fmtDM(a)}–${fmtDM(dayDate(w, 6))} · ` : ""}množství je celkem: ${me()} + ${hus()}</span></div>
      ${buy ? `<div class="cp-n"><b>Po nákupu:</b> ${buy}</div>` : ""}<div class="cp">${P.D.map(day).join("")}</div>
      <div class="cp-n">Hotové jídlo dej do lednice nejpozději do hodiny. Druhý den ho prohřej, až se z něj kouří. Časy v sous-vide platí pro rozmražené maso uvedené tloušťky, pro silnější kus se podívej k receptu.${P.bags ? " Sáčky z mrazáku se vaří až v den jídla." : ""}</div>`;
  }
  // ---------- neděle na jedné obrazovce: co vyndat, objednat, uklidit, uvařit a dát do krabiček ----------
  // S.sunday[pondělí] = { krok: 1 }. Připravuje se vždycky týden, který začíná nejbližší pondělí.
  function sunTarget() {
    const P = planInfo(), next = addDays(mondayOf(tOf(todayISO())), 7); if (!P) return { w: S.week, mon: null, key: iso(next) };
    const mon = Math.max(next, P.start), A = planAt(mon); return { w: A.w, mon, key: iso(mon), soon: mon === next };
  }
  const withWeek = (w, f) => { const o = S.week; S.week = w; try { return f(); } finally { S.week = o; } };
  function sunSteps(X = sunTarget()) {
    const { w, mon } = X, P = cookPlan(w, mon), need = {}, needs = {}, out = [], low = n => searchName(n).toLowerCase(), L = o => o.map(([n, g]) => `${low(n)} ${grams(g5(g))}`).join(", ");
    const home = n => !!S.pantry[n] || enough(n, mon) || stockAt(n, mon, needs) > 0;
    for (const o of [P.keep, P.D[0].thaw]) for (const n in o) need[n] = (need[n] || 0) + o[n];
    const thaw = Object.entries(need).filter(([n]) => home(n)), // poznámka z chatu říká i počet kusů, váha je bez kosti
      pcs = [...P.D[0].cook, ...P.D[1].cook].filter(c => c.m.items.some(([n, g]) => g && thaw.some(x => x[0] === n))).flatMap(c => (c.m.note || "").split(/(?<=\.)\s+/).filter(x => /\d+ kus/.test(x))).join(" "), bought = o => Object.entries(o).filter(([n]) => !home(n)), keep = bought(need), freeze = bought(P.freeze);
    if (P.bags) { const b = Object.keys(P.D[0].thaw).length; out.push(["thaw", "🧊", "Zkontroluj sáčky s masem", `Sáčky na pondělí patří do lednice${b ? "" : ", ostatní do mrazáku"}.`, `<button type="button" class="btn sec" data-meat>Maso na týden</button>`]); }
    else if (thaw.length) out.push(["thaw", "🧊", "Hned ráno z mrazáku do lednice", `${L(thaw)}.${pcs ? ` ${pcs}` : ""} Dej ho na talíř na spodní polici, větší kus může rozmrzat celý den.`]);
    const c = withWeek(w, () => ({ n: shopCounts(), p: shopCost() })), left = c.n.total - c.n.done;
    out.push(["buy", "🛒", "Objednat nákup", left ? `Zbývá ${left} ${plural(left, "položka", "položky", "položek")}${c.p.left ? `, asi ${kc(c.p.left)}` : ""}.` : "Všechno je odškrtnuté.", `<button type="button" class="btn sec" data-sungo="shop">Otevřít nákup</button>`, !left]);
    if (keep.length || freeze.length) out.push(["store", "❄️", "Po nákupu ukliď maso", [keep.length ? `V lednici nech: ${L(keep)}.` : "", freeze.length ? `Do mrazáku po porcích na jeden den: ${L(freeze)}.` : "", "Rozmrazené maso znovu nemraz."].filter(Boolean).join(" ")]);
    const amt = c => c.m.items.filter(i => i[0] && i[1]).map(([n, g]) => `${low(n)} ${n === "Vejce" ? `${Math.max(1, Math.round(g * c.mult / FOOD[n].pc))} ks` : grams(g5(g * c.mult))}`).join(", "), D = ["pondělí", "úterý"], when = c => c.days === 2 ? "na pondělí a úterý" : "na pondělí";
    P.D[0].cook.forEach((c, i) => out.push([`cook${i}`, "🍳", `Uvařit: ${c.m.dish}`, `${Cap(when(c))}, ${c.m.meal.toLowerCase()}. Celkem ${amt(c)}.`, `<button type="button" class="btn sec" data-sunrec="${i}">📖 Postup</button>`]));
    if (P.D[0].cook.length) out.push(["box", "📦", "Do krabiček", `${P.D[0].cook.map(c => `${c.m.dish} ${when(c)}`).join(", ")}. Do lednice nejpozději do hodiny po uvaření.${P.D[0].cook.some(c => c.days === 2 && c.m.items.some(([n, g]) => g && /rýže/i.test(n))) ? " Rýži na úterý zamraz." : ""}`]);
    P.D[0].prep.forEach((c, i) => out.push([`prep${i}`, "🥣", `Večer připravit: ${c.m.dish}`, `${Cap(when(c))}, ${c.m.meal.toLowerCase()}. ${noteOf(c.m)} Celkem ${amt(c)}.`]));
    return out.map(([id, icon, name, text, btn = "", auto]) => ({ id, icon, name, text, btn, ok: !!auto || !!(S.sunday[X.key] || {})[id] }));
  }
  function showSunday(focus) {
    const X = sunTarget(), l = sunSteps(X), n = l.filter(x => x.ok).length, morn = [weighDayNum() === 0 ? "ráno nalačno vážení" : "", trainerDayList().includes(0) ? "fitko s trenérem" : gymDayList().includes(0) ? "fitko" : ""].filter(Boolean);
    openLearn(`<div id="learn" class="sunday"><h2 tabindex="-1">🗓️ Neděle krok za krokem</h2><p class="small muted">Příprava na ${esc(week(X.w).name)}${X.mon == null ? "" : ` od ${fmtDM(X.mon)}`} · hotovo ${n} z ${l.length}.</p><div class="lbar"><i style="width:${pct(n, l.length)}%"></i></div>
      <ol class="sunlist">${l.map(x => `<li class="${x.ok ? "done" : ""}"><label><input type="checkbox" data-sun="${x.id}"${x.ok ? " checked" : ""}><span><b>${x.icon} ${esc(x.name)}</b><span class="small">${nbUnits(esc(x.text))}</span></span></label>${x.ok ? "" : x.btn}</li>`).join("")}</ol>
      ${n === l.length ? `<p class="note">🎉 <b>Hotovo, na pondělí máš připraveno.</b></p>` : ""}${morn.length ? `<p class="small"><b>V pondělí:</b> ${morn.join(", ")}.</p>` : ""}</div>`);
    const f = focus && $(`[data-sun="${focus}"]`); if (f) { f.focus(); f.scrollIntoView({ block: "nearest" }); }
  }
  // V sobotu a v neděli nahoře v jídelníčku, dokud není všechno hotové
  function sundayBanner() {
    const wd = (new Date(tOf(todayISO())).getDay() + 6) % 7, X = wd >= 5 ? sunTarget() : null; if (!X || !X.soon || pauseOn(X.key)) return "";
    const l = sunSteps(X), n = l.filter(x => x.ok).length; if (n === l.length) return "";
    return `<div class="card notice small no-print" id="sundayBanner"><span>🗓️ <b>${wd === 5 ? "Zítra příprava" : "Dnes příprava"} na nový týden.</b> ${n ? `Hotovo ${n} z ${l.length}.` : `${l.length} ${plural(l.length, "krok", "kroky", "kroků")} na jedné obrazovce.`}</span> <button class="btn sec" data-sunday>Otevřít</button></div>`;
  }
  $("#modal").addEventListener("change", e => {
    const id = e.target.dataset.sun; if (!id) return;
    const k = sunTarget().key, on = e.target.checked;
    S.sunday = { ...S.sunday, [k]: { ...S.sunday[k], [id]: on ? 1 : 0 } }; save(); showSunday(id); if (S.tab === "plan") render();
  });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-sungo], [data-sunrec], .sunday [data-meat]"); if (!b) return;
    const X = sunTarget();
    if (b.dataset.sungo) { $("#modal").close(); S.week = X.w; return setTab("shop"); }
    if (b.dataset.sunrec) { const c = cookPlan(X.w, X.mon).D[0].cook[+b.dataset.sunrec]; return showRecipe(c.m.dish, c.m, c.days); }
    meatW = X.w; showMeat();
  });
  const sheet = html => `<div class="sheet">${html.replace(/(\d|\d,\d) (g|kg|l|ks|min|h|kcal|°C|cm)(?![a-zá-ž])/g, "$1\u00a0$2")}</div>`; // číslo a jednotka zůstanou na jednom řádku
  // Největší písmo, se kterým se list vejde na jednu A4 (podle okrajů v @page). Když se nevejde ani nejmenší čitelné, zůstane základní a pokračuje na další stranu.
  function fitSheet(r, wide) {
    const el = r.querySelector(".sheet"); if (!el) return;
    const mm = 96 / 25.4, W = (wide ? 281 : 186) * mm, H = (wide ? 194 : 273) * mm * .97; // 3 % rezerva na jiné písmo v telefonu
    r.style.cssText = `display:block;position:absolute;left:0;top:0;visibility:hidden;width:${W}px`;
    const ok = z => { el.style.setProperty("--z", z); return el.offsetHeight <= H && el.scrollWidth <= W + 1; };
    let lo = 1.8; while (lo > .85 && !ok(lo)) lo = Math.round(lo * 100 - 1) / 100; // odshora: sloupce se lámou skokem, půlení intervalu by větší písmo minulo
    if (!ok(lo)) lo = 1;
    el.style.setProperty("--z", lo.toFixed(3)); r.style.cssText = "";
  }
  function printHTML(html, wide) {
    let r = $("#report"); if (!r) { r = document.createElement("div"); r.id = "report"; document.body.appendChild(r); }
    r.innerHTML = html; r.classList.toggle("wide", !!wide); fitSheet(r, wide);
    document.body.classList.add("printing-report");
    const done = () => { document.body.classList.remove("printing-report"); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    setTimeout(() => window.print(), 50);
  }

  // ---------- fitko ----------
  let gymOpen = false, gymSel = null, walkKind = null, gymEdit = false;
  const kgStr = x => r1(x) + " kg";
  const isBand = n => (window.GYM_LOAD[n] || [])[1] === "guma"; // u gumy se váha nezapisuje
  const noKg = n => isBand(n) || ((window.GYM_LOAD[n] || [])[1] === "bez závaží" && !window.GYM_LOAD[n][2]);
  const byReps = n => !isTime(n) && (window.GYM_LOAD[n] || [])[2] === 0; // zlepšení se pozná podle opakování, ne podle váhy
  // Cílová opakování: na strojích, s gumou a s lehkými činkami 15, s jednoručkami a vlastní vahou 12. min = pod tím ubrat, next = kolik zkusit po přidání váhy.
  const goalReps = n => /stroji|kladk|leg press|gum|1,5 kg/i.test(n) ? { max: 15, min: 10, next: 12, after: "10–12×", down: "12–15×" } : { max: 12, min: 8, next: 10, after: "8–10×", down: "10–12×" };
  // Jak těžké to bylo: 1 lehké, 2 akorát, 3 těžké (nepovinné, u cviku jako f)
  const FEEL = [["1", "😌 Lehké"], ["2", "👌 Akorát"], ["3", "🥵 Těžké"]], feelName = f => f ? ["lehké", "akorát", "těžké"][f - 1] : "";
  // Když je cvik lehký: první rada při splněném cíli, poslední o 5 opakování výš (u výdrže od 60 vteřin)
  const harder = (n, more) => { const h = window.GYM_HARDER[n]; return h ? h[more ? h.length - 1 : 0] : ""; };
  const mustDrop = (n, lo, kg, step) => lo < goalReps(n).min && kg > step && step;
  // Co s tím příště, ukáže se hned po klepnutí
  function feelNote(n, x) {
    const lo = Math.min(...x.reps.filter(r => r > 0)), step = (window.GYM_LOAD[n] || [0, 0, 2.5])[2], t = isTime(n), R = goalReps(n);
    if (x.f === 3) return !t && mustDrop(n, lo, x.kg, step) ? "Příště uberu váhu." : "Příště zůstaneš na stejném a nic nepřidám.";
    if (x.f === 1) return t ? "Příště zkusíš o 10 sekund víc." : lo < R.min ? "Příště zkusíš víc opakování." : step && (x.kg > 0 || !harder(n)) ? "Příště přidáme váhu." : isBand(n) ? "Příště zkus silnější gumu, nebo cvič pomaleji." : lo >= R.max ? "Příště ti poradím, jak si cvik ztížit." : "Příště zkusíš víc opakování.";
    return "Tak to má být.";
  }
  // Rada k váze: podle posledního záznamu. Cílový počet opakování ve všech sériích = přidat.
  function loadTip(n, L) {
    const I = window.GYM_LOAD[n], t = isTime(n), step = I ? I[2] : 2.5;
    if (!L) return t ? "Začni na 20 sekundách a přidávej postupně." : isBand(n) ? "Začni s nejlehčí gumou." : /1,5 kg/.test(n) ? "Cvič pomalu, cíl je 3× 15." : !I || !I[1] ? "Začni lehce a první sérii ber jako zkoušku." : I[1] === "bez závaží" ? "Začni bez závaží." : `Začni zhruba s ${I[1]}. První sérii zkus na lehko.`;
    const reps = L.e.reps.filter(r => r > 0), lo = Math.min(...reps), kg = L.e.kg, F = L.e.f, days = (tOf(todayISO()) - tOf(L.w.date)) / DAY_MS;
    if (!reps.length) return "";
    if (lightOn()) { const s = lightSug(n, L); return `🌿 Lehčí týden: stačí 2 série po ${s.reps}${t ? " s" : ""}${t || noKg(n) || !s.kg ? "" : ` s ${kgStr(s.kg)}`}.`; }
    if (t) return days > 21 ? `Po pauze začni kratší dobou, třeba ${Math.max(10, r5(lo * .7))} s.` : F === 3 ? `Minule to bylo těžké. Zůstaň na ${lo} s.` : F === 1 && lo < 45 ? `Minule to bylo lehké. Dnes zkus ${Math.min(45, lo + 10)} s.` : lo >= 45 ? `Výborně! ${harder(n, lo >= 60) || "Zkus vydržet o 5 s déle."}` : `Dnes zkus ${lo + 5} s.`;
    if (days > 21 && step === 0) return "Po pauze začni v klidu, stačí 10 opakování.";
    if (days > 21 && kg > 0) return `Po pauze uber, zkus asi ${kgStr(Math.max(step || 1, Math.floor(kg * .8 / (step || 1)) * (step || 1)))}.`;
    const R = goalReps(n);
    if (F === 3 && !mustDrop(n, lo, kg, step)) return `Minule to bylo těžké. Zůstaň ${isBand(n) ? "u stejné gumy" : kg > 0 ? `na ${kgStr(kg)}` : "bez závaží"} a stačí ${lo} opakování. Přidáš, až to půjde líp.`;
    const more = harder(n, lo >= R.max + 5);
    if (more && step && !kg && (lo >= R.max || F === 1 && lo >= R.min)) return `${lo >= R.max ? "Výborně!" : "Minule to bylo lehké."} ${more} Ve fitku můžeš zkusit přidat ${kgStr(step)}.`;
    if (F === 1 && lo >= R.min && lo < R.max && (step || isBand(n))) return `Minule to bylo lehké. ${isBand(n) ? `Zkus silnější gumu. Když ji nemáš: ${more}` : `Dnes zkus ${kgStr(kg + step)}, klidně jen ${R.after}.`}`;
    if (lo >= R.max) return isBand(n) ? `Výborně! ${lo >= R.max + 5 ? "" : "Vezmi silnější gumu. Když ji nemáš: "}${more}` : !step ? `Výborně! ${more || "Cvič pomaleji nebo přidej 2 opakování."}` : kg > 0 ? `Přidej! Dnes zkus ${kgStr(kg + step)}, klidně jen ${R.after}.` : `Bez závaží ti to jde. Zkus přidat ${kgStr(step)}, klidně jen ${R.after}.`;
    if (lo < R.min && kg > step && step) return `Bylo to těžké. Uber na ${kgStr(kg - step)} a dej ${R.down}.`;
    return `Zůstaň ${isBand(n) ? "u stejné gumy" : kg > 0 ? `na ${kgStr(kg)}` : "bez závaží"} a zkus o 1–2 opakování víc, cíl je 3× ${R.max}.`;
  }
  const r5 = x => Math.round(x / 5) * 5;
  // ---------- osobní rekordy: nejvyšší váha, u vlastní váhy, gumy a výdrže nejvíc opakování nebo vteřin ----------
  const recVal = e => { const reps = (e.reps || []).filter(r => r > 0); return !reps.length ? 0 : isTime(e.n) || noKg(e.n) || byReps(e.n) ? Math.max(...reps) : e.kg || 0; };
  const recStr = (n, v) => isTime(n) ? `${v} s` : noKg(n) || byReps(n) ? `${v} opakování` : kgStr(v);
  function records(ws = S.workouts) {
    const R = {};
    for (const w of [...ws].sort((a, b) => a.date.localeCompare(b.date))) for (const e of w.ex || []) { const v = recVal(e); if (v && (!R[e.n] || v > R[e.n].v)) R[e.n] = { v, date: w.date, first: !R[e.n] }; }
    return R;
  }
  // Rekord je až překonání staršího záznamu, první zápis se nepočítá
  function newRecords(ex) { const R = records(); return ex.filter(e => R[e.n] && recVal(e) > R[e.n].v); }
  const recLabel = l => l.length ? ` 🏆 Rekord: ${l[0].n.replace(/ \(.*\)$/, "")} ${recStr(l[0].n, recVal(l[0]))}${l.length > 1 ? ` a ${l.length - 1} další` : ""}` : "";
  // ---------- měsíční test kondice: S.kond[datum] = { z, l, r, at }, smazané má jen at ----------
  const KOND = [["z", "🪑", "Vstávání ze židle za 30 vteřin", "×", "Ruce zkřížené na prsou. Počítej každé úplné postavení."], ["l", "🧱", "Opora o kuchyňskou linku", "s", "Předloktí o linku, tělo rovné jako prkno. Skonči, když se prohneš v bedrech."], ["r", "🦩", "Stoj na jedné noze", "s", "Vedle zdi, měř horší nohu. Po 60 vteřinách můžeš skončit."]];
  const kondRows = () => Object.keys(S.kond).filter(d => okDate(d) && KOND.some(([k]) => S.kond[d][k] > 0)).sort();
  let KT = 0, kondTick = null;
  function kondCard() {
    const l = kondRows(), last = l[l.length - 1], ago = last ? Math.round((tOf(todayISO()) - tOf(last)) / DAY_MS) : null, now = S.kond[todayISO()] || {};
    const cmp = KOND.map(([k, i, n, u]) => { const a = l.filter(d => S.kond[d][k] > 0); if (!a.length) return ""; const f = S.kond[a[0]][k], z = S.kond[a[a.length - 1]][k], d = z - f; return `<tr><td>${i} ${n}</td><td>${a.length > 1 ? `${f} → ` : ""}<b>${z} ${u}</b></td><td class="${d > 0 ? "neg" : ""}">${a.length > 1 ? d > 0 ? "+" + d : d < 0 ? "−" + -d : "±0" : ""}</td></tr>`; }).join("");
    return `<div class="card" id="kond"><h2>📏 Měsíční test kondice</h2><p class="small muted">Tři minuty doma, jednou za měsíc. Uvidíš, že sílíš, i když váha zrovna stojí.</p>
      ${cmp ? `<table class="wlist">${cmp}</table>` : ""}<p class="small">${ago == null ? "První test udělej, až budeš odpočatá. Je to jen tvoje výchozí číslo." : ago >= 28 ? `<b>Naposledy před ${ago} dny. Je čas na další.</b>` : ago ? `Další test za ${28 - ago} ${plural(28 - ago, "den", "dny", "dní")}.` : "Dnes máš zapsáno. 💪"}</p>
      <details class="howto"><summary>${ago === 0 ? "Upravit dnešní test" : "Udělat test"}</summary><p class="small">Nejdřív se 3 minuty projdi. Co tě bolí, vynech a políčko nech prázdné.</p>
        <div class="row"><button type="button" class="btn sec" data-kond="t">⏱️ Spustit stopky</button><b id="kondT" role="timer">0:00</b></div><p class="small muted">Po 30 vteřinách pípnou, to je konec vstávání ze židle.</p>
        <form id="kondForm">${KOND.map(([k, i, n, u, how]) => `<label class="clrow"><span>${i} ${n} (${u === "s" ? "vteřiny" : "počet"})<br><span class="small muted">${how}</span></span><input class="inp" type="number" inputmode="numeric" min="0" max="999" name="${k}" value="${now[k] || ""}"></label>`).join("")}<button class="btn wide">Uložit test</button></form>
        ${last ? `<button type="button" class="btn sec wide" data-kond="del" style="margin-top:8px">Smazat test z ${fmtDate(last)}</button>` : ""}</details></div>`;
  }
  const kondDraw = () => { clearInterval(kondTick); KT = 0; const c = $("#kond"); if (c) c.outerHTML = kondCard(); };
  $("#view").addEventListener("submit", e => {
    if (e.target.id !== "kondForm") return; e.preventDefault(); const f = new FormData(e.target), o = { at: Date.now() };
    for (const [k] of KOND) { const x = Math.round(+f.get(k)); if (x > 0 && x < 1000) o[k] = x; }
    if (!KOND.some(([k]) => o[k])) return say("Vyplň aspoň jedno číslo.");
    S.kond[todayISO()] = o; save(); kondDraw(); say("Test uložený 💪");
  });
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-kond]"); if (!b) return;
    if (b.dataset.kond === "del") { const d = kondRows().pop(), old = S.kond[d]; S.kond[d] = { at: Date.now() }; save(); kondDraw(); return say(`Smazáno z ${fmtDate(d)}`, () => { S.kond[d] = Object.assign({}, old, { at: Date.now() }); save(); kondDraw(); }); }
    audioOn(); clearInterval(kondTick);
    if (KT) { KT = 0; b.textContent = "⏱️ Spustit stopky"; return; }
    KT = Date.now(); let beeped = false; b.textContent = "⏹️ Zastavit"; $("#kondT").textContent = "0:00";
    kondTick = setInterval(() => { const el = $("#kondT"); if (!el || !KT) { KT = 0; return clearInterval(kondTick); } const s = Math.floor((Date.now() - KT) / 1000); el.textContent = mmss(s); if (s >= 30 && !beeped) { beeped = true; gwBeep(); } }, 250);
  });
  function recordsCard() {
    const R = Object.entries(records()).sort((a, b) => b[1].date.localeCompare(a[1].date) || a[0].localeCompare(b[0], "cs")), from = iso(tOf(todayISO()) - 7 * DAY_MS);
    return `<div class="card" id="records"><h2>🏆 Moje rekordy</h2>${R.length ? `<table class="wlist">${R.map(([n, r]) => `<tr><td>${esc(n)}${!r.first && r.date > from ? ` <span class="pill ok">nový</span>` : ""}</td><td><b>${recStr(n, r.v)}</b></td><td class="small muted">${fmtDM(tOf(r.date))}</td></tr>`).join("")}</table>` : `<p class="small muted">Tady uvidíš, co nejvíc jsi zvedla. Rekordy se počítají samy z uložených tréninků.</p>`}</div>`;
  }
  // ---------- lehčí týden: po šesti týdnech cvičení bez pauzy ----------
  const LIGHT_AFTER = 6, monISO = (n = 0) => iso(addDays(weekOf(tOf(todayISO())), n * 7));
  function lightOn() { return S.light[monISO()] === true; }
  function hardWeeks() { let n = 0; for (let i = 1; i < 60; i++) { const a = monISO(-i), b = monISO(1 - i); if (S.light[a] === true || !S.workouts.some(w => w.date >= a && w.date < b)) break; n++; } return n; }
  function lightCard() {
    if (lightOn()) return `<div class="card notice" id="light"><span><b>🌿 Máš lehčí týden.</b> Appka počítá se 2 sériemi a váhou zhruba o třetinu menší. Trenérovi to řekni taky.</span> <button type="button" class="btn sec" data-light="off">Vypnout</button></div>`;
    const n = hardWeeks(); if (n < LIGHT_AFTER || S.light[monISO()] !== undefined || S.light[monISO(-1)] === "ne") return "";
    return `<div class="card notice" id="light"><span><b>🌿 Čas na lehčí týden?</b> Cvičíš už ${n} týdnů v kuse. Týden s menší váhou dá svalům a kloubům odpočinout, o sílu nepřijdeš.</span> <span class="row"><button type="button" class="btn" data-light="on">Zapnout</button><button type="button" class="btn sec" data-light="no">Teď ne</button></span></div>`;
  }
  // Lehčí trénink: váha asi o třetinu dolů, výdrž také
  function lightSug(n, L) {
    const step = (window.GYM_LOAD[n] || [0, 0, 2.5])[2] || 0, reps = L.e.reps.filter(r => r > 0), lo = reps.length ? Math.min(...reps) : 10;
    return isTime(n) ? { kg: 0, reps: Math.max(10, r5(lo * .7)) } : { kg: step ? Math.floor(L.e.kg * .7 / step) * step : L.e.kg, reps: Math.min(12, lo) };
  }
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-light]"); if (!b) return; const a = b.dataset.light;
    withUndo(a === "on" ? "Lehčí týden je zapnutý 🌿" : a === "off" ? "Lehčí týden je vypnutý" : "Dobře, připomenu to později", () => { S.light[monISO()] = a === "on" ? true : a === "off" ? false : "ne"; });
  });
  // S čím začít sérii v průvodci. Drží se stejných pravidel jako rada loadTip.
  function suggest(n, L) {
    const I = window.GYM_LOAD[n], t = isTime(n), step = I ? I[2] : 2.5, R = goalReps(n), reps = L ? L.e.reps.filter(r => r > 0) : [];
    if (!reps.length) { const m = /^\d+(,\d+)?/.exec(I ? I[1] : ""); return { kg: m ? +m[0].replace(",", ".") : 0, reps: t ? 20 : R.max }; }
    if (lightOn()) return lightSug(n, L);
    const lo = Math.min(...reps), kg = L.e.kg, F = L.e.f, long = (tOf(todayISO()) - tOf(L.w.date)) / DAY_MS > 21;
    if (t) return { kg: 0, reps: long ? Math.max(10, r5(lo * .7)) : lo >= 45 || F === 3 ? lo : F === 1 ? Math.min(45, lo + 10) : lo + 5 };
    if (long && step === 0) return { kg, reps: 10 };
    if (long && kg > 0) return { kg: Math.max(step || 1, Math.floor(kg * .8 / (step || 1)) * (step || 1)), reps: R.next };
    if (F === 3 && !mustDrop(n, lo, kg, step)) return { kg, reps: lo };
    if (lo >= R.max || F === 1 && lo >= R.min && step) return step ? { kg: kg + step, reps: R.next } : { kg, reps: lo + 2 };
    if (lo < R.min && kg > step && step) return { kg: kg - step, reps: R.next };
    return { kg, reps: Math.min(R.max, lo + 1) };
  }
  const lastRec = n => { const w = S.workouts.filter(x => !x.light && (x.ex || []).some(e => e.n === n)).sort((a, b) => a.date.localeCompare(b.date)).pop(); return w ? { w, e: w.ex.find(e => e.n === n) } : null; };

  // ---------- můj týden pohybu ----------
  function moveWeekCard() {
    const mon = weekOf(tOf(todayISO())), P = planInfo(), wk = P ? P.wk : 0, G = gymDayList(), T = trainerDayList(), W = walkDayList(), H = dayList("homeDays");
    const cells = DAY_SHORT.map((d, i) => {
      const t = addDays(mon, i), key = iso(t), w = S.workouts.filter(x => x.date === key), min = walkMin(key), fixed = G.includes(i) || T.includes(i);
      const plan = [T.includes(i) ? ["🏋️", "trenér"] : G.includes(i) ? ["🏋️", "fitko"] : null, W.includes(i) ? ["🚶", "chůze"] : null, H.includes(i) ? ["🏠", "doma"] : null].filter(Boolean);
      const off = !!pauseOn(key); if (off) plan.length = 0;
      const done = w.length || min, label = off ? "pauza" : plan.map(x => x[1]).join(" a ") || "volno";
      return `<button type="button" class="mday${key === todayISO() ? " today" : ""}${done ? " done" : ""}" data-mday="${i}"${fixed ? " disabled" : ""} aria-label="${DAY_SHORT[i]}: ${label}${done ? ", hotovo" : ""}"><b>${d}</b><span>${off ? "⏸️" : plan.map(x => x[0]).join("") || "·"}</span><small>${done ? "✓" : plan.length > 1 ? "obojí" : plan.length ? plan[0][1] : off ? "pauza" : "volno"}</small></button>`;
    }).join("");
    const F = window.MOVE_PLAN[phaseNow()];
    return `<div class="card"><h2>Můj týden pohybu</h2><div class="mweek">${cells}</div>
      <p class="small" style="margin:10px 0 4px">${F.icon} <b>${esc(F.name)}:</b> ${esc(F.goal)}</p><button type="button" class="btn sec" data-moveplan style="margin:6px 0">🗺️ Celý plán pohybu</button><p class="small muted" style="margin:0">Klepni na den bez fitka a přepínej: 🚶 procházka, 🏠 cvičení doma, volno.</p></div>`;
  }
  // ---------- celý plán pohybu: pás, procházky, posilovna, doma a běh pohromadě ----------
  let mpSel = 0;
  function phaseNow() { const A = planAt(tOf(todayISO())), wk = A ? A.wk + 1 : 1; return Math.max(0, window.MOVE_PLAN.findIndex(f => wk >= f.from && (!f.to || wk <= f.to))); }
  // Dny v týdnu pro etapu: fitko a trenér jsou pevné, zbytek se rozdělí mezi volné dny a aspoň jeden den zůstane bez tréninku
  function phaseDays(f) {
    const T = trainerDayList(), G = gymDayList().filter(i => !T.includes(i)), fix = [...T, ...G], gap = (a, b) => Math.min(Math.abs(a - b), 7 - Math.abs(a - b)), run = f.add.includes("run") ? runDays() || [] : [];
    let W = run.length ? [] : walkDayList().filter(i => !fix.includes(i)), H = dayList("homeDays").filter(i => !fix.includes(i) && !run.includes(i) && !W.includes(i));
    const pick = avoid => [0, 1, 2, 3, 4, 5, 6].filter(i => !fix.includes(i) && !run.includes(i) && !W.includes(i) && !H.includes(i)).map(i => ({ i, v: Math.min(4, ...avoid.map(a => gap(a, i))) + (i === 6 ? .2 : i === 3 ? .1 : 0) })).sort((a, b) => b.v - a.v || a.i - b.i).map(x => x.i);
    const busy = () => new Set([...fix, ...run, ...W, ...H]).size;
    if (f.add.includes("home") && !H.length && busy() < 6) H = pick(fix.concat(run)).slice(0, 1);
    if (f.add.includes("walk") && W.length < 2 && busy() < 6) W = W.concat(pick(W.length ? W : fix).slice(0, 1)).sort((a, b) => a - b);
    return { T, G, W, H, run };
  }
  // Videa od Pamely pro etapu. V aktuální etapě vybere skupinu podle týdne, jinak ukáže všechny.
  function pamSets(k, now) {
    const l = window.MOVE_PLAN[k].pam, A = now && planAt(tOf(todayISO())), V = Object.values(window.VIDEOS).flat(), s = l.map(x => x.map(id => V.find(v => v[0] === id)));
    return A && s.length > 1 ? [s[A.wk % s.length]] : s;
  }
  const pamTxt = (k, now) => pamSets(k, now).map(s => s.map(v => `${v[1]} (${v[2]} min)`).join(" a potom ")).join(", další týden ");
  const pamIntro = k => window.MOVE_PLAN[k].add.includes("home") ? "Můžeš je dát místo domácího tréninku, ne navíc." : "Dobrovolně, třeba večer po procházce.";
  // done: i s tlačítkem Odcvičeno (jen na kartě Doma)
  const pamRows = (k, now, done) => pamSets(k, now).map((s, i, a) => `${a.length > 1 ? `<p class="small"><b>${i ? "Další týden" : "Jeden týden"}</b></p>` : ""}${s.map(([id, t, min, who, info]) => { const name = `${t} (${who})`, c = videoCount(name);
    return `<div class="vid"><div><b>${esc(t)}</b><div class="small muted">${min} min · ${esc(info)}${c ? ` · <b>✓ ${c}×</b>` : ""}</div></div><div class="row"><a class="btn${done ? "" : " sec"}" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${id}" aria-label="Pustit na YouTube: ${esc(t)}">▶ Pustit</a>${done ? `<button type="button" class="btn sec" data-viddone="${esc(name)}" aria-label="Odcvičeno: ${esc(t)}">✓ Odcvičeno</button>` : ""}</div></div>`; }).join("")}`).join("");
  let pamOpen = false;
  document.addEventListener("toggle", e => { if (e.target.id === "pamTip") pamOpen = e.target.open; }, true);
  const pamTip = () => { const k = phaseNow(); return `<details class="howto small" id="pamTip"${pamOpen ? " open" : ""}><summary>▶ Radši s Pamelou? Tenhle týden: ${esc(pamTxt(k, true))}</summary><p>${pamIntro(k)}</p>${pamRows(k, true, true)}</details>`; };
  function planRows(f, now) {
    const D = phaseDays(f), wk = now && planAt(tOf(todayISO())) ? planAt(tOf(todayISO())).wk : f.from - 1, B = beltWeek(wk, [...D.T, ...D.G, ...D.H, ...D.run], D.run.length > 0).days, walkMinTxt = f.from < 3 ? "20 min" : f.from < 5 ? "20–30 min" : f.from < 9 ? "30 min" : "30–40 min";
    return DAY_SHORT.map((d, i) => {
      const main = D.T.includes(i) ? "🏋️ <b>Trenér</b>" : D.G.includes(i) ? "🏋️ <b>Posilovna</b>, Trénink A" : D.run.includes(i) ? "🏃 <b>Běh</b> podle kroku, 20–30 min" : D.H.includes(i) ? `🏠 <b>Doma</b>: ${esc(homePlan(f.home || "D5").name)}, ${homePlan(f.home || "D5").min} min` : D.W.includes(i) ? `🚶 <b>Procházka</b>, ${walkMinTxt}${B[i].extra ? `, nebo místo ní na pásu ${esc(B[i].extra.name)}` : ""}` : "";
      const q = D.run.includes(i) ? { n: Math.min(1, B[i].n), min: B[i].min } : D.W.includes(i) ? Object.assign({}, B[i], { extra: null }) : B[i], b = q.n || q.extra ? `👟 Pás: ${beltDayTxt(q)}` : "";
      return { d, main: main || (b ? "😌 Bez tréninku" : "😌 <b>Volno</b>"), b, i };
    });
  }
  function planParts(k, now) {
    const f = window.MOVE_PLAN[k], prep = window.RUN_PREP.find(([a, b]) => f.from >= a && f.from <= b), A = now && planAt(tOf(todayISO())), wk = A ? A.wk : f.from - 1, x = DESK.filter(y => y[0] <= wk).pop();
    return [["👟", "Pás", `V pracovní den ${x[1]}× ${x[2]} minut při práci nebo po jídle, 1,5 až 3 km/h. ${beltWeek(wk, null, f.add.includes("run")).now.text}`, "#belt"],
      ["🚶", "Procházky", f.walk + " Tempo 4 až 5 km/h, svižně 5 až 6 km/h.", ".walks"],
      ["🏋️", "Posilovna", f.gym + " Před tím 5 minut chůze a rozcvička, mezi sériemi pauza 1 až 2 minuty.", "#todayGym"],
      ["🏠", "Doma", f.house, "#routines"],
      ["🏃", "Běh", f.add.includes("run") ? `2× týdně, začni krokem 1: ${RUNS[0][0]}× ${RUNS[0][1]} vteřin běhu, mezi tím 2 minuty chůze. Běž 6 až 7 km/h, tak pomalu, abys řekla celou větu.` : `Zatím ne, jen příprava. ${prep ? prep[2] : ""}`, "#run"]];
  }
  const phaseWhen = f => f.to ? `${f.from}.–${f.to}. týden` : `od ${f.from}. týdne`, phaseFrom = f => { const P = planInfo(); return P ? `od ${fmtDM(addDays(P.start, (f.from - 1) * 7))}` : ""; };
  function showMovePlan(k) {
    const cur = phaseNow(); mpSel = k == null ? cur : k; const L = window.MOVE_PLAN, f = L[mpSel], now = mpSel === cur, D = phaseDays(f), diff = D.W.join() !== walkDayList().join() && !D.run.length || D.H.join() !== dayList("homeDays").join();
    $("#modalBody").innerHTML = `<div id="mplan"><h2 tabindex="-1">🗺️ Plán pohybu</h2><p class="small">Všechno pohromadě. Přidává se pomalu, vždycky jen jedna věc.</p>
      <div class="mpsteps" role="group" aria-label="Etapy">${L.map((x, i) => `<button type="button" data-mp="${i}" class="chip${i === mpSel ? " on" : ""}" aria-pressed="${i === mpSel}">${x.icon} ${phaseWhen(x)}${i === cur ? " · teď" : ""}</button>`).join("")}</div>
      <h3 class="pickh">${f.icon} ${esc(f.name)} <span class="small muted">${phaseFrom(f)}</span></h3><p class="small">${esc(f.goal)}</p>
      <table class="wlist mpweek">${planRows(f, now).map(r => `<tr><td><b>${r.d}</b></td><td>${r.main}${r.b ? `<div class="small muted">${r.b}</div>` : ""}</td></tr>`).join("")}</table>
      ${now && diff ? `<button type="button" class="btn wide" data-mpset style="margin-top:10px">Nastavit tyhle dny do mého týdne</button>` : ""}
      <h3 class="pickh">Jak na to</h3>${planParts(mpSel, now).map(([i, n, t, sel]) => `<div class="mppart"><div><b>${i} ${n}</b><p class="small">${esc(t)}</p></div><button type="button" class="chip" data-mpgo="${sel}" aria-label="Otevřít: ${n}">Otevřít</button></div>`).join("")}
      <div id="mpPam"><h3 class="pickh">▶ Videa od Pamely Reif</h3><p class="small">${pamIntro(mpSel)}</p>${pamRows(mpSel, now)}</div>
      <h3 class="pickh">Pravidla</h3><ul class="small"><li>Přidej vždycky jen jednu věc týdně: minuty, váhu, nebo rychlost.</li><li>Když tě něco bolí nebo jsi hodně unavená, zůstaň ještě týden ve stejné etapě. Nic se neděje.</li><li>Vynechaný trénink nedoháněj, pokračuj dalším dnem.</li><li>Nohy doma necvič den před posilovnou ani den po ní.</li><li>Při bolesti na hrudi, závrati nebo ostré bolesti přestaň.</li></ul>
      <button type="button" class="btn sec wide" data-mpprint>🖨️ Vytisknout tuhle etapu</button></div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#mplan h2").focus({ preventScroll: true });
  }
  function movePlanHTML(k) {
    const f = window.MOVE_PLAN[k], now = k === phaseNow();
    return `<h1>${f.icon} Plán pohybu: ${esc(f.name)}</h1><div class="cp-n"><b>${phaseWhen(f)}${phaseFrom(f) ? `, ${phaseFrom(f)}` : "."}</b> ${esc(f.goal)}</div>
      <table class="mpprint">${planRows(f, now).map(r => `<tr><td><b>${r.d}</b></td><td>${r.main}</td><td>${r.b}</td></tr>`).join("")}</table>
      ${planParts(k, now).map(([i, n, t]) => `<p><b>${i} ${n}:</b> ${esc(t)}</p>`).join("")}
      <p><b>▶ Videa od Pamely:</b> ${esc(pamTxt(k, now))}. ${pamIntro(k)}</p>
      <div class="cp-n">Přidej vždycky jen jednu věc týdně. Když něco bolí, zůstaň týden ve stejné etapě. Vynechaný trénink nedoháněj.</div>`;
  }
  $("#view").addEventListener("click", e => { if (e.target.closest("[data-moveplan]")) showMovePlan(); });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-mp], [data-mpset], [data-mpgo], [data-mpprint]"); if (!b) return; const d = b.dataset;
    if (d.mp != null) { showMovePlan(+d.mp); return $(`#mplan [data-mp="${d.mp}"]`).focus({ preventScroll: true }); }
    if (d.mpprint != null) return printHTML(sheet(movePlanHTML(mpSel)));
    if (d.mpset != null) {
      const D = phaseDays(window.MOVE_PLAN[mpSel]); $("#modal").close();
      return withUndo("Týden pohybu je nastavený", () => { if (!D.run.length) S.profile.walkDays = D.W.join(","); S.profile.homeDays = D.H.join(","); });
    }
    $("#modal").close(); if (S.tab !== "gym") setTab("gym"); let el = $(d.mpgo) || $("#view"); if (el.id === "run") el.querySelector("details").open = true; el.scrollIntoView({ block: "start" }); window.scrollBy(0, -80);
  });
  function cycleDay(i) {
    const W = walkDayList(), H = dayList("homeDays"), wasW = W.includes(i), wasH = H.includes(i), put = l => l.sort((a, b) => a - b).join(",");
    S.profile.walkDays = put(W.filter(x => x !== i).concat(!wasW && !wasH ? [i] : []));
    S.profile.homeDays = put(H.filter(x => x !== i).concat(wasW ? [i] : []));
    save(); keepTyped(render); const b = $(`[data-mday="${i}"]`); if (b) b.focus();
  }

  // ---------- něco mě bolí: jen pro dnešek vymění cviky, které to místo zatěžují ----------
  // S.pain = { datum: "KB" }, písmena jsou klíče z PAINS. Uložené cviky tréninku se nemění.
  const painOf = d => [...String(S.pain[d] || "")].filter(k => window.PAINS[k]), painNow = () => painOf(todayISO());
  const hurts = (n, P = painNow()) => P.some(k => (window.PAIN_EX[n] || "").includes(k));
  const inPool = (n, plan) => isHome(plan) ? window.GYM_HOME.includes(n) : !/gum|1,5 kg|kuchyň|na schod|o zeď|ze židle/.test(n);
  const musOf = n => window.MUSCLES.filter(m => m.ex.includes(n)).map(m => m.id);
  // Náhrada bez bolesti: nejdřív stejné svaly, potom stejná část těla. Těžké mrtvé tahy sama nenabídne.
  function painSub(n, plan, used) {
    const mine = musOf(n), body = window.GYM_BODY[n] || [];
    return Object.keys(window.GYM_LOAD).filter(x => !used.includes(x) && inPool(x, plan) && !hurts(x) && !/mrtvý tah/i.test(x))
      .map(x => [x, musOf(x).filter(m => mine.includes(m)).length * 10 + (window.GYM_BODY[x] || []).filter(p => body.includes(p)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || null;
  }
  // Dnešní cviky ve stejném pořadí: n = co cvičit (null = vynechat), was = co tam je normálně
  function todayEx(plan) {
    const l = trains()[plan] || [], used = l.slice();
    return l.map(was => { if (!hurts(was)) return { n: was, was }; const n = painSub(was, plan, used); if (n) used.push(n); return { n, was }; });
  }
  let painOpen = false;
  function painBox(sel) {
    const P = painNow(), now = tOf(todayISO()), days = k => [...Array(14)].filter((_, i) => painOf(iso(addDays(now, -i))).includes(k)).length;
    const last = P.length ? null : [1, 2, 3].map(i => iso(addDays(now, -i))).find(d => painOf(d).length), often = P.filter(k => days(k) >= 3), nm = l => l.map(k => window.PAINS[k].name.toLowerCase()).join(", ");
    return `<details class="painbox" id="pain"${painOpen || P.length ? " open" : ""}><summary>🩹 Něco mě bolí${P.length ? `: ${nm(P)}` : ""}</summary>
      <p class="small">Klepni na místo. Cviky, které ho zatěžují, se jen pro dnešek vymění.</p>
      <div class="painchips" role="group" aria-label="Co tě bolí">${Object.entries(window.PAINS).map(([k, x]) => `<button type="button" class="chip${P.includes(k) ? " on" : ""}" data-pain="${k}" aria-pressed="${P.includes(k)}">${x.name}</button>`).join("")}</div>
      ${last ? `<p class="small muted">Naposledy (${fmtDM(tOf(last))}) tě bolelo: ${nm(painOf(last))}. Jestli to trvá, klepni na to znovu.</p>` : ""}
      ${P.length ? `${P.map(k => `<p class="small"><b>${window.PAINS[k].name}:</b> ${window.PAINS[k].tip}</p>`).join("")}
        ${P.some(k => "KYBT".includes(k)) ? `<p class="small">🏃 Dnes neběhej. Chůze je v pořádku, jen když při ní nebolí.</p>` : ""}
        ${sel === "T" ? `<p class="small">👉 Řekni to trenérovi hned na začátku, cviky ti upraví.</p>` : sel === "D" && homeMode === "video" ? `<p class="small">👉 Videa upravit nejdou. Dnes si radši vyber vlastní trénink v „Gumy a činky“.</p>` : ""}
        <p class="small">Cvič jen to, co nebolí. Když bolí i náhradní cvik, vynech ho. Když to bolí hodně nebo i v klidu, dej si dnes volno.</p>
        ${often.length ? `<p class="note">📅 <b>Vrací se to: ${nm(often)}.</b> Za posledních 14 dní aspoň třikrát. Objednej se k lékaři nebo fyzioterapeutovi.</p>` : ""}
        <p class="note">⚠️ <b>Kdy k lékaři:</b> ${P.map(k => `když ${window.PAINS[k].stop}.`).join(" Také ")} Tlak na hrudi, dušnost nebo mdloba: necvič a volej 155.</p>
        <button type="button" class="chip" data-pain="">✓ Už nic nebolí</button>` : ""}</details>`;
  }
  const setPain = P => { S.pain[todayISO()] = P.join(""); save(); };
  // Po změně zůstane to, co už bylo vyplněné u cviků, které v seznamu zůstaly
  function togglePain(k) {
    const sel = trainSel(), date = $("#gdate").value, note = $("#tnote") && $("#tnote").value, q = i => [...document.querySelectorAll(`[data-gkg="${i}"], [data-grep^="${i}."], [data-gfeel="${i}"]`)], typed = {};
    if (sel !== "T") todayEx(sel).forEach((x, i) => { if (x.n) typed[x.n] = q(i).map(y => y.value); });
    const P = painNow(); setPain(!k ? [] : P.includes(k) ? P.filter(x => x !== k) : P.concat(k)); painOpen = true; gymSel = sel[0]; render();
    $("#gdate").value = date; if ($("#tnote")) $("#tnote").value = note;
    if (sel !== "T") todayEx(sel).forEach((x, i) => { if (typed[x.n]) q(i).forEach((y, j) => { y.value = typed[x.n][j] || ""; }); });
    const f = $(`#pain [data-pain="${k}"]`) || $("#pain summary"); f.focus({ preventScroll: true });
  }
  $("#view").addEventListener("click", e => { const b = e.target.closest("[data-pain]"); if (b) togglePain(b.dataset.pain); });
  $("#view").addEventListener("toggle", e => { if (e.target.id === "pain") painOpen = e.target.open; }, true);
  // Uprostřed tréninku: hotové série zůstanou, bolavé cviky, které teprve přijdou, se vymění nebo vypadnou
  function painInGuide(k) {
    const P = painNow(); if (!P.includes(k)) setPain(P.concat(k));
    const cur = GW.ex[GW.i], left = [], used = GW.ex.map(x => x.n); let swapped = 0;
    GW.ex.forEach((x, j) => {
      if (j < GW.i || x.reps.length || !hurts(x.n)) return left.push(x);
      const n = painSub(x.n, GW.plan, used); swapped++; if (!n) return;
      used.push(n); const s = suggest(n, lastRec(n)); left.push({ n, kg: s.kg, next: s.reps, reps: [] });
    });
    if (!left.length) return say("Dnes radši odpočívej, trénink zahoď.");
    GW.ex = left; if (cur.reps.length && hurts(cur.n)) { GW.i++; GW.rest = 0; } GW.i = Math.min(GW.i, left.length - 1);
    say(swapped ? "Cviky jsou pro dnešek upravené. 🩹" : "Zbylé cviky to místo nezatěžují.");
  }
  const hurtBox = () => `<div class="gwbusy" role="group" aria-label="Co tě bolí"><p class="small"><b>Co tě bolí?</b> Zbylé cviky ti podle toho upravím.</p><div class="painchips">${Object.entries(window.PAINS).map(([k, x]) => `<button type="button" class="chip${painNow().includes(k) ? " on" : ""}" data-gw="ow" data-p="${k}">${x.name}</button>`).join("")}</div>
      <p class="small">Při ostré bolesti přestaň cvičit. Při tlaku na hrudi, dušnosti nebo mdlobě volej 155.</p><button type="button" class="chip" data-gw="unhurt">Zavřít</button></div>`;

  // ---------- průvodce tréninkem ----------
  // Rozdělaný trénink je zvlášť, aby přežil zavření appky a nepletl se do dat, dokud není uložený.
  const GW_KEY = "jidelnicek-trenink", restSec = () => GW.short ? 60 : isHome(GW.plan) ? homePlan(GW.plan).rest : 90; // doma se cvičí s lehkým odporem, stačí kratší pauza
  let GW = null, gwTick = null, gwHold = null, gwAudio = null;
  try { const d = JSON.parse(localStorage.getItem(GW_KEY)); if (d && Array.isArray(d.ex) && d.ex.length && d.ex[d.i] && d.ex.every(x => x.n && Array.isArray(x.reps)) && okDate(d.date) && DEFAULT_TRAIN[d.plan]) GW = d; } catch (e) { /* poškozený rozdělaný trénink se zahodí */ }
  const gwSave = () => { try { GW ? localStorage.setItem(GW_KEY, JSON.stringify(GW)) : localStorage.removeItem(GW_KEY); } catch (e) { /* plné úložiště: trénink běží dál v paměti */ } };
  const guideButton = sel => GW ? `<button type="button" class="btn wide" data-gwstart="${esc(GW.plan)}">▶ Pokračovat: ${esc(planName(GW.plan))} (cvik ${GW.i + 1} z ${GW.ex.length})</button>`
    : `<button type="button" class="btn wide" data-gwstart="${sel}">▶ Začít trénink krok za krokem</button>${isHome(sel) ? "" : `<button type="button" class="btn sec wide" id="gwShort" data-gwstart="${sel}" data-short style="margin-top:8px">⏱️ Mám jen 20 minut</button>`}<p class="small muted center" style="margin:6px 0 0">Nebo si dole zapiš všechno najednou.</p>`;
  // Málo času: 4 cviky, které dohromady pokryjí co nejvíc těla, po 2 sériích
  function shortPick(l) {
    const on = new Set(), out = [], fresh = n => (window.GYM_BODY[n] || []).filter(p => !on.has(p)).length;
    while (out.length < Math.min(4, l.length)) { const n = l.filter(x => !out.includes(x)).reduce((a, b) => fresh(b) > fresh(a) ? b : a); out.push(n); (window.GYM_BODY[n] || []).forEach(p => on.add(p)); }
    return l.filter(n => out.includes(n));
  }
  const gwSets = () => GW.short ? 2 : setsOf(GW.plan);
  function startGuide(plan, short) {
    if (!GW) {
      const d = $("#gdate").value, all = todayEx(plan).map(x => x.n).filter(Boolean);
      GW = { plan, date: okDate(d) ? d : todayISO(), i: 0, rest: 0, ...(short ? { short: 1 } : {}), ex: (short ? shortPick(all) : all).map(n => { const s = suggest(n, lastRec(n)); return { n, kg: s.kg, next: s.reps, reps: [] }; }) };
      if (!GW.ex.length) { GW = null; return say("Dnes radši odpočívej, všechny cviky to místo zatěžují."); }
      gwSave();
    }
    drawGuide(true); if (!$("#modal").open) $("#modal").showModal(); $("#modal").scrollTop = 0; keepAwake(); gwSay();
  }
  function gwNote() {
    const el = $("#gwNote"); if (!el) return;
    const n = el.dataset.n, v = el.value.trim(); if ((S.gymNotes[n] || "") !== v) { S.gymNotes[n] = v; save(); }
  }
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const secLeft = t => Math.max(0, Math.ceil((t - Date.now()) / 1000));
  function drawGuide(top) {
    gwNote();
    if (GW.rest && GW.rest <= Date.now()) GW.rest = 0;
    const x = GW.ex[GW.i], n = x.n, t = isTime(n), s = x.reps.length, last = GW.i === GW.ex.length - 1, SETS = gwSets(), full = s >= SETS, I = window.GYM_INFO[n], unit = t ? "s" : "×";
    const nav = `<button type="button" class="btn${full ? "" : " sec"}" data-gw="${last ? "save" : "next"}">${last ? "✓ Uložit trénink" : "Další cvik →"}</button>`;
    $("#modalBody").innerHTML = `<div id="guide"><div class="row between small muted"><span>${esc(planName(GW.plan))}${GW.short ? ", zkrácený" : ""}</span><span>Cvik ${GW.i + 1} z ${GW.ex.length}</span></div>
      <div class="bar"><i style="width:${pct(GW.i + s / SETS, GW.ex.length)}%"></i></div>
      <h2>${esc(n)}</h2><div class="gtop${GW.rest || gwHold ? " mini" : ""}">${gymPic(n, "auto")}${GW.rest || gwHold ? "" : gymMus(n)}</div>
      <div class="gtip small">🎯 ${esc(loadTip(n, lastRec(n)))}</div>
      <div class="gwsets">${[...Array(Math.max(SETS, s))].map((_, k) => `<span class="${k < s ? "done" : k === s ? "cur" : ""}">${k < s ? `✓ ${x.reps[k]} ${unit}` : `${k + 1}. série`}</span>`).join("")}</div>
      ${gwHold ? `<div class="gwrest"><b class="gwclock" role="timer">${mmss(secLeft(gwHold))}</b><span>Drž! Dýchej.</span><button type="button" class="chip" data-gw="unhold">Zastavit</button></div>`
        : GW.rest ? `<div class="gwrest"><b class="gwclock" role="timer">${mmss(secLeft(GW.rest))}</b><span>${GW.warm ? "zahřátí" : "pauza"}</span><button type="button" class="chip" data-gw="more">+30 s</button><button type="button" class="chip" data-gw="skip">Přeskočit</button></div>` : ""}
      ${gwHold ? "" : full ? `<p class="center"><b>Hotovo, výborně! 💪</b>${last ? "" : `<br><span class="small muted">Potom: ${esc(GW.ex[GW.i + 1].n)}</span>`}</p>
        <div class="gfeel" role="group" aria-label="Jak těžké to bylo?"><b class="small">Jak těžké to bylo?</b><div>${FEEL.map(([v, l]) => `<button type="button" class="chip${x.f === +v ? " on" : ""}" data-gw="f${v}" aria-pressed="${x.f === +v}">${l}</button>`).join("")}</div><p class="small muted" aria-live="polite">${x.f ? feelNote(n, x) : "Podle toho ti příště navrhnu váhu."}</p></div>` : `<div class="gwin">
        ${t || noKg(n) ? "" : `<div class="gwf"><span>Váha</span><button type="button" class="step" data-gw="kg-" aria-label="Ubrat váhu">−</button><b id="gwKg">${kgStr(x.kg)}</b><button type="button" class="step" data-gw="kg+" aria-label="Přidat váhu">+</button></div>`}
        <div class="gwf"><span>${t ? "Čas" : "Opakování"}</span><button type="button" class="step" data-gw="r-" aria-label="Ubrat">−</button><b id="gwReps">${x.next}${t ? " s" : ""}</b><button type="button" class="step" data-gw="r+" aria-label="Přidat">+</button></div></div>
        ${t ? `<button type="button" class="btn wide" data-gw="hold">▶ Odpočítat ${x.next} s</button>` : ""}
        <button type="button" class="btn wide${t ? " sec" : ""}" data-gw="done">✓ Hotová ${s + 1}. série</button>`}
      <div class="row between gwnav"><button type="button" class="btn sec" data-gw="back"${GW.i ? "" : " disabled"}>← Zpět</button>${nav}</div>${speech ? `<div class="row gwvoice"><button type="button" class="chip" data-gw="voice" aria-pressed="${voiceOn("gym")}">${voiceOn("gym") ? "🔊 Hlas zapnutý" : "🔇 Hlas vypnutý"}</button>${voiceOn("gym") && window.GYM_HOWTO[n] ? `<button type="button" class="chip" data-gw="tell">🗣️ Řekni, jak na to</button>` : ""}</div>` : ""}
      ${hurts(n) ? `<p class="note">🩹 Tenhle cvik zatěžuje místo, které tě dnes bolí. Radši ho už nedělej.</p>` : ""}${gwHold || full ? "" : gwHurt ? hurtBox() : gwBusy ? busyBox(x, last) : `<div class="row gwmore">${!s && !GW.rest && !GW.ex.some(y => y.reps.length) ? `<button type="button" class="chip" data-gw="warm">🔥 Zahřátí 5 minut</button><button type="button" class="chip" data-rt="fitko">🤸 Rozcvička</button>` : ""}<button type="button" class="chip" data-gw="busy">⏳ ${isHome(GW.plan) ? "Teď nejde" : "Stroj je obsazený"}</button><button type="button" class="chip" data-gw="hurt">🩹 Něco mě bolí</button></div>`}
      <div class="gwinfo">${I ? `<p class="small">🔎 ${esc(I.find)}</p>` : ""}<div class="row between small">${gymVideo(n)}</div>${howTo(n)}
      <label class="gwn small" for="gwNote">⚙️ ${isBand(n) ? "Která guma" : "Nastavení stroje"}<input class="inp" id="gwNote" data-n="${esc(n)}" maxlength="80" value="${esc(S.gymNotes[n] || "")}" placeholder="${isBand(n) ? "např. zelená" : "např. sedačka 4, válec 2"}"></label></div>
      <div class="row between small">${s && !gwHold ? `<button type="button" class="chip" data-gw="undo">↩ Zrušit poslední sérii</button>` : "<span></span>"}<button type="button" class="chip" data-gw="drop">Zahodit trénink</button></div>
      <p class="small muted center">Okno můžeš zavřít, nic se neztratí. Telefon musí mít zapnutý zvuk, aby konec pauzy pípl.</p></div>`;
    if (top) $("#modal").scrollTop = 0;
    clearInterval(gwTick); gwTick = GW.rest || gwHold ? setInterval(gwTickFn, 250) : null;
  }
  // Hlas při cvičení: S.voice = { gym, home, at }, false = vypnutý. Pás má vlastní nastavení v S.belt.
  const voiceOn = k => !!speech && (S.voice || {})[k] !== false;
  const exSay = (k, txt, wait) => { beltHush(); if (voiceOn(k)) sayCs(txt, wait); };
  const setVoice = (k, on) => { S.voice = Object.assign({}, S.voice, { [k]: on, at: Date.now() }); save(); if (on) exSay(k, "Hlas je zapnutý."); else beltHush(); };
  const nameSay = n => n.replace(/\s*\([^)]*\)/g, ""), howSay = n => (window.GYM_HOWTO[n] || []).slice(0, 2).join(" ");
  const doseSay = x => isTime(x.n) ? `${x.next} sekund` : `${x.next} opakování${!noKg(x.n) && x.kg ? `, váha ${r1(x.kg)} kilo` : ""}`;
  // Na začátku cviku: co, kolikrát a s čím. Postup se řekne sám jen u cviku, který ještě nemá záznam.
  function gwSay(wait) {
    const x = GW.ex[GW.i], s = x.reps.length;
    if (GW.rest || gwHold || s >= gwSets()) return;
    exSay("gym", s ? `${s + 1}. série, ${doseSay(x)}.` : `${nameSay(x.n)}. ${gwSets()} série, ${doseSay(x)}. ${lastRec(x.n) ? "" : howSay(x.n)}`, wait);
  }
  // Obsazený stroj: cvik jde odložit, nebo jen pro dnešek nahradit cvikem na stejné svaly
  let gwBusy = false, gwHurt = false;
  function similar(n) {
    const mine = musOf(n), G = window.GYM_LOAD;
    return Object.keys(G).filter(x => !GW.ex.some(y => y.n === x) && inPool(x, GW.plan) && !hurts(x))
      .map(x => [x, musOf(x).filter(m => mine.includes(m)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
  }
  function busyBox(x, last) {
    const l = x.reps.length ? [] : similar(x.n);
    return `<div class="gwbusy" role="group" aria-label="Co s tím">${last ? "" : `<button type="button" class="btn sec wide" data-gw="later">Dám si ho až na konec</button>`}
      ${l.length ? `<p class="small">Nebo ho dnes vyměň za cvik na podobné svaly:</p>${l.map(n => `<button type="button" class="chip" data-gw="swap" data-n="${esc(n)}">🔄 ${esc(n)}</button>`).join("")}` : last ? `<p class="small">Tohle je poslední cvik. Chvíli počkej, nebo ho vynech a trénink ulož.</p>` : ""}
      <button type="button" class="chip" data-gw="unbusy">Zavřít</button></div>`;
  }
  function gwTickFn() {
    const end = gwHold || (GW && GW.rest), el = $("#guide .gwclock"); if (!end || !el) { clearInterval(gwTick); return; }
    el.textContent = mmss(secLeft(end)); if (end > Date.now()) return;
    gwBeep(); if (gwHold) { gwHold = null; gwSet(1000); }
    else {
      const x = GW.ex[GW.i], nx = GW.ex[GW.i + 1], warm = GW.warm; GW.rest = 0; GW.warm = 0; gwSave(); drawGuide();
      if (x.reps.length < gwSets()) exSay("gym", `${warm ? "Zahřátí hotové" : "Konec pauzy"}. ${x.reps.length ? `${x.reps.length + 1}. série` : nameSay(x.n)}, ${doseSay(x)}.`, 1000);
      else if (nx) exSay("gym", `Konec pauzy. Teď ${nameSay(nx.n)}.`, 1000);
    }
  }
  function gwBeep() {
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { /* nepodporuje */ }
    try { const o = gwAudio.createOscillator(), v = gwAudio.createGain(); o.frequency.value = 880; v.gain.value = .15; o.connect(v).connect(gwAudio.destination); o.start(); o.stop(gwAudio.currentTime + .35); } catch (e) { /* bez zvuku */ }
  }
  function gwSet(wait) { gwBusy = false; GW.warm = 0; const x = GW.ex[GW.i]; x.reps.push(x.next); GW.rest = x.reps.length < gwSets() || GW.i < GW.ex.length - 1 ? Date.now() + restSec() * 1000 : 0; gwSave(); drawGuide();
    const nx = GW.ex[GW.i + 1]; exSay("gym", x.reps.length < gwSets() ? `Hotovo. Pauza ${restSec()} sekund.` : nx ? `Cvik je hotový. Po pauze ${nameSay(nx.n)}.` : "Všechno hotové, výborně! Ještě trénink ulož.", wait); }
  function gwFinish() {
    const ex = GW.ex.filter(x => x.reps.length).map(x => ({ n: x.n, kg: isTime(x.n) ? 0 : x.kg, reps: x.reps, ...(x.f ? { f: x.f } : {}) })), { plan, date } = GW;
    if (!ex.length) return say("Zatím nemáš hotovou žádnou sérii.");
    gwNote(); const keep = JSON.parse(JSON.stringify(GW)); GW = null; gwHold = null; gwSave(); gymSel = null; $("#modal").close();
    const rec = newRecords(ex); if (rec.length) confetti();
    withUndo(`${planName(plan)}: uloženo 💪${recLabel(rec)}`, () => { gymOpen = false; S.workouts.push(Object.assign({ date, plan: plan[0], ex }, homeNote(plan), lightOn() ? { light: true } : {})); }, () => { GW = keep; gwSave(); });
  }
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-gw]"); if (!b || !GW) return;
    const a = b.dataset.gw, x = GW.ex[GW.i], t = isTime(x.n), step = (window.GYM_LOAD[x.n] || [0, 0, 2.5])[2] || 1;
    try { gwAudio = gwAudio || new (window.AudioContext || window.webkitAudioContext)(); if (gwAudio.state === "suspended") gwAudio.resume(); } catch (err) { /* bez zvuku */ }
    if (a === "voice") { setVoice("gym", !voiceOn("gym")); drawGuide(); return $('#guide [data-gw="voice"]').focus({ preventScroll: true }); }
    if (a === "tell") return exSay("gym", `${nameSay(x.n)}. ${(window.GYM_HOWTO[x.n] || []).join(" ")}`);
    if (a === "save") return gwFinish();
    if (a === "done") return gwSet();
    if (a === "drop") { if (!confirm("Zahodit rozdělaný trénink? Hotové série se neuloží.")) return; GW = null; gwHold = null; gwSave(); return $("#modal").close(); }
    if (a === "kg+") x.kg = Math.min(500, x.kg + step); if (a === "kg-") x.kg = Math.max(0, x.kg - step);
    if (a === "r+") x.next = Math.min(t ? 300 : 50, x.next + (t ? 5 : 1)); if (a === "r-") x.next = Math.max(t ? 5 : 1, x.next - (t ? 5 : 1));
    if (a === "hold") { GW.rest = 0; gwHold = Date.now() + x.next * 1000; } if (a === "unhold") gwHold = null;
    if (a === "more") GW.rest += 30000; if (a === "skip") GW.rest = GW.warm = 0;
    if (a === "warm") { GW.rest = Date.now() + 300000; GW.warm = 1; }
    if (a === "busy") gwBusy = true; else if (/^(unbusy|later|swap|next|back)$/.test(a)) gwBusy = false;
    gwHurt = a === "hurt"; if (a === "ow") { gwNote(); painInGuide(b.dataset.p); }
    if (a === "later") GW.ex.push(GW.ex.splice(GW.i, 1)[0]);
    if (a === "swap") { const s = suggest(b.dataset.n, lastRec(b.dataset.n)); GW.ex[GW.i] = { n: b.dataset.n, kg: s.kg, next: s.reps, reps: [] }; }
    if (/^f[123]$/.test(a)) { const v = +a[1]; if (x.f === v) delete x.f; else x.f = v; }
    if (a === "undo") { x.reps.pop(); delete x.f; GW.rest = 0; }
    if (a === "next" || a === "back") { gwNote(); gwHold = null; GW.i = Math.max(0, Math.min(GW.ex.length - 1, GW.i + (a === "next" ? 1 : -1))); }
    gwSave(); drawGuide(/^(next|back|later|swap|ow)$/.test(a));
    if (a === "hold") exSay("gym", "Drž a dýchej."); else if (/^(unhold|undo|more|warm)$/.test(a)) beltHush(); else if (/^(next|back|later|swap|ow|skip)$/.test(a)) { beltHush(); gwSay(); }
    const f = $(`#guide [data-gw="${{ busy: "unbusy", unbusy: "busy", warm: "skip", later: "done", swap: "done", hurt: "unhurt", unhurt: "hurt", ow: "done" }[a] || a}"]`); if (f && !f.disabled) f.focus({ preventScroll: true });
  });
  $("#modal").addEventListener("close", () => {
    clearInterval(gwTick); gwHold = null; gwBusy = gwHurt = false; if (!$("#guide")) return;
    beltHush(); gwNote(); $("#modalBody").innerHTML = ""; if (S.tab === "gym" && $("#gdate")) keepTyped(render);
  });
  // ---------- protažení po tréninku: svaly, které dnes pracovaly ----------
  const ST_KEY = "jidelnicek-protazeni", ST_SEC = 30;
  let ST = null, stTick = null;
  function stretchList() {
    const w = S.workouts.filter(x => x.date === todayISO()); if (!w.length) return [];
    const names = w.flatMap(x => (x.ex || []).map(e => e.n)), l = window.MUSCLES.map(m => [m, m.ex.filter(n => names.includes(n)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    return (l.length ? l : ["stehna", "hamstringy", "zadek", "zada", "hrudnik"].map(id => window.MUSCLES.find(m => m.id === id))).slice(0, 5);
  }
  const stDone = () => { try { return localStorage.getItem(ST_KEY) === todayISO(); } catch (e) { return false; } };
  function stretchCard() {
    const l = stDone() ? [] : stretchList(); if (!l.length) return "";
    return `<div class="card notice" id="stretchCard"><span><b>🧘 Máš odcvičeno. Ještě se protáhni.</b> ${l.length} ${plural(l.length, "cvik", "cviky", "cviků")} na svaly, které dnes pracovaly, asi ${Math.max(2, Math.round(l.length * 1.2))} minut.</span> <button type="button" class="btn" data-ststart>▶ Protáhnout</button></div>`;
  }
  function drawStretch() {
    const m = ST.l[ST.i], last = ST.i === ST.l.length - 1;
    $("#modalBody").innerHTML = `<div id="stretch"><div class="row between small muted"><span>Protažení</span><span>${ST.i + 1} z ${ST.l.length}</span></div><div class="bar"><i style="width:${pct(ST.i, ST.l.length)}%"></i></div>
      <h2 tabindex="-1">🧘 ${esc(m.name)}</h2><div class="gtop">${gymPic("s:" + m.id, "auto", m.name)}</div><p>${esc(m.stretch)}</p>
      ${ST.end ? `<div class="gwrest"><b class="gwclock" role="timer">${mmss(secLeft(ST.end))}</b><span>Drž a dýchej.</span></div>` : ST.n ? `<p class="center"><b>✓ Hotovo${ST.n > 1 ? ` ${ST.n}×` : ""}.</b> <span class="small muted">Když to je na každou stranu, spusť to ještě jednou.</span></p>` : ""}
      <button type="button" class="btn wide${ST.n && !ST.end ? " sec" : ""}" data-st="${ST.end ? "stop" : "go"}">${ST.end ? "Zastavit" : `▶ Spustit ${ST_SEC} vteřin`}</button>
      <div class="row between gwnav"><button type="button" class="btn sec" data-st="back"${ST.i ? "" : " disabled"}>← Zpět</button><button type="button" class="btn${ST.n && !ST.end ? "" : " sec"}" data-st="${last ? "end" : "next"}">${last ? "✓ Hotovo" : "Další →"}</button></div>
      <p class="small muted">Má to jemně tahat, ne bolet. Nehoupej se a dýchej klidně.</p></div>`;
    clearInterval(stTick); stTick = ST.end ? setInterval(() => {
      const el = $("#stretch .gwclock"); if (!ST || !ST.end || !el) return clearInterval(stTick);
      el.textContent = mmss(secLeft(ST.end)); if (ST.end > Date.now()) return;
      ST.end = 0; ST.n++; gwBeep(); drawStretch();
    }, 250) : null;
  }
  $("#view").addEventListener("click", e => { if (!e.target.closest("[data-ststart]")) return; audioOn(); ST = { l: stretchList(), i: 0, n: 0, end: 0 }; drawStretch(); $("#modal").showModal(); $("#modal").scrollTop = 0; keepAwake(); });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-st]"); if (!b || !ST) return; const a = b.dataset.st; audioOn();
    if (a === "end") { try { localStorage.setItem(ST_KEY, todayISO()); } catch (err) { /* plné úložiště */ } $("#modal").close(); return say("Protaženo, výborně! 🧘"); }
    if (a === "go") ST.end = Date.now() + ST_SEC * 1000; else { ST.end = 0; if (a !== "stop") { ST.i += a === "next" ? 1 : -1; ST.n = 0; } }
    drawStretch(); $(a === "go" ? '#stretch [data-st="stop"]' : a === "stop" ? '#stretch [data-st="go"]' : "#stretch h2").focus({ preventScroll: true });
  });
  $("#modal").addEventListener("close", () => { clearInterval(stTick); ST = null; if ($("#stretch")) { $("#modalBody").innerHTML = ""; if (S.tab === "gym") keepTypedGym(); } });
  // ---------- krátké sestavy s časovačem: rozcvička, ráno, pauza u počítače, večer ----------
  let RT = null, rtTick = null;
  const rtMoves = R => { const l = R.moves.filter(m => !painNow().some(k => m[2].includes(k))); return l.length ? l : R.moves.filter(m => !m[2]); };
  const rtPause = R => R.rest || 5, rtMin = R => Math.max(1, Math.round(R.moves.length * (R.rounds || 1) * (R.sec + rtPause(R)) / 60));
  const rtAll = () => window.ROUTINES.concat(window.CIRCUITS);
  function routineCard() {
    return `<div class="card" id="routines"><h2>🤸 Krátké sestavy</h2><p class="small muted">Pár minut s časovačem, bez převlékání. Stačí spustit a dělat, co vidíš${speech ? " a slyšíš" : ""}.</p>${speech ? `<label class="row beltvoice small" id="exVoice"><input type="checkbox" data-exvoice${voiceOn("home") ? " checked" : ""}> <span>Říkat cviky nahlas</span></label>` : ""}
      <ul class="llist">${rtAll().map(R => `${R === window.CIRCUITS[0] ? `</ul><h3 class="pickh">🔁 Domácí kruháče</h3><p class="small muted">Posilování doma, když nechceš zapisovat váhy. Cvičíš a pauzuješ podle časovače, na konci se zapíše samo.</p><ul class="llist">` : ""}<li><button type="button" data-rt="${R.id}"><span aria-hidden="true">${R.icon}</span><span>${esc(R.name)}</span><span class="small muted">${rtMin(R)} min</span></button></li>`).join("")}</ul></div>`;
  }
  function drawRoutine() {
    const { R, l, i } = RT, m = l[i], next = l[i + 1], ready = RT.ready;
    $("#modalBody").innerHTML = `<div id="rout"><div class="row between small muted"><span>${esc(R.name)}</span><span>${R.rounds ? `Kolo ${Math.floor(i / RT.per) + 1} z ${R.rounds} · cvik ${i % RT.per + 1} z ${RT.per}` : `${i + 1} z ${l.length}`}</span></div><div class="bar"><i style="width:${pct(i, l.length)}%"></i></div>
      <h2 tabindex="-1">${R.icon} ${esc(m[0])}</h2><div class="gtop">${gymPic(m[0], "auto")}</div><p class="ckstep">${esc(m[1])}</p>
      ${RT.end ? `<div class="gwrest"><b class="gwclock" role="timer">${mmss(secLeft(RT.end))}</b><span>${ready ? i && R.rest ? "Odpočiň si a připrav se." : "Připrav se." : "Cvič a dýchej."}</span></div>` : `<p class="small muted">${i ? "Pozastaveno." : esc(R.when)}</p>`}
      <button type="button" class="btn wide${RT.end ? " sec" : ""}" data-rta="${RT.end ? "stop" : "go"}">${RT.end ? "Pozastavit" : i ? "▶ Pokračovat" : `▶ Spustit, ${rtMin({ moves: l, sec: R.sec, rest: R.rest })} min`}</button>
      <div class="row between gwnav"><button type="button" class="btn sec" data-rta="back"${i ? "" : " disabled"}>← Zpět</button><button type="button" class="btn sec" data-rta="next">${next ? "Další →" : "✓ Hotovo"}</button></div>
      ${!i && !RT.end && window.ROUTINE_VIDEOS[R.id] ? `<div class="rtvid"><h3 class="pickh">Radši podle videa?</h3>${window.ROUTINE_VIDEOS[R.id].map(([id, t, min, who, info]) => `<div class="vid"><b>${esc(t)}</b><div class="small muted">${min} min · ${esc(who)} · ${esc(info)}</div><div class="row"><a class="btn sec" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${id}" aria-label="Pustit na YouTube: ${esc(t)}, ${esc(who)}">▶ Pustit video</a></div></div>`).join("")}</div>` : ""}
      <p class="small muted">${next ? `Pak: ${esc(next[0])}. ` : ""}Cviky se střídají samy. Nic nesmí bolet.${RT.per < R.moves.length ? " Cviky na místo, které tě dnes bolí, jsou vynechané." : ""}</p></div>`;
    clearInterval(rtTick); rtTick = RT.end ? setInterval(() => {
      const el = $("#rout .gwclock"); if (!RT || !RT.end || !el) return clearInterval(rtTick);
      el.textContent = mmss(secLeft(RT.end)); if (RT.end > Date.now()) return;
      gwBeep(); if (RT.ready) { RT.ready = 0; RT.end = Date.now() + RT.R.sec * 1000; return drawRoutine(); }
      rtNext(true);
    }, 250) : null;
  }
  function rtStart() { RT.ready = 1; RT.end = Date.now() + (RT.i && RT.auto ? rtPause(RT.R) : 5) * 1000; RT.auto = 0;
    const m = RT.l[RT.i], i = RT.i; // ve druhém kole už stačí jen název
    exSay("home", `${RT.R.rounds && i && i % RT.per === 0 ? `Kolo ${i / RT.per + 1}. ` : ""}${m[0]}. ${i < RT.per ? spoken(m[1]) : ""}`, i ? 700 : 0); }
  function rtNext(run) {
    if (RT.i < RT.l.length - 1) { RT.i++; RT.auto = run; if (run) rtStart(); else RT.end = 0; return drawRoutine(); }
    beltHush(); const back = RT.back && GW, name = RT.R.name, note = RT.R.rounds ? `Kruháč: ${name}` : ""; clearInterval(rtTick); RT = null;
    if (back) { drawGuide(true); $("#guide h2") && $("#guide h2").focus(); } else $("#modal").close();
    if (run) exSay("home", "Hotovo, výborně!", 700);
    const date = todayISO();
    if (note && !S.workouts.some(w => w.date === date && w.plan === "D" && w.note === note)) return withUndo(`${name}: hotovo a zapsáno! 💪`, () => { S.workouts.push({ date, plan: "D", ex: [], note }); });
    say(`${name}: hotovo! 💪`);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-rt], [data-rta]"); if (!b) return; audioOn();
    if (b.dataset.rt) {
      const R = rtAll().find(x => x.id === b.dataset.rt), l = rtMoves(R); RT = { R, per: l.length, l: Array(R.rounds || 1).fill(l).flat(), i: 0, end: 0, ready: 0, back: !!$("#guide") };
      drawRoutine(); if (!$("#modal").open) $("#modal").showModal(); $("#modal").scrollTop = 0; keepAwake(); return $("#rout h2").focus({ preventScroll: true });
    }
    if (!RT) return; const a = b.dataset.rta;
    if (a === "next") { beltHush(); rtNext(!!RT.end); } else { beltHush();  if (a === "go") rtStart(); else if (a === "stop") RT.end = 0; else { const on = RT.end; RT.i--; if (on) rtStart(); } drawRoutine(); }
    if (RT) $(a === "go" ? '#rout [data-rta="stop"]' : a === "stop" ? '#rout [data-rta="go"]' : "#rout h2").focus({ preventScroll: true });
  });
  $("#modal").addEventListener("close", () => { clearInterval(rtTick); if (RT) { RT = null; beltHush(); if ($("#rout")) $("#modalBody").innerHTML = ""; } });

  // ---------- vaření krok za krokem ----------
  // CK přežije zavření okna i appky (jen v tomhle telefonu), minutky se počítají podle hodin. Zvonit umí jen otevřená appka.
  const CK_KEY = "jidelnicek-vareni", CK_OLD = 12 * 3600e3;
  let CK = null, ckTick = null, ckRing = 0;
  try { const c = JSON.parse(localStorage.getItem(CK_KEY)); if (c && Array.isArray(c.steps) && c.steps.length && Array.isArray(c.items) && Array.isArray(c.t) && c.i >= -1 && c.i < c.steps.length && Date.now() - c.at < CK_OLD) CK = c; } catch (e) { /* poškozené rozdělané vaření se zahodí */ }
  const ckSave = () => { try { CK ? localStorage.setItem(CK_KEY, JSON.stringify(CK)) : localStorage.removeItem(CK_KEY); } catch (e) { /* plné úložiště: běží dál v paměti */ } };
  // Časy z textu kroku: „3–4 minuty“, „2 až 3 minuty“, „20 min“. „Do 8 minut“ je lhůta, ne minutka. U rozmezí zvoní po kratším čase.
  function ckTimes(step) {
    const out = [], re = /(^|[^\d,])(\d+)(?:\s*(?:–|-|až)\s*(\d+))?\s*min/gi; let m;
    while ((m = re.exec(step))) {
      const pre = step.slice(0, m.index + m[1].length), n = +m[2], prev = out[0];
      if (!n || /(^|\s)do\s*$/i.test(pre) || out.some(x => x.min === n)) continue;
      // „Peč 30 minut, posledních 10 přidej brokolici“: zazvoní po 20 minutách
      if (/posledn\S*\s*$/i.test(pre) && prev && prev.min > n) out.push({ min: prev.min - n, label: `${prev.min - n} min, pak přidat` });
      else out.push({ min: n, label: `${m[2]}${m[3] ? `–${m[3]}` : ""} min` });
    }
    if (/(^|[^\d] )minutu /.test(step) && !out.length) out.push({ min: 1, label: "1 min" });
    return out;
  }
  const ckLeft = t => { const s = secLeft(t.end), h = Math.floor(s / 3600); return h ? `${h}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : mmss(s); };
  const ckTimers = () => CK.t.map((t, k) => t.end > Date.now()
    ? `<div class="cktimer"><b class="gwclock" role="timer" data-ckt="${k}">${ckLeft(t)}</b><span>${esc(t.name)}</span><button type="button" class="icon-btn" data-ck="off" data-k="${k}" aria-label="Zrušit minutku ${esc(t.name)}">✕</button></div>`
    : `<div class="cktimer due"><b>⏰ Hotovo</b><span>${esc(t.name)}</span><span class="ckbtns"><button type="button" class="btn sec" data-ck="more" data-k="${k}">+ 1 min</button><button type="button" class="btn" data-ck="off" data-k="${k}">OK</button></span></div>`).join("");
  function drawCook() {
    const n = CK.steps.length, step = CK.steps[CK.i], last = CK.i === n - 1, times = step ? ckTimes(step) : [];
    const e = catEntry(CK.dish), sv = /sous-vide/i.test(CK.dish) && step && /sous-vide|tabulk|lázn/i.test(step) && svOf(CK.dish, CK.raw);
    const table = `<table class="items rctable">${CK.items.map(([nm, g]) => `<tr><td>${esc(nm)}</td><td class="k"><b>${grams(g5(g))}</b>${pcs(nm, g)}</td></tr>`).join("")}</table>`;
    $("#modalBody").innerHTML = `<div id="cook"><div class="row between small muted"><span>${esc(CK.dish)}</span><span>${step ? `krok ${CK.i + 1} z ${n}` : "příprava"}</span></div><div class="bar"><i style="width:${pct(CK.i + 1, n)}%"></i></div>
      <h2 tabindex="-1">${step ? `Krok ${CK.i + 1}` : "Nachystej si suroviny"}</h2>
      ${step ? `<p class="ckstep">${esc(step)}</p>` : `<p class="small muted">Množství je celkem${CK.two ? `: ${me()} + ${hus()}` : ""}${CK.days === 2 ? ", na 2 dny" : ""}.</p>${table}`}
      ${sv ? `<p><b>${sv.t} °C</b>, podle tloušťky masa: ${sv.times.map(([a, b]) => `${a} ${b}`).join(", ")}.</p><div class="row">${sv.times.map(([a, b]) => `<button type="button" class="chip" data-ck="go" data-min="${svMin(b)}" data-name="Sous-vide, maso ${esc(a)}">⏱ ${esc(a)}: ${esc(b)}</button>`).join("")}</div>` : step && /tabulk/i.test(step) ? airHtml(CK.dish, CK.raw) : ""}
      ${times.length ? `<div class="row">${times.map(x => `<button type="button" class="btn sec" data-ck="go" data-min="${x.min}" data-name="Krok ${CK.i + 1}, ${x.label}">⏱ Spustit ${x.label}</button>`).join("")}</div>` : ""}
      <div id="ckTimers" aria-live="polite">${ckTimers()}</div>
      <div class="row between gwnav"><button type="button" class="btn sec" data-ck="back"${step ? "" : " disabled"}>← Zpět</button><button type="button" class="btn" data-ck="${last ? "end" : "next"}">${last ? "✓ Hotovo" : "Další →"}</button></div>
      ${step ? `<details class="howto small"${ckOpen ? " open" : ""}><summary>🧺 Kolik čeho</summary>${table}</details>` : ""}
      <p class="small muted">Minutka zvoní, jen když máš appku otevřenou. ${sv ? "Na sous-vide si radši nastav budík v telefonu." : "Když telefon zamkneš, čas běží dál, ale nezazvoní."}</p>
      <button type="button" class="chip" data-ck="drop">Ukončit vaření</button></div>`;
    ckRun();
  }
  let ckOpen = false;
  function ckRun() { clearInterval(ckTick); ckTick = CK && CK.t.length ? setInterval(ckTickFn, 250) : null; }
  function ckTickFn() {
    if (!CK || !CK.t.length) return clearInterval(ckTick);
    const now = Date.now(); let fresh = false;
    CK.t.forEach((t, k) => { const el = $(`[data-ckt="${k}"]`); if (el && t.end > now) el.textContent = ckLeft(t); if (t.end <= now && !t.rang) { t.rang = 1; fresh = true; t.stop = now + 30e3; } });
    if (CK.t.some(t => t.rang && t.stop > now) && now - ckRing > 1500) { ckRing = now; gwBeep(); }
    if (!fresh) return;
    ckSave(); if ($("#ckTimers")) $("#ckTimers").innerHTML = ckTimers(); else { say("⏰ Minutka je hotová: " + CK.t.filter(t => t.rang).pop().name); ckBoxDraw(); }
  }
  function cookBanner() {
    if (!CK) return "";
    const due = CK.t.filter(t => t.end <= Date.now()).length;
    return `<div class="card notice"><span><b>🍳 ${due ? "Minutka je hotová" : "Máš rozvařeno"}:</b> ${esc(CK.dish)}, ${CK.i < 0 ? "příprava" : `krok ${CK.i + 1} z ${CK.steps.length}`}</span> <button type="button" class="btn" data-ckopen>Pokračovat</button></div>`;
  }
  const ckBoxDraw = () => { const b = $("#ckBox"); if (b) b.innerHTML = cookBanner(); };
  function openCook() { audioOn(); drawCook(); if (!$("#modal").open) $("#modal").showModal(); $("#modal").scrollTop = 0; $("#cook h2").focus({ preventScroll: true }); keepAwake(); }
  $("#view").addEventListener("click", e => { if (e.target.closest("[data-ckopen]") && CK) openCook(); });
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-ck]"); if (!b) return; const a = b.dataset.ck, k = +b.dataset.k; audioOn();
    if (a === "start") {
      const dish = b.dataset.dish, en = catEntry(dish), steps = ((en && en.steps) || window.RECIPES[dish]).slice(), mult = (1 + (RC.two ? husK() || 1.5 : 0)) * RC.days, items = RC.items.filter(i => i[0] && i[1]);
      if (CK && CK.dish === dish && CK.days === RC.days && CK.two === RC.two) return openCook();
      if (CK && CK.t.some(t => t.end > Date.now()) && !confirm(`Ještě běží minutka u jídla ${CK.dish}. Ukončit ho a začít tohle?`)) return;
      if (RC.days === 2 && !/zít|druhý den|2 dny/i.test(steps.join(" "))) {
        const sv = /sous-vide/i.test(dish) ? steps.findIndex(x => /sous-vide/i.test(x)) : -1;
        if (sv >= 0) steps.splice(sv + 1, 0, "Sáčky s masem na zítra neotvírej. Dej je na 30 minut do vody s ledem a pak do lednice.");
        steps.push(sv >= 0 ? "Přílohu na zítra dej do krabiček a nejpozději do hodiny do lednice." : "Porci na zítra dej do krabiček a nejpozději do hodiny do lednice.");
      }
      CK = { dish, steps, items: items.map(([n, g]) => [n, g * mult]), raw: items, two: RC.two, days: RC.days, i: -1, t: [], at: Date.now() }; ckOpen = false; ckSave(); return openCook();
    }
    if (!CK) return;
    if (a === "drop" && !confirm("Ukončit vaření? Minutky se zruší.")) return;
    if (a === "end" && CK.t.some(t => t.end > Date.now()) && !confirm("Ještě běží minutka. Opravdu hotovo?")) return;
    if (a === "drop" || a === "end") { CK = null; ckSave(); clearInterval(ckTick); $("#modal").close(); return a === "end" ? say("Uvařeno, dobrou chuť! 🍽️") : undefined; }
    if (a === "go") CK.t.push({ name: b.dataset.name, end: Date.now() + +b.dataset.min * 60e3 });
    if (a === "off") CK.t.splice(k, 1);
    if (a === "more") CK.t[k] = { name: CK.t[k].name, end: Date.now() + 60e3 };
    if (a === "next") CK.i++; if (a === "back") CK.i--;
    CK.at = Date.now(); ckSave();
    if (a === "next" || a === "back") return openCook();
    $("#ckTimers").innerHTML = ckTimers(); ckRun(); if (a !== "go") $("#cook h2").focus({ preventScroll: true });
  });
  $("#modal").addEventListener("toggle", e => { if (e.target.closest("#cook")) ckOpen = e.target.open; }, true);
  $("#modal").addEventListener("close", () => { if ($("#cook")) $("#modalBody").innerHTML = ""; ckBoxDraw(); });
  if (CK) ckRun();
  // Úprava cviků nesmí smazat rozepsané váhy
  function changeTrain(label, fn) {
    const tr = trains(), sel = trainSel(), date = $("#gdate").value, typed = {};
    tr[sel].forEach((n, i) => { typed[n] = [...document.querySelectorAll(`[data-gkg="${i}"], [data-grep^="${i}."]`)].map(x => x.value); });
    const next = Object.fromEntries(Object.keys(tr).map(k => [k, tr[k].slice()])); fn(next[sel]); gymSel = sel[0];
    withUndo(label, () => { S.train = next; });
    $("#gdate").value = date;
    next[sel].forEach((n, i) => { if (typed[n]) document.querySelectorAll(`[data-gkg="${i}"], [data-grep^="${i}."]`).forEach((x, k) => { x.value = typed[n][k] || ""; }); });
  }
  function keepTyped(fn) {
    if (!$("#gdate")) return fn(); // sbalený trénink nemá co ztratit
    const q = () => [...document.querySelectorAll("[data-gkg], [data-grep], [data-gfeel]")], v = q().map(x => x.value), date = $("#gdate").value;
    fn(); q().forEach((x, i) => { if (v[i] != null) x.value = v[i]; }); if ($("#gdate")) $("#gdate").value = date;
  }
  let pickAt = null; // co se mění: číslo cviku, nebo null = přidat nový
  // Které části těla trénink procvičí. Chybějící část jde klepnutím doplnit.
  function bodyCheck(list) {
    const on = new Set(list.flatMap(n => window.GYM_BODY[n] || [])), all = Object.keys(window.GYM_PARTS), miss = all.filter(p => !on.has(p)), own = list.some(n => !window.GYM_BODY[n]);
    return `<div class="gbody"><b class="small">${miss.length ? "Tenhle trénink procvičí" : "💪 Procvičíš celé tělo"}</b><div class="gparts">${all.map(p => on.has(p) ? `<span class="gpart">✓ ${p}</span>` : `<button type="button" class="gpart miss" data-gadd="${window.GYM_PARTS[p]}">+ ${p}</button>`).join("")}</div>
      ${(M => M.length ? `<div class="gfig2" role="img" aria-label="Svaly v tréninku: ${M.map(m => m.name.toLowerCase()).join(", ")}">${figs(M, true)}</div>` : "")(exMus(list))}
      ${miss.length ? `<p class="small muted">Chybí: ${miss.join(", ").toLowerCase()}. Klepni a vyber cvik.${own ? " Vlastní cviky se tu nepočítají." : ""}</p>` : ""}</div>`;
  }
  function openPicker(at, first) {
    const tr = trains(), sel = trainSel(), cur = at == null ? null : tr[sel][at], G = window.GYM_LOAD;
    pickAt = at;
    const mine = cur && G[cur] ? G[cur][0] : first || null, groups = Object.keys(window.GYM_GROUPS).sort((a, b) => (b === mine) - (a === mine));
    $("#modalBody").innerHTML = `<h2>${cur ? `Vyměnit: ${esc(cur)}` : isHome(sel) ? "Přidat cvik doma" : `Přidat cvik do tréninku ${sel}`}</h2>${cur && mine ? `<p class="small muted">Nahoře jsou cviky na stejné svaly.</p>` : ""}
      ${groups.map(g => { const l = Object.keys(G).filter(n => G[n][0] === g && (isHome(sel) ? window.GYM_HOME.includes(n) : !/gum|1,5 kg|kuchyň|na schod/.test(n)) && !tr[sel].includes(n)); return l.length ? `<h3 class="pickh">${window.GYM_GROUPS[g]}</h3><div class="picks">${l.map(n => `<button type="button" class="pick" data-pick="${esc(n)}">${gymPic(n)}<b>${esc(n)}</b></button>`).join("")}</div>` : ""; }).join("")}
      <h3 class="pickh">Vlastní cvik</h3><form id="pickForm" class="row"><input class="inp" id="pickOwn" maxlength="60" aria-label="Název cviku" placeholder="např. cvik od trenéra" style="flex:1;width:auto;text-align:left"><button class="btn">${cur ? "Vyměnit" : "Přidat"}</button></form>
      <p class="small muted">Když je v názvu „sekundy“, zapisuje se čas místo váhy.</p>`;
    if (!$("#modal").open) $("#modal").showModal();
  }
  function pick(n) {
    n = n.trim(); if (!n) return;
    const tr = trains(), sel = trainSel(), at = pickAt;
    if (tr[sel].includes(n)) return say("Tenhle cvik už v tréninku máš.");
    $("#modal").close();
    changeTrain(at == null ? "Cvik přidaný" : "Cvik vyměněný", l => { at == null ? l.push(n) : l.splice(at, 1, n); });
  }
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-homemode], [data-viddone], [data-homekey]"); if (!b) return;
    const date = okDate($("#gdate").value) ? $("#gdate").value : todayISO(); gymSel = "D";
    if (b.dataset.homemode) { homeMode = b.dataset.homemode; render(); $("#gdate").value = date; return $(`[data-homemode="${homeMode}"]`).focus(); }
    if (b.dataset.homekey) { homeKey = b.dataset.homekey; render(); $("#gdate").value = date; return $(`[data-homekey="${homeKey}"]`).focus({ preventScroll: true }); }
    const note = b.dataset.viddone;
    if (S.workouts.some(w => w.date === date && w.plan === "D" && w.note === note)) return say("Tohle video už máš ten den zapsané.");
    gymOpen = true; // ať jde hned zapsat i druhé video
    withUndo("Zapsáno, výborně! 💪", () => { S.workouts.push({ date, plan: "D", ex: [], note }); });
  });
  $("#modal").addEventListener("click", e => { const b = e.target.closest("[data-pick]"); if (b) pick(b.dataset.pick); });
  $("#modal").addEventListener("submit", e => { if (e.target.id === "pickForm") { e.preventDefault(); pick($("#pickOwn").value); } });
  // Cvičení podle videa: otevře se na YouTube, tady se jen zapíše, že je hotovo
  let homeMode = "own";
  const homeSeg = () => `<div class="seg homeseg"><button type="button" data-homemode="own" class="${homeMode === "own" ? "on" : ""}">Gumy a činky</button><button type="button" data-homemode="video" class="${homeMode === "video" ? "on" : ""}">📺 Podle videa</button></div>`;
  const homeDone = h => S.workouts.filter(w => w.plan === "D" && w.ex.length && (h.id === "D" ? !w.note : w.note === h.name)).map(w => w.date).sort();
  // Který trénink doma dát teď: den po fitku a před ním nohy ne, jinak ten, který byl nejdéle vynechaný.
  function homeTip() {
    const t = tOf(todayISO()), near = [-1, 0, 1].some(d => { const x = addDays(t, d), k = (new Date(x).getDay() + 6) % 7; return S.workouts.some(w => isGymW(w) && w.date === iso(x)) || (d >= 0 && gymDayList().concat(trainerDayList()).includes(k)); });
    const l = window.HOME_PLANS.filter(h => near ? h.light : h.id !== "D5"), last = h => homeDone(h).pop() || "";
    return { near, h: l.reduce((a, h) => last(h) < last(a) ? h : a, l[0]) };
  }
  function homePicker() {
    const h = homePlan(homeKey), T = homeTip();
    return `<div class="homeplans" role="group" aria-label="Trénink doma">${window.HOME_PLANS.map(x => { const c = homeDone(x).length; return `<button type="button" class="chip${x.id === homeKey ? " on" : ""}" data-homekey="${x.id}">${x.i} ${esc(x.name)}${c ? ` <span class="small">✓ ${c}×</span>` : ""}</button>`; }).join("")}</div>
      <p class="small" id="homeTip">👉 <b>Teď se hodí: ${esc(T.h.name)}.</b> ${T.near ? "Máš fitko dnes, včera nebo zítra, tak doma jen něco lehčího." : homeDone(T.h).length ? "Tenhle jsi měla nejdéle ze všech." : "Ten jsi ještě nezkoušela."}</p>
      <p class="small">🏠 <b>${esc(h.name)}, asi ${h.min} minut.</b> ${esc(h.info)} ${h.sets === 3 ? "Ze začátku stačí 2 série." : "Dvě série, pauzy jsou krátké."} Zahřej se 3–5 minut chůzí na pásu nebo po bytě. Gumu si předem prohlédni, natrženou nepoužívej.</p>${pamTip()}`;
  }
  const videoCount = title => S.workouts.filter(w => w.plan === "D" && w.note === title).length;
  const videoList = () => `<p class="small">Vyber si jedno video, pusť ho a cvič s ním. Dělej přestávky, kdy potřebuješ. Všechna jsou podle popisu bez skákání.</p>
    ${Object.entries(window.VIDEOS).map(([g, l]) => `<h3 class="pickh">${esc(g)}</h3>${l.map(([id, t, min, who, info]) => { const name = `${t} (${who})`, c = videoCount(name);
      return `<div class="vid"><div><b>${esc(t)}</b><div class="small muted">${min} min · ${g === who ? "" : esc(who) + " · "}${esc(info)}${c ? ` · <b>✓ ${c}×</b>` : ""}</div></div><div class="row"><a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${id}" aria-label="Pustit na YouTube: ${esc(t)}">▶ Pustit</a><button type="button" class="btn sec" data-viddone="${esc(name)}" aria-label="Odcvičeno: ${esc(t)}">✓ Odcvičeno</button></div></div>`; }).join("")}`).join("")}
    <p class="small muted">Při ostré bolesti, závrati nebo tlaku na hrudi přestaň. Když tě bolí zápěstí, opři se o předloktí nebo cvik vynech.</p>`;
  // Drobnosti na cvičení domů, od nejužitečnější
  const gearCard = () => `<details class="howto small" id="gear"><summary>🛍️ Co se hodí dokoupit domů</summary><p>Na začátek ti stačí, co máš. Kupuj po jedné věci, od nejužitečnější.</p><ol>${window.HOME_GEAR.buy.map(([n, w, k]) => `<li><b>${esc(n)}:</b> ${esc(w)} <span class="muted">${esc(k)}</span></li>`).join("")}</ol>
      <p><b>Zadarmo z domova:</b> ${esc(window.HOME_GEAR.free)}</p><p><b>Neutrácej za:</b> ${esc(window.HOME_GEAR.skip)}</p><p>⚠️ ${esc(window.HOME_GEAR.safe)}</p></details>`;
  // Uvolnění na válci po cvičení, nic se nezapisuje
  const rollerCard = () => `<details class="howto small" id="roller"><summary>Na konec: 5 minut na válci</summary><ol>
      <li><b>Lýtka:</b> sedni si, válec pod lýtka a pomalu popojížděj.</li>
      <li><b>Zadní strana stehen:</b> posuň válec výš, ruce opři za sebou.</li>
      <li><b>Zadek:</b> sedni si na válec a nakloň se trochu na jednu stranu, pak na druhou.</li>
      <li><b>Přední strana stehen:</b> lehni si na břicho a opři se o předloktí.</li>
      <li><b>Horní záda:</b> válec pod lopatky, ruce za hlavu, zadek nech na zemi.</li></ol>
      <p>Každé místo asi 30–60 vteřin, pomalu a s klidným dechem. Má to být příjemný tlak, ne bolest.</p>
      <p>⚠️ Nejezdi po bedrech, krku ani přes kolena. Vynech místa s křečovými žilami nebo modřinou. Po žilní trombóze válec nepoužívej, dokud se nezeptáš lékaře.</p>
      <a class="gvid" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=klKKUst5nRQ">▶ Video<span class="muted"> (česky)</span></a>
      <p><b>Radši s časovačem?</b></p><div class="row"><button type="button" class="btn sec" data-rt="valec-nohy">▶ Válec na nohy</button><button type="button" class="btn sec" data-rt="valec-zada">▶ Po dni u počítače</button></div></details>`;
  // Pás při práci: [od kterého týdne, kolikrát denně, minut najednou]
  const DESK = [[0, 1, 10], [1, 2, 10], [2, 2, 15], [4, 2, 20], [6, 3, 20], [9, 3, 30]];
  function deskCard() {
    const P = planInfo(), wk = P ? Math.max(0, P.wk) : 0, d = DESK.filter(x => x[0] <= wk).pop();
    return `<details class="howto small" id="desk"><summary>Pás při práci: jak začít a jak s ním hubnout</summary>
      <p><b>${P && P.since < 0 ? "Na začátek" : "Teď"}:</b> v pracovní den ${d[1]}× ${d[2]} minut. Když to jde lehce, přidávej podle tabulky.</p>
      <table class="wlist">${DESK.map((x, i) => `<tr><td>${i + 1 < DESK.length ? (DESK[i + 1][0] - x[0] > 1 ? `${x[0] + 1}.–${DESK[i + 1][0]}. týden` : `${x[0] + 1}. týden`) : `od ${x[0] + 1}. týdne`}</td><td><b>${x[1]}× ${x[2]} min</b> denně</td></tr>`).join("")}</table>
      <p><b>Připrav si místo</b></p><ol>
        <li>Stůl zvedni tak, aby lokty byly v pravém úhlu, když na pásu stojíš. Horní okraj monitoru dej do výšky očí.</li>
        <li>Obuj si pevné boty. Kabely a věci dej z cesty, za pásem nech volné místo.</li>
        <li>Měj po ruce pití v zavřené láhvi a ovladač pásu.</li></ol>
      <p><b>Jak při tom pracovat</b></p><ol>
        <li>Nastav 1,5–2,5 km/h. Když se ti houpe text nebo děláš překlepy, zpomal.</li>
        <li>Choď u hovorů, čtení a e-mailů. Na soustředěnou práci si sedni.</li>
        <li>Střídej chůzi, sezení a stání. Celý den na pásu není cíl.</li>
        <li>Pás vždycky nejdřív zastav, teprve potom slez.</li></ol>
      <p><b>Jak s ním hubnout</b></p><ol>
        <li>Hodina pomalé chůze spálí navíc jen kolem 100–150 kcal. Hubneš hlavně jídlem, pás tomu pomáhá.</li>
        <li>Drž se jídelníčku a kvůli chůzi si nepřidávej svačinu.</li>
        <li>Důležitější než rychlost je chodit skoro každý den. I 10 minut se počítá.</li>
        <li>Pomalou chůzi klidně kombinuj s jednou svižnější procházkou týdně a s posilováním.</li></ol>
      <p>⚠️ Když začnou bolet chodidla, lýtka nebo záda, dej si den volna a pak se vrať o řádek výš.</p></details>`;
  }
  // Týdenní cíl chůze: vlastní z Profilu, jinak podle tabulky pro pás (5 pracovních dnů)
  function walkGoal(t = tOf(todayISO())) {
    const own = Math.round(num(S.profile.walkGoal) || 0); if (own > 0) return own;
    const A = planAt(t), wk = A ? A.wk : 0, d = DESK.filter(x => x[0] <= wk).pop();
    return d[1] * d[2] * 5;
  }
  function walkGoalBar(min) {
    const G = walkGoal(), gr = k => r0(Math.round(G / 60 * k / 7.7 / 10) * 10); // k = kcal za hodinu, 7,7 kcal na gram
    return `<div id="walkGoal"><div class="bar"><i style="width:${pct(min, G)}%"></i></div>
      <div class="small muted">${min >= G ? "✓ Týdenní cíl splněný" : `Do cíle zbývá ${G - min} min`} · cíl ${G} min (${num(S.profile.walkGoal) > 0 ? "tvůj z Profilu" : "podle tabulky pro pás"}). Celý cíl dá zhruba ${gr(100)}–${gr(150)} g dolů za týden, když si kvůli chůzi nepřidáš jídlo.</div></div>`;
  }
  const KINDS = { pas: "Na pásu", ven: "Venku" };
  function walkCard(monday) {
    const ks = [...S.walks].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id), kind = walkKind || (ks.find(w => KINDS[w.kind]) || {}).kind || "ven", week = walkMin(monday, todayISO());
    return `<div class="card walks"><div class="row between"><h2 style="margin:0">🚶 Chození</h2><span class="small muted">tenhle týden <b>${week} min</b></span></div>${walkGoalBar(week)}
      <form id="kform" class="row" style="margin-top:10px">
        <div class="seg">${Object.entries(KINDS).map(([k, l]) => `<button type="button" data-walkkind="${k}" class="${kind === k ? "on" : ""}">${l}</button>`).join("")}</div>
        <input class="inp" type="date" id="kdate" min="${DATE_MIN}" value="${todayISO()}" max="${todayISO()}" aria-label="Datum chození" style="width:auto">
        <label class="small"><input class="inp" type="number" id="kmin" min="1" max="600" step="1" inputmode="numeric" placeholder="30" required style="width:80px"> minut</label>
        <button class="btn">Zapsat</button></form>
      <div class="row quickwalk small"><span>Rychle na pásu:</span>${[10, 15, 20, 30].map(m => `<button type="button" class="chip" data-quickwalk="${m}" aria-label="Zapsat dnes ${m} minut na pásu">+${m}</button>`).join("")}</div>
      ${ks.length ? `<table class="wlist">${ks.slice(0, 5).map(w => `<tr><td>${fmtDate(w.date)}</td><td>${w.kind === "beh" ? `🏃 Běh${w.run ? `, krok ${w.run}` : ""}` : KINDS[w.kind] + (beltPlan(w.belt) ? `, ${esc(beltPlan(w.belt).name.toLowerCase())}` : "")}</td><td>${w.min} min</td><td><button class="icon-btn" data-kdel="${w.id}" aria-label="Smazat chození">✕</button></td></tr>`).join("")}</table>` : ""}
      ${deskCard()}
      <details class="howto small" id="beltTips"><summary>Tipy a triky na pás</summary><ol>
        <li><b>Spoj ho s něčím, co máš ráda:</b> seriál, podcast nebo telefonát jen na pásu. Čas uteče rychleji.</li>
        <li><b>Dej mu pevnou chvíli:</b> třeba první e-maily nebo 10 minut po obědě. Krátká chůze po jídle taky pomáhá držet krevní cukr v klidu.</li>
        <li><b>Nech ho připravený:</b> když je pás rozložený a boty stojí vedle, půjdeš spíš.</li>
        <li><b>Pravidlo 5 minut:</b> když se nechce, jdi jen na 5 minut. Většinou zůstaneš déle.</li>
        <li><b>Střídej tempo:</b> když zrovna nepracuješ, zkus 3 minuty pomalu a 1 minutu svižně, pětkrát dokola.</li>
        <li><b>Nedrž se madel:</b> choď zpříma, dívej se před sebe a ruce nech volně houpat. Když se musíš držet, zpomal.</li>
        <li><b>Přidávej nejdřív minuty, pak rychlost.</b> Nikdy obojí v jednom týdnu.</li>
        <li><b>Prostřídej boty</b> a po chůzi protáhni lýtka, 30 vteřin každou nohu.</li>
        <li><b>Kalorie na displeji ber s rezervou.</b> Bývají nadsazené, proto si podle nich nepřidávej jídlo.</li>
        <li><b>Starej se o něj:</b> pás otírej, hlídej, ať běží rovně, a maž ho podle návodu.</li></ol></details></div>`;
  }
  // ---------- od chůze k běhu ----------
  const RUN_KEY = "jidelnicek-beh", WARM = 300, RUNS = window.RUN_PLAN, BELT = window.BELT_PLANS, beltPlan = id => BELT.find(b => b.id === id) || beltBit(id);
  // Obyčejný kousek chůze podle tabulky: "kus15" = 15 minut
  function beltBit(id) { const m = /^kus(10|15|20|30)$/.exec(id || ""); return m ? { id, i: "🚶‍♀️", name: `Chůze ${m[1]} minut`, parts: [["Rozchození", 2, 0, "1,5–2"], ["Pohodová chůze", m[1] - 3, 0, "2–3"], ["Zpomalení", 1, 0, "1,5"]] } : undefined; }
  let RUN = null, runTick = null, runSel = null, runPhase = -1;
  try { const r = JSON.parse(localStorage.getItem(RUN_KEY)); if (r && (RUNS[r.step - 1] || beltPlan(r.belt)) && r.t0 > 0) RUN = r; } catch (e) { /* poškozený rozběhnutý běh se zahodí */ }
  const runStore = () => { try { RUN ? localStorage.setItem(RUN_KEY, JSON.stringify(RUN)) : localStorage.removeItem(RUN_KEY); } catch (e) { /* plné úložiště: běží dál v paměti */ } };
  const runCount = step => S.walks.filter(w => w.kind === "beh" && w.run === step && !(w.f >= 3)).length; // těžký nebo bolavý běh (f 3, 4) se nepočítá, krok se zopakuje
  const runNext = () => { const i = RUNS.findIndex((_, k) => runCount(k + 1) < 2); return i < 0 ? RUNS.length : i + 1; };
  const phasesOf = step => { const [n, r, w] = RUNS[step - 1], out = [["Rozehřátí chůzí", WARM, 0]]; for (let i = 1; i <= n; i++) { out.push([`Běh ${i} z ${n}`, r, 1, "", RUN_CUES[(i - 1) % RUN_CUES.length]]); if (i < n) out.push(["Chůze", w, 0]); } return out.concat([["Zklidnění chůzí", WARM, 0]]); };
  // Odpočítávání běží buď pro krok běhu (RUN.step), nebo pro trénink na pásu (RUN.belt)
  // Vlastní rychlosti: S.belt = { slow, fast, mute, at }. Bez nich platí doporučené rozmezí z rozpisu.
  const beltOwn = k => { const v = num((S.belt || {})[k]); return v >= 1 && v <= 7 ? v : 0; }, beltVoice = () => !!speech && !(S.belt || {}).mute;
  const kmhOf = ([n, , fast, kmh]) => { const v = kmh && (fast ? beltOwn("fast") : /^(Pohodová chůze|Pomalu|Chůze)$/.test(n) ? beltOwn("slow") : 0); return v ? String(v).replace(".", ",") : kmh; };
  let beltU = null, beltT = null;
  const beltHush = () => { clearTimeout(beltT); hush(); };
  function beltSpeak(txt, wait = 0) {
    beltHush(); if (beltVoice()) sayCs(txt, wait);
  }
  function sayCs(txt, wait) {
    const go = () => { try {
      beltU = new SpeechSynthesisUtterance(txt.replace(/2× /g, "dvakrát ").replace(/(\d)–(\d)/g, "$1 až $2")); beltU.lang = "cs-CZ";
      const v = speech.getVoices().find(x => /^cs/i.test(x.lang)); if (v) beltU.voice = v; speech.speak(beltU);
    } catch (e) { /* bez hlasu, zůstane pípání */ } };
    if (wait) beltT = setTimeout(go, wait); else go();
  }
  // Co říct na začátku části: zrychli, zpomal, zastav pás
  function beltSay(wait) {
    if (RUN && !RUN.belt) return runSay(wait);
    if (!RUN || RUN.paused) return;
    const { i, ph } = runAt(runElapsed()), p = ph[i], q = ph[i - 1];
    if (!p) return beltSpeak("Hotovo, výborně! Slez, až pás úplně stojí, a trénink ulož.", wait);
    const [n, , fast, kmh, cue] = p;
    beltSpeak(!kmh ? `${n}. ${cue}` : !q ? `Začínáme. ${cue} Rychlost ${kmh}.` : !q[3] ? `Zpátky na pás. Zapni nejnižší rychlost a postupně přidej na ${kmh}.`
      : i === ph.length - 1 ? `Poslední část. Zpomal na ${kmh}. ${cue}` : fast ? `Zrychli na ${kmh}. ${cue}` : q[2] ? `Zpomal na ${kmh}. ${cue}` : `${n}, rychlost ${kmh}. ${cue}`, wait);
  }
  function beltSet() {
    return `<details class="howto small" id="beltSet"><summary>Moje rychlosti${speech ? " a hlas" : ""}</summary>
      <p>Jdi pár minut na pásu a přečti si z něj číslo. Pohodově si povídáš celými větami, svižně zvládneš jen krátké. Tréninky pak ukážou tvoje rychlosti. Prázdné políčko = doporučené rozmezí.</p>
      <div class="row">${[["slow", "Pohodově", "2,5"], ["fast", "Svižně", "4"]].map(([k, l, ph]) => `<label>${l} <input class="inp" type="number" min="1" max="7" step="0.1" inputmode="decimal" data-beltkmh="${k}" placeholder="${ph}" value="${beltOwn(k) || ""}" style="width:84px"> km/h</label>`).join("")}</div>
      ${speech ? `<label class="row beltvoice"><input type="checkbox" data-beltvoice${beltVoice() ? " checked" : ""}> <span>Říkat nahlas, kdy zrychlit, zpomalit a zastavit</span></label><button type="button" class="chip" data-belttry>🔊 Vyzkoušet hlas</button>` : ""}</details>`;
  }
  $("#view").addEventListener("change", e => { if (e.target.dataset.exvoice != null) setVoice("home", e.target.checked); });
  $("#view").addEventListener("change", e => {
    const t = e.target, k = t.dataset.beltkmh, put = o => { S.belt = Object.assign({}, S.belt, o, { at: Date.now() }); save(); };
    if (t.dataset.beltvoice != null) { put({ mute: !t.checked }); return t.checked ? beltSpeak("Hlas je zapnutý.") : beltHush(); }
    if (!k) return;
    const v = t.value === "" && !t.validity.badInput ? 0 : Math.round(num(t.value) * 10) / 10, slow = k === "slow" ? v : beltOwn("slow"), fast = k === "fast" ? v : beltOwn("fast");
    const bad = v && !(v >= 1 && v <= 7) || t.validity.badInput ? "Napiš rychlost od 1 do 7 km/h." : slow && fast && fast <= slow ? "Svižná rychlost musí být vyšší než pohodová." : "";
    if (bad) { t.value = beltOwn(k) || ""; return say(bad); }
    put({ [k]: v }); t.value = v || ""; say(v ? "Rychlost uložená, tréninky ji ukážou" : "Zpátky doporučené rozmezí");
    BELT.forEach(b => { const o = document.querySelector(`[data-beltparts="${b.id}"]`); if (o) o.innerHTML = partsHTML(b); });
  });
  $("#view").addEventListener("click", e => { if (e.target.closest("[data-belttry]")) { if (!beltVoice()) return say("Hlas je vypnutý. Nejdřív ho zapni."); beltSpeak(`Zrychli na ${kmhOf(["", 0, 1, "3,5–4,5"])}. Kratší krok a rychlejší nohy.`); } });
  const partsHTML = b => b.parts.map(p => `<li>${esc(p[0])}: <b>${p[1]} min</b>${p[3] ? `, ${kmhOf(p)} km/h` : ", pás stojí"}</li>`).join("");
  const beltPhases = b => b.parts.map(([n, min, fast, kmh, cue], i, l) => [n, min * 60, fast, kmhOf([n, min, fast, kmh]), cue || (i ? i === l.length - 1 ? CUES.end : CUES[fast ? "fast" : "slow"][i % 3] : CUES.start)]), beltMin = b => b.parts.reduce((a, p) => a + p[1], 0);
  const CUES = { start: "Zapni nejnižší rychlost, pomalu nastup a teprve pak přidej.", end: "Zpomaluj až na nejnižší rychlost. Slez, až pás úplně stojí.",
    slow: ["Dívej se před sebe, ne na nohy.", "Ramena dolů, ruce nech volně houpat.", "Zhluboka dýchej, klidně si povídej."], fast: ["Kratší krok a rychlejší nohy.", "Zatni trochu břicho a jdi zpříma, nepředkláněj se.", "Pokrč lokty a pomáhej si rukama."] };
  const nowPhases = () => RUN.belt ? beltPhases(beltPlan(RUN.belt)) : phasesOf(RUN.step), nowTotal = () => nowPhases().reduce((a, p) => a + p[1], 0);
  const beltCount = id => S.walks.filter(w => w.belt === id).length;
  // Týden na pásu: v pracovní den kousky podle tabulky DESK, svižnější tréninky jen ve dnech bez fitka a nikdy dva dny po sobě
  // Když už běhá, svižné tréninky na pásu se vynechají, běh je nahradí
  const runsNow = () => S.walks.some(w => w.kind === "beh" && w.date > iso(addDays(tOf(todayISO()), -14)));
  function beltWeek(wk, taken, run = runsNow()) {
    const W = window.BELT_WEEKS, now = W.filter(x => x.from <= wk).pop(), mix = run ? [] : now.mix[wk % now.mix.length], busy = taken || [...gymDayList(), ...trainerDayList(), ...dayList("homeDays")];
    const d = DESK.filter(x => x[0] <= wk).pop(), days = Array.from({ length: 7 }, (_, i) => ({ n: i < 5 ? d[1] : 0, min: d[2], extra: null })), used = [];
    for (const id of mix) {
      const free = [0, 5, 1, 6, 3, 2, 4].filter(i => !used.includes(i)), far = i => used.every(u => Math.min(Math.abs(u - i), 7 - Math.abs(u - i)) > 1);
      const i = [free.find(i => !busy.includes(i) && far(i)), free.find(i => !busy.includes(i))].find(x => x != null); if (i == null) break;
      used.push(i); days[i].extra = beltPlan(id); if (days[i].n > 1) days[i].n--; else days[i].n = 0;
    }
    return { now: run ? { from: now.from, text: "Teď, když běháš, choď na pásu jen pohodově. Svižné tréninky na pásu nahradil běh." } : now, days };
  }
  // Dlaždice na hlavní stránce: spustí to, co dnes na pásu ještě zbývá. Nejdřív pohodové kousky, pak svižnější trénink.
  function beltTile(key) {
    const P = planInfo(); if (!P || P.since < 0 || !isToday(S.week, S.day) || pauseOn(key)) return "";
    const x = beltWeek(Math.max(0, P.wk)).days[S.day], base = x.n * x.min, exDone = !x.extra || S.walks.some(w => w.date === key && w.belt === x.extra.id);
    if (!base && !x.extra && !beltOn()) return "";
    const min = walkMin(key) - (x.extra && exDone ? beltMin(x.extra) : 0), tile = (attr, t) => `<button class="tile belt-tile" ${attr}><span class="ti">👟</span><span><b>Pás</b><small>${t}</small></span></button>`;
    if (beltOn()) return tile(`data-beltstart="${RUN.belt}"`, "▶ pokračovat");
    if (min < base) return tile(`data-beltstart="kus${x.min}"`, `▶ ${x.min} min${min > 0 ? ` · máš ${min} z ${base}` : x.n > 1 ? ` · dnes ${x.n}×` : ""}`);
    if (!exDone) return tile(`data-beltstart="${x.extra.id}"`, `▶ ${esc(x.extra.name)}`);
    return tile(`data-af="${APP_MAP.findIndex(m => m[3] === "#belt")}"`, "✓ dnes splněno");
  }
  const beltDayTxt = x => [x.n ? `${x.n}× ${x.min} min pohodově` : "", x.extra ? `${x.extra.i} ${esc(x.extra.name)}` : ""].filter(Boolean).join(" + ") || "volno";
  function beltCard() {
    const P = planInfo(), wk = P ? Math.max(0, P.wk) : 0, W = window.BELT_WEEKS, { now, days } = beltWeek(wk), di = (new Date(tOf(todayISO())).getDay() + 6) % 7, x = days[di], act = RUN && RUN.belt;
    const ids = days.filter(d => d.extra).map(d => d.extra.id).concat(act && BELT.some(b => b.id === act) ? act : []), walked = walkMin(todayISO()), off = pauseOn(todayISO());
    const go = (id, txt, sec) => `<button type="button" class="btn${sec ? " sec" : ""}" data-beltstart="${id}"${RUN && act !== id ? " disabled" : ""}>▶ ${act === id ? "Pokračovat" : txt}</button>`;
    const row = b => { const c = beltCount(b.id), on = ids.includes(b.id);
      return `<div class="vid${on ? " now" : ""}"><div><b>${b.i} ${esc(b.name)}</b>${on ? ` <span class="pill ok">tenhle týden</span>` : ""}<div class="small muted">${beltMin(b)} min · ${esc(b.info)}${c ? ` · <b>✓ ${c}×</b>` : ""}</div></div>
          <div class="row"><button type="button" class="btn${on || act === b.id ? "" : " sec"}" data-beltstart="${b.id}"${RUN && act !== b.id ? " disabled" : ""} aria-label="${act === b.id ? "Pokračovat" : "Spustit"}: ${esc(b.name)}">▶ ${act === b.id ? "Pokračovat" : "Spustit"}</button><details class="howto small"><summary>Rozpis</summary><ol data-beltparts="${b.id}">${partsHTML(b)}</ol><p>${esc(b.tip)}</p></details></div></div>`; };
    const mine = BELT.filter(b => ids.includes(b.id)), rest = BELT.filter(b => !ids.includes(b.id));
    return `<div class="card" id="belt"><h2>👟 Tréninky na pásu</h2>
      <div id="beltToday"><p style="margin:0 0 4px"><b>Dnes:</b> ${off ? "pauza, odpočívej" : beltDayTxt(x)}</p>
      ${walked ? `<p class="small okt" style="margin:0 0 4px">✓ Dnes už máš ${walked} min chůze. Počítá se i procházka venku.</p>` : ""}
      ${off || !(x.n || x.extra) ? "" : `<div class="row">${x.n ? go("kus" + x.min, `Pustit ${x.min} minut`) : ""}${x.extra ? go(x.extra.id, esc(x.extra.name), x.n) : ""}</div>`}</div>
      <details class="howto small" id="beltPlan"><summary>Celý týden na pásu</summary><table class="wlist">${days.map((d, i) => `<tr${i === di ? ' class="now"' : ""}><td>${DAY_SHORT[i]}</td><td>${beltDayTxt(d)}</td></tr>`).join("")}</table>
        <p>${esc(now.text)} Kousky si rozděl, jak se ti hodí, nejlíp po jídle nebo u e-mailů. Když jdeš ven na procházku, jeden kousek vynech.</p>
        <p><b>Jak přidávat po týdnech</b></p><table class="wlist">${W.map((w, i) => `<tr${w === now ? ' class="now"' : ""}><td>${W[i + 1] ? `${w.from + 1}.–${W[i + 1].from}. týden` : `od ${w.from + 1}. týdne`}</td><td>${esc(w.text)}</td></tr>`).join("")}</table></details>
      ${beltHow()}
      ${beltSet()}
      ${mine.length ? `<div class="belts">${mine.map(row).join("")}</div>` : ""}
      <details class="howto" id="beltMore"><summary>${mine.length ? "Další tréninky" : "Všechny tréninky"} (${rest.length})</summary><div class="belts">${rest.map(row).join("")}</div></details>
      <p class="small muted">Rychlost ber jako vodítko a nastav si ji na pásu sama, appka ho neovládá. Při bolesti na hrudi, závrati nebo ostré bolesti přestaň.</p></div>`;
  }
  const beltHow = () => `<details class="howto small" id="beltHow"><summary>Jak na pásu cvičit krok za krokem</summary>
      <p><b>1. Než začneš</b></p><ul><li>Pevné boty, zavázané tkaničky, žádné ponožky.</li><li>Za pásem nech aspoň metr a půl volno. Ovladač a pití měj po ruce.</li><li>Jestli má pás bezpečnostní klips, připni si ho. Sklon nech na nule.</li></ul>
      <p><b>2. Nástup</b></p><ul><li>Zapni nejnižší rychlost, nastup a prvních pár kroků se klidně přidrž stolu.</li><li>První 2–5 minut jdi pomalu, teprve pak přidávej po půl kilometru v hodině.</li></ul>
      <p><b>3. Jak jít</b></p><ul><li>Hlava nahoru, dívej se před sebe. Ramena dolů, břicho lehce zpevni.</li><li>Došlápni na patu a převal se na špičku. Radši kratší krok než dlouhý.</li><li>Drž se uprostřed pásu, spíš vpředu. Při svižné chůzi se nedrž a pomáhej si rukama.</li></ul>
      <p><b>4. Jak rychle</b></p><table class="wlist"><tr><td><b>Při práci</b></td><td>1,5–2,5 km/h</td><td>v klidu píšeš a čteš</td></tr><tr><td><b>Pohodově</b></td><td>2–3 km/h</td><td>povídáš si celými větami</td></tr><tr><td><b>Svižně</b></td><td>3,5–4,5 km/h</td><td>zvládneš jen krátké věty</td></tr></table>
      <p>Důležitější než číslo je, jak se ti mluví. Když neřekneš ani krátkou větu, zpomal.</p>
      <p><b>5. Konec</b></p><ul><li>Poslední 2–5 minut zpomaluj. Slez, až pás úplně stojí. Chvilku se ti může zdát, že jedeš dál, to je normální.</li><li>Protáhni lýtka: ruce o zeď, jedna noha vzadu s patou na zemi, 30 vteřin na každou.</li></ul>
      <p><b>6. Co na pásu nedělat</b></p><ul><li>Nechoď pozadu ani bokem a necvič na něm s gumou nebo činkami. Cviky dělej vedle, když pás stojí, jako v tréninku Pás a posílení.</li><li>Neběhej, pokud to nemá výrobce v návodu.</li><li>Nepřidávej v jednom týdnu minuty i rychlost.</li></ul>
      <p>⚠️ Když bolí chodidla, lýtka nebo kolena, dej si den dva volno a vrať se k nižším minutám.</p></details>`;
  // Dva dny na běh: ne ve dnech cvičení, aspoň den volna mezi nimi, nejradši místo procházky a ne těsně před fitkem
  function runDays() {
    const G = [...gymDayList(), ...trainerDayList(), ...dayList("homeDays")], W = walkDayList(); let best = null;
    for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) {
      const gap = Math.min(j - i, 7 - j + i); if (gap < 2 || G.includes(i) || G.includes(j)) continue;
      const v = Math.min(gap, 3) + [i, j].reduce((a, d) => a + (W.includes(d) ? 2 : 0) - (G.includes((d + 1) % 7) ? 1.5 : 0) - (G.includes((d + 6) % 7) ? .5 : 0), 0);
      if (!best || v > best.v) best = { v, d: [i, j] };
    }
    return best && best.d;
  }
  const tempoBox = () => `<h3 class="pickh">Jaké tempo</h3><table class="xtab small tempo"><tbody>
      <tr><td><b>Svižná chůze</b><br>5 až 6 km/h</td><td>Povídáš si, jen víc dýcháš.</td></tr>
      <tr><td><b>Tvůj běh</b><br>6 až 7 km/h</td><td>Řekneš celou větu. Kilometr trvá asi 8 a půl až 10 minut.</td></tr>
      <tr><td><b>Moc rychle</b></td><td>Zvládneš jen pár slov. Zpomal, nebo přejdi do chůze.</td></tr></tbody></table>
      <p class="small muted">Čísla jsou jen pro představu, rozhoduje dech. Do kopce klidně jdi.</p>`;
  function prepBox() {
    const A = planAt(tOf(todayISO())), wk = beforePlan() || !A ? 0 : A.wk + 1;
    return `<h3 class="pickh">Co dělat teď</h3><ul class="runprep small">${window.RUN_PREP.map(([a, b, t]) => `<li class="${wk >= a && wk <= b ? "now" : ""}"><b>${a}.–${b}. týden${wk >= a && wk <= b ? " (teď)" : ""}:</b> ${t}</li>`).join("")}</ul>
      <p class="small"><b>K tomu dvakrát týdně na silnější nohy:</b> výpony na lýtka 2× 15, výstupy na nízký schod 2× 10 na každou nohu a stoj na jedné noze 2× 30 vteřin. Zabere to asi 5 minut, třeba u čištění zubů nebo po tréninku.</p>`;
  }
  // ---------- záznam běhů: minuty, kilometry a z nich tempo ----------
  let runEdit = 0, runLogOpen = false;
  const runsAll = () => S.walks.filter(w => w.kind === "beh").sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const paceTxt = w => { const s = Math.round(w.min * 60 / w.km); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min/km`; };
  const kmTxt = k => `${(Math.round(k * 100) / 100).toLocaleString("cs-CZ")} km`;
  function runLog(next) {
    const all = runsAll(), E = all.find(w => w.id === runEdit), kms = all.filter(w => w.km), mon = all.filter(w => w.date.slice(0, 7) === todayISO().slice(0, 7)), sum = (l, k) => l.reduce((a, w) => a + (w[k] || 0), 0);
    const step = E ? E.run || 0 : next;
    return `<details class="howto" id="runLog"${all.length || runLogOpen || E ? " open" : ""}><summary>📒 Moje běhy${all.length ? ` (${all.length})` : ""}</summary>
      ${all.length ? `<p class="small">Tento měsíc <b>${mon.length}×</b>, ${sum(mon, "min")} min${sum(mon, "km") ? `, ${kmTxt(sum(mon, "km"))}` : ""}.${kms.length ? ` Nejdelší běh <b>${kmTxt(Math.max(...kms.map(w => w.km)))}</b>.` : ""}</p>` : `<p class="small">Tady si zapíšeš každý běh. Kilometry najdeš v hodinkách nebo v aplikaci na běhání, tempo z nich appka spočítá sama.</p>`}
      ${new Set(kms.map(w => w.date)).size > 1 ? `<h3 class="pickh">Kilometry</h3><div class="chart" id="runKmChart"></div>` : ""}
      <form id="runform" class="runform small"><b class="wide2">${E ? "Upravit běh" : "Zapsat běh"}</b>
        <label>Kdy<input class="inp" type="date" id="rdate" min="${DATE_MIN}" max="${todayISO()}" value="${E ? E.date : todayISO()}" required></label>
        <label>Minut celkem<input class="inp" type="number" id="rmin" min="1" max="600" step="1" inputmode="numeric" value="${E ? E.min : ""}" placeholder="28" required></label>
        <label>Kilometrů<input class="inp" type="number" id="rkm" min="0.1" max="99" step="0.01" inputmode="decimal" value="${E && E.km || ""}" placeholder="nemusíš"></label>
        <label>Krok plánu<select class="inp" id="rstep"><option value="0">mimo plán</option>${RUNS.map((_, i) => `<option value="${i + 1}"${step === i + 1 ? " selected" : ""}>krok ${i + 1}</option>`).join("")}</select></label>
        <div class="gfeel wide2" role="group" aria-label="Jak to šlo?"><b>Jak to šlo?</b><div>${RUN_FEEL.map(([v, l]) => `<button type="button" class="chip${E && E.f === +v ? " on" : ""}" data-rfeel="${v}" aria-pressed="${!!E && E.f === +v}">${l}</button>`).join("")}</div></div>
        <div class="row wide2"><button class="btn">${E ? "Uložit změny" : "Zapsat běh"}</button>${E ? `<button type="button" class="btn sec" data-redit="0">Zrušit</button>` : ""}</div></form>
      ${all.length ? `<table class="wlist runlist">${all.slice(-10).reverse().map(w => `<tr><td>${fmtDate(w.date)}${w.run ? `<div class="small muted">krok ${w.run}</div>` : ""}</td><td><b>${w.min} min</b>${w.km ? ` · ${kmTxt(w.km)}<div class="small muted">${paceTxt(w)}</div>` : ""}</td><td>${w.f ? `<span role="img" aria-label="${esc(runFeelName(w.f))}">${feelIcon(w.f)}</span>` : ""}</td><td class="btns"><button type="button" class="icon-btn" data-redit="${w.id}" aria-label="Upravit běh ${fmtDate(w.date)}">✎</button><button type="button" class="icon-btn" data-kdel="${w.id}" aria-label="Smazat běh ${fmtDate(w.date)}">✕</button></td></tr>`).join("")}</table>
      ${kms.length ? `<p class="small muted">Tempo je průměr i s chůzí, proto vychází pomalejší než samotný běh.</p>` : ""}` : ""}</details>`;
  }
  function drawRunChart() {
    const box = $("#runKmChart"); if (!box || !box.clientWidth) return; const m = {}; runsAll().filter(w => w.km).forEach(w => { m[w.date] = (m[w.date] || 0) + w.km; });
    drawExLine(box, Object.keys(m).sort().slice(-30).map(d => ({ t: tOf(d), v: m[d] })), "km", "Kilometry");
  }
  $("#view").addEventListener("toggle", e => { if (e.target.id === "runLog") runLogOpen = e.target.open; if (e.target.closest && e.target.closest("#run")) drawRunChart(); }, true);
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-rfeel], [data-redit]"); if (!b) return;
    if (b.dataset.rfeel) { const on = !b.classList.contains("on"); $("#runform").querySelectorAll("[data-rfeel]").forEach(x => { const y = x === b && on; x.classList.toggle("on", y); x.setAttribute("aria-pressed", y); }); return; }
    runEdit = +b.dataset.redit; keepTypedGym(); const f = $("#rkm"); $("#runform").scrollIntoView({ block: "center" }); if (runEdit) f.focus({ preventScroll: true });
  });
  $("#view").addEventListener("submit", e => {
    if (e.target.id !== "runform") return; e.preventDefault();
    const min = Math.round(+$("#rmin").value), km = Math.round((+$("#rkm").value || 0) * 100) / 100, step = +$("#rstep").value, on = $("#runform [data-rfeel].on"), f = on ? +on.dataset.rfeel : 0, date = $("#rdate").value, old = runEdit;
    if (km && (min / km < 3 || min / km > 30)) return say("Zkontroluj minuty a kilometry, tohle tempo nevychází.");
    let id = Date.now(); while (S.walks.some(w => w.id === id)) id++;
    runEdit = 0; runSel = null;
    // úprava = nový záznam místo starého, ať se to správně spojí i s druhým zařízením
    withUndo(old ? "Běh upravený" : "Běh zapsaný, jsi skvělá! 🏃", () => {
      if (old) { tomb("k:" + old); S.walks = S.walks.filter(w => w.id !== old); }
      S.walks.push(Object.assign({ id, date, min, kind: "beh" }, step ? { run: step } : {}, f ? { f } : {}, km ? { km } : {}));
    });
  });
  const runFeelName = f => (RUN_FEEL.find(x => +x[0] === f) || ["", ""])[1].replace(/^\S+ /, ""), feelIcon = f => (RUN_FEEL.find(x => +x[0] === f) || ["", ""])[1].split(" ")[0];
  const RUN_FEEL = [["1", "😌 V pohodě"], ["3", "🥵 Bylo to moc"], ["4", "🩹 Něco bolelo"]];
  const RUN_CUES = ["Krátké kroky, dopadej lehce pod tělo.", "Ramena dolů, ruce volně.", "Tak pomalu, abys mohla mluvit.", "Dívej se před sebe, ne pod nohy."];
  const timeSay = s => s === 60 ? "Jednu minutu" : s % 60 ? s < 120 ? `${s} vteřin` : `${Math.floor(s / 60)} minuty a ${s % 60} vteřin` : `${s / 60} ${plural(s / 60, "minutu", "minuty", "minut")}`;
  function runSay(wait) {
    if (!RUN || RUN.paused) return;
    const { i, ph } = runAt(runElapsed()), p = ph[i]; if (!p) return exSay("run", "Hotovo, výborně! Řekni mi, jak to šlo, a běh ulož.", wait);
    exSay("run", i === 0 ? "Začínáme. Pět minut svižné chůze na zahřátí." : i === ph.length - 1 ? "Běhání máš za sebou. Pět minut pomalé chůze." : p[2] ? `${p[0]}. ${timeSay(p[1])}. ${p[4]}` : `Přejdi do chůze. ${timeSay(p[1])}.`, wait);
  }
  const runTotal = step => phasesOf(step).reduce((a, p) => a + p[1], 0);
  const minTxt = s => s < 60 ? `${s} vteřin` : s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min` : `${s / 60} min`;
  const beltOn = () => !!(RUN && RUN.belt);
  const curRun = () => RUN && !RUN.belt ? RUN : null;
  function runCard() {
    const RUN = curRun(), started = RUN || S.walks.some(w => w.kind === "beh"), sel = RUN ? RUN.step : runSel || runNext(), [n, r, w] = RUNS[sel - 1], P = planInfo();
    const from = P ? addDays(P.start, 84) : null, walked = walkMin(iso(addDays(tOf(todayISO()), -27)), todayISO()), okT = from != null && tOf(todayISO()) >= from, okW = walked >= 240;
    const rd = runDays(), lastR = S.walks.filter(w => w.kind === "beh").sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).pop();
    const finished = RUNS.every((_, i) => runCount(i + 1) >= 2);
    return `<div class="card" id="run"><details${started ? " open" : ""}><summary><b>🏃 ${started ? "Běh" : "Chci začít běhat"}</b></summary>
      ${started ? "" : `<p class="small">Nejdřív chůze a posilování, potom běh. Kolena a kotníky si zvykají pomaleji než dech. Začni, až budou platit všechny tři body:</p>
      <ul class="ready small"><li>${okT ? "✅" : "⬜"} Mám za sebou asi 12 týdnů chůze a cvičení${from ? ` (od ${fmtDate(iso(from))})` : ""}.</li>
        <li>${okW ? "✅" : "⬜"} Za poslední 4 týdny jsem nachodila aspoň 240 minut (teď ${walked}).</li>
        <li>👉 Ujdu 40 minut svižně, bez bolesti kolen, kotníků a zad.</li></ul>`}
      ${lastR && lastR.f === 4 ? `<p class="note">🩹 <b>Minule tě něco bolelo.</b> Dej si aspoň 3 dny jen chůzi a znovu běž, až to při ní nebolí. Když to do týdne nepřejde, zajdi k lékaři.</p>` : lastR && lastR.f === 3 ? `<p class="note">🥵 <b>Minule to bylo moc.</b> Zopakuj stejný krok a běž pomaleji. Klidně se vrať i o krok zpátky.</p>` : ""}
      ${started ? "" : prepBox()}${finished ? `<p><b>Celý plán máš hotový! 🎉</b> Běhej dál dvakrát týdně a přidávej jen po pár minutách.</p>` : ""}
      ${started ? "" : `<h3 class="pickh">Potom ${RUNS.length} kroků běhu</h3><p class="small">Nevadí, že teď neuběhneš ani 300 metrů. Začínáš na ${RUNS[0][1]} vteřinách, to je asi 25 metrů, a pak jdeš. Běhá se na čas, ne na metry.</p>`}<div class="runsteps" role="group" aria-label="Kroky plánu">${RUNS.map((_, i) => `<button type="button" data-runstep="${i + 1}" class="${runCount(i + 1) >= 2 ? "done" : ""}${sel === i + 1 ? " on" : ""}" aria-label="Krok ${i + 1}, hotovo ${runCount(i + 1)}×"${RUN ? " disabled" : ""}>${runCount(i + 1) >= 2 ? "✓" : i + 1}</button>`).join("")}</div>
      <p style="margin:6px 0"><b>Krok ${sel} z ${RUNS.length}:</b> ${n}× běh ${minTxt(r)}, mezi tím chůze ${minTxt(w)}</p>
      <p class="small muted">Na začátku a na konci 5 minut chůze, celkem asi ${Math.round(runTotal(sel) / 60)} minut. Hotovo ${runCount(sel)}×, na další krok jdi po dvou.${rd ? ` Podle tvého týdne se na běh nejvíc hodí <b>${rd.map(i => DAY_SHORT[i]).join(" a ")}</b>.` : ""}</p>
      <div class="row"><button type="button" class="btn" data-runstart${beltOn() ? " disabled" : ""}>${RUN ? "▶ Pokračovat v běhu" : "▶ Spustit odpočítávání"}</button>${RUN ? "" : `<button type="button" class="btn sec" data-runlog>✓ Jen zapsat</button><button type="button" class="chip" data-rt="beh">🤸 Rozhýbat se</button>`}</div>
      ${runLog(sel)}
      ${tempoBox()}
      <details class="howto small"><summary>Jak na běh</summary><ol>
        <li><b>Tělo:</b> krátké rychlé kroky, došlapuj lehce pod tělo. Ramena dole, ruce volně, dívej se před sebe.</li>
        <li><b>Dýchání:</b> nosem i pusou, jak je ti to příjemné. Když nestíháš, zpomal.</li>
        <li><b>Jak často:</b> dvakrát týdně, mezi běhy aspoň jeden den volna. Ten den vynech procházku, ne fitko.</li>
        <li><b>Kdy dál:</b> když krok zvládneš dvakrát a druhý den nic nebolí. Jinak ho zopakuj, třeba třikrát.</li>
        <li><b>Jídlo:</b> nic těžkého 2 hodiny předem. <button type="button" class="chip" data-fuel>🍽️ Co sníst před během a potom</button></li>
        <li><b>Boty:</b> běžecké, vyzkoušené v obchodě. Ze začátku raději park nebo lesní cesta než beton.</li>
        <li><b>Pás na chození</b> na běh nebývá stavěný. Neběhej na něm, pokud to nemá výrobce v návodu.</li></ol>
        <p>⚠️ Před začátkem se zeptej lékaře a trenéra, jestli je pro tebe běh už vhodný. Při bolesti kloubu přejdi do chůze. Při tlaku na hrudi, závrati nebo nezvyklé dušnosti přestaň a zavolej pomoc.</p></details></details></div>`;
  }
  const runElapsed = () => Math.max(0, Math.floor(((RUN.paused || Date.now()) - RUN.t0) / 1000));
  function runAt(sec) { const ph = nowPhases(); let a = 0; for (let i = 0; i < ph.length; i++) { if (sec < a + ph[i][1]) return { i, ph, left: a + ph[i][1] - sec }; a += ph[i][1]; } return { i: ph.length, ph, left: 0 }; }
  function runBeep(run) {
    try { if (navigator.vibrate) navigator.vibrate(run ? [200, 100, 200] : 400); } catch (e) { /* nepodporuje */ }
    try { (run ? [0, .3] : [0]).forEach(d => { const o = gwAudio.createOscillator(), v = gwAudio.createGain(), t = gwAudio.currentTime + d; o.frequency.value = run ? 980 : 520; v.gain.value = .2; o.connect(v).connect(gwAudio.destination); o.start(t); o.stop(t + (run ? .2 : .6)); }); } catch (e) { /* bez zvuku */ }
  }
  function drawRun() {
    const c = runAt(runElapsed()), end = c.i >= c.ph.length, p = c.ph[c.i], nx = c.ph[c.i + 1], B = beltPlan(RUN.belt); runPhase = c.i;
    $("#modalBody").innerHTML = `<div id="runner"><h2>${B ? `${B.i} ${esc(B.name)}` : `🏃 Krok ${RUN.step} z ${RUNS.length}`}</h2>
      ${end ? `<div class="phase run"><b>Hotovo! 🎉</b></div>${B ? "" : `<div class="gfeel" role="group" aria-label="Jak to šlo?"><b class="small">Jak to šlo?</b><div>${RUN_FEEL.map(([v, l]) => `<button type="button" class="chip${RUN.f === +v ? " on" : ""}" data-run="f${v}" aria-pressed="${RUN.f === +v}">${l}</button>`).join("")}</div></div><label class="small">Kolik kilometrů? (nemusíš) <input class="inp" type="number" id="runKm" min="0.1" max="99" step="0.01" inputmode="decimal" value="${RUN.km || ""}" style="width:90px"></label>`}<button type="button" class="btn wide" data-run="save" style="margin-top:12px">${B ? "✓ Uložit chůzi" : "✓ Uložit běh"}</button>`
        : `<div class="phase${p[2] ? " run" : ""}"><b>${p[0]}</b><div class="runclock" role="timer">${mmss(c.left)}</div>${p[3] ? `<span class="kmh">${p[3]} km/h</span>` : ""}<span>${RUN.paused ? "Pozastaveno" : nx ? `Potom: ${nx[0].toLowerCase()}, ${minTxt(nx[1])}${nx[3] ? `, ${nx[3]} km/h` : ""}` : "Poslední část"}</span></div>${p[4] ? `<p class="cue">💡 ${esc(p[4])}</p>` : ""}
      <div class="bar"><i id="runBar" style="width:${pct(runElapsed(), nowTotal())}%"></i></div>
      <div class="row" style="margin-top:14px"><button type="button" class="btn" data-run="${RUN.paused ? "resume" : "pause"}">${RUN.paused ? "▶ Pokračovat" : "⏸ Pauza"}</button><button type="button" class="btn sec" data-run="skip">Další část →</button></div>
      <div class="row" style="margin-top:14px"><button type="button" class="chip" data-run="save">Ukončit a uložit</button><button type="button" class="chip" data-run="drop">Zahodit</button>${speech ? `<button type="button" class="chip" data-run="voice" aria-pressed="${B ? beltVoice() : voiceOn("run")}">${(B ? beltVoice() : voiceOn("run")) ? "🔊 Hlas zapnutý" : "🔇 Hlas vypnutý"}</button>` : ""}</div>`}
      <p class="small muted">Nech telefon rozsvícený a se zapnutým zvukem. Se zhasnutou obrazovkou nemusí pípat. ${B ? "Dvě pípnutí = zrychli, jedno hluboké = zpomal." : "Dvě pípnutí = běž, jedno hluboké = jdi."}</p></div>`;
    clearInterval(runTick); runTick = !end && !RUN.paused ? setInterval(runTickFn, 250) : null;
  }
  function runTickFn() {
    const el = $("#runner .runclock"); if (!RUN || !el) { clearInterval(runTick); return; }
    const c = runAt(runElapsed());
    if (c.i !== runPhase) { runBeep(c.ph[c.i] && c.ph[c.i][2]); drawRun(); return beltSay(700); }
    el.textContent = mmss(c.left); $("#runBar").style.width = pct(runElapsed(), nowTotal()) + "%";
  }
  const audioOn = () => { try { gwAudio = gwAudio || new (window.AudioContext || window.webkitAudioContext)(); if (gwAudio.state === "suspended") gwAudio.resume(); } catch (err) { /* bez zvuku */ } };
  $("#modal").addEventListener("input", e => { if (e.target.id === "runKm" && RUN) { const k = +e.target.value; if (k > 0 && k < 100) RUN.km = Math.round(k * 100) / 100; else delete RUN.km; runStore(); } });
  function addRun(min, step, f, km) { let id = Date.now(); while (S.walks.some(w => w.id === id)) id++; runSel = null; withUndo("Běh zapsaný, jsi skvělá! 🏃", () => { S.walks.push(Object.assign({ id, date: todayISO(), min, kind: "beh" }, step ? { run: step } : {}, f ? { f } : {}, km ? { km } : {})); }); }
  function openRun(start) { audioOn(); const fresh = !RUN; if (!RUN) { RUN = Object.assign({ t0: Date.now(), paused: 0 }, start); runStore(); } drawRun(); if (!$("#modal").open) $("#modal").showModal(); keepAwake(); if (fresh) beltSay(); }
  function addBelt(min, b, done) { let id = Date.now(); while (S.walks.some(w => w.id === id)) id++; withUndo(`Zapsáno ${min} minut na pásu 🚶`, () => { S.walks.push(Object.assign({ id, date: todayISO(), min, kind: "pas" }, done ? { belt: b } : {})); }); }
  $("#view").addEventListener("click", e => {
    const b = e.target.closest("[data-runstep], [data-runstart], [data-runlog], [data-quickwalk], [data-beltstart]"); if (!b) return;
    if (b.dataset.beltstart) return openRun({ belt: b.dataset.beltstart });
    if (b.dataset.quickwalk) {
      const min = +b.dataset.quickwalk; let id = Date.now(); while (S.walks.some(w => w.id === id)) id++;
      const open = $("#desk").open; withUndo(`Zapsáno ${min} minut na pásu 🚶`, () => { S.walks.push({ id, date: todayISO(), min, kind: "pas" }); });
      $("#desk").open = open; return $(`[data-quickwalk="${min}"]`).focus({ preventScroll: true });
    }
    if (b.dataset.runstep) { runSel = +b.dataset.runstep; keepTypedGym(); $("#run details").open = true; return $(`[data-runstep="${runSel}"]`).focus(); }
    const step = curRun() ? RUN.step : runSel || runNext();
    if (b.dataset.runlog != null) return addRun(Math.round(runTotal(step) / 60), step);
    openRun({ step });
  });
  const keepTypedGym = () => $("#gdate") ? keepTyped(render) : render();
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("[data-run]"); if (!b || !RUN) return; const a = b.dataset.run; audioOn();
    if (/^f\d$/.test(a)) { if (RUN.f === +a[1]) delete RUN.f; else RUN.f = +a[1]; runStore(); drawRun(); return $(`#runner [data-run="${a}"]`).focus({ preventScroll: true }); }
    if (a === "voice" && !beltOn()) { S.voice = Object.assign({}, S.voice, { run: !voiceOn("run"), at: Date.now() }); save(); drawRun(); $('#runner [data-run="voice"]').focus({ preventScroll: true }); return voiceOn("run") ? runSay() : beltHush(); }
    if (a === "voice") { S.belt = Object.assign({}, S.belt, { mute: beltVoice(), at: Date.now() }); save(); drawRun(); $('#runner [data-run="voice"]').focus({ preventScroll: true }); return beltVoice() ? beltSay() : beltHush(); }
    if (a === "pause") { RUN.paused = Date.now(); beltHush(); }
    if (a === "resume") { RUN.t0 += Date.now() - RUN.paused; RUN.paused = 0; }
    if (a === "skip") RUN.t0 -= runAt(runElapsed()).left * 1000;
    if (a === "drop") { if (!confirm(beltOn() ? "Zahodit rozběhnutý trénink? Nic se neuloží." : "Zahodit rozběhnutý běh? Nic se neuloží.")) return; RUN = null; runStore(); return $("#modal").close(); }
    if (a === "save") {
      // krok se počítá, jen když je hotový poslední běh; jinak se uloží jen minuty
      const sec = runElapsed(), { step, belt, f, km } = RUN, c = runAt(sec), min = Math.round(Math.min(sec, nowTotal()) / 60); if (min < 1) return say("Ještě není co uložit.");
      RUN = null; runStore(); $("#modal").close(); if (belt) return addBelt(min, belt, c.i >= c.ph.length - 1); return addRun(min, c.i >= c.ph.length - 1 ? step : 0, f, km);
    }
    runStore(); drawRun(); const f = $("#runner [data-run]"); if (f) f.focus({ preventScroll: true });
    if (a === "skip" || a === "resume") beltSay();
  });
  $("#modal").addEventListener("close", () => { clearInterval(runTick); if ($("#runner")) { beltHush(); $("#modalBody").innerHTML = ""; if (S.tab === "gym") keepTypedGym(); else if (S.tab === "plan") { render(); const b = $(".belt-tile"); if (b) b.focus({ preventScroll: true }); } } });
  // Obrázek cviku. play: 1 = pohyb se spustí klepnutím, "auto" = hýbe se sám (trénink krok za krokem). Druhé polohy jsou v pohyb.js.
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Sestavy a protažení mají polohy v pozice.js, cviky s činkami a na strojích ve stroje.js
  const picOf = n => {
    const P = window.POSES[n]; if (typeof P === "string") return picOf(P);
    if (P) return { pic: { m: P[0].m, w: P[0].w, p: [P[0].b, P[0].r], h: P[0].h }, q: P[1] };
    const g = window.GYM_INFO[n]; return g && { pic: g.pic, q: window.GYM_MOVE[n] };
  };
  const gymPic = (n, play, name = n) => {
    const g = picOf(n); if (!g) return "";
    const { m, w, p, h, a } = g.pic, q = g.q, move = play && q, auto = play === "auto" && !gwStill && !calm();
    const first = (k, d) => q && Array.isArray(q[k]) ? q[k][0] : d;
    const an = (at, x, y) => `<animate attributeName="${at}" values="${x};${x};${y};${y};${x}" keyTimes="0;.12;.45;.6;1" calcMode="spline" keySplines="0 0 1 1;.4 0 .4 1;0 0 1 1;.4 0 .4 1" dur="3.2s" begin="${auto ? "0s" : "indefinite"}" repeatCount="indefinite"/>`;
    const path = (cls, k, d) => { if (!d) return ""; const x = first(k, d), y = q && q[k] && (Array.isArray(q[k]) ? q[k][1] : q[k]); return `<path class="${cls}" d="${x}"${move && y ? `>${an("d", x, y)}</path>` : "/>"}`; };
    const pic = `<svg class="gpic" viewBox="0 0 156 106" role="img" aria-label="Obrázek: ${esc(name)}">${path("gm", "m", m)}${path("gw", "w", w)}<circle class="gh" cx="${h[0]}" cy="${h[1]}" r="8"${move && q.h ? `>${an("cx", h[0], q.h[0])}${an("cy", h[1], q.h[1])}</circle>` : "/>"}${path("gb", "b", p[0])}${path("gb arm", "r", p[1])}${a ? `<path class="ga" d="${a}" marker-end="url(#garr)"/>` : ""}</svg>`;
    return move ? `<button type="button" class="gplay" data-gplay${play === "auto" ? "=\"auto\"" : ""} aria-pressed="${auto}" aria-label="Pohyb: ${esc(name)}">${pic}<span class="gpl" aria-hidden="true"></span></button>` : pic;
  };
  let gwStill = false; // v tréninku krok za krokem si pohyb vypnula
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-gplay]"); if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); if (b.dataset.gplay === "auto") gwStill = !on;
    b.querySelectorAll("animate").forEach(x => { try { x[on ? "beginElement" : "endElement"](); } catch (err) { /* starý prohlížeč: zůstane obrázek */ } });
  });
  // Malá postava se svaly, které cvik používá
  const exMus = l => window.MUSCLES.filter(m => l.some(n => m.ex.includes(n)));
  const figs = (M, both) => ["p", "z"].filter(s => both || M.some(m => m.side === s)).map(s => bodySvg(s, m => M.includes(m))).join("");
  const gymMus = n => { const M = exMus([n]); return M.length ? `<div class="gmus small"><span class="gfigs">${figs(M)}</span><span>Pracuje: <b>${M.map(m => m.name.toLowerCase()).join(", ")}</b></span></div>` : ""; };
  // Správně a špatně: vzor a stejná poloha s typickou chybou (chyby.js)
  const formPics = n => {
    const F = window.GYM_FORM[n], { pic: P, q = {} } = picOf(n), at = (k, d) => { const v = q[k]; return F.ok === 0 || !v ? Array.isArray(v) ? v[0] : d : Array.isArray(v) ? v[1] : v; };
    const ok = typeof F.ok === "object" ? F.ok : { m: P.m, w: at("w", P.w), b: at("b", P.p[0]), r: at("r", P.p[1]), h: F.ok && q.h || P.h };
    return [ok, Object.assign({}, ok, F.bad)];
  };
  const formSvg = (n, bad, mark, label) => { const x = formPics(n)[bad ? 1 : 0], M = window.GYM_FORM[n].mark; return `<svg class="gpic" viewBox="0 0 156 106" role="img" aria-label="${esc(label)}"><path class="gm" d="${x.m}"/><path class="gw" d="${x.w}"/><circle class="gh" cx="${x.h[0]}" cy="${x.h[1]}" r="8"/><path class="gb" d="${x.b}"/><path class="gb arm" d="${x.r}"/>${mark ? `<circle class="gmk" cx="${M[0]}" cy="${M[1]}" r="${M[2]}"/>` : ""}</svg>`; };
  const formBox = n => { const F = window.GYM_FORM[n], t = n.replace(" (sekundy)", ""); return F ? `<div class="gform"><figure>${formSvg(n, 0, 0, `${t}, správně`)}<figcaption class="ok">✓ Správně</figcaption></figure><figure>${formSvg(n, 1, 1, `${t}, chyba: ${F.err.toLowerCase()}`)}<figcaption class="no">✗ ${esc(F.err)}</figcaption></figure></div>` : ""; };
  const gymVideo = n => {
    const { video: v, q } = window.GYM_INFO[n] || {};
    return `<a class="gvid" target="_blank" rel="noopener" href="${v ? `https://www.youtube.com/watch?v=${v[0]}` : `https://www.youtube.com/results?search_query=${encodeURIComponent(q || n + " technika cviku")}`}">▶ ${v ? "Video" : "Najít video"}<span class="muted">${v ? ` (${v[1]})` : ""}</span></a>`;
  };
  const harderBox = n => { const h = window.GYM_HARDER[n]; return h ? `<details class="harder small"><summary>⬆️ Když je to lehké</summary><ol>${h.map(x => `<li>${esc(x)}</li>`).join("")}</ol><p>Zkoušej vždycky jen jednu změnu a zůstaň u ní, dokud nezvládneš zase celý cíl. Když se zhorší provedení nebo něco zabolí, vrať se zpátky.</p></details>` : ""; };
  const howTo = n => { const h = window.GYM_HOWTO[n]; return h ? `<details class="howto small"><summary>Jak na to</summary><ol><li>${esc(h[0])}</li><li>${esc(h[1])}</li></ol>${formBox(n)}<p>⚠️ ${esc(h[2])}</p></details>${harderBox(n)}` : harderBox(n); };
  const isTime = n => /sekund/i.test(n);
  // Dlouhé stránky: řádek s odkazy na jednotlivé karty
  function jumpBar(only) {
    const V = $("#view"), l = [...V.querySelectorAll(".card h2")].filter(h => h.offsetParent && !h.closest(".hello, dialog") && (!only || only.test(h.textContent)));
    if (l.length < 4) return; l.forEach((h, i) => h.closest(".card").dataset.jt = i);
    const short = h => { const t = (h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild : h).textContent.trim(); return t.length > 22 ? t.slice(0, 20).replace(/\s+\S*$/, "") + "…" : t; };
    V.insertAdjacentHTML("afterbegin", `<nav class="jump no-print" aria-label="Přejít na část stránky">${l.map((h, i) => `<button type="button" data-jump="${i}">${esc(short(h))}</button>`).join("")}</nav>`);
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-jump]"); if (!b) return; const c = $(`#view [data-jt="${b.dataset.jump}"]`); if (c) window.scrollTo({ top: c.getBoundingClientRect().top + scrollY - 130, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
  function renderGym() { gymView(); jumpBar(); }
  function gymView() {
    const tr = trains();
    const ws = S.workouts.map((w, i) => Object.assign({ i }, w)).sort((a, b) => a.date.localeCompare(b.date));
    const lastW = ws[ws.length - 1];
    // S trenérem jednou týdně zbývá jeden vlastní trénink, proto se A a B nestřídají.
    const lastT = ws.filter(w => w.plan === "T" && w.note && w.date < todayISO()).pop();
    const trainer = trainerDayList(), today = (new Date(tOf(todayISO())).getDay() + 6) % 7;
    const sel = gymSel || (trainer.length ? (trainer.includes(today) ? "T" : "A") : lastW && lastW.plan === "A" ? "B" : "A");
    const key = sel === "D" ? homeKey : sel, nSets = [...Array(setsOf(key)).keys()];
    const lastOf = lastRec, light = lightOn();
    const monday = iso(mondayOf(tOf(todayISO())));
    const thisWeek = ws.filter(w => isGymW(w) && w.date >= monday).length;
    // v den cvičení je trénink hned nahoře, chození a pás až pod ním
    // mimo den cvičení, nebo když už je odcvičeno, je trénink sbalený
    const trainDays = [...gymDayList(), ...trainer, ...dayList("homeDays")], didToday = S.workouts.some(w => w.date === todayISO());
    const trainerNoteOpen = S.workouts.some(w => w.date === todayISO() && w.plan === "T"); // poznámka od trenéra jde ještě doplnit
    const shut = trainDays.length > 0 && !gymOpen && !gymEdit && !GW && (didToday ? !trainerNoteOpen : !gymSel && !trainDays.includes(today));
    const gymFirst = !curRun() && !S.workouts.some(w => w.date === todayISO()) && [...gymDayList(), ...trainer, ...dayList("homeDays")].includes(today);
    const moves = moveWeekCard() + walkCard(monday) + watchCard() + beltCard() + runCard();
    let left = `<div class="card hero"><div class="hero-top"><div><div class="eyebrow">Tenhle týden</div>
        <div class="big">${thisWeek}<span> / 2 tréninky</span></div></div>${thisWeek >= 2 ? `<div class="pill ok">✓ Splněno</div>` : ""}</div>
        <div class="bar"><i style="width:${pct(thisWeek, 2)}%"></i></div><button type="button" class="chip" data-sore style="margin-top:12px">💢 Bolí mě svaly</button></div>
      ${stretchCard()}
      ${lightCard()}
      ${gymFirst ? "" : moves}
`;
    const trainCard = shut ? restCard(today, didToday) : `<div class="card" id="todayGym"><div class="row between"><h2 style="margin:0">Dnešní trénink</h2>
        <div class="seg"><button data-gymsel="A" class="${sel === "A" ? "on" : ""}">Trénink A</button><button data-gymsel="B" class="${sel === "B" ? "on" : ""}">Trénink B</button>${trainer.length ? `<button data-gymsel="T" class="${sel === "T" ? "on" : ""}">S trenérem</button>` : ""}<button data-gymsel="D" class="${sel === "D" ? "on" : ""}">Doma</button></div></div>
        <div class="row" style="margin:10px 0"><label class="small">Datum <input class="inp" type="date" id="gdate" min="${DATE_MIN}" value="${todayISO()}" max="${todayISO()}" style="width:auto"></label></div>
        ${painBox(sel)}
        ${sel === "T" ? `<p class="small muted">Cviky vybírá trenér. Tady si zapiš, že máš odcvičeno, a když chceš, i co jste dělali.</p>
          <label class="small" for="tnote">Poznámka <span class="muted">(nepovinná)</span></label>
          <textarea class="inp tnote" id="tnote" rows="4" maxlength="600" placeholder="např. dřep 20 kg 3×10, příště přidat">${esc(trainerNote(todayISO()))}</textarea>
          ${lastT ? `<p class="small muted tlast">Minule (${fmtDM(tOf(lastT.date))}): ${esc(lastT.note)}</p>` : ""}
          <button class="btn wide" data-gymsave>✓ Zapsat trénink s trenérem</button></div>` : `
        ${sel === "D" ? homeSeg() : ""}
        ${sel === "D" && homeMode === "video" ? videoList() + "</div>" : `${sel === "D" ? homePicker() : ""}${guideButton(key)}
        <button type="button" class="chip" data-rt="fitko" style="margin-bottom:8px">🤸 Spustit rozcvičku</button>${sel === "D" ? "" : `<p class="small">🔥 Nejdřív 5–10 minut svižné chůze na zahřátí, pak krátká rozcvička. Na konci 5 minut volně a protáhnout.</p>`}
        ${isHome(key) && key !== "D" ? "" : bodyCheck(tr[key])}
        <div class="gymlist">${todayEx(key).map(({ n, was }, i) => {
          if (!n) return `<div class="gx gskip"><div class="gn"><b>${esc(was)}</b><div class="small">🩹 Dnes vynech, zatěžuje bolavé místo.</div></div></div>`;
          const L = lastOf(n), t = isTime(n);
          return `<div class="gx">${gymPic(n, 1)}<div class="gn"><b>${esc(n)}</b>${n === was ? "" : `<div class="small painsub">🩹 Dnes místo: ${esc(was)}</div>`}<div class="small muted">${L ? `minule ${t || noKg(n) ? "" : r1(L.e.kg) + " kg · "}${L.e.reps.join(" / ")}${t ? " s" : ""}${L.e.f ? `, ${feelName(L.e.f)}` : ""} (${fmtDM(tOf(L.w.date))})` : "zatím bez záznamu"}</div>${gymVideo(n)}</div>${gymMus(n)}${window.GYM_INFO[n] ? `<div class="gfind small">🔎 ${esc(window.GYM_INFO[n].find)}</div>` : ""}
            <div class="gin gset">${t || noKg(n) ? "" : `<input type="number" step="0.5" min="0" inputmode="decimal" data-gkg="${i}" placeholder="${L ? r1(light ? lightSug(n, L).kg : L.e.kg) : /1,5 kg/.test(n) ? "1,5" : "kg"}" aria-label="Váha kg"><span class="small muted">kg</span>`}
            ${nSets.map(s => `<input type="number" min="0" inputmode="numeric" data-grep="${i}.${s}" placeholder="${L && light ? lightSug(n, L).reps : L && L.e.reps.length ? L.e.reps[Math.min(s, L.e.reps.length - 1)] : t ? "30" : goalReps(n).max}" aria-label="${s + 1}. série">`).join("")}<span class="small muted">${t ? "s" : "opak."}</span></div>${S.gymNotes[n] ? `<div class="gfind small gnote">⚙️ ${esc(S.gymNotes[n])}</div>` : ""}<label class="gfl small">Jak těžké to bylo? <select class="inp" data-gfeel="${i}"><option value="">nevyplněno</option>${FEEL.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label><div class="gtip small">🎯 ${esc(loadTip(n, L))}</div>${howTo(n)}
            <div class="gedit">${n === was ? `<button type="button" class="chip" data-gswap="${i}">🔄 Vyměnit</button>` : ""}<button type="button" class="chip" data-gnote="${esc(n)}" aria-label="${isBand(n) ? "Která guma" : "Nastavení stroje"}: ${esc(n)}">⚙️ ${isBand(n) ? "Guma" : "Nastavení"}</button>${gymEdit ? `<button type="button" class="chip" data-gmove="${i}.-1" aria-label="Posunout nahoru: ${esc(n)}"${i ? "" : " disabled"}>↑</button><button type="button" class="chip" data-gmove="${i}.1" aria-label="Posunout dolů: ${esc(n)}"${i < tr[key].length - 1 ? "" : " disabled"}>↓</button><button type="button" class="chip" data-gout="${i}" aria-label="Odebrat: ${esc(n)}"${tr[sel].length > 1 ? "" : " disabled"}>✕ Odebrat</button>` : ""}</div></div>`;
        }).join("")}</div>
        <div class="row gymtools"><button type="button" class="chip" data-gadd>+ Přidat cvik</button><button type="button" class="chip${gymEdit ? " on" : ""}" data-gedit>${gymEdit ? "✓ Hotovo" : "✏️ Pořadí a odebrání"}</button>${gymEdit && S.train ? `<button type="button" class="chip" data-greset>↺ Původní cviky</button>` : ""}</div>
        ${sel === "D" ? rollerCard() + gearCard() : ""}
        <button class="btn wide" data-gymsave>Uložit trénink</button>
        <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="garr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--accent)"/></marker></defs></svg>
        <details class="howto small" id="howmuch"><summary>Kolik zvedat a kdy přidat</summary><ol>
          <li><b>Kolik:</b> 3 série. Na strojích 12–15 opakování, s jednoručkami a vlastní vahou 10–12. Mezi nimi 1–2 minuty pauza. Když někdy dáš jen dvě, do třetího políčka napiš 0.</li>
          <li><b>Zkouška:</b> první sérii cvič na lehko. Pak přidávej, až najdeš váhu, se kterou bys na konci zvládla ještě 2–3 opakování.</li>
          <li><b>Přidat:</b> když dáš ve všech sériích 15 opakování na stroji (12 s jednoručkami), příště přidej nejmenší možný kousek. Opakování pak může být míň.</li>
          <li><b>Jak těžké to bylo:</b> po cviku klepni na lehké, akorát nebo těžké. Po lehkém přidáš dřív, po těžkém appka s přidáním počká. Akorát znamená, že bys zvládla ještě 2–3 opakování.</li>
          <li><b>Ubrat:</b> když nedáš ani 10 na stroji (8 s jednoručkami), houpeš se nebo zadržuješ dech, vezmi lehčí.</li>
          <li><b>Kolik cviků:</b> stačí 5–7 na trénink. Nad cviky vidíš, jestli procvičíš celé tělo. Co chybí, přidáš klepnutím.</li></ol>
          <p>U jednoruček se píše váha jedné činky. Radu 🎯 u cviku počítá appka z minulého tréninku. Když ti trenér řekne něco jiného, platí trenér.</p></details>
        <p class="small muted">Prázdné políčko = použije se ${light ? "lehčí váha a opakování, které v něm vidíš" : "hodnota z minula"}.</p>
        <p class="small muted">Při ostré bolesti, závrati nebo tlaku na hrudi přestaň.</p></div>`}`}`;
    left += trainCard; if (gymFirst) left += moves;
    const exNames = [...new Set(Object.values(tr).flat().concat(ws.flatMap(w => (w.ex || []).map(x => x.n))))];
    const prog = exNames.map(n => {
      const recs = ws.filter(w => !w.light && w.ex.some(x => x.n === n)).map(w => w.ex.find(x => x.n === n));
      if (!recs.length) return "";
      const f = recs[0], l = recs[recs.length - 1], t = isTime(n);
      const m = t || byReps(n), a = m ? Math.max(...f.reps) : f.kg, b = m ? Math.max(...l.reps) : l.kg, d = b - a;
      return `<tr><td><button type="button" class="linkish" data-exg="${esc(n)}" aria-label="Graf: ${esc(n)}">📈 ${esc(n)}</button></td><td>${r1(a)} → <b>${r1(b)}</b> ${t ? "s" : m ? "opak." : "kg"}</td><td class="${d > 0 ? "neg" : ""}">${d > 0 ? "+" + r1(d) : d < 0 ? "−" + r1(-d) : "±0"}</td></tr>`;
    }).join("");
    let right = `${routineCard()}<div class="card" id="supCard"><h2>💊 Vitamíny a doplňky</h2><p class="small muted">Protein, hořčík, elektrolyty a vitamíny podle tvého jídelníčku a tréninku.</p><button type="button" class="btn sec" data-sup>Co brát a co ne</button></div><div class="card" id="progCard"><h2>Jak se zlepšuju</h2>${prog ? `<p class="small muted">Klepni na cvik a uvidíš graf.</p><table class="wlist">${prog}</table>` : `<p class="small muted">Po prvních trénincích tu uvidíš, jak rostou váhy. Každý cvik tu bude mít svůj graf.</p>`}</div>
      ${kondCard()}
      ${recordsCard()}
      <div class="card"><h2>Historie</h2>${ws.length ? `<table class="wlist">${ws.slice().reverse().slice(0, 12).map(w => `<tr><td>${fmtDate(w.date)}</td><td>${esc(planName(w.plan))}${w.note ? `<div class="small muted wnote">${esc(w.note)}</div>` : ""}</td><td>${w.ex.length ? `${w.ex.length} ${plural(w.ex.length, "cvik", "cviky", "cviků")}` : ""}</td><td><button class="icon-btn" data-gdel="${w.i}" aria-label="Smazat">✕</button></td></tr>`).join("")}</table>` : `<p class="small muted">Zatím žádný trénink.</p>`}</div>`;
    $("#view").innerHTML = `<div class="cols"><div>${left}</div><div>${right}</div></div>`; drawRunChart();
  }
  // ---------- graf jednoho cviku: váha a opakování zvlášť, ať má každý graf jednu osu ----------
  function drawExLine(box, pts, unit, name) {
    const W = Math.max(260, Math.round(box.clientWidth || 320)), H = 150, L = 40, R = 40, T = 20, B = 26, vs = pts.map(p => p.v);
    let lo = Math.min(...vs), hi = Math.max(...vs); const step = [1, 2, 5, 10, 20, 50, 100].find(x => (hi - lo) / x <= 3) || 100;
    lo = Math.max(0, Math.floor(lo / step) * step - (lo % step ? 0 : step)); hi = Math.ceil(hi / step) * step; if (hi === lo) hi += step;
    const x0 = pts[0].t, x1 = pts[pts.length - 1].t, X = t => L + (t - x0) / (x1 - x0 || 1) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    let g = ""; for (let v = lo; v <= hi; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="var(--muted)">${r0(v)}</text>`;
    const P = pts.map(p => [X(p.t), Y(p.v)]), e = P[P.length - 1];
    g += `<text x="${L}" y="${H - 7}" font-size="12" fill="var(--muted)">${fmtDM(x0)}</text><text x="${W - R}" y="${H - 7}" text-anchor="end" font-size="12" fill="var(--muted)">${fmtDM(x1)}</text>
      <polyline fill="none" stroke="var(--green-2)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${P.map(p => p.join(",")).join(" ")}"/>${P.length > 20 ? "" : P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--green-2)" stroke="var(--card)" stroke-width="2"/>`).join("")}
      <text x="${e[0] + 8}" y="${e[1] + 4}" font-size="12" font-weight="600" fill="var(--text)">${r1(vs[vs.length - 1])}</text><circle id="hov" r="6" fill="var(--green-2)" stroke="var(--card)" stroke-width="2" style="display:none"/><line id="cross" y1="${T}" y2="${H - B}" stroke="var(--muted)" style="display:none"/>`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${name}: ${pts.map(p => `${fmtDM(p.t)} ${r1(p.v)}`).join(", ")}`)}">${g}<rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/></svg><div class="tip"></div>`;
    chartHover(box, W, H, T, B, P, i => `${fmtDM(pts[i].t)}: ${r1(pts[i].v)} ${unit}`);
  }
  function showExGraph(n) {
    const l = S.workouts.filter(w => !w.light).sort((a, b) => a.date.localeCompare(b.date)).flatMap(w => (w.ex || []).filter(e => e.n === n).map(e => ({ t: tOf(w.date), kg: +e.kg || 0, reps: (e.reps || []).filter(x => x > 0) }))).filter(x => x.reps.length);
    if (!l.length) return; const t = isTime(n), kg = !t && l.some(x => x.kg), many = new Set(l.map(x => x.t)).size > 1, best = records()[n];
    const row = x => `${kg ? `${kgStr(x.kg)} · ` : ""}${x.reps.join(" / ")}${t ? " s" : ""}`;
    $("#modalBody").innerHTML = `<div id="exg"><h2 tabindex="-1">📈 ${esc(n)}</h2>${many ? `${kg ? `<h3>Váha (kg)</h3><div class="chart" id="exgKg"></div>` : ""}<h3>${t ? "Výdrž v sérii (vteřiny)" : "Opakování v sérii"}, průměr</h3><div class="chart" id="exgReps"></div>${kg ? `<p class="small muted">Když přidáš váhu, opakování na chvíli klesnou. To je v pořádku.</p>` : ""}` : `<p class="small muted">Graf se ukáže po druhém tréninku s tímhle cvikem.</p>`}
      ${best ? `<p class="small">🏅 Nejvíc: <b>${recStr(n, best.v)}</b> (${fmtDate(best.date)})</p>` : ""}<p class="note">🎯 ${esc(loadTip(n, lastRec(n)) || "Začni lehce.")}</p>
      <details class="howto small"${l.length < 6 ? " open" : ""}><summary>Všechny záznamy (${l.length})</summary><table class="wlist">${l.slice().reverse().map(x => `<tr><td>${fmtDate(iso(x.t))}</td><td>${row(x)}</td></tr>`).join("")}</table></details><p class="small muted">Lehčí týdny se nepočítají.</p></div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#modal").scrollTop = 0;
    if (many) { if (kg) drawExLine($("#exgKg"), l.map(x => ({ t: x.t, v: x.kg })), "kg", "Váha"); drawExLine($("#exgReps"), l.map(x => ({ t: x.t, v: x.reps.reduce((a, b) => a + b, 0) / x.reps.length })), t ? "s" : "opakování", t ? "Výdrž" : "Opakování"); }
    $("#exg h2").focus({ preventScroll: true });
  }
  // ---------- bolí mě svaly po cvičení ----------
  const SORE = {
    mild: ["Jen ztuhlé a citlivé", `<p><b>Běžná namoženina.</b> Bývá nejhorší druhý den a do 3 až 5 dnů zmizí. Neznamená, že jsi něco pokazila, a příště bude menší.</p><ul class="tips"><li><b>Cvičit můžeš.</b> Dej si delší zahřátí a první sérii úplně na lehko. Většinou se to rozhýbe.</li><li>Když to při cvičení nepovolí, uber váhu.</li><li>Nejvíc pomáhá chůze, spánek a dost jídla s bílkovinami. Teplá sprcha uleví.</li></ul>`],
    big: ["Hodně, sotva si sednu", `<p><b>Silná namoženina.</b> Tělo si na nové cviky teprve zvyká, první týdny je to časté.</p><ul class="tips"><li><b>Bolavé svaly dnes neposiluj.</b> Projdi se 10 až 20 minut pomalu, ostatní části těla cvičit můžeš.</li><li>Na trénink jdi, až se budeš hýbat skoro normálně. Pak dej lehčí váhu a jen 2 série.</li><li>Trenérovi to řekni hned na začátku.</li><li>Silné protahování nepomůže, jen lehké a krátké.</li></ul>`],
    sharp: ["Ostrá bolest nebo kloub", `<p><b>Tohle namoženina být nemusí.</b> Ta je tupá, ve svalu a přijde až za den.</p><ul class="tips"><li>Bolavé místo dnes necvič a nic nepřemáhej.</li><li>Ve Fitku klepni na 🩹 Něco mě bolí. Appka ti cviky vymění.</li><li>Když to do týdne nepřejde, je to oteklé nebo na to nejde stoupnout, zajdi k lékaři.</li></ul>`]
  };
  function showSore(k) {
    const w = S.workouts.filter(x => x.date <= todayISO() && x.date >= iso(addDays(tOf(todayISO()), -4)) && (x.ex || []).length).sort((a, b) => a.date.localeCompare(b.date)).pop();
    const ms = w ? window.MUSCLES.filter(m => w.ex.some(e => m.ex.includes(e.n))).map(m => m.name.toLowerCase()) : [];
    $("#modalBody").innerHTML = `<div id="sore"><h2 tabindex="-1">💢 Bolí mě svaly</h2>${ms.length ? `<p class="small muted">Naposledy (${fmtDM(tOf(w.date))}) jsi zapojila: ${ms.join(", ")}.</p>` : ""}<p><b>Jak to bolí?</b></p>
      <div class="painchips" role="group" aria-label="Jak to bolí">${Object.entries(SORE).map(([id, x]) => `<button type="button" class="chip${id === k ? " on" : ""}" data-soreis="${id}" aria-pressed="${id === k}">${x[0]}</button>`).join("")}</div>
      <div class="small" aria-live="polite">${k ? SORE[k][1] : ""}</div>
      <p class="note">⚠️ <b>Hned k lékaři:</b> když máš tmavou moč (jako čaj nebo kola), sval hodně oteče nebo v něm ztrácíš sílu. Při tlaku na hrudi nebo dušnosti volej 155.</p></div>`;
    if (!$("#modal").open) $("#modal").showModal();
    $(k ? `[data-soreis="${k}"]` : "#sore h2").focus({ preventScroll: true });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-exg], [data-sore], [data-soreis]"); if (!b) return;
    if (b.dataset.exg) showExGraph(b.dataset.exg); else showSore(b.dataset.soreis);
  });
  function restCard(today, did) {
    const nx = [1, 2, 3, 4, 5, 6, 7].map(d => (today + d) % 7).find(d => gymDayList().includes(d) || trainerDayList().includes(d) || dayList("homeDays").includes(d));
    return `<div class="card" id="todayGym"><h2>${did ? "✓ Dnes máš odcvičeno" : "🏋️ Trénink"}</h2><p class="small muted">${did ? "Skvělá práce." : "Dnes ho v plánu nemáš."} ${nx == null ? "" : `Další je ${["v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek", "v sobotu", "v neděli"][nx]}.`}</p>
      <button type="button" class="btn sec wide" data-gymopen>${did ? "Zapsat další trénink" : "Ukázat trénink"}</button></div>`;
  }
  const trainerNote = date => (S.workouts.find(w => w.date === date && w.plan === "T") || {}).note || "";
  function saveWorkout() {
    const sel = trainSel(), date = okDate($("#gdate").value) ? $("#gdate").value : todayISO();
    if (sel === "T") {
      const old = S.workouts.find(w => w.date === date && w.plan === "T"), note = $("#tnote").value.trim(), entry = Object.assign({ date, plan: "T", ex: [] }, note ? { note } : {});
      if (old && (old.note || "") === note) return say("Tenhle trénink už zapsaný máš.");
      withUndo(old ? "Poznámka uložená" : "Trénink s trenérem zapsaný 💪", () => { gymOpen = false; S.workouts = S.workouts.filter(w => w !== old).concat(entry); });
      gymSel = null; return;
    }
    const light = lightOn(), lastOf = n => { const L = lastRec(n); if (!L || !light) return L && L.e; const s = lightSug(n, L); return { kg: s.kg, reps: [s.reps, s.reps, s.reps] }; };
    const ex = [];
    todayEx(sel).forEach(({ n }, i) => {
      if (!n) return; // dnes vynechaný kvůli bolesti
      const L = lastOf(n), kgIn = $(`[data-gkg="${i}"]`), fv = +$(`[data-gfeel="${i}"]`).value, f = fv ? { f: fv } : {};
      const reps = [...Array(setsOf(sel)).keys()].map(s => { const v = $(`[data-grep="${i}.${s}"]`).value; return v !== "" ? +v : null; });
      const kgV = kgIn && kgIn.value !== "" ? +kgIn.value.replace(",", ".") : null;
      if (reps.every(r => r == null) && kgV == null) {
        if (!L) return; // bez záznamu a bez zadání = vynechat
        ex.push({ n, kg: L.kg, reps: light ? L.reps.slice(0, setsOf(sel)) : L.reps.concat(Array(Math.max(0, setsOf(sel) - L.reps.length)).fill(L.reps[L.reps.length - 1])), ...f }); return;
      }
      const filled = reps.map((r, s) => r != null ? r : L && L.reps.length ? L.reps[Math.min(s, L.reps.length - 1)] : isTime(n) ? 30 : goalReps(n).max);
      ex.push({ n, kg: isTime(n) ? 0 : kgV != null ? kgV : L ? L.kg : /1,5 kg/.test(n) ? 1.5 : 0, reps: filled, ...f });
    });
    if (!ex.length) return alert("Vyplň aspoň jeden cvik.");
    const rec = newRecords(ex); if (rec.length) confetti();
    withUndo(`${planName(sel)}: uloženo 💪${recLabel(rec)}`, () => { gymOpen = false; S.workouts.push(Object.assign({ date, plan: sel[0], ex }, homeNote(sel), light ? { light: true } : {})); });
    gymSel = null;
  }

  // ---------- kalorie druhého z váhy, výšky a věku (Mifflin–St Jeor pro muže) ----------
  const HUS_ACT = [[1.25, "Většinou sedí"], [1.4, "Hodně chodí nebo 1–2× týdně cvičí"], [1.55, "Cvičí 3–5× týdně"], [1.7, "Fyzická práce"]], HUS_GOAL = [[-500, "Zhubnout"], [0, "Držet váhu"], [250, "Přibrat"]];
  let husOpen = false;
  function husCalc() {
    const p = S.profile, kg = num(p.husKg), cm = num(p.husCm), age = num(p.husAge); if (!(kg >= 40 && kg <= 250 && cm >= 140 && cm <= 230 && age >= 18 && age <= 100)) return null;
    const tdee = (10 * kg + 6.25 * cm - 5 * age + 5) * (+p.husAct || 1.4); return { tdee, kcal: Math.round(Math.max(1500, Math.min(5000, tdee + (+p.husGoal || 0) + (+p.husAdj || 0))) / 10) * 10 };
  }
  function husOut() {
    const c = husCalc(); if (!c) return `<p class="small muted">Vyplň váhu, výšku a věk. Údaje zůstanou jen v tvých datech.</p>`;
    const used = okHusKcal() === c.kcal;
    return `<p style="margin:10px 0 6px">Vychází <b>${r0(c.kcal)} kcal</b> denně${used ? `, porce <b>${kx(husK())}</b> proti tvojí` : ""}.</p>${used ? `<p class="small okt">✓ Podle toho se počítají porce i nákup.</p>` : `<button type="button" class="btn" data-hususe>Použít pro porce a nákup</button>`}<p class="small muted">Je to odhad. Když se jeho váha za 3 týdny nevyvíjí, jak chce, změň kalorie o 150.</p>`;
  }
  // přepíše se jen při změně, jinak by odchod z pole zahodil klepnutí na tlačítko
  function drawHusOut() { const el = $("#husOut"), x = document.createElement("div"); x.innerHTML = husOut(); if (el && el.innerHTML !== x.innerHTML) el.replaceChildren(...x.childNodes); }
  $("#view").addEventListener("toggle", e => { if (e.target.id === "husCalc") husOpen = e.target.open; }, true);
  $("#view").addEventListener("input", e => { if (/^hus(Kg|Cm|Age)$/.test(e.target.dataset.p || "")) { S.profile[e.target.dataset.p] = e.target.value; drawHusOut(); } });
  $("#view").addEventListener("change", e => {
    if (e.target.dataset.fullm != null) { S.profile.fullMeals = e.target.checked; save(); return; }
    if (/^hus(Kg|Cm|Age|Act|Goal)$/.test(e.target.dataset.p || "")) { S.profile[e.target.dataset.p] = e.target.value; save(); drawHusOut(); }
  });
  $("#view").addEventListener("click", e => { if (!e.target.closest("[data-hususe]")) return; const c = husCalc(); if (c) withUndo(`Porce spočítané na ${r0(c.kcal)} kcal, nákup je přepočítaný`, () => { S.profile.husKcal = String(c.kcal); }); });

  // ---------- nastavení zkopírované z chatu ----------
  const SETUP = { weight: ["Váha", " kg"], height: ["Výška", " cm"], age: ["Věk", ""], goal: ["Cílová váha", " kg"], act: ["Pohyb", "×"], deficit: ["Deficit", " kcal"], planStart: ["Týden 1 začíná", ""], meName: ["Moje jméno", ""], husName: ["Jméno manžela", ""], husKg: ["Jeho váha", " kg"], husCm: ["Jeho výška", " cm"], husAge: ["Jeho věk", ""], husAct: ["Jeho pohyb", "×"], husGoal: ["Jeho cíl", " kcal"], husKcal: ["Jeho kalorie", " kcal"] };
  let setupNow = null;
  const D2 = ["po", "út", "st", "čt", "pá", "so", "ne"], M5 = ["snídaně", "dopolední svačina", "oběd", "odpolední svačina", "večeře"];
  // jídla a potraviny z textu najde v appce, neznámé vrátí do skip
  function setupFind(x) {
    const f = window.foldCz, foods = Object.keys(FOOD);
    x.plan = x.plan.filter(p => (p.e = catEntry(p.dish) || catalog().find(e => f(e.dish) === f(p.dish))) && p.days.length || (x.skip.push(p.dish), false));
    x.home = x.home.filter(h => (h.n = foods.find(n => f(n) === h.key) || foods.find(n => f(n).startsWith(h.key))) || (x.skip.push(h.name), false));
    return x;
  }
  function setupPlan(x) {
    x.plan.forEach(p => {
      const days = editableWeek(p.w).days;
      p.days.forEach((d, j) => {
        const m = days[d].meals[p.mi]; if ((S.eaten[dayKey(p.w, d)] || {})[p.mi]) return;
        if (m.dish !== p.e.dish) { const K = nutr(m.items).kcal; m.dish = p.e.dish; m.items = JSON.parse(JSON.stringify(p.e.items)); m.note = !isMain(m) ? "" : j ? "Ze včerejška, stačí ohřát." : p.days.length > 1 ? "Vař dvojnásobek (pro 2 dny), půlku dej do krabiček." : ""; fitDays([{ meals: [m] }], K); }
        if (p.note && !j) m.note = p.note;
      });
    });
    x.home.forEach(h => { const mon = dayDate(h.w, 0, true); if (mon != null) S.fridge = { ...S.fridge, [iso(mon)]: { ...S.fridge[iso(mon)], [h.n]: 1 } }; });
  }
  function showSetup(text) {
    setupNow = text ? window.parseSetup(text) : null; if (setupNow) setupFind(setupNow);
    const show = (k, v) => v === "" || v == null ? "–" : k === "planStart" ? fmtDate(v) : k === "husGoal" ? (HUS_GOAL.find(x => x[0] === +v) || [0, v])[1] : esc(String(v).replace(".", ",")) + SETUP[k][1];
    $("#modalBody").innerHTML = `<div id="setupBox"><h2 tabindex="-1">📋 Nastavení z chatu</h2>${setupNow ? `<table class="wlist"><tr><th>Co</th><th>Teď</th><th>Nově</th></tr>${Object.entries(setupNow.set).map(([k, v]) => `<tr><td>${SETUP[k][0]}</td><td>${show(k, k === "weight" ? currentWeight() : S.profile[k])}</td><td><b>${show(k, v)}</b></td></tr>`).join("")}${setupNow.body.map(x => `<tr><td>InBody ${esc(x.w === "me" ? setupNow.set.meName || nameOf("meName", "já") : setupNow.set.husName || nameOf("husName", "manžel"))}</td><td>${fmtDate(x.date)}</td><td><b>${r1(x.kg)} kg, tuk ${r1(x.f)} %</b></td></tr>`).join("")}${setupNow.plan.map(p => `<tr><td>${p.w + 1}. týden, ${p.days.map(d => D2[d]).join(" a ")} ${M5[p.mi]}</td><td>${esc(week(p.w).days[p.days[0]].meals[p.mi].dish)}</td><td><b>${esc(p.e.dish)}</b></td></tr>`).join("")}</table>${setupNow.home.length ? `<p class="small"><b>Máš doma, nekoupí se:</b> ${esc(setupNow.home.map(h => searchName(h.n)).join(", "))}</p>` : ""}
      ${setupNow.skip.length ? `<p class="small">Tomuhle nerozumím, vynechám to: ${esc(setupNow.skip.join("; "))}</p>` : ""}<button type="button" class="btn wide" data-setupok style="margin-top:12px">Použít</button><p class="small muted">Co jsi už snědla a zapsala, se nezmění.</p>`
      : `<p>${text ? "V tom, co jsi zkopírovala, nastavení není. Zkopíruj celý text z rámečku." : "Podrž prst v poli a dej Vložit."}</p><textarea class="inp edin" id="setupTxt" rows="4" aria-label="Nastavení z chatu"></textarea><button type="button" class="btn sec wide" data-setupread style="margin-top:8px">Pokračovat</button>`}</div>`;
    if (!$("#modal").open) $("#modal").showModal(); $("#setupBox h2").focus({ preventScroll: true });
  }
  $("#view").addEventListener("click", async e => { if (!e.target.closest("[data-setup]")) return; let t = ""; try { t = await navigator.clipboard.readText(); } catch (x) { /* nepovolené vložení */ } showSetup(t); });
  $("#modal").addEventListener("click", e => {
    if (e.target.closest("[data-setupread]")) return showSetup($("#setupTxt").value || " ");
    if (!e.target.closest("[data-setupok]") || !setupNow) return;
    const x = setupNow.set; $("#modal").close();
    withUndo("Nastavení je uložené, porce i nákup jsou přepočítané", () => {
      const { weight, ...rest } = x; for (const k in rest) S.profile[k] = typeof rest[k] === "number" && !/^(act|deficit|husAct|husGoal)$/.test(k) ? String(rest[k]) : rest[k];
      if (weight != null) { if (S.weights.length) S.weights = S.weights.filter(w => w.date !== todayISO()).concat({ date: todayISO(), kg: weight }); else S.profile.weight = String(weight); }
      if (["husKg", "husGoal", "husAct"].some(k => k in x)) S.profile.husAdj = 0;
      if (!x.husKcal && ["husKg", "husCm", "husAge", "husAct", "husGoal"].some(k => k in x)) { const c = husCalc(); if (c) S.profile.husKcal = String(c.kcal); }
      const keys = new Set(setupNow.body.map(bKey)); S.body = S.body.filter(y => !keys.has(bKey(y))).concat(setupNow.body);
      setupPlan(setupNow);
      if (x.planStart) goToday();
    });
  });

  // ---------- profil ----------
  function renderProfile() {
    const p = S.profile;
    const f = (k, label, attrs, hint) => `<label for="p_${k}">${label}</label><input id="p_${k}" data-p="${k}" type="number" value="${esc(p[k])}" ${attrs}>${hint ? `<div class="hint">${hint}</div>` : ""}`;
    $("#view").innerHTML = `<div class="cols"><div>
      <div class="card" id="storage"></div>
      <div class="card"><h2>Moje denní cíle</h2><div id="tg"></div></div>
      <div class="card" id="appcard"></div>
      </div><div>
      <div class="card" id="setup"><button type="button" class="btn sec wide" data-setup>📋 Vložit nastavení z chatu</button><p class="small muted" style="margin:8px 0 0">Zkopíruj celý text z rámečku. Před uložením uvidíš, co se změní.</p></div>
      <div class="card" id="names"><h2>Jména a porce</h2><div class="form">
        <label for="p_meName">Moje jméno</label><input id="p_meName" data-p="meName" type="text" maxlength="14" autocomplete="off" placeholder="já" value="${esc(p.meName || "")}">
        <label for="p_husName">Jméno manžela</label><input id="p_husName" data-p="husName" type="text" maxlength="14" autocomplete="off" placeholder="manžel" value="${esc(p.husName || "")}">
        ${f("husKcal", "Jeho kalorie denně", 'min="1200" max="5000" step="1" inputmode="numeric" placeholder="nevím"', "Podle nich se spočítají jeho porce i nákup. Prázdné = porce podle násobku v Nákupu.")}
      </div>
      <details class="howto" id="husCalc"${husOpen ? " open" : ""}><summary>🧮 Spočítat kalorie z jeho váhy</summary><div class="form" style="margin-top:8px">
        ${f("husKg", "Váha (kg)", 'min="40" max="250" step="0.1" inputmode="decimal"')}
        ${f("husCm", "Výška (cm)", 'min="140" max="230" inputmode="numeric"')}
        ${f("husAge", "Věk", 'min="18" max="100" inputmode="numeric"')}
        <label for="p_husAct">Pohyb</label><select id="p_husAct" data-p="husAct">${HUS_ACT.map(([v, n]) => `<option value="${v}"${+p.husAct === v ? " selected" : ""}>${n}</option>`).join("")}</select>
        <label for="p_husGoal">Cíl</label><select id="p_husGoal" data-p="husGoal">${HUS_GOAL.map(([v, n]) => `<option value="${v}"${+p.husGoal === v ? " selected" : ""}>${n}</option>`).join("")}</select>
      </div><div id="husOut" role="status">${husOut()}</div></details>
      <label class="row small" style="margin-top:12px;min-height:44px"><input type="checkbox" data-fullm${p.fullMeals ? " checked" : ""}> <span>Na hlavní stránce ukazovat všechna jídla celá, se všemi tlačítky</span></label><p class="small muted">Jména zůstávají jen v tvých datech.</p></div>
      <div class="card"><h2>Moje údaje</h2><div class="form">
        ${f("height", "Výška (cm)", 'min="120" max="230" inputmode="numeric"')}
        ${f("age", "Věk", 'min="15" max="100" inputmode="numeric"')}
        <label for="p_planStart">Týden 1 začíná</label><input id="p_planStart" data-p="planStart" type="date" min="${DATE_MIN}" max="${DATE_MAX}" value="${esc(p.planStart || "")}" style="width:auto">
        <div class="hint">Pondělí, kdy jsi začala podle jídelníčku. Týdny se pak opakují 1, 2, 3, 4, 1, 2…</div>
        <label for="p_weighDay">Den vážení</label><select id="p_weighDay" data-p="weighDay">
          <option value=""${p.weighDay === "" || p.weighDay == null ? " selected" : ""}>Podle posledního vážení</option>
          ${DAY_NAMES.map((d, i) => `<option value="${i}"${p.weighDay !== "" && +p.weighDay === i ? " selected" : ""}>${d}</option>`).join("")}</select>
        <div class="hint">V tenhle den ti Jídelníček připomene vážení.</div>
        ${[["gymDays", "Dny fitka"], ["trainerDays", "Dny s trenérem"], ["walkDays", "Dny procházek"]].map(([f, l]) => `<label>${l}</label><div class="gdays">${DAY_SHORT.map((d, i) => `<label class="chip${dayList(f).includes(i) ? " on" : ""}"><input type="checkbox" data-gf="${f}" data-gd="${i}"${dayList(f).includes(i) ? " checked" : ""} hidden>${d}</label>`).join("")}</div>`).join("")}
        <div class="hint">Ve dnech fitka ti Jídelníček poradí, jak přidat bílkoviny. Funguje to i v den, kdy zapíšeš trénink.</div>
        ${f("walkGoal", "Cíl chůze (minut za týden)", 'step="10" min="0" max="2000" inputmode="numeric" placeholder="auto"', "Prázdné = podle tabulky pro pás, pomalu se zvyšuje.")}
        ${f("weight", "Startovní váha (kg)", 'step="0.1" inputmode="decimal"', "Po prvním vážení se cíle počítají z posledního zápisu.")}
        ${f("goal", "Cílová váha (kg)", 'step="0.1" inputmode="decimal"')}
        <label for="p_act">Pohyb</label><select id="p_act" data-p="act">
          ${[[1.2, "Sedavě, bez cvičení"], [1.3, "Sedavá práce + 2× týdně cvičení"], [1.4, "3–4× týdně cvičení"], [1.55, "Aktivní práce / 5× týdně"]]
            .map(([v, l]) => `<option value="${v}"${+p.act === v ? " selected" : ""}>${l}</option>`).join("")}</select>
        ${f("deficit", "Denní deficit (kcal)", 'step="50" min="0" max="1000"', "600 kcal ≈ 0,55 kg za týden. Víc než 750 se nedoporučuje.")}
        ${f("prot", "Bílkoviny (g na kg cíle)", 'step="0.1" min="1" max="2.5"')}
        ${f("fatPct", "Tuky (% kalorií)", 'step="1" min="20" max="40"')}
      </div></div></div></div>`;
    renderStorage();
    renderApp();
    renderProfileTargets();
  }
  function renderApp() {
    const el = $("#appcard"); if (!el) return;
    const th = [["auto", "🌗 Podle systému"], ["light", "☀️ Světlý"], ["dark", "🌙 Tmavý"], ["moon", "💜 Fialová noc"]];
    el.innerHTML = `<h2>Vzhled a aplikace</h2>
      <div class="row">${th.map(([k, l]) => `<button class="chip${S.theme === k ? " on" : ""}" data-theme="${k}">${l}</button>`).join("")}</div>
      <div class="small muted" style="margin:12px 0 6px">Barva appky</div>
      <div class="row accents">${Object.entries(ACCENTS).map(([k, [l, c]]) => `<button class="chip acc${(S.accent || "green") === k ? " on" : ""}" data-accent="${k}"><i style="background:${c}"></i>${l}</button>`).join("")}</div>
      <div style="margin-top:14px">${standalone() ? `<div class="okline">✓ Appka je nainstalovaná jako program.</div>`
        : installEvt ? (MOBILE ? `<button class="btn" data-install>📱 Přidat na plochu telefonu</button><p class="small muted">Na ploše budeš mít ikonu, appka se otevře přes celou obrazovku a funguje i bez signálu.</p>`
          : `<button class="btn" data-install>💻 Nainstalovat do počítače</button><p class="small muted">Otevře se ve vlastním okně z plochy nebo Startu, jako normální program. Funguje i bez internetu.</p>`)
        : IOS ? `<p class="small muted">Přidání na plochu iPhonu: v Safari klepni dole na <b>Sdílet</b> (čtvereček se šipkou) → <b>Přidat na plochu</b>.</p>`
        : MOBILE ? `<p class="small muted">Přidání na plochu telefonu: v Chromu klepni vpravo nahoře na <b>⋮</b> → <b>Přidat na plochu</b> nebo <b>Nainstalovat aplikaci</b>.</p>`
        : `<p class="small muted">Instalace jako program: v Chromu nebo Edge klikni vpravo nahoře na ⋮ (nebo …) → <b>Nainstalovat stránku jako aplikaci</b> / <b>Aplikace → Nainstalovat</b>.</p>`}</div>`;
  }
  let persisted = null;
  const SEND = MOBILE ? "📤 Poslat data" : "💾 Uložit data do počítače";
  function renderStorage() {
    const el = $("#storage"); if (!el) return;
    const name = fileHandle ? `<b>${esc(fileHandle.name)}</b>` : "";
    let body;
    if (fileState === "unsupported") {
      body = `<p>Data jsou uložená jen v tomhle prohlížeči. ${MOBILE ? "Občas si je pošli jinam, ať o ně nepřijdeš." : "Klikni na tlačítko a soubor s daty se uloží do složky <b>Stažené soubory</b>."}</p>
        <div class="row"><button class="btn" data-send>${SEND}</button></div>
        ${MOBILE ? "" : `<p class="small muted">Aby se data ukládala sama po každé změně, otevři appku v <b>Chromu</b> nebo <b>Edge</b>.</p>`}
        ${persisted ? `<div class="okline">🛡️ Prohlížeč má data appky chráněná, sám je nesmaže ani při nedostatku místa.</div>` : persisted === false ? `<p class="small muted">🛡️ Aby prohlížeč data nikdy nesmazal sám, <b>nainstaluj si appku na plochu</b> (níž v části Vzhled a aplikace). ${IOS ? "Pozor: když ikonu z plochy smažeš, zmizí s ní i data. Nejdřív si je pošli." : "Pozor: v nastavení Chromu nemaž „Data webů“, smazalo by to i jídelníček."}</p>` : ""}`;
    } else if (fileState === "ok") {
      body = `<div class="okline">✓ Všechno se samo ukládá do souboru ${name} v tvém počítači.</div>
        <p class="small muted">Poslední uložení ${lastWrite ? lastWrite.toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" }) : "–"}. Soubor se nikam neposílá.</p>
        <div class="row"><button class="btn sec" data-file="now">Uložit teď</button><button class="btn sec" data-file="open">Otevřít jiný soubor</button><button class="btn sec" data-file="off">Odpojit</button></div>`;
    } else if (fileState === "permission") {
      body = `<p>Tvůj soubor ${name} je potřeba po spuštění znovu povolit (prohlížeč se ptá kvůli bezpečí).</p>
        <div class="row"><button class="btn" data-file="grant">Připojit soubor</button><button class="btn sec" data-file="off">Odpojit</button></div>`;
    } else {
      body = `${fileState === "missing" ? `<p class="warn">Soubor se nepodařilo najít, asi byl přesunutý nebo smazaný. Vyber ho znovu.</p>` : ""}
        ${fileState === "error" ? `<p class="warn">Do souboru se nepodařilo zapsat. Zkus ho vybrat znovu.</p>` : ""}
        <p>Data jsou teď jen v prohlížeči. Když ho vyčistíš, můžou zmizet. Ulož si je do souboru v počítači, třeba do složky <b>Fitness jídelníček</b>. Každé vážení, míry, tréninky i úpravy se pak do něj uloží samy.</p>
        <div class="row"><button class="btn" data-file="create">Vytvořit soubor s daty</button><button class="btn sec" data-file="open">Otevřít existující soubor</button></div>`;
    }
    el.innerHTML = `<h2>Kde jsou moje data</h2>${body}
      <h3 style="margin-top:16px">Mobil a počítač</h3>
      <p class="small">Každé zařízení si data drží u sebe. Když chceš mít všechno na jednom místě:</p>
      <ol class="small steps">
        <li>Na prvním zařízení si data ulož: na mobilu <b>📤 Poslat data</b>, na počítači <b>💾 Uložit data do počítače</b>. Soubor si pošli (e-mailem, do WhatsAppu nebo na Google Disk).</li>
        <li>Na druhém zařízení dej <b>📂 Načíst uložený soubor</b> a vyber ho. Jmenuje se <b>jidelnicek-data-…</b></li>
      </ol>
      <p class="small muted">Data se <b>spojí</b>, nic se nepřepíše: vážení, míry, tréninky, snědená jídla i vlastní recepty z obou zařízení zůstanou. Nastavení a jídelníček se vezmou z toho, kde jsi naposledy něco měnila. Stejně to jde i opačně.</p>
      <div class="row"><button class="btn" data-send>${SEND}</button>
        <label class="btn sec">📂 Načíst uložený soubor<input type="file" id="importFile" accept="application/json,.json" hidden></label></div>
      <p class="small muted">Načíst jde jen soubor, který už máš uložený. Nový tím nevytvoříš.</p>
      ${S.lastBackup ? `<p class="small muted">Naposledy uloženo ${fmtDate(iso(S.lastBackup))}.</p>` : ""}`;
  }
  function renderProfileTargets() {
    const T = targets(), el = $("#tg"); if (!el) return;
    if (!T) { el.innerHTML = `<p class="muted">Doplň výšku, věk, váhu a cílovou váhu.</p>`; return; }
    const left = currentWeight() - num(S.profile.goal);
    el.innerHTML = `<div class="targets">
      <div><b>${r0(T.kcal)} kcal</b><span class="small">kalorie denně</span></div>
      <div><b>${T.b} g</b><span class="small">bílkoviny</span></div>
      <div><b>${T.s} g</b><span class="small">sacharidy</span></div>
      <div><b>${T.t} g</b><span class="small">tuky</span></div></div>
      <p class="small muted">Klidový výdej ${r0(T.bmr)} kcal, celkový výdej ${r0(T.tdee)} kcal. Tempo ${r1(T.perWeek)} kg za týden${left > 0 ? `, do cíle zbývá ${r1(left)} kg${T.perWeek > 0 ? ` (asi ${Math.ceil(left / T.perWeek)} týdnů)` : ""}` : ""}.${T.floor ? ` Níž než ${r0(KCAL_MIN)} kcal cíl nejde, proto je tempo pomalejší, než by odpovídalo zadanému deficitu.` : ""}</p>
      ${+S.profile.tdeeAdj ? `<p class="small">Výdej je upravený podle skutečného hubnutí o ${S.profile.tdeeAdj > 0 ? "+" : "−"}${r0(Math.abs(S.profile.tdeeAdj))} kcal. <button class="chip" data-calib="0">Zrušit úpravu</button></p>` : ""}
      <button class="btn sec" data-scale>Přizpůsobit porce v jídelníčku tomuhle cíli</button>
      <p class="small muted">Po každých zhubnutých 5 kg ti to appka sama připomene.</p>`;
  }
  function backupDone() { S.lastBackup = Date.now(); S.backupSnooze = 0; save(true); }
  function exportData() {
    const blob = new Blob([JSON.stringify(fileData(), null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `jidelnicek-data-${todayISO()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    backupDone(); say("Data jsou uložená ve složce Stažené soubory.");
  }
  // Poslat data jinam (Disk, e-mail sobě…) přes sdílení v telefonu; jinak se soubor stáhne.
  async function sendData() {
    const file = new File([JSON.stringify(fileData(), null, 1)], `jidelnicek-data-${todayISO()}.json`, { type: "application/json" });
    if (MOBILE && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Data jídelníčku" }); backupDone(); say("Data jsou odeslaná."); render(); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    exportData(); render();
  }
  function importData(file) {
    if (!file) return;
    file.text().then(t => {
      const d = JSON.parse(t);
      if (d && d.app === "jidelnicek-akce") return importDeals(d);
      if (!d || typeof d !== "object" || !d.profile) throw new Error();
      const m = normalize(Object.assign(mergeData(S, d), keepUI(), { lastBackup: S.lastBackup, backupSnooze: S.backupSnooze }));
      const n = (m.weights.length - S.weights.length) + (m.measures.length - S.measures.length) + (m.workouts.length - S.workouts.length) + (m.walks.length - S.walks.length);
      withUndo(n > 0 ? `Data jsou spojená, přibylo ${n} ${plural(n, "záznam", "záznamy", "záznamů")}.` : "Data jsou spojená.", () => { S = m; });
    }).catch(() => alert("Tohle není soubor s daty jídelníčku ani s přehledem akcí."));
  }
  function backupBanner() {
    if (fileState === "ok") return "";
    const has = S.weights.length + S.measures.length + S.workouts.length + Object.keys(S.eaten).length;
    if (!has) return "";
    const ref = Math.max(S.lastBackup || 0, S.backupSnooze || 0);
    if (!ref) { S.backupSnooze = Date.now(); save(true); return ""; }
    const days = Math.floor((Date.now() - ref) / DAY_MS);
    if (days < 7) return "";
    return `<div class="card notice small"><span>💾 Tvoje data jsou jen v tomhle prohlížeči${S.lastBackup ? `, naposledy jsi je uložila ${fmtDate(iso(S.lastBackup))}` : ""}. ${MOBILE ? "Pošli si je pro jistotu do počítače nebo na Disk." : "Ulož si je pro jistotu i do souboru."}</span>
      <button class="btn" data-send>${SEND}</button><button class="btn sec" data-snooze>Později</button></div>`;
  }

  // ---------- start ----------
  document.querySelectorAll(".tabs button[data-tab]").forEach(b => b.classList.toggle("active", b.dataset.tab === S.tab));
  applyTheme(); learnWas = learnSig();
  if (goToday()) save(true);
  updateChip();
  render();
  initFile();
  // Požádej prohlížeč, ať data appky nemaže, když v mobilu dochází místo.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).then(v => { persisted = v; if (S.tab === "profile") renderStorage(); }).catch(() => {});
  // Appka otevřená ve dvou oknech (ikona na ploše + Chrome): druhé okno převezme změny, ať starší data nepřepíšou novější.
  window.addEventListener("storage", e => {
    if (e.key !== KEY || !e.newValue) return;
    try { S = normalize(Object.assign(JSON.parse(e.newValue), keepUI(), { weighSkip: S.weighSkip, sumSeen: S.sumSeen, lastBackup: S.lastBackup, backupSnooze: S.backupSnooze })); } catch (x) { return; }
    if (!$("#modal").open) render();
  });
  // Po návratu do okna znovu načti soubor (mohl ho mezitím změnit jiný prohlížeč).
  let lastSync = Date.now();
  document.addEventListener("visibilitychange", refreshDay);
  window.addEventListener("pageshow", refreshDay);
  $("#modal").addEventListener("close", refreshDay);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && fileState === "ok" && Date.now() - lastSync > 30000 && !$("#modal").open) { lastSync = Date.now(); syncWithFile(); }
  });
  $("#view").addEventListener("focusin", e => { if (e.target.matches("input.food, .gin input")) e.target.select(); });
  $("#modal").addEventListener("focusin", e => { if (e.target.matches("input.food, .gin input")) e.target.select(); });
  const tb = document.getElementById("themeBtn");
  if (tb) tb.addEventListener("click", () => { S.theme = { auto: "light", light: "dark", dark: "moon", moon: "auto" }[S.theme] || "auto"; save(true); applyTheme(); renderApp(); });
  const ib = document.getElementById("installBtn"); if (ib) ib.addEventListener("click", doInstall);
  let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(redrawChart, 200); }); // jen graf, ať nezmizí rozepsaná váha
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
