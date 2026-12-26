/* ग्राहक वाला पेज: सिर्फ़ फ़ोटो और रेट */
{
// यह पेज किस हिस्से का है: सिल्वर (index.html) या मंगलसूत्र (mangalsutra/index.html)
const SEC = SECTIONS[window.SHOP_SECTION] || SECTIONS.silver, MINE = SEC.cats;
const loadProducts = async () => (await store.listProducts()).filter(p => MINE.includes(p.category));
const firstCat = () => MINE.find(c => PRODUCTS.some(p => p.category === c)) || MINE[0];
const view = { cat: MINE[0], sort: 'default' };
const SORTS = { default: 'क्रम से', low: 'दाम: कम से ज़्यादा', high: 'दाम: ज़्यादा से कम' };
const SHORT = { default: 'क्रम', low: 'सस्ता ऊपर', high: 'महँगा ऊपर' };
try { const s = localStorage.getItem('shop-sort'); if (SORTS[s]) view.sort = s; } catch {}

const VIEWS = { ...CATS, new: 'नया माल' };
function render(){
  const hasNew = PRODUCTS.some(isNew);
  $('#newTab').hidden = !hasNew;
  if (view.cat === 'new' && !hasNew) view.cat = firstCat();
  // जिस सामान में माल है, सिर्फ़ उसका बटन दिखे
  document.querySelectorAll('#catSeg [data-cat]').forEach(b => { if (CATS[b.dataset.cat]) b.hidden = b.dataset.cat !== firstCat() && !PRODUCTS.some(p => p.category === b.dataset.cat); });
  if (CATS[view.cat] && !PRODUCTS.some(p => p.category === view.cat)) view.cat = firstCat();
  let list = view.cat === 'new' ? PRODUCTS.filter(isNew) : PRODUCTS.filter(p => p.category === view.cat);
  if (view.sort === 'low') list = list.slice().sort((a,b) => sortVal(a) - sortVal(b));
  else if (view.sort === 'high') list = list.slice().sort((a,b) => sortVal(b) - sortVal(a));
  $('#bigTitle').textContent = VIEWS[view.cat];
  $('#count').textContent = list.length + ' डिज़ाइन';
  $('#sortLabel').textContent = SHORT[view.sort];
  document.querySelectorAll('#catSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === view.cat));
  // एक के नीचे एक बड़ी फ़ोटो, नीचे रेट — खोलने/वापस जाने का झंझट नहीं
  $('#grid').innerHTML = list.map((p, i) => {
    const m = (p.media||[])[0], out = p.in_stock === false;
    const img = !m ? '' : m.type === 'video'
      ? `<video src="${esc(mediaUrl(m))}" controls playsinline preload="metadata"></video>`
      : `<img src="${esc(mediaUrl(m))}" alt="${esc(CATS[p.category] + ' ' + p.code)}" ${i < 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" onload="this.parentNode.classList.add('ok')">`;
    return `<article class="post${out ? ' soldout' : ''}" id="p-${esc(p.id)}">
      <div class="pimg">${img}${out ? '<span class="badge out">स्टॉक खत्म</span>' : isNew(p) ? '<span class="badge new">नया</span>' : ''}</div>
      <div class="pinfo">
        ${rk(p) ? `<div class="pr"><b>${inr(rk(p))}</b><small>किलो</small></div>` : ''}
        ${rp(p) ? `<div class="pr"><b>${inr(rp(p))}</b><small>${unitOf(p)}</small></div>` : ''}
        <span class="pcode">${view.cat === 'new' ? esc(CATS[p.category]) + ' · ' : ''}${esc(p.code)}</span>
      </div></article>`;
  }).join('') || '<p class="empty">जल्द ही नए डिज़ाइन आएँगे</p>';
  drawShopInfo();
}
// ऊपर सूचना और नीचे दुकान की जानकारी (एडमिन › सेटिंग से बदलती है)
function drawShopInfo(){
  const n = String(S.notice || '').trim();
  $('#notice').hidden = !n; $('#notice').textContent = n;
  const info = String(S.info || '').trim(), wa = String(S.whatsapp || '').replace(/\D/g, '');
  const lines = info ? info.split(/\n+/).map(l => `<li>${esc(l)}</li>`).join('') : '';
  $('#shopInfo').hidden = !lines && !wa;
  $('#shopInfo').innerHTML = `<h2>${ic('store')}${esc(S.shopName)}</h2>${lines ? `<ul>${lines}</ul>` : ''}${wa ? `<p class="wa-num">${ic('phone')}WhatsApp: ${esc(wa.length === 12 && wa.startsWith('91') ? wa.slice(2) : wa)}</p>` : ''}`;
}

// पुराने लिंक (#p-…) खुलें तो उसी डिज़ाइन तक स्क्रॉल हो जाए
function goToProduct(id){
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) { render(); return; }
  if (view.cat !== p.category) view.cat = p.category;
  render();
  requestAnimationFrame(() => document.getElementById('p-' + id)?.scrollIntoView({ block: 'start' }));
}

function route(){
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith('p-')) { goToProduct(h.slice(2)); return; }
  if (MINE.includes(h) || h === 'new') view.cat = h;
  render();
}

/* sort menu (iOS pull-down) */
const menu = $('#sortMenu');
function drawMenu(){ menu.innerHTML = Object.entries(SORTS).map(([k,l]) => `<button role="menuitemradio" aria-checked="${view.sort===k}" data-s="${k}"><span class="tick">${view.sort===k ? ic('check') : ''}</span>${l}</button>`).join(''); }
$('#sortBtn').onclick = e => { e.stopPropagation(); drawMenu(); menu.hidden = !menu.hidden; $('#sortBtn').setAttribute('aria-expanded', !menu.hidden); };
menu.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; view.sort = b.dataset.s; try { localStorage.setItem('shop-sort', view.sort); } catch {} menu.hidden = true; render(); if ($('#fbar').classList.contains('stuck')) scrollTo(0, $('#count').offsetTop + $('#count').offsetHeight); };
addEventListener('click', () => { menu.hidden = true; });
document.querySelectorAll('#catSeg button').forEach(b => b.onclick = () => { const stuck = $('#fbar').classList.contains('stuck'); location.hash = '#' + b.dataset.cat; if (stuck) requestAnimationFrame(() => scrollTo(0, $('#count').offsetTop + $('#count').offsetHeight)); });

addEventListener('hashchange', route);
addEventListener('scroll', () => $('#fbar').classList.toggle('stuck', $('#fbar').getBoundingClientRect().top <= 0.5), { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape') menu.hidden = true; });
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
    [S, PRODUCTS] = await Promise.all([store.getSettings(), loadProducts()]);
    PRODUCTS.sort(byOrder);
    document.title = S.shopName;
    $('#shopName').textContent = S.shopName;
    await gate();
    $('#app').hidden = false;
    route();
    // एडमिन में नया माल डालते ही यहाँ भी दिखे
    const refresh = async () => { [S, PRODUCTS] = await Promise.all([store.getSettings(), loadProducts()]); PRODUCTS.sort(byOrder); const y = scrollY; render(); scrollTo(0, y); };
    store.onChange && store.onChange(refresh);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh().catch(()=>{}); });
  } catch (err) {
    $('#grid').innerHTML = `<p class="empty">वेबसाइट लोड नहीं हुई। इंटरनेट चेक करके दोबारा खोलें।</p>`; $('#app').hidden = false;
  }
})();
}
