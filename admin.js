/* एडमिन पेज: एक फ़ोटो = एक डिज़ाइन। एक साथ बहुत सारे डिज़ाइन, एक रेट या अलग-अलग रेट से */
{
let tab = 'add';
const PLUS = ic('plus');
const BACK = ic('back');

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

/* ---------- बैकअप: सारी फ़ोटो + रेट एक ZIP में ---------- */
let zipLib;
function loadZip(){
  return zipLib ||= new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'; s.onload = () => res(window.JSZip); s.onerror = () => { zipLib = null; rej(new Error('इंटरनेट चेक करें')); }; document.head.appendChild(s); });
}
const fileSafe = t => String(t || '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'design';
async function mediaBlob(m){ if (m.blob) return m.blob; const r = await fetch(mediaUrl(m)); if (!r.ok) throw new Error('फ़ोटो नहीं मिली'); return r.blob(); }
async function backupDownload(btn){
  btn.disabled = true; const stat = $('#bkStat');
  const JSZip = await loadZip(), zip = new JSZip();
  const list = await store.listProducts(), used = new Set();
  let done = 0, miss = 0;
  const rows = list.map(p => ({ ...p, media: (p.media||[]).map(m => ({ type: m.type, url: m.url, path: m.path })) }));
  await queue(list.map((p, i) => async () => {
    const m = (p.media||[])[0];
    if (m) {
      let name = `photos/${p.category}/${fileSafe(p.code)}.${m.type === 'video' ? 'mp4' : 'jpg'}`;
      for (let k = 2; used.has(name); k++) name = name.replace(/(-\d+)?\.(\w+)$/, `-${k}.$2`);
      used.add(name);
      try { zip.file(name, await mediaBlob(m)); rows[i].file = name; } catch { miss++; }
    }
    stat.textContent = `बैकअप बन रहा है… ${++done}/${list.length}`;
  }));
  zip.file('data.json', JSON.stringify({ app: 'payal-bichiya', version: 1, date: new Date().toISOString(), settings: S, products: rows }, null, 1));
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  zip.file('rate-list.csv', '\ufeff' + [['कोड','प्रकार','किलो रेट','जोड़ी रेट','स्टॉक','फ़ोटो'].map(q).join(','),
    ...rows.map(p => [p.code, CATS[p.category], p.rate_kg, p.rate_pair, p.in_stock === false ? 'खत्म' : 'है', p.file || ''].map(q).join(','))].join('\r\n'));
  stat.textContent = 'ZIP बन रहा है…';
  const blob = await zip.generateAsync({ type: 'blob' });
  const d = new Date(), name = `payal-backup-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.zip`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  stat.textContent = `बैकअप सेव हुआ: ${name} (${list.length} डिज़ाइन, ${(blob.size/1048576).toFixed(1)} MB)${miss ? ` · ${miss} फ़ोटो नहीं मिली` : ''}`;
  btn.disabled = false;
}
async function backupRestore(file){
  const stat = $('#bkStat');
  stat.textContent = 'बैकअप पढ़ रहे हैं…';
  const JSZip = await loadZip(), zip = await JSZip.loadAsync(file);
  const dj = zip.file('data.json'); if (!dj) throw new Error('यह हमारी बैकअप फ़ाइल नहीं है');
  const data = JSON.parse(await dj.async('string'));
  const have = new Set((await store.listProducts()).map(p => p.id));
  const todo = (data.products || []).filter(p => p.id && !have.has(p.id) && (p.category === 'payal' || p.category === 'bichiya'));
  if (!todo.length) { stat.textContent = 'सारे डिज़ाइन पहले से वेबसाइट पर हैं, कुछ जोड़ने की ज़रूरत नहीं।'; return; }
  if (!confirm(`${todo.length} डिज़ाइन बैकअप से वापस जोड़ें?`)) { stat.textContent = ''; return; }
  let done = 0, fail = 0;
  await queue(todo.map(p => async () => {
    try {
      const zf = p.file && zip.file(p.file); let media = [];
      if (zf) { const b = await zf.async('blob'); media = [await uploadPhoto(b).catch(() => store.upload(b, 'image'))]; }
      const { file: _f, ...row } = p;
      await store.saveProduct({ ...row, media });
    } catch { fail++; }
    stat.textContent = `वापस ला रहे हैं… ${++done}/${todo.length}`;
  }), 3);
  PRODUCTS = await store.listProducts(); PRODUCTS.sort(byOrder);
  stat.textContent = `${todo.length - fail} डिज़ाइन वापस आ गए${fail ? ` · ${fail} नहीं आए, दोबारा कोशिश करें` : ''}`;
}

/* ---------- होम: सिर्फ़ माल डालना ---------- */
let addCat = 'payal';
function renderHome(){
  const n = c => PRODUCTS.filter(p => p.category === c).length;
  $('#view').innerHTML = `
    <section class="hero"><h1>नया माल डालें</h1><p>3 आसान कदम · 3 तरीके</p></section>
    <div class="step"><span class="num">1</span><b>क्या डालना है?</b></div>
    <div class="pick2">
      ${Object.entries(CATS).map(([k,l]) => `<button class="pick${addCat===k?' on':''}" data-cat="${k}">
        ${ic(k)}
        <b>${l}</b><small>अभी ${n(k)} डिज़ाइन</small></button>`).join('')}
    </div>
    <div class="step"><span class="num">2</span><b>कैसे डालना है?</b></div>
    <label class="way"><input type="file" accept="image/*" multiple data-mode="one">
      <span class="way-ico t-orange">${ic('rupee')}</span>
      <span><b>सबका एक ही रेट</b><small>बहुत सारी ${CATS[addCat]} की फ़ोटो चुनें, फिर एक बार रेट लिखें</small></span><i>›</i></label>
    <label class="way"><input type="file" accept="image/*" multiple data-mode="each">
      <span class="way-ico t-blue">${ic('tag')}</span>
      <span><b>हर एक का अलग रेट</b><small>फ़ोटो चुनें, फिर हर फ़ोटो के नीचे उसका रेट लिखें</small></span><i>›</i></label>
    <label class="way"><input type="file" accept="image/*" capture="environment" data-mode="each">
      <span class="way-ico t-green">${ic('camera')}</span>
      <span><b>अभी फ़ोटो खींचें</b><small>कैमरा खुलेगा: फ़ोटो खींचें, रेट लिखें, "और खींचें" से अगली</small></span><i>›</i></label>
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
  const st = { mode, kg: '', pair: '', cur: 0 };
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
    items.forEach((it, i) => { const k = $('#k' + i), p = $('#pr' + i); if (k) it.kg = k.value; if (p) it.pair = p.value.replace(/[^\d.]/g, ''); });
  };
  const paintStatus = () => {
    const done = items.filter(i => i.status === 'done').length, fail = items.filter(i => i.status === 'fail').length;
    const pb = $('#bProg'); if (!pb) return;
    pb.querySelector('i').style.width = (items.length ? (done + fail) / items.length * 100 : 0) + '%';
    $('#bStat').textContent = done === items.length ? `सारी ${items.length} फ़ोटो तैयार` : `फ़ोटो अपलोड: ${done}/${items.length}` + (fail ? ` · ${fail} फ़ेल` : '');
    items.forEach((it, i) => { const el = $('#st' + i); if (el) { el.className = 'st ' + it.status; el.innerHTML = it.status === 'done' ? ic('check') : it.status === 'fail' ? '!' : ''; } });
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
        <div class="bgrid">${items.map((it, i) => `<div class="bthumb"><img src="${esc(it.preview)}" alt="फ़ोटो ${i+1}"><span class="st" id="st${i}"></span><button type="button" class="x" data-rm="${i}" aria-label="हटाएँ">${ic('x')}</button></div>`).join('')}</div>`
      : (() => { const i = Math.min(st.cur, items.length - 1), it = items[i], last = i === items.length - 1; return `
        <div class="one-card">
          <div class="bthumb big1"><img src="${esc(it.preview)}" alt="फ़ोटो ${i+1}"><span class="st" id="st${i}"></span><span class="n">${i+1}/${items.length}</span><button type="button" class="x" data-rm="${i}" aria-label="हटाएँ">${ic('x')}</button></div>
          <div class="rnav">
            <button type="button" class="arr" id="pv" aria-label="पिछली फ़ोटो" ${i ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
            <label class="rate mid"><span>₹</span><input id="pr${i}" type="text" inputmode="numeric" enterkeyhint="${last ? 'done' : 'next'}" value="${esc(it.pair)}" placeholder="जोड़ी का रेट" aria-label="जोड़ी का रेट"></label>
            <button type="button" class="arr p" id="nx" aria-label="${last ? 'सब सेव करें' : 'अगली फ़ोटो'}"><svg viewBox="0 0 24 24"><path d="${last ? 'M5 12.5l4.5 4.5L19 7' : 'M9 5l7 7-7 7'}"/></svg></button>
          </div>
          <div class="strip">${items.map((x, k) => `<button type="button" class="${k === i ? 'cur' : ''}" data-k="${k}"><img src="${esc(x.preview)}" alt="फ़ोटो ${k+1}"><i>${num(x.pair) ? '₹' + esc(x.pair) : (num(x.kg) ? 'किलो' : '')}</i></button>`).join('')}</div>
        </div>`; })()}
      <div class="two" style="margin-top:14px"><label class="btn"><input type="file" accept="image/*" multiple id="bMore" hidden>${ic('photos')} गैलरी से</label><label class="btn"><input type="file" accept="image/*" capture="environment" id="bCam" hidden>${ic('camera')} और खींचें</label></div>
      <p class="hint" style="margin:10px 2px 0">डिज़ाइन कोड अपने आप लगेंगे (${esc(nextCode(cat))} से आगे)।${st.mode === 'one' ? ' किलो या जोड़ी, कोई एक रेट काफ़ी है।' : ' किलो का रेट बाद में डिज़ाइन खोलकर डाल सकते हैं।'}</p>
    </div>
    <div class="save-bar"><button class="btn blue" id="bs2">सब सेव करें (${items.length})</button></div>`;
    sh.hidden = false; document.body.classList.add('sheet-open');
    paintStatus();
    sh.querySelectorAll('.seg [data-m]').forEach(b => b.onclick = () => { keep(); st.mode = b.dataset.m; draw(); });
    sh.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { keep(); const ri = +b.dataset.rm; const [it] = items.splice(ri, 1); if (st.cur >= items.length) st.cur = Math.max(0, items.length - 1); if (it.media) store.removeMedia(it.media.path, it.media.tpath).catch(()=>{}); it.removed = true; if (!items.length) return close(); draw(); });
    $('#bMore').onchange = $('#bCam').onchange = e => { keep(); const n0 = items.length; addFiles([...e.target.files]); e.target.value = ''; if (items.length > n0) st.cur = n0; draw(); };
    const close = () => { bulkOpen = false; items.forEach(it => { if (it.media) store.removeMedia(it.media.path, it.media.tpath).catch(()=>{}); }); closeSheet(); };
    $('#bx').onclick = close;
    if (st.mode === 'each') {
      const go = k => { keep(); st.cur = k; draw(); const inp = $('#pr' + k); inp?.focus({ preventScroll: true }); };
      const nx = () => st.cur < items.length - 1 ? go(st.cur + 1) : (keep(), $('#bs2').click());
      $('#nx').onclick = nx;
      $('#pv').onclick = () => go(st.cur - 1);
      const inp = $('#pr' + st.cur);
      if (inp) inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); nx(); } };
      sh.querySelectorAll('.strip [data-k]').forEach(b => b.onclick = () => go(+b.dataset.k));
      sh.querySelector('.strip .cur')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
    $('#bs2').onclick = async () => {
      keep();
      const rate = it => st.mode === 'one' ? { kg: st.kg, pair: st.pair } : { kg: it.kg, pair: it.pair };
      const missing = items.findIndex(it => !num(rate(it).kg) && !num(rate(it).pair));
      if (missing >= 0) { toast(st.mode === 'one' ? 'किलो या जोड़ी का रेट डालें' : `फ़ोटो ${missing + 1} का रेट डालें`); if (st.mode === 'one') $('#b-kg')?.focus(); else { st.cur = missing; draw(); $('#pr' + missing)?.focus(); } return; }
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
      <label class="btn" style="margin-top:10px"><input type="file" accept="image/*" id="ef" hidden>${ic('photos')}फ़ोटो बदलें</label>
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
      <div class="actions"><button class="btn blue" id="es2">सेव करें</button><button class="btn red" id="edel">${ic('trash')}यह ${CATS[p.category]} हटाएँ</button></div>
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
    <div class="actions"><div class="two"><button class="btn" id="cpLink">${ic('copy')}लिंक कॉपी करें</button><button class="btn" id="shLink">${SHARE_ICON} शेयर करें</button></div>
      <a class="btn" href="${esc(link)}" target="_blank" rel="noopener">${ic('eye')}ग्राहक वाला पेज देखें</a></div>
    <form id="sf">
      <div class="group-h">दुकान</div>
      <div class="group">
        <label class="field"><span>दुकान का नाम</span><input id="s-shopName" value="${esc(S.shopName)}"></label>
        <label class="field"><span>WhatsApp नंबर</span><input id="s-whatsapp" type="tel" inputmode="tel" value="${esc(S.whatsapp)}" placeholder="10 अंक का नंबर"></label>
      </div>
      <p class="hint">यह नंबर ग्राहक पेज पर सबसे नीचे लिखा दिखेगा।</p>
      <div class="group-h">${ic('megaphone')}सूचना (ग्राहक पेज पर सबसे ऊपर)</div>
      <div class="group"><textarea class="area" id="s-notice" rows="2" maxlength="200" placeholder="जैसे: आज 5 किलो से ऊपर कूरियर फ़्री">${esc(S.notice || '')}</textarea></div>
      <p class="hint">खाली छोड़ेंगे तो कोई सूचना नहीं दिखेगी। हटानी हो तो मिटाकर सेव करें।</p>
      <div class="group-h">${ic('store')}दुकान की जानकारी (ग्राहक पेज पर सबसे नीचे)</div>
      <div class="group"><textarea class="area" id="s-info" rows="5" placeholder="हर लाइन अलग दिखेगी">${esc(S.info || '')}</textarea></div>
      <p class="hint">हर लाइन अलग दिखेगी। पता, शहर, डिलीवरी, पेमेंट, बदली के नियम लिख सकते हैं। WhatsApp नंबर भरा हो तो वह भी नीचे दिखेगा।</p>
      <div class="group-h">ग्राहकों के लिए कॉमन पासवर्ड (चाहें तो)</div>
      <div class="group">
        <label class="field"><span style="flex:1">ग्राहक लिंक पर पासवर्ड लगाएँ</span><input id="s-lock" class="switch" type="checkbox" ${S.custPass ? 'checked' : ''}></label>
        <label class="field" id="cpRow" ${S.custPass ? '' : 'hidden'}><span>ग्राहक पासवर्ड</span><input id="s-custPass" inputmode="numeric" value="${esc(S.custPass)}" placeholder="जैसे 2025"></label>
      </div>
      <p class="hint">चालू करने पर ग्राहक को लिंक खोलते समय यह पासवर्ड डालना होगा। एक बार डाल दे तो उसके फ़ोन में याद रहता है।</p>
      <div class="actions"><button class="btn blue" type="submit">सेटिंग सेव करें</button></div>
    </form>
    <div class="group-h">बैकअप</div>
    <div class="actions">
      <button class="btn blue" id="bkDown">${ic('down')}बैकअप डाउनलोड करें (फ़ोटो + रेट)</button>
      <label class="btn" id="bkUpL">${ic('up')}बैकअप से वापस लाएँ<input type="file" id="bkUp" accept=".zip,application/zip" hidden></label>
    </div>
    <p class="hint" id="bkStat">एक ZIP फ़ाइल फ़ोन में सेव होगी: सारी फ़ोटो (photos फ़ोल्डर में payal/bichiya, डिज़ाइन कोड के नाम से), rate-list.csv (Excel में खुलती है) और data.json। महीने में एक बार ले लें और Google Drive पर रख दें। "वापस लाएँ" सिर्फ़ वही डिज़ाइन जोड़ता है जो अभी वेबसाइट पर नहीं हैं, कुछ हटाता नहीं।</p>
    <div class="actions"><button class="btn red" id="logout">${ic('out')}एडमिन से लॉगआउट</button></div>`;
  $('#bkDown').onclick = () => backupDownload($('#bkDown')).catch(err => { $('#bkDown').disabled = false; toast('बैकअप नहीं बना: ' + (err.message||err)); });
  $('#bkUp').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) backupRestore(f).catch(err => toast('वापस नहीं आया: ' + (err.message||err))); };
  $('#cpLink').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('ग्राहक लिंक कॉपी हो गया'); } catch { toast(link); } };
  $('#shLink').onclick = () => share(S.shopName + ' — पायल और बिछिया होलसेल', link);
  $('#s-lock').onchange = () => { $('#cpRow').hidden = !$('#s-lock').checked; if ($('#s-lock').checked) $('#s-custPass').focus(); };
  $('#sf').onsubmit = async e => {
    e.preventDefault();
    let wa = $('#s-whatsapp').value.replace(/\D/g,''); if (wa.length === 10) wa = '91' + wa;
    const cp = $('#s-lock').checked ? $('#s-custPass').value.trim() : '';
    if ($('#s-lock').checked && !cp) { toast('ग्राहक पासवर्ड डालें'); return; }
    const n = {...S, shopName: $('#s-shopName').value.trim() || DEFAULT_SETTINGS.shopName, whatsapp: wa, custPass: cp, notice: $('#s-notice').value.trim(), info: $('#s-info').value.trim() };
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
