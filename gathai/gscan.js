/* माला स्कैन: फ़ोटो → Claude का एनालिसिस → हर चीज़ हाथ से या बोलकर सुधारो → रेट */
import { NAME, CODES, CU, vis, list, adopt, wear, dot, start as stuff } from "./stuff.js";
const KEY = "gathai-rate-scan";
const RULE = `माला की गठाई का कोड: हर तरफ की लड़ी एक जैसी होती है, इसलिए सिर्फ़ एक तरफ लिखो। groups = [[जगह, "दाने"], ...]। जगह = पेंडल/कटोरी/नीचे के सिरे से पेच तक की दूरी में हिस्सा, 0 (बिल्कुल नीचे) से 1 (पेच)। "दाने" = उस गुच्छे के सटे हुए दाने नीचे से ऊपर के क्रम में, हर दाना एक अक्षर। गुच्छों के बीच की छोटी काली या लाल चिड़ (बहुत सारे महीन दाने) मत लिखो, वह अपने आप भरती है।
अक्षर: r = S राउंड (गोल, तिरछी धारियाँ), o = S ओवल (लंबा, तिरछी धारियाँ), b = बिंदी पारा (गोल, उभरी बिंदियाँ), a = डॉट सी पारा, v = वी कट पारा, c = चोरसी (चौकोर, कटे कोने, सादा सोना), d = थाली पारा (पहलदार गेंद), L = थाली पारा लंबा (दोनों तरफ नुकीला), p = पाइप मोती (लंबा सादा सोना), P = मीना वाला लंबा पाइप, t = टायर (मोती के बीच का बड़ा काला या लाल कटिंग वाला क्रिस्टल), s = सिल्वर या स्लेटी क्रिस्टल।`;
/* पहला कदम: पूरी फ़ोटो में गुच्छे कहाँ हैं. दूसरा कदम: हर गुच्छे की ज़ूम फ़ोटो में दाने */
const FIND = `ये एक दुकानदार की मंगलसूत्र या कटोरी माला की फ़ोटो है। अभी मोती मत गिनो, सिर्फ़ जगह बताओ।
माला की दो लड़ियाँ होती हैं (पेंडल या कटोरी से दोनों तरफ़ ऊपर पेच तक)। हर लड़ी में "गुच्छे" होते हैं: सोने के मोती और बड़े काले क्रिस्टल (टायर) एक साथ सटे हुए। गुच्छों के बीच चिड़ होती है: महीन दानों की कई लाइनें। चिड़ को गुच्छा मत मानो, चाहे उसमें काले के साथ महीन पीले या सोने के दाने हों।
हर गुच्छा नीचे (पेंडल) से ऊपर (पेच) के क्रम में दो। a = एक लड़ी में उस गुच्छे का box, b = दूसरी लड़ी में उसी गुच्छे का box (न दिखे तो null)। box = [बाएँ, ऊपर, दाएँ, नीचे], फ़ोटो के हिस्से में 0 से 1, पूरा गुच्छा अंदर आए। दोनों लड़ियाँ एक जैसी होती हैं, इसलिए गिनती मिलाकर देखो कि कोई गुच्छा छूटा या फ़ालतू तो नहीं। हाथ की अँगूठी, पीछे का सामान या कपड़ा गुच्छा नहीं है।
pos = पेंडल से पेच तक लड़ी के साथ-साथ दूरी का हिस्सा, 0 (नीचे) से 1 (पेच), गुच्छे के नीचे वाले सिरे का।
chid = चिड़ का रंग, नीचे से ऊपर, गुच्छों की गिनती से एक ज़्यादा: पहले गुच्छे से नीचे, फिर हर दो गुच्छों के बीच, फिर आख़िरी से पेच तक। "black", "red", "yellow" या "mixed" (काले और पीले/सोने के महीन दाने बारी-बारी)।
down = फ़ोटो में पेंडल किस तरफ़ है: "down", "up", "left" या "right"। lines = एक लड़ी में चिड़ की लाइनें, 1 से 6। crystal = true जब चिड़ के दाने चमकीले कटिंग वाले हों। pendant = "katori" (छोटी, एक जगह से लटकी), "pendal" (बड़ा, दो कड़ी वाला), "five" (पाँच) या "none"।
सिर्फ़ JSON दो: {"ok":true,"down":"down","lines":3,"crystal":false,"pendant":"pendal","groups":[{"pos":0,"a":[0.40,0.70,0.45,0.80],"b":[0.52,0.70,0.57,0.80]}],"chid":["black","black"],"doubt":"जो साफ़ न दिखा, छोटा हिंदी वाक्य, नहीं तो खाली"}
माला न हो या बिल्कुल न दिखे तो {"ok":false,"doubt":"क्यों, और कैसी फ़ोटो चाहिए"}।`;
const COUNT = `पहली तस्वीरों में एक ही माला के गुच्छों की ज़ूम फ़ोटो हैं। हर पंक्ति एक गुच्छा है, नंबर लिखा है: बायाँ खाना एक लड़ी का, दायाँ खाना दूसरी लड़ी का वही गुच्छा। गुच्छा खाने के बीच में है, पेंडल की तरफ़ नीचे है। आख़िरी तस्वीर दुकानदार के मोतियों का चार्ट है, हर मोती के साथ उसका अक्षर।
हर खाने में दाने नीचे से ऊपर एक-एक करके गिनो, हर दाना एक अक्षर: r = S राउंड (गोल, तिरछी धारियाँ), o = S ओवल (लंबा, तिरछी धारियाँ), b = बिंदी पारा (गोल, बिंदियाँ), a = डॉट सी पारा, v = वी कट पारा, c = चोरसी (चौकोर, कटे कोने), d = थाली पारा (पहलदार गेंद), L = थाली लंबा (दोनों तरफ़ नुकीला), p = पाइप या ढोलक मोती (लंबा, सीधा बेलन), P = मीना वाला लंबा पाइप, t = टायर (बड़ा काला या लाल कटिंग वाला क्रिस्टल, अक्सर मोतियों के बीच और गुच्छे के दोनों सिरों पर), s = सिल्वर या स्लेटी क्रिस्टल।
ध्यान: टायर काला होने से छूट जाता है, हर दो सोने के मोतियों के बीच और दोनों सिरों पर ज़रूर देखो। चिड़ के महीन दाने मत गिनो। कोई मोती चार्ट से पक्का न मिले तो 1, 2 या 3 लिखो (एक जैसे अनजान का एक ही नंबर)।
a = बाएँ खाने के दाने, b = दाएँ खाने के। best = दोनों मिलाकर जो सही लगे। sure = true तभी जब दोनों तरफ़ एक जैसे और साफ़ दिखे। खाने में गुच्छा ही न हो तो best खाली।
सिर्फ़ JSON दो: {"rows":[{"n":1,"a":"trotrt","b":"trotrt","best":"trotrt","sure":true}],"unknown":[{"code":"1","looks":"कैसा दिखता है, छोटे हिंदी शब्द"}]}`;


// पेंडल का आम साइज़, mm
export const natPw = d => d.pw || (d.pen === "pendal" ? 32 : d.five ? 12 : d.mini ? 13 : 20);
export function setup({ $, base, redraw, rate, dim, choose, form, open3, photo, hold: pin, release }) {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (t, c, f) => { const b = el("button", c, t); b.type = "button"; b.onclick = f; return b; };
  let L = [], sample = null, db = null, assets = null, ctl = null, shot = null, E = null, big = null;
  const okS = s => !s || typeof s === "string" && [...s].every(x => "krym".includes(x) || CU.c[x]);
  const good = d => adopt(d) && /^S-\d+$/.test(d.c) && d.z >= 10 && d.z <= 40 && d.l >= 1 && d.l <= 6 && okS(d.sc) && (d.xk === undefined || ["", "hy", "c1", "c2", "ch"].includes(d.xk) || !!CU.x[d.xk]) && (!d.tk || /^t[0-3]$/.test(d.tk)) && (!d.pw || d.pw >= 8 && d.pw <= 90) && (!d.pp || Array.isArray(d.pp) && d.pp.length === 2 && d.pp.every(n => n >= 2 && n <= 30)) && Array.isArray(d.g) && d.g.every(q => Array.isArray(q) && q[0] >= 0 && typeof q[1] === "string" && [...q[1]].every(x => CODES.includes(x)) && (!q[2] || Array.isArray(q[2]) && q[2].every(n => !n || n >= 1 && n <= 25))) && (!d.th || /^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/.test(d.th));
  /* तैयार 32 डिज़ाइन में किए बदलाव: सिर्फ़ बदला हुआ हिस्सा रखा जाता है */
  let O = {}; const KO = "gathai-rate-edit", FIX = ["k", "h", "chalu", "mid", "twist", "ring", "m"], B = {}; for (const d of base) B[d.c] = d;
  const goodO = d => adopt(d) && B[d.c] && (B[d.c].ring || good({ ...d, c: "S-1" })) && (!d.ph || typeof d.ph === "string") && okS(d.sc) && (!d.th || /^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/.test(d.th));
  const view = d => { const o = O[d.c]; if (!o) return d; const r = { ...o, ed: 1 }; for (const k of FIX) if (d[k] !== undefined) r[k] = d[k]; else delete r[k]; if (d.ring) { r.z = d.z; r.l = d.l; delete r.g; } return r; };
  try { for (const x of JSON.parse(localStorage.getItem(KO)) || []) if (goodO(x)) O[x.c] = x; } catch (e) { }
  const localO = () => { try { localStorage.setItem(KO, JSON.stringify(Object.values(O))); return true; } catch (e) { return false; } };
  const read0 = v => { const { g, cu, ...o } = v; if (cu) o.cu = typeof cu === "string" ? JSON.parse(cu) : cu; return { ...o, k: "sc", g: typeof g === "string" ? JSON.parse(g) : g || [] }; }, pack = d => { const { g, cu, ...o } = d; if (cu) o.cu = JSON.stringify(cu); return JSON.parse(JSON.stringify({ ...o, g: JSON.stringify(g || []) })); };
  try { L = (JSON.parse(localStorage.getItem(KEY)) || []).filter(good); } catch (e) { }
  const local = () => { try { localStorage.setItem(KEY, JSON.stringify(L)); return true; } catch (e) { return false; } };
  const NO = window.GWEB ? "फ़ोटो अपने आप पढ़ने के लिए मेन्यू में \"AI चालू करो\" दबाओ, या नीचे खुद भरो।" : "यहाँ से फ़ोटो Claude तक नहीं जा सकती। Claude app अपडेट करो, या यही पेज Safari में claude.ai पर खोलो। या \"खुद भरो\" दबाओ।";
  const say = e => ({ not_granted: "AI चालू नहीं है।", rate_limited: "Google की लिमिट अभी भरी है, थोड़ी देर बाद करो।", images_unavailable: NO, image_rejected: "यह फ़ोटो नहीं खुली, दूसरी लो।", session_expired: "फिर से करो।", bad_key: "AI की key गलत है। मेन्यू में \"AI चालू करो\" से दोबारा डालो।", network: "नेट नहीं चल रहा।" })[e && e.code] || "बात पूरी नहीं हुई, फिर से करो।";
  let ready = Promise.resolve();
  if (window.claude && window.claude.use) {
    ready = window.claude.use("sample").then(s => { sample = s; }).catch(() => { });
    window.claude.use("assets").then(a => { assets = a; }).catch(() => { });
    window.claude.use("db").then(d => {
      db = d; if (!d) return; let first = true;
      d.collection("scan").onSnapshot(s => {
        if (s.metadata && s.metadata.fromCache) return; const R = [];
        s.docs.forEach(q => { try { const o = { ...read0(q.data()), id: q.id }; if (good(o)) R.push(o); } catch (e) { } });
        if (first) { first = false; for (const x of L) if (!R.some(y => y.id === x.id)) { R.push(x); d.doc("scan/" + x.id).set(pack(x)).catch(() => { }); } }
        L = R.sort((a, b) => (b.ts || 0) - (a.ts || 0)); local(); redraw();
      }, () => { });
      let f2 = true;
      d.collection("edit").onSnapshot(s => {
        if (s.metadata && s.metadata.fromCache) return; const R = {};
        s.docs.forEach(q => { try { const o = { ...read0(q.data()), c: q.id }; if (goodO(o)) R[o.c] = o; } catch (e) { } });
        if (f2) { f2 = false; for (const x of Object.values(O)) if (!R[x.c]) { R[x.c] = x; d.doc("edit/" + x.c).set(pack(x)).catch(() => { }); } }
        O = R; localO(); redraw();
      }, () => { });
    }).catch(() => { });
  }
  const toBlob = (c, q) => new Promise(r => c.toBlob(r, "image/jpeg", q)), img = u => new Promise((r, n) => { const i = new Image(); i.onload = () => r(i); i.onerror = n; i.src = u; });
  const draw = (i, m) => { const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, k = Math.min(1, m / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.max(1, w * k); c.height = Math.max(1, h * k); const q = c.getContext("2d"); q.fillStyle = "#fff"; q.fillRect(0, 0, c.width, c.height); q.drawImage(i, 0, 0, c.width, c.height); return c; };
  async function thumb(d) { const { create, prep } = await import("./g3.js"); await prep(d); if (!shot) shot = create(document.createElement("canvas"), { size: { width: 560, height: 760 }, dpr: 1, still: true, cap: 140 }); shot.show(d); shot.view("low", true); return draw(await img(shot.shot(.16)), 456).toDataURL("image/jpeg", .82); }
  const box = (...a) => { $("sb").textContent = ""; $("sb").append(...a); $("sb").scrollTop = 0; }, head = t => { $("sh").textContent = t; };

  /* पेंडल नीचे आए, ऐसे फ़ोटो घुमाओ. f = पुराने box की नई जगह */
  function turn(c, d) { const w = c.width, h = c.height, s = d !== "up", o = document.createElement("canvas"); o.width = s ? h : w; o.height = s ? w : h; const q = o.getContext("2d"); q.translate(o.width / 2, o.height / 2); q.rotate(d === "up" ? Math.PI : d === "right" ? Math.PI / 2 : -Math.PI / 2); q.drawImage(c, -w / 2, -h / 2); return { c: o, f: b => d === "up" ? [1 - b[2], 1 - b[3], 1 - b[0], 1 - b[1]] : d === "right" ? [1 - b[3], b[0], 1 - b[1], b[2]] : [b[1], 1 - b[2], b[3], 1 - b[0]] }; }
  function crop(b) { const w = big.width, h = big.height, s = Math.min(w, h, Math.max(140, Math.max((b[2] - b[0]) * w, (b[3] - b[1]) * h) * 1.45)), x = Math.max(0, Math.min(w - s, (b[0] + b[2]) / 2 * w - s / 2)), y = Math.max(0, Math.min(h - s, (b[1] + b[3]) / 2 * h - s / 2)), c = document.createElement("canvas"); c.width = c.height = 720; const q = c.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(big, x, y, s, s, 0, 0, 720, 720); return c; }
  function sheet3(F, from) { const c = document.createElement("canvas"); c.width = 1060; c.height = 520 * F.length; const q = c.getContext("2d"); q.fillStyle = "#fff"; q.fillRect(0, 0, c.width, c.height); q.font = "bold 44px sans-serif"; F.forEach((g, i) => { [g.ca, g.cb].forEach((m, k) => { if (m) q.drawImage(m, 10 + k * 525, 520 * i + 10, 510, 500); }); q.fillStyle = "#0040c0"; q.fillRect(10, 520 * i + 10, 74, 58); q.fillStyle = "#fff"; q.fillText(String(from + i + 1), 24, 520 * i + 55); }); return c; }
  /* 1. फ़ोटो लो */
  function picks() {
    const pick = (t, cap, d) => { const l = el("label", "cm"), i = el("input"), s = el("span"); i.type = "file"; i.accept = "image/*"; if (cap) i.setAttribute("capture", "environment"); i.onchange = () => { const f = i.files[0]; i.value = ""; if (f) read(f); }; s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; l.append(s, el("b", 0, t), i); return l; };
    return [pick("फ़ोटो खींचो", 1, "M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM15.5 13a3.5 3.5 0 1 1-7 0 3.500 3.500 0 0 1 7 0Z"), pick("गैलरी से लो", 0, "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM4 16l5-5 4 4 3-3 4 4M15 8.5h.01")];
  }
  const manual = () => { big = null; edit(blank()); };
  const begin = n => start(n);
  function start(note) {
    if (ctl) ctl.abort(); ctl = null; $("sc").hidden = false; $("sf").hidden = true; $("hs").hidden = true; head("माला स्कैन करो");
    const w = el("div", "cms"); w.append(...picks());
    const u = el("ul", "tips"); for (const t of ["एक ही माला रखो, सफ़ेद या हल्की जगह पर।", "माला सीधी फैलाओ, लड़ी एक-दूसरे पर न चढ़े।", "नीचे से पेच तक पूरी आए, रोशनी अच्छी हो।"]) u.append(el("li", 0, t));
    box(...(note ? [el("p", "er", note)] : []), w, u, btn("फ़ोटो नहीं है, खुद भरो", "s", manual));
  }
  const blank = () => ({ z: "", l: 3, mm: 4, pen: "pendal", red: 0, x: "", tk: "t3", n: "", G: [[0, ["t", "r", "t", "o", "t", "r"]]] });
  const wz = (a, z) => { if (Array.isArray(z) && z.some(n => n > 0)) a.z = z.map(n => n >= 1 && n <= 25 ? +n : 0); return a; }; /* z = हर मोती का अपना mm, 0 = आम साइज़ */
  const clean = G => (Array.isArray(G) ? G : []).map(q => wz([Math.max(0, Math.min(.97, +(q && q[0]) || 0)), [...String(q && q[1] || "").slice(0, 80)].filter(x => "123".includes(x) || CODES.includes(x)).slice(0, 40)], q && q[2])).filter(q => q[1].length).sort((a, b) => a[0] - b[0]).slice(0, 24);
  const num = (v, a, b, d) => { v = Math.round(+v); return v >= a && v <= b ? v : d; };

  /* 2. Claude एनालिसिस करता है */
  async function read(f) {
    $("sc").hidden = false; $("sf").hidden = true; $("hs").hidden = true;
    const u = URL.createObjectURL(f); let i; try { i = await img(u); } catch (e) { return start("यह फ़ोटो नहीं खुली, दूसरी लो।"); }
    big = draw(i, 4000); URL.revokeObjectURL(u); analyse(null);
  }
  async function analyse(keep) {
    const start = n => keep ? edit({ ...keep, doubt: n || "" }) : begin(n); await ready;
    const pre = el("img", "pre"), st = el("p", "st", "गुच्छे ढूँढ रहा हूँ…"); pre.src = draw(big, 1400).toDataURL("image/jpeg", .8); pre.alt = "तुम्हारी फ़ोटो"; head("AI माला देख रहा है");
    box(pre, st, btn("रोको", "s", () => { if (ctl) ctl.abort(); ctl = null; start(); }), btn("रहने दो, खुद भरो", "s", () => { if (ctl) ctl.abort(); ctl = null; edit(keep || blank()); }));
    if (!sample) return start(NO); try { if (!(await sample.limits()).images) return start(NO); } catch (e) { return start(NO); }
    const C = ctl = new AbortController(), t0 = Date.now(), tick = setInterval(() => { st.textContent = step + " " + Math.round((Date.now() - t0) / 1000) + " सेकंड"; }, 1000); let step = "1/2 गुच्छे ढूँढ रहा हूँ…";
    try {
      const o = await sample.json(FIND, { images: [await toBlob(draw(big, 1568), .92)], modelTier: "complex", cache: false, signal: C.signal });
      if (ctl !== C) return; const box4 = b => Array.isArray(b) && b.length === 4 && b.every(n => n >= -.05 && n <= 1.05) && b[2] > b[0] && b[3] > b[1] ? b.map(n => Math.max(0, Math.min(1, n))) : null;
      if (o && ["up", "left", "right"].includes(o.down)) { const r = turn(big, o.down); big = r.c; pre.src = draw(big, 1400).toDataURL("image/jpeg", .8); for (const q of o.groups || []) for (const k of ["a", "b"]) { const b = box4(q && q[k]); if (q) q[k] = b && r.f(b); } }
      const F = (o && Array.isArray(o.groups) ? o.groups : []).map(q => ({ pos: Math.max(0, Math.min(.97, +(q && q.pos) || 0)), a: box4(q && q.a), b: box4(q && q.b) })).filter(q => q.a || q.b).sort((x, y) => x.pos - y.pos).slice(0, 12);
      if (!o || !o.ok || !F.length) return start(o && o.doubt ? String(o.doubt).slice(0, 200) : "माला साफ़ नहीं दिखी, दूसरी फ़ोटो लो।");
      step = "2/2 " + F.length + " गुच्छे ज़ूम करके गिन रहा हूँ…"; for (const q of F) { q.ca = q.a && crop(q.a); q.cb = q.b && crop(q.b); }
      const sheets = []; for (let i = 0; i < F.length; i += 3) sheets.push(await toBlob(sheet3(F.slice(i, i + 3), i), .92));
      const m = await sample.json(COUNT, { images: [...sheets, await toBlob(draw(await img("refs.jpg"), 1250), .9)], modelTier: "complex", cache: false, signal: C.signal });
      if (ctl !== C) return; const looks = {}, col = { black: "k", red: "r", yellow: "y", mixed: "m" }, G = [], K = [], ch = Array.isArray(o.chid) ? o.chid : []; for (const q of m && Array.isArray(m.unknown) ? m.unknown : []) if (q) looks[String(q.code)] = String(q.looks || "").slice(0, 100);
      F.forEach((q, i) => { const r = (m && Array.isArray(m.rows) ? m.rows : []).find(x => x && +x.n === i + 1) || {}, v = clean([[q.pos, r.best || r.a || r.b]])[0]; if (!v) return; const f = x => clean([[0, x]])[0]; v.crop = [q.ca, q.cb].filter(Boolean).map(c => draw(c, 420).toDataURL("image/jpeg", .85)); const a = f(r.a), b = f(r.b); v.warn = r.sure !== true || a && b && a[1].join("") !== b[1].join(""); K.push(col[ch[i]] || "k"); G.push(v); });
      if (!G.length) return start("गुच्छे दिखे, पर मोती साफ़ नहीं दिखे। थोड़ा पास से फ़ोटो लो।"); K.push(col[ch[F.length]] || K[K.length - 1] || "k");
      edit({ ...(keep || {}), own: 0, S: null, K, chk: 1, okL: 0, z: keep ? keep.z : "", l: num(o.lines, 1, 6, 3), mm: keep ? keep.mm : 4, pen: { katori: "katori", pendal: "pendal", five: "five" }[o.pendant] || "", pw: keep && keep.pen === o.pendant ? keep.pw || 0 : 0, red: 0, tk: keep && keep.tk || "t3", x: o.crystal === true ? "hy" : "", n: keep ? keep.n : "", G, looks, doubt: String(o.doubt || "").slice(0, 200) });
    } catch (e) { if (ctl === C) start(say(e)); } finally { clearInterval(tick); }
  }

  /* 3. एनालिसिस दिखाओ, सब कुछ बदलने लायक */
  /* E.G = गुच्छे [[जगह का हिस्सा, [दाने]]]. E.S[i] = गुच्छे i से पहले की चिड़ (1 लाइन के दाने), E.S का आख़िरी = सबसे ऊपर वाली. E.K = हर हिस्से का रंग */
  const CH0 = { k: "काली", r: "लाल", y: "पीली", m: "काली+पीली" }, CH = new Proxy(CH0, { get: (o, k) => o[k] || CU.c[k] && CU.c[k].n || "" }), chs = () => [...Object.entries(CH0), ...list("c").map(([c, q]) => [c, q.n])], okz = () => E.z >= 10 && E.z <= 40;
  const skel = () => { const d = { k: "sc", z: +E.z || 24, l: E.l, mm: E.mm }; if (E.cat) for (const k of FIX) if (B[E.c][k] !== undefined) d[k] = B[E.c][k]; if (E.pen) d.pen = E.pen === "pendal" ? "pendal" : "katori"; if (E.pen === "five") d.five = [21, 47]; d.xk = E.x || ""; d.tk = E.tk || "t3"; if (E.pen && E.pw) d.pw = E.pw; delete d.x; if (E.pp && E.G.some(q => q[1].includes("p"))) d.pp = E.pp; return d; };
  const glen = (q, D) => q[1].reduce((a, x, i) => a + D.bead(CODES.includes(x) ? x : "r", q.z && q.z[i] || 0), 0);
  const topAuto = D => Math.round(((E.z - D.fix) / 2 - E.G.reduce((a, q) => a + glen(q, D), 0)) * D.di - E.S.slice(0, -1).reduce((a, x) => a + x, 0));
  function lay() { /* जगह के हिस्से से चिड़ के दाने निकालो */
    const D = dim(skel()), h = (+E.z || 24) / 2; let end = 0; E.S = E.G.map(q => { const a = Math.max(q[0] * h, end), n = Math.max(0, Math.round((a - end) * D.di)); end = end + n / D.di + glen(q, D); return n; }); E.S.push(0); E.S[E.G.length] = topAuto(D); paint();
  }
  const paint = () => { E.K = E.K || []; const f = E.K[0] || "k"; while (E.K.length < E.G.length + 1) E.K.push(E.K[E.K.length - 1] || f); E.K.length = E.G.length + 1; };
  const fitTop = () => { E.S[E.G.length] = topAuto(dim(skel())); };
  /* चिड़ जोड़ो या घटाओ: माला उतनी ही लंबी या छोटी होती है */
  function seedSet(i, n) { const D = dim(skel()); n = Math.max(0, Math.round(n) || 0); const nz = Math.round((+E.z + (n - E.S[i]) * 2 / D.di) * 100) / 100; if (nz < 10 || nz > 40) return; E.z = nz; E.S[i] = n; E.own = 1; const z = $("ez"); if (z) z.value = E.z; }
  const build = () => {
    const z = +E.z || 24, D = dim(skel()), d = { ...skel(), id: E.id, c: E.c, z, g: [] }; let a = 0;
    E.G.forEach((q, i) => { a = E.S && okz() ? a + (E.S[i] || 0) / D.di : Math.max(a, q[0] * z / 2); const ok = q[1].map((x, i) => [x, q.z && q.z[i] || 0]).filter(x => CODES.includes(x[0])), c = ok.map(x => x[0]).join(""), zs = ok.map(x => x[1]); if (c) d.g.push(zs.some(n => n) ? [Math.round(a * 100) / 100, c, zs] : [Math.round(a * 100) / 100, c]); a += glen(q, D); });
    if (E.cat && B[E.c].ring) { d.z = B[E.c].z; delete d.g; }
    if (E.n.trim()) d.n = E.n.trim().slice(0, 40); if (E.K && E.K.length && E.K.every(x => x === "r")) d.red = 1; else if (E.K && E.K.some(x => x !== "k")) d.sc = E.K.join(""); if (E.mm === 3 && E.pen === "katori") d.mini = 1; if (E.ph) d.ph = E.ph; return wear(d);
  };
  const okb = () => { const b = btn("", "s ck", () => { E.okL = E.okL ? 0 : 1; set(); live(); }), set = () => { b.textContent = E.okL ? "✓ चिड़ सही है" : "चिड़ फ़ोटो से मिलाई, सही है"; b.classList.toggle("on", !!E.okL); }; set(); return b; };
  const unk = () => E.G.reduce((a, q) => a + q[1].filter(x => !CODES.includes(x)).length, 0);
  const pic = c => { if (CU.b[c]) return dot(CU.b[c], "b"); if (c === "t" || c === "s") return el("i", "ty " + c); if (!CODES.includes(c)) return el("i", "ty q", "?"); const i = el("img"); i.src = "b-" + (c === "P" ? "P2" : c) + ".webp"; i.alt = ""; return i; };
  const seg = (o, v, f) => { const s = el("div", "seg" + (o.length > 6 || o.some(x => String(x[1]).length > 9) ? " wrap" : "")); for (const [k, n] of o) { const b = btn(n, k === v ? "on" : "", () => { s.querySelectorAll("button").forEach(z => z.classList.toggle("on", z === b)); f(k); live(); }); s.append(b); } return s; };
  const sec = (t, ...a) => { const d = el("div", "card"); d.append(el("h3", 0, t), ...a); return d; };
  const isRing = () => !!(E.cat && B[E.c].ring);
  function live() {
    if (isRing()) { pv(); $("fr").textContent = "फ़ोटो और नाम बदल सकते हो"; $("fs").disabled = false; return; }
    const d = build(), r = rate(d), n = {}, u = unk(); for (const [, g, zs] of d.g) for (const [i, x] of [...g].entries()) { const k = x + (zs && zs[i] ? zs[i] : ""); n[k] = (n[k] || 0) + 2; }
    const R = $("an"); if (R) { R.textContent = ""; const row = (a, b, w) => { const e = el("div", "ro" + (w ? " wr" : "")); e.append(el("span", 0, a), el("b", 0, b)); R.append(e); }; for (const c of CODES) for (const k of Object.keys(n).filter(k => k[0] === c).sort()) row(NAME[c] + (k.length > 1 ? " " + k.slice(1) + " mm" : ""), n[k] + " मोती"); if (u) row("पहचान बाकी (?)", u * 2 + " मोती", 1); if (okz()) { for (const k of new Set(E.K)) { const m = E.S.reduce((a, x, i) => a + (E.K[i] === k ? Math.max(0, x) : 0), 0); if (m) row(CH[k] + " चिड़, 1 लाइन, एक तरफ़", m + " दाने"); } row(r.kind, r.dane); } }
    pv(); const left = E.chk ? E.G.filter(q => !q.ok).length + (E.okL ? 0 : 1) : 0; const ok = okz(), over = ok && E.S[E.G.length] < 0; $("fr").textContent = over ? "मोती ज़्यादा हैं, साइज़ बढ़ाओ" : !ok ? "पहले साइज़ डालो (10 से 40 इंच)" : u ? "पीले ? वाले मोती चुनो" : left ? "मिलाना बाकी: " + left : r.text; $("fs").disabled = !ok || over || !!u || !!left || !d.g.length;
  }
  // ऊपर रुकी हुई 3D में अभी का बदलाव तुरंत दिखे
  const pv = () => { const R = isRing(), d = R ? { ...B[E.c] } : build(); pin(d, E.c || "new", { src: E.psrc, pos: E.th0, same: 1, c: E.c, open: R ? () => open3(d, E.c) : () => big3($("v3")), photo: 1 }); };
  const sheet = c => { const P = $("pk1"); P.textContent = ""; P.append(c); P.hidden = false; P.onclick = e => { if (e.target === P) P.hidden = true; }; };
  function seedSheet(i) {
    const c = el("div"), P = $("pk1"), top = i === E.G.length, n = el("input"), inch = el("p", "mu ct"), up = () => { n.value = E.S[i]; inch.textContent = "एक तरफ़ की 1 लाइन के दाने। माला अब " + E.z + " इंच"; groups(); live(); };
    c.append(el("p", 0, top ? "सबसे ऊपर की चिड़, पेच तक" : i ? "गुच्छा " + i + " और " + (i + 1) + " के बीच की चिड़" : "गुच्छा 1 से नीचे की चिड़")); n.id = "sn1"; n.inputMode = "numeric"; n.setAttribute("aria-label", "चिड़ के दाने"); n.oninput = () => { const v = parseInt(n.value, 10); if (v >= 0) { seedSet(i, v); inch.textContent = "एक तरफ़ की 1 लाइन के दाने। माला अब " + E.z + " इंच"; groups(); live(); } };
    const st = el("div", "stp1"); for (const k of [-10, -1]) st.append(btn(String(k).replace("-", "− "), "s", () => { seedSet(i, E.S[i] + k); up(); })); st.append(n); for (const k of [1, 10]) st.append(btn("+ " + k, "s", () => { seedSet(i, E.S[i] + k); up(); }));
    const cs = el("div", "seg" + (list("c").length ? " wrap" : "")); for (const [k] of chs()) { const b = btn(CH[k], E.K[i] === k ? "on" : "", () => { E.K[i] = k; cs.querySelectorAll("button").forEach(z => z.classList.toggle("on", z === b)); groups(); live(); }); cs.append(b); } if (form) cs.append(btn("+ नया रंग", "", () => form("c", "", c => { if (c) E.K[i] = c; groups(); live(); seedSheet(i); })));
    const f = el("div", "pf"); f.append(btn("यहाँ नया गुच्छा जोड़ो", "s", () => { P.hidden = true; addAt(i); }), btn("ये चिड़ हटाओ", "s", () => { seedSet(i, 0); P.hidden = true; groups(); live(); }), btn("हो गया", "s", () => { P.hidden = true; })); c.append(st, inch, cs, f); sheet(c); up();
  }
  // गिनती पर दबाकर सीधा नंबर लिखो. लिखते समय पूरी लिस्ट दोबारा नहीं बनती, ताकि कीबोर्ड बंद न हो
  function cnt(i, name) {
    const n = el("input", "cn"); n.inputMode = "numeric"; n.value = E.S[i]; n.dataset.i = i; n.setAttribute("aria-label", name + ", दाने लिखो"); n.onfocus = () => setTimeout(() => n.select(), 0);
    n.oninput = () => { const v = parseInt(n.value.replace(/[०-९]/g, d => d.charCodeAt(0) - 2406), 10), m = $("cnm"); if (!(v >= 0)) return; seedSet(i, v); const ok = E.S[i] === v; m.className = ok ? "mu" : "er"; m.textContent = ok ? "माला अब " + E.z + " इंच" : "इतने दाने से माला 10 से 40 इंच के बाहर जाती है"; if (!ok) return; paint(); fitTop(); $("cs").querySelectorAll(".cn").forEach(x => { if (x !== n) x.value = E.S[x.dataset.i]; }); live(); };
    n.onblur = () => { if (E && E.S && n.isConnected) n.value = E.S[i]; }; n.onkeydown = e => { if (e.key === "Enter") n.blur(); }; return n;
  }
  function groups() {
    const w = $("gs"); w.textContent = ""; const ok = okz(); if (ok && (E.own || !E.G.length)) { if (!E.S || E.S.length !== E.G.length + 1) E.S = Array(E.G.length + 1).fill(0); paint(); fitTop(); } else if (ok) lay();
    const cw = $("cs"); cw.textContent = ""; if (!ok) cw.append(el("p", "mu", "पहले ऊपर साइज़ डालो, फिर चिड़ जोड़-घटा सकोगे।"));
    const nG = E.G.length, wh = i => i === nG ? "सबसे ऊपर, पेच तक" : i ? "गुच्छा " + i + " और " + (i + 1) + " के बीच" : "गुच्छा 1 से नीचे";
    if (ok) for (let i = 0; i <= nG; i++) { const r = el("div", "cr"), k = E.K[i] || "k", b = btn("", "sd " + k, () => seedSheet(i)), t = el("b", 0, wh(i)), st = (n, x) => { const z = btn(x, "s", () => { seedSet(i, E.S[i] + n); groups(); live(); }); z.setAttribute("aria-label", wh(i) + (n > 0 ? ", एक दाना जोड़ो" : ", एक दाना घटाओ")); return z; }; t.append(el("small", 0, CH[k] + " चिड़")); { const sw = el("i"); if (CU.c[k]) sw.style.background = CU.c[k].hex; b.append(sw, t); } r.append(b, st(-1, "−"), cnt(i, wh(i)), st(1, "+")); cw.append(r); }
    if (ok) { const m = el("p", "mu"); m.id = "cnm"; m.setAttribute("aria-live", "polite"); cw.append(m, el("p", "mu", "ये एक तरफ़ की 1 लाइन के दाने हैं। गिनती पर दबाओ: सीधा नंबर लिखो। नाम पर दबाओ: रंग बदलो या बीच में नया गुच्छा जोड़ो।")); }
    $("pps").hidden = !E.G.some(q => q[1].includes("p"));
    E.G.forEach((q, gi) => {
      const h = el("div", "gh"), p = el("div", "gb2");
      h.append(el("b", 0, "गुच्छा " + (gi + 1)), btn("कॉपी करो", "x cp", () => copy(gi)), btn("हटाओ", "x", () => { drop(gi); groups(); live(); }));
      if (E.chk) { h.children[0].textContent += q.ok ? " ✓" : ""; if (q.crop && q.crop.length) { const r = el("div", "crs"); for (const u of q.crop) { const im = el("img"); im.src = u; im.alt = "फ़ोटो में गुच्छा " + (gi + 1); im.onclick = () => im.classList.toggle("bigc"); r.append(im); } w.append(h, r); } if (q.warn && !q.ok) w.append(el("p", "wr", "यहाँ AI को पक्का नहीं है, ध्यान से मिलाओ")); }
      q[1].forEach((c, i) => { const b = btn("", "mb" + (CODES.includes(c) ? "" : " un"), () => { if (b.dataset.h) { delete b.dataset.h; return; } picker(gi, i); }); b.append(pic(c)); b.setAttribute("aria-label", NAME[c] || "पहचान बाकी"); const m = q.z && q.z[i]; if (m) { b.append(el("u", 0, m)); b.setAttribute("aria-label", (NAME[c] || "मोती") + ", " + m + " mm"); } hold(b, () => sizer(gi, i)); p.append(b); });
      const add = btn("+", "mb ad", () => picker(gi, -1)); add.setAttribute("aria-label", "मोती या चिड़ जोड़ो"); p.append(add); if (!h.isConnected) w.append(h); w.append(p); if (E.chk) { const k = btn(q.ok ? "✓ सही है" : "फ़ोटो से मिलाया, सही है", "s ck" + (q.ok ? " on" : ""), () => { q.ok = q.ok ? 0 : 1; groups(); live(); if (q.ok) { const n = document.querySelector("#sb .ck:not(.on)"); if (n) n.scrollIntoView({ block: "center", behavior: "smooth" }); } }); k.setAttribute("aria-pressed", !!q.ok); w.append(k); }
    });
    w.append(btn("+ नया गुच्छा", "s", () => { need(() => { const n = E.G.length, k = Math.min(20, Math.max(0, E.S[n])); E.G.push([0, ["t"]]); E.S.splice(n, 0, k); E.K.splice(n, 0, E.K[n] || "k"); E.own = 1; fitTop(); }); groups(); live(); }));
  }
  const need = f => { if (!okz()) { $("ez").focus(); return; } if (!E.own && E.G.length) lay(); if (!E.S) { E.S = [0]; paint(); fitTop(); } f(); };
  const addAt = i => { need(() => { const n = Math.max(0, E.S[i]), a = Math.floor(n / 2); E.own = 1; E.G.splice(i, 0, [0, ["t"]]); E.S.splice(i, 1, a, n - a); E.K.splice(i, 0, E.K[i] || "k"); fitTop(); }); groups(); live(); picker(i, -1); };
  /* गुच्छा कॉपी: नई जगह जोड़ो, या किसी दूसरे गुच्छे को इसी जैसा बना दो */
  function copy(gi) {
    if (!okz()) { $("ez").focus(); return; } if (!E.own) { lay(); E.own = 1; }
    const P = $("pk1"), src = E.G[gi], c = el("div"), pv1 = el("div", "gb2"), msg = el("p", "mu"), done = (t, i) => { P.hidden = true; groups(); live(); const h = $("gs").querySelectorAll(".gh")[i]; if (h) { h.scrollIntoView({ block: "center", behavior: "smooth" }); h.classList.add("nw"); } };
    const twin = () => { const q = [0, [...src[1]]]; if (src.z) q.z = [...src.z]; return q; };
    /* i = चिड़ का वो हिस्सा जिसमें नया गुच्छा आएगा */
    const put = i => { const n = E.G.length, big = Math.max(0, E.S[i]), D = dim(skel()), own = Math.ceil(glen(src, D) * D.di); if (Math.max(0, E.S[n]) < own) { msg.className = "er"; msg.textContent = "ऊपर इतनी जगह नहीं बची। पहले साइज़ बढ़ाओ या चिड़ के दाने कम करो।"; return; } const gap = n > 1 ? E.S[Math.max(1, gi)] : 20, a = i === n ? Math.min(big, Math.max(0, gap)) : Math.floor(big / 2); E.G.splice(i, 0, twin()); E.S.splice(i, 1, a, big - a); E.K.splice(i, 0, E.K[i] || "k"); fitTop(); if (E.S[n + 1] < 0) { let k = n; while (E.S[n + 1] < 0 && k >= 0) { const t = Math.min(Math.max(0, E.S[k]), -E.S[n + 1]); E.S[k] -= t; fitTop(); k--; } } done("", i); };
    const same = L => { for (const j of L) { const q = E.G[j]; q[1] = [...src[1]]; if (src.z) q.z = [...src.z]; else delete q.z; q.ok = 0; } fitTop(); done("", L[0]); };
    src[1].forEach((x, i) => { const m = el("span", "mb"); m.append(pic(x)); const z = src.z && src.z[i]; if (z) m.append(el("u", 0, z)); pv1.append(m); });
    const n = E.G.length, A = el("div", "cpl"); A.append(btn("सबसे ऊपर नया गुच्छा", "p", () => put(n))); for (let i = n - 1; i >= 0; i--) A.append(btn(i ? "गुच्छा " + i + " और " + (i + 1) + " के बीच" : "सबसे नीचे, गुच्छा 1 से पहले", "s", () => put(i)));
    c.append(el("p", 0, "गुच्छा " + (gi + 1) + " की कॉपी कहाँ लगाऊँ?"), pv1, msg, A);
    if (n > 1) { const B = el("div", "cpl"); B.append(btn("बाकी सारे गुच्छे", "s", () => same(E.G.map((_, j) => j).filter(j => j !== gi)))); E.G.forEach((_, j) => { if (j !== gi) B.append(btn("गुच्छा " + (j + 1), "s", () => same([j]))); }); c.append(el("label", 0, "या किसी गुच्छे को इसी जैसा बना दो"), B); }
    c.append(btn("रहने दो", "s wd", () => { P.hidden = true; })); sheet(c);
  }
  const drop = gi => { if (okz()) { if (!E.own) lay(); E.S[gi] += E.S[gi + 1]; E.S.splice(gi + 1, 1); E.K.splice(gi, 1); E.own = 1; } E.G.splice(gi, 1); };
  /* मोती को दबाकर रखो: साइज़ बदलो */
  function hold(b, f) { let t = 0, x = 0, y = 0, d0 = 0; const off = () => { clearTimeout(t); t = 0; b.classList.remove("hd1"); }; b.addEventListener("pointerdown", e => { delete b.dataset.h; d0 = e.timeStamp; x = e.clientX; y = e.clientY; b.classList.add("hd1"); t = setTimeout(() => { off(); b.dataset.h = 1; if (navigator.vibrate) navigator.vibrate(15); f(); }, 450); }); b.addEventListener("pointerup", e => { const w = t && e.timeStamp - d0 >= 430; off(); if (w) { b.dataset.h = 1; f(); } }); for (const k of ["pointercancel", "pointerleave"]) b.addEventListener(k, off); b.addEventListener("pointermove", e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 9) off(); }); b.addEventListener("contextmenu", e => e.preventDefault()); }
  const mmB = c => CU.b[c] ? CU.b[c].mm : c === "t" || c === "s" ? { t0: 1, t1: 1, t2: 2 }[E.tk] || 3 : c === "p" ? E.pp[0] : c === "P" ? 8 : E.mm;
  function sizer(gi, i) {
    const q = E.G[gi], c0 = q[1][i], P = $("pk1"), c = el("div"), now = () => q.z && q.z[i] || mmB(c0); let sc = 0;
    const put = v => { const one = (x, j) => { x.z = x.z || []; for (let k = 0; k < x[1].length; k++) x.z[k] = x.z[k] || 0; x.z[j] = v === mmB(c0) ? 0 : v; x.ok = 0; }; if (sc === 0) one(q, i); else for (const x of E.G) x[1].forEach((k, j) => { if (k === c0 && (sc === 2 || j === i)) one(x, j); }); groups(); live(); show(); };
    const row = el("div", "szs"), n = el("input"), show = () => { row.querySelectorAll("button").forEach(b => b.classList.toggle("on", +b.dataset.v === now())); if (document.activeElement !== n) n.value = now(); };
    c.append(el("p", 0, (NAME[c0] || "मोती") + ": कितने mm का?")); for (const v of [2, 3, 4, 5, 6, 8, 10, 12]) { const b = btn(v + " mm", "s", () => put(v)); b.dataset.v = v; row.append(b); }
    n.id = "szn"; n.inputMode = "decimal"; n.oninput = () => { const v = parseFloat(n.value); if (v >= 1 && v <= 25) put(v); }; const l = el("label", 0, "कोई और साइज़ (mm)"); l.htmlFor = "szn";
    const s = el("div", "seg"); [["सिर्फ़ ये मोती", 0], ["हर गुच्छे में इसी जगह", 1], ["ऐसे सारे मोती", 2]].forEach(([t, k]) => { const b = btn(t, k === sc ? "on" : "", () => { const v = now(); sc = k; s.querySelectorAll("button").forEach(z => z.classList.toggle("on", z === b)); if (q.z && q.z[i]) put(v); }); s.append(b); });
    const f = el("div", "pf"); f.append(btn("हो गया", "s", () => { P.hidden = true; })); c.append(el("label", 0, "किस पर लगाना है"), s, row, l, n, c0 === "o" || c0 === "p" || c0 === "P" || c0 === "L" ? el("p", "mu", "ये चौड़ाई है, लंबाई उसी हिसाब से बढ़ेगी।") : "", f); sheet(c); show();
  }
  function picker(gi, i) {
    const g = E.G[gi][1], un = () => { E.G[gi] && (E.G[gi].ok = 0); }, cur = i < 0 ? "" : g[i], P = $("pk1"), shut = () => { P.hidden = true; }, c = el("div"), t = el("div", "bs");
    c.append(el("p", 0, i < 0 ? "क्या जोड़ना है?" : CODES.includes(cur) ? NAME[cur] + ": क्या बदलना है?" : "ये मोती कौन सा है? " + (E.looks && E.looks[cur] || "")));
    const put = k => { un(); if (i < 0) g.push(k); else if (CODES.includes(cur)) g[i] = k; else for (const q of E.G) q[1].forEach((x, j) => { if (x === cur) q[1][j] = k; }); shut(); groups(); live(); }; for (const k of CODES.filter(k => vis(k) || k === cur)) { const b = btn("", "bd" + (k === cur ? " on" : ""), () => put(k)); b.append(pic(k), el("span", 0, NAME[k])); t.append(b); }
    if (form) { const b = btn("", "bd", () => form("b", "", k => k ? put(k) : picker(gi, i))); b.append(el("i", "ty pl", "+"), el("span", 0, "नया मोती")); t.append(b); } c.append(t); const f = el("div", "pf"); if (i >= 0) f.append(btn("साइज़ बदलो", "s", () => sizer(gi, i)), btn("ये मोती हटाओ", "s", () => { un(); g.splice(i, 1); if (E.G[gi].z) E.G[gi].z.splice(i, 1); if (!g.length) drop(gi); shut(); groups(); live(); }), btn("ऐसा एक और", "s", () => { un(); g.splice(i, 0, cur); if (E.G[gi].z) E.G[gi].z.splice(i, 0, E.G[gi].z[i] || 0); shut(); groups(); live(); })); f.append(btn("बंद करो", "s", shut)); c.append(f); sheet(c);
  }
  // जो अभी बदला है वही बड़े 3D में, बिना सेव किए
  function big3(from) { const d = build(); const rows = [...$("an").querySelectorAll(".ro")].map(r => r.children[0].textContent + " " + r.children[1].textContent.replace(" मोती", "")); open3(d, E.c || "नई माला", rows.join("  ·  "), from); }
  function edit(o) {
    E = o; if (!E.K) E.K = E.red ? Array(E.G.length + 1).fill("r") : []; $("sc").hidden = false; $("sf").hidden = false; head(E.c ? E.c + " सुधारो" : "एनालिसिस"); const A = [];
    const src = big ? draw(big, 1800).toDataURL("image/jpeg", .85) : E.src || ""; const psrc = src;
    const pr = el("div", "pf"), sw = (t, cap) => { const l = el("label", "fb", t), i = el("input"); i.type = "file"; i.accept = "image/*"; if (cap) i.setAttribute("capture", "environment"); i.onchange = async () => { const f = i.files[0]; if (!f) return; const u = URL.createObjectURL(f); try { big = draw(await img(u), 4000); E.np = 1; E.doubt = ""; edit(E); } catch (e) { E.doubt = "यह फ़ोटो नहीं खुली, दूसरी लो।"; edit(E); } URL.revokeObjectURL(u); }; l.append(i); return l; };
    pr.append(sw("नई फ़ोटो खींचो", 1), sw(src ? "गैलरी से बदलो" : "गैलरी से लगाओ", 0)); A.push(pr);
    if (src && !isRing()) A.push(btn("इस फ़ोटो से मोती दोबारा गिनो", "s", async () => { const K = E; if (!big) try { big = draw(await img(E.src), 4000); } catch (e) { E.doubt = "फ़ोटो नहीं खुली, गैलरी से दोबारा लगाओ।"; return edit(E); } analyse(K); }));
    if (E.doubt) A.push(el("p", "er", E.doubt));
    E.psrc = psrc;
    const z = el("input"); z.id = "ez"; z.inputMode = "decimal"; z.placeholder = "जैसे 24"; z.value = E.z; z.oninput = () => { E.z = parseFloat(z.value.replace(/[०-९]/g, d => d.charCodeAt(0) - 2406)) || ""; groups(); live(); };
    const nm = el("input"); nm.id = "en"; nm.value = E.n; nm.maxLength = 40; nm.placeholder = "चाहो तो नाम लिखो"; nm.oninput = () => { E.n = nm.value; };
    const pwb = el("div"), pwi = el("input"), pwn = () => natPw({ pen: E.pen === "pendal" ? "pendal" : "katori", five: E.pen === "five", mini: E.mm === 3 && E.pen === "katori", pw: E.pw }), setPw = v => { if (!(v >= 8 && v <= 90)) return; E.pw = Math.round(v * 10) / 10; groups(); live(); }, pws = () => { pwb.hidden = !E.pen; pwi.value = pwn(); };
    { const l = el("label", 0, "पेंडल की चौड़ाई (mm)"), r = el("div", "stp1"), st = n => btn((n > 0 ? "+ " : "− ") + Math.abs(n), "s", () => { setPw(Math.max(8, Math.min(90, pwn() + n))); pws(); }); pwi.id = "epw"; l.htmlFor = "epw"; pwi.inputMode = "decimal"; pwi.oninput = () => setPw(parseFloat(pwi.value.replace(/[०-९]/g, d => d.charCodeAt(0) - 2406))); r.append(st(-5), st(-1), pwi, st(1), st(5)); pwb.append(l, r); pws(); }
    const an = el("div"); an.id = "an"; const gs = el("div"), cs = el("div"), pps = el("div"); gs.id = "gs"; cs.id = "cs"; pps.id = "pps"; E.pp = E.pp || [4, 8]; const pw = ["चौड़ाई (mm)", "लंबाई (mm)"].map((t, k) => { const d = el("div"), n = el("input"), l = el("label", 0, "पाइप की " + t); n.id = "pp" + k; l.htmlFor = n.id; n.inputMode = "decimal"; n.value = E.pp[k]; n.oninput = () => { const v = parseFloat(n.value); if (v >= 2 && v <= 30) { E.pp = E.pp.map((x, j) => j === k ? v : x); groups(); live(); } }; d.append(l, n); return d; }); pps.className = "two"; pps.append(...pw); const lb = (t, f) => { const l = el("label", 0, t); if (f) l.htmlFor = f; return l; };
    if (isRing()) A.push(sec("नाम", nm)); else A.push(sec("साइज़, पेच से पेच (इंच)", z), sec("माला में क्या लगा है, दोनों तरफ़ मिलाकर", an), sec(E.chk ? "मोती, फ़ोटो से मिलाओ" : "मोती", el("p", "mu", "एक तरफ़ के, नीचे से ऊपर। दबाओ: मोती बदलो या हटाओ। दबाकर रखो: साइज़ (mm) बदलो। + से जोड़ो। दूसरी तरफ़ वैसी ही बनती है।"), gs, lb("टायर किसका है"), seg([["t0", "हाइड्रो 0"], ["t1", "1 mm"], ["t2", "2 mm"], ["t3", "3 mm"]], E.tk || "t3", v => { E.tk = v; groups(); }), lb("गोल और ओवल मोती कितने mm के"), seg([2, 3, 4, 5, 6, 8].map(n => [n, String(n)]), E.mm, v => { E.mm = v; groups(); }), pps), sec("पेंडल", lb("नीचे क्या लगा है"), seg([["pendal", "पेंडल"], ["katori", "कटोरी"], ["five", "5 कटोरी"], ["", "कुछ नहीं"]], E.pen, v => { E.pen = v; E.pw = 0; pws(); groups(); }), pwb),
      sec("चिड़", lb("कितनी लाइन, एक तरफ़ की"), seg([1, 2, 3, 4, 5, 6].map(n => [n, String(n)]), E.l, v => { E.l = v; }), lb("पूरी चिड़ का रंग"), seg(chs(), E.K && E.K.every(x => x === E.K[0]) ? E.K[0] || "k" : E.K && E.K.length ? "" : "k", v => { E.K = Array(E.G.length + 1).fill(v); groups(); }), lb("किसकी है"), seg([["", "चिड़"], ["hy", "हाइड्रो 0"], ["c1", "1 mm"], ["c2", "2 mm"], ["ch", "चालू"], ...list("x").map(([c, q]) => [c, q.n])], E.x || "", v => { E.x = v; groups(); }), lb("हर हिस्से में कितने दाने"), cs, ...(E.chk ? [okb()] : [])),
      sec("नाम", nm));
    if (sample && !isRing()) {
      const t = el("textarea"), st = el("p", "mu"); t.id = "et"; t.rows = 2; t.placeholder = "जैसे: दूसरे गुच्छे में एक टायर कम करो"; t.setAttribute("aria-label", "बोलकर सुधारो");
      const go = btn("सुधार दो", "s", async () => {
        const q = t.value.trim(); if (!q) return t.focus(); go.disabled = true; st.textContent = "AI सुधार रहा है…"; const C = ctl = new AbortController(), W = E;
        try {
          const cur = { sizes: E.G.map(x => x[1].map((_, i) => x.z && x.z[i] || 0)), inch: E.z || 24, lines: E.l, mm: E.mm, chid: E.K.length && E.K.every(x => x === "r") ? "red" : "black", crystal: !!E.x && E.x !== "ch" && !CU.x[E.x], pendant: E.pen || "none", groups: (() => { if (!okz()) return E.G.map(x => [Math.round(x[0] * 1000) / 1000, x[1].join("")]); const D = dim(skel()); let a = 0; return E.G.map((x, i) => { a += E.S[i] / D.di; const r = [Math.round(a / (E.z / 2) * 1000) / 1000, x[1].join("")]; a += glen(x, D); return r; }); })() };
          const r = await sample.json(`${RULE}\n\ninch = पेच से पेच पूरी लंबाई। lines = एक तरफ़ की लाइन, 1-6। mm 2 से 8। pendant: katori, pendal, five, none। sizes = हर गुच्छे के हर दाने का अपना mm, groups जैसे ही क्रम और गिनती में; 0 = आम साइज़ (mm, टायर का 3)। 1, 2, 3 = अभी पहचाने नहीं गए मोती।${list("b").length ? " दुकानदार के अपने जोड़े मोती, इनके अक्षर भी चलते हैं: " + JSON.stringify(Object.fromEntries(list("b").map(([c, q]) => [c, q.n]))) : ""}\nअभी की माला: ${JSON.stringify(cur)}\nदुकानदार ने कहा (आवाज़ से लिखा, शब्द गलत सुने हो सकते हैं): ${JSON.stringify(q)}\nसिर्फ़ वही बदलो जो कहा। सिर्फ़ JSON दो, ऊपर वाली शक्ल में, साथ में "note":"क्या बदला, छोटा हिंदी वाक्य", और समझ न आए तो "ask":"छोटा सवाल"।`, { modelTier: "default", cache: false, signal: C.signal });
          if (ctl !== C || E !== W) return; if (r.ask) { st.textContent = String(r.ask).slice(0, 160); return; } const G = clean((Array.isArray(r.groups) ? r.groups : []).map((x, i) => Array.isArray(x) ? [x[0], x[1], Array.isArray(r.sizes) ? r.sizes[i] : null] : x)); if (!G.length) throw 0;
          edit({ ...E, G, own: 0, S: null, K: E.K.length === G.length + 1 && r.chid !== "red" ? E.K : Array(G.length + 1).fill(r.chid === "red" ? "r" : E.K[0] === "y" ? "y" : "k"), z: r.inch === Math.round(E.z) ? E.z : E.z || r.inch !== 24 ? num(r.inch, 10, 40, E.z) : "", l: num(r.lines, 1, 6, E.l), mm: num(r.mm, 2, 8, E.mm), red: r.chid === "red" ? 1 : 0, x: r.crystal === true ? E.x || "hy" : E.x === "ch" || CU.x[E.x] ? E.x : "", pen: ["katori", "pendal", "five"].includes(r.pendant) ? r.pendant : "", pw: r.pendant === E.pen ? E.pw : 0, doubt: "बदल दिया: " + String(r.note || "").slice(0, 160) });
        } catch (e) { if (ctl === C) st.textContent = say(e); } finally { go.disabled = false; }
      }); A.push(sec("बोलकर या लिखकर सुधारो", t, st, go));
    }
    if (E.cat && O[E.c]) { const c = E.c, rs = btn("मेरे बदलाव हटाओ, पहले जैसा करो", "s rd", () => { if (rs.dataset.y) { delete O[c]; localO(); if (db) db.doc("edit/" + c).delete().catch(() => { }); close(); choose(B[c]); } else { rs.dataset.y = 1; rs.textContent = "पक्का? फिर दबाओ"; } }); A.push(rs); }
    if (E.c && !E.cat) { const rm = btn("ये स्कैन हटाओ", "s rd", () => { if (rm.dataset.y) { const id = E.id; L = L.filter(x => x.id !== id); local(); if (db) db.doc("scan/" + id).delete().catch(() => { }); close(); choose(null); } else { rm.dataset.y = 1; rm.textContent = "पक्का हटाना है? फिर दबाओ"; } }); A.push(rm); }
    box(...A); if (!isRing()) groups(); live();
  }
  async function save() {
    const b = $("fs"), W = E, d = build(); b.disabled = true; b.textContent = "सेव हो रहा है…";
    let miss = ""; if (E.cat) { delete d.id; } else d.id = E.id || "s" + Date.now().toString(36); d.c = E.c || "S-" + String(Math.max(0, ...L.map(x => +x.c.slice(2) || 0)) + 1).padStart(2, "0"); d.ts = E.ts || Date.now();
    if (!isRing()) try { d.th = await thumb(d); } catch (e) { }
    if (big && (!d.ph || W.np)) try { if (!assets) throw 0; const r = await Promise.race([assets.upload(await toBlob(draw(big, 1100), .82)), new Promise((_, n) => setTimeout(n, 15000))]); d.ph = r.id; } catch (e) { miss = "नई फ़ोटो सेव नहीं हुई, बाकी बदलाव सेव हैं। थोड़ी देर बाद फ़ोटो फिर से लगाओ।"; }
    b.textContent = "सेव करो"; if (E !== W) return;
    if (W.cat) { O[d.c] = d; let ok = localO(); if (db) try { await db.doc("edit/" + d.c).set(pack(d)); ok = true; } catch (e) { } close(); return choose(view(B[d.c]), miss || (ok ? "" : "फ़ोन में जगह कम है, बदलाव पेज बंद करने पर चला जाएगा")); }
    const i = L.findIndex(x => x.id === d.id); if (i < 0) L.unshift(d); else L[i] = d; const kept = local(); let saved = kept;
    if (db) try { await db.doc("scan/" + d.id).set(pack(d)); saved = true; } catch (e) { }
    close(); choose(d, miss ? miss : saved ? "" : "फ़ोन में जगह कम है, ये स्कैन पेज बंद करने पर चला जाएगा");
  }
  const close = () => { if (ctl) ctl.abort(); ctl = null; E = null; big = null; $("sc").hidden = true; $("pk1").hidden = true; release(); };
  $("fs").onclick = save; $("sx").onclick = close;
  stuff(redraw);
  return { list: () => L, thumb, start, picks, manual, view, fix: (d, src) => { big = null; edit({ cat: !!B[d.c], src, id: d.id, c: d.c, ts: d.ts, ph: d.ph, th0: d.th || (B[d.c] ? "r/" + d.c + ".webp" : ""), K: d.sc ? [...d.sc] : null, pp: d.pp || (B[d.c] ? [6, 12] : [4, 8]), z: d.z, l: d.l, mm: d.mm || 4, pen: d.five ? "five" : d.pen || "", red: d.red ? 1 : 0, tk: d.tk || "t3", pw: d.pw || 0, x: d.xk !== undefined ? d.xk : d.chalu ? "ch" : d.x ? (d.h || "").includes("2 mm") ? "c2" : "hy" : "", n: d.n || "", G: (d.g || []).map(q => wz([Math.min(.97, q[0] / (d.z / 2)), [...q[1].replace(/C/g, "c")]], q[2])) }); } };
}
