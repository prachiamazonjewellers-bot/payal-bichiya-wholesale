/* मोती की फ़ोटो → मोती. Claude बताता है मोती कहाँ है और कैसा है; किनारा और सतह फ़ोटो से ही निकलती है */
import { SHAPE } from "./stuff.js";
const ASK = `पहली तस्वीर में माला का मोती है (एक या कई)। सबसे साफ़, पूरा दिखने वाला, सामने वाला एक मोती चुनो। दूसरी तस्वीर दुकानदार के मोतियों का चार्ट है, सिर्फ़ आकार मिलाने के लिए।
box = उस एक मोती का [बाएँ, ऊपर, दाएँ, नीचे], पहली तस्वीर के हिस्से में 0 से 1, बिल्कुल किनारे तक, परछाई के बिना।
axis = मोती के छेद की लाइन (जिसमें धागा जाता है) सीधी खड़ी लाइन से कितनी डिग्री झुकी है, घड़ी की दिशा में, -90 से 90। छेद न दिखे तो लंबाई की दिशा मानो, गोल मोती हो तो 0।
shape = सबसे मिलता आकार: B गोल सादा, O ओवल सादा, X कटिंग वाला क्रिस्टल (टायर), r गोल तिरछी धारियाँ, o ओवल तिरछी धारियाँ, b गोल उभरी बिंदियाँ, a डॉट वाला, v वी कट, c चौकोर कटे कोने, d पहलदार गेंद, L दोनों तरफ़ नुकीला, p लंबा पाइप।
gold = सोने के रंग का है तो true। hex = मोती का असली रंग, चमक और परछाई हटाकर। fin = "shine", "matte" या "metal"। name = 2 से 4 शब्द का हिंदी नाम, रंग और आकार से।
mm = चौड़ाई mm में, सिर्फ़ तब जब तस्वीर में स्केल, इंची टेप या सिक्का साथ दिखे, नहीं तो 0।
सिर्फ़ JSON दो: {"ok":true,"box":[0.3,0.3,0.6,0.6],"axis":0,"shape":"B","gold":false,"hex":"#aa1122","fin":"shine","name":"लाल गोल मोती","mm":0}
मोती न दिखे तो {"ok":false,"why":"छोटा हिंदी वाक्य"}।`;
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const load = u => new Promise((r, n) => { const i = new Image(); i.onload = () => r(i); i.onerror = n; i.src = u; });
const fit = (i, m) => { const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, k = Math.min(1, m / Math.max(w, h)), c = cv(Math.max(1, w * k | 0), Math.max(1, h * k | 0)), q = c.getContext("2d"); q.fillStyle = "#fff"; q.fillRect(0, 0, c.width, c.height); q.drawImage(i, 0, 0, c.width, c.height); return c; };
const blob = c => new Promise(r => c.toBlob(r, "image/jpeg", .92)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lab = (r, g, b) => { const f = v => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }, h = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; r = f(r); g = f(g); b = f(b); const x = h((.4124 * r + .3576 * g + .1805 * b) / .9505), y = h(.2126 * r + .7152 * g + .0722 * b), z = h((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const N = 240, ROWS = 22;
/* मोती को सीधा खड़ा करके चौकोर टुकड़ा काटो. लौटता है टुकड़ा और उसमें मोती का अंदाज़न box */
function cut(big, b, deg) {
  const W = big.width, H = big.height, w = (b[2] - b[0]) * W, h = (b[3] - b[1]) * H, S = Math.max(w, h) * 1.4, a = -deg * Math.PI / 180, c = cv(N, N), q = c.getContext("2d"); q.imageSmoothingQuality = "high"; q.translate(N / 2, N / 2); q.scale(N / S, N / S); q.rotate(a); q.drawImage(big, -(b[0] + b[2]) / 2 * W, -(b[1] + b[3]) / 2 * H);
  const side = Math.abs(deg) > 45, bw = (side ? h : w) / S * N, bh = (side ? w : h) / S * N; return { c, bw, bh };
}
/* किनारा: पीछे के रंग से अलग हिस्सा, बीच वाला टुकड़ा. लौटता है हर पंक्ति का [बाएँ, दाएँ] या null */
function edge(c) {
  const D = c.getContext("2d").getImageData(0, 0, N, N).data, L = new Float32Array(N * N * 3), ok = i => D[i * 4 + 3] > 200; for (let i = 0; i < N * N; i++) { const v = lab(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]); L.set(v, i * 3); }
  const R = [[], [], []]; for (let y = 0; y < N; y += 2) for (let x = 0; x < N; x += 2) if ((x < 12 || y < 12 || x > N - 13 || y > N - 13) && ok(y * N + x)) for (let k = 0; k < 3; k++) R[k].push(L[(y * N + x) * 3 + k]); if (R[0].length < 60) return null; const m = R.map(a => a.sort((p, q) => p - q)[a.length >> 1]);
  const E = new Float32Array(N * N); let mx = 0; for (let i = 0; i < N * N; i++) { E[i] = ok(i) ? Math.hypot((L[i * 3] - m[0]) * .7, (L[i * 3 + 1] - m[1]) * 1.4, (L[i * 3 + 2] - m[2]) * 1.4) : 0; mx = Math.max(mx, E[i]); } if (mx < 12) return null;
  const Hh = new Float64Array(64); for (const e of E) Hh[Math.min(63, e / mx * 64 | 0)]++; let tot = 0, best = 0, th = 20, wB = 0, sB = 0; Hh.forEach((v, i) => { tot += v * i; }); for (let i = 0; i < 64; i++) { wB += Hh[i]; const wF = N * N - wB; if (!wB || !wF) continue; sB += Hh[i] * i; const v = wB * wF * (sB / wB - (tot - sB) / wF) ** 2; if (v > best) { best = v; th = i; } } const cutE = Math.max(7, (th + .5) / 64 * mx * .8);
  const M = new Uint8Array(N * N), Q = []; for (let y = N / 2 - 14; y < N / 2 + 14; y++) for (let x = N / 2 - 14; x < N / 2 + 14; x++) if (E[y * N + x] > cutE) { M[y * N + x] = 1; Q.push(y * N + x); } while (Q.length) { const i = Q.pop(), x = i % N; for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < N * N && !M[j] && E[j] > cutE) { M[j] = 1; Q.push(j); } }
  const rows = []; let area = 0, rim = 0; for (let y = 0; y < N; y++) { let a = -1, b = -1; for (let x = 0; x < N; x++) if (M[y * N + x]) { if (a < 0) a = x; b = x; } if (a >= 0) { rows[y] = [a, b + 1]; area += b + 1 - a; if (a < 2 || b > N - 3 || y < 2 || y > N - 3) rim++; } } const k = area / N / N; return k > .1 && k < .8 && rim < N * .06 ? rows : null;
}
function build({ c, bw, bh }) {
  let rows = edge(c), y0, y1; const seen = !!rows, med = (a, i, k) => { const s = []; for (let j = i - k; j <= i + k; j++) if (a[j] !== undefined) s.push(a[j]); s.sort((p, q) => p - q); return s[s.length >> 1]; };
  if (rows) { y0 = rows.findIndex(Boolean); y1 = rows.length; const w = [], mid = []; for (let y = y0; y < y1; y++) { const r = rows[y] || rows[y - 1] || [N / 2, N / 2 + 1]; w[y - y0] = r[1] - r[0]; mid[y - y0] = (r[0] + r[1]) / 2; } const W = Math.max(...w.map((_, i) => med(w, i, 3))); /* किनारे के पतले काँटे (धागा, छेद की तार) हटाओ */ let a = 0, b = w.length - 1; while (a < b && med(w, a, 2) < W * .16) a++; while (b > a && med(w, b, 2) < W * .16) b--; rows = []; for (let i = a; i <= b; i++) rows.push([med(mid, i, 6), med(w, i, 3)]); y0 += a; if (rows.length / W < .3 || rows.length / W > 6 || rows.length < 20 || Math.abs(Math.log(W * rows.length / (bw * bh))) > .75) rows = null; else { const f = rows.W = W; if (!f) rows = null; } }
  if (!rows) { rows = []; const h = Math.round(clamp(bh, 20, N)); y0 = Math.round((N - h) / 2); for (let i = 0; i < h; i++) { const t = (i + .5) / h * 2 - 1; rows.push([N / 2, Math.max(3, bw * Math.sqrt(1 - t * t))]); } rows.W = bw; }
  const n = rows.length, W = rows.W, pf = []; for (let i = 0; i < ROWS; i++) { const r = rows[Math.round((1 - i / (ROWS - 1)) * (n - 1))]; pf.push(Math.round(clamp(r[1] / W / 2, .05, .5) * 1000) / 1000); }
  /* सतह को खोलकर चपटा करो: आगे का हिस्सा पूरे गोल पर, पीछे वही उल्टा */
  const TW = 256, TH = 160, s = c.getContext("2d").getImageData(0, 0, N, N).data, o = cv(TW, TH), q = o.getContext("2d"), I = q.createImageData(TW, TH), F = new Float32Array(TW * TH * 3), lum = new Float32Array(TW), put = (x, y, k) => { x = clamp(x, 0, N - 1.01); y = clamp(y, 0, N - 1.01); const a = x | 0, b = y | 0, u = x - a, v = y - b, g = (p, r) => s[(r * N + p) * 4 + k]; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v; };
  for (let y = 0; y < TH; y++) { const r = rows[clamp(Math.round((.03 + .94 * y / (TH - 1)) * (n - 1)), 0, n - 1)], py = y0 + (.03 + .94 * y / (TH - 1)) * (n - 1); for (let x = 0; x < TW; x++) { const sx = Math.sin((x / TW - .5) * 2 * Math.PI) * .86, px = r[0] + sx * r[1] / 2; for (let k = 0; k < 3; k++) { const v = put(px, py, k); F[(y * TW + x) * 3 + k] = v; lum[x] += v / TH / 3; } } }
  /* फ़ोटो की अपनी रोशनी थोड़ी बराबर करो, ताकि एक तरफ़ हमेशा काली न दिखे */
  const mean = lum.reduce((a, x) => a + x, 0) / TW; for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const g = clamp((mean / Math.max(8, lum[x])) ** .65, .7, 1.8), i = (y * TW + x); for (let k = 0; k < 3; k++) I.data[i * 4 + k] = F[i * 3 + k] * g; I.data[i * 4 + 3] = 255; } q.putImageData(I, 0, 0);
  return { pf, ar: Math.round(clamp(n / W, .3, 6) * 100) / 100, tx: o.toDataURL("image/jpeg", .82), seen };
}
/* लौटता है { q: मोती, crop: कटी हुई फ़ोटो, note } . why = हिंदी में वजह */
export async function readBead(file, sample, step, signal) {
  const u = URL.createObjectURL(file); let big; try { big = fit(await load(u), 3000); } catch (e) { throw { why: "यह फ़ोटो नहीं खुली, दूसरी लो।" }; } finally { URL.revokeObjectURL(u); }
  let r = null, note = ""; if (sample) { step("AI मोती देख रहा है…"); try { r = await sample.json(ASK, { images: [await blob(fit(big, 1400)), await blob(fit(await load("refs.jpg"), 1100))], modelTier: "complex", cache: false, signal }); } catch (e) { if (signal.aborted) throw e; note = ({ not_granted: "AI की इजाज़त नहीं मिली, इसलिए नाम और आकार खुद चुनो।", rate_limited: "Google की लिमिट अभी भरी है, इसलिए नाम और आकार खुद चुनो।" })[e && e.code] || "AI नहीं देख पाया, इसलिए नाम और आकार खुद चुनो।"; } } else note = "यहाँ से फ़ोटो AI तक नहीं जाती, इसलिए नाम और आकार खुद चुनो।";
  if (r && r.ok === false) throw { why: String(r.why || "मोती साफ़ नहीं दिखा।").slice(0, 160) }; step("मोती बना रहा हूँ…"); await new Promise(z => setTimeout(z, 30));
  const b = r && r.box, okb = Array.isArray(b) && b.length === 4 && b.every(n => n >= -.05 && n <= 1.05) && b[2] - b[0] > .01 && b[3] - b[1] > .01, m = Math.min(big.width, big.height) * .6, box = okb ? b.map(n => clamp(+n, 0, 1)) : [.5 - m / 2 / big.width, .5 - m / 2 / big.height, .5 + m / 2 / big.width, .5 + m / 2 / big.height];
  const c = cut(big, box, clamp(+(r && r.axis) || 0, -90, 90)), f = build(c), hex = r && /^#[0-9a-f]{6}$/i.test(r.hex || "") ? r.hex : "";
  if (!f.seen && !note) note = "मोती का किनारा साफ़ नहीं मिला, इसलिए आकार अंदाज़े से है। सादे कपड़े पर दोबारा फ़ोटो लो तो और अच्छा बनेगा।";
  return { q: { n: String(r && r.name || "").slice(0, 24), sh: "F", pf: f.pf, ar: f.ar, tx: f.tx, hex: r && r.gold ? "" : hex, fin: r && ["shine", "matte", "metal"].includes(r.fin) ? r.fin : "shine", mm: r && r.mm >= .5 && r.mm <= 25 ? Math.round(r.mm * 10) / 10 : 4, kg: 0 }, near: r && SHAPE[r.shape] ? r.shape : "", size: !!(r && r.mm >= .5 && r.mm <= 25), crop: c.c.toDataURL("image/jpeg", .85), note };
}
