/* माला का चित्र: चिड़, मोती और क्रिस्टल एक-एक दाना करके कैनवस पर बनते हैं।
   पैटर्न p = {col, lines, bead, grp, sets, run, xt}
   col: black|red · lines: चिड़ की लाइन 1-5 · bead: round|oval|cut|pipe
   grp: एक जगह कितने मोती · sets: एक तरफ कितनी जगह · run: पेंडल के पास लगातार मोती · xt: black|red|silver|none */
/* लंबाई के हिसाब से माला का आकार (18, 24, 27, 30, 36 इंच) */
export const SIZES = [18, 24, 27, 30, 36];
export const hOf = z => 262 * ({ 18: .78, 27: 1.15, 30: 1.3, 36: 1.6 }[z] || 1), wOf = z => 190 * ({ 18: .92, 27: 1.04, 30: 1.08, 36: 1.14 }[z] || 1);
/* मोती की किस्में: फ़ोटो आपके डिज़ाइनों से कटी हैं. ar = लंबाई/चौड़ाई, mm = आम साइज */
export const KIND = {
  round: { n: "S राउंड", ar: 1, mm: 5, sizes: [3, 4, 5, 6], photo: 1 }, oval: { n: "S ओवल", ar: 1.65, mm: 4, sizes: [3, 4], photo: 1 }, bindi: { n: "बिंदी पारा", ar: .98, mm: 5, sizes: [3, 4, 5], photo: 1 }, dana: { n: "डॉट सी पारा", ar: 1.02, mm: 5, photo: 1 }, fcut: { n: "वी कट पारा", ar: 1.2, mm: 5, sizes: [3, 4, 5, 6], photo: 1 },
  cut: { n: "चौरसी", ar: 1, mm: 6, sizes: [3, 4, 5, 6, 8], photo: 1 }, piperg: { n: "पाइप मोती मीना", ar: 2.6, mm: 8, sizes: [8], photo: 1 }, sjali: { n: "पाइप मोती 6×12", ar: 2.9, mm: 5, sizes: [], photo: 1 }, disco: { n: "थाली पारा", ar: 1, mm: 6, photo: 1 }, cone: { n: "थाली पारा लंबा", ar: 1.86, mm: 8, photo: 1 }
};
for (const k in KIND) { KIND[k].src = "moti/3d-" + k + ".webp"; KIND[k].photo = "moti/" + k + ".webp"; }
/* हटाए गए मोती पुरानी माला में हों तो उनकी जगह ये लगें */
const OLD = { soval2: "oval", pipe: "piperg", wave: "sjali", danda: "sjali", tround: "round", loval: "oval" }, now = k => OLD[k] || k;
export const MM = [3, 4, 5, 6, 8, 10], U = 1.5;
const OWN = {};
export const kindOf = k => OWN[now(k)] || KIND[now(k)] || KIND.round, isKind = k => !!(OWN[k] || KIND[k]);
export const kinds = () => [...Object.keys(KIND), ...Object.keys(OWN).filter(k => !KIND[k])];
export function setOwn(o) { for (const k in OWN) delete OWN[k]; Object.assign(OWN, o); }
/* चित्र लोड होने पर ही असली मोती दिखता है */
export async function ready(load) { await Promise.all(kinds().map(async k => { const q = kindOf(k); if (!q.im) q.im = await load(q); })); cache.clear(); }
const dim = (k, mm) => k === "seed" ? [3.1, 3.1] : k === "xt" ? [(mm || 4) * 1.4, (mm || 4) * 1.4] : [(mm || kindOf(k).mm) * U, (mm || kindOf(k).mm) * U * kindOf(k).ar];
export const defMm = k => k === "xt" ? 4 : kindOf(k).mm;
const cache = new Map();
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(2, Math.ceil(w)); c.height = Math.max(2, Math.ceil(h)); return c; };
const DOT = { black: ["#a9a2aa", "#2b2629", "#0b090a"], red: ["#ffc4bd", "#cf1730", "#6b0416"], silver: ["#ffffff", "#aab9cb", "#57677b"] };

function sprite(kind, col, k, mm) {
  const key = kind + "|" + col + "|" + k.toFixed(2) + "|" + (mm || 0); if (cache.has(key)) return cache.get(key); if (cache.size > 400) cache.clear();
  const [w0, h0] = dim(kind, mm), w = w0 * k, h = h0 * k, c = mk(w + 2, h + 2), x = c.getContext("2d"); x.translate(1, 1); x.imageSmoothingQuality = "high";
  if (kind === "seed" || kind === "xt") {
    const d = DOT[col] || DOT.black, g = x.createRadialGradient(w * .36, h * .32, w * .03, w * .5, h * .5, w * .52);
    g.addColorStop(0, d[0]); g.addColorStop(.32, d[1]); g.addColorStop(1, d[2]); x.fillStyle = g; x.beginPath();
    if (kind === "seed") x.ellipse(w / 2, h / 2, w * .5, h * .5, 0, 0, 7); else for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; x.lineTo(w / 2 + Math.cos(a) * w * .5, h / 2 + Math.sin(a) * h * .5); }
    x.fill();
    if (kind === "xt") { x.fillStyle = "rgba(255,255,255,.55)"; x.beginPath(); x.moveTo(w * .3, h * .22); x.lineTo(w * .52, h * .2); x.lineTo(w * .4, h * .42); x.fill(); x.fillStyle = "rgba(255,255,255,.2)"; x.beginPath(); x.moveTo(w * .6, h * .6); x.lineTo(w * .82, h * .55); x.lineTo(w * .66, h * .82); x.fill(); }
  } else {
    const im = kindOf(kind).im;
    if (im) { let src = im, sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height; while (sw > w * 2.2 && sh > h * 2.2) { const t = mk(sw / 2, sh / 2); t.getContext("2d").drawImage(src, 0, 0, t.width, t.height); src = t; sw = t.width; sh = t.height; } x.drawImage(src, 0, 0, w, h); }
    else { x.fillStyle = "#d9a53a"; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); x.fill(); }
  }
  cache.set(key, c); return c;
}

/* एक तरफ की लकीर, ऊपर पेच से नीचे पेंडल तक. at(s) = उस दूरी पर जगह और दिशा */
const PC = new Map();
/* st = सीधी माला: पेच खुला, दोनों लड़ियाँ पास-पास सीधी. इसमें लंबाई नाप के बराबर अनुपात में है (IN इकाई = कुल एक इंच) */
export const IN = 13.5;
export function pathOf(gap, z = 24, st) { const k = gap.toFixed(2) + z + (st ? "s" : ""); if (!PC.has(k)) { if (PC.size > 80) PC.clear(); PC.set(k, st ? mkStraight(gap, z) : mkPath(gap, hOf(z), wOf(z))); } return PC.get(k); }
function mkStraight(gap, z) {
  const T = 14, a = Math.max(gap / 2, 3.2), H = z * IN + 6, y1 = H - (gap ? 3 : 5), y0 = y1 - z * IN, pts = []; let L = 0, px, py;
  for (let i = 0; i <= 260; i++) { const y = y0 + (y1 - y0) * i / 260, t = Math.min(1, (y1 - y) / (a > T ? 95 : 42)), e = t * t * (3 - 2 * t), x = a + (T - a) * e; if (i) L += Math.hypot(x - px, y - py); pts.push([L, x, y]); px = x; py = y; }
  return { H, st: 1, ...along(pts, L) };
}
function mkPath(gap, H, W) {
  const end = [Math.max(gap / 2, 3.2), H - (gap ? 3 : 5)], P = [[4, 7], [W * .63, -10], [W * .55, H * .6], end], pts = []; let L = 0, px, py;
  for (let i = 0; i <= 260; i++) {
    const t = i / 260, u = 1 - t, b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], X = b.reduce((s, v, j) => s + v * P[j][0], 0), Y = b.reduce((s, v, j) => s + v * P[j][1], 0);
    if (i) L += Math.hypot(X - px, Y - py); pts.push([L, X, Y]); px = X; py = Y;
  }
  return { H, ...along(pts, L) };
}
function along(pts, L) {
  const at = s => { let a = 0, b = 260; s = Math.max(0, Math.min(L, s)); while (b - a > 1) { const m = (a + b) >> 1; if (pts[m][0] <= s) a = m; else b = m; } const A = pts[a], B = pts[b], f = (s - A[0]) / (B[0] - A[0] || 1), dx = B[1] - A[1], dy = B[2] - A[2], d = Math.hypot(dx, dy) || 1; return [A[1] + dx * f, A[2] + dy * f, dx / d, dy / d]; };
  const nearest = (x, y) => { let q = 1e9, r = 0; for (const p of pts) { const d = Math.hypot(p[1] - x, p[2] - y); if (d < q) { q = d; r = p[0]; } } return [r, q]; };
  return { L, at, nearest };
}
export const len = q => dim(q.k, q.mm)[1] * .96;
/* पैटर्न के मोती: [{k, c, s}] ऊपर से नीचे. p.items हो (हाथ से सजाई माला) तो वही, f = 0..1 */
export function beads(p, L) {
  if (OLD[p.bead]) p = { ...p, bead: now(p.bead) };
  if (Array.isArray(p.items)) return fit(p.items.map(q => ({ k: now(q.k), c: q.c || "", mm: q.mm || defMm(q.k), s: q.f * L })).sort((a, b) => a.s - b.s), L);
  const mm = p.mm || defMm(p.bead), xm = p.xm || 4, bl = len({ k: p.bead, mm }), xl = p.xt === "none" ? 0 : len({ k: "xt", mm: xm }), out = [];
  const bead = s => out.push({ k: p.bead, c: "", mm, s }), xt = s => { if (xl) out.push({ k: "xt", c: p.xt, mm: xm, s }); };
  let c = L - 1.5;
  if (p.run) { for (let i = 0; i < p.run; i++) { xt(c - xl / 2); c -= xl; bead(c - bl / 2); c -= bl; } xt(c - xl / 2); c -= xl; }
  const inner = Math.max(1, p.grp) * bl + (p.grp - 1) * xl, gl = p.grp > 1 ? inner : inner + 2 * xl;
  const group = b => { let q = b; if (p.grp === 1) { xt(q - xl / 2); q -= xl; } for (let i = 0; i < p.grp; i++) { bead(q - bl / 2); q -= bl; if (i < p.grp - 1 || p.grp === 1) { xt(q - xl / 2); q -= xl; } } };
  let n = p.sets; if (!p.run && n) { group(c); c -= gl; n--; }
  const top = L * .3, room = c - top;
  for (let i = 0; i < n; i++) { const b = c - room * (i + 1) / n + gl * .5; if (b - gl > 20) group(Math.min(b, c - 6)); }
  return fit(out.sort((a, b) => a.s - b.s), L);
}
/* छोटी माला में मोती एक-दूसरे पर न चढ़ें; जगह कम पड़े तो ऊपर वाले मोती हटते हैं */
function fit(a, L) {
  let tot = a.reduce((z, q) => z + len(q), 0); while (a.length && tot > L - 16) tot -= len(a.shift());
  let l = L; for (let i = a.length - 1; i >= 0; i--) { const h = len(a[i]) / 2; a[i].s = Math.min(a[i].s, l - h); l = a[i].s - h; }
  l = 14; for (const q of a) { const h = len(q) / 2; if (q.s >= l + h) break; q.s = l + h; l = q.s + h; } return a;
}
export function segments(items, L) {
  const solid = []; for (const q of items) { const h = len(q) / 2, a = q.s - h, b = q.s + h, z = solid[solid.length - 1]; if (z && a - z[1] < 2.6) z[1] = Math.max(z[1], b); else solid.push([a, b]); }
  let s0 = 3; const o = []; for (const [a, b] of solid) { if (a - s0 > 2) o.push([s0, a]); s0 = Math.max(s0, b); } if (L - s0 > 3) o.push([s0, L]); return o;
}

/* ctx पहले से इस तरह सेट हो कि (0,0) = माला का ऊपरी बीच, 1 इकाई = 1 css px. k = असली पिक्सेल प्रति इकाई */
export function drawMala(x, p, gap, k, z = 24, mark, st) {
  const { L, at } = pathOf(gap, z, st), items = beads(p, L), segs = segments(items, L);
  const put = (kind, col, X, Y, ang, mm) => {
    const sp = sprite(kind, col, k, mm), w = sp.width / k, h = sp.height / k;
    for (const m of [1, -1]) { x.save(); x.translate(m * X, Y); if (ang != null) x.rotate(m * ang); x.drawImage(sp, -w / 2, -h / 2, w, h); x.restore(); }
  };
  // चिड़ की लाइनें
  segs.forEach(([a, b], si) => {
    const len = b - a, cnt = Math.max(2, Math.round(len / 2.55)), sp = Math.min(3.3, 1.4 + len / 26);
    for (let i = 0; i < p.lines; i++) for (let j = 0; j <= cnt; j++) {
      const u = j / cnt, q = at(a + u * len), open = 1 + .28 * Math.sin(si * 2.1 + i * 1.7), off = (i - (p.lines - 1) / 2) * sp * open * Math.pow(Math.sin(Math.PI * u), .55);
      put("seed", p.col, q[0] - q[3] * off, q[1] + q[2] * off);
    }
  });
  items.forEach((b, i) => { const q = at(b.s); put(b.k, b.c, q[0], q[1], b.k === "xt" ? null : Math.atan2(q[3], q[2]) - Math.PI / 2, b.mm);
    if (mark && mark.has(i)) for (const m of [1, -1]) { x.beginPath(); x.arc(m * q[0], q[1], len(b) / 2 + 3, 0, 7); x.lineWidth = 1.8; x.strokeStyle = m > 0 ? "#0062d6" : "rgba(0,98,214,.45)"; x.stroke(); } });
  // पेच: सीधी माला में खुला, हर लड़ी के सिरे पर उसका आधा
  if (st) { const [X, Y] = at(0); for (const m of [1, -1]) {
    const g = x.createLinearGradient(m * X - 5, 0, m * X + 5, 0); g.addColorStop(0, "#8a5a12"); g.addColorStop(.3, "#fff3c0"); g.addColorStop(.6, "#d9a236"); g.addColorStop(1, "#7d4f0c"); x.fillStyle = g; x.beginPath(); x.roundRect(m * X - 4.6, Y - 9, 9.2, 12, 1.8); x.fill(); x.strokeStyle = "rgba(100,60,5,.55)"; x.lineWidth = .7; for (const v of [-6.500, -4.500, .5]) { x.beginPath(); x.moveTo(m * X - 4.4, Y + v); x.lineTo(m * X + 4.4, Y + v); x.stroke(); }
    x.strokeStyle = "#c08a22"; x.lineWidth = 1.7; x.beginPath(); if (m > 0) x.arc(X, Y - 12, 3.2, 0, 7); else { x.moveTo(-X, Y - 9); x.lineTo(-X, Y - 16); x.arc(-X + 2.6, Y - 16, 2.6, Math.PI, Math.PI * 2.2); } x.stroke();
  } return; }
  const g = x.createLinearGradient(0, 1, 0, 11); g.addColorStop(0, "#f9e08a"); g.addColorStop(.35, "#fff6cf"); g.addColorStop(.7, "#c88d20"); g.addColorStop(1, "#7d4f0c");
  x.fillStyle = g; x.beginPath(); x.roundRect(-13, 2, 26, 8.4, 1.8); x.fill(); x.strokeStyle = "rgba(100,60,5,.55)"; x.lineWidth = .7; for (const v of [-9, -7, -1, 1, 7, 9]) { x.beginPath(); x.moveTo(v, 2.4); x.lineTo(v, 10); x.stroke(); }
}
export const icon = (k, c, z) => { const d = dim(k, 5); return sprite(k, c, z / Math.max(d[0], d[1]), 5); };
export const COL = { black: "काली", red: "लाल" };
export const XT = { black: "काला", red: "लाल", silver: "सिल्वर", none: "नहीं" };
