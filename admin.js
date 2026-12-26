/* एडमिन पेज: एक फ़ोटो = एक डिज़ाइन। एक साथ बहुत सारे डिज़ाइन, एक रेट या अलग-अलग रेट से */
{
let tab = 'add';
// ऊपर का बटन: सिल्वर / मंगलसूत्र — पूरा पैनल उसी हिस्से का माल दिखाता है
let sec = 'silver'; try { if (localStorage.getItem('admin-sec') === 'mangal') sec = 'mangal'; } catch {}
const secCats = () => SECTIONS[sec].cats.map(k => [k, CATS[k]]);
function setSec(s){ if (!SECTIONS[s] || s === sec) return; sec = s; addCat = catCat = SECTIONS[s].cats[0]; catQ = ''; try { localStorage.setItem('admin-sec', s); } catch {} }
const secSeg = () => `<div class="seg sec-seg">${Object.entries(SECTIONS).map(([k,x]) => `<button data-sec="${k}" aria-pressed="${sec===k}">${x.name}</button>`).join('')}</div>`;
function wireSec(redraw){ document.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { setSec(b.dataset.sec); redraw(); }); }
const PLUS = ic('plus');
const BACK = ic('back');

function codeNums(cat){ return PRODUCTS.filter(p => p.category === cat).map(p => parseInt(String(p.code).replace(/\D/g,''))).filter(n => n); }
function nextCode(cat, plus = 0){
  const nums = codeNums(cat);
  const PRE = { payal: ['P-', 101], bichiya: ['B-', 201], kandora: ['K-', 301], bracelet: ['BR-', 401], chudi: ['C-', 501], chain: ['CH-', 601], micro_ms: ['MM-', 101], micro_km: ['MK-', 201], chalu_ms: ['CM-', 301], chalu_km: ['CK-', 401] }[cat] || ['X-', 901];
  return PRE[0] + ((nums.length ? Math.max(...nums) + 1 : PRE[1]) + plus);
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
  zip.file('rate-list.csv', '\ufeff' + [['कोड','प्रकार','किलो रेट','जोड़ी/पीस रेट','स्टॉक','फ़ोटो'].map(q).join(','),
    ...rows.map(p => [p.code, CATS[p.category], p.rate_kg, p.rate_pair, p.in_stock === false ? 'खत्म' : 'है', p.file || ''].map(q).join(','))].join('\r\n'));
  stat.textContent = 'ZIP बन रहा है…';
  const blob = await zip.generateAsync({ type: 'blob' });
  const d = new Date(), name = `payal-backup-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.zip`;
  if (window.PayalApp) { const r = new FileReader(); r.onload = () => PayalApp.saveFile(name, blob.type || 'application/zip', String(r.result).split(',')[1]); r.readAsDataURL(blob); } // फ़ोन ऐप में: शेयर से सेव
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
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
  const todo = (data.products || []).filter(p => p.id && !have.has(p.id) && CATS[p.category]);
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
let addCat = SECTIONS[sec].cats[0];
function renderHome(){
  const n = c => PRODUCTS.filter(p => p.category === c).length;
  $('#view').innerHTML = `
    ${secSeg()}
    <div class="c-ways">
      <label class="way"><input type="file" accept="image/*" multiple data-mode="one"><span class="way-ico t-orange">${ic('rupee')}</span><b>एक रेट</b></label>
      <label class="way"><input type="file" accept="image/*" multiple data-mode="each"><span class="way-ico t-blue">${ic('tag')}</span><b>अलग रेट</b></label>
    </div>
    <div class="c-cats${sec === 'mangal' ? ' two' : ''}">${secCats().map(([k,l]) => `<button class="pick${addCat===k?' on':''}" data-cat="${k}"><b>${l}</b><small>${n(k)}</small></button>`).join('')}</div>`;
  $('#view').classList.add('c-home');
  wireSec(renderHome);
  document.querySelectorAll('.pick').forEach(b => b.onclick = () => { addCat = b.dataset.cat; renderHome(); });
  document.querySelectorAll('.way input').forEach(inp => inp.onchange = () => { const f = [...inp.files]; inp.value = ''; if (f.length) bulkAdd(addCat, inp.dataset.mode, f); });
}

/* ---------- कैटलॉग: सारा माल ---------- */
let catCat = SECTIONS[sec].cats[0], catQ = '';
function renderCatalog(){
  const norm = x => String(x).toUpperCase().replace(/[^A-Z0-9]/g, ''), q = norm(catQ);
  const list = PRODUCTS.filter(p => q ? sectionOf(p.category) === sec && norm(p.code).includes(q) : p.category === catCat);
  $('#view').innerHTML = `
    ${secSeg()}
    <div class="c-top"><div class="seg">${secCats().map(([k,l]) => `<button data-c="${k}" aria-pressed="${catCat===k}">${l} <small>${PRODUCTS.filter(p => p.category === k).length}</small></button>`).join('')}</div>
    <label class="c-find">${ic('search')}<input id="cq" inputmode="text" placeholder="कोड" value="${esc(catQ)}"></label></div>
    <div class="grid c-grid">${list.map(p => `
      <a class="card" href="#e-${esc(p.id)}">
        <div class="ph">${p.media?.[0] ? mediaTag(p.media[0], '', true) : ''}${p.in_stock === false ? '<span class="badge out">स्टॉक खत्म</span>' : ''}<span class="badge code">${esc(p.code)}</span></div>
        <div class="meta">${rk(p) ? `<b>${esc(rateKgTxt(p))}</b>` : ''}${rp(p) ? `<span>${esc(ratePairTxt(p))}</span>` : ''}</div>
      </a>`).join('') || `<p class="empty">${q ? 'नहीं मिला' : 'अभी कुछ नहीं'}</p>`}</div>`;
  wireSec(renderCatalog);
  document.querySelector('.c-top .seg [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  document.querySelectorAll('.seg [data-c]').forEach(b => b.onclick = () => { catCat = b.dataset.c; catQ = ''; renderCatalog(); });
  const cq = $('#cq'); cq.oninput = () => { catQ = cq.value; const pos = cq.selectionStart; renderCatalog(); const n = $('#cq'); n.focus(); n.setSelectionRange(pos, pos); };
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
    <div class="sheet-top"><button class="icon-btn" id="bx" aria-label="रद्द करें">${ic('x')}</button><b>${items.length} ${CATS[cat]}</b><span style="min-width:36px"></span></div>
    <div class="sheet-body bulk">
      <div class="seg"><button data-m="one" aria-pressed="${st.mode==='one'}">${ic('rupee')}एक रेट</button><button data-m="each" aria-pressed="${st.mode==='each'}">${ic('tag')}अलग रेट</button></div>
      <div class="progress big-p" id="bProg"><i></i></div><p class="hint c-stat" id="bStat"></p>
      ${st.mode === 'one' ? `
        <div class="rate-box">
          <div class="bins big">${hasKilo(cat) ? `<label><small>₹ किलो</small><input id="b-kg" type="number" inputmode="decimal" value="${esc(st.kg)}" placeholder="जैसे 2200"></label>` : ''}
          <label><small>₹ ${unitOf(cat)}</small><input id="b-pair" type="number" inputmode="decimal" value="${esc(st.pair)}" placeholder="जैसे 95"></label></div>
        </div>
        <div class="bgrid">${items.map((it, i) => `<div class="bthumb"><img src="${esc(it.preview)}" alt="फ़ोटो ${i+1}"><span class="st" id="st${i}"></span><button type="button" class="x" data-rm="${i}" aria-label="हटाएँ">${ic('x')}</button></div>`).join('')}</div>`
      : (() => { const i = Math.min(st.cur, items.length - 1), it = items[i], last = i === items.length - 1; return `
        <div class="one-card">
          <div class="bthumb big1"><img src="${esc(it.preview)}" alt="फ़ोटो ${i+1}"><span class="st" id="st${i}"></span><span class="n">${i+1}/${items.length}</span><button type="button" class="x" data-rm="${i}" aria-label="हटाएँ">${ic('x')}</button></div>
          <div class="rnav">
            <button type="button" class="arr" id="pv" aria-label="पिछली फ़ोटो" ${i ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
            <label class="rate mid"><span>₹</span><input id="pr${i}" type="text" inputmode="numeric" enterkeyhint="${last ? 'done' : 'next'}" value="${esc(it.pair)}" placeholder="${unitOf(cat)} का रेट" aria-label="${unitOf(cat)} का रेट"></label>
            <button type="button" class="arr p" id="nx" aria-label="${last ? 'सब सेव करें' : 'अगली फ़ोटो'}"><svg viewBox="0 0 24 24"><path d="${last ? 'M5 12.5l4.5 4.5L19 7' : 'M9 5l7 7-7 7'}"/></svg></button>
          </div>
          <div class="strip">${items.map((x, k) => `<button type="button" class="${k === i ? 'cur' : ''}" data-k="${k}"><img src="${esc(x.preview)}" alt="फ़ोटो ${k+1}"><i>${num(x.pair) ? '₹' + esc(x.pair) : (num(x.kg) ? 'किलो' : '')}</i></button>`).join('')}</div>
        </div>`; })()}
    </div>
    <div class="save-bar c-sbar"><label class="c-ib2" aria-label="गैलरी से और"><input type="file" accept="image/*" multiple id="bMore" hidden>${ic('photos')}</label><label class="c-ib2 cam" aria-label="और खींचें"><input type="file" accept="image/*" capture="environment" id="bCam" hidden>${ic('camera')}</label><button class="btn blue" id="bs2">${ic('check')}सेव (${items.length})</button></div>`;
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
      if (missing >= 0) { toast(st.mode === 'one' ? `${hasKilo(cat) ? 'किलो या ' : ''}${unitOf(cat)} का रेट डालें` : `फ़ोटो ${missing + 1} का रेट डालें`); if (st.mode === 'one') ($('#b-kg') || $('#b-pair'))?.focus(); else { st.cur = missing; draw(); $('#pr' + missing)?.focus(); } return; }
      $('#bs2').disabled = true; $('#bs2').textContent = 'अपलोड…';
      // फ़ेल वाली दोबारा, बाकी का इंतज़ार
      await queue(items.filter(i => i.status === 'fail').map(i => { i.status = 'wait'; return i.job; }));
      while (items.some(i => i.status === 'wait')) await new Promise(r => setTimeout(r, 150));
      if (items.some(i => i.status === 'fail')) { toast('कुछ फ़ोटो अपलोड नहीं हुईं, इंटरनेट देखकर दोबारा सेव दबाएँ'); $('#bs2').disabled = false; $('#bs2').innerHTML = ic('check') + 'सेव (' + items.length + ')'; return; }
      const t = Date.now();
      const rows = items.map((it, i) => ({ category: cat, code: nextCode(cat, i), rate_kg: rate(it).kg, rate_pair: rate(it).pair, media: [it.media], in_stock: true, sort: 0, created_at: new Date(t + items.length - i).toISOString() }));
      try {
        const saved = await store.saveMany(rows);
        PRODUCTS.unshift(...saved); PRODUCTS.sort(byOrder);
        items.length = 0; bulkOpen = false; closeSheet();
        toast(`${saved.length} डिज़ाइन जुड़ गए`); catCat = addCat = cat; if (location.hash !== '#add') history.replaceState(null, '', '#add'); route();
      } catch (err) { toast('सेव नहीं हुआ: ' + (err.message || err)); $('#bs2').disabled = false; $('#bs2').innerHTML = ic('check') + 'सेव (' + items.length + ')'; }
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
  setSec(sectionOf(p.category)); catCat = p.category; tab = 'catalog';
  let newMedia = null;
  const sh = $('#sheet');
  const m = p.media?.[0];
  sh.innerHTML = `
    <div class="sheet-top"><button class="icon-btn" id="eb" aria-label="वापस">${BACK}</button><b>${esc(p.code)}</b><button class="icon-btn" id="es" style="font-weight:700">सेव</button></div>
    <div class="sheet-body">
      <div class="car c-car"><div class="car-item one" id="eimg">${m ? `<img src="${esc(mediaUrl(m))}" alt="">` : ''}</div></div>
      <div class="c-edit">
        ${hasKilo(p) ? `<label class="c-in"><small>₹ किलो</small><input id="e-kg" type="number" inputmode="decimal" value="${esc(p.rate_kg ?? '')}"></label>` : ''}
        <label class="c-in"><small>₹ ${unitOf(p)}</small><input id="e-pair" type="number" inputmode="decimal" value="${esc(p.rate_pair ?? '')}"></label>
        <label class="c-in"><small>कोड</small><input id="e-code" value="${esc(p.code)}"></label>
        <label class="c-in c-sw"><small>स्टॉक</small><input id="e-stock" class="switch" type="checkbox" ${p.in_stock !== false ? 'checked' : ''}></label>
      </div>
      <div class="c-acts"><label class="btn" aria-label="फ़ोटो बदलें"><input type="file" accept="image/*" id="ef" hidden>${ic('photos')}</label><button class="btn red" id="edel" aria-label="हटाएँ">${ic('trash')}</button><button class="btn blue" id="es2">${ic('check')}सेव</button></div>
    </div>`;
  sh.hidden = false; sh.scrollTop = 0; document.body.classList.add('sheet-open');
  $('#eb').onclick = () => cameIn ? history.back() : (location.hash = '#catalog');
  $('#ef').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    $('#eimg').innerHTML = `<img src="${esc(URL.createObjectURL(f))}" alt="">`; $('#es2').disabled = true; $('#es2').textContent = 'अपलोड…';
    try { newMedia = await uploadPhoto(f); toast('नई फ़ोटो तैयार — सेव दबाएँ'); } catch (err) { toast('अपलोड नहीं हुआ'); }
    $('#es2').disabled = false; $('#es2').innerHTML = ic('check') + 'सेव';
  };
  const save = async () => {
    const d = {...p, rate_kg: $('#e-kg') ? $('#e-kg').value : p.rate_kg, rate_pair: $('#e-pair').value, code: $('#e-code').value.trim() || p.code, in_stock: $('#e-stock').checked };
    if (!num(d.rate_kg) && !num(d.rate_pair)) { toast(`${hasKilo(p) ? 'किलो या ' : ''}${unitOf(p)} का रेट डालें`); return; }
    if (newMedia) d.media = [newMedia];
    try {
      const saved = await store.saveProduct(d);
      if (newMedia && m) store.removeMedia(m.path, m.tpath).catch(()=>{});
      PRODUCTS[PRODUCTS.findIndex(x => x.id === p.id)] = saved;
      toast('सेव हो गया'); cameIn ? history.back() : (location.hash = '#catalog');
    } catch (err) { toast('सेव नहीं हुआ: ' + (err.message || err)); }
  };
  $('#es').onclick = save; $('#es2').onclick = save;
  let armed = false;
  $('#edel').onclick = async () => {
    if (!armed) { armed = true; $('#edel').textContent = 'पक्का?'; return; }
    try { await store.deleteProduct(p.id, p.media); PRODUCTS = PRODUCTS.filter(x => x.id !== p.id); toast('हटा दिया'); cameIn ? history.back() : (location.hash = '#catalog'); } catch (err) { toast(err.message); }
  };
}
function closeSheet(){ const sh = $('#sheet'); sh.hidden = true; sh.innerHTML = ''; document.body.classList.remove('sheet-open'); }

/* ---------- बटन दबाने पर हल्का वाइब्रेशन ---------- */
function haptic(){ try { if (window.PayalApp && PayalApp.haptic) PayalApp.haptic(); else if (navigator.vibrate) navigator.vibrate(12); } catch {} }
document.addEventListener('click', e => { if (e.target.closest('button, a, label, .switch')) haptic(); }, true);

/* ---------- साइड मेन्यू + अपडेट ---------- */
const APP_VER = +((navigator.userAgent.match(/PayalAdminApp\/(\d+)/) || [])[1] || 0);
let NEW_APP = null;
function openDrawer(){ $('#drShop').href = shopUrl() + SECTIONS[sec].path; $('#drShopL').textContent = $('#drShareL').textContent = `(${SECTIONS[sec].name})`; $('#drawer').hidden = false; requestAnimationFrame(() => $('#drawer').classList.add('open')); }
function closeDrawer(){ const d = $('#drawer'); d.classList.remove('open'); setTimeout(() => d.hidden = true, 220); }
function paintUpdate(){
  $('#updDot').hidden = !NEW_APP;
  const u = $('#drUpd'); u.hidden = !NEW_APP;
  if (NEW_APP) u.innerHTML = `<b>${ic('spark')}नया ऐप वर्ज़न ${esc(NEW_APP.name)}</b>${NEW_APP.notes ? `<small>${esc(NEW_APP.notes)}</small>` : ''}<a class="btn blue" href="${esc(NEW_APP.url)}" target="_blank" rel="noopener">${ic('down')}अपडेट डाउनलोड करें</a>`;
}
async function getVersion(){ const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0; return r.json(); }
async function autoUpdateCheck(){
  if (!APP_VER) return;
  try { const v = await getVersion(); if (v.apk > APP_VER) { NEW_APP = { name: v.apk_name, url: v.apk_url, notes: v.notes }; paintUpdate(); } } catch {}
}
async function manualUpdateCheck(){
  toast('अपडेट देख रहे हैं…');
  try {
    const v = await getVersion();
    if (APP_VER && v.apk > APP_VER) { NEW_APP = { name: v.apk_name, url: v.apk_url, notes: v.notes }; paintUpdate(); toast('नया अपडेट आया है'); return; }
    toast('सब नया है ✓ पेज ताज़ा हो रहा है');
    setTimeout(() => location.reload(), 900);
  } catch { toast('इंटरनेट नहीं है'); }
}
function setupDrawer(){
  $('#drVer').textContent = APP_VER ? `एडमिन ऐप · वर्ज़न ${APP_VER}` : 'एडमिन';
  $('#mnuBtn').onclick = openDrawer; $('#drBack').onclick = closeDrawer;
  $('#drawer').querySelectorAll('a.dr-item').forEach(a => a.addEventListener('click', closeDrawer));
  $('#drShare').onclick = () => { closeDrawer(); share(S.shopName, sectionUrl(sec)); };
  $('#drCheck').onclick = manualUpdateCheck;
  $('#drPin').onclick = () => { closeDrawer(); openPinSheet(); };
  $('#drOut').onclick = async () => { await store.logout(); location.reload(); };
  paintUpdate(); autoUpdateCheck();
}

/* ---------- पिन बदलना ---------- */
function openPinSheet(){
  const sh = $('#sheet');
  const pin = (id, ph) => `<input id="${id}" class="lg-pin pin-in" type="password" inputmode="numeric" autocomplete="${id === 'pOld' ? 'current-password' : 'new-password'}" placeholder="${ph}" aria-label="${ph}">`;
  sh.innerHTML = `
    <div class="sheet-top"><button class="icon-btn" id="pX" aria-label="बंद करें">${ic('x')}</button><b>पिन बदलें</b><span style="min-width:36px"></span></div>
    <div class="sheet-body"><form class="gate-box lg-card pin-card" id="pf">
      <div class="lock-ico pin-ico">${ic('key')}</div>
      ${pin('pOld', 'पुराना पिन')}${pin('pNew', 'नया पिन (कम से कम 6 अंक)')}${pin('pNew2', 'नया पिन दोबारा')}
      <button class="btn blue" type="submit">${ic('check')}पिन बदलें</button>
    </form></div>`;
  sh.hidden = false; document.body.classList.add('sheet-open');
  $('#pX').onclick = closeSheet;
  $('#pOld').focus();
  $('#pf').onsubmit = async e => {
    e.preventDefault();
    const o = $('#pOld').value, n = $('#pNew').value.trim(), n2 = $('#pNew2').value.trim();
    if (!o) { toast('पुराना पिन डालें'); return $('#pOld').focus(); }
    if (!/^\d{6,}$/.test(n)) { toast('नया पिन कम से कम 6 अंक का रखें (सिर्फ़ अंक)'); return $('#pNew').focus(); }
    if (n !== n2) { toast('दोनों नए पिन एक जैसे नहीं हैं'); $('#pNew2').value = ''; return $('#pNew2').focus(); }
    if (n === o) { toast('नया पिन पुराने जैसा ही है'); return; }
    const btn = $('#pf button'); btn.disabled = true; btn.textContent = 'बदल रहे हैं…';
    try { await store.changePin(CFG.ADMIN_EMAIL || '', o, n); closeSheet(); toast('पिन बदल गया ✓ अगली बार नया पिन डालें'); }
    catch (err) { toast(err.message); btn.disabled = false; btn.innerHTML = ic('check') + 'पिन बदलें'; }
  };
}

/* ---------- एडमिन ऐप (फ़ोन में इंस्टॉल) ---------- */
let installEv = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (tab === 'settings' && !$('#sheet:not([hidden])')) renderSettings(); });
addEventListener('appinstalled', () => { installEv = null; toast('एडमिन ऐप फ़ोन में आ गया'); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('admin-sw.js', { scope: './admin' }).catch(() => {});

/* ---------- सेटिंग ---------- */
function renderSettings(){
  const link = sectionUrl(sec);
  $('#view').innerHTML = `
    ${secSeg()}
    <div class="c-link"><span class="link-text">${esc(link.replace(/^https?:\/\//, ''))}</span>
      <button class="c-ib" id="cpLink" aria-label="कॉपी">${ic('copy')}</button><button class="c-ib" id="shLink" aria-label="शेयर">${SHARE_ICON}</button><a class="c-ib" href="${esc(link)}" target="_blank" rel="noopener" aria-label="देखें">${ic('eye')}</a></div>
    <form id="sf" class="c-form">
      <label class="c-in"><small>${ic('store')}</small><input id="s-shopName" value="${esc(S.shopName)}" aria-label="दुकान का नाम"></label>
      <label class="c-in"><small>${ic('phone')}</small><input id="s-whatsapp" type="tel" inputmode="tel" value="${esc(S.whatsapp)}" placeholder="WhatsApp नंबर" aria-label="WhatsApp नंबर"></label>
      <label class="c-in"><small>${ic('megaphone')}</small><input id="s-notice" maxlength="200" value="${esc(S.notice || '')}" placeholder="सूचना (ऊपर)" aria-label="सूचना"></label>
      <label class="c-in c-ta"><small>${ic('info')}</small><textarea class="area" id="s-info" rows="3" placeholder="जानकारी (नीचे)" aria-label="दुकान की जानकारी">${esc(S.info || '')}</textarea></label>
      <div class="c-row2"><label class="c-in c-sw"><small>${ic('lock')}</small><span>ग्राहक पासवर्ड</span><input id="s-lock" class="switch" type="checkbox" ${S.custPass ? 'checked' : ''}></label>
        <label class="c-in" id="cpRow" ${S.custPass ? '' : 'hidden'}><input id="s-custPass" inputmode="numeric" value="${esc(S.custPass)}" placeholder="पासवर्ड" aria-label="ग्राहक पासवर्ड"></label></div>
      <button class="btn blue" type="submit">${ic('check')}सेव</button>
    </form>
    <div class="c-acts c-acts-s">
      <button class="btn" id="bkDown" aria-label="बैकअप डाउनलोड">${ic('down')}बैकअप</button>
      <label class="btn" id="bkUpL" aria-label="बैकअप से वापस">${ic('up')}वापस<input type="file" id="bkUp" accept=".zip,application/zip" hidden></label>
      <button class="btn red" id="logout" aria-label="लॉगआउट">${ic('out')}</button>
    </div>
    ${installEv ? `<button class="btn blue" id="instApp" style="margin-top:8px">${ic('down')}एडमिन ऐप फ़ोन में डालें</button>` : ''}
    <p class="hint c-stat" id="bkStat"></p>`;
  wireSec(renderSettings);
  $('#bkDown').onclick = () => backupDownload($('#bkDown')).catch(err => { $('#bkDown').disabled = false; toast('बैकअप नहीं बना: ' + (err.message||err)); });
  $('#bkUp').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) backupRestore(f).catch(err => toast('वापस नहीं आया: ' + (err.message||err))); };
  $('#cpLink').onclick = async () => { try { await navigator.clipboard.writeText(link); toast('ग्राहक लिंक कॉपी हो गया'); } catch { toast(link); } };
  $('#shLink').onclick = () => share(S.shopName + (sec === 'mangal' ? ' — मंगलसूत्र और माला होलसेल' : ' — पायल और बिछिया होलसेल'), link);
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
  if ($('#instApp')) $('#instApp').onclick = async () => { const ev = installEv; installEv = null; ev.prompt(); await ev.userChoice.catch(()=>{}); renderSettings(); };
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
    $('#view').classList.remove('c-home');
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
  setupDrawer();
  addEventListener('hashchange', () => { cameIn = true; route(); });
  $('#tabCam').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (!f.length) return; if (tab !== 'add') { history.replaceState(null, '', '#add'); route(); } bulkAdd(addCat, 'each', f); };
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
