/* 3D: माला, मोती और पेंडल असली 3D जाल से बनते हैं, और मोती-पेंडल पर आपकी फ़ोटो चढ़ती है.
   पेंडल का पिछला हिस्सा फ़ोटो में नहीं है, इसलिए वह सादा गोल्डन बनता है. */
import * as T from "./three.module.min.js";
import { MODEL, geometry, material, room } from "./motigeo.js";
import { pathOf, beads, segments, len, kindOf, hOf, wOf, U } from "./mala.js";
const GOLD = 0xe2ae45;

function shape(k) {
  const s = kindOf(k).shape, ar = kindOf(k).ar; let g;
  if (s === "cut") {
    const v = []; for (const a of [-1, 1]) for (const b of [-1, 1]) v.push(a, b, 0, a, 0, b, 0, a, b); const P = []; for (let i = 0; i < v.length; i += 3) P.push(new T.Vector3(v[i], v[i + 1], v[i + 2]));
    const tri = [], face = (n, d) => { const f = P.filter(p => Math.abs(p.dot(n) - d) < 1e-6), c = f.reduce((a, p) => a.add(p), new T.Vector3()).divideScalar(f.length), e = f[0].clone().sub(c).normalize(), w = n.clone().normalize().cross(e); f.sort((a, b) => { const q = p => { const r = p.clone().sub(c); return Math.atan2(r.dot(w), r.dot(e)); }; return q(a) - q(b); }); for (let i = 1; i < f.length - 1; i++) for (const p of [f[0], f[i], f[i + 1]]) tri.push(p.x, p.y, p.z); };
    for (const a of [-1, 1]) { face(new T.Vector3(a, 0, 0), 1); face(new T.Vector3(0, a, 0), 1); face(new T.Vector3(0, 0, a), 1); for (const b of [-1, 1]) for (const c of [-1, 1]) face(new T.Vector3(a, b, c), 2); }
    g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(tri, 3)); g.rotateY(Math.PI / 4); g.scale(1 / 1.414, 1, 1 / 1.414); g.computeVertexNormals();
  } else if (s === "disco") g = new T.IcosahedronGeometry(1, 2);
  else if (s === "pipe" || s === "cone") {
    const p = s === "pipe" ? [[0, -1], [.62, -1], [.9, -.985], [1, -.94], [1, 0], [1, .94], [.9, .985], [.62, 1], [0, 1]] : [[0, -1], [.17, -1], [.98, -.05], [1, 0], [.98, .05], [.17, 1], [0, 1]]; g = new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), 28);
  } else g = new T.SphereGeometry(1, 32, 20);
  const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), R = s === "round" || s === "oval" ? .4 : .47; const th = Math.atan2(x, z), q4 = Math.PI / 2, fo = Math.abs(((th + Math.PI / 4) % Math.PI + Math.PI) % Math.PI - q4) - Math.PI / 4, rn = s === "round" || s === "oval"; uv[i * 2] = rn ? .5 + .5 * Math.sin(fo) : .5 + (s === "pipe" ? .42 : R) * Math.atan2(x, Math.abs(z) + 1e-4) / (Math.PI / 2); uv[i * 2 + 1] = .5 + (s === "pipe" ? .485 : R) * y; }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.scale(.5, .5 * ar, .5); return g;                       // 1 = चौड़ाई
}
function avg(im) { const c = document.createElement("canvas"); c.width = c.height = 8; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, 8, 8); const d = x.getImageData(2, 2, 4, 4).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 64; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } return new T.Color().setRGB(r / 4080, g / 4080, b / 4080, T.SRGBColorSpace); }

function pendant(im, g) {
  const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, nx = 170, ny = Math.max(20, Math.round(nx * ih / iw)), cw = nx + 1, ch = ny + 1, c = document.createElement("canvas"); c.width = cw; c.height = ch;
  const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, cw, ch); const d = x.getImageData(0, 0, cw, ch).data, N = cw * ch, D = new Float32Array(N), Lm = new Float32Array(N);
  for (let i = 0; i < N; i++) { D[i] = d[i * 4 + 3] > 110 ? 1e4 : 0; Lm[i] = (d[i * 4] * .5 + d[i * 4 + 1] * .4 + d[i * 4 + 2] * .1) / 255; }
  const at = (i, j) => i < 0 || j < 0 || i >= cw || j >= ch ? 0 : D[j * cw + i]; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (at(i, j)) D[j * cw + i] = Math.min(at(i, j), at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + 1.41, at(i + 1, j - 1) + 1.41); for (let j = ch - 1; j >= 0; j--) for (let i = cw - 1; i >= 0; i--) if (at(i, j)) D[j * cw + i] = Math.min(at(i, j), at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + 1.41, at(i - 1, j + 1) + 1.41);
  let Bl = Lm; for (let q = 0; q < 6; q++) { const o = new Float32Array(N); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { let s = 0, n = 0; for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const X = i + a, Y = j + b; if (X >= 0 && Y >= 0 && X < cw && Y < ch && D[Y * cw + X]) { s += Bl[Y * cw + X]; n++; } } o[j * cw + i] = n ? s / n : 0; } Bl = o; }
  let Z = new Float32Array(N); const cell = g.w / nx, R1 = 7, R2 = nx * .3; for (let i = 0; i < N; i++) { if (!D[i]) continue; const e = 1 - Math.min(D[i] / R1, 1), m = 1 - Math.min(D[i] / R2, 1); Z[i] = cell * (R1 * .75 * Math.sqrt(1 - e * e) + R2 * .24 * (1 - m * m)); }
  for (let q = 0; q < 2; q++) { const o = new Float32Array(N); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { if (!D[j * cw + i]) continue; let s = 0, n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = i + a, Y = j + b; if (X >= 0 && Y >= 0 && X < cw && Y < ch) { s += Z[Y * cw + X]; n++; } } o[j * cw + i] = s / n; } Z = o; }
  for (let i = 0; i < N; i++) if (D[i]) Z[i] += cell * 5 * Math.max(-.3, Math.min(.3, Lm[i] - Bl[i])) * Math.min(1, D[i] / 5);
  const sheet = back => {
    const p = new Float32Array(N * 3), uv = new Float32Array(N * 2), ix = []; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const k = j * cw + i; p[k * 3] = i / nx * g.w - g.ax; p[k * 3 + 1] = g.ay - j / ny * g.h; p[k * 3 + 2] = back ? -Z[k] * .22 : Z[k]; uv[k * 2] = i / nx; uv[k * 2 + 1] = 1 - j / ny; }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * cw + i, b = a + 1, e = a + cw, f = e + 1; if (!(D[a] || D[b] || D[e] || D[f])) continue; back ? ix.push(a, b, e, b, f, e) : ix.push(a, e, b, b, e, f); }
    const q = new T.BufferGeometry(); q.setAttribute("position", new T.BufferAttribute(p, 3)); q.setAttribute("uv", new T.BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); return q;
  };
  const full = document.createElement("canvas"); full.width = iw; full.height = ih; full.getContext("2d").drawImage(im, 0, 0); const bk = document.createElement("canvas"); bk.width = iw; bk.height = ih; const y = bk.getContext("2d"); y.drawImage(im, 0, 0); y.globalCompositeOperation = "source-atop"; const gr = y.createLinearGradient(0, 0, iw, ih); gr.addColorStop(0, "#e9bd58"); gr.addColorStop(.5, "#cf9a34"); gr.addColorStop(1, "#b88126"); y.globalAlpha = .93; y.fillStyle = gr; y.fillRect(0, 0, iw, ih);
  const tx = q => { const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }, G = new T.Group(), f = tx(full);
  G.add(new T.Mesh(sheet(false), new T.MeshStandardMaterial({ map: f, bumpMap: f, bumpScale: .8, metalness: .16, roughness: .38, alphaTest: .5 })), new T.Mesh(sheet(true), new T.MeshStandardMaterial({ map: tx(bk), metalness: .75, roughness: .38, alphaTest: .5 }))); return G;
}

export function create(cv, opt) {
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, preserveDrawingBuffer: true }); R.outputColorSpace = T.SRGBColorSpace; R.setPixelRatio(Math.min(2.5, devicePixelRatio || 1));
  const S = new T.Scene(); S.background = new T.Color("#e9edf5"); const cam = new T.PerspectiveCamera(28, 1, 5, 6000), root = new T.Group(); S.add(root);
  S.environment = room(R);
  const key = new T.DirectionalLight(0xfffaf0, 1.5); key.position.set(-.6, .8, 1); S.add(key); const kb = new T.DirectionalLight(0xffffff, .7); kb.position.set(.5, .4, -1); S.add(kb);
  const mats = { black: new T.MeshPhysicalMaterial({ color: 0x0a090b, roughness: .16, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .35 }), red: new T.MeshPhysicalMaterial({ color: 0x8c0014, roughness: .2, clearcoat: .7, clearcoatRoughness: .06, envMapIntensity: .55 }), silver: new T.MeshStandardMaterial({ color: 0xb9c6d6, metalness: .85, roughness: .12, flatShading: true }) }; const xmat = { black: new T.MeshPhysicalMaterial({ color: 0x060507, roughness: .05, clearcoat: 1, envMapIntensity: .5, flatShading: true }), red: new T.MeshPhysicalMaterial({ color: 0x9a0016, roughness: .08, clearcoat: .8, envMapIntensity: .7, flatShading: true }), silver: mats.silver };
  const gm = new Map(), gg = new Map(); let pcache = null;
  const matOf = (k, hi) => { if (MODEL[k]) return material(k, hi); const q = kindOf(k), id = k + (q.asset || q.src); if (!gm.has(id)) { let m; if (q.shape === "cut" || q.shape === "disco") m = new T.MeshStandardMaterial({ color: q.im ? avg(q.im).lerp(new T.Color(0xf2c052), .8) : 0xf2c052, metalness: .6, roughness: q.shape === "cut" ? .34 : .16, flatShading: true }); else { let t = null; if (q.im) { const w = q.im.naturalWidth || q.im.width, h = q.im.naturalHeight || q.im.height, c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(q.im, 0, 0); t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; } m = new T.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .5, color: t ? 0xffffff : GOLD, metalness: .22, roughness: .3 }); } gm.set(id, m); } return gm.get(id); };
  const geoOf = (k, hi) => { if (MODEL[k]) return geometry(k, hi ? 2 : 0); const q = kindOf(k), id = q.shape + q.ar; if (!gg.has(id)) gg.set(id, shape(k)); return gg.get(id); };
  const O = { yaw: 0, pitch: 0, d: 700, tx: 0, ty: 0, tz: 0 }, Go = { ...O }; let raf = 0, auto = 0, box = null, on = false, spec = null;
  function clear() { while (root.children.length) { const c = root.children.pop(); c.traverse && c.traverse(m => { if (m.isInstancedMesh) m.dispose(); else if (m.isMesh && m.userData.own) m.geometry.dispose(); }); } }
  function mala(p, gap, sz) {
    const P = pathOf(gap, sz), H = hOf(sz), D = wOf(sz) * .72, n = 600, C = [], B = beads(p, P.L); let L3 = 0, last = null;
    for (let i = 0; i <= n; i++) { const [x, y] = P.at(P.L * i / n), t = Math.max(0, 1 - y / H), v = new T.Vector3(x, H - y, -D * Math.pow(t, 1.7)); if (last) L3 += v.distanceTo(last); C.push([L3, v]); last = v; }
    const at = s => { s = Math.max(0, Math.min(L3, s)); let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (C[m][0] <= s) a = m; else b = m; } const f = (s - C[a][0]) / (C[b][0] - C[a][0] || 1); return [C[a][1].clone().lerp(C[b][1], f), C[b][1].clone().sub(C[a][1]).normalize()]; };
    const f = L3 / P.L; // मोतियों का गुच्छा जुड़ा रहे, इसलिए हर गुच्छे का बीच खिसकता है
    for (let i = 0; i < B.length;) { let j = i; while (B[j + 1] && B[j + 1].s - len(B[j + 1]) / 2 - B[j].s - len(B[j]) / 2 < 2.6) j++; const m = (B[i].s + B[j].s) / 2, end = j === B.length - 1 && P.L - B[j].s - len(B[j]) / 2 < 4, sh = end ? L3 - P.L : m * f - m; for (let k = i; k <= j; k++) B[k].s += sh; i = j + 1; }
    const seg = segments(B, L3), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), seeds = [], z = new T.Vector3(0, 0, 1);
    seg.forEach(([a, b], si) => { const l = b - a, c = Math.max(2, Math.round(l / 2.62)), sp = Math.min(3.4, 1.4 + l / 26); for (let i = 0; i < p.lines; i++) for (let j = 0; j <= c; j++) { const u = j / c, [v, t] = at(a + u * l), N = new T.Vector3().crossVectors(z, t).normalize(), Q = new T.Vector3().crossVectors(t, N), e = Math.pow(Math.sin(Math.PI * u), .55), open = 1 + .28 * Math.sin(si * 2.1 + i * 1.7), o1 = (i - (p.lines - 1) / 2) * sp * open * e, o2 = (i % 2 ? 1 : -1) * (p.lines > 1 ? 1.25 : 0) * (.35 + e) * (1 + .3 * Math.sin(i * 2.3 + si)); v.addScaledVector(N, o1).addScaledVector(Q, o2); q.setFromUnitVectors(up, t); seeds.push([v, q.clone()]); } });
    const inst = (g, m, list) => { if (!list.length) return; const I = new T.InstancedMesh(g, m, list.length * 2); let i = 0; for (const [v, r, s] of list) for (const x of [1, -1]) { const V2 = v.clone(), R2 = r.clone(); if (x < 0) { V2.x *= -1; R2.y *= -1; R2.z *= -1; } I.setMatrixAt(i++, M.compose(V2, R2, s || one)); } I.frustumCulled = false; root.add(I); };
    const sg = gg.get("seed") || new T.SphereGeometry(1.62, 10, 8).scale(1, .84, 1); gg.set("seed", sg); inst(sg, mats[p.col] || mats.black, seeds);
    const by = {}; for (const b of B) { const [v, t] = at(b.s), r = new T.Quaternion().setFromUnitVectors(up, t.clone().negate()), k = b.k + "|" + b.c; const w = b.k === "xt" ? b.mm * 1.4 : b.mm * U; (by[k] = by[k] || []).push([v, r, new T.Vector3(w, w, w)]); }
    for (const k in by) { const [a, c] = k.split("|"); if (a === "xt") { const g = gg.get("xt") || new T.IcosahedronGeometry(.52, 1); gg.set("xt", g); inst(g, xmat[c] || xmat.black, by[k]); } else inst(geoOf(a), matOf(a), by[k]); }
    const pr = []; for (let i = 0; i <= 26; i++) { const y = -13 + i, r = [3, 4, 5, 9, 10, 16, 17, 21, 22, 23].includes(i) ? 3.7 : 4.2; pr.push(new T.Vector2(i === 0 || i === 26 ? 2.6 : r, y)); } const cl = new T.Mesh(new T.LatheGeometry(pr, 24).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: GOLD, metalness: .9, roughness: .24, side: T.DoubleSide })); cl.userData.own = 1; cl.position.copy(C[0][1]).setX(0); root.add(cl);
    const go = B.filter(b => b.k !== "xt").sort((a, b) => Math.abs(a.s - L3 * .68) - Math.abs(b.s - L3 * .68))[0]; return { H, D, mid: at(go ? go.s : L3 * .65)[0] };
  }
  let info = null;
  function show(s) {
    spec = s; clear(); info = null; let y0, y1;
    if (s.p) { info = mala(s.p, s.geo.gap, s.sz); y1 = info.H; } if (s.im) { if (!pcache || pcache.im !== s.im || pcache.w !== s.geo.w) pcache = { im: s.im, w: s.geo.w, g: pendant(s.im, s.geo) }; root.add(pcache.g); y0 = s.geo.ay - s.geo.h; if (y1 == null) y1 = s.geo.ay; }
    if (s.moti) { const m = new T.Mesh(geoOf(s.moti, 1), matOf(s.moti, 1)); m.scale.setScalar(40); root.add(m); y0 = -20 * Math.max(1, kindOf(s.moti).ar); y1 = -y0; }
    box = { y0, y1, w: s.moti ? 44 : s.p ? Math.max(wOf(s.sz) * 1.0, s.geo.w) : s.geo.w, cx: s.p || s.moti ? 0 : s.geo.w / 2 - s.geo.ax, z: info ? -info.D * .4 : 0 }; resize(); view("all", true); O.yaw = opt.still ? 0 : -.9; Go.yaw = .32; if (s.moti) Go.pitch = O.pitch = .4; auto = opt.still ? 0 : 1; start();
  }
  const dist = (h, w) => { const t = Math.tan(cam.fov * Math.PI / 360); return Math.max(h / 2 / t, w / 2 / t / cam.aspect) * 1.12; };
  function view(v, jump) {
    if (!box) return; const m = spec.p; auto = 0;
    if (v === "in" || v === "out") Go.d = lim(Go.d * (v === "in" ? .7 : 1.4)); else {
      const h = box.y1 - box.y0; Go.pitch = .05; Go.yaw = v === "back" ? Math.PI * (Math.round((O.yaw - Math.PI) / (2 * Math.PI)) * 2 + 1) : v === "moti" ? .25 : Math.round(O.yaw / (2 * Math.PI)) * 2 * Math.PI;
      if (v === "pen") { const g = spec.geo; Object.assign(Go, { tx: 0, ty: g.ay - g.h / 2, tz: 0, d: dist(g.h * 1.25, g.w * 1.2) }); } else if (v === "moti" && info) Object.assign(Go, { tx: info.mid.x, ty: info.mid.y, tz: info.mid.z, d: dist(64, 40) });
      else Object.assign(Go, { tx: box.cx, ty: (box.y0 + box.y1) / 2, tz: box.z, d: dist(h * (m ? 1.16 : 1.5), box.w * 1.3) + (info ? info.D * .4 : 0) });
    } if (jump) Object.assign(O, Go); start();
  }
  const lim = d => Math.max(26, Math.min(2200, d));
  function draw() { const cp = Math.cos(O.pitch), x = O.tx, y = O.ty, z = O.tz; cam.position.set(x + O.d * Math.sin(O.yaw) * cp, y + O.d * Math.sin(O.pitch), z + O.d * Math.cos(O.yaw) * cp); cam.near = Math.max(1, O.d * .05); cam.updateProjectionMatrix(); cam.lookAt(x, y, z); key.position.set(Math.sin(O.yaw - .6), .8, Math.cos(O.yaw - .6)); R.render(S, cam); }
  let lt = 0; function loop(t) { raf = 0; if (!on) return; const dt = Math.min(.05, (t - lt) / 1000 || .016); lt = t; if (auto && !ptr.size) { auto += dt; Go.yaw = spec.moti ? .32 + (auto - 1) * .8 : .32 + .55 * Math.sin((auto - 1) * .7); if (spec.moti) Go.pitch = .3 + .35 * Math.sin((auto - 1) * .7); } let mv = 0; const e = opt.still ? 1 : 1 - Math.exp(-dt * 9); for (const k in O) { const d = Go[k] - O[k]; O[k] += d * e; mv = Math.max(mv, Math.abs(d) / (k === "yaw" || k === "pitch" ? .002 : O.d * .0006)); } draw(); if (mv > 1 || auto) raf = requestAnimationFrame(loop); }
  function start() { on = true; if (!raf) { lt = performance.now(); raf = requestAnimationFrame(loop); } }
  function resize() { const r = cv.parentElement.getBoundingClientRect(); if (!r.width) return; R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); if (on) start(); }
  const ptr = new Map(); let pin = 0, pm2 = null, tap = 0;
  const pan = (dx, dy) => { const k = 2 * O.d * Math.tan(cam.fov * Math.PI / 360) / cv.clientHeight; Go.tx -= dx * k * Math.cos(O.yaw); Go.tz += dx * k * Math.sin(O.yaw); Go.ty += dy * k; };
  cv.addEventListener("pointerdown", e => { auto = 0; cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pin = 0; pm2 = null; if (ptr.size === 1) { const n = performance.now(); if (n - tap < 300) { const r = cv.getBoundingClientRect(); pan((r.left + r.width / 2 - e.clientX), (r.top + r.height / 2 - e.clientY)); Go.d = lim(Go.d * .45); } tap = n; } start(); });
  cv.addEventListener("pointermove", e => {
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { Go.yaw -= dx * .009; Go.pitch = Math.max(-1.2, Math.min(1.2, Go.pitch + dy * .007)); } else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pin) { Go.d = lim(Go.d * pin / d); pan(m[0] - pm2[0], m[1] - pm2[1]); } pin = d; pm2 = m; } start();
  });
  const end = e => { ptr.delete(e.pointerId); pin = 0; pm2 = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  cv.addEventListener("wheel", e => { e.preventDefault(); auto = 0; Go.d = lim(Go.d * Math.exp(e.deltaY * .0012)); start(); }, { passive: false });
  return { show, view, resize, stop() { on = false; }, photo() { draw(); return new Promise(r => cv.toBlob(r, "image/jpeg", .93)); } };
}
