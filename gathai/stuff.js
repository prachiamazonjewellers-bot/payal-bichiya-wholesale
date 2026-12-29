/* दुकानदार की जोड़ी हुई चीज़ें: b = मोती, c = चिड़ के रंग, x = नई चिड़.
   हर डिज़ाइन अपने साथ cu में उनकी नकल रखता है, ताकि लिस्ट से हटाने पर भी पुरानी माला न बिगड़े */
export const NAME = { t: "टायर", s: "सिल्वर टायर", r: "S राउंड", o: "S ओवल", b: "बिंदी पारा", a: "डॉट सी पारा", v: "वी कट पारा", c: "चोरसी", d: "थाली पारा", L: "थाली लंबा", p: "पाइप", P: "मीना पाइप" };
export const CODES = Object.keys(NAME);
export const CU = { b: {}, c: {}, x: {} };                     // कोड → चीज़. on = 1: लिस्ट में दिखती है
const POOL = [..."ABDEFGHIJKMNOQRSTUVWXYZαβγδεζηθλμπσφψω"], KEY = "gathai-rate-cu", AR = { o: 1.65, v: 1.2, L: 1.86, P: 2.6, p: 2.9, O: 1.6, X: .84 };
export const SHAPE = { B: "गोल सादा", O: "ओवल सादा", X: "टायर जैसा", r: "S राउंड", o: "S ओवल", b: "बिंदी", a: "डॉट सी", v: "वी कट", c: "चोरसी", d: "थाली पारा", L: "थाली लंबा", p: "पाइप" };
export const ar = q => q.sh === "F" ? q.ar : AR[q.sh] || 1;
const HEX = /^#[0-9a-f]{6}$/i, n2 = (v, a, b) => { v = +v; return v >= a && v <= b ? Math.round(v * 100) / 100 : 0; }, txt = v => String(v || "").replace(/\s+/g, " ").trim().slice(0, 24);
const okc = (k, c) => k === "x" ? /^u\d{1,4}$/.test(c) : POOL.includes(c);
function san(k, q) {
  if (!q || typeof q !== "object" || !txt(q.n)) return null; const r = { n: txt(q.n) }; if (HEX.test(q.hex || "")) r.hex = q.hex.toLowerCase(); else if (k !== "b") return null;
  if (k !== "c") { r.mm = n2(q.mm, .5, 25); if (!r.mm) return null; r.rs = n2(q.rs, .01, 1e5); r.ct = n2(q.ct, 1, 1e5); r.fin = ["shine", "matte", "metal", "cut"].includes(q.fin) ? q.fin : k === "x" ? "matte" : "shine"; }
  if (k === "b") { if (q.sh === "F") { r.ar = n2(q.ar, .3, 6); if (!r.ar || !Array.isArray(q.pf) || q.pf.length !== 22 || !q.pf.every(x => x >= .01 && x <= .5) || !/^data:image\/jpeg;base64,[\w+/=]{100,60000}$/.test(q.tx || "")) return null; r.pf = q.pf; r.tx = q.tx; } else if (!SHAPE[q.sh]) return null; r.sh = q.sh; r.kg = q.kg ? 1 : 0; }
  if (k === "x") r.di = n2(q.di, 2, 60) || Math.round(254 / r.mm) / 10; return r;
}
const reg = (k, c, q, on) => { CU[k][c] = { ...q, on }; if (k === "b") { NAME[c] = q.n; if (!CODES.includes(c)) CODES.push(c); } };
export const vis = c => !CU.b[c] || CU.b[c].on, list = k => Object.entries(CU[k]).filter(x => x[1].on);
/* किसी डिज़ाइन के साथ आई चीज़ जो लिस्ट में नहीं है */
export function adopt(d) { if (d && d.cu && typeof d.cu === "object") for (const k of ["b", "c", "x"]) for (const [c, q] of Object.entries(d.cu[k] || {})) if (okc(k, c) && !CU[k][c]) { const s = san(k, q); if (s) reg(k, c, s, 0); } return d; }
/* डिज़ाइन में जो इस्तेमाल हुई हैं, उनकी ताज़ा नकल */
export function wear(d) { const r = {}, put = (k, c) => { const q = CU[k][c]; if (q) { const { on, ...o } = q; (r[k] = r[k] || {})[c] = o; } }; for (const g of d.g || []) for (const c of g[1]) put("b", c); for (const c of d.sc || "") put("c", c); if (d.xk) put("x", d.xk); const { cu, ...o } = d; return Object.keys(r).length ? { ...o, cu: r } : o; }
let db = null, tell = () => { };
const rows = () => ["b", "c", "x"].flatMap(k => list(k).map(([c, { on, ...q }]) => ({ k, c, q }))), id = (k, c) => k + "-" + [...c].map(x => x.codePointAt(0).toString(16)).join("");
const local = () => { try { localStorage.setItem(KEY, JSON.stringify(rows())); return true; } catch (e) { return false; } };
const take = r => { const s = r && CU[r.k] && okc(r.k, r.c) && san(r.k, r.q); if (s) reg(r.k, r.c, s, 1); return !!s; };
try { (JSON.parse(localStorage.getItem(KEY)) || []).forEach(take); } catch (e) { }
export function start(f) {
  tell = f; if (window.claude && window.claude.use) window.claude.use("db").then(d => {
    db = d; if (!d) return; let first = true; d.collection("stuff").onSnapshot(s => {
      if (s.metadata && s.metadata.fromCache) return; const mine = first ? rows() : []; first = false; for (const k in CU) for (const c in CU[k]) CU[k][c].on = 0;
      const got = new Set(); s.docs.forEach(x => { const v = x.data(); let r = null; try { r = { k: v.k, c: v.c, q: JSON.parse(v.q) }; } catch (e) { } if (r && take(r)) got.add(r.k + r.c); });
      for (const r of mine) if (!got.has(r.k + r.c)) { take(r); d.doc("stuff/" + id(r.k, r.c)).set({ k: r.k, c: r.c, q: JSON.stringify(r.q) }).catch(() => { }); } local(); tell();
    }, () => { });
  }).catch(() => { });
}
/* जोड़ो या बदलो. कोड लौटता है, "" = जगह नहीं या अधूरा */
export async function keep(k, c, q) {
  q = san(k, q); if (!q) return ""; if (!c) { if (k === "x") { let n = 1; while (CU.x["u" + n]) n++; c = "u" + n; } else c = POOL.find(x => !CU[k][x]) || ""; } if (!c) return "";
  reg(k, c, q, 1); let ok = local(); if (db) try { await db.doc("stuff/" + id(k, c)).set({ k, c, q: JSON.stringify(q) }); ok = true; } catch (e) { } tell(); return ok ? c : "";
}
export async function drop(k, c) { CU[k][c].on = 0; local(); if (db) try { await db.doc("stuff/" + id(k, c)).delete(); } catch (e) { } tell(); }
/* छोटी तस्वीर */
export function dot(q, k) { const i = document.createElement("i"); i.className = "cb"; const h = q.hex || "#e2ae45"; i.style.background = k === "c" || q.fin === "matte" ? h : `radial-gradient(circle at 34% 28%,#fff 0 6%,${h} 38%,${h} 62%,#0006 130%)`; if (q.sh === "F") { i.style.background = `url("${q.tx}") center/200% 100%`; if (q.ar < 1) i.style.height = Math.round(40 * q.ar) + "px"; } const a = k === "b" ? ar(q) : 1; if (a > 1) { i.style.width = Math.round(40 / Math.min(2.4, a) * 1.1) + "px"; } if (k === "b" && "XcdL".includes(q.sh)) i.style.borderRadius = "30%"; return i; }
