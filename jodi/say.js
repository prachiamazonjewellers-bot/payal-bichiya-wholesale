/* बोलकर माला: माइक खुला रहता है, और हर सुने हुए शब्द पर माला उसी पल दोबारा बनती है */
import { runAll, blank, norm } from "./voice.js";
export function setup(q) {
  const { $, el, btn, S, toast, pathOf, len, defMm, noMm, kindOf, kinds, geo, scene, newView, zoomTo, gestures, zoomBar, addMala, put, rebuild, goTo, recipe, BOT, off, sizeTo, openBig, save, still, okPat } = q;
  const KEY = "prachi-say", TOP = 15, SR = window.SpeechRecognition || window.webkitSpeechRecognition, droid = /Android/i.test(navigator.userAgent), c = $("vc"), v = newView();
  let base = blank(), cur = base, old = [], live = [], cut = 0, words = 0, fxn = 0, saved = null, on = false, rec = null, follow = true, lock = null, lastN = 0, wait = 300, typed = false, fails = 0;
  const penOf = s => { const b = BOT().find(x => x.id === s.pen) || q.curPen(); return s.ps ? { ...b, s: s.ps } : b; };
  const unit = (s) => { const P = pathOf(geo(penOf(s)).gap, s.sz); return [P, P.L / (s.sz / 2)]; };
  const place = s => { const [P, u] = unit(s), o = []; let a = 1; for (const z of s.seq) { const l = z.t === "c" ? z.in * u : len(z); if (z.t === "b") o.push({ k: z.k, c: z.c, mm: z.mm, s: P.L - a - l / 2 }); a += l; } return { P, o, a }; };
  const X = {
    own: () => kinds().map(k => [k, kindOf(k).n]), mm: defMm, fix: (k, m) => k !== "xt" && noMm(k) ? defMm(k) : m,
    ps: id => (BOT().find(x => x.id === id) || q.curPen()).s,
    fits: (seq, s) => { const p = place({ ...s, seq }); return p.a <= p.P.L - TOP && p.o.length <= 85; },
    name: z => z.e === "tyre" || z.k === "xt" ? ({ red: "लाल", silver: "सिल्वर" }[z.c || z.col] || "काला") + " टायर" + (z.mm ? " " + z.mm + " mm" : "") : z.e === "chid" ? "चिड़" : kindOf(z.k).n + (z.mm && !noMm(z.k) ? " " + z.mm + " mm" : ""),
    pend: (id, z) => { const L = BOT(), i = L.findIndex(x => x.id === (id || q.curPen().id)); if (z.no) return L.find(x => +(x.c.match(/\d+/) || [])[0] === z.no); if (z.words) return L.find(x => z.words.some(w => norm(x.n).split(/[\s,]+/).includes(w))); for (let k = 1; k <= L.length; k++) { const x = L[(i + k) % L.length]; if (!off(x)) return x; } return null; }
  };
  const pat = s => { const p = place(s); return { col: s.col, lines: s.lines, bead: "round", grp: 1, sets: 0, run: 0, xt: "none", items: p.o.map(z => ({ k: z.k, c: z.c, mm: z.mm, f: Math.max(0, Math.min(1, z.s / p.P.L)) })) }; };
  let dq = 0; const draw = () => { cancelAnimationFrame(dq); dq = requestAnimationFrame(async () => { if ($("say").hidden) return; sizeTo(cur.sz); const p = place(cur), n = p.o.length; await scene(c, v, pat(cur), penOf(cur), n && hot ? new Set([0]) : null); }); };
  let hot = 0, ht = 0; const focus = () => { const p = place(cur), i = p.o.length - 1; if (!follow || still && v.z === 1) return; const a = p.P.at(i < 0 ? p.P.L - 12 : p.o[i].s); if (v.k) zoomTo(v, 2.1, a[0] * .45, a[1] + 6); };
  function paint() {
    const n = cur.seq.length; if (n !== lastN) { hot = 1; clearTimeout(ht); ht = setTimeout(() => { hot = 0; draw(); }, 1400); lastN = n; focus(); }
    const L = $("vl"); L.textContent = ""; const all = [...old, ...live].filter(z => z[0]).slice(-12).reverse(); for (const [t, e] of all) L.append(el("li", e ? "no" : "", t)); $("vtip").hidden = all.length > 0;
    const r = recipe(pat(cur), cur.sz), [, u] = unit(cur), left = Math.max(0, (unit(cur)[0].L - TOP - place(cur).a) / u); $("vi").textContent = [cur.sz + " इंच", r.chid, r.moti, r.cry, "एक तरफ " + (Math.round(left * 2) / 2) + " इंच जगह बाकी"].filter(Boolean).join(" · ");
    $("vu").disabled = !cur.h.length; $("vs").disabled = !place(cur).o.length; draw();
  }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...cur, h: cur.h.slice(-15), saved })); } catch (e) { } };
  /* text = इस बार का पूरा सुना हुआ, fin = जितना पक्का हो चुका */
  function hear(text, fin) {
    const w = text.trim().split(/\s+/).filter(Boolean); words = w.length; const t = w.slice(cut).join(" "); $("vh").textContent = t.split(" ").slice(-14).join(" ") || (on ? "बोलिए, सुन रहा हूँ…" : ""); $("vh").classList.toggle("dim", !t);
    const r = runAll(base, t, X, text !== fin); cur = r.s; live = r.log.slice(); if (r.bad.length) live.push(["समझ नहीं आया: " + r.bad.slice(-3).join(", "), 1]); paint(); keep();
    const f = runAll(base, fin.trim().split(/\s+/).slice(cut).join(" "), X).fx; while (fxn < f.length) act(f[fxn++]);
  }
  function commit() { base = cur; old = [...old, ...live].slice(-12); live = []; cut = words; fxn = 0; keep(); }
  function act(f) {
    if (f.act === "stop") { stop(); toast("सुनना बंद"); } else if (f.act === "zoom") { if (f.z === "all") { follow = false; zoomTo(v, 1, 0, 0); } else { follow = f.z === "in"; const p = place(cur), i = p.o.length - 1, a = p.P.at(i < 0 ? p.P.L - 12 : p.o[i].s); zoomTo(v, v.z * (f.z === "in" ? 1.6 : .6), a[0] * .45, a[1]); } draw(); }
    else if (f.act === "save") store(); else if (f.act === "list") { if (store()) { close(); save(); } } else if (f.act === "3d") { if (store()) { stop(); openBig(); } }
  }
  function store() {
    if (!place(cur).o.length) { toast("पहले मोती लगाओ"); return false; } const p = pat(cur); if (!okPat(p)) { toast("सेव नहीं हुई"); return false; }
    if (saved && S.mala[saved]) put("mala", saved, { ...S.mala[saved], p }); else saved = addMala(p, "बोलकर बनाई"); const b = penOf(cur); if (cur.ps) put("name", b.id, { ...(S.name[b.id] || {}), s: cur.ps });
    sizeTo(cur.sz); q.free(); rebuild(saved); goTo(b.id); keep(); toast(S.mala[saved].c + " सेव हो गई"); return true;
  }
  const wasClear = () => { if (saved && !cur.seq.length) saved = null; };
  /* माइक */
  function ui() { $("vm").classList.toggle("live", on); $("vm").setAttribute("aria-pressed", on); $("vmt").textContent = on ? "सुन रहा हूँ, रोकने के लिए दबाओ" : "दबाओ और बोलते जाओ"; if (!on) $("vh").textContent = ""; else hear("", ""); }
  function blocked(m) { on = false; ui(); $("vw").hidden = false; $("vw").textContent = m; }
  function start() {
    if (!SR) return blocked("यहाँ माइक वाला बटन नहीं चलता। नीचे के डिब्बे में कीबोर्ड का माइक दबाकर बोलो, माला वैसे ही बनेगी।"); $("vw").hidden = true; on = true; fails = 0; commit(); cut = words = 0; ui(); listen(); try { navigator.wakeLock.request("screen").then(l => { lock = l; }, () => { }); } catch (e) { }
  }
  function listen() {
    if (!on) return; const r = rec = new SR(); r.lang = "hi-IN"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; const t0 = Date.now(); let got = false;
    r.onresult = e => {
      if (rec !== r) return; got = true; const seg = []; for (let i = 0; i < e.results.length; i++) { const a = e.results[i], t = a[0].transcript.trim(), f = a.isFinal; if (!t) continue; const p = seg[seg.length - 1]; if (droid && p && t.startsWith(p.t) && (t.length > p.t.length || !p.c)) seg[seg.length - 1] = { t, f, c: a[0].confidence }; else seg.push({ t, f, c: a[0].confidence }); }
      let n = 0; while (n < seg.length && seg[n].f) n++; hear(seg.map(z => z.t).join(" "), seg.slice(0, n).map(z => z.t).join(" "));
    };
    r.onerror = e => { if (rec !== r) return; if (e.error === "not-allowed" || e.error === "service-not-allowed") blocked("माइक की इजाज़त नहीं मिली। Chrome में ताले के निशान पर दबाकर माइक चालू करो, या नीचे के डिब्बे में कीबोर्ड के माइक से बोलो।"); else if (e.error === "audio-capture") blocked("माइक नहीं मिला।"); else if (e.error === "network") fails++; };
    r.onend = () => { if (rec !== r) return; commit(); cut = words = 0; if (!on) return; if (Date.now() - t0 < 700 && !got) fails++; else if (got) fails = 0; if (fails > 4) return blocked("आवाज़ नहीं पहुँच रही। इंटरनेट देखकर माइक फिर दबाओ।"); setTimeout(() => { if (on && rec === r) listen(); }, wait); };
    try { r.start(); } catch (e) { blocked("माइक शुरू नहीं हुआ, फिर दबाओ।"); }
  }
  function stop() { const r = rec; rec = null; on = false; commit(); cut = words = 0; if (r) try { r.abort(); } catch (e) { } if (lock) { lock.release().catch(() => { }); lock = null; } ui(); }
  /* हाथ से दबाया बटन भी बोली जैसा ही काम करता है */
  const hand = t => { commit(); const r = runAll(base, t, X); cur = r.s; live = r.log; commit(); paint(); r.fx.forEach(act); };
  $("vm").onclick = () => on ? stop() : start(); $("vu").onclick = () => hand("वापस लो"); $("vp").onclick = () => hand("अगला पेंडल लगाओ"); $("vn").onclick = () => { hand("नई माला बनाओ"); wasClear(); }; $("vs").onclick = store; $("v3").onclick = () => act({ act: "3d" });
  const box = $("vt"); box.oninput = () => { if (on) stop(); if (!typed) { commit(); cut = words = 0; typed = true; } hear(box.value, ""); }; const done = () => { if (!typed) return; const t = box.value; hear(t, t); typed = false; commit(); cut = words = 0; box.value = ""; $("vh").textContent = ""; }; $("vf").onsubmit = e => { e.preventDefault(); done(); }; box.onblur = done;
  function close() { if (typed) done(); if (on || rec) stop(); $("say").hidden = true; }
  $("vx").onclick = close; document.addEventListener("visibilitychange", () => { if (document.hidden && on) stop(); });
  gestures(c, () => v, () => { follow = false; draw(); }); $("vv").append(zoomBar(() => v, () => { follow = false; draw(); }, () => { const p = place(cur), i = p.o.length - 1; const a = p.P.at(i < 0 ? p.P.L - 26 : p.o[i].s); return [a[0], a[1]]; }));
  new ResizeObserver(draw).observe($("vv"));
  return { open() {
    try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.seq) && !cur.seq.length) { saved = o.saved || null; delete o.saved; base = cur = { ...blank(), ...o }; } } catch (e) { }
    if (!cur.pen) base = cur = { ...cur, pen: q.curPen().id }; if (!cur.seq.length && !cur.h.length) base = cur = { ...cur, sz: q.size() }; lastN = cur.seq.length; follow = true; $("say").hidden = false; $("vw").hidden = true; ui(); paint();
  }, close, redraw: () => { if (!$("say").hidden) paint(); } };
}
