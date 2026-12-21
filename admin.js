/* एडमिन पेज: एक फ़ोटो = एक डिज़ाइन। एक साथ बहुत सारे डिज़ाइन, एक रेट या अलग-अलग रेट से */
{
let tab = 'add';
const PLUS = '<svg viewBox="0 0 24 24"><path d="M11 5h2v14h-2zM5 11h14v2H5z"/></svg>';
const BACK = '<svg viewBox="0 0 24 24"><path d="M15.4 4.6 8 12l7.4 7.4-1.4 1.4L5.2 12 14 3.2z"/></svg>';

function codeNums(cat){ return PRODUCTS.filter(p => p.category === cat).map(p => parseInt(String(p.code).replace(/\D/g,''))).filter(n => n); }
function nextCode(cat, plus = 0){
  const nums = codeNums(cat);
  return (cat === 'payal' ? 'P-' : 'B-') + ((nums.length ? Math.max(...nums) + 1 : (cat === 'payal' ? 101 : 201)) + plus);
}

/* ---------- फ़ोटो छोटी करना: एक बार खोलकर दो साइज़ ---------- */
async function shrink(file){
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }); }
  const W = src.width, H = src.height;
  const out = (max, q) => new Promise(res => {
    const k = Math.min(1, max / Math.max(W, H)), c = document.createElement('canvas');
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    c.toBlob(b => res(b), 'image/jpeg', q);
  });
  const big = await out(1280, .78), small = await out(480, .7);
  src.close && src.close();
  return { big, small };
}
async function uploadPhoto(file){
  const { big, small } = await shrink(file);
  const [m, t] = await Promise.all([store.upload(big, 'image'), store.upload(small, 'image')]);
  if (t.url) { m.thumb = t.url; m.tpath = t.path; } else m.tblob = t.blob;
  return m;
}
// एक साथ 4 फ़ोटो अपलोड
function queue(jobs, n = 4){ let i = 0; const run = async () => { while (i < jobs.length) { const j = jobs[i++]; await j(); } }; return Promise.all(Array.from({ length: n }, run)); }

/* ---------- होम: सिर्फ़ माल डालना ---------- */
let addCat = 'payal';
function renderHome(){
  const n = c => PRODUCTS.filter(p => p.category === c).length;
  $('#view').innerHTML = `
    <section class="hero"><h1>नया माल डालें</h1><p>3 आसान कदम</p></section>
    <div class="step"><span class="num">1</span><b>क्या डालना है?</b></div>
    <div class="pick2">
      ${Object.entries(CATS).map(([k,l]) => `<button class="pick${addCat===k?' on':''}" data-cat="${k}">
        <svg viewBox="0 0 24 24">${k==='payal' ? '<path d="M3 9c2 4 4 6 9 6s7-2 9-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="6" cy="15.5" r="1.6"/><circle cx="12" cy="18" r="1.6"/><circle cx="18" cy="15.5" r="1.6"/>' : '<ellipse cx="12" cy="15" rx="7" ry="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="8" r="3.2"/>'}</svg>
        <b>${l}</b><small>अभी ${n(k)} डिज़ाइन</small></button>`).join('')}
    </div>
    <div class="step"><span class="num">2</span><b>रेट कैसे डालना है? <small>(दबाते ही गैलरी खुलेगी)</small></b></div>
    <label class="way"><input type="file" accept="image/*" multiple data-mode="one">
      <span class="way-ico orange">₹</span>
      <span><b>सबका एक ही रेट</b><small>बहुत सारी ${CATS[addCat]} की फ़ोटो चुनें, फिर एक बार रेट लिखें</small></span><i>›</i></label>
    <label class="way"><input type="file" accept="image/*" multiple data-mode="each">
      <span class="way-ico blue">₹₹</span>
      <span><b>हर एक का अलग रेट</b><small>फ़ोटो चुनें, फिर हर फ़ोटो के नीचे उसका रेट लिखें</small></span><i>›</i></label>
    <div class="step"><span class="num">3</span><b>रेट लिखकर "सब सेव करें" दबाएँ</b></div>
    <p class="hint" style="margin:4px 4px 0">सेव होते ही माल ग्राहक वाले पेज पर दिखने लगेगा। पुराना माल देखने या बदलने के लिए नीचे "कैटलॉग" दबाएँ।</p>`;
  document.querySelectorAll('.pick').forEach(b => b.onclick = () => { addCat = b.dataset.cat; renderHome(); });
  document.querySelectorAll('.way input').forEach(inp => inp.onchange = () => { const f = [...inp.files]; inp.value = ''; if (f.length) bulkAdd(addCat, inp.dataset.mode, f); });
}

/* ---------- कैटलॉग: सारा माल ---------- */
let catCat = 'payal';
function renderCatalog(){
  const list = PRODUCTS.filter(p => p.category === catCat);
  $('#view').innerHTML = `
    <section class="hero"><h1>कैटलॉग</h1><p>किसी फ़ोटो पर दबाकर रेट बदलें, स्टॉक खत्म करें या हटाएँ</p></section>
    <div class="seg">${Object.entries(CATS).map(([k,l]) => `<button data-c="${k}" aria-pressed="${catCat===k}">${l} (${PRODUCTS.filter(p => p.category === k).length})</button>`).join('')}</div>
    <div class="grid">${list.map(p => `
      <a class="card" href="#e-${esc(p.id)}">
        <div class="ph">${p.media?.[0] ? mediaTag(p.media[0], '', true) : ''}${p.in_stock === false ? '<span class="badge out">स्टॉक खत्म</span>' : ''}<span class="badge code">${esc(p.code)}</span></div>
        <div class="meta">${rk(p) ? `<b>${esc(rateKgTxt(p))}</b>` : ''}${rp(p) ? `<span>${esc(ratePairTxt(p))}</span>` : ''}</div>
      </a>`).join('') || `<p class="empty">अभी कोई ${CATS[catCat]} नहीं। "डालें" टैब से फ़ोटो डालें।</p>`}</div>`;
  document.querySelectorAll('.seg [data-c]').forEach(b => b.onclick = () => { catCat = b.dataset.c; renderCatalog(); });
}

/* ---------- एक साथ बहुत सारे डिज़ाइन ---------- */
let bulkOpen = false;
function bulkAdd(cat, mode, files){
  const items = [];
  const st = { mode, kg: '', pair: '' };
  const sh = $('#sheet');
  bulkOpen = true;
  const addFiles = fs => {
    fs.filter(f => f.type.startsWith('image/')).forEach(f => {
      const it = { file: f, preview: URL.createObjectURL(f), kg: '', pair: '', status: 'wait', media: null };
      items.push(it);
      it.job = () => uploadPhoto(f).then(m => { if (it.removed) return store.removeMedia(m.path, m.tpath).catch(()=>{}); it.media = m; it.status = 'done'; }).catch(() => { it.status = 'fail'; }).finally(paintStatus);
    });
    if (fs.some(f => !f.type.startsWith('image/'))) toast('सिर्फ़ फ़ोटो जुड़ीं');
    queue(items.filter(i => i.status === 'wait' && !i.started).map(i => { i.started = true; return i.job; }));
  };
  const keep = () => { // टाइप किए रेट न खोएँ
    st.kg = $('#b-kg')?.value ?? st.kg; st.pair = $('#b-pair')?.value ?? st.pair;
    items.forEach((it, i) => { const k = $('#k' + i), p = $('#pr' + i); if (k) it.kg = k.value; if (p) it.pair = p.value; });
  };
  const paintStatus = () => {
    const done = items.filter(i => i.status === 'done').length, fail = items.filter(i => i.status === 'fail').length;
    const pb = $('#bProg'); if (!pb) return;
    pb.querySelector('i').style.width = (items.length ? (done + fail) / items.length * 100 : 0) + '%';
    $('#bStat').textContent = done === items.length ? `सारी ${items.length} फ़ोटो तैयार ✓` : `फ़ोटो अपलोड: ${done}/${items.length}` + (fail ? ` · ${fail} फ़ेल` : '');
    items.forEach((it, i) => { const el = $('#st' + i); if (el) { el.className = 'st ' + it.status; el.textContent = it.status === 'done' ? '✓' : it.status === 'fail' ? '!' : ''; } });
  };
  const draw = () => {
    sh.innerHTML = `
    <div class="sheet-top"><button class="icon-btn" id="bx">रद्द करें</button><b>${items.length} नई ${CATS[cat]}</b><span style="min-width:60px"></span></div>
    <div class="sheet-body bulk">
      <div class="seg"><button data-m="one" aria-pressed="${st.mode==='one'}">सबका एक रेट</button><button data-m="each" aria-pressed="${st.mode==='each'}">हर एक का अलग रेट</button></div>
      <div class="progress big-p" id="bProg"><i></i></div><p class="hint" id="bStat" style="margin:6px 2px 0"></p>
      ${st.mode === 'one' ? `
        <div class="rate-box">
          <b>सब ${items.length} ${CATS[cat]} का रेट</b>
          <div class="bins big"><label><small>किलो का रेट ₹</small><input id="b-kg" type="number" inputmode="decimal" value="${esc(st.kg)}" placeholder="जैसे 2200"></label>
          <label><small>जोड़ी का रेट ₹</small><input id="b-pair" type="number" inputmode="decimal" value="${esc(st.pair)}" placeholder="जैसे 95"></label></div>
        </div>
        <div class="bgrid">${items.map((it, i) => `<div class="bthumb"><img src="${esc(it.preview)}" alt="फ़ोटो ${i+1}"><span class="st" id="st${i}"></span><button type="button" class="x" data-rm="${i}" aria-label="हटाएँ">✕</button></div>`).join('')}</div>`
      : `
        <div class="bcards">${items.map((it, i) => `
          <div class="bcard">
            <div class="bthumb"><img src="${esc(it.preview)}" alt="फ़ोटो ${i+1}"><span class="st" id="st${i}"></span><span class="n">${i+1}/${items.length}</span><button type="button" class="x" data-rm="${i}" aria-label="हटाएँ">✕</button></div>
            <div class="bins big"><label><small>किलो का रेट ₹</small><input id="k${i}" type="number" inputmode="decimal" value="${esc(it.kg)}" placeholder="—"></label>
            <label><small>जोड़ी का रेट ₹</small><input id="pr${i}" type="number" inputmode="decimal" value="${esc(it.pair)}" placeholder="—"></label></div>
          </div>`).join('')}</div>`}
      <label class="btn" style="margin-top:14px"><input type="file" accept="image/*" multiple id="bMore" hidden>${PLUS} और फ़ोटो जोड़ें</label>
      <p class="hint" style="margin:10px 2px 0">डिज़ाइन कोड अपने आप लगेंगे (${esc(nextCode(cat))} से आगे)। किलो या जोड़ी, कोई एक रेट काफ़ी है।</p>
    </div>
    <div class="save-bar"><button class="btn blue" id="bs2">सब सेव करें (${items.length})</button></div>`;
    sh.hidden = false; document.body.classList.add('sheet-open');
    paintStatus();
    sh.querySelectorAll('.seg [data-m]').forEach(b => b.onclick = () => { keep(); st.mode = b.dataset.m; draw(); });
    sh.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { keep(); const [it] = items.splice(+b.dataset.rm, 1); if (it.media) store.removeMedia(it.media.path, it.media.tpath).catch(()=>{}); it.removed = true; if (!items.length) return close(); draw(); });
    $('#bMore').onchange = e => { keep(); addFiles([...e.target.files]); draw(); };
    const close = () => { bulkOpen = false; items.forEach(it => { if (it.media) store.removeMedia(it.media.path, it.media.tpath).catch(()=>{}); }); closeSheet(); };
    $('#bx').onclick = close;
    $('#bs2').onclick = async () => {
      keep();
      const rate = it => st.mode === 'one' ? { kg: st.kg, pair: st.pair } : { kg: it.kg, pair: it.pair };
      const missing = items.findIndex(it => !num(rate(it).kg) && !num(rate(it).pair));
      if (missing >= 0) { toast(st.mode === 'one' ? 'किलो या जोड़ी का रेट डालें' : `फ़ोटो ${missing + 1} का रेट डालें`); (st.mode === 'one' ? $('#b-kg') : $('#k' + missing))?.focus(); return; }
      $('#bs2').disabled = true; $('#bs2').textContent = 'फ़ोटो अपलोड हो रही हैं…';
      // फ़ेल वाली दोबारा, बाकी का इंतज़ार
      await queue(items.filter(i => i.status === 'fail').map(i => { i.status = 'wait'; return i.job; }));
      while (items.some(i => i.status === 'wait')) await new Promise(r => setTimeout(r, 150));
      if (items.some(i => i.status === 'fail')) { toast('कुछ फ़ोटो अपलोड नहीं हुईं, इंटरनेट देखकर दोबारा सेव दबाएँ'); $('#bs2').disabled = false; $('#bs2').textContent = 'सब सेव करें (' + items.length + ')'; return; }
      const t = Date.now();
      const rows = items.map((it, i) => ({ category: cat, code: nextCode(cat, i), rate_kg: rate(it).kg, rate_pair: rate(it).pair, media: [it.media], in_stock: true, sort: 0, created_at: new Date(t + items.length - i).toISOString() }));
      try {
        const saved = await store.saveMany(rows);
        PRODUCTS.unshift(...saved); PRODUCTS.sort(byOrder);
        items.length = 0; bulkOpen = false; closeSheet();
        toast(`${saved.length} ${CATS[cat]} जुड़ गईं — ग्राहक पेज पर दिखने लगीं`); catCat = cat; location.hash = '#catalog'; route();
      } catch (err) { toast('सेव नहीं हुआ: ' + (err.message || err)); $('#bs2').disabled = false; $('#bs2').textContent = 'सब सेव करें (' + items.length + ')'; }
    };
  };
  addFiles(files);
  draw();
  sh.scrollTop = 0;
}

/* ---------- एक डिज़ाइन खोलना / बदलना ---------- */
function openItem(id){
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) { location.hash = '#catalog'; return; }
  catCat = p.category; tab = 'catalog';
  let newMedia = null;
  const sh = $('#sheet');
  const m = p.media?.[0];
  sh.innerHTML = `
    <div class="sheet-top"><button class="icon-btn" id="eb">${BACK}कैटलॉग</button><b>${esc(p.code)}</b><button class="icon-btn" id="es" style="font-weight:700">सेव</button></div>
    <div class="sheet-body">
      <div class="car"><div class="car-item one" id="eimg">${m ? `<img src="${esc(mediaUrl(m))}" alt="">` : ''}</div></div>
      <label class="btn" style="margin-top:10px"><input type="file" accept="image/*" id="ef" hidden>फ़ोटो बदलें</label>
      <div class="group-h">रेट</div>
      <div class="group">
        <label class="field"><span>किलो का रेट ₹</span><input id="e-kg" type="number" inputmode="decimal" value="${esc(p.rate_kg ?? '')}"></label>
        <label class="field"><span>जोड़ी का रेट ₹</span><input id="e-pair" type="number" inputmode="decimal" value="${esc(p.rate_pair ?? '')}"></label>
      </div>
      <div class="group-h">और</div>
      <div class="group">
        <label class="field"><span>डिज़ाइन कोड</span><input id="e-code" value="${esc(p.code)}"></label>
        <label class="field"><span style="flex:1">स्टॉक में है</span><input id="e-stock" class="switch" type="checkbox" ${p.in_stock !== false ? 'checked' : ''}></label>
      </div>
      <div class="actions"><button class="btn blue" id="es2">सेव करें</button><button class="btn red" id="edel">यह ${CATS[p.category]} हटाएँ</button></div>
    </div>`;
  sh.hidden = false; sh.scrollTop = 0; document.body.classList.add('sheet-open');
  $('#eb').onclick = () => cameIn ? history.back() : (location.hash = '#catalog');
  $('#ef').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    $('#eimg').innerHTML = `<img src="${esc(URL.createObjectURL(f))}" alt="">`; $('#es2').disabled = true; $('#es2').textContent = 'फ़ोटो अपलोड हो रही है…';
    try { newMedia = await uploadPhoto(f); toast('नई फ़ोटो तैयार — सेव दबाएँ'); } catch (err) { toast('अपलोड नहीं हुआ'); }
    $('#es2').disabled = false; $('#es2').textContent = 'सेव करें';
  };
  const save = async () => {
    const d = {...p, rate_kg: $('#e-kg').value, rate_pair: $('#e-pair').value, code: $('#e-code').value.trim() || p.code, in_stock: $('#e-stock').checked };
    if (!num(d.rate_kg) && !num(d.rate_pair)) { toast('किलो या जोड़ी का रेट डालें'); return; }
    if (newMedia) d.media = [newMedia];
    try {
      const saved = await store.saveProduct(d);
      if (newMedia && m) store.removeMedia(m.path, m.tpath).catch(()=>{});
      PRODUCTS[PRODUCTS.findIndex(x => x.id === p.id)] = saved;
      toast('सेव हो गया'); location.hash = '#catalog';
    } catch (err) { toast('सेव नहीं हुआ: ' + (err.message || err)); }
  };
  $('#es').onclick = save; $('#es2').onclick = save;
  let armed = false;
  $('#edel').onclick = async () => {
    if (!armed) { armed = true; $('#edel').textContent = 'पक्का? दोबारा दबाएँ'; return; }
    try { await store.deleteProduct(p.id, p.media); PRODUCTS = PRODUCTS.filter(x => x.id !== p.id); toast('हटा दिया'); location.hash = '#catalog'; } catch (err) { toast(err.message); }
  };
}
function closeSheet(){ const sh = $('#sheet'); sh.hidden = true; sh.innerHTML = ''; document.body.classList.remove('sheet-open'); }

/* ---------- सेटिंग ---------- */
function renderSettings(){
  const link = (window.APP_CONFIG && APP_CONFIG.SHORT_LINK) || shopUrl();
  $('#view').innerHTML = `
    <section class="hero"><h1>सेटिंग</h1></section>
    <div class="group-h">ग्राहकों वाला लिंक</div>
    <div class="group"><div class="row"><span class="k link-text">${esc(link)}</span></div></div>
    <div class="actions"><div class="two"><button class="btn" id="cpLink">लिंक कॉपी करें</button><button class="btn" id="shLink">${SHARE_ICON} शेयर करें</button></div>
      <a class="btn" href="${esc(link)}" target="_blank" rel="noopener">ग्राहक वाला पेज देखें</a></div>
    <form id="sf">
      <div class="group-h">दुकान</div>
      <div class="group">
        <label class="field"><span>दुकान का नाम</span><input id="s-shopName" value="${esc(S.shopName)}"></label>
        <label class="field"><span>WhatsApp नंबर</span><input id="s-whatsapp" type="tel" inputmode="tel" value="${esc(S.whatsapp)}" placeholder="10 अंक का नंबर"></label>
      </div>
      <p class="hint">ग्राहक "WhatsApp पर पूछें" दबाएगा तो इसी नंबर पर मैसेज आएगा।</p>
      <div class="group-h">ग्राहकों के लिए कॉमन पासवर्ड (चाहें तो)</div>
      <div class="group">
        <label class="field"><span style="flex:1">ग्राहक लिंक पर पासवर्ड लगाएँ</span><input id="s-lock" class="switch" type="checkbox" ${S.custPass ? 'checked' : ''}></label>
        <label class="field" id="cpRow" ${S.custPass ? '' : 'hidden'}><span>ग्राहक पासवर्ड</span><input id="s-custPass" inputmode="numeric" value="${esc(S.custPass)}" placeholder="जैसे 2025"></label>
      </div>
      <p class="hint">चालू करने पर ग्राहक को लिंक खोलते समय यह पासवर्ड डालना होगा। एक बार डाल दे तो उसके फ़ोन में याद रहता है।</p>
      <div class="actions"><button class="btn blue" type="submit">सेटिंग सेव करें</button></div>
    </form>
    <div class="actions"><button class="btn red" id="logout">एडमिन से लॉगआउट</button></div>`;
  $('#cpLink').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('ग्राहक लिंक कॉपी हो गया'); } catch { toast(link); } };
  $('#shLink').onclick = () => share(S.shopName + ' — पायल और बिछिया होलसेल', link);
  $('#s-lock').onchange = () => { $('#cpRow').hidden = !$('#s-lock').checked; if ($('#s-lock').checked) $('#s-custPass').focus(); };
  $('#sf').onsubmit = async e => {
    e.preventDefault();
    let wa = $('#s-whatsapp').value.replace(/\D/g,''); if (wa.length === 10) wa = '91' + wa;
    const cp = $('#s-lock').checked ? $('#s-custPass').value.trim() : '';
    if ($('#s-lock').checked && !cp) { toast('ग्राहक पासवर्ड डालें'); return; }
    const n = {...S, shopName: $('#s-shopName').value.trim() || DEFAULT_SETTINGS.shopName, whatsapp: wa, custPass: cp };
    try { await store.saveSettings(n); S = n; toast('सेव हो गया'); renderSettings(); } catch (err) { toast('सेव नहीं हुआ: ' + (err.message||err)); }
  };
  $('#logout').onclick = async () => { await store.logout(); location.reload(); };
}

/* ---------- रास्ते ---------- */
let cameIn = false;
function route(){
  const h = decodeURIComponent(location.hash.slice(1));
  if (bulkOpen) return; // फ़ोटो डालने का काम चालू है
  if (h.startsWith('e-')) { openItem(h.slice(2)); }
  else {
    closeSheet();
    tab = ['add','catalog','settings'].includes(h) ? h : 'add';
    ({ add: renderHome, catalog: renderCatalog, settings: renderSettings })[tab]();
    scrollTo(0, 0);
  }
  document.querySelectorAll('#admintab a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
}

async function showLogin(){
  $('#login').hidden = false; $('#app').hidden = true;
  $('#lp').focus();
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    try { await store.login(CFG.ADMIN_EMAIL || '', $('#lp').value); $('#login').hidden = true; start(); }
    catch (err) { toast(err.message); $('#lp').value = ''; }
  };
}
function start(){
  $('#app').hidden = false;
  addEventListener('hashchange', () => { cameIn = true; route(); });
  if (location.hash.startsWith('#e-')) renderCatalog();
  route();
}

(async () => {
  try {
    await store.init();
    $('#demoHint').hidden = !store.demo;
    [S, PRODUCTS] = await Promise.all([store.getSettings(), store.listProducts()]);
    PRODUCTS.sort(byOrder);
    (await store.isAdmin()) ? start() : showLogin();
  } catch (err) { toast('लोड नहीं हुआ: ' + (err.message || err)); }
})();
}
