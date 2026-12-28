/* Gemini: APK और website के लिए. key सिर्फ़ इसी फ़ोन में रहती है; आवाज़ का टुकड़ा और माला की हालत Google को जाती है */
const KEY = "prachi-gem-key", URL0 = "https://generativelanguage.googleapis.com/v1beta/models/", MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
export const getKey = () => { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } }, setKey = k => { try { k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); } catch (e) { } };
const fail = (code, message) => Object.assign(new Error(message || code), { code });
let first = 0; const plain = new Set();
export async function gemJson(text, { audio, signal, key } = {}) {
  key = key || getKey(); let lastE = fail("upstream_error");
  for (let n = 0; n < MODELS.length; n++) {
    const m = MODELS[(first + n) % MODELS.length], parts = [{ text }]; if (audio) parts.push({ inline_data: { mime_type: "audio/wav", data: audio } });
    for (let go = 0; go < 2; go++) {
      const generationConfig = { responseMimeType: "application/json", temperature: .1 }; if (!plain.has(m)) generationConfig.thinkingConfig = { thinkingLevel: "minimal" };
      let r, j; try { r = await fetch(URL0 + m + ":generateContent", { method: "POST", signal, headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig }) }); j = await r.json(); } catch (e) { if (signal && signal.aborted) throw e; throw fail("network"); }
      if (r.ok) { const t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(p => !p.thought).map(p => p.text || "").join(""); first = MODELS.indexOf(m); try { return JSON.parse(t.replace(/^```\w*|```$/g, "").trim()); } catch (e) { lastE = fail("bad"); break; } }
      const msg = (j.error && j.error.message) || ""; if (r.status === 400 && /think/i.test(msg) && !plain.has(m)) { plain.add(m); continue; }
      if (r.status === 401 || r.status === 403 || /api key/i.test(msg)) throw fail("bad_key", msg); lastE = fail(r.status === 429 ? "rate_limited" : "upstream_error", msg); break;
    }
  }
  throw lastE;
}
/* माइक: स्क्रीन खुली हो तब तैयार रहता है, पर बटन दबे होने पर ही आवाज़ रखता है. रुकने पर टुकड़ा भेजता है ताकि बोलते-बोलते माला बने */
export function gemMic(onPiece) {
  const RATE = 16000; let stream = null, ctx = null, node = null, take = false, buf = [], pre = [], voiced = 0, quiet = 0, noise = .006, opening = null;
  const wav = L => { let n = 0; for (const a of L) n += a.length; const k = ctx.sampleRate / RATE, m = Math.floor(n / k), all = new Float32Array(n), d = new DataView(new ArrayBuffer(44 + m * 2)); let o = 0; for (const a of L) { all.set(a, o); o += a.length; } const s = (p, t) => { for (let i = 0; i < t.length; i++) d.setUint8(p + i, t.charCodeAt(i)); }; s(0, "RIFF"); d.setUint32(4, 36 + m * 2, true); s(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, RATE, true); d.setUint32(28, RATE * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, "data"); d.setUint32(40, m * 2, true); for (let i = 0; i < m; i++) { const a = Math.floor(i * k), b = Math.max(a + 1, Math.floor((i + 1) * k)); let v = 0; for (let j = a; j < b && j < n; j++) v += all[j]; v /= b - a; d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true); } const u = new Uint8Array(d.buffer); let t = ""; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(t); };
  const cutNow = () => { const L = buf, v = voiced; buf = []; voiced = quiet = 0; if (v >= .18) onPiece(wav(L)); };
  function on(e) {
    const a = new Float32Array(e.inputBuffer.getChannelData(0)), sec = a.length / ctx.sampleRate; let p = 0; for (const x of a) p += x * x; p = Math.sqrt(p / a.length); const loud = p > Math.max(.01, noise * 2.6); if (!loud) noise = noise * .95 + p * .05;
    if (!take) { pre.push(a); while (pre.length * sec > .35) pre.shift(); return; } buf.push(a); if (loud) { voiced += sec; quiet = 0; } else quiet += sec;
    if (voiced >= .35 && quiet >= .75 || buf.length * sec > 22) cutNow(); else if (voiced < .18 && buf.length * sec > 1.5) buf = buf.slice(-Math.ceil(.4 / sec));
  }
  for (const n of ["touchend", "click"]) document.addEventListener(n, () => { if (ctx && ctx.state !== "running") ctx.resume().catch(() => { }); }, { passive: true });
  const open = () => { if (stream) { ctx.resume(); return Promise.resolve(); } return opening = opening || navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(s => { stream = s; ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); node = ctx.createScriptProcessor(2048, 1, 1); node.onaudioprocess = on; ctx.createMediaStreamSource(s).connect(node); node.connect(ctx.destination); s.getAudioTracks()[0].onended = kill; }).finally(() => { opening = null; }); };
  function kill() { take = false; buf = []; pre = []; if (node) node.disconnect(); if (stream) stream.getTracks().forEach(t => t.stop()); if (ctx) ctx.close().catch(() => { }); stream = ctx = node = null; }
  return { open, kill, ready: () => !!stream, start: () => { buf = pre; pre = []; voiced = quiet = 0; take = true; if (ctx) ctx.resume(); }, stop: () => { if (!take) return; setTimeout(() => { take = false; if (ctx) cutNow(); }, 180); } };
}
