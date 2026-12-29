/* शेयर: फ़ोटो (jpg), घूमता वीडियो (mp4), घुमाने वाला 3D पेज (html), 3D मॉडल (stl). भाव किसी में नहीं जाता */
const KEEP = ["k", "z", "l", "mm", "g", "pen", "pw", "five", "red", "sc", "mini", "pp", "xk", "tk", "x", "chalu", "h", "mid", "twist", "ring", "m", "cu"];
const clean = d => { const r = {}; for (const k of KEEP) if (d[k] !== undefined) r[k] = d[k]; if (r.cu) { r.cu = JSON.parse(JSON.stringify(r.cu)); for (const k in r.cu) for (const c in r.cu[k]) for (const p of ["rs", "ct", "kg", "n"]) delete r.cu[k][c][p]; } return r; };
const wait = () => new Promise(r => setTimeout(r));

export function setupShare({ $, bg, use, tone }) {
  let cv = null, eng = null, opt = null, cur = null, job = 0, all = 0, out = null, url = "";
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const btn = (x, c, f) => { const b = el("button", c, x); b.type = "button"; b.onclick = f; return b; };
  async function engine(w, h) {
    const { create, prep, LOOK } = await import("./g3.js"); LOOK.tone = tone(); await prep(cur.d); if (!eng) { cv = document.createElement("canvas"); opt = { size: { width: w, height: h }, dpr: 1, still: true }; eng = create(cv, opt); }
    opt.size = { width: w, height: h }; eng.show(clean(cur.d)); eng.view(cur.d.ring || all ? "all" : "low", true); return eng;
  }
  // पीछे का कपड़ा, जो रंग ऊपर चुना है वही
  function back(w, h) {
    const c = document.createElement("canvas"), n = document.createElement("canvas"); c.width = w; c.height = h; n.width = n.height = 256;
    const q = c.getContext("2d"), [a, b] = bg(), g = q.createRadialGradient(w / 2, h * .35, 0, w / 2, h * .35, h * .75); g.addColorStop(0, a); g.addColorStop(1, b); q.fillStyle = g; q.fillRect(0, 0, w, h);
    const m = n.getContext("2d"), im = m.createImageData(256, 256); for (let i = 3; i < im.data.length; i += 4) im.data[i] = Math.random() * 26; m.putImageData(im, 0, 0); q.fillStyle = q.createPattern(n, "repeat"); q.fillRect(0, 0, w, h); return c;
  }
  function label(q, w, h) { const s = w / 720, t = cur.t; q.font = `700 ${26 * s}px -apple-system,"Noto Sans Devanagari",sans-serif`; const tw = q.measureText(t).width + 36 * s, x = 24 * s, y = h - 72 * s; q.fillStyle = "#ffffffe6"; q.beginPath(); if (q.roundRect) q.roundRect(x, y, tw, 48 * s, 24 * s); else q.rect(x, y, tw, 48 * s); q.fill(); q.fillStyle = "#111"; q.textBaseline = "middle"; q.fillText(t, x + 18 * s, y + 25 * s); }
  const blob = (c, t, k) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error("blob")), t, k));

  /* कैमरे जैसा फ़ोकस: ज़रा-ज़रा सरके कई चित्रों का औसत. सामने का साफ़ रहता है, पीछे का नरम */
  const RAY = [[0, 0], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7], [1, 0], [-1, 0], [0, 1], [0, -1]];
  function shoot(q, e, yaw, w, h, n, f) { const t = shoot.c = shoot.c || document.createElement("canvas"); if (t.width !== w || t.height !== h) { t.width = w; t.height = h; } const k = t.getContext("2d"); k.globalCompositeOperation = "copy"; for (let i = 0; i < n; i++) { e.turn(yaw, RAY[i][0] * f, RAY[i][1] * f); q.globalAlpha = 1 / (i + 1); k.globalAlpha = 1; k.drawImage(shoot.bk, 0, 0); k.globalCompositeOperation = "source-over"; k.drawImage(cv, 0, 0, w, h); k.globalCompositeOperation = "copy"; q.drawImage(t, 0, 0); } q.globalAlpha = 1; }
  async function photo() {
    const w = 1080, h = 1440, e = await engine(w, h), c = back(w, h), q = c.getContext("2d"); shoot.bk = back(w, h); shoot(q, e, .16, w, h, 9, .032); label(q, w, h); return { b: await blob(c, "image/jpeg", .92), x: "jpg" };
  }
  async function video(say, live) {
    const w = 720, h = 1280, fps = 30, N = 180, e = await engine(w, h), bk = back(w, h), c = document.createElement("canvas"), q = c.getContext("2d"); c.width = w; c.height = h;
    const frame = i => { shoot.bk = bk; shoot(q, e, Math.sin(i / N * Math.PI * 2) * 1.05, w, h, 3, .014); label(q, w, h); };
    let cfg = null; if (self.VideoEncoder) for (const codec of ["avc1.64001f", "avc1.4d001f", "avc1.42001f"]) { const k = { codec, width: w, height: h, bitrate: 6e6, framerate: fps }; try { if ((await VideoEncoder.isConfigSupported(k)).supported) { cfg = k; break; } } catch (x) { } }
    if (cfg) {
      const { Muxer, ArrayBufferTarget } = await import("./mp4-muxer.js"); let bad = null; const mx = new Muxer({ target: new ArrayBufferTarget(), video: { codec: "avc", width: w, height: h, frameRate: fps }, fastStart: "in-memory" }), en = new VideoEncoder({ output: (a, m) => mx.addVideoChunk(a, m), error: x => { bad = x; } }); en.configure(cfg);
      for (let i = 0; i < N; i++) { if (!live()) { en.close(); return null; } if (bad) throw bad; frame(i); const f = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); en.encode(f, { keyFrame: i % 30 === 0 }); f.close(); say(i / N); do await wait(); while (en.encodeQueueSize > 6 && !bad); }
      await en.flush(); if (bad) throw bad; en.close(); mx.finalize(); return { b: new Blob([mx.target.buffer], { type: "video/mp4" }), x: "mp4" };
    }
    const type = ["video/mp4", "video/webm"].find(t => self.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (!type) throw Error("novideo");
    const P = [], R = new MediaRecorder(c.captureStream(fps), { mimeType: type, videoBitsPerSecond: 6e6 }), end = new Promise(r => { R.onstop = r; }); R.ondataavailable = a => P.push(a.data); frame(0); R.start(); const t0 = performance.now();
    for (let t = 0; t < 6000 && live(); t = performance.now() - t0) { frame(t / 6000 * N); say(t / 6000); await new Promise(requestAnimationFrame); }
    R.stop(); await end; return live() ? { b: new Blob(P, { type }), x: type.slice(6) } : null;
  }
  async function stl() { const e = await engine(300, 400); await wait(); return { b: new Blob([e.stl()], { type: "model/stl" }), x: "stl" }; }
  // एक ही फ़ाइल में पूरा 3D: सामने वाला Chrome या Safari में खोले, इंटरनेट भी नहीं चाहिए
  async function page() {
    const src = {}; for (const f of ["three.module.min.js", "pen.js", "motigeo.js", "g3.js"]) { const r = await fetch("./" + f); if (!r.ok) throw Error(f); src[f] = await r.text(); }
    const pn = {}; if (cur.d.pen) { const f = "pn/" + (cur.d.pen === "pendal" ? "pendal" : "katori") + ".webp", b = await (await fetch(f)).blob(); pn[f] = await new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result); x.readAsDataURL(b); }); } const js = x => JSON.stringify(x).replace(/</g, "\\u003c"), [a, b] = bg(), esc = x => x.replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
    const boot = `globalThis.PNX=${js(pn)};const S=${js(src)},D=${js(clean(cur.d))},U={};for(const f in S){let t=S[f];for(const k in U)t=t.split('"./'+k+'"').join(JSON.stringify(U[k]));U[f]=URL.createObjectURL(new Blob([t],{type:"text/javascript"}))}
import(U["g3.js"]).then(async({create,prep,LOOK})=>{LOOK.tone=${js(tone())};await prep(D);const a=create(document.getElementById("c")),v=D.ring?"all":"low";a.show(D);a.view(v,true);a.spin(true);addEventListener("resize",()=>a.size());document.getElementById("a").onclick=()=>a.view("all");document.getElementById("l").onclick=()=>a.view(v);document.getElementById("m").textContent="उंगली से घुमाओ, दो उंगली से ज़ूम करो"}).catch(()=>{document.getElementById("m").textContent="यहाँ 3D नहीं खुला। फ़ाइल को Chrome में खोलो।"})`;
    const html = `<!DOCTYPE html><html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cur.t)}</title><style>html,body{margin:0;height:100%;overflow:hidden;background:radial-gradient(90% 60% at 50% 35%,${a},${b});font:600 14px -apple-system,"Noto Sans Devanagari",sans-serif;color:#111}#w{position:fixed;inset:0 0 110px}canvas{width:100%;height:100%;display:block;touch-action:none}h1,p{position:fixed;margin:0;background:#ffffffe0;border-radius:99px;padding:6px 14px;font-size:15px}h1{left:14px;top:14px}p{left:50%;transform:translateX(-50%);bottom:74px;font-size:12px;white-space:nowrap}div.b{position:fixed;left:14px;right:14px;bottom:16px;display:flex;gap:10px}button{flex:1;min-height:46px;border:0;border-radius:99px;background:#fff;color:#111;font:inherit}</style></head><body><div id="w"><canvas id="c"></canvas></div><h1>${esc(cur.t)}</h1><p id="m">3D खुल रहा है। न खुले तो फ़ाइल को Chrome में खोलो।</p><div class="b"><button id="l">मोती वाला हिस्सा</button><button id="a">पूरी माला</button></div><script>${boot}<\/script></body></html>`;
    return { b: new Blob([html], { type: "text/html" }), x: "html" };
  }
  async function real() { const r = await fetch(cur.src); if (!r.ok) throw Error("photo"); const b = await r.blob(), i = await createImageBitmap(b), c = document.createElement("canvas"), k = Math.min(1, 2400 / Math.max(i.width, i.height)); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return { b: await blob(c, "image/jpeg", .92), x: "jpg", n: "-asli" }; }

  const P = $("shs"), put = (...a) => { const d = el("div"); d.append(...a); P.textContent = ""; P.append(d); P.hidden = false; };
  const free = () => { if (url) URL.revokeObjectURL(url); url = ""; out = null; }, shut = () => { job++; free(); P.hidden = true; if (cur && cur.from && cur.from.isConnected) cur.from.focus({ preventScroll: true }); };
  P.onclick = e => { if (e.target === P) shut(); }; addEventListener("keydown", e => { if (e.key === "Escape" && !P.hidden) shut(); });
  const KIND = [["फ़ोटो", "WhatsApp, स्टेटस, कैटलॉग के लिए", photo], ["वीडियो", "6 सेकंड, माला दोनों तरफ़ घूमती हुई", video], ["घुमाने वाला 3D", "सामने वाला खुद उंगली से घुमाए, Chrome में खुलता है", page], ["3D मॉडल (STL)", "कंप्यूटर या 3D प्रिंट वाले के लिए, बिना रंग का", stl]];
  function menu() {
    free(); const seg = el("div", "seg"); if (!cur.d.ring) [["मोती वाला हिस्सा", 0], ["पूरी माला, इंच के साथ", 1]].forEach(([t, v]) => { const b = btn(t, all === v ? "on" : "", () => { all = v; seg.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); }); seg.append(b); });
    const L = el("div", "shl"); for (const [t, m, f] of [...KIND, ...(cur.src ? [["असली फ़ोटो", "जो फ़ोटो तुमने लगाई है", real]] : [])]) { const b = btn("", "s", () => make(t, f)); b.append(el("b", 0, t), el("small", 0, m)); L.append(b); }
    put(el("p", 0, cur.t + ": क्या भेजना है?"), ...(cur.d.ring ? [] : [el("label", 0, "फ़ोटो और वीडियो में क्या दिखे"), seg]), L, el("p", "mu", "भाव किसी में नहीं जाएगा।"), btn("बंद करो", "s wd", shut)); const f = P.querySelector("button"); if (f) f.focus();
  }
  async function make(t, f) {
    const j = ++job, bar = el("i"), w = el("div", "shp"), m = el("p", 0, t + " बन रहा है…"); w.append(bar); m.setAttribute("role", "status"); put(m, w, btn("रोको", "s wd", () => { job++; menu(); })); await new Promise(r => setTimeout(r, 40));
    try { const r = await f(x => { bar.style.width = Math.round(x * 100) + "%"; }, () => j === job); if (j !== job || !r) return; out = r; ready(t); }
    catch (e) { if (j === job) put(el("p", 0, f === video ? "इस फ़ोन में वीडियो नहीं बन पाया। फ़ोटो या घुमाने वाला 3D भेज दो।" : t + " नहीं बन पाया। दोबारा कोशिश करो।"), btn("वापस", "s wd", menu)); }
  }
  function ready(t) {
    const name = (cur.t.split(",")[0].replace(/[^\w-]+/g, "") || "mala") + (out.n || "") + "." + out.x, mb = out.b.size / 1048576, A = [el("p", 0, t + " तैयार है")]; url = URL.createObjectURL(out.b);
    if (out.x === "jpg") { const i = el("img", "shi"); i.src = url; i.alt = t; A.push(i); } else if (/mp4|webm/.test(out.x)) { const v = el("video", "shi"); Object.assign(v, { src: url, muted: true, loop: true, autoplay: true, playsInline: true, controls: true }); v.setAttribute("playsinline", ""); A.push(v); }
    const st = el("p", "mu", (mb < .1 ? "0.1" : mb.toFixed(1)) + " MB, " + name); st.setAttribute("role", "status");
    const go = btn("भेजो या सेव करो", "p", async () => {
      go.disabled = true; const d = await use(); if (!d) { st.textContent = "यहाँ से फ़ाइल नहीं निकलती। इस पेज को Claude ऐप या claude.ai में खोलो।"; go.disabled = false; return; }
      try { await d.save({ filename: name, data: out.b }); st.textContent = "हो गया। शीट में WhatsApp चुनो, या सेव हुई फ़ाइल WhatsApp में लगाओ।"; }
      catch (e) { st.textContent = { declined: "नहीं भेजा। भेजना हो तो फिर दबाओ।", rate_limited: "थोड़ा रुककर फिर दबाओ।", host_unavailable: "इस ऐप से फ़ाइल सेव नहीं होती। पेज को ब्राउज़र में claude.ai पर खोलो।", too_large: "फ़ाइल बहुत बड़ी है। फ़ोटो या वीडियो भेजो।" }[e && e.code] || "फ़ाइल नहीं निकली, फिर से दबाओ।"; }
      go.disabled = false;
    });
    put(...A, st, go, btn("कुछ और भेजो", "s wd", menu), btn("बंद करो", "s wd", shut)); go.focus();
  }
  return (d, t, src, from) => { cur = { d, t, src, from }; menu(); };
}
