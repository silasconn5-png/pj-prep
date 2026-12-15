"use strict";

/* =========================================================
   Lift — minimalist lifting tracker
   All data lives in localStorage on the device.
   ========================================================= */

const KEY = "lift.v1";
const VERSION = "1.0.0";
const LB = 2.20462262;
const KM_MI = 0.621371;
const M_FT = 3.28084;

const I = {
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  caret: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
};

/* ---------- Utilities ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pad = (n) => String(n).padStart(2, "0");
const round = (n, p = 2) => { const f = 10 ** p; return Math.round(n * f) / f; };
const max = (arr) => arr.reduce((m, v) => (v > m ? v : m), 0);
const fmtNum = (n, p = 2) => (n == null || n === "" || !isFinite(n) ? "" : String(round(+n, p)));
const fmtInt = (n) => Math.round(n).toLocaleString();
const DAY = 86400000;

function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
function fmtLong(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : `${m}m`;
}
// "130" -> 90s, "1:30" -> 90s, "1:00:00" -> 3600s
function parseDur(str) {
  str = String(str).trim();
  if (!str) return null;
  if (str.includes(":")) {
    const p = str.split(":").map((x) => parseInt(x || "0", 10) || 0);
    return p.reduce((acc, v) => acc * 60 + v, 0);
  }
  const d = str.replace(/\D/g, "");
  if (!d) return null;
  const s = parseInt(d.slice(-2), 10);
  const m = parseInt(d.slice(-4, -2) || "0", 10);
  const h = parseInt(d.slice(0, -4) || "0", 10);
  return h * 3600 + m * 60 + s;
}
const fmtDate = (ts, o = { weekday: "short", month: "short", day: "numeric" }) => new Date(ts).toLocaleDateString(undefined, o);
const fmtTime = (ts) => new Date(ts).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
function startOfWeek(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/* ---------- State ---------- */
function seedTemplates() {
  const t = (name, ids) => ({ id: uid(), name, items: ids.map((eid) => ({ eid, sets: 3 })) });
  return [
    t("Push", ["bench-press-barbell", "incline-bench-press-dumbbell", "overhead-press-barbell", "lateral-raise-dumbbell", "rope-pushdown-cable"]),
    t("Pull", ["pull-up", "bent-over-row-barbell", "lat-pulldown-cable", "face-pull-cable", "hammer-curl-dumbbell"]),
    t("Legs", ["back-squat-barbell", "romanian-deadlift-barbell", "leg-press-machine", "lying-leg-curl-machine", "standing-calf-raise-machine"]),
    t("Full Body", ["back-squat-barbell", "bench-press-barbell", "bent-over-row-barbell", "overhead-press-dumbbell", "plank"]),
  ];
}
function defaults() {
  return {
    settings: { unit: "kg", rest: 90, theme: "auto", autoRest: true, sound: true, wake: true },
    custom: [],
    workouts: [],
    templates: seedTemplates(),
    active: null,
    hideInstall: false,
  };
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.settings) {
      const def = defaults();
      return { ...def, ...d, settings: { ...def.settings, ...d.settings } };
    }
  } catch (e) {}
  return defaults();
}
let S = load();
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Couldn't save — storage full"); }
}
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }

let EX = new Map();
function indexExercises() {
  EX = new Map();
  for (const e of LIBRARY) EX.set(e.id, e);
  for (const e of S.custom) EX.set(e.id, { ...e, custom: true });
}
const ex = (id) => EX.get(id) || { id, name: "Deleted exercise", muscle: "Other", equip: "Other", type: "w" };
const allExercises = () => [...EX.values()];

/* ---------- Units & set formatting ---------- */
const isLb = () => S.settings.unit === "lb";
const wUnit = () => (isLb() ? "lb" : "kg");
const dUnit = (type) => (type === "wd" ? (isLb() ? "ft" : "m") : isLb() ? "mi" : "km");
const wOut = (kg) => (kg == null || kg === "" ? null : isLb() ? kg * LB : kg);
const wIn = (v) => (isLb() ? v / LB : v);
const dOut = (v, type) => (v == null ? null : type === "wd" ? (isLb() ? v * M_FT : v) : isLb() ? v * KM_MI : v);
const dIn = (v, type) => (type === "wd" ? (isLb() ? v / M_FT : v) : isLb() ? v / KM_MI : v);
const fmtW = (kg, p = 1) => `${fmtNum(wOut(kg), p)} ${wUnit()}`;
const fmtVol = (kg) => `${fmtInt(wOut(kg) || 0)} ${wUnit()}`;

function cols(type) {
  const u = wUnit();
  switch (type) {
    case "b": return [{ f: "w", label: "+" + u, kind: "w" }, { f: "r", label: "Reps", kind: "r" }];
    case "a": return [{ f: "w", label: "−" + u, kind: "w" }, { f: "r", label: "Reps", kind: "r" }];
    case "t": return [{ f: "t", label: "Time", kind: "t" }];
    case "c": return [{ f: "d", label: dUnit(type), kind: "d" }, { f: "t", label: "Time", kind: "t" }];
    case "wd": return [{ f: "w", label: u, kind: "w" }, { f: "d", label: dUnit(type), kind: "d" }];
    default: return [{ f: "w", label: u, kind: "w" }, { f: "r", label: "Reps", kind: "r" }];
  }
}
function fieldOut(s, c, type) {
  const v = s && s[c.f];
  if (v == null || v === "") return "";
  if (c.kind === "w") return fmtNum(wOut(v));
  if (c.kind === "d") return fmtNum(dOut(v, type));
  if (c.kind === "t") return fmtDur(v);
  return String(v);
}
function fieldIn(str, c, type) {
  str = String(str).trim();
  if (!str) return null;
  if (c.kind === "t") return parseDur(str);
  const n = parseFloat(str.replace(",", "."));
  if (!isFinite(n)) return null;
  if (c.kind === "w") return wIn(n);
  if (c.kind === "d") return dIn(n, type);
  return Math.round(n);
}
function isComplete(s, type) {
  switch (type) {
    case "t": return s.t > 0;
    case "c": return s.d > 0 || s.t > 0;
    case "wd": return s.w > 0 || s.d > 0;
    default: return s.r > 0;
  }
}
function fmtSet(s, type, compact = false) {
  const w = fmtNum(wOut(s.w)), u = compact ? "" : " " + wUnit(), x = compact ? "×" : " × ";
  switch (type) {
    case "b": return s.w ? `+${w}${u}${x}${s.r || 0}` : `${s.r || 0}${compact ? "" : " reps"}`;
    case "a": return s.w ? `−${w}${u}${x}${s.r || 0}` : `${s.r || 0}${compact ? "" : " reps"}`;
    case "t": return fmtDur(s.t);
    case "c": return [s.d ? `${fmtNum(dOut(s.d, type))}${compact ? "" : " "}${dUnit(type)}` : "", s.t ? fmtDur(s.t) : ""].filter(Boolean).join(compact ? " " : " · ");
    case "wd": return `${w || 0}${u} · ${fmtNum(dOut(s.d, type)) || 0}${compact ? "" : " "}${dUnit(type)}`;
    default: return `${w || 0}${u}${x}${s.r || 0}`;
  }
}

/* ---------- Metrics ---------- */
const e1rm = (w, r) => (!w || !r ? 0 : r === 1 ? w : w * (1 + r / 30));
const setVolume = (s, type) => (type === "w" && s.k !== "w" ? (s.w || 0) * (s.r || 0) : 0);
function setMetric(s, type) {
  switch (type) {
    case "w": return e1rm(s.w, s.r);
    case "b": case "a": return s.r || 0;
    case "t": return s.t || 0;
    case "c": return s.d || 0;
    case "wd": return s.w || 0;
  }
  return 0;
}
const metricLabel = (type) => ({ w: "Est. 1RM", b: "Most reps", a: "Most reps", t: "Longest", c: "Longest distance", wd: "Heaviest" })[type] || "Best";
function fmtMetric(v, type) {
  switch (type) {
    case "w": case "wd": return fmtW(v);
    case "b": case "a": return `${v} reps`;
    case "t": return fmtDur(v);
    case "c": return `${fmtNum(dOut(v, type))} ${dUnit(type)}`;
  }
  return String(v);
}
const workSets = (sets) => sets.filter((s) => s.k !== "w");
function setLabels(sets) {
  let n = 0;
  return sets.map((s) => (s.k === "w" ? "W" : (++n, s.k === "d" ? "D" : s.k === "f" ? "F" : n)));
}
const sessionMetric = (sets, type) => max(workSets(sets).map((s) => setMetric(s, type)));
function workoutVolume(w) {
  let v = 0;
  for (const e of w.exercises) { const t = ex(e.eid).type; for (const s of e.sets) if (s.done !== false) v += setVolume(s, t); }
  return v;
}
const workoutSets = (w) => w.exercises.reduce((n, e) => n + e.sets.length, 0);

function exerciseHistory(eid, excludeId) {
  const out = [];
  for (const w of S.workouts) {
    if (w.id === excludeId) continue;
    for (const e of w.exercises) if (e.eid === eid) out.push({ wo: w, sets: e.sets });
  }
  return out; // newest first
}
function lastSetsFor(eid, excludeId) {
  for (const w of S.workouts) {
    if (w.id === excludeId) continue;
    const e = w.exercises.find((x) => x.eid === eid);
    if (e) return e.sets;
  }
  return null;
}
function useCounts() {
  const m = new Map();
  for (const w of S.workouts) for (const e of w.exercises) m.set(e.eid, (m.get(e.eid) || 0) + 1);
  return m;
}
function recentExercises(n) {
  const seen = [];
  for (const w of S.workouts) for (const e of w.exercises) if (!seen.includes(e.eid) && EX.has(e.eid)) seen.push(e.eid);
  return seen.slice(0, n);
}
function computePRs(w) {
  const prior = S.workouts.filter((o) => o.id !== w.id && o.start < w.start);
  const prs = [];
  for (const e of w.exercises) {
    const x = ex(e.eid);
    const prev = [];
    for (const o of prior) for (const pe of o.exercises) if (pe.eid === e.eid) prev.push(...workSets(pe.sets));
    if (!prev.length) continue;
    const cur = workSets(e.sets);
    if (x.type === "w") {
      const pb = max(prev.map((s) => e1rm(s.w, s.r))), cb = max(cur.map((s) => e1rm(s.w, s.r)));
      if (cb > pb + 1e-6) prs.push({ eid: e.eid, label: "Est. 1RM", v: cb });
      const pw = max(prev.map((s) => s.w || 0)), cw = max(cur.map((s) => s.w || 0));
      if (cw > pw + 1e-6) prs.push({ eid: e.eid, label: "Heaviest", v: cw, kind: "wd" });
    } else if (x.type !== "a") {
      const pm = max(prev.map((s) => setMetric(s, x.type))), cm = max(cur.map((s) => setMetric(s, x.type)));
      if (cm > pm + 1e-6) prs.push({ eid: e.eid, label: metricLabel(x.type), v: cm });
    }
  }
  return prs;
}
const fmtPR = (p) => (p.kind === "wd" ? fmtW(p.v) : fmtMetric(p.v, ex(p.eid).type));

/* ---------- UI primitives ---------- */
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 1800);
}
const haptic = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

function overlay(html, center) {
  const o = document.createElement("div");
  o.className = "overlay" + (center ? " center" : "");
  o.innerHTML = html;
  document.body.appendChild(o);
  requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add("open")));
  const close = () => { o.classList.remove("open"); setTimeout(() => o.remove(), 220); };
  return { o, close };
}
function actionSheet(title, actions) {
  return new Promise((res) => {
    const { o, close } = overlay(`<div class="action-sheet">
      <div class="action-group">${title ? `<div class="action-title">${esc(title)}</div>` : ""}
      ${actions.map((a, i) => `<button class="action ${a.danger ? "danger" : ""} ${a.on ? "on" : ""}" data-i="${i}">${esc(a.label)}</button>`).join("")}</div>
      <div class="action-group"><button class="action bold" data-i="-1">Cancel</button></div></div>`);
    o.addEventListener("click", (e) => {
      const b = e.target.closest("[data-i]");
      if (!b && e.target !== o) return;
      const i = b ? +b.dataset.i : -1;
      close();
      if (i >= 0 && actions[i].fn) actions[i].fn();
      res(i);
    });
  });
}
function dialog(title, msg, buttons) {
  return new Promise((res) => {
    const { o, close } = overlay(`<div class="dialog"><h3>${esc(title)}</h3>${msg ? `<p>${esc(msg)}</p>` : ""}
      <div class="btns">${buttons.map((b, i) => `<button class="btn block ${b.cls || ""}" data-i="${i}">${esc(b.label)}</button>`).join("")}</div></div>`, true);
    o.addEventListener("click", (e) => {
      const b = e.target.closest("[data-i]");
      if (!b && e.target !== o) return;
      close();
      res(b ? +b.dataset.i : -1);
    });
  });
}
const confirmDlg = async (title, msg, okLabel = "OK", danger = false) =>
  (await dialog(title, msg, [{ label: okLabel, cls: danger ? "danger" : "primary" }, { label: "Cancel" }])) === 0;

/* Sheets: full-screen panels with history integration (Android back button). */
const sheets = [];
function openSheet({ title, left, right, body, foot, flush, onClose }) {
  const el = document.createElement("div");
  el.className = "sheet";
  el.innerHTML = `<div class="sheet-head">
      <div class="side">${left ?? `<button class="btn ghost sm" data-action="closeSheet">Close</button>`}</div>
      <h3>${esc(title || "")}</h3>
      <div class="side r">${right || ""}</div></div>
    <div class="sheet-body ${flush ? "flush" : ""}"><div class="sheet-inner">${body || ""}</div></div>
    ${foot ? `<div class="sheet-foot"><div class="sheet-inner">${foot}</div></div>` : ""}`;
  document.body.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("open")));
  const s = { el, onClose };
  sheets.push(s);
  if (histOK) { try { history.pushState({ sheet: sheets.length }, ""); } catch (e) { histOK = false; } }
  document.body.style.overflow = "hidden";
  return s;
}
// Sheets use browser history (so Android's back button closes them) where the frame allows it.
let histOK = true;
function closeSheets(n = 1) {
  n = Math.min(n, sheets.length);
  if (n <= 0) return;
  if (histOK) { try { history.go(-n); return; } catch (e) { histOK = false; } }
  popSheetsTo(sheets.length - n);
}
function closeAllSheets() { closeSheets(sheets.length); }
window.addEventListener("popstate", () => popSheetsTo((history.state && history.state.sheet) || 0));
function popSheetsTo(depth) {
  while (sheets.length > depth) {
    const s = sheets.pop();
    s.el.classList.remove("open");
    setTimeout(() => s.el.remove(), 330);
    if (s.onClose) s.onClose();
  }
  if (!sheets.length) document.body.style.overflow = "";
}
try { if (history.state && history.state.sheet) history.replaceState(null, ""); } catch (e) { histOK = false; }

function autosize(el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; }

/* ---------- Charts ---------- */
function lineChart(points, fmtY) {
  if (points.length < 2) return `<div class="empty" style="padding:24px 10px">Log this exercise in two sessions to see a trend.</div>`;
  const W = 320, H = 130, top = 12, bot = 22;
  const ys = points.map((p) => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi === lo) { hi += 1; lo -= 1; }
  const padY = (hi - lo) * 0.15; lo -= padY; hi += padY;
  const x0 = points[0].x, x1 = points[points.length - 1].x || x0 + 1;
  const X = (x) => (x1 === x0 ? W / 2 : ((x - x0) / (x1 - x0)) * W);
  const Y = (y) => top + (1 - (y - lo) / (hi - lo)) * (H - top - bot);
  const d = points.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join("");
  const last = points[points.length - 1];
  const gid = "g" + uid();
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
    <defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity="0.28"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    <path d="${d}L${W},${H - bot}L0,${H - bot}Z" fill="url(#${gid})"/>
    <path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    <circle cx="${X(last.x)}" cy="${Y(last.y)}" r="3.5" fill="var(--accent)"/>
    <text class="axis-label" x="0" y="${H - 6}">${fmtDate(x0, { month: "short", day: "numeric" })}</text>
    <text class="axis-label" x="${W}" y="${H - 6}" text-anchor="end">${fmtDate(last.x, { month: "short", day: "numeric" })}</text>
    <text class="axis-label" x="0" y="10">${esc(fmtY(Math.max(...ys)))}</text>
  </svg>`;
}
function barChart(values, labels, highlightLast = true) {
  const W = 320, H = 120, bot = 18, gap = 6;
  const n = values.length, bw = (W - gap * (n - 1)) / n, hi = Math.max(...values, 1);
  return `<svg viewBox="0 0 ${W} ${H}">${values.map((v, i) => {
    const h = v ? Math.max(3, (v / hi) * (H - bot - 4)) : 2;
    const x = i * (bw + gap);
    const on = highlightLast && i === n - 1;
    return `<rect x="${x.toFixed(1)}" y="${(H - bot - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${on ? "var(--accent)" : v ? "var(--text)" : "var(--line)"}" opacity="${on || !v ? 1 : 0.22}"/>
      ${labels[i] ? `<text class="axis-label" x="${(x + bw / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle">${labels[i]}</text>` : ""}`;
  }).join("")}</svg>`;
}

/* ---------- Exercise search ---------- */
const SYN = { db: "dumbbell", bb: "barbell", kb: "kettlebell", bw: "bodyweight", ohp: "overhead press", rdl: "romanian deadlift", sldl: "stiff leg deadlift", bss: "bulgarian split squat", ez: "ez bar", lat: "lat", tri: "tricep", bi: "bicep", rdls: "romanian deadlift" };
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, "");
function filterExercises(q, muscle, equip) {
  let list = allExercises();
  if (muscle && muscle !== "All") list = list.filter((e) => e.muscle === muscle);
  if (equip && equip !== "All") list = list.filter((e) => e.equip === equip);
  const words = norm(q || "").split(/\s+/).filter(Boolean).map((w) => norm(SYN[w] || w).replace(/ /g, ""));
  if (words.length) {
    list = list.filter((e) => {
      const hay = norm(`${e.name} ${e.muscle} ${e.equip}`).replace(/ /g, "");
      return words.every((w) => hay.includes(w));
    });
    const first = words[0];
    list.sort((a, b) => {
      const as = norm(a.name).replace(/ /g, "").startsWith(first) ? 0 : 1;
      const bs = norm(b.name).replace(/ /g, "").startsWith(first) ? 0 : 1;
      return as - bs || a.name.localeCompare(b.name);
    });
  } else list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}
const initials = (name) => name.replace(/\(.*\)/, "").split(/[\s-]+/).filter((w) => /^[A-Za-z0-9]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
function exRowHTML(e, counts, selected) {
  const c = counts.get(e.id);
  return `<button class="ex-row ${selected ? "sel" : ""}" data-eid="${e.id}">
    <div class="avatar">${selected ? I.check.replace('stroke-width="2.6"', 'stroke-width="2.6" width="18" height="18"') : esc(initials(e.name))}</div>
    <div class="grow"><div class="title">${esc(e.name)}</div><div class="sub">${esc(e.muscle)}${e.custom ? " · Custom" : ""}</div></div>
    ${c ? `<span class="badge">${c}×</span>` : ""}</button>`;
}
function exListHTML(list, { counts, sel = new Set(), grouped, recent = [] }) {
  if (!list.length) return `<div class="empty"><b>No matches</b>Try another search, or create a custom exercise.</div>`;
  if (!grouped) return list.map((e) => exRowHTML(e, counts, sel.has(e.id))).join("");
  let html = "";
  if (recent.length) html += `<div class="ex-group">Recent</div>` + recent.map((id) => exRowHTML(ex(id), counts, sel.has(id))).join("");
  const groups = {};
  for (const e of list) (groups[e.muscle] = groups[e.muscle] || []).push(e);
  const order = [...MUSCLES, ...Object.keys(groups).filter((m) => !MUSCLES.includes(m))];
  for (const m of order) if (groups[m]) html += `<div class="ex-group">${esc(m)}</div>` + groups[m].map((e) => exRowHTML(e, counts, sel.has(e.id))).join("");
  return html;
}
function filterChipsHTML(muscle, equip) {
  const equips = [...new Set(allExercises().map((e) => e.equip))].sort();
  return `<label class="chip sel ${equip !== "All" ? "on" : ""}">${equip === "All" ? "Equipment" : esc(equip)} ${I.caret}
      <select data-filter="equip"><option value="All">All equipment</option>${equips.map((q) => `<option ${q === equip ? "selected" : ""}>${esc(q)}</option>`).join("")}</select></label>
    ${["All", ...MUSCLES].map((m) => `<button class="chip ${m === muscle ? "on" : ""}" data-muscle="${esc(m)}">${esc(m)}</button>`).join("")}`;
}

/* =========================================================
   Exercise picker (sheet)
   ========================================================= */
function openPicker({ title = "Add Exercises", multi = true, onDone }) {
  const sel = [];
  let q = "", muscle = "All", equip = "All";
  const counts = useCounts();
  const s = openSheet({
    title, flush: true,
    right: `<button class="btn ghost sm" data-pk="new">New</button>`,
    body: `<div class="search-wrap"><div class="search">${I.search}<input type="search" placeholder="Search ${EX.size} exercises" data-pk="q" autocomplete="off" autocorrect="off" spellcheck="false"></div></div>
      <div class="chips" data-pk="chips"></div><div class="ex-list" data-pk="list"></div>`,
    foot: multi ? `<button class="btn primary block" data-pk="add">Select exercises</button>` : "",
  });
  const el = s.el;
  const draw = () => {
    $('[data-pk="chips"]', el).innerHTML = filterChipsHTML(muscle, equip);
    const list = filterExercises(q, muscle, equip);
    const grouped = !q && muscle === "All";
    $('[data-pk="list"]', el).innerHTML = exListHTML(list, { counts, sel: new Set(sel), grouped, recent: grouped && equip === "All" ? recentExercises(6) : [] });
    const add = $('[data-pk="add"]', el);
    if (add) { add.textContent = sel.length ? `Add ${sel.length} exercise${sel.length > 1 ? "s" : ""}` : "Select exercises"; add.disabled = !sel.length; add.style.opacity = sel.length ? 1 : 0.4; }
  };
  draw();
  $('[data-pk="q"]', el).addEventListener("input", (e) => { q = e.target.value; draw(); $(".sheet-body", el).scrollTop = 0; });
  el.addEventListener("change", (e) => { if (e.target.dataset.filter === "equip") { equip = e.target.value; draw(); } });
  el.addEventListener("click", (e) => {
    const m = e.target.closest("[data-muscle]");
    if (m) { muscle = m.dataset.muscle; draw(); $(".sheet-body", el).scrollTop = 0; return; }
    const row = e.target.closest("[data-eid]");
    if (row) {
      const id = row.dataset.eid;
      haptic();
      if (!multi) { closeSheets(1); onDone([id]); return; }
      const k = sel.indexOf(id);
      k >= 0 ? sel.splice(k, 1) : sel.push(id);
      const y = $(".sheet-body", el).scrollTop;
      draw();
      $(".sheet-body", el).scrollTop = y;
      return;
    }
    const pk = e.target.closest("[data-pk]");
    if (!pk) return;
    if (pk.dataset.pk === "add" && sel.length) { closeSheets(1); onDone(sel.slice()); }
    if (pk.dataset.pk === "new") openCustomEditor(null, (c) => { if (multi) sel.push(c.id); q = ""; $('[data-pk="q"]', el).value = ""; draw(); });
  });
}

/* =========================================================
   Custom exercise editor
   ========================================================= */
const TYPE_LABELS = { w: "Weight & reps", b: "Bodyweight reps", a: "Assisted reps", t: "Duration", c: "Distance & time", wd: "Weight & distance" };
function openCustomEditor(existing, onSaved) {
  const c = existing ? clone(existing) : { id: "custom-" + uid(), name: "", muscle: "Chest", equip: "Barbell", type: "w" };
  const equips = [...new Set([...LIBRARY.map((e) => e.equip), "Other"])].sort();
  const s = openSheet({
    title: existing ? "Edit Exercise" : "New Exercise",
    right: `<button class="btn ghost sm" data-ce="save">Save</button>`,
    body: `<div class="field"><label>Name</label><input class="input" data-ce="name" value="${esc(c.name)}" placeholder="e.g. Incline Hammer Press" /></div>
      <div class="field"><label>Muscle group</label><select class="input" data-ce="muscle">${MUSCLES.map((m) => `<option ${m === c.muscle ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></div>
      <div class="field"><label>Equipment</label><select class="input" data-ce="equip">${equips.map((m) => `<option ${m === c.equip ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></div>
      <div class="field"><label>Tracking</label><select class="input" data-ce="type">${Object.entries(TYPE_LABELS).map(([k, v]) => `<option value="${k}" ${k === c.type ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      ${existing ? `<button class="btn danger block" data-ce="delete" style="margin-top:20px">Delete exercise</button>` : ""}`,
  });
  const el = s.el;
  if (!existing) setTimeout(() => $('[data-ce="name"]', el).focus(), 350);
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-ce]");
    if (!b) return;
    if (b.dataset.ce === "save") {
      c.name = $('[data-ce="name"]', el).value.trim();
      c.muscle = $('[data-ce="muscle"]', el).value;
      c.equip = $('[data-ce="equip"]', el).value;
      c.type = $('[data-ce="type"]', el).value;
      if (!c.name) { $('[data-ce="name"]', el).classList.add("shake"); setTimeout(() => $('[data-ce="name"]', el).classList.remove("shake"), 600); return; }
      const i = S.custom.findIndex((x) => x.id === c.id);
      i >= 0 ? (S.custom[i] = c) : S.custom.push(c);
      indexExercises(); save();
      closeSheets(1);
      toast(existing ? "Exercise updated" : "Exercise created");
      onSaved && onSaved(c);
      render();
    }
    if (b.dataset.ce === "delete") {
      if (!(await confirmDlg("Delete exercise?", "It will be removed from the library. Past workouts keep their sets.", "Delete", true))) return;
      S.custom = S.custom.filter((x) => x.id !== c.id);
      indexExercises(); save();
      closeSheets(2);
      render();
    }
  });
}

/* =========================================================
   Exercise detail (sheet)
   ========================================================= */
function openExerciseDetail(id) {
  const x = ex(id);
  const hist = exerciseHistory(id);
  const type = x.type;
  const all = hist.flatMap((h) => workSets(h.sets));
  let stats = "";
  if (type === "w") {
    const best = all.reduce((b, s) => (e1rm(s.w, s.r) > e1rm(b?.w, b?.r) ? s : b), null);
    stats = `<div class="stats two">
      <div class="stat"><div class="v">${best ? fmtNum(wOut(e1rm(best.w, best.r)), 1) : "—"}</div><div class="k">Est. 1RM (${wUnit()})</div></div>
      <div class="stat"><div class="v">${all.length ? fmtNum(wOut(max(all.map((s) => s.w || 0))), 1) : "—"}</div><div class="k">Heaviest (${wUnit()})</div></div>
      <div class="stat"><div class="v">${best ? esc(fmtSet(best, type, true)) : "—"}</div><div class="k">Best set</div></div>
      <div class="stat"><div class="v">${hist.length}</div><div class="k">Sessions</div></div></div>`;
  } else {
    stats = `<div class="stats two">
      <div class="stat"><div class="v">${all.length ? esc(fmtMetric(max(all.map((s) => setMetric(s, type))), type)) : "—"}</div><div class="k">${metricLabel(type)}</div></div>
      <div class="stat"><div class="v">${hist.length}</div><div class="k">Sessions</div></div></div>`;
  }
  const pts = hist.slice().reverse().map((h) => ({ x: h.wo.start, y: sessionMetric(h.sets, type) })).filter((p) => p.y > 0);
  const chart = `<div class="chart-card"><div class="h"><b>${metricLabel(type)}</b><span>${pts.length} sessions</span></div>${lineChart(pts.map((p) => ({ x: p.x, y: type === "w" || type === "wd" ? wOut(p.y) : type === "c" ? dOut(p.y, type) : p.y })), (v) => (type === "t" ? fmtDur(v) : fmtNum(v, 1)))}</div>`;
  let records = "";
  if (type === "w" && all.length) {
    const reps = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15];
    const rows = reps.map((r) => { const m = max(all.filter((s) => s.r === r).map((s) => s.w || 0)); return m ? `<div class="row"><div class="grow">${r} rep${r > 1 ? "s" : ""}</div><div class="right num">${fmtW(m)}</div></div>` : ""; }).join("");
    if (rows) records = `<div class="section-label">Rep records</div><div class="list">${rows}</div>`;
  }
  const histHTML = hist.length
    ? hist.map((h) => `<div class="detail-ex"><h4 style="display:flex;justify-content:space-between"><span>${fmtDate(h.wo.start)}</span><span class="muted" style="font-weight:400;font-size:13px">${esc(h.wo.name)}</span></h4>
        ${((lb) => h.sets.map((s, i) => `<div class="s"><span class="i">${lb[i]}</span><span>${esc(fmtSet(s, type))}</span>${type === "w" && s.r ? `<span class="orm">${fmtNum(wOut(e1rm(s.w, s.r)), 1)}</span>` : ""}</div>`).join(""))(setLabels(h.sets))}</div>`).join("")
    : `<div class="empty"><b>No history yet</b>Sets you log will appear here.</div>`;
  openSheet({
    title: x.name,
    right: x.custom ? `<button class="btn ghost sm" data-action="editCustom" data-id="${x.id}">Edit</button>` : "",
    body: `<p class="muted" style="margin:0 2px 14px">${esc(x.muscle)} · ${esc(x.equip)} · ${TYPE_LABELS[type]}</p>${stats}${chart}${records}<div class="section-label">History</div>${histHTML}`,
  });
}

/* =========================================================
   Active workout
   ========================================================= */
let rest = null;
const timeOfDayName = () => { const h = new Date().getHours(); return h < 5 ? "Night Workout" : h < 12 ? "Morning Workout" : h < 17 ? "Afternoon Workout" : h < 21 ? "Evening Workout" : "Night Workout"; };

async function ensureNoActive() {
  if (!S.active) return true;
  const i = await dialog("Workout in progress", "You already have a workout going.", [{ label: "Resume current", cls: "primary" }, { label: "Discard and start new", cls: "danger" }]);
  if (i === 1) { discardActive(); return true; }
  if (i === 0) { tab = "workout"; closeAllSheets(); render(); }
  return false;
}
function newActive(name, items) {
  S.active = {
    id: uid(), name, start: Date.now(), note: "",
    exercises: items.map((it) => ({ eid: it.eid, sets: Array.from({ length: Math.max(1, it.sets || 1) }, () => ({})) })),
  };
  rest = null;
  save();
  tab = "workout";
  render();
  scrollTo(0, 0);
  updateWake();
}
async function startEmpty() { if (await ensureNoActive()) newActive(timeOfDayName(), []); }
async function startTemplate(t) { if (await ensureNoActive()) { newActive(t.name, t.items); closeAllSheets(); } }
async function repeatWorkout(w) { if (await ensureNoActive()) { newActive(w.name, w.exercises.map((e) => ({ eid: e.eid, sets: e.sets.length }))); closeAllSheets(); } }
function discardActive() { S.active = null; rest = null; save(); updateWake(); render(); }

function activeVolume() { return S.active.exercises.reduce((v, e) => { const t = ex(e.eid).type; return v + e.sets.reduce((a, s) => a + (s.done ? setVolume(s, t) : 0), 0); }, 0); }
const activeDone = () => S.active.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);

function viewActive() {
  const a = S.active;
  return `<div class="wo-head">
      <input class="wo-name" data-bind="name" value="${esc(a.name)}" aria-label="Workout name" />
      <button class="icon-btn" data-action="workoutMenu">${I.more}</button>
      <button class="btn primary sm" data-action="finish">${a.editingId ? "Save" : "Finish"}</button>
    </div>
    <div class="wo-meta"><span class="timer num" id="elapsed">${a.editingId ? "Editing" : fmtDur((Date.now() - a.start) / 1000)}</span><span class="num" id="wo-vol">${fmtVol(activeVolume())}</span><span class="num" id="wo-sets">${activeDone()} set${activeDone() === 1 ? "" : "s"}</span></div>
    <textarea class="wo-note" rows="1" data-bind="note" placeholder="Add a note">${esc(a.note || "")}</textarea>
    ${a.exercises.length ? a.exercises.map(exCardHTML).join("") : `<div class="empty"><b>Empty workout</b>Add exercises to get started.</div>`}
    <div class="wo-actions">
      <button class="btn block" data-action="addExercises">${I.plus} Add exercises</button>
      <button class="btn danger block" data-action="cancelWorkout">${a.editingId ? "Discard changes" : "Cancel workout"}</button>
    </div>`;
}
function exCardHTML(e, i) {
  const x = ex(e.eid);
  const cs = cols(x.type);
  const single = cs.length === 1 ? "single" : "";
  const prev = lastSetsFor(e.eid, S.active.editingId || S.active.id);
  const restSec = e.rest ?? S.settings.rest;
  const labels = setLabels(e.sets);
  return `<div class="ex-card" data-ex="${i}">
    <div class="ex-top">
      <button class="ex-title" data-action="exDetail" data-id="${esc(x.id)}">${esc(x.name)}<span class="sub">${esc(x.muscle)}${S.settings.autoRest ? ` · Rest ${restSec ? fmtDur(restSec) : "off"}` : ""}</span></button>
      <button class="icon-btn" data-action="exMenu" data-ex="${i}">${I.more}</button>
    </div>
    ${e.note != null ? `<textarea class="wo-note ex-note" rows="1" data-bind="exnote" data-ex="${i}" placeholder="Exercise note">${esc(e.note)}</textarea>` : ""}
    <div class="sets-head ${single}"><span>Set</span><span>Previous</span>${cs.map((c) => `<span>${esc(c.label)}</span>`).join("")}<span></span></div>
    ${e.sets.map((s, j) => {
      const num = labels[j];
      const p = prev && prev[j];
      const ph = p || e.sets[j - 1];
      return `<div class="set-row ${single} ${s.done ? "done" : ""}" data-ex="${i}" data-set="${j}">
        <button class="set-num k-${s.k || "n"}" data-action="setMenu">${num}</button>
        <div class="prev" data-action="copyPrev">${p ? esc(fmtSet(p, x.type, true)) : "—"}</div>
        ${cs.map((c) => `<input data-field="${c.f}" inputmode="${c.kind === "w" || c.kind === "d" ? "decimal" : "numeric"}" placeholder="${ph ? esc(fieldOut(ph, c, x.type)) : c.kind === "t" ? "0:00" : ""}" value="${esc(fieldOut(s, c, x.type))}" autocomplete="off" enterkeyhint="next" />`).join("")}
        <button class="check" data-action="toggleSet" aria-label="Complete set">${I.check}</button>
      </div>`;
    }).join("")}
    <button class="add-set" data-action="addSet" data-ex="${i}">+ Add set</button>
  </div>`;
}
function rowCtx(el) {
  const row = el.closest(".set-row");
  if (!row || !S.active) return null;
  const i = +row.dataset.ex, j = +row.dataset.set;
  const e = S.active.exercises[i];
  if (!e) return null;
  return { row, i, j, e, s: e.sets[j], x: ex(e.eid) };
}
function rerenderKeep() { const y = scrollY; render(); scrollTo(0, y); }
function updateActiveMeta() {
  const v = $("#wo-vol"), n = $("#wo-sets");
  if (v) v.textContent = fmtVol(activeVolume());
  if (n) { const d = activeDone(); n.textContent = `${d} set${d === 1 ? "" : "s"}`; }
}

/* ---------- Rest timer ---------- */
let actx = null;
function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
  } catch (e) {}
}
function beep() {
  if (!actx || !S.settings.sound) return;
  const t = actx.currentTime;
  [0, 0.2, 0.4].forEach((d, i) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = "sine";
    o.frequency.value = i === 2 ? 1320 : 880;
    o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0.0001, t + d);
    g.gain.exponentialRampToValueAtTime(0.3, t + d + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.16);
    o.start(t + d); o.stop(t + d + 0.18);
  });
}
function startRest(sec) {
  if (!sec) return;
  rest = { end: Date.now() + sec * 1000, total: sec };
  if (S.active) { S.active.rest = rest; saveSoon(); }
  renderFloater();
}
function stopRest() { rest = null; if (S.active) { delete S.active.rest; saveSoon(); } renderFloater(); }

function renderFloater() {
  const f = $("#floater");
  let html = "";
  if (S.active && tab !== "workout") {
    html += `<button class="resume-bar tap" data-action="goWorkout"><div class="grow"><div class="title">${esc(S.active.name)}</div><div class="sub" id="resume-t">${S.active.editingId ? "Editing" : fmtDur((Date.now() - S.active.start) / 1000)}</div></div>${I.chev}</button>`;
  }
  if (rest) {
    html += `<div class="rest-bar"><div class="t" id="rest-t">${fmtDur((rest.end - Date.now()) / 1000)}<small>Rest</small></div>
      <button class="btn sm" data-action="restAdj" data-d="-15">−15</button>
      <button class="btn sm" data-action="restAdj" data-d="15">+15</button>
      <button class="btn sm primary" data-action="restSkip">Skip</button>
      <div class="progress" id="rest-p" style="width:${Math.max(0, ((rest.end - Date.now()) / (rest.total * 1000)) * 100)}%"></div></div>`;
  }
  f.innerHTML = html;
}
function tick() {
  if (S.active && !S.active.editingId) {
    const t = fmtDur((Date.now() - S.active.start) / 1000);
    const el = $("#elapsed"); if (el) el.textContent = t;
    const r = $("#resume-t"); if (r) r.textContent = t;
  }
  if (rest) {
    const left = rest.end - Date.now();
    if (left <= 0) {
      rest = null;
      if (S.active) { delete S.active.rest; saveSoon(); }
      beep();
      haptic([200, 100, 200]);
      toast("Rest complete");
      renderFloater();
      return;
    }
    const t = $("#rest-t"); if (t) t.firstChild.textContent = fmtDur(left / 1000);
    const p = $("#rest-p"); if (p) p.style.width = `${(left / (rest.total * 1000)) * 100}%`;
  }
}

/* ---------- Wake lock ---------- */
let wakeLock = null;
async function updateWake() {
  const want = !!(S.active && S.settings.wake && document.visibilityState === "visible");
  if (want && !wakeLock && "wakeLock" in navigator) {
    try { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); } catch (e) {}
  } else if (!want && wakeLock) { try { await wakeLock.release(); } catch (e) {} wakeLock = null; }
}

/* ---------- Finish ---------- */
const cleanSet = (s) => { const o = {}; for (const k of ["k", "w", "r", "t", "d"]) if (s[k] != null && s[k] !== "" && !(k === "k" && s[k] === "n")) o[k] = s[k]; return o; };
async function finishWorkout() {
  const a = S.active;
  const exs = a.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length);
  const total = a.exercises.reduce((n, e) => n + e.sets.length, 0);
  const done = exs.reduce((n, e) => n + e.sets.length, 0);
  if (!done) {
    const i = await dialog("No completed sets", "Tap the check next to a set to complete it.", [{ label: "Keep training", cls: "primary" }, { label: "Discard workout", cls: "danger" }]);
    if (i === 1) discardActive();
    return;
  }
  const msg = done < total ? `${total - done} unfinished set${total - done > 1 ? "s" : ""} will be discarded.` : "Nice work. Ready to wrap up?";
  if (!(await confirmDlg(a.editingId ? "Save changes?" : "Finish workout?", msg, a.editingId ? "Save" : "Finish"))) return;
  const w = {
    id: a.editingId || a.id,
    name: a.name.trim() || "Workout",
    start: a.start,
    end: a.editingId ? a.end : Date.now(),
    note: (a.note || "").trim() || undefined,
    exercises: exs.map((e) => ({ eid: e.eid, note: (e.note || "").trim() || undefined, rest: e.rest, sets: e.sets.map(cleanSet) })),
  };
  w.prs = computePRs(w);
  const idx = S.workouts.findIndex((o) => o.id === w.id);
  idx >= 0 ? (S.workouts[idx] = w) : S.workouts.push(w);
  S.workouts.sort((p, q) => q.start - p.start);
  const editing = !!a.editingId;
  S.active = null;
  rest = null;
  save();
  updateWake();
  render();
  if (editing) toast("Workout updated");
  else showSummary(w);
}
function showSummary(w) {
  const counts = S.workouts.length;
  openSheet({
    title: "",
    left: "",
    right: `<button class="btn ghost sm" data-action="closeSheet">Done</button>`,
    body: `<div class="done-hero"><div class="ring">${I.check}</div><h2>Workout complete</h2><p>That's workout #${counts}. Keep it rolling.</p></div>
      <div class="stats" style="margin-top:18px">
        <div class="stat"><div class="v">${fmtLong(w.end - w.start)}</div><div class="k">Duration</div></div>
        <div class="stat"><div class="v">${fmtInt(wOut(workoutVolume(w)))}</div><div class="k">Volume (${wUnit()})</div></div>
        <div class="stat"><div class="v">${workoutSets(w)}</div><div class="k">Sets</div></div></div>
      ${w.prs.length ? `<div class="section-label">Personal records</div><div class="list">${w.prs.map((p) => `<div class="row"><div class="grow"><div class="title">${esc(ex(p.eid).name)}</div><div class="sub">${esc(p.label)}</div></div><div class="right accent num" style="font-weight:600">${esc(fmtPR(p))}</div></div>`).join("")}</div>` : ""}
      <div class="section-label">Exercises</div>${workoutLinesHTML(w, 99)}`,
  });
}

/* =========================================================
   Templates
   ========================================================= */
function openTemplateEditor(existing, prefill) {
  const t = existing ? clone(existing) : { id: uid(), name: prefill?.name || "", items: prefill?.items || [] };
  const s = openSheet({
    title: existing ? "Edit Template" : "New Template",
    right: `<button class="btn ghost sm" data-te="save">Save</button>`,
    body: `<div class="field"><input class="input" data-te="name" value="${esc(t.name)}" placeholder="Template name" /></div><div data-te="items"></div>
      <button class="btn block" data-te="add" style="margin-top:12px">${I.plus} Add exercises</button>
      ${existing ? `<button class="btn danger block" data-te="delete" style="margin-top:8px">Delete template</button>` : ""}`,
  });
  const el = s.el;
  const draw = () => {
    $('[data-te="items"]', el).innerHTML = t.items.length
      ? `<div class="list">${t.items.map((it, i) => `<div class="row"><div class="grow"><div class="title">${esc(ex(it.eid).name)}</div><div class="sub">${esc(ex(it.eid).muscle)}</div></div>
          <div class="stepper"><button data-te="dec" data-i="${i}">−</button><span>${it.sets}</span><button data-te="inc" data-i="${i}">+</button></div>
          <button class="icon-btn" data-te="rm" data-i="${i}">${I.x}</button></div>`).join("")}</div>`
      : `<div class="empty">No exercises yet.</div>`;
  };
  draw();
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-te]");
    if (!b) return;
    const i = +b.dataset.i;
    switch (b.dataset.te) {
      case "inc": t.items[i].sets = Math.min(20, t.items[i].sets + 1); draw(); break;
      case "dec": t.items[i].sets = Math.max(1, t.items[i].sets - 1); draw(); break;
      case "rm": t.items.splice(i, 1); draw(); break;
      case "add": openPicker({ onDone: (ids) => { ids.forEach((eid) => t.items.push({ eid, sets: 3 })); draw(); } }); break;
      case "save": {
        t.name = $('[data-te="name"]', el).value.trim() || "Untitled";
        if (!t.items.length) { toast("Add at least one exercise"); return; }
        const k = S.templates.findIndex((x) => x.id === t.id);
        k >= 0 ? (S.templates[k] = t) : S.templates.push(t);
        save(); closeSheets(1); render(); toast("Template saved");
        break;
      }
      case "delete":
        if (await confirmDlg("Delete template?", `“${t.name}” will be removed.`, "Delete", true)) {
          S.templates = S.templates.filter((x) => x.id !== t.id);
          save(); closeSheets(1); render();
        }
        break;
    }
  });
}
function templateFrom(w) { return { name: w.name, items: w.exercises.map((e) => ({ eid: e.eid, sets: e.sets.length })) }; }

/* =========================================================
   Views
   ========================================================= */
let tab = "workout";
let exQ = "", exMuscle = "All", exEquip = "All";
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let installEvt = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if (tab === "settings" || tab === "workout") render(); });

function weekStats() {
  const ws = startOfWeek(Date.now());
  const list = S.workouts.filter((w) => w.start >= ws);
  return { count: list.length, vol: list.reduce((v, w) => v + workoutVolume(w), 0) };
}
function streakWeeks() {
  if (!S.workouts.length) return 0;
  const weeks = new Set(S.workouts.map((w) => startOfWeek(w.start)));
  let cur = startOfWeek(Date.now());
  if (!weeks.has(cur)) cur = startOfWeek(cur - DAY);
  let n = 0;
  while (weeks.has(cur)) { n++; cur = startOfWeek(cur - DAY); }
  return n;
}

function viewWorkout() {
  if (S.active) return viewActive();
  const h = new Date().getHours();
  const hello = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const wk = weekStats();
  const showInstall = !isStandalone() && !S.hideInstall;
  return `<div class="page-head"><h1 class="page-title">Workout</h1><span class="muted" style="font-size:14px">${fmtDate(Date.now(), { weekday: "long", month: "short", day: "numeric" })}</span></div>
    ${showInstall ? `<div class="card" style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><div style="flex:1"><div style="font-weight:600">Install Lift on your phone</div><div class="muted" style="font-size:13px">Full screen, offline, one tap away.</div></div><button class="btn sm primary" data-action="goSettings">How</button><button class="icon-btn" data-action="hideInstall">${I.x}</button></div>` : ""}
    <div class="hero">
      <div><h2>${hello}</h2><p>${wk.count ? `${wk.count} workout${wk.count > 1 ? "s" : ""} this week · ${fmtVol(wk.vol)}` : "No workouts yet this week. Let's change that."}</p></div>
      <button class="btn primary block" data-action="startEmpty">${I.plus} Start empty workout</button>
    </div>
    <div class="section-label" style="display:flex;justify-content:space-between;align-items:center"><span>Templates</span><button class="btn ghost sm" style="height:24px;padding:0" data-action="newTemplate">New</button></div>
    <div class="tpl-grid">
      ${S.templates.map((t) => `<button class="tpl tap" data-action="startTemplate" data-id="${t.id}">
        <div class="name">${esc(t.name)}</div>
        <div class="ex">${t.items.map((i) => esc(ex(i.eid).name.replace(/ \(.*\)$/, ""))).join(", ")}</div>
        <span class="more icon-btn" data-action="templateMenu" data-id="${t.id}">${I.more}</span></button>`).join("")}
      <button class="tpl add" data-action="newTemplate">${I.plus}<span style="font-size:14px">New template</span></button>
    </div>`;
}

function workoutLinesHTML(w, limit = 6) {
  const lines = w.exercises.slice(0, limit).map((e) => {
    const x = ex(e.eid);
    const ws = workSets(e.sets);
    const best = ws.reduce((b, s) => (setMetric(s, x.type) > (b ? setMetric(b, x.type) : -1) ? s : b), null);
    return `<div><span class="n">${e.sets.length} × ${esc(x.name)}</span><span class="b">${best ? esc(fmtSet(best, x.type)) : ""}</span></div>`;
  }).join("");
  const more = w.exercises.length > limit ? `<div class="muted">+${w.exercises.length - limit} more</div>` : "";
  return `<div class="wo-card" style="padding:12px 16px"><div class="lines">${lines}${more}</div></div>`;
}

function viewHistory() {
  const ws = S.workouts;
  const head = `<div class="page-head"><h1 class="page-title">History</h1></div>`;
  if (!ws.length) return head + `<div class="empty" style="padding-top:80px"><b>No workouts yet</b>Finished workouts will show up here.</div>`;
  const wk = weekStats();
  const nowW = startOfWeek(Date.now());
  const weeks = Array.from({ length: 10 }, (_, i) => startOfWeek(nowW - (9 - i) * 7 * DAY + DAY));
  const vols = weeks.map((s) => ws.filter((w) => startOfWeek(w.start) === s).reduce((v, w) => v + wOut(workoutVolume(w)), 0));
  const cnts = weeks.map((s) => ws.filter((w) => startOfWeek(w.start) === s).length);
  const showVol = vols.some((v) => v > 0);
  const labels = weeks.map((s, i) => (i % 3 === 0 || i === 9 ? fmtDate(s, { month: "numeric", day: "numeric" }) : ""));
  let html = head + `<div class="stats">
      <div class="stat"><div class="v">${wk.count}</div><div class="k">This week</div></div>
      <div class="stat"><div class="v">${streakWeeks()}</div><div class="k">Week streak</div></div>
      <div class="stat"><div class="v">${ws.length}</div><div class="k">Total</div></div></div>
    <div class="chart-card"><div class="h"><b>${showVol ? "Weekly volume" : "Workouts per week"}</b><span>Last 10 weeks</span></div>${barChart(showVol ? vols : cnts, labels)}</div>`;
  let month = "";
  for (const w of ws) {
    const m = fmtDate(w.start, { month: "long", year: "numeric" });
    if (m !== month) { month = m; html += `<div class="section-label">${esc(m)}</div>`; }
    const pr = (w.prs || []).length;
    html += `<button class="wo-card tap" data-action="openWorkout" data-id="${w.id}">
      <div class="top"><span class="name">${esc(w.name)}</span><span class="date">${fmtDate(w.start)}</span></div>
      <div class="meta"><span>${fmtLong(w.end - w.start)}</span><span>${fmtVol(workoutVolume(w))}</span>${pr ? `<span class="pr">${pr} PR${pr > 1 ? "s" : ""}</span>` : ""}</div>
      <div class="lines">${w.exercises.slice(0, 5).map((e) => { const x = ex(e.eid); const b = workSets(e.sets).reduce((b, s) => (setMetric(s, x.type) > (b ? setMetric(b, x.type) : -1) ? s : b), null); return `<div><span class="n">${e.sets.length} × ${esc(x.name)}</span><span class="b">${b ? esc(fmtSet(b, x.type)) : ""}</span></div>`; }).join("")}
      ${w.exercises.length > 5 ? `<div class="muted">+${w.exercises.length - 5} more</div>` : ""}</div></button>`;
  }
  return html;
}

function openWorkoutDetail(id) {
  const w = S.workouts.find((x) => x.id === id);
  if (!w) return;
  const prSet = new Set((w.prs || []).map((p) => p.eid));
  openSheet({
    title: w.name,
    right: `<button class="icon-btn" data-action="historyMenu" data-id="${w.id}">${I.more}</button>`,
    body: `<p class="muted" style="margin:0 2px 14px">${fmtDate(w.start, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · ${fmtTime(w.start)}</p>
      <div class="stats">
        <div class="stat"><div class="v">${fmtLong(w.end - w.start)}</div><div class="k">Duration</div></div>
        <div class="stat"><div class="v">${fmtInt(wOut(workoutVolume(w)))}</div><div class="k">Volume (${wUnit()})</div></div>
        <div class="stat"><div class="v">${(w.prs || []).length}</div><div class="k">PRs</div></div></div>
      ${w.note ? `<div class="card" style="margin-top:10px;white-space:pre-wrap">${esc(w.note)}</div>` : ""}
      ${w.exercises.map((e) => {
        const x = ex(e.eid);
        const lb = setLabels(e.sets);
        return `<div class="detail-ex"><h4 data-action="exDetail" data-id="${esc(x.id)}">${esc(x.name)}${prSet.has(e.eid) ? '<span class="tag-pr">PR</span>' : ""}</h4>
          ${e.note ? `<p class="muted" style="margin:-4px 0 8px;font-size:14px">${esc(e.note)}</p>` : ""}
          ${e.sets.map((s, i) => `<div class="s"><span class="i">${lb[i]}</span><span>${esc(fmtSet(s, x.type))}</span>${x.type === "w" && s.r && s.k !== "w" ? `<span class="orm">1RM ${fmtNum(wOut(e1rm(s.w, s.r)), 1)}</span>` : ""}</div>`).join("")}</div>`;
      }).join("")}`,
    foot: `<button class="btn primary block" data-action="repeatWorkout" data-id="${w.id}">${I.play} Repeat workout</button>`,
  });
}

function viewExercises() {
  return `<div class="page-head"><h1 class="page-title">Exercises</h1><button class="round-btn" data-action="newCustom" aria-label="New exercise">${I.plus}</button></div>
    <div class="search" style="margin:0 0 2px">${I.search}<input type="search" id="ex-q" placeholder="Search ${EX.size} exercises" value="${esc(exQ)}" autocomplete="off" autocorrect="off" spellcheck="false"></div>
    <div class="chips" id="ex-chips" style="margin:0 -18px">${filterChipsHTML(exMuscle, exEquip)}</div>
    <div id="ex-list" style="margin:0 -18px" class="ex-list"></div>`;
}
function drawExerciseList() {
  const el = $("#ex-list");
  if (!el) return;
  const list = filterExercises(exQ, exMuscle, exEquip);
  el.innerHTML = exListHTML(list, { counts: useCounts(), grouped: !exQ && exMuscle === "All" });
  $("#ex-chips").innerHTML = filterChipsHTML(exMuscle, exEquip);
}

function viewSettings() {
  const st = S.settings;
  const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${st[key] === v ? "on" : ""}" data-action="setSetting" data-key="${key}" data-val="${v}">${l}</button>`).join("")}</div>`;
  const sw = (key) => `<button class="switch ${st[key] ? "on" : ""}" data-action="toggleSetting" data-key="${key}" aria-pressed="${!!st[key]}"></button>`;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const install = isStandalone() ? "" : `<div class="section-label">Install on your phone</div><div class="card">
      ${installEvt ? `<button class="btn primary block" data-action="install">Install Lift</button>` : ios
        ? `<ol class="install-steps"><li>Open this page in <b>Safari</b></li><li>Tap the <b>Share</b> button</li><li>Choose <b>Add to Home Screen</b></li><li>Tap <b>Add</b>. Lift opens full-screen and works offline.</li></ol>`
        : `<ol class="install-steps"><li>Open this page in <b>Chrome</b></li><li>Tap the <b>⋮</b> menu</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b></li></ol>`}</div>`;
  return `<div class="page-head"><h1 class="page-title">Settings</h1></div>
    ${install}
    <div class="section-label">Units & display</div>
    <div class="list">
      <div class="row"><div class="grow">Units</div>${seg("unit", [["kg", "kg · km"], ["lb", "lb · mi"]])}</div>
      <div class="row"><div class="grow">Theme</div>${seg("theme", [["auto", "Auto"], ["dark", "Dark"], ["light", "Light"]])}</div>
    </div>
    <div class="section-label">Workout</div>
    <div class="list">
      <button class="row" data-action="pickRest"><div class="grow">Default rest timer</div><div class="right">${st.rest ? fmtDur(st.rest) : "Off"} ${I.chev}</div></button>
      <div class="row"><div class="grow">Auto-start rest timer</div>${sw("autoRest")}</div>
      <div class="row"><div class="grow">Timer sound</div>${sw("sound")}</div>
      ${"wakeLock" in navigator ? `<div class="row"><div class="grow">Keep screen on during workouts</div>${sw("wake")}</div>` : ""}
    </div>
    <div class="section-label">Data</div>
    <div class="list">
      <button class="row" data-action="exportJSON"><div class="grow">Back up data</div><div class="right">JSON ${I.chev}</div></button>
      <button class="row" data-action="importJSON"><div class="grow">Restore from backup</div><div class="right">${I.chev}</div></button>
      <button class="row" data-action="exportCSV"><div class="grow">Export workouts</div><div class="right">CSV ${I.chev}</div></button>
      <button class="row" data-action="resetAll"><div class="grow" style="color:var(--danger)">Erase all data</div></button>
    </div>
    <p class="foot-note">Lift ${VERSION} · ${EX.size} exercises · ${S.workouts.length} workouts<br/>Your data is stored privately on this device.</p>`;
}

const VIEWS = { workout: viewWorkout, history: viewHistory, exercises: viewExercises, settings: viewSettings };
function render() {
  $$(".tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.tab === tab);
    const dot = t.querySelector(".dot");
    const want = t.dataset.tab === "workout" && S.active;
    if (want && !dot) t.insertAdjacentHTML("beforeend", '<span class="dot"></span>');
    if (!want && dot) dot.remove();
  });
  $("#view").innerHTML = VIEWS[tab]();
  if (tab === "exercises") drawExerciseList();
  $$("#view textarea").forEach(autosize);
  renderFloater();
}
function applyTheme() {
  let t = S.settings.theme;
  if (t === "auto") t = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  document.documentElement.dataset.theme = t;
  const m = $('meta[name="theme-color"]');
  if (m) m.content = t === "light" ? "#f5f5f3" : "#0a0a0b";
}

/* =========================================================
   Data import/export
   ========================================================= */
async function shareOrDownload(name, text, mime) {
  const blob = new Blob([text], { type: mime });
  try {
    const file = new File([blob], name, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
  } catch (e) { if (e.name === "AbortError") return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
const stamp = () => new Date().toISOString().slice(0, 10);
function exportCSV() {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["Date", "Workout", "Exercise", "Set", "Set Type", `Weight (${wUnit()})`, "Reps", `Distance`, "Duration (s)", "Notes"]];
  for (const w of S.workouts.slice().reverse()) for (const e of w.exercises) {
    const x = ex(e.eid);
    e.sets.forEach((s, i) => rows.push([new Date(w.start).toISOString(), w.name, x.name, i + 1, { w: "Warm-up", d: "Drop", f: "Failure" }[s.k] || "Normal",
      s.w != null ? fmtNum(wOut(s.w)) : "", s.r ?? "", s.d != null ? `${fmtNum(dOut(s.d, x.type))} ${dUnit(x.type)}` : "", s.t ?? "", e.note || ""]));
  }
  shareOrDownload(`lift-workouts-${stamp()}.csv`, rows.map((r) => r.map(q).join(",")).join("\n"), "text/csv");
}
function importJSON() {
  const inp = document.createElement("input");
  inp.type = "file";
  inp.accept = "application/json,.json";
  inp.onchange = async () => {
    const f = inp.files[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!d || !Array.isArray(d.workouts) || !d.settings) throw new Error("bad");
      if (!(await confirmDlg("Restore backup?", `This replaces everything on this device with ${d.workouts.length} workouts from the backup.`, "Restore", true))) return;
      const def = defaults();
      S = { ...def, ...d, settings: { ...def.settings, ...d.settings } };
      rest = S.active && S.active.rest && S.active.rest.end > Date.now() ? S.active.rest : null;
      indexExercises(); save(); applyTheme(); render();
      toast("Backup restored");
    } catch (e) { toast("That file isn't a Lift backup"); }
  };
  inp.click();
}

/* =========================================================
   Actions (event delegation)
   ========================================================= */
const REST_OPTS = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
const ACTIONS = {
  closeSheet: () => closeSheets(1),
  goWorkout: () => { tab = "workout"; render(); scrollTo(0, 0); },
  goSettings: () => { tab = "settings"; render(); scrollTo(0, 0); },
  hideInstall: () => { S.hideInstall = true; save(); render(); },
  install: async () => { if (installEvt) { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; render(); } },
  startEmpty: () => startEmpty(),
  startTemplate: (el) => { const t = S.templates.find((x) => x.id === el.dataset.id); if (t) startTemplate(t); },
  newTemplate: () => openTemplateEditor(null),
  templateMenu: (el) => {
    const t = S.templates.find((x) => x.id === el.dataset.id);
    if (!t) return;
    actionSheet(t.name, [
      { label: "Start workout", fn: () => startTemplate(t) },
      { label: "Edit template", fn: () => openTemplateEditor(t) },
      { label: "Duplicate", fn: () => { S.templates.push({ ...clone(t), id: uid(), name: t.name + " copy" }); save(); render(); } },
      { label: "Delete", danger: true, fn: async () => { if (await confirmDlg("Delete template?", `“${t.name}” will be removed.`, "Delete", true)) { S.templates = S.templates.filter((x) => x.id !== t.id); save(); render(); } } },
    ]);
  },
  addExercises: () => openPicker({
    onDone: (ids) => {
      for (const eid of ids) S.active.exercises.push({ eid, sets: [{}, {}, {}].slice(0, ex(eid).type === "c" ? 1 : 3) });
      save(); render();
      setTimeout(() => { const cards = $$(".ex-card"); const c = cards[cards.length - ids.length]; c && c.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50);
    },
  }),
  exDetail: (el) => openExerciseDetail(el.dataset.id),
  editCustom: (el) => { const c = S.custom.find((x) => x.id === el.dataset.id); if (c) openCustomEditor(c); },
  newCustom: () => openCustomEditor(null),
  exMenu: (el) => {
    const i = +el.dataset.ex;
    const e = S.active.exercises[i];
    const restSec = e.rest ?? S.settings.rest;
    actionSheet(ex(e.eid).name, [
      { label: e.note != null ? "Remove note" : "Add note", fn: () => { if (e.note != null) delete e.note; else e.note = ""; save(); rerenderKeep(); if (e.note === "") { const t = $(`textarea[data-ex="${i}"]`); t && t.focus(); } } },
      { label: `Rest timer · ${restSec ? fmtDur(restSec) : "Off"}`, fn: () => actionSheet("Rest timer", REST_OPTS.map((v) => ({ label: v ? fmtDur(v) : "Off", on: v === restSec, fn: () => { e.rest = v; save(); rerenderKeep(); } }))) },
      { label: "View history", fn: () => openExerciseDetail(e.eid) },
      { label: "Replace exercise", fn: () => openPicker({ title: "Replace Exercise", multi: false, onDone: ([id]) => { e.eid = id; save(); rerenderKeep(); } }) },
      ...(i > 0 ? [{ label: "Move up", fn: () => { S.active.exercises.splice(i - 1, 0, S.active.exercises.splice(i, 1)[0]); save(); rerenderKeep(); } }] : []),
      ...(i < S.active.exercises.length - 1 ? [{ label: "Move down", fn: () => { S.active.exercises.splice(i + 1, 0, S.active.exercises.splice(i, 1)[0]); save(); rerenderKeep(); } }] : []),
      { label: "Remove exercise", danger: true, fn: () => { S.active.exercises.splice(i, 1); save(); rerenderKeep(); } },
    ]);
  },
  addSet: (el) => {
    const e = S.active.exercises[+el.dataset.ex];
    const last = e.sets[e.sets.length - 1];
    e.sets.push(last && last.k && last.k !== "w" ? { k: last.k } : {});
    save(); rerenderKeep();
  },
  setMenu: (el) => {
    const c = rowCtx(el);
    if (!c) return;
    const k = c.s.k || "n";
    const setK = (v) => () => { if (v === "n") delete c.s.k; else c.s.k = v; save(); rerenderKeep(); };
    actionSheet(`Set ${c.j + 1}`, [
      { label: "Normal set", on: k === "n", fn: setK("n") },
      { label: "Warm-up set", on: k === "w", fn: setK("w") },
      { label: "Drop set", on: k === "d", fn: setK("d") },
      { label: "Failure set", on: k === "f", fn: setK("f") },
      { label: "Delete set", danger: true, fn: () => { c.e.sets.splice(c.j, 1); save(); rerenderKeep(); } },
    ]);
  },
  copyPrev: (el) => {
    const c = rowCtx(el);
    if (!c) return;
    const prev = lastSetsFor(c.e.eid, S.active.editingId || S.active.id);
    const p = prev && prev[c.j];
    if (!p) return;
    for (const col of cols(c.x.type)) c.s[col.f] = p[col.f];
    haptic(); save(); rerenderKeep();
  },
  toggleSet: (el) => {
    unlockAudio();
    const c = rowCtx(el);
    if (!c) return;
    const { s, e, j, x, row } = c;
    if (!s.done) {
      const prev = lastSetsFor(e.eid, S.active.editingId || S.active.id);
      const src = (prev && prev[j]) || e.sets[j - 1];
      for (const col of cols(x.type)) if ((s[col.f] == null || s[col.f] === "") && src && src[col.f] != null) s[col.f] = src[col.f];
      if (!isComplete(s, x.type)) {
        row.classList.remove("shake"); void row.offsetWidth; row.classList.add("shake");
        const inp = $$("input", row).find((i) => !i.value);
        inp && inp.focus();
        return;
      }
      s.done = true;
      haptic(12);
      const restSec = e.rest ?? S.settings.rest;
      if (S.settings.autoRest && restSec && !S.active.editingId) startRest(restSec);
    } else s.done = false;
    save();
    rerenderKeep();
  },
  restAdj: (el) => { if (!rest) return; rest.end += +el.dataset.d * 1000; rest.total = Math.max(rest.total + +el.dataset.d, 1); if (rest.end <= Date.now()) stopRest(); else { if (S.active) S.active.rest = rest; saveSoon(); tick(); } },
  restSkip: () => stopRest(),
  finish: () => finishWorkout(),
  cancelWorkout: async () => {
    const editing = S.active.editingId;
    if (await confirmDlg(editing ? "Discard changes?" : "Cancel workout?", editing ? "The original workout stays as it was." : "All sets from this session will be lost.", editing ? "Discard" : "Cancel workout", true)) discardActive();
  },
  workoutMenu: () => actionSheet(S.active.name, [
    { label: "Save as template", fn: () => { if (!S.active.exercises.length) return toast("Add exercises first"); openTemplateEditor(null, templateFrom(S.active)); } },
    { label: S.active.editingId ? "Discard changes" : "Cancel workout", danger: true, fn: () => ACTIONS.cancelWorkout() },
  ]),
  openWorkout: (el) => openWorkoutDetail(el.dataset.id),
  repeatWorkout: (el) => { const w = S.workouts.find((x) => x.id === el.dataset.id); if (w) repeatWorkout(w); },
  historyMenu: (el) => {
    const w = S.workouts.find((x) => x.id === el.dataset.id);
    if (!w) return;
    actionSheet(w.name, [
      { label: "Edit workout", fn: () => {
        if (S.active) return toast("Finish your current workout first");
        S.active = { ...clone(w), editingId: w.id, exercises: clone(w.exercises).map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, done: true })) })) };
        save(); closeAllSheets(); tab = "workout"; render(); scrollTo(0, 0);
      } },
      { label: "Save as template", fn: () => openTemplateEditor(null, templateFrom(w)) },
      { label: "Delete workout", danger: true, fn: async () => {
        if (!(await confirmDlg("Delete workout?", "This can't be undone.", "Delete", true))) return;
        S.workouts = S.workouts.filter((x) => x.id !== w.id);
        save(); closeSheets(1); render();
      } },
    ]);
  },
  setSetting: (el) => {
    S.settings[el.dataset.key] = el.dataset.val;
    save();
    if (el.dataset.key === "theme") applyTheme();
    render();
  },
  toggleSetting: (el) => { const k = el.dataset.key; S.settings[k] = !S.settings[k]; save(); render(); if (k === "wake") updateWake(); },
  pickRest: () => actionSheet("Default rest timer", REST_OPTS.map((v) => ({ label: v ? fmtDur(v) : "Off", on: v === S.settings.rest, fn: () => { S.settings.rest = v; save(); render(); } }))),
  exportJSON: () => shareOrDownload(`lift-backup-${stamp()}.json`, JSON.stringify(S), "application/json"),
  importJSON: () => importJSON(),
  exportCSV: () => (S.workouts.length ? exportCSV() : toast("No workouts to export yet")),
  resetAll: async () => {
    if (!(await confirmDlg("Erase all data?", "Workouts, templates and custom exercises will be permanently deleted. Consider backing up first.", "Erase everything", true))) return;
    S = defaults(); rest = null; indexExercises(); save(); applyTheme(); render(); toast("All data erased");
  },
};

document.addEventListener("click", (e) => {
  const tabBtn = e.target.closest(".tab");
  if (tabBtn) {
    const t = tabBtn.dataset.tab;
    if (t === tab) { scrollTo({ top: 0, behavior: "smooth" }); return; }
    tab = t;
    closeAllSheets();
    render();
    scrollTo(0, 0);
    return;
  }
  const el = e.target.closest("[data-action]");
  if (!el || el.closest(".overlay")) return;
  const fn = ACTIONS[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});

document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.tagName === "TEXTAREA") autosize(el);
  if (el.id === "ex-q") { exQ = el.value; drawExerciseList(); return; }
  if (!S.active) return;
  if (el.dataset.field) {
    const c = rowCtx(el);
    if (!c) return;
    const col = cols(c.x.type).find((k) => k.f === el.dataset.field);
    c.s[col.f] = fieldIn(el.value, col, c.x.type);
    if (c.s.done && !isComplete(c.s, c.x.type)) { c.s.done = false; c.row.classList.remove("done"); }
    updateActiveMeta();
    saveSoon();
  } else if (el.dataset.bind === "name") { S.active.name = el.value; saveSoon(); }
  else if (el.dataset.bind === "note") { S.active.note = el.value; saveSoon(); }
  else if (el.dataset.bind === "exnote") { const ex_ = S.active.exercises[+el.dataset.ex]; if (ex_) { ex_.note = el.value; saveSoon(); } }
});
document.addEventListener("change", (e) => {
  if (e.target.closest("#ex-chips") && e.target.dataset.filter === "equip") { exEquip = e.target.value; drawExerciseList(); }
});
document.addEventListener("click", (e) => {
  const m = e.target.closest("#ex-chips [data-muscle]");
  if (m) { exMuscle = m.dataset.muscle; drawExerciseList(); }
  const r = e.target.closest("#ex-list [data-eid]");
  if (r) openExerciseDetail(r.dataset.eid);
});
// Reformat time fields when leaving them; select contents on focus for quick overwrite.
document.addEventListener("focusout", (e) => {
  const el = e.target;
  if (!el.dataset || !el.dataset.field || !S.active) return;
  const c = rowCtx(el);
  if (!c) return;
  const col = cols(c.x.type).find((k) => k.f === el.dataset.field);
  if (col.kind === "t") el.value = fieldOut(c.s, col, c.x.type);
});
document.addEventListener("focusin", (e) => { if (e.target.dataset && e.target.dataset.field) setTimeout(() => e.target.select && e.target.select(), 0); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || !e.target.dataset || !e.target.dataset.field) return;
  e.preventDefault();
  const inputs = $$("#view input[data-field]");
  const i = inputs.indexOf(e.target);
  if (inputs[i + 1]) inputs[i + 1].focus(); else e.target.blur();
});

document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(); else { tick(); } updateWake(); });
window.addEventListener("pagehide", save);
matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", applyTheme);

/* ---------- Boot ---------- */
indexExercises();
applyTheme();
if (S.active && S.active.rest && S.active.rest.end > Date.now()) rest = S.active.rest;
render();
setInterval(tick, 500);
updateWake();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
