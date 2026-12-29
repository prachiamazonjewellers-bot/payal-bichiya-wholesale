/* मेन्यू के फ़ॉर्म: नया मोती, नई चिड़, नया रंग, और जोड़ी हुई चीज़ों की लिस्ट */
import { readBead } from "./bead.js";
import { CU, SHAPE, list, keep, drop, dot, ar } from "./stuff.js";
const COL = [["सोना", ""], ["चाँदी", "#c3c9d2"], ["काला", "#111013"], ["लाल", "#b01020"], ["मैरून", "#6d1024"], ["गुलाबी", "#e8739a"], ["हरा", "#0b7a43"], ["फ़िरोज़ी", "#12a3a8"], ["नीला", "#1c4fc4"], ["बैंगनी", "#6a3aa8"], ["नारंगी", "#e8701a"], ["पीला", "#e3b21c"], ["सफ़ेद", "#f5f1e8"]];
const no = v => { const x = parseFloat(String(v).replace(/[०-९]/g, d => d.charCodeAt(0) - 2406)); return x > 0 ? x : 0; };
export function setupAdd({ $, thumb, use }) {
  const P = $("pk1"), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, btn = (x, c, f) => { const b = el("button", c, x); b.type = "button"; b.onclick = f; return b; };
  const sheet = (...a) => { const d = el("div"); d.append(...a); P.textContent = ""; P.append(d); P.hidden = false; P.onclick = null; d.scrollTop = 0; }, shut = () => { P.hidden = true; };
  const field = (id, t, v, ph, dec) => { const w = el("div"), l = el("label", 0, t), i = el("input"); i.id = id; l.htmlFor = id; i.value = v || ""; i.placeholder = ph || ""; if (dec) i.inputMode = "decimal"; else i.maxLength = 24; w.append(l, i); return [w, i]; };
  const seg = (o, v, f) => { const s = el("div", "seg wrap"); for (const [k, n] of o) { const b = btn(n, k === v ? "on" : "", () => { s.querySelectorAll("button").forEach(z => z.classList.toggle("on", z === b)); f(k); }); s.append(b); } return s; };
  const WHAT = { b: "मोती", x: "चिड़", c: "रंग" };
  /* k = b / x / c. code हो तो बदलना है. done(code) = जुड़ने के बाद */
  function form(k, code, done, got) {
    const q = got ? { ...got.q } : code ? { ...CU[k][code] } : k === "b" ? { sh: "B", hex: "", mm: 4, fin: "shine", kg: 0 } : k === "x" ? { hex: "#6d1024", mm: 1, fin: "matte" } : { hex: "#0b7a43" };
    const msg = el("p", "er"), pic = el("img", "adp"); msg.hidden = true; msg.setAttribute("role", "alert"); pic.alt = "3D में ऐसा दिखेगा"; let t = 0, seq = 0;
    const show = () => { clearTimeout(t); t = setTimeout(async () => { const n = ++seq, o = { ...q, mm: q.mm || 4 }, d = { k: "sc", z: 24, l: 3, mm: 4, g: [[.55, "ror"]] }; if (k === "b") { d.g = [[.12, "AtAtA"]]; d.cu = { b: { A: o } }; } else if (k === "x") { d.xk = "u1"; d.cu = { x: { u1: o } }; } else { d.sc = "AA"; d.cu = { c: { A: o } }; } try { const u = await thumb(d); if (n === seq && pic.isConnected) { pic.src = u; } } catch (e) { pic.hidden = true; } }, 250); };
    const [nw, ni] = field("adn", WHAT[k] + " का नाम", q.n, k === "b" ? "जैसे लाल गोल 4 mm" : k === "x" ? "जैसे मैरून क्रिस्टल चिड़" : "जैसे हरा"); ni.oninput = () => { q.n = ni.value; };
    const colw = el("div"); let upd = () => { }; const A = [el("p", 0, (code ? WHAT[k] + " बदलो" : k === "x" ? "नई चिड़ जोड़ो" : k === "b" ? "नया मोती जोड़ो" : "नया रंग जोड़ो")), pic];
    if (got) { const c = el("div", "bsn"), i = el("img"); i.src = got.crop; i.alt = "तुम्हारी फ़ोटो से कटा मोती"; c.append(i, el("span", 0, "ये फ़ोटो से कटा मोती है। ऊपर उसी की 3D है।"), btn("दूसरी फ़ोटो", "s", () => scan(done))); A.push(c); if (got.note) A.push(el("p", "wr", got.note)); }
    else if (k === "b" && !code) A.push(btn("मोती की फ़ोटो से खुद भरो", "s wd", () => scan(done)));
    A.push(nw);
    if (k === "b") { const s = el("div", "bs"); for (const [c, n] of [...(q.sh === "F" ? [["F", "फ़ोटो जैसा"]] : []), ...Object.entries(SHAPE)]) { const b = btn("", "bd" + (q.sh === c ? " on" : ""), () => { q.sh = c; s.querySelectorAll(".bd").forEach(z => z.classList.toggle("on", z === b)); upd(); show(); }); if (c === "F") b.append(dot({ ...q, sh: "F" }, "b")); else if ("BOX".includes(c)) b.append(dot({ sh: c, hex: c === "X" ? "#111013" : "#e2ae45", fin: "shine" }, "b")); else { const i = el("img"); i.src = "b-" + c + ".webp"; i.alt = ""; b.append(i); } b.append(el("span", 0, n + (got && got.near === c ? " (मिलता)" : ""))); s.append(b); } A.push(el("label", 0, "आकार"), s); }
    const fin = el("div"); { const s = el("div", "cls"), own = el("label", "clo", "अपना रंग"), pk = el("input"); pk.type = "color"; pk.id = "adc"; pk.value = q.hex || "#e2ae45"; own.append(pk);
      const set = (h, b) => { q.hex = h; s.querySelectorAll(".cl").forEach(z => z.classList.toggle("on", z === b)); own.classList.toggle("on", !b); own.style.setProperty("--c", h || "#e2ae45"); upd(); show(); };
      const pal = [...COL.filter(c => c[1] || k === "b"), ...(k === "c" ? [] : list("c").map(([, c]) => [c.n, c.hex]))]; for (const [n, h] of pal) { const b = btn("", "cl", () => set(h, b)); b.style.setProperty("--c", h || "linear-gradient(135deg,#fbe29a,#c98f1f)"); b.append(el("i"), el("span", 0, n)); s.append(b); if (h === (q.hex || "")) b.classList.add("on"); }
      s.append(own); if (!pal.some(c => c[1] === (q.hex || ""))) own.classList.add("on"); own.style.setProperty("--c", q.hex || "#fff"); pk.oninput = () => set(pk.value, null); colw.append(el("label", 0, "रंग"), s); A.push(colw); }
    upd = () => { colw.hidden = q.sh === "F"; fin.hidden = k === "c" || k === "b" && !q.hex && q.sh !== "F"; };
    if (k !== "c") { fin.append(el("label", 0, "चमक"), seg(k === "b" ? [["shine", "चमकीला"], ["matte", "मैट"], ["metal", "मेटल"]] : [["matte", "मैट"], ["shine", "चमकीली"], ["cut", "कटिंग वाली"]], q.fin, v => { q.fin = v; show(); })); A.push(fin); } upd();
    if (k !== "c") {
      const [mw, mi] = field("adm", k === "b" ? got && !got.size ? "चौड़ाई नापकर लिखो (mm)" : "मोती की चौड़ाई (mm)" : "एक दाने का साइज़ (mm)", q.mm, "", 1), two = el("div", "two"); two.append(mw); mi.oninput = () => { q.mm = no(mi.value); if (k === "x" && !dt) { di.value = q.mm ? Math.round(254 / q.mm) / 10 : ""; q.di = 0; } show(); };
      let di = null, dt = !!code; if (k === "x") { const r = field("adi", "1 इंच में दाने", q.di || 25.4, "", 1); di = r[1]; di.oninput = () => { dt = true; q.di = no(di.value); show(); }; two.append(r[0]); } A.push(two);
      const [rw, ri] = field("adr", "1 लड़ का भाव (₹)", q.rs, "जैसे 6", 1), [cw, ci] = field("adt", "1 लड़ में दाने", q.ct, "जैसे 100", 1), pr = el("div", "two"); ri.oninput = () => { q.rs = no(ri.value); }; ci.oninput = () => { q.ct = no(ci.value); }; pr.append(rw, cw);
      if (k === "b") { pr.hidden = !q.kg; A.push(el("label", 0, "मोती किसका है"), seg([[0, "मेरा, भाव नहीं जुड़ेगा"], [1, "कारीगर का, भाव जुड़ेगा"]], q.kg ? 1 : 0, v => { q.kg = v; pr.hidden = !v; })); } A.push(pr); if (k === "x") A.push(el("p", "mu", "भाव अभी न पता हो तो खाली छोड़ दो, बाद में यहीं भर देना।"));
    }
    const go = btn("सेव करो", "p", async () => {
      const bad = !String(q.n || "").trim() ? [ni, "नाम लिखो"] : k !== "c" && !(q.mm >= .5 && q.mm <= 25) ? [$("adm"), "साइज़ 0.5 से 25 mm के बीच लिखो"] : k === "b" && q.kg && !(q.rs && q.ct) ? [$("adr"), "कारीगर के मोती का भाव और लड़ के दाने लिखो"] : k === "x" && !q.rs !== !q.ct ? [$("adr"), "भाव और लड़ के दाने, दोनों लिखो"] : null;
      if (bad) { msg.textContent = bad[1]; msg.hidden = false; bad[0].focus(); return; } go.disabled = true; const c = await keep(k, code, q); go.disabled = false; if (!c) { msg.textContent = "सेव नहीं हुआ, फिर से दबाओ।"; msg.hidden = false; return; }
      if (done) { shut(); return done(c); } if (code) return mine(); after(k, c);
    });
    const f = el("div", "pf"); f.append(btn("रहने दो", "s", () => { shut(); if (done) done(""); })); go.style.width = "100%"; sheet(...A, msg, go, f); show(); if (!code) return; const r = btn("हटाओ", "s", async () => { if (!r.dataset.y) { r.dataset.y = 1; r.textContent = "पक्का हटाना है?"; return; } await drop(k, code); mine(); }); f.append(r);
  }
  let ctl = null, sample = null; if (window.claude && window.claude.use) window.claude.use("sample").then(s => { sample = s; }).catch(() => { });
  /* मोती की फ़ोटो लो, बाकी खुद भर जाए */
  function scan(done, why) {
    const pick = (t, cap) => { const l = el("label", "cm"), i = el("input"); i.type = "file"; i.accept = "image/*"; if (cap) i.setAttribute("capture", "environment"); i.onchange = () => { const f = i.files[0]; if (f) go(f); }; l.append(el("b", 0, t), i); return l; }, two = el("div", "two"), tips = el("ul", "tips"); two.append(pick("फ़ोटो खींचो", 1), pick("गैलरी से लो", 0)); for (const t of ["एक ही मोती रखो, सादे कपड़े या काग़ज़ पर।", "पास से लो, छेद ऊपर-नीचे की तरफ़ रहे।", "साथ में स्केल रखोगे तो mm भी खुद आ सकता है।"]) tips.append(el("li", 0, t));
    const er = why && el("p", "er", why); if (er) er.setAttribute("role", "alert"); sheet(el("p", 0, "मोती की फ़ोटो दो"), ...(er ? [er] : []), two, tips, btn("रहने दो", "s wd", () => { shut(); if (done) done(""); }));
    async function go(f) { const C = ctl = new AbortController(), st = el("p", 0, "फ़ोटो खुल रही है…"), im = el("img", "adp"), u = URL.createObjectURL(f); st.setAttribute("role", "status"); im.src = u; im.style.objectPosition = "50% 50%"; im.alt = "तुम्हारी फ़ोटो"; sheet(st, im, btn("रोको", "s wd", () => { C.abort(); ctl = null; scan(done); })); try { const r = await readBead(f, sample, t => { st.textContent = t; }, C.signal); if (ctl === C) form("b", "", done, r); } catch (e) { if (ctl === C) scan(done, e && e.why || "मोती नहीं बन पाया, दूसरी फ़ोटो लो।"); } finally { URL.revokeObjectURL(u); } }
  }
  function after(k, c) {
    const u = use(k), n = CU[k][c].n, d = el("div", "pf"); d.append(btn("एक और जोड़ो", "s", () => form(k)), btn("बंद करो", "s", shut)); const go = u && btn(u.t, "p", () => { shut(); u.f(c); }); if (go) go.style.width = "100%";
    sheet(el("p", 0, "✓ " + n + " जुड़ गया"), el("p", "mu", { b: "माला में मोती चुनते समय ये आख़िर में दिखेगा।", x: "अब \"लड़ी किसकी है\" में ये भी दिखेगी।", c: "अब चिड़ के रंगों में ये भी दिखेगा।" }[k]), ...(go ? [go] : []), d); (go || d.firstChild).focus();
  }
  function mine() {
    const A = [el("p", 0, "मेरी जोड़ी चीज़ें")]; let any = 0;
    for (const k of ["b", "x", "c"]) { const L = list(k); if (!L.length) continue; any = 1; A.push(el("label", 0, { b: "मोती", x: "चिड़", c: "रंग" }[k])); for (const [c, q] of L) { const b = btn("", "s mir", () => form(k, c)), t = el("span"); t.append(el("b", 0, q.n), el("small", 0, k === "c" ? "दबाओ: बदलो या हटाओ" : q.mm + " mm" + (k === "b" && !q.kg ? ", मेरा" : q.rs ? ", ₹" + q.rs + " की लड़, " + q.ct + " दाने" : ", भाव बाकी"))); b.append(dot(q, k), t); A.push(b); } }
    if (!any) A.push(el("p", "mu", "अभी कुछ नहीं जोड़ा। मेन्यू से नया मोती, नई चिड़ या नया रंग जोड़ो।")); A.push(btn("बंद करो", "s wd", shut)); sheet(...A);
  }
  return { form, mine, scan };
}
