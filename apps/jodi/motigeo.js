/* हर मोती की नक्काशी यहाँ गणित से बनती है: th = चारों तरफ का कोण, s = -1 (नीचे) से 1 (ऊपर) छेद की दिशा में.
   body(th, s) → [R, y, h, रंग] ; R = चौड़ाई (1 = पूरी), h = उभार, रंग 0 सोना, 1 लाल, 2 हरा */
import * as T from "./three.module.min.js";
const { sin, cos, abs, PI, pow, sqrt, min, max, floor, hypot } = Math, sm = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, dome = (d, r) => d < r ? sqrt(1 - d * d / r / r) : 0;
const noise = (a, b) => { const q = sin(a * 127.1 + b * 311.7) * 43758.5453; return q - floor(q); }, wrap = a => a - 2 * PI * Math.round(a / 2 / PI);
const ball = (s, ar) => { const a = s * 1.41; return [cos(a), sin(a) * ar]; };
const planes = (list, p) => (x, y, z) => { let q = 0; for (const [a, b, c, d] of list) { const v = (a * x + b * y + c * z) / d; if (v > 0) q += pow(v, p); } return pow(q, -1 / p); };
const CH = (() => { const l = [], c = 1 / sqrt(3); for (const u of [1, -1]) { l.push([u, 0, 0, .745], [0, u, 0, .745], [0, 0, u, .745]); for (const v of [1, -1]) for (const w of [1, -1]) l.push([u * c, v * c, w * c, .84]); } return planes(l, 46); })();
const TH = (() => { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, l = []; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; if (!l.some(q => hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) < .01)) l.push([...v, 1]); } return planes(l, 150); })();
const BD = (() => { const l = []; for (const [n, la, o] of [[7, 0, 0], [6, .78, .4], [6, -.78, .4]]) for (let k = 0; k < n; k++) l.push([(k + o) * 2 * PI / n, la]); return l.map(([a, b]) => [sin(a) * cos(b), sin(b), cos(a) * cos(b)]); })();
const facet = (f, ar) => (th, s) => { const a = s * 1.38, x = sin(th) * cos(a), y = sin(a), z = cos(th) * cos(a), r = f(x, y, z); return [cos(a) * r, y * r * ar, 0, 0]; };

export const MODEL = {
  round: { ar: 1, ball: 1, rough: .2, body(th, s) { const b = ball(s, 1), q = abs(sin((th * 20 + 7.5 * sin(s * PI * .95)) / 2)); return [...b, .055 * (pow(q, .8) - .6), 0]; } },
  oval: { ar: 1.65, ball: 1, rough: .18, body(th, s) { const b = ball(s, 1.65), q = abs(sin((th * 14 + 8.2 * sin(s * PI * .95)) / 2)); return [...b, .075 * (pow(q, .8) - .6), 0]; } },
  bindi: { ar: .98, floor: .35, ball: 1, rough: .3, body(th, s) { const b = ball(s, 1), a = s * 1.41, x = sin(th) * cos(a), y = sin(a), z = cos(th) * cos(a); let d = 9; for (const q of BD) d = min(d, Math.acos(min(1, q[0] * x + q[1] * y + q[2] * z))); let h = .012 * noise(floor(th * 40), floor(s * 60)); if (d < .4) h = d < .15 ? .1 * dome(d, .15) + .005 : d < .2 ? -.02 : .05 * dome(abs(d - .28), .085); return [...b, h, 0]; } },
  dana: { ar: 1.02, rough: .2, body(th, s) { const u = abs(s), k = .4, R = u < k ? 1 - .05 * (u / k) * (u / k) : .95 - .75 * pow((u - k) / (1 - k), 1.08); let h; if (u < k + .02) { const rows = 5, y = (s / k + 1) / 2 * rows, j = floor(y), n = 24, x = th / 2 / PI * n + (j % 2 ? .5 : 0), dx = (x - floor(x) - .5) * .262, dy = (y - j - .5) * .16; h = .07 * dome(hypot(dx, dy), .1); } else h = .06 * abs(sin(th * 15)) * sm(k, k + .1, u); return [R, s * 1.02, h, 0]; } },
  fcut: { ar: 1.2, floor: .1, rough: .12, body(th, s) {
    const n = 11, w = 2 * PI / n, u = abs(s), x = wrap(n * th) / n, x2 = wrap(n * (th + w / 2)) / n, a = s * 1.41, R0 = pow(cos(a), .74), z = .74 - .5 * abs(x) / (w / 2);   // z: V की लकीर
    const gap = z - u, big = gap > 0, X = big ? x : x2, flat = cos(PI / n) / cos(X), g = big ? min((w / 2 - abs(x)) * R0, gap * .75) : min((w / 2 - abs(x2)) * R0 * 1.2, -gap * .75), e = sm(0, .085, g);
    return [R0 * (.93 + .07 * flat), sin(a) * 1.2, big ? -.045 + .07 * e : -.045 + .025 * e, 0]; } },
  cut: { ar: 1, hard: 1, rough: .36, body: facet(CH, 1) },
  disco: { ar: 1, hard: 1, rough: .1, body: facet(TH, 1) },
  cone: { ar: 1.86, hard: 1, rough: .34, body(th, s) { const u = sqrt(s * s + .0012); return [.17 + .85 * (1 - u), s * 1.86, .004 * noise(3, floor(s * 160)), 0]; } },
  piperg: { ar: 2.6, floor: .55, rough: .26, body(th, s) {
    const y = s * 2.6, u = wrap(2 * th) / PI * 1.57, ay = abs(y); let R = 1 - .1 * pow(max(0, abs(s) - .93) / .07, 2), h = .008 * sin(y * 44), c = 0; const put = v => { if (v > h) h = v; }, E = (x, z, r, v, k) => { const d = hypot(u - x, y - z); if (d < r) { h = v * (.55 + .45 * dome(d, r)); c = k; } else if (d < r + .05) { h = v * .95; c = 0; } };
    if (ay > 2.36) { h = ay > 2.44 ? .05 * abs(sin(th * 22)) + .02 : .045; return [R, y, h, 0]; }
    if (abs(u) > 1.36) { const z = y * 5.2; put(.09 * dome(hypot(abs(u) - 1.57, (z - floor(z) - .5) / 5.2), .14) + .01); } else if (abs(u) > 1.2) h = .05 * dome(abs(abs(u) - 1.28), .08); if (abs(u) < 1.28 && ay > 2.18) put(.045 * dome(ay - 2.26, .08));
    for (const m of [1, -1]) { const U = u * m, Y = y * m; for (const a of [-.62, 0, .62]) { const px = U - .32 * sin(a), py = Y - .15 - .36 * cos(a), l = px * sin(a) + py * cos(a), w = px * cos(a) - py * sin(a), d = hypot(l / .35, w / .21); if (d < 1) put(.03 + .07 * (1 - d) + .012 * cos(w * 60)); } const st = abs(U - .02 - .12 * (Y - .7)); if (Y > .8 && Y < 1.45 && st < .05) put(.055); for (const [a, b] of [[-.8, .5], [-.62, .95], [.85, 1.0], [-.75, 1.9], [-.45, 2.02], [.7, .3]]) put(.06 * dome(hypot(U - a, Y - b), .085)); }
    for (const m of [1, -1]) { E(.02 * m, 1.72 * m, .15, .09, 1); E(.4 * m, 1.86 * m, .15, .09, 2); E(.3 * m, 1.5 * m, .15, .09, 1); } return [R, y, h, c]; } },
  sjali: { ar: 2.9, floor: .15, rough: .16, body(th, s) { const y = s * 2.9, u = abs(s), R = 1 - .32 * pow(max(0, u - .88) / .12, 2.2); let h; if (u < .27) { const rows = 5, q = (s / .27 + 1) / 2 * rows, j = floor(q), x = th / 2 / PI * 16; h = .1 * dome(hypot((x - floor(x) - .5) * .39, (q - j - .5) * .313), .165) - .02; } else if (u < .3) h = .02; else if (u < .84) { const l = (u - .57) / .27; h = -.12 * pow(max(0, sin(th * 7 + 2.0 * sin(l * PI) * (s > 0 ? 1 : 1))), .7) * sm(1, .86, abs(l)) + .02; } else h = .02 * sm(.84, .87, u); return [R, y, h, 0]; } }
};
const HOLE = .94, RH = .17;
function point(m, th, t) {                                     // पूरी सतह, सिरों पर छेद समेत
  const u = abs(t); if (u <= HOLE) { const [R, y, h, c] = m.body(th, t / HOLE); return m.ball ? [R * (1 + h), y * (1 + h), c, h] : [R + h, y, c, h]; }
  const [R, y] = m.body(th, Math.sign(t)), w = (u - HOLE) / (1 - HOLE); return [max(.0005, min(R, RH + .03) * (w < .25 ? 1 - w * .6 : .85 * (1 - (w - .25) / .75))), y * (1 - (w < .25 ? 0 : .22 * min(1, (w - .25) * 8))), w < .16 ? 0 : 3, 0];
}
const mats = new Map(), geos = new Map();
function grid(m, nu, nv, smooth) {
  const P = new Float32Array((nu + 1) * (nv + 1) * 3), Q = new Float32Array((nu + 1) * (nv + 1) * 2), I = [], src = smooth ? { ...m, body: (a, b) => { const q = m.body(a, b); return [q[0], q[1], 0, 0]; } } : m;
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { const th = i / nu * 2 * PI, t = j / nv * 2 - 1, [r, y] = point(src, th, t); P[k * 3] = r * sin(th) / 2; P[k * 3 + 1] = y / 2; P[k * 3 + 2] = r * cos(th) / 2; Q[k * 2] = i / nu; Q[k * 2 + 1] = j / nv; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("uv", new T.BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } return g;
}
export function geometry(k, hi) { const id = k + +hi; if (!geos.has(id)) { const m = MODEL[k]; geos.set(id, hi ? grid(m, hi > 1 ? 440 : 260, (hi > 1 ? 1.6 : 1) * (m.ar > 2 ? 260 : 170) | 0, false) : m.hard ? grid(m, 72, 44, false) : grid(m, 36, m.ar > 2 ? 40 : 28, true)); } return geos.get(id); }
export function material(k, hi) {
  const id = k + (hi ? 1 : 0); if (mats.has(id)) return mats.get(id); const m = MODEL[k], w = 512, h = m.ar > 2 ? 768 : 320, mk = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }, A = mk(), B = mk(), C = mk(), a = A.getContext("2d"), b = B.getContext("2d"), c = C.getContext("2d"), ia = a.createImageData(w, h), ib = b.createImageData(w, h), ic = c.createImageData(w, h), Hh = new Float32Array(w * h), Rr = new Float32Array(h), Yy = new Float32Array(h);
  let lo = 9, hiH = -9; const ty = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const th = (i + .5) / w * 2 * PI, t = 1 - (j + .5) / h * 2, q = point(m, th, t), n = j * w + i; Hh[n] = q[3]; ty[n] = q[2]; if (!i) { Rr[j] = q[0]; Yy[j] = q[1]; } if (abs(t) < .8) { lo = min(lo, q[3]); hiH = max(hiH, q[3]); } }
  const G = [252, 208, 98], D = [158, 102, 28], fl = m.floor || 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const n = j * w + i, p = n * 4, f = m.hard ? 1 : fl + (1 - fl) * sm(0, .75, (Hh[n] - lo) / (hiH - lo || 1)), t = ty[n], col = t === 1 ? [168, 10, 28] : t === 2 ? [4, 128, 58] : t === 3 ? [12, 8, 4] : G.map((v, z) => D[z] + (v - D[z]) * f); for (let z = 0; z < 3; z++) ia.data[p + z] = col[z]; ia.data[p + 3] = 255;
    ib.data[p] = 0; ib.data[p + 1] = t ? (t === 3 ? 255 : 50) : 255; ib.data[p + 2] = t ? 0 : 255; ib.data[p + 3] = 255;
    const j0 = max(0, j - 1), j1 = min(h - 1, j + 1), du = (Hh[j * w + (i + 1) % w] - Hh[j * w + (i + w - 1) % w]) / (2 * 2 * PI * max(.12, Rr[j]) / w), dl = hypot(Rr[j1] - Rr[j0], Yy[j1] - Yy[j0]) || 1, dv = (Hh[j0 * w + i] - Hh[j1 * w + i]) / dl, l = hypot(du, dv, 1); ic.data[p] = 127.5 - 127.5 * du / l; ic.data[p + 1] = 127.5 - 127.5 * dv / l; ic.data[p + 2] = 127.5 + 127.5 / l; ic.data[p + 3] = 255;
  }
  a.putImageData(ia, 0, 0); b.putImageData(ib, 0, 0); c.putImageData(ic, 0, 0); const tx = (q, s) => { const t = new T.CanvasTexture(q); if (s) t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return t; };
  const M = new T.MeshStandardMaterial({ map: tx(A, 1), metalnessMap: tx(B), roughnessMap: tx(B), metalness: .92, roughness: m.rough, envMapIntensity: 1.25 }); if (!hi && !m.hard) M.normalMap = tx(C); mats.set(id, M); return M;
}
/* सोने पर चमक के लिए कमरे की रोशनी */
export function room(R) {
  const e = new T.Scene(); e.background = new T.Color(.5, .47, .42); const box = (x, y, z, w, h, l, i) => { const m = new T.Mesh(new T.BoxGeometry(w, h, l), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * .97) })); m.position.set(x, y, z); e.add(m); };
  box(-6, 4, 5, 3.4, 5, .2, 8); box(6, 2, 5, 1.6, 7, .2, 6); box(1.5, 7, 2, 5, .2, 3, 6); box(0, 1, -8, 9, 3, .2, 2.4); box(0, -7, 0, 10, .2, 10, .1); box(1.2, 0, 8, .5, 6, .2, 1.6); box(-9, 0, 0, .2, 5, 4, .15); box(9, -1, -1, .2, 5, 4, .2); const p = new T.PMREMGenerator(R), t = p.fromScene(e, .015).texture; p.dispose(); return t;
}
/* सब मोती एक साथ घूमते हुए */
export function gallery(cv, ks, cols, opt = {}) {
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }), S = new T.Scene(), rows = Math.ceil(ks.length / cols), ch = opt.fit ? 1 : 1.27, up = opt.fit ? 0 : .13; R.setPixelRatio(opt.dpr || min(2, devicePixelRatio || 1)); S.environment = room(R); const L = new T.DirectionalLight(0xfff6e4, 1.6); L.position.set(-2, 3, 4); S.add(L);
  const cam = new T.OrthographicCamera(-cols / 2, cols / 2, rows * ch / 2, -rows * ch / 2, -10, 10), ms = ks.map((k, i) => { const g = new T.Group(), m = new T.Mesh(geometry(k, true), material(k, true)); m.scale.setScalar(opt.fit ? .94 / max(1, MODEL[k].ar) : MODEL[k].ar > 2 ? .33 : MODEL[k].ar > 1.4 ? .44 : .6); g.add(m); g.position.set(i % cols - cols / 2 + .5, (rows / 2 - floor(i / cols) - .5) * ch + up, 0); S.add(g); return [g, m]; }); let raf = 0, t0 = 0, on = false;
  const draw = (a, tilt) => { for (const [g, m] of ms) { m.rotation.y = a; g.rotation.x = tilt; g.rotation.z = opt.flat ? 0 : -.12; } R.render(S, cam); };
  const loop = t => { if (!on) return; t0 = t0 || t; const s = (t - t0) / 1000; draw(s * .7, .35 + .3 * sin(s * .6)); raf = requestAnimationFrame(loop); };
  return { size(w, h) { R.setSize(w, h, false); draw(.4, .35); }, start() { if (on) return; on = true; if (opt.still) { draw(.4, .35); return; } raf = requestAnimationFrame(loop); }, stop() { on = false; cancelAnimationFrame(raf); }, draw, dispose() { on = false; cancelAnimationFrame(raf); R.dispose(); R.forceContextLoss(); } };
}
