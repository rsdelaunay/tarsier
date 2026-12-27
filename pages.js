"use strict";
// The pages and cards that came from the PC in December 2026: Today, Most Wanted, Calendar, More, the line beside the ticker,
// what is growing inside the revenue, one-offs in the EPS, and the projection you fill in with three things.
// index.html holds the rest (its helpers are used here) and calls these when it draws a page.

// ---------- small pieces ----------------------------------------------------------------------------------------------------
const pcs = (x, d = 0) => x == null ? "—" : (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(d) + "%";      // −4%, +12%
const grow = x => x == null ? "—" : x >= 900 ? (x / 100 + 1).toFixed(0) + "×" : pcs(x);                              // 11× says more than +1080%
const isoToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const dayUTC = iso => new Date(iso + "T00:00:00Z");
const dayShort = iso => dayUTC(iso).toLocaleDateString("en-GB", {weekday: "short", day: "numeric", month: "short", timeZone: "UTC"});
const daysTo = iso => Math.round((dayUTC(iso) - dayUTC(isoToday())) / 864e5);
const inDays = n => n == 0 ? "today" : n == 1 ? "tomorrow" : `in ${n} days`;
const upd = (act, busy, text) => `<button class="upd" ${busy ? "disabled" : ""} onclick="${act}">${busy ? "Working…" : "↻ " + (text || "Update")}</button>`;
const lockNote = what => PRIV ? `<div class="card lock"><b>${what}</b><p class="small" style="margin:4px 0 0">Comes with the next Sync of the PC.</p></div>` : `<div class="card lock"><b>🔒 ${what}</b><p class="small" style="margin:4px 0 0">${LS.get("tarsier.pass", "") ? esc(privMsg || "Unlocking…")
  : `Type the same passphrase as on the PC, once: <a href="#/settings">Settings ›</a>`}</p></div>`;
const wantPriv = () => { if (LS.get("tarsier.pass", "") && !PRIV && !privBusy && !privMsg) setTimeout(() => loadPrivate(false), 0); };
let SYNCBUSY = false;
async function syncAgain() {            // the newest Sync of the PC, without closing the app
  if (SYNCBUSY) return;
  SYNCBUSY = true; route();
  try { const r = await fetch("data.json?" + Date.now(), {cache: "no-store"}); if (r.ok) D = await r.json(); } catch (e) {}
  WT = null; WTMSG = ""; privMsg = "";
  await loadPrivate(true); SYNCBUSY = false; route();
}
const syncLine = () => `<div class="updl">${upd("syncAgain()", SYNCBUSY)}<span class="tiny muted">Updated ${esc((D || {}).generated || "—")}<br>Next: when the PC syncs</span></div>`;
function pageHead(title, sub) {
  return `<div class="phead"><div><div class="pt1">${title}</div>${sub ? `<div class="tiny muted">${sub}</div>` : ""}<div class="tiny muted">Updated ${esc((D || {}).generated || "—")} · Next: when the PC syncs</div></div>${upd("syncAgain()", SYNCBUSY)}</div>`;
}

// the share you trade: its price and fair value are shown in its own currency (TSM in US$, not NT$)
function tv(c, x) {
  if (x == null) return "—";
  const T = c && c.traded, v = (c && c.valuation) || {};
  if (T && T.k && T.k != 1) return T.cur + (x * T.k).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2});
  return (v.sym || "$") + x.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

// ---------- the line beside the ticker, on every company page ------------------------------------------------------------------
const PRC = {High: ["#1E7B34", "#fff"], Medium: ["#D9A320", "#fff"], Low: ["#B3261E", "#fff"]};
function heldHere(t) { return heldSet().has(t); }
function zoneSay(k, held) {             // zones.say on the PC: with none held there is nothing to trim, only nothing to buy
  const zs = ((D.portfolio || {}).build || {}).zones || {}, z = zs[k];
  if (!z) return null;
  const buy = (((D.portfolio || {}).build || {}).buy || []).includes(k);
  if (buy || held) return [z.label, z.meaning];
  return k == "hold" ? ["Don't buy yet", "Above the fair value, or no fair value yet: no new money this month."] : ["Don't buy", "Well over the fair value: nothing to buy this month."];
}
function zoneOf(t) {
  const P = D.portfolio || {}, e = ENT[t] && ENT[t].zone;
  if (e) return e.zone;
  const mine = Object.keys(P.zones || {}).find(x => x == t || (P.aliases || {})[x] == t);
  if (mine) return P.zones[mine].zone;
  const w = ((PRIV && PRIV.watch) || []).find(x => x.t == t);
  return w ? w.zone : null;
}
function stripHtml(c) {
  const t = c.ticker, v = PRES[t] || c.valuation, F = c.fundamentals, q = c.latest, T = c.traded, out = [];
  const chip = (k, val, note, bg, tab, ink) => out.push(`<button class="sc" onclick="cTab('${t}','${tab}')"><span class="k">${k}</span><span class="v" style="background:${bg};color:${ink || "#fff"}">${val}</span>${note ? `<span class="n">${note}</span>` : ""}</button>`);
  if ((c.disagree || []).length) chip("Numbers", "⚠ check", "", "#F5C518", "proj", "#3D3300");
  if (F && F.grade && F.grade.grade) chip("Stock", esc(F.grade.grade), F.grade.score == null ? "" : F.grade.score, gcol(F.grade.grade), "fund");
  if (q.grade) chip("Earnings", esc(q.grade), esc(shortQ(q.label)), gcol(q.grade), "grade");
  if (v && v.fair_value > 0) {
    const split = v.upside != null && v.dcf_upside != null && v.upside * v.dcf_upside < 0 && Math.abs(v.upside - v.dcf_upside) > 20;
    chip("Fair value", tv(c, v.fair_value), v.upside == null ? "" : `<b class="${v.upside >= 0 ? "up" : "down"}">${pcs(v.upside)}</b>${split ? " ⚠" : ""}`, "#EEF2F7", "proj", "var(--ink)");
  }
  const zk = zoneOf(t), zs = (((D.portfolio || {}).build || {}).zones || {})[zk], say = zk && zoneSay(zk, heldHere(t));
  if (say && zs) chip("This month", esc(say[0]), "", zk == "hold" ? "#EEF2F7" : zs.colour, "entry", zk == "hold" ? "var(--ink)" : zs.ink);
  if (v && v.predict) chip("Predictability", v.predict.level, "", PRC[v.predict.level][0], "proj", PRC[v.predict.level][1]);
  const price = T ? `<b>${esc(T.text)}</b> · ${esc(T.symbol)} on ${esc(T.exchange)} · ${esc(T.when)}` : v && v.price ? `<b>${tv(c, v.price)}</b>${v.price_source ? " · " + esc(v.price_source) : ""}` : "";
  return `${price ? `<div class="tiny muted" style="margin-top:8px">${price}${T && T.lines.length ? " " + tipPts("tr-" + t, T.lines) : ""}</div>` : ""}
    <div class="strip">${out.join("")}</div>
    ${(c.disagree || []).length ? `<div class="warn" style="margin:8px 0 0;padding:8px 10px"><div class="wh" style="font-size:12.5px">${SIGN} These do not agree: do not trust them yet</div><ul>${c.disagree.map(x => `<li><i></i><span>${esc(x)}</span></li>`).join("")}</ul></div>` : ""}`;
}

// ---------- More ----------------------------------------------------------------------------------------------------------------
const MOREP = [["wanted", "Most Wanted", "The S&amp;P 500, graded", '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>'],
  ["compare", "Compare", "Side by side", '<path d="M5 20V9M12 20V4M19 20v-8"/>'], ["macro", "Macro", "Rates, inflation, sectors", '<path d="M3 17l5-5 4 3 7-8"/><path d="M15 7h4v4"/>'],
  ["markets", "Markets", "Cycle, mood, breadth", '<path d="M4 20V10M9 20V6M14 20v-8M19 20V4"/><path d="M3 20h18"/>'],
  ["news", "News", "Headlines", '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>'], ["method", "Method", "How it works", '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'],
  ["settings", "Settings", "Passphrase, keys", '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>']];
function morePage() {
  return `<div class="more">${MOREP.map(([k, l, s, p]) => `<a href="#/${k}"><svg viewBox="0 0 24 24">${p}</svg><b>${l}</b><span>${s}</span></a>`).join("")}</div>`;
}

// ---------- Today -----------------------------------------------------------------------------------------------------------------
function marketNow() {                  // New York's clock against the days it is closed
  const now = new Date(), p = {};
  new Intl.DateTimeFormat("en-CA", {timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false}).formatToParts(now).forEach(x => p[x.type] = x.value);
  const day = `${p.year}-${p.month}-${p.day}`, hm = (+p.hour % 24) * 60 + +p.minute, ev = (D.calendar || []).filter(x => x.kind == "closed" && x.date == day)[0];
  if (ev && ev.when == "closed") return ["closed", `US market closed today · ${ev.name}`];
  if (p.weekday == "Sat" || p.weekday == "Sun") return ["closed", "US market closed · weekend"];
  const end = ev ? 13 * 60 : 16 * 60;
  return hm < 570 ? ["wait", "US market opens at 9:30 New York"] : hm < end ? ["open", "US market open" + (ev ? " · closes 1 pm New York" : "")] : ["closed", "US market closed for the day"];
}
const PAGELINK = {portfolio: "#/portfolio", markets: "#/markets", macro: "#/macro", calendar: "#/calendar", news: "#/news", wanted: "#/wanted"};
const goTo = x => x.page == "company" && x.t ? `#/c/${x.t}/${x.tab || "fund"}` : PAGELINK[x.page] || (x.t ? `#/c/${x.t}` : "#/portfolio");
let TOPEN = null;
function coLogo(t, role) {
  const l = PRIV && PRIV.logos && PRIV.logos[t];
  return `<span class="co-l ${role == "watchlist" || role == "watch" ? "w" : role == "macro" ? "m" : ""}">${l ? `<img src="${l}" alt="">` : ""}${esc(t)}</span>`;
}
function todayPage() {
  if (!D) return `<div class="empty">No data yet.<br>Press Sync with phone in Tarsier on your PC.</div>`;
  wantPriv();
  const T = PRIV && PRIV.today, [mk, mt] = marketNow(), pub = D.today || {};
  let h = pageHead(new Date().toLocaleDateString("en-GB", {weekday: "long", day: "numeric", month: "long"}), `<span class="mkp ${mk}">${esc(mt)}</span>`);
  if (T) {
    const L = (T.todo || []);
    h += `<div class="card"><div class="h">What needs you <span class="cnt">${L.length}</span></div>${L.length ? L.map((x, i) => `<div class="td">
        <span class="no">${i + 1}</span><div class="tx"><div>${x.t ? `<b>${esc(x.t)}</b> ` : ""}<span class="tag" style="background:${x.col};color:${x.ink}">${esc(x.tag)}</span></div>
        <div class="small">${esc(x.text.charAt(0).toUpperCase() + x.text.slice(1))}${(x.more || []).length ? ` <span class="mx-i" onclick="TOPEN=TOPEN==${i}?null:${i};route()">ⓘ</span>` : ""}</div>
        ${TOPEN == i ? `<ul class="tm">${x.more.map(m => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}</div>
        <a class="go" href="${goTo(x)}">›</a></div>`).join("") : `<p class="note" style="margin:0">Nothing today. Nothing to do is a result too.</p>`}
      ${(T.todo_more || []).length ? `<details class="tiny"><summary>and ${T.todo_more.length} more</summary><ul class="tm">${T.todo_more.map(x => `<li>${esc(x)}</li>`).join("")}</ul></details>` : ""}</div>`;
    const S = T.since || {rows: []}, col = {good: ["#E3F1E6", "#1E7B34"], bad: ["#FBE6E4", "#B3261E"]};
    h += `<div class="card"><div class="h">What changed${S.day ? ` · since ${esc(dayShort(S.day))}` : ""}</div>${S.rows.length ? S.rows.map(r => `<div class="ch" onclick="location.hash='#/c/${r.t}'">${coLogo(r.t, r.held ? "" : "watch")}
        <div>${r.chips.map(([x, tn]) => `<span class="chp" style="background:${(col[tn] || ["#EEF2F7"])[0]};color:${(col[tn] || [0, "var(--ink)"])[1]}">${esc(x)}</span>`).join("")}</div></div>`).join("")
      : `<p class="note" style="margin:0">${S.day ? "No grade, fair value or zone moved." : "Nothing to compare with yet: from tomorrow on."}</p>`}</div>`;
  } else h += lockNote("What needs you, and what changed");
  const end = 14, rows = calRows("all").filter(r => { const n = daysTo(r.date); return n >= 0 && n <= end; }).slice(0, 7);
  h += `<div class="card"><div class="h">Coming up <a class="hl-a" href="#/calendar">Calendar ›</a></div>${rows.length ? rows.map(calRow).join("") : `<p class="note" style="margin:0">Nothing in the next two weeks.</p>`}</div>`;
  const tl = (T && T.tiles) || pub.tiles || [];
  if (tl.length) h += `<div class="card"><div class="h">The market</div><div class="tiles3">${tl.map(x => `<div onclick="location.hash='${PAGELINK[x.page] || "#/markets"}'"><div class="k">${esc(x.label)}</div><div class="p">${esc(x.value)}</div><div class="a">${esc(x.text)}</div></div>`).join("")}</div>
      <p class="tiny muted" style="margin:6px 0 0">As of the PC's Sync.</p></div>`;
  if (T && (T.news || []).length) h += `<div class="card"><div class="h">Headlines on what you hold <a class="hl-a" href="#/news">News ›</a></div>${T.news.map(n => `<a class="tn" href="${esc(n.link)}" target="_blank" rel="noopener">${esc(n.title)}
      <span class="tiny muted">${(n.tone || []).map(x => `<b style="color:${x.tone == "bullish" ? "var(--ok)" : x.tone == "bearish" ? "var(--bad)" : "var(--muted)"}">${x.tone == "bullish" ? "▲" : x.tone == "bearish" ? "▼" : "•"} ${esc(x.ticker)}</b> `).join("")}${esc(n.source)}</span></a>`).join("")}</div>`;
  return h;
}

// ---------- Calendar ----------------------------------------------------------------------------------------------------------------
let CALF = "all", CALM = null, CALD = null;
function calRows(f) {
  const P = (PRIV && PRIV.calendar) || {}, exp = {};
  (P.macro || []).forEach(m => exp[m.t + m.date] = m);                       // what is expected is only in the locked file
  const seen = new Set(), mac = [...(D.calendar || []), ...(P.macro || [])].filter(m => { const k = m.t + m.date; return seen.has(k) ? false : seen.add(k); })
    .map(m => Object.assign({}, m, exp[m.t + m.date] || {}, {role: "macro"}));
  const co = (P.companies || []).filter(r => r.date).map(r => Object.assign({kind: "earnings"}, r));
  return (f == "earn" ? co.concat(mac.filter(m => m.kind == "closed")) : f == "macro" ? mac : co.concat(mac)).sort((a, b) => a.date.localeCompare(b.date) || (a.kind == "earnings" ? 0 : 1) - (b.kind == "earnings" ? 0 : 1) || a.t.localeCompare(b.t));
}
const whenSign = r => r.kind != "earnings" ? "" : (r.confirmed ? "" : "◷") + (r.when == "bmo" ? "☀" : r.when == "amc" ? "☾" : "");
function calRow(r) {
  const n = daysTo(r.date), shut = r.kind == "closed";
  const what = shut ? esc(r.name) : r.kind == "earnings" ? `${esc(r.name || "")} results${r.when == "bmo" ? " · ☀ before the open" : r.when == "amc" ? " · ☾ after the close" : ""}${r.confirmed ? "" : " · ◷ expected date"}` : esc(r.name);
  const ep = r.kind == "earnings" || shut ? "" : `<div class="ep">${r.exp ? `<span>Expected <b>${esc(r.exp)}</b></span>` : ""}${r.prev ? `<span>Previous <b>${esc(r.prev)}</b></span>` : ""}</div>`;
  return `<div class="cr${shut ? " shut" : ""}"${r.kind == "earnings" && allCos().some(c => c.ticker == r.t) ? ` onclick="location.hash='#/c/${r.t}'"` : ""}><div class="cd"><b>${esc(dayShort(r.date))}</b><span>${n >= 0 ? inDays(n) : ""}</span></div>
    ${shut ? `<span class="co-l s">${esc(r.t)}</span>` : coLogo(r.t, r.role)}<div class="cw">${what}${ep}</div></div>`;
}
function calMove(k) { const [y, m] = CALM.split("-").map(Number), d = new Date(Date.UTC(y, m - 1 + k, 1)); CALM = d.toISOString().slice(0, 7); CALD = null; route(); }
function calendarPage() {
  wantPriv();
  const today = isoToday(), rows = calRows(CALF);
  CALM = CALM || today.slice(0, 7);
  const [y, m] = CALM.split("-").map(Number), first = new Date(Date.UTC(y, m - 1, 1)), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), lead = (first.getUTCDay() + 6) % 7;
  const by = {}; rows.forEach(r => (by[r.date] = by[r.date] || []).push(r));
  let cells = "";
  const weekend = i => i % 7 > 4;
  for (let i = 0; i < Math.ceil((lead + n) / 7) * 7; i++) {
    if (weekend(i)) continue;                                                // nothing happens on a weekend: wider days
    const d = i - lead + 1;
    if (d < 1 || d > n) { cells += `<div class="cc off"></div>`; continue; }
    const iso = `${CALM}-${String(d).padStart(2, "0")}`, L = by[iso] || [], shut = L.find(x => x.kind == "closed"), it = L.filter(x => x.kind != "closed");
    cells += `<div class="cc${iso == today ? " now" : ""}${iso < today ? " past" : ""}${shut ? " shut" : ""}${iso == CALD ? " sel" : ""}" ${L.length ? `onclick="CALD=CALD=='${iso}'?null:'${iso}';route()"` : ""}><span class="dn">${d}${shut ? (shut.when == "closed" ? " ❄" : " ◑") : ""}</span>
      ${it.slice(0, 3).map(r => { const l = r.kind == "earnings" && PRIV && PRIV.logos && PRIV.logos[r.t];
        return `<span class="ci ${r.kind == "earnings" ? (r.role == "watchlist" ? "w" : "") : "m"}">${l ? `<img src="${l}" alt="">` : ""}${esc(r.t)}${whenSign(r)}</span>`; }).join("")}${it.length > 3 ? `<span class="tiny muted">+${it.length - 3}</span>` : ""}</div>`;
  }
  const next = rows.filter(r => { const k = daysTo(r.date); return k >= 0 && k <= 60; });
  return pageHead("Calendar", "Results of what you hold and watch, the Fed and US figures") + (PRIV ? "" : lockNote("The results dates of your companies")) + `
    <div class="card"><div class="cbar"><div class="seg">${[["all", "All"], ["earn", "Earnings"], ["macro", "Fed & US data"]].map(([k, l]) => `<button class="${CALF == k ? "on" : ""}" onclick="CALF='${k}';route()">${l}</button>`).join("")}</div></div>
      <div class="cmon"><button onclick="calMove(-1)">‹</button><b>${first.toLocaleDateString("en-GB", {month: "long", year: "numeric", timeZone: "UTC"})}</b><button onclick="calMove(1)">›</button></div>
      <div class="cgrid">${["Mon", "Tue", "Wed", "Thu", "Fri"].map(x => `<div class="cdow">${x}</div>`).join("")}${cells}</div>
      ${CALD && by[CALD] ? `<div style="margin-top:8px">${by[CALD].map(calRow).join("")}</div>` : ""}
      <p class="cleg"><span><i style="background:#1B2A41"></i>you hold</span><span><i style="background:#E8B931"></i>you watch</span><span><i style="background:#0F6E84"></i>Fed, US data</span><span>◷ expected, not confirmed</span><span>☀ before the open</span><span>☾ after the close</span><span>❄ closed</span><span>◑ closes 1 pm</span></p></div>
    <div class="card"><div class="h">Coming up · next 60 days</div>${next.length ? next.map(calRow).join("") : `<p class="note">Nothing yet.</p>`}</div>`;
}

// ---------- Most Wanted ------------------------------------------------------------------------------------------------------------
let WT = null, WTBUSY = false, WTMSG = "", WS = LS.get("tarsier.wt", {sort: "fs", sector: "All", zone: false}), WQ = "", WN = 30, WOPEN = null;
async function loadWanted() {
  const pass = LS.get("tarsier.pass", "");
  if (WT || WTBUSY || !pass) return;
  WTBUSY = true;
  try {
    const r = await fetch("wanted.json?" + Date.now(), {cache: "no-store"});
    if (r.status == 404) throw new Error("not here yet: open Most Wanted on the PC, press ↻ Update, then Sync");
    if (!r.ok) throw new Error("GitHub answered " + r.status);
    const j = await unlockPrivate(await r.json(), pass);
    WT = Object.assign(j, {rows: j.rows.map(x => Object.fromEntries(j.cols.map((k, i) => [k, x[i]])))}); WTMSG = "";
  } catch (e) { WTMSG = e.message == "wrong passphrase" ? "Wrong passphrase: it must be the same as on the PC." : e.message; }
  WTBUSY = false; route();
}
function wtSet(k, v) { WS = Object.assign({}, WS, {[k]: v}); LS.set("tarsier.wt", WS); WN = 30; WOPEN = null; route(); }
const WSORT = [["fs", "Final grade"], ["gs", "Stock grade"], ["es", "Earnings grade"], ["up", "Under fair value"], ["eps5", "EPS growth"], ["rev5", "Revenue growth"], ["net", "Net margin"]];
const big = v => v == null ? "—" : v >= 1e6 ? `$${(v / 1e6).toFixed(2)}T` : v >= 1e4 ? `$${(v / 1e3).toFixed(0)}B` : v >= 1e3 ? `$${(v / 1e3).toFixed(1)}B` : `$${Math.round(v)}M`;
function wtRows() {
  const buy = WT.buy || [], q = WQ.trim().toLowerCase();
  const L = WT.rows.filter(r => r.f && (WS.sector == "All" || r.sector == WS.sector) && (!WS.zone || r.ok && buy.includes(r.zone)) && (!q || r.t.toLowerCase().startsWith(q) || (r.name || "").toLowerCase().includes(q)));
  const val = r => WS.sort == "up" ? (r.ok ? r.up : null) : (WS.sort == "eps5" && r.flag.includes("*")) || (WS.sort == "es" && r.flag.includes("~")) ? null : r[WS.sort];
  return L.sort((a, b) => (val(b) ?? -1e9) - (val(a) ?? -1e9) || a.t.localeCompare(b.t));
}
function wtList() {
  const L = wtRows(), g = (x, s) => x ? `<span class="gmark" style="background:${gcol(x)};color:#fff;margin:0">${esc(x)}</span>` : "—", p = (x, sg) => x == null ? "—" : sg ? pcs(x * 100) : (x * 100).toFixed(0) + "%".replace("-", "−");
  return L.slice(0, WN).map((r, i) => {
    const z = r.ok && r.zone ? WT.zones[r.zone] : null, buy = z && WT.buy.includes(r.zone), pd = {H: "High", M: "Medium", L: "Low"}[r.p];
    return `<div class="wt" onclick="WOPEN=WOPEN=='${r.t}'?null:'${r.t}';route()"><div class="w1"><span class="no">${i + 1}</span><div class="nm"><b>${esc(r.t)}</b> <span>${esc(r.name)}</span></div>
        ${z ? `<span class="zc" style="${buy ? `background:${z[1]};color:${z[2]}` : "background:#EEF2F7;color:var(--muted)"}">${buy ? "✓ " : ""}${esc(z[0])}</span>` : ""}<span class="fb" style="background:${gcol(r.f)}">${esc(r.f)}</span></div>
      <div class="w2"><span><i>Stock</i>${g(r.g)}</span><span><i>Earn.</i>${r.flag.includes("~") ? "~" : ""}${g(r.e)}</span><span><i>EPS</i><b class="${r.eps5 == null ? "" : r.eps5 >= 0 ? "up" : "down"}">${p(r.eps5, 1)}${r.flag.includes("*") ? "*" : ""}</b></span>
        <span><i>Rev.</i><b class="${r.rev5 == null ? "" : r.rev5 >= 0 ? "up" : "down"}">${p(r.rev5, 1)}</b></span><span><i>Margin</i><b>${p(r.net)}</b></span>
        <span><i>To fair value</i><b class="${!r.ok ? "" : r.up >= 0 ? "up" : "down"}">${r.ok ? p(r.up, 1) : "?"}${pd ? ` <em style="background:${PRC[pd][0]}"></em>` : ""}</b></span></div>
      ${WOPEN == r.t ? `<div class="w3"><div class="tiny muted">${esc(r.sector)}</div>
        <table class="pt"><tr><td>Price · fair value</td><td>$${(r.price ?? 0).toLocaleString("en-US", {minimumFractionDigits: 2})} · ${r.fv == null ? "—" : "$" + r.fv.toLocaleString("en-US", {minimumFractionDigits: 2})}${r.ok ? "" : " (far from the price: check it)"}</td></tr>
        <tr><td>Final · stock · earnings</td><td>${r.fs ?? "—"} · ${r.gs ?? "—"} · ${r.es ?? "—"} / 100 ${r.q ? `(${esc(shortQ(r.q))})` : ""}</td></tr>
        <tr><td>Revenue next year</td><td>${big(r.rev)}</td></tr>${pd ? `<tr><td>Predictability</td><td>${pd}</td></tr>` : ""}</table>
        ${r.flag.includes("^") ? `<div class="tiny">Stops at B+: loss-making, or barely listed.</div>` : ""}
        <button class="pbtn" onclick="event.stopPropagation();${allCos().some(c => c.ticker == r.t) ? `location.hash='#/c/${r.t}'` : `location.hash='#/research';query='${r.t}';lookUp('${r.t}')`}">${allCos().some(c => c.ticker == r.t) ? "Open" : "Get it from the SEC and grade it"} ›</button></div>` : ""}</div>`; }).join("")
    + (L.length > WN ? `<button class="cmpbtn" onclick="WN+=50;route()">Show more (${L.length - WN} left)</button>` : "") + (L.length ? "" : `<div class="empty">Nothing here with these filters.</div>`);
}
function wantedPage() {
  const pass = LS.get("tarsier.pass", "");
  if (pass && !WT && !WTBUSY && !WTMSG) setTimeout(loadWanted, 0);
  const W = WT && WT.weights, names = {stock: "stock grade", earnings: "earnings grade", eps: "EPS growth", revenue: "revenue growth", margin: "net margin", value: "fair value", zone: "buy zone"};
  let h = pageHead(`Most Wanted ${WT ? tipPts("wt", ["The S&P 500, graded like the companies you open",
      "Final = " + Object.entries(W).map(([k, v]) => `${names[k] || k} ${v}%`).join(" · "), "The dot beside the fair value: predictability (green high, yellow medium, red low)",
      "? the fair value is too far from the price to be trusted without a look", "* no analyst estimates: Tarsier's own projection · ~ insurers and REITs: grade not comparable",
      "A screen to find candidates, not a buy list. Updated on the PC, with ↻ Update on its page"]) : ""}`, WT ? `${WT.rows.filter(r => r.f).length} companies · prices of ${esc(wtWhen())}` : "The S&P 500, graded");
  if (!pass) return h + lockNote("Most Wanted");
  if (!WT) return h + `<div class="empty">${WTMSG ? esc(WTMSG) : "Reading the table…"}</div>`;
  const secs = [...new Set(WT.rows.map(r => r.sector))].sort();
  return h + `<div class="card wtb"><input class="search" type="search" placeholder="Find a company" value="${esc(WQ)}" oninput="WQ=this.value;WN=30;document.getElementById('wtl').innerHTML=wtList()">
      <div class="wtf"><select onchange="wtSet('sector',this.value)">${["All", ...secs].map(s => `<option value="${esc(s)}"${s == WS.sector ? " selected" : ""}>${s == "All" ? "All sectors" : esc(s)}</option>`).join("")}</select>
      <select onchange="wtSet('sort',this.value)">${WSORT.map(([k, l]) => `<option value="${k}"${k == WS.sort ? " selected" : ""}>${l}</option>`).join("")}</select>
      <button class="${WS.zone ? "on" : ""}" onclick="wtSet('zone',${!WS.zone})">✓ Buy zone</button></div></div>
    <div id="wtl">${wtList()}</div>`;
}
function wtWhen() { const a = WT.at; const d = typeof a == "number" ? new Date(a * 1000) : new Date(a); return isNaN(d) ? "the last update" : d.toLocaleDateString("en-GB", {day: "numeric", month: "short"}) + " " + d.toLocaleTimeString("en-GB", {hour: "2-digit", minute: "2-digit"}); }

// ---------- Earnings results: what is growing, and the one-offs --------------------------------------------------------------------
let GK = {}, GALL = {}, GSEL = {};
function growthCard(c) {
  const G = c.growth || [], t = c.ticker, sym = CURSYM[(c.analysis || {}).cur] ?? "$";
  if (!G.length) return "";
  const v = G.find(x => x.title == GK[t]) || G[0], q = v.per == "quarter", cash = m => m == null ? "—" : bigCur(m * 1e6, (c.analysis || {}).cur);
  const lab = e => { const x = v.ends.find(z => z[0] == e); return x && x[1] ? shortQ(x[1]) : q ? new Date(e + "T00:00:00Z").toLocaleDateString("en-GB", {month: "short", year: "2-digit", timeZone: "UTC"}) : "FY" + e.slice(0, 4); };
  const rows = v.rows.filter(r => !r.rest), rest = v.rows.filter(r => r.rest), shown = GALL[t] || rows.length <= 7 ? rows : rows.slice(0, 6);
  const top = Math.max(5, ...shown.filter(r => r.yoy != null && r.yoy < 300).map(r => Math.abs(r.yoy)));
  const margins = v.rows.some(r => r.om != null);
  const line = (r, i, kind) => {
    const d = r.yoy != null && r.prev != null ? r.yoy - r.prev : null, w = r.yoy == null ? 0 : Math.min(1, Math.abs(r.yoy) / top) * 100, open = GSEL[t] === v.title + i;
    const H = (r.h || []).filter(x => x[2] != null);
    return `<div class="gw ${kind || ""}" ${H.length > 1 ? `onclick="GSEL['${t}']=${open ? "null" : `'${v.title.replace(/'/g, "")}${i}'`};route()"` : ""}>
      <div class="g1"><b>${esc(r.n)}</b><span class="${r.yoy == null ? "" : r.yoy >= 0 ? "up" : "down"}">${grow(r.yoy)}</span></div>
      <div class="gb"><i style="width:${w}%;background:${r.yoy >= 0 ? "#7DBE8C" : "#E8A09A"}"></i></div>
      <div class="g2"><span>${cash(r.now)}${r.share != null ? ` · ${r.share.toFixed(0)}% of revenue` : ""}</span><span>${r.pts == null ? "" : `brings <b>${(r.pts > 0 ? "+" : r.pts < 0 ? "−" : "") + Math.abs(r.pts).toFixed(1)} pts</b>`}
        ${d == null || Math.abs(d) < 2 ? "" : `<b class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d) < 1000 ? Math.abs(d).toFixed(0) + " pp" : ""}</b>`}</span></div>
      ${margins && r.om != null && Math.abs(r.om) <= 150 ? `<div class="g2"><span>Operating margin ${r.om.toFixed(1)}%</span>${r.om0 != null && Math.abs(r.om0) <= 150 ? `<b class="${r.om >= r.om0 ? "up" : "down"}">${(r.om >= r.om0 ? "+" : "−") + Math.abs(r.om - r.om0).toFixed(1)} pp</b>` : ""}</div>` : ""}
      ${open ? `<div class="gh8">${H.map(x => { const mx = Math.max(...H.map(z => Math.abs(z[2])), 1), hh = Math.max(2, Math.abs(x[2]) / mx * 34); return `<div><b>${grow(x[2])}</b><i style="height:${hh}px;background:${x[2] >= 0 ? "#1E7B34" : "#B3261E"}"></i><span>${esc(lab(x[0]))}</span></div>`; }).join("")}</div>` : ""}</div>`; };
  const T = Object.assign({}, v.total, {n: "Total", share: null, pts: null}); { const H = (T.h || []); T.prev = H.length > 1 ? H[H.length - 2][2] : null; }
  return `<div class="card"><div class="h">What is growing inside the revenue ${tipPts("gr-" + t, ["Growth: against the same " + (q ? "quarter" : "year") + " a year ago", "Brings: how many points of the company's growth come from this part; they add up to the total",
      `▲ ▼ this part's growth is speeding up or slowing, against ${q ? "last quarter" : "the year before"}`, "Operating margin: only when the company reports the profit of each part", "Tap a line to see its last " + (q ? "quarters" : "years")])}</div>
    <p class="tiny muted" style="margin:0 0 6px">${esc(lab(v.end))} against a year ago${q ? "" : ": this company splits its revenue once a year"}</p>
    ${G.length > 1 ? `<div class="seg wrap">${G.map(x => `<button class="${x == v ? "on" : ""}" onclick="GK['${t}']='${esc(x.title).replace(/'/g, "")}';route()">${esc(x.title)}</button>`).join("")}</div>` : `<div class="gh">${esc(v.title.toUpperCase())}</div>`}
    ${v.story.map(([tn, x], i) => `<div class="st"><span style="background:${tn == "up" ? "var(--ok)" : "var(--bad)"}">${i + 1}</span>${esc(x)}</div>`).join("")}
    <div style="margin-top:8px">${shown.map((r, i) => line(r, i)).join("")}${rest.map((r, i) => line(r, "r" + i, "rest")).join("")}${line(T, "T", "tot")}</div>
    ${shown.length < rows.length ? `<button class="pbtn" onclick="GALL['${t}']=true;route()">Show all ${rows.length}</button>` : ""}</div>`;
}
let RCO = null;
function recurringCard(c) {
  const R = c.latest.recurring; if (!R) return "";
  const sym = ((c.valuation || {}).sym) || "$", u = x => x == null ? "—" : (x < 0 ? "−" : "") + sym + Math.abs(x).toFixed(2), i = RCO;
  const tab = L => L.length ? `<table class="pt rc"><tr><th></th>${L.map(x => `<th>${esc(x.year ? x.label : shortQ(x.label))}</th>`).join("")}</tr>
      <tr><td>Reported</td>${L.map(x => `<td>${u(x.rep)}</td>`).join("")}</tr>
      <tr><td>One-offs</td>${L.map(x => { const o = x.rep - x.rec, k = R.indexOf(x); return `<td class="${x.items.length ? (o > 0 ? "up" : "down") : "muted"}"${x.items.length ? ` onclick="RCO=RCO==${k}?null:${k};route()"` : ""}>${x.items.length ? (o > 0 ? "+" : "") + u(o) + " ⓘ" : "·"}</td>`; }).join("")}</tr>
      <tr class="w"><td>Recurring</td>${L.map(x => `<td>${u(x.rec)}</td>`).join("")}</tr></table>` : "";
  return `<div class="card"><div class="h">Reported and recurring EPS ${tipPts("rc", ["Recurring: without what will not come back (a gain on a sale, a write-down, a tax settlement)", "The projections start from the recurring one", "Tap a one-off to see what it is"])}</div>
    ${tab(R.filter(x => !x.year))}${tab(R.filter(x => x.year))}
    ${i != null && R[i] ? `<div class="drv" style="margin-top:6px"><b class="small">${esc(R[i].label)}</b>${R[i].items.map(([w, x]) => `<div class="g2 small"><span>${esc(w)}</span><b class="${x > 0 ? "up" : "down"}">${x > 0 ? "+" : ""}${u(x)}</b></div>`).join("")}</div>` : ""}</div>`;
}

// ---------- Projections: three things to type ------------------------------------------------------------------------------------------
const PMODES = [["op_margin", "Operating margin"], ["net_margin", "Net margin"], ["eps_growth", "EPS growth"], ["eps_adj", "EPS"]];
const PROFIT = ["op_margin", "ebitda_margin", "net_margin", "eps_growth", "eps_adj"], PUNDO = {}, PMODE = {}, POPEN = {};
const clone = x => JSON.parse(JSON.stringify(x ?? null));
function pKeep(t) { (PUNDO[t] = PUNDO[t] || []).push(clone(PEDIT[t])); if (PUNDO[t].length > 30) PUNDO[t].shift(); }
function pUndo(t) {
  const U = PUNDO[t] || []; if (!U.length) return;
  const x = U.pop(); if (x) PEDIT[t] = x; else delete PEDIT[t];
  pAfter(t);
}
function pAfter(t) { LS.set("tarsier.edits", PEDIT); if (!hasEdits(t)) { delete PRES[t]; PERR[t] = ""; route(); return; } pRecalc(t); }
function pMode(t, d) {                  // the profit line you typed in; else the last one you used
  if (PMODE[t]) return PMODE[t];
  for (const s of ["base", "bull", "bear"]) { const x = d.scen[s] || {};
    const n = PMODES.map(([k]) => [k, (x[k + "_typed"] || []).filter(Boolean).length + (k == "op_margin" ? (x.ebitda_margin_typed || []).filter(Boolean).length : 0)]).sort((a, b) => b[1] - a[1])[0];
    if (n[1]) return n[0]; }
  return LS.get("tarsier.pmode", "op_margin");
}
function pSetMode(t, mode) {            // what you typed in the old line is carried over as the same result
  const c = allCos().find(x => x.ticker == t), v = PRES[t] || c.valuation, d = v.drivers, fys = d.labels.map(l => parseInt(l.slice(2, 6)));
  let moved = false; const before = clone(PEDIT[t]);
  for (const s of ["bear", "base", "bull"]) { const x = d.scen[s];
    fys.forEach((fy, y) => {
      const typed = PROFIT.filter(k => (x[k + "_typed"] || [])[y]);
      if (!typed.length || (typed.length == 1 && typed[0] == mode)) return;
      const val = mode == "eps_adj" ? (x.adj_eps || [])[y] : (x[mode] || [])[y];
      if (val == null) return;
      const e = PEDIT[t] = PEDIT[t] || {settings: {}, scen: {}}; e.scen[s] = e.scen[s] || {};
      typed.forEach(k => { e.scen[s][k] = e.scen[s][k] || {}; e.scen[s][k][fy] = null; });
      e.scen[s][mode] = e.scen[s][mode] || {}; e.scen[s][mode][fy] = mode == "eps_adj" ? val : +(val / 100).toFixed(4); moved = true;
    }); }
  PMODE[t] = mode; LS.set("tarsier.pmode", mode);
  if (moved) { (PUNDO[t] = PUNDO[t] || []).push(before); pAfter(t); } else route();
}
const FIXES = {drop_margin: ["op_margin", "ebitda_margin"], drop_profit: ["net_margin", "eps_growth", "eps_adj"], drop_net: ["net_margin"], drop_eps: ["eps_growth", "eps_adj"], cap: PROFIT, clear: PROFIT.concat("rev_growth")};
function pFix(t, s, i, j) {             // one tap out of a warning; Undo takes it back
  const c = allCos().find(x => x.ticker == t), v = PRES[t] || c.valuation, [, act, years, val] = v.sanity[s][i].fixes[j], fys = v.drivers.labels.map(l => parseInt(l.slice(2, 6)));
  pKeep(t);
  const e = PEDIT[t] = PEDIT[t] || {settings: {}, scen: {}}, m = e.scen[s] = e.scen[s] || {};
  years.forEach(y => { FIXES[act].forEach(k => { m[k] = m[k] || {}; m[k][fys[y]] = null; }); if (act == "cap") { m.op_margin[fys[y]] = val; PMODE[t] = "op_margin"; } });
  pAfter(t);
}
function sanityBox(t, s, v) {
  const L = (v.sanity || {})[s]; if (!L) return "";
  const bad = L.filter(x => x.bad).length;
  if (!L.length) return `<div class="sane ok">✓ ${hasEdits(t) ? "Your numbers" : "Tarsier's estimates"} add up</div>`;
  return `<div class="sane ${bad ? "bad" : "ok"}"><b>${bad ? `⚠ ${L.length} thing${L.length > 1 ? "s" : ""} to look at` : "✓ They add up"}</b>${L.map((x, i) => `<div class="sx"><b>${i + 1}. ${esc(x.title)}</b><ul>${x.lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul>
      ${x.fixes.map((f, j) => `<button class="pbtn${j == 0 && x.bad ? " solid" : ""}" onclick="pFix('${t}','${s}',${i},${j})">${esc(f[0])}</button>`).join(" ")}</div>`).join("")}</div>`;
}
function saidLine(v) {
  const S = v.said; if (!S) return "";
  return `<div class="said"><b>The company says for FY${S.fy}</b>${S.items.map(x => `<div><span class="chp" style="background:#E8EDF5;color:var(--navy)">${esc(x.text)}</span>${x.against ? `<span class="chp" style="background:${x.ok ? "#DDEFE1" : "#FFF3D6"};color:${x.ok ? "var(--ok)" : "#7A4B00"}">${esc(x.against)}</span>` : ""}</div>`).join("")}<span class="tiny muted">Results release of ${esc(S.filed)}</span></div>`;
}
function projectionCard(c, v, d, M) {
  if (!d || !d.scen) return "";
  const t = c.ticker, s = PSC[t] || "base", X = d.scen[s], fys = d.labels.map(l => parseInt(l.slice(2, 6))), sym = v.sym || "$", nf = d.no_forecast || [], tg = d.targets_at;
  const can = !!(c.valuation && c.valuation.engine), mode = pMode(t, d), full = POPEN[t], pctKey = k => k != "eps_adj" && k != "multiple" && k != "shares_m" && k != "capex_musd";
  const red = new Set(((v.sanity || {})[s] || []).filter(x => x.bad).flatMap(x => x.cells.map(z => z[0] + z[1])));
  const PCTS = Array.from({length: 31}, (_, i) => -50 + i * 5);
  const cell = (k, y) => {
    const typed = (X[k + "_typed"] || [])[y], val = k == "eps_adj" ? (typed ? X.eps_adj[y] : (X.adj_eps || X.eps)[y]) : (X[k] || [])[y], cl = `pin${typed ? " typed" : ""}${red.has(k + y) ? " red" : ""}`;
    if (!can) return val == null ? "—" : pctKey(k) ? val.toFixed(0) + "%" : val;
    if (k == "rev_growth" || k == "eps_growth") return val == null && !typed ? `<span class="muted">—</span>` : `<select class="${cl}" onchange="pEdit('${t}','${s}','${k}',${fys[y]},this.value,true)">${typed ? `<option value="">↺ Tarsier's</option>` : ""}
        ${val != null && !PCTS.includes(val) ? `<option value="${val}" selected>${Math.round(val)}%</option>` : ""}${PCTS.map(x => `<option value="${x}"${x === val ? " selected" : ""}>${x}%</option>`).join("")}</select>`;
    return `<input class="${cl}" inputmode="decimal" value="${val == null ? "" : pctKey(k) ? val.toFixed(1) : k == "eps_adj" ? val.toFixed(2) : val}" onchange="pEdit('${t}','${s}','${k}',${fys[y]},this.value,${pctKey(k)})">`;
  };
  const inRow = (n, label, k, years, tip) => `<tr class="in"><td>${n ? `<span class="nb">${n}</span>` : ""}${label}${tip ? " " + tipI("r-" + k + t, tip) : ""}</td>${fys.map((_, y) => `<td class="${nf[y] && k != "multiple" ? "nf" : ""}">${!years || years.includes(y) ? cell(k, y) : ""}</td>`).join("")}</tr>`;
  const row = (label, xs, f, cl) => xs ? `<tr class="calc ${cl || ""}"><td>${label}</td>${xs.map(x => `<td>${x == null ? "" : f(x)}</td>`).join("")}</tr>` : "";
  const B = x => (Math.abs(x) >= 1000 ? (x / 1000).toFixed(1) + "T" : x.toFixed(Math.abs(x) >= 10 ? 1 : 2) + "B"), P1 = x => x.toFixed(1) + "%", S1 = sym.length > 1 ? "" : sym, E = x => (x < 0 ? "−" : "") + S1 + Math.abs(x).toFixed(Math.abs(x) >= 100 ? 0 : 2), SN = S1 ? "" : ", " + esc(sym.trim());
  const basis = X.basis.find(Boolean) || (M && M.short) || "Multiple", mname = PMODES.find(m => m[0] == mode)[1], old = X.op_margin_typed === undefined;
  const others = PMODES.filter(([k]) => k != mode);
  return `<div class="card"><div class="h">Your projection ${tipPts("pj-" + t, ["Three things to fill in: growth, profit and the multiple. The rest follows", "Yellow: Tarsier's estimate · violet: no analyst forecast that year · blue: yours", "Empty a box (or ↺) to go back to Tarsier's number", "The price at each year end uses the next year's numbers", "Your changes stay on this phone"])}</div>
    <div class="cbar"><div class="seg">${["bear", "base", "bull"].map(x => `<button class="${x == s ? "on" : ""}" onclick="pTab('${t}','${x}')">${x[0].toUpperCase() + x.slice(1)} ${v.weights[x]}%</button>`).join("")}</div>
      ${can ? `<div class="ub"><button class="pbtn" ${(PUNDO[t] || []).length ? "" : "disabled"} onclick="pUndo('${t}')">↶ Undo</button>${hasEdits(t) ? `<button class="pbtn" onclick="pKeep('${t}');pReset('${t}')">Start again</button>` : ""}</div>` : ""}</div>
    ${can && !old ? `<div class="tiny" style="margin:8px 0 4px"><span class="nb">2</span>I set the profit by</div><div class="seg wrap">${PMODES.map(([k, l]) => `<button class="${k == mode ? "on" : ""}" onclick="pSetMode('${t}','${k}')">${l}</button>`).join("")}</div>` : ""}
    <table class="pt pj"><tr><th></th>${d.labels.map((l, i) => `<th class="${nf[i] ? "nf" : ""}">'${l.slice(4, 6)}</th>`).join("")}</tr>
      ${inRow(1, "Revenue growth", "rev_growth")}${row(`Revenue, ${esc(sym.trim())}`, X.revenue, B)}
      ${inRow(2, mname, old && (mode == "op_margin" || mode == "net_margin") ? "eps_growth" : mode)}${mode == "eps_adj" ? "" : row("EPS" + SN, X.adj_eps || X.eps, E, "b")}
      ${inRow(3, esc(basis) + " ×", "multiple", tg)}
      <tr class="w"><td>Target, year end${SN}</td>${fys.map((_, y) => `<td>${tg.includes(y) && X.target[y] != null ? S1 + Math.round(X.target[y]).toLocaleString("en-US") : ""}</td>`).join("")}</tr>
      ${full ? `<tr class="sep"><td colspan="${fys.length + 1}">Other profit lines</td></tr>${others.map(([k, l]) => row(l, k == "eps_adj" ? X.adj_eps : X[k], k == "eps_adj" ? E : P1)).join("")}${row("EPS, GAAP", X.eps, E)}
        <tr class="sep"><td colspan="${fys.length + 1}">Cash and shares</td></tr>${X.ebitda_margin ? inRow("", "EBITDA margin", "ebitda_margin") : ""}${row("EBITDA", X.ebitda, B)}
        ${X.capex_musd ? inRow("", `Capex, ${esc(sym.trim())}M`, "capex_musd", null, "What you add over Tarsier's comes off free cash flow that year and is depreciated after it: lower operating margin and EPS. EBITDA does not move.") : ""}${row("D&A", X.da, B)}${row("Free cash flow", X.fcf, B)}
        ${X.shares_m ? inRow("", "Diluted shares, M", "shares_m", null, "Type it to set the dilution (new shares sold, stock pay). The years after grow from yours.") : ""}${row("Dilution", X.dilution, x => pcs(x, 1))}` : ""}</table>
    <button class="lnk" onclick="POPEN['${t}']=${!full};route()">${full ? "▾ Fewer lines" : "▸ Margins, cash flow, capex, shares"}</button>
    ${PBUSY[t] ? `<p class="note">${esc(PBUSY[t])}</p>` : ""}${PERR[t] ? `<p class="note" style="color:var(--bad)">${esc(PERR[t])}</p>` : ""}
    ${sanityBox(t, s, v)}${(v.sanity || {})[s] ? "" : nmBox(t, X)}
    ${can ? "" : `<p class="tiny muted">Sync from the PC to change these here.</p>`}</div>`;
}
function economyCard(c, v) {
  const L = v.economy || []; if (!L.length) return "";
  const yrs = v.years.slice(0, 3).map(y => y.replace("E", "")), cov = v.covered || [], f = (x, off) => x == null || Math.abs(x) < .05 ? `<td class="muted">·</td>` : `<td class="${off ? "muted" : x > 0 ? "up" : "down"}">${(x > 0 ? "+" : "−") + Math.abs(x).toFixed(1)}</td>`;
  return `<div class="card"><div class="h">What the economy adds to these numbers ${tipPts("ec-" + c.ticker, ["Readings that lowered the error of Tarsier's projections for this sector", "Points added to the revenue growth of each year (and to the operating margin, on the line under it)", "Grey: that year uses the analysts' numbers (or yours), so it is not added"])}</div>
    <table class="pt ec"><tr><th></th><th>FY${v.fya || ""}</th><th>Now</th>${yrs.map(y => `<th>'${y.slice(4, 6)}</th>`).join("")}</tr>${L.map(r => `<tr><td>${esc(r.name)}</td><td class="muted">${esc(r.then || "—")}</td><td><b>${esc(r.now)}</b></td>${r.g.slice(0, 3).map((x, i) => f(x, cov[i])).join("")}</tr>
      ${r.om.slice(0, 2).some(x => Math.abs(x) >= .05) ? `<tr class="calc"><td colspan="3">its effect on the margin</td>${r.om.slice(0, 2).map((x, i) => f(x, cov[i])).join("")}<td></td></tr>` : ""}`).join("")}</table></div>`;
}
function recordCard(c) {
  const L = (c.record || []).slice().reverse(); if (!L.length) return "";
  const sym = ((c.valuation || {}).sym) || "$", B = v => v == null ? "—" : Math.abs(v) >= 1000 ? sym + (v / 1000).toFixed(1) + "B" : sym + Math.round(v) + "M", E = v => v == null ? "—" : (v < 0 ? "−" : "") + sym + Math.abs(v).toFixed(2);
  const inr = q => q.a == null || q.lo == null || q.hi == null ? null : q.lo <= q.a && q.a <= q.hi, m = x => x == null ? `<span class="muted">—</span>` : x ? `<b class="up">✓</b>` : `<b class="down">✕</b>`;
  const all = L.flatMap(r => [inr(r.rev), inr(r.eps)]).filter(x => x != null), mean = L.reduce((a, r) => a + Math.abs(r.rev.p / r.rev.a - 1), 0) / L.length * 100;
  return `<div class="card"><div class="h">Tarsier's record on this company ${tipPts("rd-" + c.ticker, ["What it would have projected from each past annual report, without analysts, against what came", "✓ the result fell between bear and bull"])}</div>
    <div class="small" style="margin-bottom:4px"><b>Revenue off by ${mean.toFixed(0)}% on average</b>${all.length ? ` · ${all.filter(Boolean).length} of ${all.length} between bear and bull` : ""}</div>
    <table class="pt rd"><tr><th>Year</th><th>Revenue: said</th><th>came</th><th>EPS: said</th><th>came</th></tr>${L.map(r => `<tr><td>FY${r.fy}${r.done < 1 ? `<br><span class="tiny">${Math.round(r.done * 4)} quarters</span>` : ""}</td><td>${B(r.rev.p)}</td><td>${B(r.rev.a)} ${m(inr(r.rev))}</td><td>${E(r.eps.p)}</td><td>${E(r.eps.a)} ${m(inr(r.eps))}</td></tr>`).join("")}</table></div>`;
}

// ---------- Macro: what moves each sector -------------------------------------------------------------------------------------------------
function sectorsCard() {
  const S = D && D.sectors; if (!S) return "";
  return `<div class="card"><div class="h">What moves each sector ${tipPts("sec", ["Shares: how much more (or less) than the average company the sector moved in a month when the reading moved by that much, 2017 to 2026", "Only links with the same direction in both halves of the period. They move together; they do not predict", "Results: the readings Tarsier uses in its projections"])}</div>
    ${S.rows.map(([n, L, res]) => `<div class="sct"><b>${esc(n)}</b><div>${L.map(([k, mv, e]) => `<span class="chp" style="background:${e > 0 ? "#E3F1E6" : "#FBE6E4"};color:${e > 0 ? "var(--ok)" : "var(--bad)"}">${esc(k)} ${esc(mv)} → ${(e > 0 ? "+" : "−") + Math.abs(e).toFixed(1)}%</span>`).join("") || `<span class="tiny muted">nothing holds in both halves</span>`}</div>${res ? `<div class="tiny">In the projections: ${esc(res)}</div>` : ""}</div>`).join("")}
    <details class="tiny" style="margin-top:6px"><summary>Tried and left out</summary><ul class="tm">${S.left_out.map(x => `<li>${esc(x)}</li>`).join("")}</ul></details></div>`;
}
