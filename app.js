/* Jídelníček – offline appka. Data zůstávají jen v tomhle počítači:
   v prohlížeči (localStorage) a volitelně v souboru, který si vybereš (File System Access API). */
(function () {
  "use strict";

  const KEY = "jidelnicek-v1";
  const DAY_SHORT = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];
  const DEP_ORDER = ["Ovoce a zelenina", "Pečivo", "Mléčné", "Chlazené", "Maso a ryby", "Mražené", "Trvanlivé"];
  const FOOD = Object.fromEntries(window.FOODS.map(f => [f.n, f]));
  const FOOD_NAMES = window.FOODS.map(f => f.n).sort((a, b) => a.localeCompare(b, "cs"));

  // ---------- stav ----------
  const defaults = {
    profile: { weight: "", height: "", age: "", goal: "", act: 1.3, deficit: 600, prot: 1.7, fatPct: 30, husband: 1.5, planStart: "" },
    week: 0, day: (new Date().getDay() + 6) % 7, tab: "plan", planView: "day", theme: "auto",
    plans: {}, shop: {}, weights: [], savedAt: 0
  };
  let S = load();
  function normalize(s) {
    return Object.assign(JSON.parse(JSON.stringify(defaults)), s, { profile: Object.assign({}, defaults.profile, s && s.profile) });
  }
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return normalize(s); } catch (e) { /* poškozená data */ }
    return normalize({});
  }
  // uiOnly = přepnutí záložky/dne; to se do souboru neukládá
  function save(uiOnly) {
    if (!uiOnly) S.savedAt = Date.now();
    localStorage.setItem(KEY, JSON.stringify(S));
    if (!uiOnly) scheduleWrite();
  }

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
  const fileData = () => ({ app: "jidelnicek", verze: 1, ulozeno: new Date(S.savedAt || Date.now()).toISOString(),
    savedAt: S.savedAt, profile: S.profile, weights: S.weights, plans: S.plans, shop: S.shop });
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
  // Po připojení souboru: novější data vyhrávají (soubor nebo prohlížeč).
  async function syncWithFile() {
    try {
      const d = await readFileState();
      if (d && (d.savedAt || 0) >= (S.savedAt || 0)) {
        S = normalize(Object.assign({}, d, { week: S.week, day: S.day, tab: S.tab }));
        localStorage.setItem(KEY, JSON.stringify(S));
        fileState = "ok"; lastWrite = new Date(); updateChip(); render();
      } else { fileState = "ok"; await writeFile(); render(); }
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
      if (d) { S = normalize(Object.assign({}, d, { week: S.week, day: S.day, tab: S.tab })); localStorage.setItem(KEY, JSON.stringify(S)); }
      fileState = "ok"; lastWrite = new Date(); if (!d) await writeFile();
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
  function targets() {
    const p = S.profile, w = currentWeight(), h = num(p.height), a = num(p.age), g = num(p.goal);
    if (!w || !h || !a || !g) return null;
    const bmr = 10 * w + 6.25 * h - 5 * a - 161;
    const tdee = bmr * (+p.act || 1.3);
    const kcal = Math.max(1400, Math.round((tdee - (+p.deficit || 0)) / 10) * 10);
    const b = Math.round((+p.prot || 1.7) * g);
    const t = Math.round(kcal * (+p.fatPct || 30) / 100 / 9);
    const s = Math.max(0, Math.round((kcal - b * 4 - t * 9) / 4));
    return { bmr, tdee, kcal, b, s, t, perWeek: (+p.deficit || 0) * 7 / 7700 };
  }
  function nutr(items) {
    const r = { kcal: 0, b: 0, s: 0, t: 0 };
    for (const [n, g] of items) {
      const f = FOOD[n]; if (!f || !g) continue;
      r.kcal += f.kcal * g / 100; r.b += f.b * g / 100; r.s += f.s * g / 100; r.t += f.t * g / 100;
    }
    return r;
  }
  function week(w) { return S.plans[w] || window.WEEKS[w]; }
  function editableWeek(w) {
    if (!S.plans[w]) S.plans[w] = JSON.parse(JSON.stringify(window.WEEKS[w]));
    return S.plans[w];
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
  function planInfo() {
    const ps = S.profile.planStart; if (!ps || !/^\d{4}-\d{2}-\d{2}$/.test(ps)) return null;
    const start = mondayOf(tOf(ps)), n = window.WEEKS.length;
    const since = Math.round((tOf(todayISO()) - start) / DAY_MS);
    return { start, n, since, cycle: since >= 0 ? Math.floor(since / 7 / n) : 0 };
  }
  function dayDate(w, d) { const P = planInfo(); return P ? P.start + ((P.cycle * P.n + w) * 7 + d) * DAY_MS : null; }
  function isToday(w, d) { const t = dayDate(w, d); return t != null && iso(t) === todayISO(); }
  function goToday() {
    const P = planInfo(); if (!P || P.since < 0) return false;
    S.week = Math.floor(P.since / 7) % P.n; S.day = P.since % 7; return true;
  }

  // ---------- Zpět ----------
  const toast = document.createElement("div"); toast.id = "toast"; toast.setAttribute("role", "status"); document.body.appendChild(toast);
  let toastT;
  function withUndo(label, fn) {
    const snap = JSON.stringify({ profile: S.profile, weights: S.weights, plans: S.plans, shop: S.shop });
    fn(); save(); render();
    toast.innerHTML = `<span>${esc(label)}</span><button type="button">Zpět</button>`;
    toast.className = "show";
    toast.querySelector("button").onclick = () => {
      Object.assign(S, JSON.parse(snap)); save(); render();
      toast.className = ""; clearTimeout(toastT);
    };
    clearTimeout(toastT); toastT = setTimeout(() => { toast.className = ""; }, 7000);
  }

  // ---------- vzhled a instalace ----------
  function applyTheme() {
    if (S.theme === "light" || S.theme === "dark") document.documentElement.dataset.theme = S.theme;
    else delete document.documentElement.dataset.theme;
    const b = document.getElementById("themeBtn");
    if (b) b.innerHTML = { auto: "🌗 Vzhled: podle systému", light: "☀️ Vzhled: světlý", dark: "🌙 Vzhled: tmavý" }[S.theme] || "";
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
  function setTab(t) {
    S.tab = t; save(true);
    document.querySelectorAll(".tabs button[data-tab]").forEach(b => b.classList.toggle("active", b.dataset.tab === t));
    render();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tabs button[data-tab]").forEach(b => b.addEventListener("click", () => setTab(b.dataset.tab)));
  const weekSel = $("#weekSel");
  weekSel.addEventListener("change", () => { S.week = +weekSel.value; save(true); render(); });

  function render() {
    if (S.week >= window.WEEKS.length) S.week = 0;
    weekSel.innerHTML = window.WEEKS.map((w, i) => {
      const a = dayDate(i, 0), b = dayDate(i, 6);
      return `<option value="${i}">${esc(w.name)}${a != null ? ` (${fmtDM(a)}–${fmtDM(b)})` : ""}</option>`;
    }).join("");
    weekSel.value = S.week;
    weekSel.style.visibility = (S.tab === "plan" || S.tab === "shop") ? "visible" : "hidden";
    const titles = { plan: "Jídelníček", shop: "Nákupní seznam", weight: "Můj postup", recipes: "Recepty", profile: "Profil a ukládání" };
    $("#title").textContent = titles[S.tab];
    document.body.dataset.tab = S.tab;
    ({ plan: renderPlan, shop: renderShop, weight: renderWeight, recipes: renderRecipes, profile: renderProfile })[S.tab]();
  }

  // ---------- jídelníček ----------
  function macro(label, v, target, unit) {
    return `<div class="macro"><div class="ml">${label}</div><div class="mv">${r0(v)}<span>${target ? " / " + r0(target) : ""} ${unit}</span></div>
      <div class="mbar"><i style="width:${pct(v, target || v || 1)}%"></i></div></div>`;
  }
  function dayStatus(k, T) { if (!T) return ""; const d = k - T.kcal; return Math.abs(d) <= 100 ? "st-ok" : d > 0 ? "st-over" : "st-under"; }
  function renderPlan() {
    const T = targets();
    const wk = week(S.week);
    const P = planInfo();
    let h = `<div class="viewbar">
      <div class="seg" role="tablist"><button data-pv="day" class="${S.planView !== "week" ? "on" : ""}">Den</button><button data-pv="week" class="${S.planView === "week" ? "on" : ""}">Celý týden</button></div>
      ${P && P.since >= 0 ? `<button class="chip" data-today>📅 Dnes</button>` : ""}
      ${S.planView === "week" ? `<button class="chip" data-print>🖨️ Vytisknout</button>` : ""}
    </div>`;
    if (!P) h += `<div class="card notice small"><span>Nastav si v Profilu, kdy začíná Týden 1. Pak uvidíš u dnů data a appka po otevření skočí na dnešek.</span> <button class="btn sec" data-go="profile">Nastavit</button></div>`;
    if (S.planView === "week") { $("#view").innerHTML = h + weekTable(wk, T); return; }

    const day = wk.days[S.day];
    const tot = nutr(day.meals.flatMap(m => m.items));
    h += `<div class="days">` + wk.days.map((d, i) => {
      const k = nutr(d.meals.flatMap(m => m.items)).kcal, dt = dayDate(S.week, i);
      return `<button data-day="${i}" class="${i === S.day ? "active " : ""}${dayStatus(k, T)}${isToday(S.week, i) ? " today" : ""}" title="${esc(d.day)}${dt != null ? " " + fmtDM(dt) : ""}">
        <b><span class="short">${DAY_SHORT[i]}</span><span class="long">${esc(d.day)}</span>${dt != null ? ` <span class="dm">${fmtDM(dt)}</span>` : ""}</b><small><i class="sdot"></i>${r0(k)} kcal</small></button>`;
    }).join("") + `</div>`;

    if (!T) h += `<div class="card notice"><span>Vyplň si v <b>Profilu</b> výšku, věk, váhu a cílovou váhu. Pak ti ukážu, kolik kalorií a bílkovin máš denně jíst.</span> <button class="btn" data-go="profile">Vyplnit profil</button></div>`;

    const diff = T ? tot.kcal - T.kcal : 0, over = T && diff > 100, fit = T && Math.abs(diff) <= 100;
    const dt = dayDate(S.week, S.day);
    h += `<div class="card hero">
      <div class="hero-top">
        <div><div class="eyebrow">${esc(wk.name)} · ${esc(day.day)}${dt != null ? " " + fmtDM(dt) : ""}${isToday(S.week, S.day) ? " · dnes" : ""}</div>
        <div class="big">${r0(tot.kcal)}<span>${T ? " / " + r0(T.kcal) : ""} kcal</span></div></div>
        ${T ? `<div class="pill ${fit ? "ok" : over ? "bad" : "mid"}">${fit ? "✓ Den sedí" : over ? `+${r0(diff)} kcal` : `−${r0(-diff)} kcal`}</div>` : ""}
      </div>
      ${T ? `<div class="bar${over ? " over" : ""}"><i style="width:${pct(tot.kcal, T.kcal)}%"></i></div>` : ""}
      <div class="macros">${macro("Bílkoviny", tot.b, T && T.b, "g")}${macro("Sacharidy", tot.s, T && T.s, "g")}${macro("Tuky", tot.t, T && T.t, "g")}</div>
      ${T && !fit ? `<div class="small muted" style="margin-top:8px">${over ? "Jsi nad cílem, uber trochu gramy." : "Jsi pod cílem, můžeš něco přidat."}</div>` : ""}
    </div><div class="meals">`;

    day.meals.forEach((m, mi) => {
      const n = nutr(m.items);
      h += `<div class="card meal">
        <div class="meal-h"><span class="tag">${esc(m.meal)}</span><span class="kc">${r0(n.kcal)} kcal · ${r0(n.b)} g bílk.</span></div>
        <div class="dish">${esc(m.dish)}</div>
        ${m.note ? `<div class="note">💡 ${esc(m.note)}</div>` : ""}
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
        <div class="meal-f">
          <button class="chip${m.husband ? " on" : ""}" data-hus="${mi}">${m.husband ? "✓ " : ""}Manžel jí taky</button>
          <button class="chip" data-add="${mi}">+ potravina</button>
          <button class="chip" data-recipe="${mi}">📖 Postup</button>
        </div>
      </div>`;
    });
    h += `</div><div class="small muted center" style="margin:4px 0 14px">Gramy jsou tvoje porce: maso syrové, rýže a těstoviny suché, ovoce bez slupky.</div>`;
    if (S.plans[S.week]) h += `<button class="btn sec wide" data-reset>Vrátit ${esc(wk.name.toLowerCase())} do původní podoby</button>`;
    $("#view").innerHTML = h;    const box = $(".days"), ad = box && box.querySelector(".active");
    if (ad) box.scrollLeft = ad.offsetLeft - box.offsetLeft - (box.clientWidth - ad.offsetWidth) / 2;
  }
  function weekTable(wk, T) {
    const slots = wk.days[0].meals.map(m => m.meal);
    const a = dayDate(S.week, 0), b = dayDate(S.week, 6);
    let h = `<div class="card wt-card"><div class="print-only print-head"><b>${esc(wk.name)}</b>${a != null ? ` · ${fmtDM(a)}–${fmtDM(b)}` : ""}${T ? ` · cíl ${r0(T.kcal)} kcal, ${T.b} g bílkovin` : ""}</div>
      <div class="wt-scroll"><table class="weektable"><thead><tr><th></th>` +
      wk.days.map((d, i) => { const dt = dayDate(S.week, i); return `<th class="${isToday(S.week, i) ? "today" : ""}">${esc(d.day)}${dt != null ? `<br><small>${fmtDM(dt)}</small>` : ""}</th>`; }).join("") +
      `</tr></thead><tbody>` +
      slots.map((s, mi) => `<tr><th>${esc(s)}</th>` + wk.days.map((d, di) => {
        const m = d.meals[mi]; if (!m) return "<td></td>";
        const n = nutr(m.items);
        return `<td><button class="cellbtn" data-cell="${di}"><span class="wd">${esc(m.dish)}</span><small>${r0(n.kcal)} kcal${m.husband ? " · 👫" : ""}</small>
          <span class="pitems">${m.items.filter(i => i[0] && i[1]).map(([fn, g]) => `${esc(fn.replace(/ \(.*\)$/, ""))} ${r0(g)} g`).join("<br>")}</span></button></td>`;
      }).join("") + `</tr>`).join("") +
      `<tr class="tot"><th>Celkem</th>` + wk.days.map(d => {
        const n = nutr(d.meals.flatMap(m => m.items));
        return `<td class="${dayStatus(n.kcal, T)}"><b>${r0(n.kcal)} kcal</b><br><small>${r0(n.b)} g bílk.</small></td>`;
      }).join("") + `</tr></tbody></table></div>
      <div class="small muted no-print" style="margin-top:8px">Klikni na jídlo a otevře se den s gramy. 👫 = vaříš i pro manžela. Při tisku se ke každému jídlu vypíšou gramy.</div></div>`;
    return h;
  }

  $("#view").addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.go) return setTab(t.dataset.go);
    if (t.dataset.pv) { S.planView = t.dataset.pv; save(true); return render(); }
    if (t.dataset.today != null) { goToday(); S.planView = "day"; save(true); return render(); }
    if (t.dataset.print != null) return window.print();
    if (t.dataset.cell != null) { S.day = +t.dataset.cell; S.planView = "day"; save(true); render(); return window.scrollTo(0, 0); }
    if (t.dataset.day != null) { S.day = +t.dataset.day; save(true); return render(); }
    if (t.dataset.step) {
      const [mi, ii, d] = t.dataset.step.split(".").map(Number);
      const it = editableWeek(S.week).days[S.day].meals[mi].items[ii];
      it[1] = Math.max(0, (+it[1] || 0) + d); save(); return render();
    }
    if (t.dataset.hus != null) { const m = editableWeek(S.week).days[S.day].meals[+t.dataset.hus]; m.husband = !m.husband; save(); return render(); }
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
    if (t.dataset.recipe != null) { const m = week(S.week).days[S.day].meals[+t.dataset.recipe]; return showRecipe(m.dish, m); }
    if (t.dataset.reset != null) { const w = S.week; return withUndo(`${week(w).name} vrácen do původní podoby`, () => { delete S.plans[w]; }); }
    if (t.dataset.openrec != null) return showRecipe(t.dataset.openrec);
    if (t.dataset.wdel != null) { const dd = t.dataset.wdel; return withUndo(`Smazáno vážení z ${fmtDate(dd)}`, () => { S.weights = S.weights.filter(w => w.date !== dd); }); }
    if (t.dataset.shopreset != null) { const w = S.week; return withUndo("Odškrtnuto vše", () => { delete S.shop[w]; }); }
    if (t.dataset.theme) { S.theme = t.dataset.theme; save(true); applyTheme(); return renderApp(); }
    if (t.dataset.install != null) return doInstall();
    if (t.dataset.export != null) return exportData();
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
    if (t.dataset.shop) { S.shop[S.week] = S.shop[S.week] || {}; S.shop[S.week][t.dataset.shop] = t.checked; save(); t.closest(".shop-item").classList.toggle("done", t.checked); return; }
    if (t.dataset.p) { S.profile[t.dataset.p] = t.value; if (t.dataset.p === "planStart") { goToday(); save(); return render(); } save(); return renderProfileTargets(); }
    if (t.id === "importFile") return importData(t.files[0]);
  });

  // ---------- recepty ----------
  const recCat = m => m.startsWith("Svačina") ? "Svačina" : m === "Snídaně" ? "Snídaně" : "Oběd / večeře";
  const CATALOG = (() => {
    const map = new Map();
    (window.MORE_RECIPES || []).forEach(r => map.set(r.dish, Object.assign({}, r, { isNew: true, where: new Set() })));
    window.WEEKS.forEach((w, wi) => w.days.forEach(d => d.meals.forEach(m => {
      let e = map.get(m.dish);
      if (!e) map.set(m.dish, e = { dish: m.dish, meal: recCat(m.meal), items: m.items, steps: window.RECIPES[m.dish], isNew: false, where: new Set() });
      e.where.add(`T${wi + 1} ${d.day.slice(0, 2)}`);
    })));
    return [...map.values()].sort((a, b) => a.dish.localeCompare(b.dish, "cs"));
  })();
  const CAT_BY_DISH = new Map(CATALOG.map(e => [e.dish, e]));
  let recFilter = "Vše", recQuery = "";
  function showRecipe(dish, meal) {
    const entry = CAT_BY_DISH.get(dish);
    const steps = (entry && entry.steps) || window.RECIPES[dish];
    const fromCatalog = !meal;
    if (!meal && entry) meal = { items: entry.items, husband: entry.meal === "Oběd / večeře" };
    let h = `<h2>${esc(dish)}</h2>`;
    if (meal) {
      const n = nutr(meal.items);
      h += `<div class="small muted" style="margin:-6px 0 8px">Moje porce: <b>${r0(n.kcal)} kcal</b> · bílkoviny ${r0(n.b)} g · sacharidy ${r0(n.s)} g · tuky ${r0(n.t)} g</div>`;
    }
    if (meal) {
      const k = +S.profile.husband || 1.5;
      h += `<table class="items"><tr><td class="muted small">Surovina</td><td class="k">já</td>${meal.husband ? '<td class="k">manžel</td><td class="k">celkem</td>' : ""}</tr>` +
        meal.items.filter(i => i[0]).map(([n, g]) => `<tr><td>${esc(n)}</td><td class="k">${r0(g)} g</td>${meal.husband ? `<td class="k">${r0(g * k)} g</td><td class="k"><b>${r0(g * (1 + k))} g</b></td>` : ""}</tr>`).join("") +
        `</table>`;
    }
    h += steps ? `<ol class="steps">${steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : `<p class="muted">Bez vaření, stačí připravit a sníst.</p>`;
    if (fromCatalog && entry) {
      const wk = week(S.week), slots = wk.days[0].meals.map(m => m.meal);
      const defSlot = entry.meal === "Snídaně" ? 0 : entry.meal === "Svačina" ? 1 : 2;
      h += `<div class="insert"><h3>Dát do jídelníčku</h3>
        <div class="row">
          <select class="inp" id="insDay" aria-label="Den">${wk.days.map((d, i) => `<option value="${i}"${i === S.day ? " selected" : ""}>${esc(d.day)}</option>`).join("")}</select>
          <select class="inp" id="insMeal" aria-label="Jídlo">${slots.map((s, i) => `<option value="${i}"${i === defSlot ? " selected" : ""}>${esc(s)}</option>`).join("")}</select>
          <button class="btn" type="button" id="insGo" data-dish="${esc(dish)}">Vložit</button>
        </div>
        <div class="small muted">Nahradí jídlo v ${esc(wk.name.toLowerCase())}. Nákupní seznam se sám přepočítá. Původní jídelníček jde vrátit tlačítkem dole na stránce Jídelníček.</div></div>`;
    }
    $("#modalBody").innerHTML = h;
    $("#modal").showModal();
  }
  $("#modal").addEventListener("click", e => {
    const b = e.target.closest("#insGo"); if (!b) return;
    const entry = CAT_BY_DISH.get(b.dataset.dish), d = +$("#insDay").value, mi = +$("#insMeal").value;
    $("#modal").close();
    S.day = d; S.planView = "day"; S.tab = "plan";
    document.querySelectorAll(".tabs button[data-tab]").forEach(x => x.classList.toggle("active", x.dataset.tab === "plan"));
    withUndo(`Vloženo: ${entry.dish}`, () => {
      const m = editableWeek(S.week).days[d].meals[mi];
      m.dish = entry.dish; m.items = JSON.parse(JSON.stringify(entry.items)); m.note = "";
      m.husband = /Oběd|Večeře/.test(m.meal);
    });
    window.scrollTo(0, 0);
  });
  function renderRecipes() {
    const cats = ["Vše", "Snídaně", "Svačina", "Oběd / večeře", "Nové"];
    $("#view").innerHTML = `<input class="inp search" id="rsearch" placeholder="Hledat recept… (např. kuřecí, toast, těstoviny)" value="${esc(recQuery)}">
      <div class="filters">${cats.map(c => `<button class="chip${c === recFilter ? " on" : ""}" data-rf="${c}">${c === "Nové" ? "✨ Nové" : c}</button>`).join("")}</div>
      <div id="rcount" class="small muted"></div>
      <div id="rlist" class="reclist"></div>`;
    const draw = () => {
      const q = recQuery.toLowerCase();
      const list = CATALOG.filter(e => (recFilter === "Vše" || (recFilter === "Nové" ? e.isNew : e.meal === recFilter)) &&
        (e.dish.toLowerCase().includes(q) || e.items.some(([n]) => n.toLowerCase().includes(q))));
      $("#rcount").textContent = `${list.length} ${list.length === 1 ? "recept" : list.length >= 2 && list.length <= 4 ? "recepty" : "receptů"}`;
      $("#rlist").innerHTML = list.map(e => {
        const n = nutr(e.items);
        return `<button class="card rec" data-openrec="${esc(e.dish)}">
          <div class="rec-top"><span class="tag">${esc(e.meal)}</span>${e.isNew ? `<span class="new">nové</span>` : ""}<span class="kc">${r0(n.kcal)} kcal · ${r0(n.b)} g bílk.</span></div>
          <h3>${esc(e.dish)}</h3><div class="muted">${e.where.size ? "V jídelníčku: " + [...e.where].join(" · ") : "Zatím není v jídelníčku"}</div></button>`;
      }).join("") || `<div class="empty muted">Nic nenalezeno.</div>`;
    };
    $("#rsearch").addEventListener("input", e => { recQuery = e.target.value; draw(); });
    $("#view").querySelectorAll("[data-rf]").forEach(b => b.addEventListener("click", () => {
      recFilter = b.dataset.rf;
      $("#view").querySelectorAll("[data-rf]").forEach(x => x.classList.toggle("on", x === b));
      draw();
    }));
    draw();
  }

  // ---------- nákup ----------
  function shoppingList(wi) {
    const k = +S.profile.husband || 0, agg = {};
    for (const d of week(wi).days) for (const m of d.meals) for (const [n, g] of m.items) {
      if (!FOOD[n] || !g) continue;
      const a = agg[n] = agg[n] || { me: 0, hus: 0 };
      a.me += g; if (m.husband) a.hus += g * k;
    }
    return agg;
  }
  function renderShop() {
    const agg = shoppingList(S.week), checked = S.shop[S.week] || {};
    const byDep = {};
    Object.keys(agg).forEach(n => (byDep[FOOD[n].dep] = byDep[FOOD[n].dep] || []).push(n));
    const total = Object.keys(agg).length, done = Object.keys(agg).filter(n => checked[n]).length;
    let h = `<div class="card hero"><div class="hero-top"><div><div class="eyebrow">${esc(week(S.week).name)} · pro tebe i manžela</div>
      <div class="big">${done}<span> / ${total} v košíku</span></div></div>
      <button class="btn sec" data-shopreset>Odškrtnout vše</button></div>
      <div class="bar"><i style="width:${pct(done, total)}%"></i></div></div><div class="shop">`;
    for (const d of DEP_ORDER) {
      if (!byDep[d]) continue;
      h += `<div class="card shop-card"><div class="shop-dep">${esc(d)}</div>`;
      byDep[d].sort((a, b) => a.localeCompare(b, "cs")).forEach(n => {
        const f = FOOD[n], a = agg[n], g = a.me + a.hus;
        const packs = Math.ceil(g / f.pack - 1e-9);
        const qty = f.pc ? `cca ${Math.ceil(g / f.pc - 1e-9)} ks` : `${packs}× ${esc(f.packDesc)}`;
        h += `<label class="shop-item${checked[n] ? " done" : ""}">
          <input type="checkbox" data-shop="${esc(n)}"${checked[n] ? " checked" : ""}>
          <span class="n">${esc(n)}<br><span class="small muted">${grams(g)}${a.hus ? ` (já ${grams(a.me)} + manžel ${grams(a.hus)})` : ""}</span></span>
          <span class="q"><b>${qty}</b></span></label>`;
      });
      h += `</div>`;
    }
    h += `</div><p class="small muted">Množství je na celý týden. Balení je zaokrouhlené nahoru, něco ti zbyde na další týden.</p>`;
    $("#view").innerHTML = h;
  }

  // ---------- váha a postup ----------
  function progress(ws, goal) {
    const first = ws[0], last = ws[ws.length - 1], start = first.kg;
    const days = (tOf(last.date) - tOf(first.date)) / DAY_MS;
    const T = targets();
    const pace = days >= 7 && start > last.kg ? (start - last.kg) / days * 7 : null; // kg/týden
    const planPace = T ? T.perWeek : null;
    const usePace = pace || planPace;
    // změna za poslední měsíc: poslední vážení starší než 28 dní, jinak první
    const cut = tOf(last.date) - 28 * DAY_MS;
    let base = first; for (const w of ws) if (tOf(w.date) <= cut) base = w;
    const monthDays = Math.round((tOf(last.date) - tOf(base.date)) / DAY_MS);
    // mezicíle po 10 kg od cíle nahoru
    const ms = [];
    if (goal && goal < start) for (let m = goal; m < start; m += 10) ms.unshift(m);
    const items = ms.map(m => {
      const hit = ws.find(w => w.kg <= m);
      const eta = !hit && usePace ? tOf(last.date) + (last.kg - m) / usePace * 7 * DAY_MS : null;
      return { m, hit, eta };
    });
    const next = items.find(i => !i.hit);
    // plán: od prvního vážení tempem z profilu
    const planNow = planPace ? start - planPace * days / 7 : null;
    return { first, last, start, pace, planPace, usePace, base, monthDays, items, next, planNow };
  }
  function renderWeight() {
    const ws = sortedWeights(), goal = num(S.profile.goal), hgt = num(S.profile.height);
    const form = `<div class="card"><h2>Zapsat vážení</h2>
      <form id="wform" class="row">
        <input class="inp" type="date" id="wdate" value="${todayISO()}" max="${todayISO()}" required style="width:auto;text-align:left">
        <input class="inp" type="number" id="wkg" step="0.1" min="30" max="300" placeholder="kg" required inputmode="decimal" style="width:96px">
        <button class="btn">Uložit</button>
      </form>
      <div class="small muted" style="margin-top:8px">Važ se jednou týdně, ve stejný den ráno nalačno.</div></div>`;
    const fileHint = fileState !== "ok" ? `<div class="card notice">${fileState === "permission"
      ? `<span>Tvůj soubor s daty je potřeba znovu připojit.</span> <button class="btn" data-file="grant">Připojit soubor</button>`
      : fileState === "unsupported" ? `Tenhle prohlížeč ukládá jen u sebe. Pro ukládání do souboru otevři appku v Chromu nebo Edge na počítači.`
      : `<span>Vážení je zatím uložené jen v prohlížeči. Nastav si ukládání do souboru, ať o postup nepřijdeš.</span> <button class="btn" data-go="profile">Nastavit</button>`}</div>` : "";
    let html;
    if (!ws.length) {
      html = fileHint + form + `<div class="card empty muted">Zatím žádné vážení. Zapiš první, to bude tvůj start.</div>`;
    } else {
      const P = progress(ws, goal), lost = P.start - P.last.kg, monthLost = P.base.kg - P.last.kg;
      const toGoal = goal ? Math.max(0, P.last.kg - goal) : null;
      const stat = (v, l, cls) => `<div class="stat"><div class="v ${cls || ""}">${v}</div><div class="l">${l}</div></div>`;
      const sign = x => (x > 0 ? "−" : x < 0 ? "+" : "±") + r1(Math.abs(x));
      let left = fileHint + `<div class="card stats">
          ${stat(r1(P.last.kg), "kg teď")}
          ${stat(sign(lost), "kg celkem", lost > 0 ? "good" : "")}
          ${stat(P.monthDays ? sign(monthLost) : "–", P.monthDays ? `za posledních ${P.monthDays} dní` : "za poslední měsíc", monthLost > 0 ? "good" : "")}
          ${stat(toGoal != null ? r1(toGoal) : "–", "kg do cíle")}
        </div>`;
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
      const right = (ws.length >= 2 ? `<div class="card"><h2>Vývoj váhy</h2><div class="chart" id="chart"></div>
          <div class="legend small muted"><span><i class="lg-line"></i>moje váha</span>${P.planPace ? `<span><i class="lg-dash"></i>plán</span>` : ""}${goal ? `<span><i class="lg-goal"></i>další mezicíl</span>` : ""}</div></div>` : "") +
        `<div class="card"><h2>Záznamy</h2><table class="wlist">` +
        ws.slice().reverse().map((w, i, arr) => {
          const prev = arr[i + 1], diff = prev ? w.kg - prev.kg : null;
          return `<tr><td>${fmtDate(w.date)}</td><td><b>${r1(w.kg)} kg</b></td>
            <td class="${diff > 0 ? "pos" : diff < 0 ? "neg" : ""}">${diff == null ? "start" : (diff > 0 ? "+" : diff < 0 ? "−" : "±") + r1(Math.abs(diff))}</td>
            <td><button class="icon-btn" data-wdel="${w.date}" aria-label="Smazat">✕</button></td></tr>`;
        }).join("") + `</table></div>`;
      html = `<div class="cols"><div>${form}${left}</div><div>${right}</div></div>`;
    }
    $("#view").innerHTML = html;
    $("#wform").addEventListener("submit", e => {
      e.preventDefault();
      const date = $("#wdate").value, kg = parseFloat($("#wkg").value.replace(",", "."));
      if (!date || !kg) return;
      S.weights = S.weights.filter(w => w.date !== date).concat({ date, kg });
      save(); render();
    });
    if (ws.length >= 2) drawChart(ws, goal);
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

  // ---------- profil ----------
  function renderProfile() {
    const p = S.profile;
    const f = (k, label, attrs, hint) => `<label for="p_${k}">${label}</label><input id="p_${k}" data-p="${k}" type="number" value="${esc(p[k])}" ${attrs}>${hint ? `<div class="hint">${hint}</div>` : ""}`;
    $("#view").innerHTML = `<div class="cols"><div>
      <div class="card" id="storage"></div>
      <div class="card" id="appcard"></div>
      <div class="card"><h2>Moje denní cíle</h2><div id="tg"></div></div>
      </div><div>
      <div class="card"><h2>Moje údaje</h2><div class="form">
        ${f("height", "Výška (cm)", 'min="120" max="230" inputmode="numeric"')}
        ${f("age", "Věk", 'min="15" max="100" inputmode="numeric"')}
        <label for="p_planStart">Týden 1 začíná</label><input id="p_planStart" data-p="planStart" type="date" value="${esc(p.planStart || "")}" style="width:auto">
        <div class="hint">Pondělí, kdy jsi začala podle jídelníčku. Týdny se pak opakují 1, 2, 3, 1, 2, 3…</div>
        ${f("weight", "Startovní váha (kg)", 'step="0.1" inputmode="decimal"', "Po prvním vážení se cíle počítají z posledního zápisu.")}
        ${f("goal", "Cílová váha (kg)", 'step="0.1" inputmode="decimal"')}
        <label for="p_act">Pohyb</label><select id="p_act" data-p="act">
          ${[[1.2, "Sedavě, bez cvičení"], [1.3, "Sedavá práce + 2× týdně cvičení"], [1.4, "3–4× týdně cvičení"], [1.55, "Aktivní práce / 5× týdně"]]
            .map(([v, l]) => `<option value="${v}"${+p.act === v ? " selected" : ""}>${l}</option>`).join("")}</select>
        ${f("deficit", "Denní deficit (kcal)", 'step="50" min="0" max="1000"', "600 kcal ≈ 0,55 kg za týden. Víc než 750 se nedoporučuje.")}
        ${f("prot", "Bílkoviny (g na kg cíle)", 'step="0.1" min="1" max="2.5"')}
        ${f("fatPct", "Tuky (% kalorií)", 'step="1" min="20" max="40"')}
        ${f("husband", "Porce manžela (× moje)", 'step="0.1" min="0" max="3"', "Podle toho se počítá nákup. 0 = vařím jen pro sebe.")}
      </div></div></div></div>`;
    renderStorage();
    renderApp();
    renderProfileTargets();
  }
  function renderApp() {
    const el = $("#appcard"); if (!el) return;
    const th = [["auto", "🌗 Podle systému"], ["light", "☀️ Světlý"], ["dark", "🌙 Tmavý"]];
    el.innerHTML = `<h2>Vzhled a aplikace</h2>
      <div class="row">${th.map(([k, l]) => `<button class="chip${S.theme === k ? " on" : ""}" data-theme="${k}">${l}</button>`).join("")}</div>
      <div style="margin-top:14px">${standalone() ? `<div class="okline">✓ Appka je nainstalovaná jako program.</div>`
        : installEvt ? `<button class="btn" data-install>💻 Nainstalovat do počítače</button><p class="small muted">Otevře se ve vlastním okně z plochy nebo Startu, jako normální program. Funguje i bez internetu.</p>`
        : `<p class="small muted">Instalace jako program: v Chromu nebo Edge klikni vpravo nahoře na ⋮ (nebo …) → <b>Nainstalovat stránku jako aplikaci</b> / <b>Aplikace → Nainstalovat</b>.</p>`}</div>`;
  }
  function renderStorage() {
    const el = $("#storage"); if (!el) return;
    const name = fileHandle ? `<b>${esc(fileHandle.name)}</b>` : "";
    let body;
    if (fileState === "unsupported") {
      body = `<p>Tenhle prohlížeč neumí ukládat do souboru, data jsou uložená jen v něm. Pro ukládání do souboru otevři appku v <b>Chromu</b> nebo <b>Edge</b> na počítači.</p>`;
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
        <p>Data jsou teď jen v prohlížeči. Když ho vyčistíš, můžou zmizet. Ulož si je do souboru v počítači, třeba do složky <b>Fitness jídelníček</b>. Každé vážení i úprava se pak do něj uloží samy.</p>
        <div class="row"><button class="btn" data-file="create">Vytvořit soubor s daty</button><button class="btn sec" data-file="open">Otevřít existující soubor</button></div>`;
    }
    el.innerHTML = `<h2>Kde jsou moje data</h2>${body}
      <details class="small"><summary>Záloha a přenos do jiného zařízení</summary>
        <p class="muted">Stáhne se soubor se vším (profil, vážení, úpravy). Nahráním ho dostaneš třeba do telefonu.</p>
        <div class="row"><button class="btn sec" data-export>Stáhnout zálohu</button>
        <label class="btn sec">Nahrát zálohu<input type="file" id="importFile" accept="application/json" hidden></label></div></details>`;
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
      <p class="small muted">Klidový výdej ${r0(T.bmr)} kcal, celkový výdej ${r0(T.tdee)} kcal. Tempo ${r1(T.perWeek)} kg za týden${left > 0 ? `, do cíle zbývá ${r1(left)} kg (asi ${Math.ceil(left / T.perWeek)} týdnů)` : ""}.</p>`;
  }
  function exportData() {
    const blob = new Blob([JSON.stringify(fileData(), null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `jidelnicek-zaloha-${todayISO()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function importData(file) {
    if (!file) return;
    file.text().then(t => {
      const d = JSON.parse(t);
      if (!d || typeof d !== "object" || !d.profile) throw new Error();
      if (!confirm("Nahrát zálohu? Přepíše současná data.")) return;
      S = normalize(Object.assign({}, d, { week: S.week, day: S.day, tab: S.tab }));
      save(); render();
    }).catch(() => alert("Tohle není platná záloha."));
  }

  // ---------- start ----------
  document.querySelectorAll(".tabs button[data-tab]").forEach(b => b.classList.toggle("active", b.dataset.tab === S.tab));
  applyTheme();
  if (goToday()) save(true);
  updateChip();
  render();
  initFile();
  $("#view").addEventListener("focusin", e => { if (e.target.matches("input.food, .gin input")) e.target.select(); });
  const tb = document.getElementById("themeBtn");
  if (tb) tb.addEventListener("click", () => { S.theme = { auto: "light", light: "dark", dark: "auto" }[S.theme] || "auto"; save(true); applyTheme(); renderApp(); });
  const ib = document.getElementById("installBtn"); if (ib) ib.addEventListener("click", doInstall);
  let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (S.tab === "weight") render(); }, 200); });
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
