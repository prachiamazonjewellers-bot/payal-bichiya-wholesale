/* बैकअप: भाव, स्कैन, बदले हुए डिज़ाइन और जोड़ी चीज़ें एक फ़ाइल में. वेबसाइट पर AI की key भी यहीं से */
const KEYS = { st: "gathai-rate-3", scan: "gathai-rate-scan", edit: "gathai-rate-edit", cu: "gathai-rate-cu" };
export function setupKeep({ $, use }) {
  const P = $("pk1"), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, btn = (x, c, f) => { const b = el("button", c, x); b.type = "button"; b.onclick = f; return b; }, shut = () => { P.hidden = true; }, sheet = (...a) => { const d = el("div"); d.append(...a); P.textContent = ""; P.append(d); P.hidden = false; P.onclick = null; };
  const get = k => { try { return JSON.parse(localStorage.getItem(KEYS[k])); } catch (e) { return null; } }, url = b => new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result); x.readAsDataURL(b); });
  async function save(msg) {
    const o = { app: "gathai", v: 1 }; for (const k in KEYS) o[k] = get(k); if (window.photos) { o.ph = {}; try { for (const [k, b] of await window.photos.all()) o.ph[k] = await url(b); } catch (e) { } }
    const d = await use(); if (!d) { msg.textContent = "यहाँ से फ़ाइल नहीं निकलती। पेज को Claude ऐप या ब्राउज़र में खोलो।"; return; }
    try { await d.save({ filename: "gathai-backup.json", data: new Blob([JSON.stringify(o)], { type: "application/json" }) }); msg.textContent = "बैकअप निकल गया। इसे Files में या खुद को WhatsApp पर रख लो। इसमें तुम्हारे भाव हैं, किसी और को मत भेजना।"; } catch (e) { msg.textContent = e && e.code === "declined" ? "बैकअप नहीं निकाला।" : "बैकअप नहीं निकला, फिर से दबाओ।"; }
  }
  async function load(f, msg) {
    let o; try { o = JSON.parse(await f.text()); } catch (e) { } if (!o || o.app !== "gathai") { msg.className = "er"; msg.textContent = "ये गठाई का बैकअप नहीं है।"; return; }
    /* जो पहले से है वो रहता है, एक जैसी चीज़ में बैकअप वाली लगती है */
    const mix = (k, id) => { const M = new Map(); for (const L of [get(k), o[k]]) if (Array.isArray(L)) for (const x of L) if (x) M.set(id(x), x); return [...M.values()]; };
    try { if (o.st && typeof o.st === "object") localStorage.setItem(KEYS.st, JSON.stringify({ ...(get("st") || {}), ...o.st })); localStorage.setItem(KEYS.scan, JSON.stringify(mix("scan", x => x.id))); localStorage.setItem(KEYS.edit, JSON.stringify(mix("edit", x => x.c))); localStorage.setItem(KEYS.cu, JSON.stringify(mix("cu", x => x.k + x.c))); if (window.photos && o.ph) for (const k in o.ph) if (/^data:image\/jpeg;base64,/.test(o.ph[k])) await window.photos.put(k, await (await fetch(o.ph[k])).blob()); location.reload(); } catch (e) { msg.className = "er"; msg.textContent = "फ़ोन में जगह कम है, पूरा बैकअप नहीं लगा।"; }
  }
  function backup() {
    const m = el("p", "mu", "भाव, स्कैन, बदले हुए डिज़ाइन और जोड़ी हुई चीज़ें, सब एक फ़ाइल में।"), l = el("label", "fb", "बैकअप वापस लाओ"), i = el("input"); m.setAttribute("role", "status"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = () => { if (i.files[0]) load(i.files[0], m); }; l.append(i); const g = btn("बैकअप निकालो", "p", () => save(m)); g.style.width = "100%"; sheet(el("p", 0, "बैकअप"), m, g, l, btn("बंद करो", "s wd", shut));
  }
  function ai() {
    const K = window.gemKey, i = el("input"), l = el("label", 0, "Gemini की key यहाँ पेस्ट करो"), m = el("p", "mu", K.get() ? "AI चालू है। माला और मोती स्कैन अपने आप होंगे।" : "माला और मोती की फ़ोटो अपने आप पढ़ने के लिए Google की key चाहिए। key सिर्फ़ इसी फ़ोन में रहती है।"), a = el("a", "s wd", "key यहाँ से लो"); m.setAttribute("role", "status"); i.id = "gk"; l.htmlFor = "gk"; i.type = "password"; i.autocomplete = "off"; a.href = "https://aistudio.google.com/apikey"; a.target = "_blank"; a.rel = "noopener"; a.style.cssText = "display:block;text-align:center;box-sizing:border-box";
    const g = btn("चालू करो", "p", async () => { const k = i.value.trim(); if (!k) return i.focus(); g.disabled = true; m.className = "mu"; m.textContent = "जाँच रहा हूँ…"; try { await K.set(k); i.value = ""; m.textContent = "AI चालू हो गया।"; } catch (e) { m.className = "er"; m.textContent = e.code === "bad_key" ? "key गलत है, पूरी कॉपी करके फिर डालो।" : e.code === "rate_limited" ? "Google की लिमिट अभी भरी है, थोड़ी देर बाद करो।" : "जाँच नहीं हो पाई, नेट देखकर फिर दबाओ।"; } g.disabled = false; }); g.style.width = "100%";
    sheet(el("p", 0, "फ़ोटो पढ़ने वाला AI"), m, l, i, g, a, el("p", "mu", "स्कैन करने पर फ़ोटो Google को जाती है।"), ...(K.get() ? [btn("AI बंद करो", "s wd", () => { K.clear(); ai(); })] : []), btn("बंद करो", "s wd", shut));
  }
  return { backup, ai };
}
