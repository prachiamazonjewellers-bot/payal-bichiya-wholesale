import { KIND, drawMala, pathOf, beads, len, icon, ready, setOwn, kindOf, kinds, defMm, hOf, wOf, SIZES, IN, MM, COL, XT } from "./mala.js";
import { MALA, PENDAL } from "./data.js";
import { setup } from "./say.js";
const $ = i => document.getElementById(i), mod = (a, n) => ((a % n) + n) % n, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const btn = (t, c, f) => { const b = el("button", c, t); b.type = "button"; b.onclick = f; return b; };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const still = matchMedia("(prefers-reduced-motion:reduce)").matches, wide = matchMedia("(min-width:1000px)");

/* ── याद रखना: पहले इसी फ़ोन में, और जहाँ मुमकिन हो वहाँ page के database में ── */
const KEY = "prachi-jodi-1", COLS = ["list", "off", "name", "mala", "pen", "edit", "moti", "teach"];
const S = Object.fromEntries(COLS.map(c => [c, {}])); let ops = [], db = null, assets = null, dl = null;
try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); for (const c of COLS) if (o[c] && typeof o[c] === "object") S[c] = o[c]; if (Array.isArray(o.ops)) ops = o.ops; } catch (e) { }
const local = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...S, ops })); } catch (e) { toast("फ़ोन में जगह कम है, सेव नहीं हुआ"); } };
function put(c, id, v) { if (v) S[c][id] = v; else delete S[c][id]; ops = ops.filter(o => !(o[0] === c && o[1] === id)); ops.push([c, id]); local(); flush(); }
let busy = false;
async function flush() {
  if (!db || busy) return; busy = true;
  while (ops.length) {
    const [c, id] = ops[0], v = S[c][id];
    try { const d = db.doc(c + "/" + id); if (v) await d.set(JSON.parse(JSON.stringify(v))); else await d.delete(); } catch (e) { break; }
    if (ops[0] && ops[0][0] === c && ops[0][1] === id) { if (JSON.stringify(S[c][id]) === JSON.stringify(v)) ops.shift(); } local();
  }
  busy = false;
}
async function connect() {
  if (!window.claude || !window.claude.use) return;
  window.claude.use("downloads").then(d => { dl = d; $("zd").hidden = !d; }).catch(() => { });
  window.claude.use("dictation").then(d => { if (d) SAY.useClaudeMic(d); }).catch(() => { });
  window.claude.use("sample").then(d => { if (d) SAY.useAI(d); }).catch(() => { });
  window.claude.use("assets").then(a => { assets = a; }).catch(() => { });
  try { db = await window.claude.use("db"); } catch (e) { } if (!db) return;
  for (const c of COLS) db.collection(c).onSnapshot(sn => {
    if (sn.metadata && sn.metadata.fromCache) return;
    const n = {}; sn.docs.forEach(d => { n[d.id] = d.data(); }); for (const [k, id] of ops) if (k === c) { if (S[c][id]) n[id] = S[c][id]; else delete n[id]; }
    if (JSON.stringify(n) !== JSON.stringify(S[c])) { S[c] = n; local(); rebuild(); if (c === "moti") loadMoti(); }
  }, () => { });
  flush();
}

/* ── लंबाई ── */
let E = null, open = "", SZ = 24, H, W; try { SZ = +localStorage.getItem("prachi-size") || 24; } catch (e) { }
const setSz = z => { SZ = SIZES.includes(z) ? z : 24; H = hOf(SZ); W = wOf(SZ); try { localStorage.setItem("prachi-size", SZ); } catch (e) { } }; setSz(SZ);

/* ── माल ── */
let TOP = [], BOT = []; const BY = new Map(), IMG = new Map();
const okPat = p => p && COL[p.col] && typeof p.bead === "string" && XT[p.xt] && p.lines >= 1 && p.lines <= 6 && (!p.items || Array.isArray(p.items) && p.items.length < 90 && p.items.every(q => q && typeof q.k === "string" && (q.k !== "xt" || XT[q.c] && q.c !== "none") && (!q.mm || q.mm > 0 && q.mm < 30) && q.f >= 0 && q.f <= 1));
const srcOf = x => x.asset ? "/_blob/" + encodeURIComponent(x.asset) : x.src;
function load(x) {
  const s = srcOf(x); if (!IMG.has(s)) { const im = new Image(); im.ready = new Promise(r => { im.onload = () => r(im); im.onerror = () => r(null); }); if (x.asset) fetch(s).then(q => q.ok ? q.blob() : Promise.reject()).then(b => { im.src = URL.createObjectURL(b); }).catch(() => { im.src = s; }); else im.src = s; IMG.set(s, im); } return IMG.get(s);
}
const loadMoti = () => ready(q => load(q).ready).then(() => { A.els.forEach(e => { e._k = ""; }); draw(); if (E) { eTools(); eDraw(); } SAY.redraw(); if (open === "make" || open === "stock" || open === "list") render(); });
function goods() {
  setOwn(Object.fromEntries(Object.entries(S.moti).filter(([k, v]) => v && v.mm > 0 && (KIND[k] || v.ar > .1 && v.ar < 8)).map(([id, v]) => [id, KIND[id] ? { ...KIND[id], n: String(v.n || KIND[id].n), mm: v.mm, sizes: v.sizes } : { ...v, id, own: true }])));
  const own = (c) => Object.entries(S[c]).map(([id, v]) => ({ ...v, id, own: true })).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const nm = x => S.name[x.id] && typeof S.name[x.id].n === "string" ? { ...x, n: S.name[x.id].n } : x, sz = x => S.name[x.id] && S.name[x.id].s > .2 && S.name[x.id].s < 2 ? { ...x, s: S.name[x.id].s } : x, ed = x => S.edit[x.id] && okPat(S.edit[x.id].p) ? { ...x, p: S.edit[x.id].p, ed: true } : x;
  TOP = [...MALA, ...own("mala").filter(x => okPat(x.p))].map(x => ({ ...ed(nm(x)), k: "m" }));
  BOT = [...PENDAL, ...own("pen").filter(x => Array.isArray(x.hooks) && x.w)].map(x => { const y = { ...sz(nm(x)), k: "p" }; if (typeof y.hooks === "string" || !Array.isArray(y.hooks[0])) y.hooks = y.hooks.length > 2 ? [[y.hooks[0], y.hooks[1]], [y.hooks[2], y.hooks[3]]] : [[y.hooks[0], y.hooks[1]]]; return y; });
  BY.clear(); for (const x of [...TOP, ...BOT]) BY.set(x.id, x);
}
const off = x => !!(x && S.off[x.id]);
const PW = 68, geo = p => { const q = Math.min(PW * p.s / p.w, 72 / p.h), h = p.hooks, two = h.length > 1; return { q, w: p.w * q, h: p.h * q, gap: two ? Math.abs(h[1][0] - h[0][0]) * q : 0, ax: (two ? (h[0][0] + h[1][0]) / 2 : h[0][0]) * q, ay: h[0][1] * q }; };
const src2 = x => x.d ? "आपका डिज़ाइन " + x.d : x.own ? "आपका जोड़ा हुआ" : x.k === "p" ? "आपकी फ़ोटो से" : "नया पैटर्न";
const noMm = k => { const z = kindOf(k).sizes; return Array.isArray(z) && !z.length; }, mmTxt = k => { const v = kindOf(k); return noMm(k) ? "एक ही साइज" : (Array.isArray(v.sizes) ? v.sizes.join(", ") : v.mm) + " mm"; };
const recipe = (p, z = SZ) => {
  const m = {}, c = {}; for (const q of beads(p, pathOf(60, z).L)) { const o = q.k === "xt" ? c : m, k = (q.k === "xt" ? XT[q.c] + " टायर" : kindOf(q.k).n) + (q.k !== "xt" && noMm(q.k) ? "" : " " + q.mm + " mm"); o[k] = (o[k] || 0) + 2; }
  const j = o => Object.entries(o).map(([k, n]) => k + ": " + n).join(", "); return { chid: p.lines + " लाइन " + COL[p.col] + " चिड़", moti: j(m) || "मोती नहीं", cry: j(c), all: Object.entries({ ...m, ...c }) };
};

/* ── दो पहिये ── */
const mkW = up => ({ up, pos: 0, tgt: 0, vel: 0, n: 0, it: [], els: [], hold: false, drag: false, spin: null });
const A = mkW(true), B = mkW(false), cur = w => w.it[mod(w.tgt, w.n)], stage = $("stage"), rail = $("rail");
const G = { u: 1, cx: 0, y: 0, W: 0, H: 0, sep: 0, st: 0, P: 200 }; let spinning = false;
function rebuild(focus) {
  const ka = focus || (A.n && cur(A).id), kb = focus || (B.n && cur(B).id); goods(); rail.textContent = "";
  for (const [w, it, k] of [[A, TOP, ka], [B, BOT, kb]]) {
    w.it = it; w.n = it.length; let i = it.findIndex(x => x.id === k); if (i < 0) i = clamp(mod(w.tgt, w.n || 1), 0, w.n - 1); w.tgt = w.pos = i; w.vel = 0; w.spin = null;
    w.els = it.map((x, j) => { const e = el("div", "it " + (w.up ? "m" : "pn")); e.dataset.i = j; if (w.up) e.append(document.createElement("canvas")); else { const im = new Image(); im.alt = ""; im.draggable = false; im.src = srcOf(x); e.append(im); } rail.append(e); return e; });
  }
  spinning = false; layout(); show();
}
const DPR = Math.min(3, devicePixelRatio || 1), PADX = 12, PADT = 6;
function paint(i, gap) {
  const e = A.els[i], key = gap.toFixed(0) + "|" + G.u.toFixed(3) + "|" + SZ; if (e._k === key) return; e._k = key;
  const c = e.firstChild, k = G.u * DPR; c.width = Math.ceil((W + PADX * 2) * k); c.height = Math.ceil((H + PADT * 2) * k);
  const x = c.getContext("2d"); x.setTransform(k, 0, 0, k, (W / 2 + PADX) * k, PADT * k); drawMala(x, A.it[i].p, gap, k, SZ);
}
function layout() {
  const r = stage.getBoundingClientRect(); if (!r.width) return; G.W = r.width; G.H = r.height; G.cx = G.W / 2;
  G.u = clamp(Math.min((G.H - 26) / (H + 72), G.W / 330), .45, 1.9); G.P = Math.max(178 * G.u, Math.min(G.W * .46, 200)); G.y = (G.H - (H + 72) * G.u) / 2 + H * G.u;
  for (const w of [A, B]) {
    w.R = Math.max(w.n, 9) * G.P / (2 * Math.PI);
  }
  A.els.forEach(e => { e.style.width = (W + PADX * 2) * G.u + "px"; e.style.height = (H + PADT * 2) * G.u + "px"; e.style.transformOrigin = (W / 2 + PADX) * G.u + "px " + (H + PADT) * G.u + "px"; });
  B.els.forEach((e, i) => { const g = geo(B.it[i]); e._g = g; e.style.width = g.w * G.u + "px"; e.style.height = g.h * G.u + "px"; e.style.transformOrigin = g.ax * G.u + "px " + g.ay * G.u + "px"; });
  draw();
}
function draw() {
  if (!A.n || !B.n || !G.W) return; const gap = geo(B.it[mod(Math.round(B.pos), B.n)]).gap;
  for (const w of [A, B]) {
    const N = Math.max(w.n, 9);
    for (let i = 0; i < w.n; i++) {
      const e = w.els[i]; let d = i - w.pos; d -= w.n * Math.round(d / w.n); const a = Math.abs(d);
      if (a > 1.7) { if (e._v) { e.style.visibility = "hidden"; e._v = 0; } continue; }
      if (!e._v) { e.style.visibility = "visible"; e._v = 1; }
      if (w.up && (a < .6 || !e._k)) paint(i, gap);
      const th = d * 2 * Math.PI / N, x = G.cx + w.R * Math.sin(th), lift = w.R * (1 - Math.cos(th)), s = 1 - .3 * Math.min(a, 1), y = w.up ? G.y - G.sep - lift : G.y + G.sep + lift;
      const ox = w.up ? (W / 2 + PADX) * G.u : e._g.ax * G.u, oy = w.up ? (H + PADT) * G.u : e._g.ay * G.u;
      e.style.transform = "translate(" + (x - ox).toFixed(1) + "px," + (y - oy).toFixed(1) + "px) rotate(" + ((w.up ? -.5 : .5) * th).toFixed(3) + "rad) scale(" + s.toFixed(3) + ")";
      e.style.opacity = a < 1 ? (1 - .66 * a).toFixed(2) : Math.max(0, .34 * (1.7 - a) / .7).toFixed(2); e.style.zIndex = (w.up ? 10 : 12) - Math.round(a * 3);
    }
  }
}
let run = false, last = 0;
function frame(t) {
  const dt = Math.min(.034, (t - last) / 1000 || .016); last = t; let live = false;
  for (const w of [A, B]) {
    if (w.drag) live = true;
    else if (w.spin) { const u = Math.min(1, (t - w.spin.t) / w.spin.d); w.pos = w.spin.a + (w.tgt - w.spin.a) * (1 - Math.pow(1 - u, 4)); if (u >= 1) { w.pos = w.tgt; w.spin = null; } live = true; }
    else if (still) w.pos = w.tgt;
    else { w.vel += (150 * (w.tgt - w.pos) - 21 * w.vel) * dt; w.pos += w.vel * dt; if (Math.abs(w.tgt - w.pos) < .001 && Math.abs(w.vel) < .01) { w.pos = w.tgt; w.vel = 0; } else live = true; }
  }
  G.sep += (G.st - G.sep) * Math.min(1, dt * 14); if (Math.abs(G.st - G.sep) > .1) live = true; else G.sep = G.st;
  draw(); if (spinning && !A.spin && !B.spin) { spinning = false; G.st = 0; live = true; show(); }
  if (live) requestAnimationFrame(frame); else run = false;
}
const kick = () => { if (!run) { run = true; last = performance.now(); requestAnimationFrame(frame); } };
function spin() {
  if (spinning) return; if (A.hold && B.hold) return toast("दोनों रुके हैं, एक को छोड़ो"); let any = false; const now = performance.now();
  for (const w of [A, B]) {
    if (w.hold || w.n < 2) continue; const c = mod(w.tgt, w.n), pool = w.it.map((x, i) => i).filter(i => i !== c && !off(w.it[i]));
    if (!pool.length) { toast(w.up ? "दूसरी माला बाकी नहीं है" : "दूसरा पेंडल बाकी नहीं है"); continue; }
    let k = mod(pool[Math.floor(Math.random() * pool.length)] - c, w.n); while (k < (w.up ? 11 : 15)) k += w.n; w.tgt += k; any = true;
    if (!still) w.spin = { a: w.pos, t: now, d: (w.up ? 1500 : 2100) + k * 12 };
  }
  if (!any) return; $("hint").hidden = true; if (!still) { spinning = true; G.st = 9; } show(); kick();
}
function goTo(id) { $("hint").hidden = true; for (const w of [A, B]) { const i = w.it.findIndex(x => x.id === id); if (i >= 0) { let d = mod(i - w.tgt, w.n); if (d > w.n / 2) d -= w.n; w.tgt += d; } } show(); kick(); }

let g = null;
stage.addEventListener("pointerdown", e => { if (spinning || e.target.closest(".fab,#sz")) return; const r = stage.getBoundingClientRect(); g = { w: e.clientY - r.top < G.y ? A : B, x: e.clientX, m: false, lx: e.clientX, lt: performance.now(), v: 0, r }; try { stage.setPointerCapture(e.pointerId); } catch (_) { } });
stage.addEventListener("pointermove", e => {
  if (!g) return; const dx = e.clientX - g.x; if (!g.m) { if (Math.abs(dx) < 6) return; g.m = true; g.p = g.w.pos; g.x = e.clientX; g.w.drag = true; g.w.vel = 0; G.st = 6; $("hint").hidden = true; return; }
  const t = performance.now(); if (t > g.lt) g.v = .7 * g.v + .3 * (-(e.clientX - g.lx) / G.P / ((t - g.lt) / 1000)); g.lx = e.clientX; g.lt = t; g.w.pos = g.p - dx / G.P; kick();
});
const up = e => {
  if (!g) return; const d = g; g = null; if (d.m) { d.w.drag = false; G.st = 0; d.w.tgt = Math.round(d.w.pos + (performance.now() - d.lt < 90 ? clamp(d.v * .16, -2, 2) : 0)); show(); kick(); }
  else if (e.type === "pointerup") { const x = d.x - d.r.left - G.cx; if (Math.abs(x) > G.P * .55) { d.w.tgt += Math.sign(x); show(); kick(); } else openBig(); }
};
stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
addEventListener("keydown", e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === "Escape") { $("big").hidden = $("add").hidden = $("card").hidden = $("edit").hidden = $("gal").hidden = true; stopGal(); if (!wide.matches) panel(""); } else if (!$("big").hidden || !$("add").hidden || !$("card").hidden || !$("edit").hidden || !$("say").hidden) return; else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { const w = e.shiftKey ? B : A; if (!spinning) { w.tgt += e.key === "ArrowRight" ? 1 : -1; show(); kick(); } } else if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); spin(); } });

/* ── नीचे की पट्टी ── */
let tt; function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2400); }
const inList = (a, b) => Object.values(S.list).some(o => o.t === a && o.b === b);
function show() {
  if (!A.n || !B.n) return; const a = cur(A), b = cur(B), oa = TOP.filter(x => !off(x)).length, ob = BOT.filter(x => !off(x)).length, on = Object.keys(S.off).filter(i => BY.has(i)).length;
  $("num").textContent = oa * ob;
  const nm = (p, x, w) => { p.textContent = ""; if (spinning && !w.hold) { p.append(el("b", 0, "घूम रहा है…"), el("span", 0, w.up ? "माला" : "पेंडल")); return; } p.append(el("b", 0, x.c), x.n, el("span", 0, w.up ? SZ + " इंच · " + recipe(x.p).chid : src2(x))); };
  nm($("nT"), a, A); nm($("nB"), b, B);
  for (const [w, h, o, tg, x] of [[A, "hT", "oT", "tT", a], [B, "hB", "oB", "tB", b]]) {
    $(h).textContent = w.hold ? "रुका है" : "रोको"; $(h).classList.toggle("on", w.hold); $(h).setAttribute("aria-pressed", w.hold); $(o).classList.toggle("on", off(x)); $(o).setAttribute("aria-pressed", off(x)); $(h).disabled = $(o).disabled = spinning;
    $(tg).hidden = spinning || !(w.hold || off(x)); $(tg).textContent = (w.up ? "माला " : "पेंडल ") + [w.hold && "रुका है", off(x) && "खत्म है"].filter(Boolean).join(", ").replace(/रुका/, w.up ? "रुकी" : "रुका");
    w.els.forEach((e, i) => e.classList.toggle("x", off(w.it[i])));
  }
  $("back").disabled = !on; $("back").textContent = on ? "सब माल आ गया (" + on + ")" : "सब माल है"; $("spin").disabled = $("save").disabled = $("zoom").disabled = spinning;
  const had = inList(a.id, b.id); $("save").textContent = had && !spinning ? "लिस्ट में है ✓" : "लिस्ट में डालो";
  const n = Object.keys(S.list).length; $("ln").hidden = !n; $("ln").textContent = n;
  if (!spinning && open && open !== "make") render();
}
const mark = () => document.querySelectorAll("[data-z]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.z === SZ));
function size(z) { if (E && !$("edit").hidden) return eSize(z); setSz(z); mark(); layout(); show(); if (!$("big").hidden && !V.spec.solo) openBig(); }
$("sz").onclick = $("zsz").onclick = e => { const b = e.target.closest("button"); if (b && !spinning) size(+b.dataset.z); }; mark();
$("hT").onclick = () => { A.hold = !A.hold; show(); }; $("hB").onclick = () => { B.hold = !B.hold; show(); };
const tog = x => { put("off", x.id, S.off[x.id] ? null : { on: 1 }); show(); };
$("oT").onclick = () => tog(cur(A)); $("oB").onclick = () => tog(cur(B));
$("back").onclick = () => { Object.keys(S.off).forEach(i => put("off", i, null)); show(); toast("सब माल वापस चालू"); };
$("spin").onclick = spin;
function save() { const a = cur(A), b = cur(B); if (inList(a.id, b.id)) { if (!wide.matches) { $("big").hidden = true; } panel("list"); return; } put("list", uid("l"), { t: a.id, b: b.id, size: SZ, q: 1, ts: Date.now() }); show(); toast(a.c + " और " + b.c + " लिस्ट में"); $("zs").textContent = "लिस्ट में है ✓"; }
$("save").onclick = $("zs").onclick = save;

/* ── पूरी जोड़ी का चित्र ── */
async function compose(cv, a, b, w, h, opt = {}) {
  const z = opt.sz || SZ, H = hOf(z), W = wOf(z);
  const im = await load(b).ready, G2 = geo(b), x = cv.getContext("2d"); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h);
  const tot = H + G2.h - G2.ay, k = opt.k || Math.min(h * .92 / tot, w * .92 / Math.max(W, G2.w)), y = opt.y != null ? opt.y : (h - tot * k) / 2, sw = opt.swing || 0;
  x.save(); x.translate(w / 2, y); if (opt.shadow) { x.shadowColor = "rgba(70,20,35,.3)"; x.shadowBlur = 9 * k / 2; x.shadowOffsetY = 5 * k / 2; }
  x.scale(k, k); if (opt.mala) x.drawImage(opt.mala, -(W / 2 + PADX), -PADT, W + PADX * 2, H + PADT * 2); else drawMala(x, a.p, G2.gap, k, z); x.restore();
  if (im) { x.save(); x.translate(w / 2 + sw * 40 * k * .3, y + H * k); if (opt.shadow) { x.shadowColor = "rgba(70,20,35,.38)"; x.shadowBlur = 12 * k / 2; x.shadowOffsetY = 8 * k / 2; } x.rotate(-sw * .4); x.scale(k * (1 - Math.abs(sw) * .25), k); x.drawImage(im, -G2.ax, -G2.ay, G2.w, G2.h); x.restore(); }
}
function bust(x, w, h) {
  const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#f2f4f9"); bg.addColorStop(1, "#dfe4ee"); x.fillStyle = bg; x.fillRect(0, 0, w, h);
  const s = Math.min(w / 400, h / 480), c = w / 2; x.save(); x.translate(c, h / 2 - 240 * s); x.scale(s, s);
  const p = new Path2D("M-52-60C-50 6-58 24-100 40C-160 62-186 100-184 170C-182 250-132 330-128 420L-126 700H126L128 420C132 330 182 250 184 170C186 100 160 62 100 40C58 24 50 6 52-60Z");
  x.shadowColor = "rgba(40,50,80,.24)"; x.shadowBlur = 40; x.shadowOffsetX = 14; x.shadowOffsetY = 12; const g1 = x.createLinearGradient(-184, 0, 184, 0); g1.addColorStop(0, "#e6e8ee"); g1.addColorStop(.3, "#ffffff"); g1.addColorStop(.62, "#fbf8f8"); g1.addColorStop(1, "#c8ccd8"); x.fillStyle = g1; x.fill(p); x.shadowColor = "transparent";
  x.save(); x.clip(p); const g2 = x.createRadialGradient(-40, 130, 20, 0, 200, 260); g2.addColorStop(0, "rgba(255,255,255,.8)"); g2.addColorStop(1, "rgba(140,148,172,.2)"); x.fillStyle = g2; x.fillRect(-200, -60, 400, 800); x.restore(); x.restore();
}
/* बड़ा देखो */
const Z = { a: 0, v: 0, on: false }; let zM = null, zB = null, zP = null;
/* 3D */
const V = { api: null, spec: {}, tab: "3d" };
async function open3(spec) {
  spec.solo = !spec.a; V.spec = spec; $("big").hidden = false; $("zt").textContent = spec.title; for (const i of ["zs", "ze", "ztop"]) $(i).hidden = spec.solo; if (spec.solo) V.tab = "3d"; tab3(); $("zk").querySelectorAll("[data-m]").forEach(b => { b.hidden = spec.solo; });
  $("zmsg").hidden = false; $("zmsg").textContent = "3D बन रहा है…"; await new Promise(q => setTimeout(q, 30));
  try { V.api = V.api || (await import("./view3d.js")).create($("z3"), { still }); const im = spec.b ? await load(spec.b).ready : null; if (V.spec !== spec) return; V.api.show({ p: spec.a && spec.a.p, sz: SZ, geo: spec.b && geo(spec.b), im, moti: spec.moti }); $("zmsg").hidden = true; } catch (e) { console.warn(e); $("zmsg").textContent = "इस फ़ोन में 3D नहीं चला। ऊपर से पहना हुआ वाला देखो।"; }
}
function tab3() { const d = V.tab === "3d"; $("z3").hidden = $("zk").hidden = !d; $("zc").hidden = d; $("zmsg").hidden = true; $("ztab").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.t === V.tab)); }
$("ztab").onclick = e => { const b = e.target.closest("button"); if (b) { V.tab = b.dataset.t; openBig(); } };
$("zk").onclick = e => { const b = e.target.closest("button"); if (b && V.api) V.api.view(b.dataset.v); };
function openBig() {
  if (spinning) return; const a = cur(A), b = cur(B); if (V.tab === "3d") { $("zs").textContent = inList(a.id, b.id) ? "लिस्ट में है ✓" : "लिस्ट में डालो"; open3({ a, b, title: a.c + " × " + b.c }); return; } V.spec = {}; for (const i of ["zs", "ze", "ztop"]) $(i).hidden = false; tab3(); $("big").hidden = false; $("zt").textContent = a.c + " × " + b.c; $("zs").textContent = inList(a.id, b.id) ? "लिस्ट में है ✓" : "लिस्ट में डालो";
  const r = $("zv").getBoundingClientRect(), w = Math.round(r.width * DPR), h = Math.round(r.height * DPR), g2 = geo(b); zP = { a, b, w, h };
  zB = document.createElement("canvas"); zB.width = w; zB.height = h; bust(zB.getContext("2d"), w, h);
  const s = Math.min(w / 400, h / 480); zP.k = Math.min(s * 1.12, h * .92 / (H + g2.h)); zP.y = Math.max(8, h / 2 - (H + g2.h - g2.ay) * zP.k / 2);
  const k = zP.k; zM = document.createElement("canvas"); zM.width = Math.ceil((W + PADX * 2) * k); zM.height = Math.ceil((H + PADT * 2) * k); const x = zM.getContext("2d"); x.setTransform(k, 0, 0, k, (W / 2 + PADX) * k, PADT * k); drawMala(x, a.p, g2.gap, k, SZ);
  Z.a = still ? 0 : .5; Z.v = 0; zF(); if (!still) zLoop();
}
const zTmp = document.createElement("canvas");
async function zF() { if (!zP) return; const { a, b, w, h, k, y } = zP; await compose(zTmp, a, b, w, h, { k, y, shadow: true, mala: zM, swing: Z.a }); const c = $("zc"); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext("2d"); x.drawImage(zB, 0, 0); x.drawImage(zTmp, 0, 0); }
async function zLoop() { if (Z.on) return; Z.on = true; let t = performance.now(); while (!$("big").hidden && !$("zc").hidden && (Z.drag || Math.abs(Z.a) > .003 || Math.abs(Z.v) > .01)) { await new Promise(requestAnimationFrame); const n = performance.now(), dt = Math.min(.03, (n - t) / 1000); t = n; if (!Z.drag) { Z.v += (-46 * Z.a - 2.6 * Z.v) * dt; Z.a += Z.v * dt; } await zF(); } Z.on = false; if (!Z.drag) { Z.a = 0; zF(); } }
const zv = $("zc"); zv.onpointerdown = e => { Z.drag = true; Z.x = e.clientX; Z.b = Z.a; zv.setPointerCapture(e.pointerId); zLoop(); }; zv.onpointermove = e => { if (Z.drag) Z.a = clamp(Z.b + (e.clientX - Z.x) / 160, -1, 1); }; zv.onpointerup = zv.onpointercancel = () => { Z.drag = false; Z.v = 0; zLoop(); };
$("zoom").onclick = openBig; $("ze").onclick = () => { $("big").hidden = true; openEdit(cur(A)); }; $("bE").onclick = () => { if (!spinning) openEdit(cur(A)); }; $("bC").onclick = () => openAdd(); $("zx").onclick = () => { $("big").hidden = true; if (V.spec.back) openGal(); if (V.api) V.api.stop(); };
/* website पर डाउनलोड सीधे, Claude में उसके अपने रास्ते से */
const keepFile = async f => { if (dl) return dl.save(f); if (window.PrachiApp) { const u = await new Promise((k, no) => { const q = new FileReader(); q.onload = () => k(q.result); q.onerror = no; q.readAsDataURL(f.data); }); window.PrachiApp.savePhoto(f.filename, u.split(",")[1]); toast("फ़ोटो गैलरी में सेव हो गई"); return; } const a = el("a"); a.href = URL.createObjectURL(f.data); a.download = f.filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
if (!window.claude) $("zd").hidden = false;
$("zd").onclick = async () => {
  if (V.tab === "3d") { const bl = await V.api.photo(); try { await keepFile({ filename: "mangalsutra-3d.jpg", data: bl }); } catch (e) { toast("फ़ोटो सेव नहीं हुई"); } return; }
  const { a, b } = zP, w = 1080, h = 1350, c = document.createElement("canvas"), o = document.createElement("canvas"); o.width = w; o.height = h; const x = o.getContext("2d"); bust(x, w, h);
  await compose(c, a, b, w, h, { k: 2.78 * hOf(24) / Math.max(H, hOf(24)), y: 60, shadow: true }); x.drawImage(c, 0, 0); x.fillStyle = "#111114"; x.font = '700 38px -apple-system,"Noto Sans Devanagari",sans-serif'; x.fillText("प्राची ज्वेलर्स, इंदौर", 44, h - 48); x.textAlign = "right"; x.fillText(a.c + " × " + b.c, w - 44, h - 48);
  o.toBlob(async bl => { try { await keepFile({ filename: "mangalsutra-" + a.c + "-" + b.c + ".jpg", data: bl }); } catch (e) { toast("फ़ोटो सेव नहीं हुई"); } }, "image/jpeg", .92);
};

/* ── पैनल ── */
const pan = $("panel");
function panel(p) { open = p; pan.hidden = !p; if (p) render(); pan.scrollTop = 0; $("scrim").hidden = !p; document.querySelectorAll("#nav button").forEach(b => b.setAttribute("aria-pressed", b.dataset.p === p)); }
$("nav").onclick = e => { const b = e.target.closest("button"); if (b) panel(open === b.dataset.p && !wide.matches ? "" : b.dataset.p); }; $("scrim").onclick = () => panel("");
const head = (t, s) => pan.append(el("h2", 0, t), el("p", "sub", s));
const orders = () => Object.entries(S.list).map(([id, o]) => ({ ...o, id })).filter(o => BY.has(o.t) && BY.has(o.b)).sort((a, b) => (a.ts || 0) - (b.ts || 0));
function message() {
  const L = orders(); return "*मंगलसूत्र लिस्ट*\n\n" + L.map((o, i) => { const a = BY.get(o.t), b = BY.get(o.b), r = recipe(a.p, o.size); return (i + 1) + ". माला " + a.c + (a.d ? " (" + a.d + ")" : "") + " × पेंडल " + b.c + (b.d ? " (" + b.d + ")" : "") + "\n" + b.n + "\n[ " + r.chid + " ]" + r.all.map(([k, n]) => "\n[ " + k + " ] Q " + n + " प्रति नग").join("") + "\nसाइज " + o.size + " इंच · " + o.q + " नग"; }).join("\n\n") + "\n\n*कुल " + L.reduce((s, o) => s + (+o.q || 0), 0) + " नग*";
}
function render() { const q = $("mk"), y = pan.scrollTop, y2 = q ? q.scrollTop : 0; pan.textContent = ""; pan.classList.toggle("split", open === "make"); ({ list: rList, map: rMap, stock: rStock, make: rMake })[open](); pan.scrollTop = y; if (open === "make") $("mk").scrollTop = y2; }
function rList() {
  const L = orders(); if (!L.length) { head("लिस्ट खाली है", "घुमाओ, जो जोड़ी पसंद आए उस पर लिस्ट में डालो दबाओ। फिर यहीं से WhatsApp पर भेजो।"); return; }
  head(L.length + " डिज़ाइन, " + L.reduce((s, o) => s + (+o.q || 0), 0) + " नग", "मोती की गिनती इस चित्र के पैटर्न से है, गठाई से पहले एक बार मिला लेना।");
  const ac = el("div", "acts"), wa = el("a", "b p", "WhatsApp पर भेजो"); wa.id = "wa"; wa.target = "_blank"; wa.rel = "noopener"; wa.href = "https://wa.me/?text=" + encodeURIComponent(message());
  ac.append(wa, btn("कॉपी करो", "b", async () => { try { await navigator.clipboard.writeText(message()); toast("कॉपी हो गया"); } catch (e) { toast("कॉपी नहीं हुआ"); } })); pan.append(ac);
  for (const o of L) {
    const a = BY.get(o.t), b = BY.get(o.b), r = el("div", "o"), c = el("canvas"); compose(c, a, b, 252, 354, { sz: o.size }); c.onclick = () => { goTo(a.id); goTo(b.id); size(o.size); if (!wide.matches) panel(""); };
    const m = el("div"), p = el("p"), cc = el("div", "c"), sz = el("div", "seg"), qt = el("div", "seg"), upd = v => { put("list", o.id, { t: o.t, b: o.b, ts: o.ts || 0, size: o.size, q: o.q, ...v }); render(); show(); };
    p.append(el("b", 0, a.c + " × " + b.c), el("small", 0, a.n + " · " + b.n));
    for (const s of SIZES) { const q = btn(s + "″", 0, () => upd({ size: s })); q.setAttribute("aria-pressed", o.size === s); sz.append(q); }
    const inp = el("input"); inp.type = "text"; inp.inputMode = "numeric"; inp.value = o.q; inp.id = "q-" + o.id; inp.setAttribute("aria-label", "कितने नग"); inp.onchange = () => upd({ q: clamp(parseInt(inp.value) || 1, 1, 9999) });
    qt.append(btn("−", 0, () => upd({ q: Math.max(1, o.q - 1) })), inp, btn("+", 0, () => upd({ q: Math.min(9999, o.q + 1) })));
    cc.append(sz, qt, btn("हटाओ", "lnk", () => { put("list", o.id, null); show(); if (!Object.keys(S.list).length) render(); toast("लिस्ट से हटाया"); }));
    m.append(p, cc); r.append(c, m); pan.append(r);
  }
}
function rMap() {
  const L = orders(), set = new Set(L.map(o => o.t + "|" + o.b)); head("कौन सी जोड़ी बनी", set.size + " चुनी, " + TOP.length * BOT.length + " में से। खाने को दबाओ, जोड़ी सामने आ जाएगी।");
  const m = el("div"); m.id = "map"; m.style.gridTemplateColumns = "44px repeat(" + BOT.length + ",minmax(22px,1fr))"; const wr = el("div", "scroll"); wr.style.overflowX = "auto"; wr.style.padding = "5px"; m.append(el("span"));
  for (const b of BOT) { const i = new Image(); i.src = srcOf(b); i.alt = b.c; i.title = b.c + " " + b.n; m.append(i); }
  for (const a of TOP) { m.append(el("span", 0, a.c)); for (const b of BOT) { const q = btn("", 0, () => { goTo(a.id); goTo(b.id); }); q.className = (set.has(a.id + "|" + b.id) ? "l " : off(a) || off(b) ? "x " : "") + (a === cur(A) && b === cur(B) ? "cur" : ""); q.setAttribute("aria-label", a.c + " और " + b.c + (set.has(a.id + "|" + b.id) ? ", लिस्ट में" : "")); m.append(q); } }
  wr.append(m); const k = el("div", "key"); for (const [c, t] of [["var(--gold)", "लिस्ट में है"], ["#fff", "अभी नहीं चुनी"], ["repeating-linear-gradient(45deg,#c2c8d6 0 3px,#fff 3px 6px)", "माल खत्म"]]) { const s = el("span"), i = el("i"); i.style.background = c; s.append(i, t); k.append(s); } pan.append(wr, k);
}
function tile(x) {
  const t = btn("", "t" + (off(x) ? " x" : ""), () => itemCard(x)); if (x.k === "p") { const i = new Image(); i.src = srcOf(x); i.alt = ""; i.loading = "lazy"; t.append(i); } else { const c = el("canvas"); c.width = 220; c.height = 276; const y = c.getContext("2d"), k = 1; y.setTransform(k, 0, 0, k, 110, 6); drawMala(y, x.p, 56, k, 24); t.append(c); }
  t.append(el("b", 0, x.c), x.n); if (off(x)) t.append(document.createElement("br"), el("em", 0, "खत्म है")); return t;
}
function rStock() {
  head("सारा माल", "किसी को दबाओ: नाम बदलो, खत्म लिखो या सामने लाओ।"); const p = el("div", "gr"), m = el("div", "gr");
  p.append(btn("+ कैमरे से पेंडल जोड़ो", "t add", openAdd), ...BOT.map(tile)); m.append(btn("+ नई माला बनाओ", "t add", () => panel("make")), ...TOP.map(tile));
  const q = el("div", "gr"); q.append(btn("सब मोती 3D में घूमते देखो", "t add on3", openGal), btn("+ मोती की फ़ोटो जोड़ो", "t add", () => openAdd("moti")), ...kinds().map((k, ni) => { const v = kindOf(k), t = btn("", "t", () => motiCard(k)), c = el("canvas"), i = icon(k, "", 170); c.width = c.height = 184; c.getContext("2d").drawImage(i, 92 - i.width / 2, 92 - i.height / 2); t.append(c, el("b", 0, (ni + 1) + ". " + v.n), mmTxt(k)); return t; }));
  pan.append(el("h3", 0, "पेंडल " + BOT.length), p, el("h3", 0, "मोती " + kinds().length), q, el("h3", 0, "माला " + TOP.length), m);
}
let gal = null; 
async function openGal() {
  const b = $("galb"); $("gal").hidden = false; b.textContent = ""; const ks = kinds().filter(k => KIND[k]), cols = b.clientWidth > 700 ? 5 : 2, w = el("div", "gg"), cv = el("canvas"); w.style.setProperty("--c", cols); w.append(cv); const msg = el("p", "sub", "मोती बन रहे हैं…"); w.append(msg);
  ks.forEach((k, i) => { const c = btn("", 0, () => { $("gal").hidden = true; stopGal(); open3({ moti: k, title: kindOf(k).n, back: 1 }); }); c.append(el("b", 0, (i + 1) + ". " + kindOf(k).n), el("small", 0, mmTxt(k))); w.append(c); }); b.append(w); await new Promise(r => setTimeout(r, 60));
  try { const m = await import("./motigeo.js"); if ($("gal").hidden) return; stopGal(); gal = m.gallery(cv, ks, cols, { still }); const r = w.getBoundingClientRect(); gal.size(r.width, r.height); gal.start(); msg.remove(); } catch (e) { console.warn(e); msg.textContent = "इस फ़ोन में 3D नहीं चला।"; }
}
function stopGal() { if (gal) { gal.dispose(); gal = null; } }
$("galx").onclick = () => { $("gal").hidden = true; stopGal(); };
function motiCard(k) {
  const v = kindOf(k), c = $("card"), d = c.firstElementChild; d.textContent = ""; c.hidden = false; const h = el("h2", 0, v.n); h.style.cssText = "font-size:22px;font-weight:700"; if (v.photo) { const w = el("div", "cmp"); for (const [s, t] of [[v.photo, "आपकी फ़ोटो"], [v.src, "3D डिज़ाइन"]]) { const f = el("figure"), i = new Image(); i.src = s; i.alt = ""; f.append(i, el("figcaption", 0, t)); w.append(f); } d.append(h, w); } d.append(...(v.photo ? [] : [h]), btn("3D में घुमाकर देखो", "b p", () => { c.hidden = true; open3({ moti: k, title: v.n }); }));
  const n = el("input", "in"); n.value = v.n; n.maxLength = 30; n.id = "mn"; n.setAttribute("aria-label", "मोती का नाम"); d.append(n);
  const pick = new Set(Array.isArray(v.sizes) ? v.sizes : [v.mm]), w = el("div", "f"), sg = el("div", "seg"); w.append(el("span", 0, "किस-किस mm में आता है (न आता हो तो सब बंद कर दो)"), sg);
  for (const m of MM) { const q = btn(String(m), 0, () => { pick.has(m) ? pick.delete(m) : pick.add(m); q.setAttribute("aria-pressed", pick.has(m)); }); q.setAttribute("aria-pressed", pick.has(m)); sg.append(q); } d.append(w);
  d.append(btn("सेव करो", "b", () => { const sizes = MM.filter(m => pick.has(m)), row = { n: n.value.trim() || v.n, sizes, mm: !sizes.length || sizes.includes(v.mm) ? v.mm : sizes[0] }; const { id, own, im, ...o } = v; put("moti", k, v.own ? { ...o, ...row } : row); c.hidden = true; rebuild(); loadMoti(); toast("सेव हो गया"); }));
  if (v.own) { const q = btn("हमेशा के लिए हटाओ", "b", () => { if (!q._a) { q._a = 1; q.textContent = "पक्का हटाना है? फिर दबाओ"; q.classList.add("on"); return; } put("moti", k, null); c.hidden = true; rebuild(); loadMoti(); }); d.append(q); }
  c.onclick = e => { if (e.target === c) c.hidden = true; };
}
function itemCard(x) {
  const c = $("card"), d = c.firstElementChild; d.textContent = ""; c.hidden = false; const h = el("h2", 0, x.c); h.style.cssText = "font-size:24px;font-weight:800"; const i = el("input", "in"); i.value = x.n; i.maxLength = 50; i.id = "nm"; i.setAttribute("aria-label", "नाम"); const close = () => { c.hidden = true; };
  const s = () => { const v = i.value.trim(); if (v && v !== x.n) { if (x.own) { const { id, own, k, ...r } = x; put(x.k === "m" ? "mala" : "pen", x.id, { ...r, ...(x.hooks ? { hooks: x.hooks.flat() } : {}), n: v }); } else put("name", x.id, { ...(S.name[x.id] || {}), n: v }); rebuild(); } };
  d.append(h, i, btn("सामने लाओ", "b p", () => { s(); close(); goTo(x.id); if (!wide.matches) panel(""); }), btn(off(x) ? "माल आ गया" : "खत्म है", "b", () => { s(); close(); tog(x); }), btn("नाम सेव करो", "b", () => { s(); close(); show(); }));
  if (x.k === "p") d.insertBefore(btn("3D में देखो", "b", () => { s(); close(); open3({ b: BY.get(x.id), title: x.c }); }), d.children[3]);
  if (x.k === "m") d.insertBefore(btn("डिज़ाइन बदलो", "b", () => { s(); close(); goTo(x.id); if (!wide.matches) panel(""); openEdit(BY.get(x.id)); }), d.children[3]);
  if (x.own) { const r = btn("हमेशा के लिए हटाओ", "b", () => { if (!r._a) { r._a = 1; r.textContent = "पक्का हटाना है? फिर दबाओ"; r.classList.add("on"); return; } if (x.asset && assets) assets.delete(x.asset).catch(() => { }); put(x.k === "m" ? "mala" : "pen", x.id, null); for (const o of orders()) if (o.t === x.id || o.b === x.id) put("list", o.id, null); close(); rebuild(); }); d.append(r); }
  c.onclick = e => { if (e.target === c) close(); };
}

/* ── ऊपर टिकी रहने वाली तस्वीर: zoom, खिसकाना और tap ── */
const newView = () => ({ z: 1, x: 0, y: 0 });
async function scene(c, v, p, pen, mark) {
  const r = c.parentElement.getBoundingClientRect(), w = Math.round(r.width * DPR), h = Math.round(r.height * DPR), im = await load(pen).ready; if (!w || !h) return; const g2 = geo(pen); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  /* हर साइज एक ही पैमाने पर: मीटर में 36 तक सब दिखें, इसलिए 18 सच में छोटी और 36 सच में लंबी दिखती है */
  const HS = pathOf(g2.gap, SZ, true).H, top = HS - 36 * IN - 26, tot = 36 * IN + 26 + g2.h - g2.ay; v.hh = HS;
  const pd = (v.pad || 6) * DPR, ha = h - pd - 8 * DPR; v.k = Math.min(ha / tot, w * .8 / Math.max(60, g2.w)); v.oy = pd + (ha - tot * v.k) / 2 - h / 2 - top * v.k; v.w = w; v.h = h; v.g = g2; const lx = w * v.z * .5, ly = h * v.z; v.x = clamp(v.x, -lx, lx); v.y = clamp(v.y, -ly, ly);
  const x = c.getContext("2d"), K = v.k * v.z; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); meter(c, x, v, K, w, h, HS); x.translate(w / 2 + v.x, h / 2 + v.y + v.oy * v.z); x.scale(K, K); x.imageSmoothingQuality = "high"; if (im) x.drawImage(im, -g2.ax, HS - g2.ay, g2.w, g2.h); drawMala(x, p, g2.gap, K, SZ, mark, true);
}
/* साइड का मीटर: पेंडल के सिरे से ऊपर. निशान पर दबाओ तो माला उस साइज की */
function meter(c, x, v, K, w, h, HS) {
  const box = c.parentElement, D = DPR, y = s => h / 2 + v.y + v.oy * v.z + (HS - 4 - s * IN) * K, X = 10 * D; let m = box.querySelector(".mt");
  if (!m) { m = el("div", "mt"); for (const s of SIZES) { const b = btn(s + "″", 0, () => (v.meter || size)(s)); b.dataset.s = s; b.setAttribute("aria-label", s + " इंच"); m.append(b); } box.append(m); }
  x.fillStyle = "#dfe4ee"; x.fillRect(X, y(36), 3 * D, y(0) - y(36)); x.fillStyle = "#0062d6"; x.fillRect(X, y(SZ), 3 * D, y(0) - y(SZ)); x.fillStyle = "#8d93a5";
  for (let s = 0; s <= 36; s++) { const big = SIZES.includes(s), mid = s % 6 === 0; x.fillRect(X + 3 * D, y(s) - D / 2, (big ? 13 : mid ? 10 : 5) * D, D); }
  const cx = w / 2 + v.x; x.strokeStyle = "#0062d6"; x.lineWidth = D; x.setLineDash([4 * D, 4 * D]); x.beginPath(); x.moveTo(X + 56 * D, y(SZ)); x.lineTo(cx - 22 * K, y(SZ)); x.stroke(); x.setLineDash([]);
  for (const b of m.children) { const s = +b.dataset.s; const bh = clamp(3 * IN * K / D, 20, 34); b.style.height = bh + "px"; b.style.fontSize = bh < 28 ? "13px" : ""; b.style.transform = "translateY(" + (y(s) / D - bh / 2) + "px)"; b.setAttribute("aria-pressed", s === SZ); }
}
const toScene = (c, v, e) => { const r = c.getBoundingClientRect(), K = v.k * v.z; return [((e.clientX - r.left) * DPR - v.w / 2 - v.x) / K, ((e.clientY - r.top) * DPR - v.h / 2 - v.y - v.oy * v.z) / K]; };
function zoomTo(v, z, X, Y) { v.z = clamp(z, 1, 9); if (v.z === 1) { v.x = v.y = 0; return; } const K = v.k * v.z; v.x = -X * K; v.y = -Y * K - v.oy * v.z; }
function zoomAt(v, z, px, py) { const f = clamp(z, 1, 9) / v.z; v.x = px - (px - v.x) * f; v.y = py - (py - v.y) * f; v.z *= f; if (v.z < 1.02) Object.assign(v, newView()); }
/* एक उंगली: grab(e) सच लौटाए तो मोती पकड़ा, नहीं तो तस्वीर खिसकती है. दो उंगली: zoom */
function gestures(c, view, draw, h = {}) {
  const P = new Map(); let mode = "", d0 = 0, m0 = null, moved = false; const mid = () => { const [a, b] = [...P.values()], r = c.getBoundingClientRect(); return [Math.hypot(a[0] - b[0], a[1] - b[1]), ((a[0] + b[0]) / 2 - r.left) * DPR - view().w / 2, ((a[1] + b[1]) / 2 - r.top) * DPR - view().h / 2]; };
  c.addEventListener("pointerdown", e => { if (!view()) return; c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); moved = false; if (P.size === 1) mode = h.grab && h.grab(e) ? "bead" : "pan"; else if (P.size === 2) { if (mode === "bead") h.cancel(); mode = "pinch"; m0 = mid(); } });
  c.addEventListener("pointermove", e => { const p = P.get(e.pointerId); if (!p || !view()) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (mode === "pan" && !moved && Math.hypot(dx, dy) < 5) return; if (mode !== "bead") P.set(e.pointerId, [e.clientX, e.clientY]); moved = true; const v = view();
    if (mode === "bead") h.move(e); else if (mode === "pan") { v.x += dx * DPR; v.y += dy * DPR; draw(); } else if (mode === "pinch" && P.size === 2) { const m = mid(); zoomAt(v, v.z * m[0] / (m0[0] || 1), m[1], m[2]); v.x += m[1] - m0[1]; v.y += m[2] - m0[2]; m0 = m; draw(); } });
  const up = e => { if (!P.delete(e.pointerId) || !view()) return; if (mode === "bead") h.drop(); else if (mode === "pan" && !moved && h.tap) h.tap(e); mode = P.size ? "wait" : ""; }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  c.addEventListener("wheel", e => { e.preventDefault(); const v = view(), r = c.getBoundingClientRect(); if (!v) return; zoomAt(v, v.z * Math.exp(-e.deltaY * .0015), (e.clientX - r.left) * DPR - v.w / 2, (e.clientY - r.top) * DPR - v.h / 2); draw(); }, { passive: false });
}
function zoomBar(view, draw, spot) {
  const w = el("div", "zb gl"), go = (z, s) => { const v = view(); zoomTo(v, z, s[0], s[1]); draw(); }, here = () => { const v = view(), K = v.k * v.z; return [-v.x / K, (-v.y - v.oy * v.z) / K]; };
  const b = (t, l, f) => { const q = btn(t, 0, f); q.setAttribute("aria-label", l); w.append(q); }; b("+", "पास लाओ", () => { const v = view(); go(v.z * 1.6, v.z < 1.1 ? spot() : here()); }); b("−", "दूर करो", () => go(view().z / 1.6, here())); b("मोती", "मोती पास से", () => go(3.6, spot())); b("पेंडल", "पेंडल पास से", () => { const v = view(), g2 = v.g; go(Math.min(v.h * .8 / (g2.h * v.k), v.w * .7 / (g2.w * v.k)), [0, v.hh - g2.ay + g2.h / 2]); }); b("पूरा", "पूरी माला", () => go(1, [0, 0])); return w;
}

/* ── नई माला ── */
function addMala(p, n) { const id = uid("m"), c = Math.max(0, ...TOP.map(x => +(x.c.match(/^M-(\d+)$/) || [])[1] || 0)) + 1; put("mala", id, { c: "M-" + String(c).padStart(2, "0"), n, p, ts: Date.now() }); return id; }
let mkV = newView(), mk = { col: "black", lines: 3, bead: "round", grp: 2, sets: 4, run: 0, xt: "black", mm: 0 }, mkN = "";
function rMake() {
  const f = el("div"); f.id = "mk"; const top = el("div", "mtop"), c = el("canvas"), info = el("p", "sub"); c.id = "mkc"; info.style.margin = 0; const box = el("div", "view"); box.append(c, zoomBar(() => mkV, () => dr(), () => { const P = pathOf(geo(cur(B)).gap, SZ, true), a = P.at(P.L - 26); return [0, a[1]]; })); top.append(el("h2", 0, "नई माला बनाओ"), box, info); pan.append(top); gestures(c, () => mkV, () => dr());
  let dq = 0; const dr = () => { cancelAnimationFrame(dq); dq = requestAnimationFrame(() => { scene(c, mkV, mk, cur(B)); const q = recipe(mk); info.textContent = [q.chid, q.moti, q.cry].filter(Boolean).join(" · "); }); };
  const row = (t, k, o) => { const w = el("div", "f"), s = el("div", "seg"); w.append(el("span", 0, t), s); for (const [v, n] of o) { const b = btn(n, 0, () => { mk = { ...mk, [k]: v }; s.querySelectorAll("button").forEach(z => z.setAttribute("aria-pressed", z === b)); dr(); }); b.setAttribute("aria-pressed", mk[k] === v); s.append(b); } f.append(w); };
  const nums = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, String(a + i)]);
  row("चिड़ का रंग", "col", [["black", "काली"], ["red", "लाल"]]); row("चिड़ की लाइन", "lines", nums(1, 5)); { const w = el("div", "f"), kr = motiRow(kinds().map(k => [k, "", kindOf(k).n]), (k, c, b) => { mk = { ...mk, bead: k }; kr.querySelectorAll("button").forEach(z => z.setAttribute("aria-pressed", z === b)); dr(); }, mk.bead); kr.append(btn("+ मोती की फ़ोटो", "plus", () => openAdd("moti"))); w.append(el("span", 0, "मोती"), kr); f.append(w); } row("मोती का साइज (mm)", "mm", [[0, "आम"], ...MM.map(n => [n, String(n)])]); row("एक जगह कितने मोती", "grp", nums(1, 3)); row("एक तरफ कितनी जगह", "sets", nums(0, 6)); row("पेंडल के पास भरे मोती", "run", nums(0, 5)); row("टायर", "xt", Object.entries(XT));
  const i = el("input", "in"); i.id = "mkn"; i.placeholder = "माला का नाम"; i.value = mkN; i.maxLength = 50; i.oninput = () => { mkN = i.value; }; i.setAttribute("aria-label", "माला का नाम");
  f.append(i, btn("मोती खुद ऊपर-नीचे करो", "b", () => openEdit({ p: mk, c: "नई माला", n: mkN.trim(), fresh: true })), btn("माला सेव करो", "b p", () => { const id = addMala(mk, mkN.trim() || kindOf(mk.bead).n + ", " + mk.lines + " लाइन"); mkN = ""; A.hold = false; rebuild(id); if (!wide.matches) panel(""); else render(); toast("नई माला ऊपर आ गई"); }));
  pan.append(f); requestAnimationFrame(dr);
}

/* ── डिज़ाइन बदलो: मोती पकड़कर ऊपर-नीचे ── */
const ec = $("ec"), TOPS = 15;
function openEdit(x) {
  const gap = geo(cur(B)).gap, P = pathOf(gap, SZ, true); E = { x, P, gap, col: x.p.col, lines: x.p.lines, bead: x.p.bead, xt: x.p.xt, it: beads(x.p, P.L), sel: new Set(), grp: false, un: [], s: cur(B).s, mm: 0, v: newView() };
  $("edit").hidden = false; $("et").textContent = x.c + (x.n ? " · " + x.n : ""); E.sel = new Set([E.it.length - 1].filter(i => i >= 0)); $("er").hidden = !x.ed; $("eb").scrollTop = 0; eTools(); eDraw();
}
const snap = () => JSON.stringify({ it: E.it, col: E.col, lines: E.lines, s: E.s }), keep = () => { E.un.push(snap()); if (E.un.length > 40) E.un.shift(); };
const patOf = () => ({ col: E.col, lines: E.lines, bead: E.bead, grp: 1, sets: 0, run: 0, xt: E.xt, items: E.it.map(q => ({ k: q.k, c: q.c, mm: q.mm, f: Math.round(clamp(q.s / E.P.L, 0, 1) * 1e4) / 1e4 })) });
function cluster(i) { const s = new Set([i]); for (const d of [-1, 1]) for (let j = i; E.it[j + d]; j += d) { const a = E.it[Math.min(j, j + d)], b = E.it[Math.max(j, j + d)]; if (b.s - len(b) / 2 - a.s - len(a) / 2 > 2.6) break; s.add(j + d); } return s; }
/* चुने मोती (एक जुड़ा टुकड़ा) को c पर रखो, बाकी अपने आप खिसकें; जगह न हो तो false */
function settle(base, sel, c) {
  const blk = base.filter((_, i) => sel.has(i)), rest = base.filter((_, i) => !sel.has(i)), tot = blk.reduce((a, q) => a + len(q), 0), lo = TOPS, hi = E.P.L - 1; if (rest.reduce((a, q) => a + len(q), tot) > hi - lo) return null;
  const mid = blk.length ? (blk[0].s - len(blk[0]) / 2 + blk[blk.length - 1].s + len(blk[blk.length - 1]) / 2) / 2 : c, up = rest.filter(q => q.s < c || (q.s === c && q.s < mid)), dn = rest.filter(q => !up.includes(q)), sum = a => a.reduce((z, q) => z + len(q), 0);
  c = clamp(c, lo + sum(up) + tot / 2, hi - sum(dn) - tot / 2); let l = c - tot / 2; const o = blk.map(q => { const v = { ...q, s: l + len(q) / 2, _: 1 }; l += len(q); return v; });
  l = c - tot / 2; const U = [...up].reverse().map(q => { const v = { ...q, s: Math.min(q.s, l - len(q) / 2) }; l = v.s - len(q) / 2; return v; }).reverse(); l = lo; U.forEach(v => { v.s = Math.max(v.s, l + len(v) / 2); l = v.s + len(v) / 2; });
  l = c + tot / 2; const V = dn.map(q => { const v = { ...q, s: Math.max(q.s, l + len(q) / 2) }; l = v.s + len(q) / 2; return v; }); l = hi; [...V].reverse().forEach(v => { v.s = Math.min(v.s, l - len(v) / 2); l = v.s - len(v) / 2; });
  return [...U, ...o, ...V];
}
function apply(n) { if (!n) { toast("माला भर गई, और जगह नहीं है"); return false; } E.sel = new Set(n.map((q, i) => q._ ? i : -1).filter(i => i >= 0)); E.it = n.map(({ _, ...q }) => q); return true; }
const mids = () => { const a = [...E.sel].sort((p, q) => p - q).map(i => E.it[i]); return a.length ? (a[0].s - len(a[0]) / 2 + a[a.length - 1].s + len(a[a.length - 1]) / 2) / 2 : 0; };
function eSize(v) { const o = E.P.L; { const t = E; E = null; size(v); E = t; } E.P = pathOf(E.gap, SZ, true); E.it = beads({ items: E.it.map(q => ({ ...q, f: q.s / o })) }, E.P.L); E.sel = new Set(); E.un = []; eTools(); eDraw(); }
let eQ = 0; const eDraw = () => { cancelAnimationFrame(eQ); eQ = requestAnimationFrame(() => {
  if (!E || $("edit").hidden) return; const b = { ...cur(B), s: E.s }, g2 = geo(b);
  if (Math.abs(g2.gap - E.gap) > .01) { const f = pathOf(g2.gap, SZ, true); E.it.forEach(q => { q.s *= f.L / E.P.L; }); E.P = f; E.gap = g2.gap; }
  if (!E.v.k) scene(ec, E.v, patOf(), b, E.sel).then(() => { if (E && E.v.k) { zoomTo(E.v, 2.4, 0, E.P.at(E.P.L - 34)[1]); eDraw(); } }); else scene(ec, E.v, patOf(), b, E.sel); const q = recipe(patOf()); $("ei").textContent = [q.chid, q.moti, q.cry].filter(Boolean).join(" · "); $("eu").disabled = !E.un.length; const n = E.sel.size; document.querySelectorAll("#eb [data-n]").forEach(z => { z.disabled = !n; });
}); };
let ed = null; const eHit = e => { const [X, Y] = toScene(ec, E.v, e); let best = -1, q = 24 * DPR / (E.v.k * E.v.z); E.it.forEach((b, i) => { const a = E.P.at(b.s), d = Math.hypot(Math.abs(X) - a[0], Y - a[1]); if (d < Math.max(q, len(b) * .6) && (best < 0 || d < eHit.d)) { eHit.d = d; best = i; } }); return [best, X, Y]; };
gestures(ec, () => E && E.v, eDraw, {
  grab(e) { const [i, X, Y] = eHit(e); if (i < 0) return false; if (!E.sel.has(i) || !E.grp) E.sel = E.grp ? cluster(i) : new Set([i]); ed = { base: E.it.map(b => ({ ...b })), sel: new Set(E.sel), s0: E.P.nearest(Math.abs(X), Y)[0], c0: mids(), was: snap(), mv: false }; eDraw(); return true; },
  move(e) { if (!ed) return; const [X, Y] = toScene(ec, E.v, e), s = E.P.nearest(Math.abs(X), Y)[0]; if (!ed.mv && Math.abs(s - ed.s0) < 6 * DPR / (E.v.k * E.v.z)) return; ed.mv = true; const n = settle(ed.base, ed.sel, ed.c0 + s - ed.s0); if (n) apply(n); eDraw(); },
  drop() { if (ed && ed.mv) { E.un.push(ed.was); eDraw(); } ed = null; },
  cancel() { if (ed) { E.it = ed.base; E.sel = ed.sel; } ed = null; eDraw(); },
  tap() { E.sel = new Set(); eDraw(); }
});
$("ew").append(zoomBar(() => E.v, eDraw, () => { const a = E.P.at(E.sel.size ? mids() : E.P.L - 26); return [a[0], a[1]]; }));
function eMove(d) { if (!E.sel.size) return; keep(); apply(settle(E.it, E.sel, mids() + d)); eDraw(); }
function eAdd(k, c) {
  const mm = E.mm || defMm(k);
  keep(); let at; if (E.sel.size) { const i = Math.max(...E.sel); at = E.it[i].s + len(E.it[i]) / 2 + len({ k, mm }) / 2 + .01; } else { let g0 = -1; [{ s: TOPS, z: 0 }, ...E.it.map(q => ({ s: q.s, z: len(q) / 2 })), { s: E.P.L, z: 0 }].forEach((q, i, a) => { if (i) { const g = q.s - q.z - a[i - 1].s - a[i - 1].z; if (g > g0) { g0 = g; at = a[i - 1].s + a[i - 1].z + g / 2; } } }); }
  const nb = { k, c, mm, s: at }, all = [...E.it, nb].sort((a, b) => a.s - b.s); if (!apply(settle(all, new Set([all.indexOf(nb)]), at))) E.un.pop(); eDraw();
}
/* कॉपी: चुना मोती या उसका पूरा गुच्छा. वैसा ही एक और सबसे खाली चिड़ में लगता है, और दूसरी माला में भी पेस्ट हो सकता है */
let clip = null;
function eCopy(all) { if (!E.sel.size) return; const s = all ? cluster([...E.sel][0]) : E.sel; clip = [...s].sort((a, b) => a - b).map(i => ({ k: E.it[i].k, c: E.it[i].c, mm: E.it[i].mm })); ePaste(all ? "पूरा गुच्छा कॉपी हुआ, पकड़कर सरकाओ" : "कॉपी हुआ, पकड़कर सरकाओ"); }
function ePaste(msg) {
  if (!clip) return; keep(); let g0 = -1, c = E.P.L / 2; [{ s: TOPS, z: 0 }, ...E.it.map(q => ({ s: q.s, z: len(q) / 2 })), { s: E.P.L, z: 0 }].forEach((q, i, a) => { if (i) { const g = q.s - q.z - a[i - 1].s - a[i - 1].z; if (g > g0) { g0 = g; c = a[i - 1].s + a[i - 1].z + g / 2; } } });
  const tot = clip.reduce((a, q) => a + len(q), 0); let l = c - tot / 2; const add = clip.map(q => { const v = { ...q, s: l + len(q) / 2 }; l += len(q); return v; }), n = E.it.length;
  if (!apply(settle([...E.it, ...add], new Set(add.map((_, i) => n + i)), c))) { E.un.pop(); eDraw(); return; }
  E.grp = clip.length > 1; if (E.v.z > 1.05) { const a = E.P.at(mids()); zoomTo(E.v, E.v.z, a[0], a[1]); } const y = $("eb").scrollTop; eTools(); $("eb").scrollTop = y; eDraw(); toast(msg);
}
function eSwap(k, c) { eSet(q => ({ ...q, k, c, mm: E.mm || defMm(k) })); }
function eSet(f) { keep(); const pick = new Set(E.sel); let n = E.it.map((q, i) => pick.has(i) ? f(q) : q); for (const i of pick) { const z = settle(n, new Set([i]), n[i].s); if (!z) { E.un.pop(); toast("माला भर गई, और जगह नहीं है"); return; } n = z.map(({ _, ...q }) => q); } E.it = n; eDraw(); }
function eEven() {
  const C = []; for (let i = 0; i < E.it.length;) { const s = [...cluster(i)].sort((a, b) => a - b); C.push(s); i = s[s.length - 1] + 1; } if (C.length < 3) return toast("कम से कम तीन जगह मोती चाहिए"); keep();
  const ln = c => c.reduce((a, i) => a + len(E.it[i]), 0), f = c => E.it[c[0]].s - len(E.it[c[0]]) / 2, a = f(C[0]), z = C[C.length - 1], g = (f(z) - a - C.slice(0, -1).reduce((q, c) => q + ln(c), 0)) / (C.length - 1); let p = a; for (const c of C) { for (const i of c) { const l = len(E.it[i]); E.it[i].s = p + l / 2; p += l; } p += g; } eDraw();
}
const XK = [["xt", "black", "काला टायर"], ["xt", "red", "लाल टायर"], ["xt", "silver", "सिल्वर टायर"]], KINDS = () => [...kinds().map(k => [k, "", kindOf(k).n]), ...XK];
function motiRow(list, f, on) { const kd = el("div", "kd"); for (const [k, c, n] of list) { const b = btn("", 0, () => f(k, c, b)), v = el("canvas"); v.width = v.height = 108; const s = icon(k, c, k === "xt" ? 60 : 96); v.getContext("2d").drawImage(s, 54 - s.width / 2, 54 - s.height / 2); b.append(v, n); if (on) b.setAttribute("aria-pressed", on === k); kd.append(b); } return kd; }
function eTools() {
  const t = $("eb"); t.textContent = ""; let mode = "add";
  const seg = (o, on, f) => { const s = el("div", "seg"); for (const [v, n] of o) { const b = btn(n, 0, () => { f(v); s.querySelectorAll("button").forEach(z => z.setAttribute("aria-pressed", z === b)); }); b.setAttribute("aria-pressed", v === on); s.append(b); } return s; }, field = (n, e) => { const w = el("div", "f"); w.append(el("span", 0, n), e); return w; };
  const mv = el("div", "mv"); for (const [n, f, need] of [["↑ ऊपर", () => eMove(-4), 1], ["↓ नीचे", () => eMove(4), 1], ["हटाओ", () => { keep(); E.it = E.it.filter((_, i) => !E.sel.has(i)); E.sel = new Set(); eDraw(); }, 1], ["बराबर दूरी", eEven, 0]]) { const b = btn(n, "b", f); if (need) b.dataset.n = 1; mv.append(b); }
  const kd = motiRow(KINDS(), (k, c) => mode === "add" || !E.sel.size ? eAdd(k, c) : eSwap(k, c)); kd.append(btn("+ मोती की फ़ोटो", "plus", () => openAdd("moti")));
  const cp = el("div", "mv cp"); for (const [n, f, need] of [["मोती कॉपी", () => eCopy(false), 1], ["पूरा गुच्छा कॉपी", () => eCopy(true), 1], ["पेस्ट", () => ePaste("पेस्ट हुआ, पकड़कर सरकाओ"), 0]]) { const b = btn(n, "b", f); if (need) b.dataset.n = 1; else b.disabled = !clip; cp.append(b); }
  const rg = el("input"); rg.type = "range"; rg.id = "ps"; rg.min = .35; rg.max = 2.2; rg.step = .05; rg.value = E.s; rg.onpointerdown = keep; rg.oninput = () => { E.s = +rg.value; eDraw(); };
  t.append(seg([[false, "एक मोती"], [true, "पूरा गुच्छा"]], E.grp, v => { E.grp = v; if (E.sel.size) E.sel = v ? cluster([...E.sel][0]) : new Set([[...E.sel][0]]); eDraw(); }), mv, cp, seg([["add", "नया मोती जोड़ो"], ["swap", "चुना मोती बदलो"]], mode, v => { mode = v; }), kd, field("मोती का साइज (mm)", seg([[0, "आम"], ...MM.map(n => [n, String(n)])], E.mm, v => { E.mm = v; if (E.sel.size) eSet(q => ({ ...q, mm: v || defMm(q.k) })); })), field("माला की लंबाई", seg(SIZES.map(n => [n, n + " इंच"]), SZ, eSize)),
    field("चिड़ की लाइन", seg([1, 2, 3, 4, 5].map(n => [n, String(n)]), E.lines, v => { keep(); E.lines = v; eDraw(); })), field("चिड़ का रंग", seg([["black", "काली"], ["red", "लाल"]], E.col, v => { keep(); E.col = v; eDraw(); })), field("पेंडल का साइज", rg));
}
$("eu").onclick = () => { const o = E.un.pop(); if (!o) return; const v = JSON.parse(o); Object.assign(E, { it: v.it, col: v.col, lines: v.lines, s: v.s }); E.P = pathOf(E.gap, SZ, true); E.sel = new Set(); eTools(); eDraw(); };
$("ex").onclick = () => { if (E.un.length && !$("ex")._a) { $("ex")._a = 1; $("ex").textContent = "बिना सेव बंद?"; setTimeout(() => { $("ex")._a = 0; $("ex").textContent = "बंद करो"; }, 3000); return; } $("edit").hidden = true; E = null; };
function eDone(id, m) { const b = cur(B); if (Math.abs(E.s - b.s) > .001) put("name", b.id, { ...(S.name[b.id] || {}), s: E.s }); $("edit").hidden = true; E = null; $("ex")._a = 0; $("ex").textContent = "बंद करो"; rebuild(id); if (!wide.matches) panel(""); toast(m); }
$("en").onclick = () => { const p = patOf(), n = E.x.fresh ? E.x.n || "मेरी माला" : (E.x.n + " (नई)").slice(0, 50); mkN = ""; A.hold = false; eDone(addMala(p, n), "नई माला बनकर ऊपर आ गई"); };
$("es").onclick = () => { const x = E.x, p = patOf(); if (x.fresh) return $("en").onclick(); if (x.own) put("mala", x.id, { c: x.c, n: x.n, p, ts: x.ts || 0 }); else put("edit", x.id, { p }); eDone(x.id, x.c + " बदल गई"); };
$("er").onclick = () => { const id = E.x.id; put("edit", id, null); E.s = cur(B).s; eDone(id, "पहले जैसी हो गई"); };

/* ── फ़ोटो से पेंडल: घेरा बनाओ, बैकग्राउंड हटाओ, कुंडे दबाओ ── */
let Q = null;
function openAdd(m) { $("add").hidden = false; Q = { moti: m === "moti" }; $("ah").textContent = Q.moti ? "नया मोती जोड़ो" : "नया पेंडल जोड़ो"; step0(); }
$("ax").onclick = () => { $("add").hidden = true; Q = null; };
function takePhoto(fl) {
  if (!fl) return; const im = new Image(), u = URL.createObjectURL(fl); im.onload = () => { if (!Q) return; const s = Math.min(1, 1200 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = im.naturalWidth * s; c.height = im.naturalHeight * s; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); Q.src = c; step1(); };
  im.onerror = () => toast("यह फ़ोटो नहीं खुली, JPG या PNG डालो"); im.src = u;
}
function step0() {
  const b = $("addb"), f = $("af"); b.textContent = f.textContent = ""; const w = el("div", "cam");
  for (const [id, t, d, cam] of [["cam", "कैमरा खोलो", Q.moti ? "अभी मोती की फ़ोटो खींचो" : "अभी पेंडल की फ़ोटो खींचो", 1], ["ph", "गैलरी से चुनो", "पहले से खींची फ़ोटो", 0]]) {
    const l = el("label", "b" + (cam ? " p" : "")), i = el("input"); i.type = "file"; i.accept = "image/*"; i.id = id; if (cam) i.setAttribute("capture", "environment"); i.onchange = () => { takePhoto(i.files[0]); i.value = ""; };
    l.insertAdjacentHTML("beforeend", cam ? '<svg viewBox="0 0 24 24"><path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.6"/></svg>' : '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m4 18 5.5-5 3.5 3 3-2.5 4.5 4"/></svg>'); l.append(el("b", 0, t), el("small", 0, d), i); w.append(l);
  }
  const u = el("ul", "tips"); for (const t of Q.moti ? ["एक मोती को सादे सफ़ेद कागज़ पर रखो", "बहुत पास से खींचो, मोती बड़ा और साफ़ दिखे", "छेद ऊपर-नीचे की तरफ़ रखो"] : ["पेंडल को सादे कागज़ या हाथ पर रखो", "पास से खींचो, पेंडल फ़ोटो में बड़ा दिखे", "दोनों कुंडे साफ़ दिखने चाहिए"]) u.append(el("li", 0, t)); b.append(w, u);
}
function canvasPt(c, e) { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; }
function step1() {
  const b = $("addb"), f = $("af"); b.textContent = f.textContent = ""; b.append(el("p", "sub", Q.moti ? "एक मोती के चारों तरफ उंगली से घेरा बनाओ, किनारे से थोड़ा बाहर।" : "पेंडल के चारों तरफ उंगली से घेरा बनाओ, किनारे से थोड़ा बाहर। माला घेरे में मत लो।")); const c = el("canvas"); c.id = "lc"; c.width = Q.src.width; c.height = Q.src.height; const x = c.getContext("2d"); let P = [];
  const dr = () => { x.drawImage(Q.src, 0, 0); if (P.length) { x.beginPath(); P.forEach(p => x.lineTo(p[0], p[1])); x.closePath(); x.fillStyle = "rgba(0,98,214,.16)"; x.fill(); x.strokeStyle = "#0062d6"; x.lineWidth = c.width / 160; x.stroke(); } }; dr();
  let on = false; c.onpointerdown = e => { on = true; P = [canvasPt(c, e)]; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (on) { P.push(canvasPt(c, e)); dr(); } }; c.onpointerup = () => { on = false; nx.disabled = P.length < 12; };
  const nx = btn("आगे", "b p", () => { Q.P = P; cut(); if (!Q.cut) return toast("घेरा थोड़ा बड़ा बनाओ"); Q.moti ? step2m() : step2(); }); nx.disabled = true; b.append(c); f.append(btn("फिर से खींचो", "b", step0), nx);
}
function cut(th = 40) {
  Q.cut = null; const P = Q.P, xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.max(0, Math.floor(Math.min(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys))), w = Math.min(Q.src.width, Math.ceil(Math.max(...xs))) - x0, h = Math.min(Q.src.height, Math.ceil(Math.max(...ys))) - y0; if (w < 30 || h < 30) return;
  const m = document.createElement("canvas"); m.width = w; m.height = h; const mx = m.getContext("2d", { willReadFrequently: true }); mx.beginPath(); P.forEach(p => mx.lineTo(p[0] - x0, p[1] - y0)); mx.fill(); const M = mx.getImageData(0, 0, w, h).data, D = Q.src.getContext("2d").getImageData(x0, y0, w, h), d = D.data, N = w * h, bg = new Uint8Array(N);
  const f = i => { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; return [(r + g + b) / 3 * .55, (r - g) * 1.1, (g - b) * 1.1]; };
  // घेरे की लकीर जिन रंगों से गुज़री वही बैकग्राउंड है
  const cl = []; for (let i = 0; i < P.length; i += Math.max(1, P.length >> 7)) { const X = clamp(Math.round(P[i][0] - x0), 0, w - 1), Y = clamp(Math.round(P[i][1] - y0), 0, h - 1), v = f(Y * w + X); let n = cl.find(q => Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < 16); if (n) n[3]++; else cl.push([...v, 1]); }
  const C = cl.filter(q => q[3] > 1), st = [], T = th * .62, push = i => { if (!bg[i]) { const v = f(i); if (!M[i * 4 + 3] || (th && C.some(q => Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < T))) { bg[i] = 1; st.push(i); } } };
  for (let X = 0; X < w; X++) { push(X); push(N - w + X); } for (let Y = 0; Y < h; Y++) { push(Y * w); push(Y * w + w - 1); }
  while (st.length) { const p = st.pop(), X = p % w; if (X) push(p - 1); if (X < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < N - w) push(p + w); }
  // सबसे बड़ा टुकड़ा ही रखो, इधर-उधर के छोटे टुकड़े हटाओ
  { const id = new Int32Array(N); let best = 0, bi = 0, c = 0; for (let i = 0; i < N; i++) { if (bg[i] || id[i]) continue; c++; let n = 0; const q = [i]; id[i] = c; while (q.length) { const p = q.pop(), X = p % w; n++; for (const z of [X && p - 1, X < w - 1 && p + 1, p >= w && p - w, p < N - w && p + w]) if (z && !bg[z] && !id[z]) { id[z] = c; q.push(z); } } if (n > best) { best = n; bi = c; } } for (let i = 0; i < N; i++) if (id[i] !== bi) bg[i] = 1; }
  for (let i = 0; i < N; i++) M[i * 4 + 3] = bg[i] ? 0 : 255; const hard = new ImageData(w, h); hard.data.set(M); mx.putImageData(hard, 0, 0);
  const s = document.createElement("canvas"); s.width = w; s.height = h; const sx = s.getContext("2d"); sx.filter = "blur(1px)"; sx.drawImage(m, 0, 0); const E = sx.getImageData(0, 0, w, h).data; let c = 0; for (let i = 0; i < N; i++) { const a = clamp((E[i * 4 + 3] - 90) * 1.9, 0, 255); d[i * 4 + 3] = a; if (a > 128) c++; }
  if (c < 300) return; const o = document.createElement("canvas"); o.width = w; o.height = h; o.getContext("2d").putImageData(D, 0, 0); Q.cut = o;
}
function trim(s, an) {
  const D = Math.ceil(Math.hypot(s.width, s.height)), t = document.createElement("canvas"); t.width = t.height = D; const y = t.getContext("2d", { willReadFrequently: true }); y.translate(D / 2, D / 2); y.rotate(an); y.drawImage(s, -s.width / 2, -s.height / 2);
  const px = y.getImageData(0, 0, D, D).data; let X0 = D, Y0 = D, X1 = 0, Y1 = 0; for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) if (px[(j * D + i) * 4 + 3] > 90) { X0 = Math.min(X0, i); X1 = Math.max(X1, i); Y0 = Math.min(Y0, j); Y1 = Math.max(Y1, j); } return [t, X0, Y0, X1 - X0 + 1, Y1 - Y0 + 1];
}
function step2m() {
  const b = $("addb"), f = $("af"); b.textContent = f.textContent = ""; b.append(el("p", "sub", "मोती को सीधा करो: नीली लकीर धागे की दिशा है, छेद उसी पर आना चाहिए।")); const c = el("canvas"); c.id = "mc"; c.width = c.height = 560; b.append(c); const x = c.getContext("2d"); let an = 0, sh = "round", mm = 5;
  const dr = () => { x.clearRect(0, 0, 560, 560); const [t, X, Y, w, h] = trim(Q.cut, an), k = 400 / Math.max(w, h); x.strokeStyle = "#0062d6"; x.lineWidth = 3; x.beginPath(); x.moveTo(280, 10); x.lineTo(280, 550); x.stroke(); x.imageSmoothingQuality = "high"; x.drawImage(t, X, Y, w, h, 280 - w * k / 2, 280 - h * k / 2, w * k, h * k); };
  const rng = (n, id, v, a, z, g) => { const l = el("label", "f"), i = el("input"); i.type = "range"; i.id = id; i.min = a; i.max = z; i.value = v; i.oninput = () => g(+i.value); l.append(el("span", 0, n), i); b.append(l); }, seg = (n, o, on, g) => { const w = el("div", "f"), s = el("div", "seg"); for (const [v, t] of o) { const q = btn(t, 0, () => { g(v); s.querySelectorAll("button").forEach(z => z.setAttribute("aria-pressed", z === q)); }); q.setAttribute("aria-pressed", v === on); s.append(q); } w.append(el("span", 0, n), s); b.append(w); };
  rng("घुमाकर सीधा करो", "mr", 0, -90, 90, v => { an = v * Math.PI / 180; dr(); }); rng("बैकग्राउंड कितना हटाना है", "th", 40, 0, 100, v => { const o = Q.cut; cut(v); if (!Q.cut) Q.cut = o; dr(); });
  seg("मोती का आकार (3D के लिए)", [["round", "गोल"], ["oval", "ओवल"], ["cut", "कट"], ["disco", "डिस्को"], ["pipe", "पाइप"], ["cone", "कोन"]], sh, v => { sh = v; }); seg("साइज (mm, चौड़ाई)", MM.map(n => [n, String(n)]), mm, v => { mm = v; });
  const nm = el("input", "in"); nm.id = "mnn"; nm.placeholder = "मोती का नाम"; nm.maxLength = 30; nm.setAttribute("aria-label", "मोती का नाम"); b.append(nm);
  const go = btn("मोती सेव करो", "b p", async () => {
    go.disabled = true; const [t, X, Y, w, h] = trim(Q.cut, an), k = Math.min(1, 300 / Math.max(w, h)), o = document.createElement("canvas"); o.width = Math.max(8, Math.round(w * k)); o.height = Math.max(8, Math.round(h * k)); const y = o.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(t, X, Y, w, h, 0, 0, o.width, o.height);
    const id = uid("b"), row = { n: nm.value.trim() || "मेरा मोती", ar: Math.round(o.height / o.width * 1000) / 1000, mm, shape: sh, ts: Date.now() }; try { if (assets) row.asset = (await assets.upload(await new Promise(r => o.toBlob(r, "image/webp", .92)))).id; } catch (e) { } if (!row.asset) row.src = o.toDataURL("image/webp", .85);
    put("moti", id, row); $("add").hidden = true; Q = null; goods(); if (open === "make") mk = { ...mk, bead: id }; await loadMoti(); toast("नया मोती जुड़ गया");
  }); f.append(btn("घेरा फिर से", "b", step1), go); dr();
}
function step2() {
  const b = $("addb"), f = $("af"); b.textContent = f.textContent = ""; b.append(el("p", "sub", "अब कुंडा दबाओ। दो कुंडे हों तो दोनों दबाओ, एक हो तो एक।")); const c = el("canvas"); c.id = "lc"; let K = []; const x = c.getContext("2d");
  const dr = () => { const s = Q.cut; c.width = s.width; c.height = s.height; c.style.maxHeight = "46vh"; c.style.objectFit = "contain"; c.style.width = "auto"; c.style.maxWidth = "100%"; c.style.margin = "auto"; if (s.width < 300) c.style.height = "40vh"; x.drawImage(s, 0, 0); for (const p of K) { x.beginPath(); x.arc(p[0], p[1], s.width / 28, 0, 7); x.lineWidth = s.width / 80; x.strokeStyle = "#0062d6"; x.stroke(); } nx.disabled = !K.length; };
  c.onpointerdown = e => { if (K.length > 1) K = []; K.push(canvasPt(c, e)); dr(); };
  const lb = el("label", "f"), rg = el("input"); rg.type = "range"; rg.id = "th"; rg.min = 0; rg.max = 100; rg.value = 40; rg.oninput = () => { const o = Q.cut; cut(+rg.value); if (!Q.cut) Q.cut = o; dr(); }; lb.append(el("span", 0, "बैकग्राउंड कितना हटाना है"), rg);
  const sz = el("div", "f"), sg = el("div", "seg"); let S0 = .75; sz.append(el("span", 0, "पेंडल का साइज"), sg); for (const [v, n] of [[.6, "छोटा"], [.75, "बीच का"], [1, "बड़ा"]]) { const q = btn(n, 0, () => { S0 = v; sg.querySelectorAll("button").forEach(z => z.setAttribute("aria-pressed", z === q)); }); q.setAttribute("aria-pressed", v === S0); sg.append(q); }
  const nm = el("input", "in"); nm.id = "pn"; nm.placeholder = "पेंडल का नाम"; nm.maxLength = 50; nm.setAttribute("aria-label", "पेंडल का नाम");
  const nx = btn("पेंडल सेव करो", "b p", async () => {
    nx.disabled = true; K.sort((a, b) => a[0] - b[0]); const s = Q.cut, an = K.length > 1 ? -Math.atan2(K[1][1] - K[0][1], K[1][0] - K[0][0]) : 0, D = Math.ceil(Math.hypot(s.width, s.height)), t = document.createElement("canvas"); t.width = t.height = D; const y = t.getContext("2d", { willReadFrequently: true }); y.translate(D / 2, D / 2); y.rotate(an); y.drawImage(s, -s.width / 2, -s.height / 2);
    const px = y.getImageData(0, 0, D, D).data; let X0 = D, Y0 = D, X1 = 0, Y1 = 0; for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) if (px[(j * D + i) * 4 + 3] > 40) { X0 = Math.min(X0, i); X1 = Math.max(X1, i); Y0 = Math.min(Y0, j); Y1 = Math.max(Y1, j); }
    const sc = Math.min(1, 520 / Math.max(X1 - X0, Y1 - Y0)), o = document.createElement("canvas"); o.width = Math.ceil((X1 - X0 + 1) * sc); o.height = Math.ceil((Y1 - Y0 + 1) * sc); const z = o.getContext("2d"); z.imageSmoothingQuality = "high"; z.drawImage(t, X0, Y0, X1 - X0 + 1, Y1 - Y0 + 1, 0, 0, o.width, o.height);
    const hk = K.flatMap(p => { const a = p[0] - s.width / 2, b = p[1] - s.height / 2; return [Math.round((a * Math.cos(an) - b * Math.sin(an) + D / 2 - X0) * sc), Math.round((a * Math.sin(an) + b * Math.cos(an) + D / 2 - Y0) * sc)]; });
    const bl = await new Promise(r => o.toBlob(r, "image/webp", .88)), id = uid("p"), n = Math.max(0, ...BOT.map(v => +(v.c.match(/^P-(\d+)$/) || [])[1] || 0)) + 1, row = { c: "P-" + String(n).padStart(2, "0"), n: nm.value.trim() || "नया पेंडल", w: o.width, h: o.height, hooks: hk, s: S0, ts: Date.now() };
    try { if (assets) row.asset = (await assets.upload(bl)).id; } catch (e) { } if (!row.asset) row.src = o.toDataURL("image/webp", .8);
    put("pen", id, row); $("add").hidden = true; Q = null; B.hold = false; rebuild(id); if (!wide.matches) panel(""); toast(row.c + " नीचे आ गया");
  });
  b.append(c, lb, sz, nm); f.append(btn("घेरा फिर से", "b", step1), nx); dr();
}

/* ── बोलकर बनाओ ── */
const SAY = setup({ uid, icon, $, el, btn, S, toast, pathOf, len, defMm, noMm, kindOf, kinds, geo, scene, newView, zoomTo, gestures, zoomBar, addMala, put, rebuild, goTo, recipe, BOT: () => BOT, off, okPat, still, save, openBig: () => { V.tab = "3d"; openBig(); }, curPen: () => cur(B), size: () => SZ, sizeTo: z => { if (z !== SZ) size(z); }, free: () => { A.hold = B.hold = false; } });
$("bV").onclick = () => { if (!spinning) SAY.open(); };

/* ── APK: फ़ोन का अपना माइक, और पीछे वाला बटन ── */
if (window.PrachiApp) {
  let pa = () => { }, fi = () => { }, st = () => { }, on = false, wait = null, gone = () => { };
  window.prachiVoice = (k, t) => { if (k === "partial") pa({ text: t }); else if (k === "final") fi({ text: t }); else if (k === "finals") fi({ text: SAY.best(JSON.parse(t)) }); else if (k === "gap") SAY.gap(true); else if (k === "ready") SAY.gap(false); else if (k === "on") { on = true; if (wait) wait[0](); wait = null; st({ state: "listening" }); } else { on = false; gone(); gone = () => { }; if (wait) wait[1]({ code: t }); wait = null; st({ state: "idle", reason: t }); } };
  SAY.useDict({ start: () => new Promise((a, b) => { wait = [a, b]; on = true; window.PrachiApp.listen(JSON.stringify([...kinds().map(k => kindOf(k).n), "काला टायर", "लाल टायर", "चिड़", "गुच्छा", "पेंडल", "माला", "इंच", "mm"])); }), stop: async () => { on = false; await new Promise(z => { const t = setTimeout(z, 2200); gone = () => { clearTimeout(t); setTimeout(z, 0); }; window.PrachiApp.quiet(); }); }, active: () => on, onPartial: f => { pa = f; }, onFinal: f => { fi = f; }, onState: f => { st = f; } });
  $("vfs").hidden = true;
}
window.appBack = () => { for (const [i, x] of [["card"], ["big", "zx"], ["gal", "galx"], ["add", "ax"], ["edit", "ex"], ["teach", "tx"], ["say", "vx"]]) if (!$(i).hidden) { if (x) $(x).click(); else $(i).hidden = true; return true; } if (open && !wide.matches) { panel(""); return true; } return false; };

/* ── शुरू ── */
rebuild(); if (wide.matches) panel("list"); wide.addEventListener("change", () => panel(wide.matches ? "list" : ""));
if (!still) { A.pos -= 2.3; B.pos += 2.3; kick(); }
new ResizeObserver(() => { layout(); if (E) eDraw(); if (!$("big").hidden) { if (V.tab === "3d") V.api && V.api.resize(); else openBig(); } }).observe(stage);
loadMoti(); connect();
