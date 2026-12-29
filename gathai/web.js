/* सिर्फ़ वेबसाइट के लिए: फ़ोटो इसी फ़ोन में, शेयर फ़ोन की शीट से, फ़ोटो पढ़ना Gemini से. भाव साइट में नहीं, सिर्फ़ इस फ़ोन में */
window.GWEB = 1; window.PHOTO = {};
(() => {
  const RATE = "gathai-rate-3", GK = "prachi-gem-key", MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"], err = (code, m) => Object.assign(new Error(m || code), { code });
  /* भाव वाला लिंक: # के बाद का हिस्सा किसी सर्वर को नहीं जाता */
  window.takeRates = text => { const m = /bhav=([\w-]+)/.exec(text || ""); if (!m) return false; try { const r = JSON.parse(atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))), o = JSON.parse(localStorage.getItem(RATE)) || {}, c = {}; for (const k in r) if (/^[a-z]\w{0,4}$/.test(k) && r[k] !== "" && +r[k] >= 0) c[k] = +r[k]; if (!c.pk) return false; o.r = { ...(o.r || {}), ...c }; localStorage.setItem(RATE, JSON.stringify(o)); return true; } catch (e) { return false; } };
  if (/bhav=/.test(location.hash)) { window.takeRates(location.hash); history.replaceState(null, "", location.pathname); }
  /* फ़ोटो IndexedDB में */
  const open = () => new Promise((ok, no) => { const q = indexedDB.open("gathai", 1); q.onupgradeneeded = () => q.result.createObjectStore("ph"); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }), act = async (mode, f) => { const d = await open(); try { return await new Promise((ok, no) => { const t = d.transaction("ph", mode), q = f(t.objectStore("ph")); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  const show = (id, b) => { PHOTO[id] = URL.createObjectURL(b); }, all = async () => { const k = await act("readonly", s => s.getAllKeys()), v = await act("readonly", s => s.getAll()); return k.map((x, i) => [x, v[i]]); };
  all().then(L => { if (!L.length) return; for (const [k, b] of L) show(k, b); dispatchEvent(new Event("photos")); }).catch(() => { });
  window.photos = { all, put: async (id, b) => { await act("readwrite", s => s.put(b, id)); show(id, b); } };
  const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = no; r.readAsDataURL(b); }), key = () => { try { return localStorage.getItem(GK) || ""; } catch (e) { return ""; } };
  async function ask(text, { images = [], signal } = {}, k = key()) {
    if (!k) throw err("no_key"); const parts = [{ text }]; for (const b of images) parts.push({ inline_data: { mime_type: "image/jpeg", data: await b64(b) } }); let last = err("upstream_error");
    for (const m of MODELS) { let r, j; try { r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent", { method: "POST", signal, headers: { "content-type": "application/json", "x-goog-api-key": k }, body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseMimeType: "application/json", temperature: .1 } }) }); j = await r.json(); } catch (e) { if (signal && signal.aborted) throw e; throw err("network"); }
      if (r.ok) { const t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(p => !p.thought).map(p => p.text || "").join(""); try { return JSON.parse(t.replace(/^```\w*|```$/g, "").trim()); } catch (e) { last = err("bad"); continue; } }
      const msg = j.error && j.error.message || ""; if (r.status === 401 || r.status === 403 || /api key/i.test(msg)) throw err("bad_key", msg); last = err(r.status === 429 ? "rate_limited" : "upstream_error", msg); } throw last;
  }
  window.gemKey = { get: key, clear: () => localStorage.removeItem(GK), set: async k => { await ask('सिर्फ़ यह JSON दो: {"ok":true}', {}, k); localStorage.setItem(GK, k); } };
  const KIT = {
    sample: { limits: async () => ({ images: !!key() }), json: (t, o) => ask(t, o) },
    assets: { upload: async b => { const id = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await photos.put(id, b); return { id }; } },
    downloads: { save: async ({ filename, data }) => { const b = data instanceof Blob ? data : new Blob([data]), f = new File([b], filename, { type: b.type || "application/octet-stream" }); if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return { status: "saved" }; } catch (e) { if (e.name === "AbortError") throw err("declined"); } } const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return { status: "saved" }; } }
  };
  window.claude = { use: async n => KIT[n] || null };
})();
