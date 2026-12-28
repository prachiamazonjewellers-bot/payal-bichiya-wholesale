/* बोलकर माला. आवाज़: Claude में उसका अपना डिक्टेशन, बाहर Chrome की आवाज़ पहचान, या कीबोर्ड.
   समझ: पक्के शब्द नियम से उसी पल; जहाँ नियम को पक्का न हो वहाँ (Claude के अंदर) Claude से. */
import { runAll as run0, blank, norm, ended, score, known, plain } from "./voice.js";
import { gemJson, gemMic, getKey, setKey } from "./gem.js";
export function setup(q) {
  const { $, el, S, toast, pathOf, len, defMm, noMm, kindOf, kinds, geo, scene, newView, zoomTo, gestures, zoomBar, addMala, put, rebuild, goTo, recipe, BOT, off, sizeTo, openBig, save, still, okPat } = q;
  const KEY = "prachi-say", TOP = 15, SR = window.SpeechRecognition || window.webkitSpeechRecognition, droid = /Android/i.test(navigator.userAgent), c = $("vc"), v = newView(); v.pad = 50; v.meter = t => hand(t + " इंच की माला");
  let start0 = blank(), base = start0, cur = base, ph = [], old = [], live = [], cut = 0, words = 0, saved = null, on = false, rec = null, follow = true, lock = null, lastN = 0, typed = false, fails = 0, full = "", hold = 0, dict = null, ai = null, aiNo = "", asking = false, ctl = null, D = "";
  const split = t => t.trim().split(/\s+/).filter(Boolean), core = ({ h, ...z }) => z;
  const penOf = s => { const b = BOT().find(x => x.id === s.pen) || q.curPen(); return s.ps ? { ...b, s: s.ps } : b; };
  const unit = s => { const P = pathOf(geo(penOf(s)).gap, s.sz, true); return [P, P.L / (s.sz / 2)]; };
  const place = s => { const [P, u] = unit(s), o = []; let a = 1; for (const z of s.seq) { const l = z.t === "c" ? z.in * u : len(z); if (z.t === "b") o.push({ k: z.k, c: z.c, mm: z.mm, s: P.L - a - l / 2 }); a += l; } return { P, o, a }; };
  const X = {
    own: () => kinds().map(k => [k, kindOf(k).n]), mm: defMm, fix: (k, m) => k !== "xt" && noMm(k) ? defMm(k) : m,
    ps: id => (BOT().find(x => x.id === id) || q.curPen()).s,
    fits: (seq, s) => { const p = place({ ...s, seq }); return p.a <= p.P.L - TOP && p.o.length <= 85; },
    name: z => z.e === "tyre" || z.k === "xt" ? ({ red: "लाल", silver: "सिल्वर" }[z.c || z.col] || "काला") + " टायर" + (z.mm ? " " + z.mm + " mm" : "") : z.e === "chid" ? "चिड़" : kindOf(z.k).n + (z.mm && !noMm(z.k) ? " " + z.mm + " mm" : ""),
    pend: (id, z) => { const L = BOT(), i = L.findIndex(x => x.id === (id || q.curPen().id)); if (z.no) return L.find(x => +(x.c.match(/\d+/) || [])[0] === z.no); if (z.words) return L.find(x => z.words.some(w => norm(x.n).split(/[\s,]+/).includes(w))); for (let k = 1; k <= L.length; k++) { const x = L[(i + k) % L.length]; if (!off(x)) return x; } return null; }
  };
  /* ── सिखाई हुई बोली ── माइक जो गलत सुनता है → असली शब्द */
  const TO = { round: "एस राउंड", oval: "एस ओवल", bindi: "बिंदी पारा", dana: "डॉट सी पारा", fcut: "वी कट पारा", cut: "चौरसी", piperg: "मीना पाइप", sjali: "पाइप 6 12", disco: "थाली पारा", cone: "थाली पारा लंबा" };
  const TARGETS = () => [...kinds().map(k => ({ id: k, k, c: "", n: kindOf(k).n, to: TO[k] || kindOf(k).n })), ...[["black", "काला"], ["red", "लाल"], ["silver", "सिल्वर"]].map(([c, n]) => ({ id: "xt-" + c, k: "xt", c, n: n + " टायर", to: n + " टायर" })), { id: "chid", n: "चिड़", to: "चिड़" }, { id: "guccha", n: "गुच्छा", to: "गुच्छा" }, { id: "laga", n: "लगा दो", to: "लगा दो" }, { id: "hata", n: "पीछे वाला हटा", to: "पीछे वाला हटा दो" }, { id: "undo", n: "वापस लो", to: "वापस लो" }];
  const U = t => { const L = Object.values(S.teach).filter(z => z && Array.isArray(z.from) && z.from.length && typeof z.to === "string").sort((a, b) => b.from.length - a.from.length); if (!L.length) return t; const w = plain(t), o = []; for (let i = 0; i < w.length;) { const m = L.find(z => z.from.every((x, j) => w[i + j] === x)); if (m) { o.push(m.to); i += m.from.length; } else o.push(w[i++]); } return o.join(" "); };
  const runAll = (s, t, x, live) => run0(s, U(t), x, live), best = L => { let b = L[0] || "", m = -99; L.slice(0, 5).forEach((t, i) => { const z = score(U(t), X.own()) - i * .15; if (z > m) { m = z; b = t; } }); return b; };
  function learn(t, T) {
    let w = plain(t); const h = w.length / 2; if (h >= 1 && h % 1 === 0 && w.slice(0, h).join() === w.slice(h).join()) w = w.slice(0, h); if (!["laga", "hata", "undo"].includes(T.id)) { while (w.length && known(w[w.length - 1]) && !/पारा|मोती/.test(w[w.length - 1])) w.pop(); while (w.length && known(w[0])) w.shift(); }
    if (!w.length || w.length > 6 || w.every(known)) return "छोटा शब्द सुना, पूरा नाम बोलो"; if (w.join(" ") === plain(T.to).join(" ")) return ""; const dup = Object.entries(S.teach).find(([, z]) => z.from.join(" ") === w.join(" ")); if (dup && dup[1].id !== T.id) return "यही शब्द पहले किसी और नाम पर सिखाया है";
    const o = TARGETS().find(z => z.id !== T.id && plain(z.to).join(" ") === w.join(" ")); if (o) return "माइक ने \"" + o.n + "\" सुना। थोड़ा धीरे और साफ़ बोलो"; if (!dup) put("teach", q.uid("t"), { id: T.id, from: w, to: T.to, ts: Date.now() }); return "";
  }
  const raw = []; let last1 = null, teach = null;
  const pat = s => { const p = place(s); return { col: s.col, lines: s.lines, bead: "round", grp: 1, sets: 0, run: 0, xt: "none", items: p.o.map(z => ({ k: z.k, c: z.c, mm: z.mm, f: Math.max(0, Math.min(1, z.s / p.P.L)) })) }; };

  /* ── चित्र ── */
  let dq = 0, hot = 0, ht = 0; const draw = () => { cancelAnimationFrame(dq); dq = requestAnimationFrame(async () => { if ($("say").hidden) return; sizeTo(cur.sz); await scene(c, v, pat(cur), penOf(cur), hot && cur.seq.length ? new Set([0]) : null); }); };
  const lastAt = d => { const p = place(cur), i = p.o.length - 1; return p.P.at(i < 0 ? p.P.L - d : p.o[i].s); };
  const focus = () => { if (!follow || !v.k) return; const a = lastAt(12); zoomTo(v, 1.7, 0, a[1] - 10); };
  function paint() {
    const n = cur.seq.length; if (n !== lastN) { hot = 1; clearTimeout(ht); ht = setTimeout(() => { hot = 0; draw(); }, 1400); lastN = n; focus(); }
    const all = [...old, ...ph.flatMap(z => z.log || []), ...live].filter(z => z[0]), z = all[all.length - 1], L = $("vl"); L.textContent = ""; for (const [t, e] of all.slice(-14).reverse()) L.append(el("li", e ? "no" : "", t));
    const w8 = ph.some(p => p.wait); $("vd").textContent = w8 ? WHO() + " समझ रहा है…" : z ? (z[1] ? "" : "✓ ") + z[0] : aiNo || (ai ? (dict && dict.claude && dict.warm() ? "Claude का माइक तैयार है, दबाकर रखो और बोलो" : "माइक दबाकर रखो और बोलो, " + WHO() + " समझेगा") : "माइक दबाकर रखो और बोलो: S राउंड 4 mm लगा"); $("vd").className = w8 ? "ai" : z && z[1] ? "no" : "";
    const r = recipe(pat(cur), cur.sz), [P, u] = unit(cur), left = Math.max(0, (P.L - TOP - place(cur).a) / u); $("vraw").textContent = raw.slice(-8).reverse().map(z => "\u201c" + z + "\u201d").join("  ·  ") || "अभी कुछ नहीं"; $("vi").textContent = [cur.sz + " इंच", r.chid, r.moti, r.cry, "एक तरफ " + (Math.round(left * 2) / 2) + " इंच जगह बाकी"].filter(Boolean).join(" · ");
    $("vu").disabled = !cur.h.length; $("vbad").hidden = !last1 || w8 || !!split(full).slice(cut).length; $("vs").disabled = $("v3").disabled = !place(cur).o.length; draw();
  }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...cur, h: cur.h.slice(-15), saved })); } catch (e) { } };

  /* ── वाक्य ── ph = [{t, log, wait?, after?}]; base = start0 पर सारे वाक्य चलने के बाद की हालत.
     बोलते समय नियम से तुरंत लगता है; Claude का जवाब आने पर वही वाक्य सुधरता है और बाद वाले उसके ऊपर दोबारा चलते हैं */
  const step = (s, p) => { if (p.after) return p.after; const r = runAll(s, p.t, X); if (!p.fixed) p.log = r.bad.length && !p.wait ? [...r.log, ["समझ नहीं आया: " + r.bad.slice(-3).join(", "), 1]] : r.log; return r.s; };
  function replay() { while (ph.length && !ph[0].wait) { const p = ph.shift(); start0 = step(start0, p); old = [...old, ...p.log].slice(-14); } let s = start0; for (const p of ph) s = step(s, p); base = s; }
  const said = t => { $("vh").textContent = split(t).slice(-11).join(" "); };
  function hear(text, fin) {
    const w = split(text), t = w.slice(cut).join(" "); full = text; words = split(fin).length; clearTimeout(hold); if (!t) { cur = base; live = []; paint(); return; }
    if (teach) { $("tnow").textContent = "सुना: " + t; hold = setTimeout(settle, words >= w.length ? 700 : 2500); return; }
    const r = runAll(base, t, X, true); cur = r.s; live = r.log; said(t); paint();
    hold = setTimeout(settle, words >= w.length ? (ended(t) ? 350 : 1100) : 3500);
  }
  function settle() {
    clearTimeout(hold); const w = split(full), t = w.slice(cut).join(" "); cut = Math.max(cut, w.length); live = []; if (!t) { cur = base; return; }
    if (teach) { heardFor(t); return; } raw.push(t + (viaSR || !dict ? " [Chrome]" : dict.claude ? " [Claude]" : " [फ़ोन]")); if (raw.length > 25) raw.shift(); last1 = { t, before: base };
    const r = runAll(base, t, X), p = { t, log: r.log }; if (!r.sure && ai) p.wait = 1; ph.push(p); replay(); cur = base; said(t); if (!p.wait) note(p); paint(); keep(); if (!p.wait) r.fx.forEach(act); ask();
  }
  const fresh = () => { cut = words = 0; full = D = ""; }, hist = [], note = p => { hist.push([p.t, p.log.map(z => z[0]).join(", ")]); if (hist.length > 6) hist.shift(); };
  async function ask() {
    if (asking || !ai) return; const p = ph[0]; if (!p || !p.wait) return; asking = true; paint(); const C = ctl = new AbortController(), tm = setTimeout(() => C.abort(), 25000); let fx = [];
    try { const g = fromAI(await ai.json(prompt(start0, p.t, p.audio), { modelTier: "default", cache: false, signal: C.signal, ...(p.audio ? { audio: p.audio } : {}) }).then(o => { if (p.audio) { p.audio = null; p.t = String(o && o.heard || "").slice(0, 200) || "…"; raw.push(p.t + " [Gemini]"); if (raw.length > 25) raw.shift(); last1 = { t: p.t, before: start0 }; if (!on || !split(full).length) said(p.t); } return o; }), start0); if (p.wait) { p.after = g.s; p.log = [[g.note, g.err]]; fx = g.fx; } }
    catch (e) {
      const k = e && e.code; if (p.wait) { const r = runAll(start0, p.t, X); p.fixed = 1; p.log = [...r.log, [k === "rate_limited" ? WHO() + " की limit अभी भरी है, थोड़ी देर में फिर बोलो" : k === "bad_key" ? "AI की key गलत है। सूची में \"AI की key\" दबाकर फिर डालो" : k === "not_granted" ? "Claude की इजाज़त नहीं मिली, अभी सिर्फ़ पक्के शब्द चलेंगे" : WHO() + " तक बात नहीं पहुँची, फिर बोलो", 1]]; }
      if (k === "not_granted") { ai = null; aiNo = "Claude की इजाज़त बंद है, सिर्फ़ पक्के शब्द चलेंगे"; for (const z of ph) z.wait = 0; }
    }
    clearTimeout(tm); asking = false; if (p.wait) { p.wait = 0; note(p); } replay(); const rest = split(full).slice(cut).join(" "); cur = rest ? runAll(base, rest, X, true).s : base; keep(); paint(); fx.forEach(act); ask();
  }
  const T = z => z.t === "c" ? "c:" + z.in : z.k === "xt" ? "xt." + z.c + ":" + z.mm : z.k + ":" + z.mm, brief = s => JSON.stringify({ sz: s.sz, lines: s.lines, col: s.col, pen: penOf(s).c, seq: s.seq.map(T) });
  const prompt = (s, t, audio) => `तुम मंगलसूत्र की माला बनाने वाली मशीन का दिमाग हो। दुकानदार हिंदी में बोलता है और मशीन ने उसकी आवाज़ लिखी है, इसलिए शब्द गलत सुने हो सकते हैं (जैसे "चिड़" की जगह चिड़िया, चिर, पालिया; "टायर" की जगह टायल, तैयार; "ओवल" की जगह ओवर; "पारा" की जगह प्यारा; "बिंदी" की जगह भिंडी; "मोती" की जगह मूर्ति)। आवाज़ और संदर्भ से उसकी असली बात समझो और माला की नई पूरी हालत दो।

माला: seq एक तरफ की सूची है। पहला दाना पेंडल से सटा हुआ, फिर ऊपर गले की तरफ। दूसरी तरफ अपने आप वैसी ही बनती है। "लगा", "उसके पास", "उसके बाद", "उसके ऊपर" = सूची के अंत में जोड़ो। "नीचे लगा": माला खाली हो तो पहला दाना; भरी हो और वह साफ़ कहे कि पेंडल के पास या सबसे नीचे, तो सूची की शुरुआत में।
seq के टुकड़े: "किस्म:mm" मोती। "xt.black:4", "xt.red:4", "xt.silver:4" काला, लाल, सिल्वर टायर (कटिंग वाला क्रिस्टल)। "c:इंच" बीच में उतनी चिड़; नाप न बोले तो c:1.5। सूची के बाद बची जगह अपने आप चिड़ से भरती है।
मोती की किस्में: ${kinds().map(k => k + " = " + kindOf(k).n + (noMm(k) ? " (एक ही साइज, " + defMm(k) + ")" : " (आम " + defMm(k) + " mm" + (Array.isArray(kindOf(k).sizes) ? ", मिलते हैं " + kindOf(k).sizes.join("/") : "") + ")")).join("; ")}। "एस कट" = round। mm न बोले तो: वही किस्म माला में लगी हो तो उसका mm, नहीं तो आम mm।
गुच्छा = चिड़ से अलग हुए लगातार मोती। sz: 18, 24, 27, 30 या 36 इंच। lines: चिड़ की लाइन, 1 से 6। col: चिड़ का रंग, black या red।
पेंडल: ${BOT().map(b => b.c + " " + b.n).join("; ")}

अभी की हालत: ${brief(s)}
एक कदम पहले की हालत (वापस लेने के लिए): ${s.h.length ? brief(s.h[s.h.length - 1]) : "नहीं है"}
पहले की बातें: ${hist.map(h => JSON.stringify(h[0]) + " → " + h[1]).join(" | ") || "नहीं"}
${audio ? "अब उसने जो कहा वह साथ की आवाज़ में है। दुकान का शोर या दूसरे लोगों की बात मत मानो। heard में वही लिखो जो उसने बोला, ऊपर दिए सही नामों के साथ।" : "अब उसने कहा: " + JSON.stringify(U(t))}

सिर्फ़ JSON दो, इस शक्ल में: {"sz":24,"lines":3,"col":"black","pen":"P-12","penScale":1,"seq":["round:4","xt.black:4"],"act":"","note":"क्या किया, छोटे हिंदी वाक्य में","ask":false${audio ? ',"heard":"जो बोला"' : ""}}
penScale: पेंडल बड़ा या छोटा करना हो तो 1.15 या 0.87, नहीं तो 1। act: "save", "list", "3d", "all" (पूरी माला दिखाओ), "stop" (सुनना बंद) या ""। जो नहीं कहा वह मत बदलो। माला की बात न हो या बिल्कुल समझ न आए तो हालत वैसी ही रखो, note में एक छोटा सवाल लिखो और ask को true करो।`;
  function fromAI(o, s) {
    if (!o || !Array.isArray(o.seq)) throw new Error("bad"); const seq = o.seq.slice(0, 120).map(z => { const m = String(z).match(/^([\w-]+?)(?:\.(black|red|silver))?:(\d+(?:\.\d+)?)$/); if (!m || m[1] !== "c" && m[1] !== "xt" && !kinds().includes(m[1])) throw new Error("bad"); return m[1] === "c" ? { t: "c", in: Math.max(.2, Math.min(14, +m[3])) } : { t: "b", k: m[1], c: m[1] === "xt" ? m[2] || "black" : "", mm: X.fix(m[1], Math.max(2, Math.min(14, +m[3]))) }; });
    const text = String(o.note || "हो गया").slice(0, 110); if (o.ask === true) return { s, note: text, err: 1, fx: [] };
    const b = BOT().find(x => x.c === o.pen), g = { ...s, sz: [18, 24, 27, 30, 36].includes(o.sz) ? o.sz : s.sz, lines: Math.max(1, Math.min(6, Math.round(o.lines) || s.lines)), col: o.col === "red" ? "red" : o.col === "black" ? "black" : s.col, seq }; if (b && b.id !== penOf(s).id) { g.pen = b.id; g.ps = null; }
    if (o.penScale > .3 && o.penScale < 3 && o.penScale !== 1) g.ps = Math.max(.35, Math.min(2.2, penOf(g).s * o.penScale)); if (!X.fits(seq, g)) return { s, note: "माला भर गई, इतनी जगह नहीं है", err: 1, fx: [] };
    const fx = ["save", "list", "3d", "stop"].includes(o.act) ? [{ act: o.act }] : o.act === "all" ? [{ act: "zoom", z: "all" }] : []; if (JSON.stringify(core(g)) === JSON.stringify(core(s))) return { s, note: text, fx }; g.h = [...s.h.slice(-60), core(s)]; return { s: g, note: text, fx };
  }

  /* ── काम ── */
  function act(f) {
    if (f.act === "stop") { stop(); toast("सुनना बंद"); } else if (f.act === "zoom") { if (f.z === "all") { follow = false; zoomTo(v, 1, 0, 0); } else { follow = f.z === "in"; const a = lastAt(12); zoomTo(v, v.z * (follow ? 1.6 : .6), 0, a[1]); } draw(); }
    else if (f.act === "save") store(); else if (f.act === "list") { if (store()) { close(); save(); } } else if (f.act === "3d") { if (store()) { stop(); openBig(); } }
  }
  function store() {
    if (!place(cur).o.length) { toast("पहले मोती लगाओ"); return false; } const p = pat(cur); if (!okPat(p)) { toast("सेव नहीं हुई"); return false; }
    if (saved && S.mala[saved]) put("mala", saved, { ...S.mala[saved], p }); else saved = addMala(p, "बोलकर बनाई"); const b = penOf(cur); if (cur.ps) put("name", b.id, { ...(S.name[b.id] || {}), s: cur.ps });
    sizeTo(cur.sz); q.free(); rebuild(saved); goTo(b.id); keep(); toast(S.mala[saved].c + " सेव हो गई"); return true;
  }
  /* बटन दबाना = वही बात पक्के शब्दों में. Claude का इंतज़ार चल रहा हो तो वह रुक जाता है */
  const drop = () => { if (ph.length) { for (const p of ph) p.wait = 0; if (ctl) ctl.abort(); } };
  function hand(t) { settle(); drop(); last1 = null; const p = { t, log: [] }; ph.push(p); replay(); cur = base; note(p); paint(); keep(); }

  /* ── Gemini ── (Claude के बाहर, जब key डाली हो) */
  const WHO = () => window.claude ? "Claude" : "Gemini"; let gem = null;
  function useGem() { if (window.claude) return; if (gem) gem.kill(); gem = null; ai = null; if (getKey()) { ai = { json: gemJson }; gem = gemMic(b64 => { ph.push({ t: "", log: [], audio: b64, wait: 1 }); replay(); cur = base; paint(); ask(); }); if (!$("say").hidden) gem.open().catch(() => { }); } $("vai").hidden = !!gem; $("vteach").hidden = !!gem; }
  function keyBox() {
    if (on) stop(); const B = $("tb"); teach = null; $("teach").hidden = false; $("th").textContent = "AI चालू करो"; $("tsub").textContent = "इससे मशीन आपकी असली आवाज़ Google के Gemini से समझवाएगी। key free है, card नहीं लगता।"; $("tnow").textContent = ""; $("tdo").hidden = true; B.textContent = "";
    const w = el("div", "tl"), f = el("form"), i = el("input", "in"), a = el("a", "b p", "1. Google का पेज खोलो"), go = el("button", "b p", "3. AI चालू करो"); a.href = "https://aistudio.google.com/api-keys"; a.target = "_blank"; a.rel = "noopener"; a.style.cssText = "display:grid;place-items:center;text-decoration:none"; i.placeholder = "2. key यहाँ paste करो"; i.autocomplete = "off"; i.type = "password"; i.setAttribute("aria-label", "Gemini key"); f.style.cssText = "display:grid;gap:12px;width:100%";
    f.append(a, el("p", "sub", "Google से login करो, \u201cCreate API key\u201d दबाओ, key copy करो और यहाँ वापस आओ।"), i, go, el("p", "sub", "ध्यान रहे: आपकी आवाज़ Google के पास जाती है, और free में Google उसे अपनी सेवा सुधारने में इस्तेमाल कर सकता है। key सिर्फ़ इसी फ़ोन में रहती है, किसी को मत भेजना।"));
    f.onsubmit = async e => { e.preventDefault(); const k = i.value.trim(); if (!k) return; go.disabled = true; $("tnow").textContent = "जाँच रहा हूँ…"; try { await gemJson('सिर्फ़ यह JSON दो: {"ok":true}', { key: k }); setKey(k); useGem(); $("teach").hidden = true; paint(); toast("AI चालू हो गया"); } catch (e) { $("tnow").textContent = e.code === "bad_key" ? "key गलत है, पूरी copy करके फिर डालो" : e.code === "rate_limited" ? "Google की limit अभी भरी है, थोड़ी देर में फिर दबाओ" : "Google तक बात नहीं पहुँची, इंटरनेट देखकर फिर दबाओ"; } go.disabled = false; };
    if (getKey()) { const d = el("button", "b", "key हटाओ"); d.type = "button"; d.onclick = () => { setKey(""); useGem(); $("teach").hidden = true; paint(); toast("AI बंद हो गया"); }; f.append(d); } w.append(f); B.append(w);
  }
  $("vai").onclick = $("vkey").onclick = () => { $("vb").hidden = true; keyBox(); }; if (window.claude) $("vkey").hidden = $("vai").hidden = true;

  /* ── माइक ── */
  const NOMIC = "यहाँ सीधा माइक नहीं चलता। नीचे के डिब्बे में कीबोर्ड का माइक दबाकर बोलो, माला वैसे ही बनेगी।";
  const awake = () => { try { navigator.wakeLock.request("screen").then(l => { if (on) lock = l; else l.release(); }, () => { }); } catch (e) { } }, asleep = () => { if (lock) { lock.release().catch(() => { }); lock = null; } };
  function ui() { $("vm").classList.toggle("live", on); $("vm").setAttribute("aria-pressed", on); $("vmt").textContent = on ? (held ? "बोलते रहो…" : "सुन रहा हूँ") : "दबाकर बोलो"; if (on && !$("vh").textContent) $("vh").textContent = "बोलिए…"; if (!on) $("vh").textContent = ""; }
  function blocked(m) { on = false; asleep(); ui(); $("vw").hidden = false; $("vw").textContent = m; if (/कीबोर्ड/.test(m)) $("vf").hidden = false; }
  let held = false, viaSR = false, endT = 0;
  function start(noDict) {
    $("vw").hidden = true; fails = 0; clearTimeout(endT); viaSR = !!noDict; if (rec) { const z = rec; rec = null; try { z.abort(); } catch (e) { } }
    if (gem && !teach) {
      settle(); fresh(); on = true; ui(); const go = () => { if (on) gem.start(); }; if (gem.ready()) go(); else gem.open().then(go, e => blocked(e && e.name === "NotAllowedError" ? "माइक की इजाज़त नहीं मिली। फ़ोन की Settings में माइक चालू करो।" : "माइक शुरू नहीं हुआ, फिर दबाओ।")); awake(); return;
    }
    if (dict && !noDict) {
      const p = dict.start({ language: "hi" }); settle(); fresh(); on = true; ui();
      p.then(awake, e => { const k = e && e.code; if (k === "stopped") return; if (k === "no_gesture" && SR) { noTouch = true; if (held) return start(true); return blocked("माइक फिर दबाओ।"); } if (k === "unavailable") { dict = null; return blocked(SR ? "माइक एक बार और दबाओ।" : NOMIC); } blocked(k === "not_granted" ? "माइक की इजाज़त नहीं मिली। Chrome में माइक चालू करो, या कीबोर्ड के माइक से बोलो।" : k === "dismissed" ? "माइक फिर दबाओ और Allow करो।" : "माइक शुरू नहीं हुआ, फिर दबाओ।"); }); return;
    }
    if (!SR) return blocked(NOMIC); on = true; settle(); fresh(); ui(); listen(); awake();
  }
  let noTouch = false;
  /* Claude का माइक: Chrome उसे सिर्फ़ पूरे टैप से शुरू होने देता है, उंगली के दबने से नहीं. इसलिए स्क्रीन खुलते ही
     चालू हो जाता है, पर जो बात बटन दबाकर बोली जाए बस वही ली जाती है; बाकी सब फेंक दिया जाता है */
  function claudeMic(d) {
    let take = false, ending = null, tail = 0, skip = "", part = "", pa = () => { }, fi = () => { }, st = () => { };
    const finish = () => { clearTimeout(tail); if (!ending) return; if (part) { fi({ text: part }); part = ""; } take = false; const z = ending; ending = null; st({ state: "idle", reason: "stopped" }); z(); }, soon = ms => { clearTimeout(tail); tail = setTimeout(finish, ms); };
    const cutOld = t => { if (!skip) return t; const a = split(skip), b = split(t); let i = 0; while (i < a.length && a[i] === b[i]) i++; return b.slice(i).join(" "); };
    d.onPartial(({ text }) => { if (!take) { skip = text || ""; return; } if (!text) return; part = cutOld(text); pa({ text: part }); if (ending) soon(1300); });
    d.onFinal(({ text }) => { const t = cutOld(text); skip = ""; if (!take) return; part = ""; if (t) fi({ text: t }); if (ending) soon(350); });
    d.onState(({ state, reason }) => { if (state !== "idle") return; if (take) { if (ending) finish(); else { take = false; st({ state: "idle", reason }); } } });
    return {
      claude: true, warm: () => d.active(), prime: () => { if (!d.active()) d.start({ language: "hi" }).then(() => paint(), e => { if (e && e.code === "unavailable") { dict = null; paint(); } }); }, kill: () => { take = false; if (ending) finish(); if (d.active()) d.stop().catch(() => { }); },
      start: o => { if (ending) finish(); part = ""; if (d.active()) { take = true; st({ state: "listening" }); return Promise.resolve(); } skip = ""; const p = d.start(o); take = true; return p.catch(e => { take = false; throw e; }); },
      stop: () => new Promise(z => { if (!take) return z(); ending = z; soon(part ? 1500 : 1100); }), active: () => take, onPartial: f => { pa = f; }, onFinal: f => { fi = f; }, onState: f => { st = f; }
    };
  }
  function useDict(d) {
    dict = d; d.onPartial(({ text }) => { if (!typed && text) hear(D + " " + text, D); }); d.onFinal(({ text }) => { if (!typed) { D += " " + text; hear(D, D); } });
    d.onState(({ state, reason }) => { if (state !== "idle" || !on) return; on = false; settle(); asleep(); ui(); if (reason !== "stopped" && reason !== "viewer_stopped" && reason !== "hidden" && reason !== "not_granted" && reason !== "dismissed" && reason !== "unavailable") blocked("सुनना रुक गया, माइक फिर दबाओ।"); });
  }
  function listen() {
    if (!on) return; const r = rec = new SR(); r.lang = "hi-IN"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 5; const t0 = Date.now(); let got = false;
    r.onresult = e => {
      if (rec !== r) return; got = true; const seg = []; for (let i = 0; i < e.results.length; i++) { const a = e.results[i], f = a.isFinal, t = (f && a.length > 1 ? best(Array.from(a, z => z.transcript.trim()).filter(Boolean)) : a[0].transcript).trim(); if (!t) continue; const p = seg[seg.length - 1]; if (droid && p && t.startsWith(p.t) && (t.length > p.t.length || !p.c)) seg[seg.length - 1] = { t, f, c: a[0].confidence }; else seg.push({ t, f, c: a[0].confidence }); }
      let n = 0; while (n < seg.length && seg[n].f) n++; hear(seg.map(z => z.t).join(" "), seg.slice(0, n).map(z => z.t).join(" "));
    };
    r.onerror = e => { if (rec !== r) return; if (e.error === "not-allowed" || e.error === "service-not-allowed") blocked("माइक की इजाज़त नहीं मिली। Chrome में माइक चालू करो, या कीबोर्ड के माइक से बोलो।"); else if (e.error === "audio-capture") blocked("माइक नहीं मिला।"); else if (e.error === "network") fails++; };
    r.onend = () => { if (rec !== r) return; settle(); fresh(); if (!on) { rec = null; return; } if (Date.now() - t0 < 700 && !got) fails++; else if (got) fails = 0; if (fails > 4) return blocked("आवाज़ नहीं पहुँच रही। इंटरनेट देखकर माइक फिर दबाओ।"); setTimeout(() => { if (on && rec === r) listen(); }, 300); };
    try { r.start(); } catch (e) { blocked("माइक शुरू नहीं हुआ, फिर दबाओ।"); }
  }
  function stop() { if (teach) { clearTimeout(hold); cut = 1e6; } const r = rec; rec = null; on = false; if (gem && gem.ready() && !teach) { gem.stop(); asleep(); ui(); return; } if (dict && dict.active()) dict.stop().then(() => { if (!on) settle(); }, () => { }); else if (r) { rec = r; try { r.stop(); } catch (e) { } clearTimeout(endT); endT = setTimeout(() => { if (rec !== r || on) return; rec = null; settle(); fresh(); try { r.abort(); } catch (e) { } }, 1800); } else { settle(); fresh(); } asleep(); ui(); }

  /* ── गलत सुना? ── असली नाम चुनो: अभी की बात सुधरती है और आगे के लिए याद भी रहता है */
  const tile = (T, f) => { const b = el("button", "tt"); b.type = "button"; if (T.k) { const cv = el("canvas"); cv.width = cv.height = 96; const s = q.icon(T.k, T.c, T.k === "xt" ? 54 : 84); cv.getContext("2d").drawImage(s, 48 - s.width / 2, 48 - s.height / 2); b.append(cv); } else b.append(el("i", 0, { chid: "┅", guccha: "∴", laga: "+", hata: "−", undo: "↶" }[T.id] || "?")); b.append(el("b", 0, T.n)); b.onclick = f; return b; };
  function wrong() {
    if (!last1) return; const { t, before } = last1; if (on) stop(); if (teach) return; const B = $("tb"); $("th").textContent = "असल में क्या बोला था?"; $("tsub").textContent = "माइक ने सुना: \u201c" + t + "\u201d"; $("tnow").textContent = ""; $("tdo").hidden = true; B.textContent = ""; $("teach").hidden = false;
    for (const T of TARGETS()) B.append(tile(T, () => {
      const bad = learn(t, T); drop(); let n = runAll(before, t, X); const hit = T.k ? n.s.seq.slice(before.seq.length).some(z => z.k === T.k && (T.k !== "xt" || z.c === T.c)) : n.sure; const say2 = hit ? t : T.to + (T.k || T.id === "chid" ? " लगा" : ""); start0 = before; ph = [{ t: say2, log: [] }]; replay(); cur = base; last1 = null; $("teach").hidden = true; paint(); keep(); toast(bad ? "सुधार दिया" : "सुधार दिया, और याद रख लिया");
    }));
  }
  /* ── मेरी आवाज़ सिखाओ ── */
  const cnt = id => Object.values(S.teach).filter(z => z.id === id).length; let took = {};
  function lessons() {
    if (on) stop(); teach = null; const B = $("tb"); $("teach").hidden = false; $("th").textContent = "मेरी आवाज़ सिखाओ"; $("tsub").textContent = "नाम दबाओ, फिर उसे 3 बार वैसे ही बोलो जैसे दुकान में बोलते हो। माइक गलत सुने तो भी चलेगा, मशीन याद रखेगी।"; $("tnow").textContent = ""; $("tdo").hidden = true; B.textContent = "";
    for (const T of TARGETS()) { const b = tile(T, () => one(T)), n = cnt(T.id); b.append(el("small", 0, took[T.id] || n ? "✓ सीखा" : "बोलो")); if (took[T.id] || n) b.classList.add("ok"); B.append(b); }
  }
  function one(T) {
    const B = $("tb"); B.textContent = ""; $("th").textContent = T.n; $("tsub").textContent = "\u201c" + T.n + "\u201d 3 बार बोलो, हर बार थोड़ा रुककर।"; $("tdo").hidden = false; const box = el("div", "tl"); B.append(box); teach = { T, box, n: 0 }; words1(); $("tnow").textContent = "";
    if (!on) start(); if (!on) { $("tnow").textContent = $("vw").textContent; }
  }
  function words1() { const { T, box } = teach; box.textContent = ""; const L = Object.entries(S.teach).filter(([, z]) => z.id === T.id); box.append(el("p", "sub", L.length ? "माइक इन्हें भी यही समझेगा:" : "")); for (const [id, z] of L) { const b = el("button", "b", z.from.join(" ") + "  ✕"); b.type = "button"; b.onclick = () => { put("teach", id, null); words1(); }; box.append(b); } }
  function heardFor(t) { const e = learn(t, teach.T); if (e) { $("tnow").textContent = e; return; } teach.n++; took[teach.T.id] = 1; $("tnow").textContent = "✓ " + teach.n + " बार हो गया (सुना: " + t + ")"; words1(); if (teach.n >= 3) { const n = teach.T.n; stop(); teach = null; toast(n + " सीख लिया"); lessons(); } }
  $("vbad").onclick = wrong; $("vteach").onclick = () => { $("vb").hidden = true; lessons(); }; $("tdo").onclick = lessons; $("tx").onclick = () => { if (teach) { if (on) stop(); lessons(); return; } $("teach").hidden = true; paint(); };
  $("vcopy").onclick = () => { const t = "माइक ने ये सुना:\n" + raw.map((z, i) => (i + 1) + ". " + z).join("\n"); navigator.clipboard.writeText(t).then(() => toast("कॉपी हो गया"), () => toast("कॉपी नहीं हुआ")); };

  /* ── बटन ── */
  /* दबाकर रखो = जब तक दबा है तब तक सुनो. बस एक टैप = सुनता रहे, दोबारा टैप पर बंद.
     Chrome में उंगली के दबने भर से Claude का माइक शुरू नहीं हो सकता, तब दबाने पर Chrome की अपनी पहचान चलती है */
  const M = $("vm"); let t0 = 0, off1 = false;
  M.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); if (on) { off1 = true; stop(); return; } off1 = false; held = true; t0 = Date.now(); try { M.setPointerCapture(e.pointerId); } catch (_) { } try { navigator.vibrate(18); } catch (_) { } start(noTouch || !window.PrachiApp && dict && !dict.warm() && SR && e.pointerType !== "mouse"); });
  const lift = cancel => { if (!held) return; held = false; if (!on) return; if (viaSR && dict && dict.prime && Date.now() - t0 >= 300) dict.prime(); if (!cancel && Date.now() - t0 < 300) { if (viaSR && dict && !gem) start(); else ui(); return; } stop(); };
  M.addEventListener("pointerup", () => lift()); M.addEventListener("pointercancel", () => lift(true)); M.addEventListener("contextmenu", e => e.preventDefault()); M.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); on ? stop() : start(); } }); $("vu").onclick = () => hand("वापस लो"); $("vp").onclick = () => hand("अगला पेंडल लगाओ"); $("vn").onclick = () => { hand("नई माला बनाओ"); saved = null; keep(); }; $("vs").onclick = store; $("v3").onclick = () => act({ act: "3d" });
  $("vk").onclick = () => { $("vf").hidden = !$("vf").hidden; if (!$("vf").hidden) $("vt").focus(); }; $("vq").onclick = $("vqx").onclick = () => { $("vb").hidden = !$("vb").hidden; };
  const F = $("vfs"), root = document.documentElement; if (window.claude || !root.requestFullscreen) F.hidden = true; F.onclick = () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen().catch(() => { F.hidden = true; });
  const box = $("vt"); box.oninput = () => { if (!typed) { if (on) stop(); settle(); fresh(); typed = true; } hear(box.value, ""); clearTimeout(hold); }; const done = () => { if (!typed) return; settle(); fresh(); typed = false; box.value = ""; }; $("vf").onsubmit = e => { e.preventDefault(); done(); }; box.onblur = done;
  function close() { done(); if (on || rec) stop(); if (dict && dict.kill) dict.kill(); if (gem) gem.kill(); if (document.fullscreenElement) document.exitFullscreen(); $("say").hidden = true; }
  $("vx").onclick = close; document.addEventListener("visibilitychange", () => { if (document.hidden && on) stop(); if (gem && !$("say").hidden) { if (document.hidden) gem.kill(); else gem.open().catch(() => { }); } });
  gestures(c, () => v, () => { follow = false; draw(); }); $("vv").append(zoomBar(() => v, () => { follow = false; draw(); }, () => { const a = lastAt(26); return [0, a[1]]; })); new ResizeObserver(draw).observe($("vv"));
  useGem();
  return { open() {
    try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.seq) && !cur.seq.length) { saved = o.saved || null; delete o.saved; start0 = base = cur = { ...blank(), ...o }; } } catch (e) { }
    if (!cur.pen) start0 = base = cur = { ...cur, pen: q.curPen().id }; if (!cur.seq.length && !cur.h.length) start0 = base = cur = { ...cur, sz: q.size() }; lastN = cur.seq.length; follow = true; $("say").hidden = false; if (gem) gem.open().catch(() => { }); if (dict && dict.prime) dict.prime(); $("vw").hidden = $("vb").hidden = true; ui(); paint();
  }, close, useDict, useClaudeMic: d => { useDict(claudeMic(d)); paint(); }, best, gap: z => { if (on) $("vmt").textContent = z ? "रुको…" : held ? "बोलते रहो…" : "सुन रहा हूँ"; }, useAI: z => { ai = z; if (!$("say").hidden) paint(); }, redraw: () => { if (!$("say").hidden) paint(); } };
}
