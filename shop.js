/* ग्राहक वाला पेज: सिर्फ़ फ़ोटो और रेट */
{
const view = { cat: 'payal', sort: 'default' };
const SORTS = { default: 'क्रम से', low: 'दाम: कम से ज़्यादा', high: 'दाम: ज़्यादा से कम' };
try { const s = localStorage.getItem('shop-sort'); if (SORTS[s]) view.sort = s; } catch {}

function render(){
  let list = PRODUCTS.filter(p => p.category === view.cat);
  if (view.sort === 'low') list = list.slice().sort((a,b) => sortVal(a) - sortVal(b));
  else if (view.sort === 'high') list = list.slice().sort((a,b) => sortVal(b) - sortVal(a));
  $('#bigTitle').textContent = CATS[view.cat];
  $('#navTitle').textContent = CATS[view.cat];
  $('#count').textContent = list.length + ' डिज़ाइन';
  $('#sortLabel').textContent = SORTS[view.sort];
  document.querySelectorAll('#catSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === view.cat));
  $('#grid').innerHTML = list.map(p => {
    const m = (p.media||[])[0], out = p.in_stock === false;
    return `<a class="card${out ? ' soldout' : ''}" href="#p-${esc(p.id)}">
      <div class="ph">${m ? mediaTag(m, '', true) : ''}${out ? '<span class="badge out">स्टॉक खत्म</span>' : ''}${(p.media||[]).some(x => x.type === 'video') ? `<span class="play">${PLAY}</span>` : ''}</div>
      <div class="meta">${rk(p) ? `<b>${esc(rateKgTxt(p))}</b>` : ''}${rp(p) ? `<span>${esc(ratePairTxt(p))}</span>` : ''}</div></a>`;
  }).join('') || '<p class="empty">जल्द ही नए डिज़ाइन आएँगे</p>';
}

function openProduct(id){
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) { toast('यह डिज़ाइन अब उपलब्ध नहीं है'); location.hash = '#' + view.cat; return; }
  if (view.cat !== p.category) { view.cat = p.category; render(); }
  const media = p.media || [];
  const sh = $('#sheet');
  sh.innerHTML = `
    <div class="sheet-top">
      <button class="icon-btn" id="shBack"><svg viewBox="0 0 24 24"><path d="M15.4 4.6 8 12l7.4 7.4-1.4 1.4L5.2 12 14 3.2z"/></svg>${CATS[p.category]}</button>
      <b>${esc(p.code)}</b>
      <button class="icon-btn" id="shShare" aria-label="शेयर करें">${SHARE_ICON}</button>
    </div>
    <div class="sheet-body">
      ${media.length ? `<div class="car"><div class="car-track" id="track">${media.map(m => `<div class="car-item">${m.type==='video' ? `<video src="${esc(mediaUrl(m))}" controls playsinline preload="metadata"></video>` : `<img src="${esc(mediaUrl(m))}" alt="${esc(p.code)}">`}</div>`).join('')}</div>
        ${media.length > 1 ? '<button class="car-nav l" id="cl" aria-label="पिछली">‹</button><button class="car-nav r" id="cr" aria-label="अगली">›</button>' : ''}</div>
        ${media.length > 1 ? `<div class="dots" id="dots">${media.map((_,i) => `<i class="${i?'':'on'}"></i>`).join('')}</div>` : ''}` : ''}
      <div class="rates">${rk(p) ? `<div><small>किलो का रेट</small><b>${inr(rk(p))}</b></div>` : ''}${rp(p) ? `<div><small>जोड़ी का रेट</small><b>${inr(rp(p))}</b></div>` : ''}</div>
      <p class="code-line">डिज़ाइन कोड ${esc(p.code)}${p.in_stock === false ? ' · अभी स्टॉक खत्म' : ''}</p>
      <div class="actions">
        <a class="btn wa" href="${esc(waProduct(p))}" target="_blank" rel="noopener">${WA_ICON} WhatsApp पर पूछें</a>
        <button class="btn" id="shShare2">${SHARE_ICON} शेयर करें</button>
      </div>
    </div>`;
  sh.hidden = false; sh.scrollTop = 0; document.body.classList.add('sheet-open');
  $('#shBack').onclick = () => { location.hash = '#' + p.category; };
  const doShare = () => share(`${p.code} — ${[rateKgTxt(p), ratePairTxt(p)].filter(Boolean).join(' · ')}`, productLink(p));
  $('#shShare').onclick = doShare; $('#shShare2').onclick = doShare;
  const tr = $('#track');
  if (tr && media.length > 1){
    const go = d => { const i = Math.round(tr.scrollLeft / tr.clientWidth) + d; tr.scrollTo({ left: Math.max(0, Math.min(media.length-1, i)) * tr.clientWidth, behavior: 'smooth' }); };
    $('#cl').onclick = () => go(-1); $('#cr').onclick = () => go(1);
    tr.addEventListener('scroll', () => { const i = Math.round(tr.scrollLeft / tr.clientWidth); document.querySelectorAll('#dots i').forEach((d,k) => d.classList.toggle('on', k === i)); tr.querySelectorAll('video').forEach(v => v.pause()); }, { passive: true });
    sh.onkeydown = e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); };
  }
  sh.tabIndex = -1; sh.focus({ preventScroll: true });
}
function closeSheet(){ const sh = $('#sheet'); sh.querySelectorAll('video').forEach(v => v.pause()); sh.hidden = true; sh.innerHTML = ''; document.body.classList.remove('sheet-open'); }

function route(){
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith('p-')) { openProduct(h.slice(2)); return; }
  closeSheet();
  if (h === 'payal' || h === 'bichiya') view.cat = h;
  render();
}

/* sort menu (iOS pull-down) */
const menu = $('#sortMenu');
function drawMenu(){ menu.innerHTML = Object.entries(SORTS).map(([k,l]) => `<button role="menuitemradio" aria-checked="${view.sort===k}" data-s="${k}"><span class="tick">${view.sort===k ? '✓' : ''}</span>${l}</button>`).join(''); }
$('#sortBtn').onclick = e => { e.stopPropagation(); drawMenu(); menu.hidden = !menu.hidden; $('#sortBtn').setAttribute('aria-expanded', !menu.hidden); };
menu.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; view.sort = b.dataset.s; try { localStorage.setItem('shop-sort', view.sort); } catch {} menu.hidden = true; render(); };
addEventListener('click', () => { menu.hidden = true; });
document.querySelectorAll('#catSeg button').forEach(b => b.onclick = () => { location.hash = '#' + b.dataset.cat; });

addEventListener('hashchange', route);
addEventListener('scroll', () => $('#nav').classList.toggle('scrolled', scrollY > 50), { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape') { menu.hidden = true; if (!$('#sheet').hidden) location.hash = '#' + view.cat; } });
addEventListener('claude:export', e => e.detail?.setRows?.('#grid', PRODUCTS.map(p => ({ 'कोड': p.code, 'प्रकार': CATS[p.category], 'किलो रेट': rateKgTxt(p), 'जोड़ी रेट': ratePairTxt(p) }))));

function gate(){
  return new Promise(res => {
    let ok = !S.custPass; try { ok = ok || localStorage.getItem('shop-pass') === S.custPass; } catch {}
    if (ok) return res();
    const g = $('#gate'); g.hidden = false;
    $('#gateName').textContent = S.shopName;
    $('#gf').onsubmit = e => { e.preventDefault();
      if ($('#gp').value.trim() === String(S.custPass)) { try { localStorage.setItem('shop-pass', S.custPass); } catch {} g.hidden = true; res(); }
      else { $('#gp').value = ''; toast('पासवर्ड गलत है'); } };
    $('#gp').focus();
  });
}

(async () => {
  try {
    await store.init();
    [S, PRODUCTS] = await Promise.all([store.getSettings(), store.listProducts()]);
    PRODUCTS.sort(byOrder);
    document.title = S.shopName;
    $('#shopName').textContent = S.shopName;
    await gate();
    $('#app').hidden = false;
    route();
    // एडमिन में नया माल डालते ही यहाँ भी दिखे
    const refresh = async () => { [S, PRODUCTS] = await Promise.all([store.getSettings(), store.listProducts()]); PRODUCTS.sort(byOrder); if ($('#sheet').hidden) render(); };
    store.onChange && store.onChange(refresh);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh().catch(()=>{}); });
  } catch (err) {
    $('#grid').innerHTML = `<p class="empty">वेबसाइट लोड नहीं हुई। इंटरनेट चेक करके दोबारा खोलें।</p>`; $('#app').hidden = false;
  }
})();
}
