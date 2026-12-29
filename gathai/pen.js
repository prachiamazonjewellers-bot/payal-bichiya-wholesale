/* कटोरी और पेंडल: फ़ोटो नहीं, पूरे 3D में गढ़े हुए. एक ही कटोरी सब कटोरी माला में, एक ही पेंडल सब मंगलसूत्र में.
   (0,0) = जहाँ माला जुड़ती है; नीचे की तरफ y घटता है. 1 mm = 1.5 इकाई */
import * as T from "./three.module.min.js";
const V = (x, y, z) => new T.Vector3(x, y, z), { sin, cos, PI, abs, max, min, sqrt } = Math;
export function pendants() {
  const gold = (r, c = 0xe9b445) => new T.MeshPhysicalMaterial({ color: c, metalness: .95, roughness: r, envMapIntensity: 1.25, side: T.DoubleSide }), G = gold(.2), Gm = gold(.42, 0xdda33a), Gd = gold(.5, 0x9a6a1c), gem = c => new T.MeshPhysicalMaterial({ color: c, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.5, flatShading: true, emissive: c, emissiveIntensity: .04 }), red = gem(0xc4081f), green = gem(0x037a3a);
  const mesh = (g, m, p, r, s) => { const o = new T.Mesh(g, m); if (p) o.position.copy(p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); return o; }, S1 = new T.SphereGeometry(1, 20, 14), S0 = new T.SphereGeometry(1, 12, 9), M = new T.Matrix4(), Q = new T.Quaternion();
  const dots = (P, r, m) => { const I = new T.InstancedMesh(S0, m, P.length); P.forEach((p, i) => I.setMatrixAt(i, M.compose(p, Q, V(r, r, r)))); return I; }, circ = (n, r, z, y = 0, a0 = 0, a1 = 2 * PI) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (a1 - a0 > 6.2 ? n : n - 1); return V(cos(a) * r, y + sin(a) * r, z); }), tor = (r, t, p, rot) => mesh(new T.TorusGeometry(r, t, 12, 40), G, p, rot);
  const dome = (pr, m) => mesh(new T.LatheGeometry(pr.map(q => new T.Vector2(q[0], q[1])), 64), m, null, [PI / 2, 0, 0]);
  const stone = (r, m, p, long = 1) => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(r * .62, r, r * .55, 10, 1), m, V(0, 0, r * .28), [PI / 2, 0, 0]), tor(r * 1.08, r * .2, V(0, 0, 0))); g.scale.y = long; g.position.copy(p); return g; };
  /* पत्ती: बीच में धार, दोनों तरफ ढलान */
  const leaf = (w, h, d) => { const n = 14, k = 8, P = [], I = []; for (let i = 0; i <= n; i++) { const t = i / n, W = w * sin(PI * Math.pow(t, .72)) ** .8; for (let j = 0; j <= k; j++) { const u = j / k * 2 - 1; P.push(u * W, t * h, d * (1 - abs(u) ** 1.4) * sin(PI * min(1, t * .92 + .04)) + .35 * d * (abs(u) < .13 ? 1 : 0)); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const drop = (r, L) => { const g = new T.Group(); g.add(tor(.75, .22, V(0, -.7, 0), [0, PI / 2, 0]), mesh(S1, G, V(0, -1.5 - r - L, 0), null, [r, r, r]), dots(circ(9, r * .98, 0).map(p => V(p.x, -1.5 - r - L, p.y)), r * .17, G), mesh(S0, G, V(0, -1.8 - 2 * r - L, 0), null, [r * .34, r * .34, r * .34]), mesh(new T.ConeGeometry(r * .75, r * .7, 18), Gm, V(0, -1.35 - L * .5, 0))); return g; };

  function katori() {
    const g = new T.Group(), R = 9.2, cy = -16.5, b = new T.Group(); b.position.y = cy;
    b.add(dome([[0, 6.6], [2, 6.45], [4, 5.9], [5.6, 5], [5.9, 4.2], [6.5, 4.4], [7.6, 3.7], [8.7, 2.3], [R, .7], [R, -.4], [0, -.9]], G));                         // कटोरी
    b.add(dots(circ(34, R + .1, .5), .62, G), dots(circ(26, 6.05, 4.65), .42, Gm));
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, l = mesh(leaf(.75, 2.7, .55), Gm, V(cos(a) * 6.5, sin(a) * 6.5, 4.1)); l.rotation.set(0, 0, a - PI / 2); l.rotateX(-.75); b.add(l); }  // कटोरी के किनारे की नक्काशी
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + PI / 6, l = mesh(leaf(.85, 3, .5), Gm, V(cos(a) * 1.7, sin(a) * 1.7, 6.35)); l.rotation.set(0, 0, a - PI / 2); l.rotateX(-.22); b.add(l); }
    b.add(stone(1.75, red, V(0, 0, 6.5)));
    const n = 11; for (let i = 0; i < n; i++) { const a = -PI / 2 + (i - (n - 1) / 2) * .335, l = mesh(leaf(1.75, 5.4, 1.25), G, V(cos(a) * (R - .4), sin(a) * (R - .4), -.3)); l.rotation.set(0, 0, a - PI / 2); b.add(l, dots([V(cos(a) * (R + 5.2), sin(a) * (R + 5.2), .1)], .62, G)); }  // नीचे की 11 पत्ती
    for (const m of [1, -1]) { const s = stone(1.7, m > 0 ? green : red, V(m * 7.5, 7.7, .8), 1.45); s.rotation.z = m * -.75; b.add(s, dots([V(m * 5, 9.6, .4), V(m * 10.3, 5, .4)], .75, G)); }
    g.add(b); for (const [x, y, r] of [[0, -5.2, 1.7], [-2.3, -6.4, 1.15], [2.3, -6.4, 1.15]]) g.add(mesh(S1, G, V(x, y, .4), null, [r, r, r])); g.add(stone(.8, red, V(0, -5.2, 1.9)));
    g.add(tor(1.9, .5, V(0, -1.6, 0), [0, PI / 2, 0]));
    const D = []; for (const [x, y, r, L] of [[0, cy - R - 4.9, 1.75, .4]]) { const d = drop(r, L); d.position.set(x, y, 0); g.add(d); D.push(d); } g.userData = { D, h: 37, w: 30 }; return g;
  }

  function pendal() {
    const g = new T.Group(), W = 23, top = -5; g.userData.gap = 16;
    const f = t => { const a = PI * t, x = W * sin(a) ** .78 * (t < .5 ? 1 : 1 - .16 * (t - .5)), y = -20.5 + 17.5 * cos(a) - (t > .72 ? 5.5 * (t - .72) / .28 : 0); return [x, y]; }, half = Array.from({ length: 41 }, (_, i) => f(.13 + .87 * i / 40)), out = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
    const sh = new T.Shape(out.map(p => new T.Vector2(...p))), pl = new T.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: true, bevelThickness: .7, bevelSize: .7, bevelSegments: 4, curveSegments: 4 }); g.add(mesh(pl, G, V(0, 0, -1)));
    const inn = (k, dy) => out.map(([x, y]) => [x * k, (y + 21) * k - 21 + dy]), plate = (k, dy, z, m, d) => mesh(new T.ExtrudeGeometry(new T.Shape(inn(k, dy).map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: true, bevelThickness: .5, bevelSize: .5, bevelSegments: 3 }), m, V(0, 0, z)); g.add(plate(.6, 1.4, .8, Gd, .3), plate(.545, 1.4, 1.2, G, .8));
    const L = []; let acc = 0; for (let i = 0; i < out.length; i++) { const p = out[i], q = out[(i + 1) % out.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); let s = -acc; while ((s += 1.62) <= l) { const u = s / l; L.push(V(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, .5)); } acc = l - (s - 1.62); } g.add(dots(L, .74, G));
    const N = 25; for (let i = 0; i < N; i++) { const t = .2 + .8 * i / ((N - 1) / 2), m = i <= (N - 1) / 2 ? 1 : -1, tt = m > 0 ? .2 + .8 * i / ((N - 1) / 2) : .2 + .8 * (N - 1 - i) / ((N - 1) / 2), [x, y] = f(min(1, tt)), cx = 0, cyy = -19.6, a = Math.atan2(y - cyy, m * x - cx), r = Math.hypot(x, y - cyy), l = mesh(leaf(1.15, r * .31, .85), Gm, V(cos(a) * r * .62, cyy + sin(a) * r * .62, .8)); l.rotation.z = a - PI / 2; g.add(l); }
    const c = new T.Group(); c.position.set(0, -19, 2.1); c.add(dome([[0, 3.6], [2, 3.4], [4.2, 2.5], [5.6, 1], [6, 0], [0, 0]], G), dots(circ(24, 6.2, .3), .5, Gm)); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, l = mesh(leaf(1.15, 3.6, .6), Gm, V(cos(a) * 1.9, sin(a) * 1.9, 3.3)); l.rotation.set(0, 0, a - PI / 2); l.rotateX(-.55); c.add(l); } c.add(stone(1.9, red, V(0, 0, 3.5))); g.add(c);
    for (const m of [1, -1]) { const s = stone(1.35, m > 0 ? green : red, V(m * 8.4, -12, 2.1), 1.5); s.rotation.z = m * -.7; g.add(s, dots([V(m * 9.4, -17.3, 2.3), V(m * 9.1, -21, 2.3), V(m * 7.6, -24.6, 2.3)], .7, Gm)); } g.add(stone(1.2, green, V(0, -28.6, 2.1), 1.35));
    g.add(mesh(new T.CylinderGeometry(1.75, 1.75, 31, 26), G, V(0, top, .4), [0, 0, PI / 2]), dots(Array.from({ length: 15 }, (_, i) => V((i - 7) * 2, top, 2.05)), .62, Gm)); for (const m of [1, -1]) { g.add(mesh(S1, G, V(m * 16, top, .4), null, [2.3, 2.3, 2.3])); for (const x of [15.200, 11.5]) g.add(tor(1.85, .4, V(m * x, top, .4), [0, PI / 2, 0])); g.add(tor(1.9, .5, V(m * 16, -1.7, .4), [0, 0, 0])); }
    const D = []; for (const [x, y, r] of [[0, -45.2, 2], [-6.4, -40.6, 1.45], [6.4, -40.6, 1.45]]) { const d = drop(r, .3); d.position.set(x, y + 1.3, 0); g.add(d); D.push(d); } g.userData = { D, h: 54, w: 50, gap: 16 }; return g;
  }
  return { katori: katori(), pendal: pendal() };
}
