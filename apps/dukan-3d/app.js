(async () => {
  const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const picks = new Set(); try { JSON.parse(localStorage.getItem('prachi3d') || '[]').forEach(x => picks.add(x)); } catch (e) {}
  const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  /* ---------- सीन: हर जगह दुकान की असली फ़ोटो है। go = फ़ोटो में वह जगह जहाँ से आगे जाते हैं ---------- */
  const SC = {
    street: { go: { hub: [.27, .8] }, in: [.3, .62] }, in1: { in: [.45, .5] }, in2: { in: [.4, .45] },
    hub: { go: { mala: [.2, .27], raw: [.47, .16], golden: [.17, .47], silver: [.27, .64], micro: [.82, .64] } },
    silver: {}, golden: {}, micro: {}, raw: {}, mala: {}
  };
  const TOUR = ['street', 'hub', ...DEPTS.map(d => d.id)], NAME = { street: 'बाहर', hub: 'दुकान' }; DEPTS.forEach(d => NAME[d.id] = d.name);

  /* ---------- फ़ोटो लाना ---------- */
  const url = {}, wait = {}; let gl = null, W = innerWidth, H = innerHeight;
  const image = async p => { for (let k = 0; k < 3; k++) try { const r = await fetch(p); if (!r.ok) throw 0; const u = URL.createObjectURL(await r.blob()), i = new Image(); i.src = u; await i.decode(); return [i, u]; } catch (e) {} throw new Error(p); };
  const product = n => wait[n] = wait[n] || image(`img/${n}.jpg`).then(([i, u]) => { url[n] = u; return i; }).catch(() => { delete wait[n]; });
  const TH = .62;
  function load(k) {
    const s = SC[k];
    return s.p = s.p || Promise.all([image(`scene/${k}.jpg`), image(`scene/${k}_d.png`)]).then(([[im, u], [dm]]) => {
      s.url = u; s.ap = im.width / im.height; if (!gl) return s;
      const c = document.createElement('canvas'); c.width = dm.width; c.height = dm.height; const x = c.getContext('2d'); x.drawImage(dm, 0, 0); const D = x.getImageData(0, 0, c.width, c.height).data;
      /* गहराई से हर बिंदु को उसकी असली दूरी पर रखना */
      s.at = (a, b) => { const q = (Math.min(c.height - 1, b * c.height | 0) * c.width + Math.min(c.width - 1, a * c.width | 0)) * 4, z = 1 / (.42 + .58 * D[q] / 255); return V((a * 2 - 1) * TH * s.ap * z, (1 - b * 2) * TH * z, -z); };
      const nx = 128, ny = Math.round(128 / s.ap), g = new THREE.PlaneGeometry(1, 1, nx, ny), P = g.attributes.position; for (let j = 0, n = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, n++) { const v = s.at(i / nx, j / ny); P.setXYZ(n, v.x, v.y, v.z); }
      const t = new THREE.Texture(im); t.anisotropy = 4; t.needsUpdate = true;
      s.mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide }); s.scene = new THREE.Scene(); const m = new THREE.Mesh(g, s.mat); m.frustumCulled = false; s.scene.add(m); s.cam = new THREE.PerspectiveCamera(60, 1, .03, 20); s.cam.rotation.order = 'YXZ';
      if (gl.initTexture) gl.initTexture(t); return s;
    }).catch(e => { s.p = null; throw e; });
  }
  const cv = $('#c');
  try { gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); gl.autoClear = false; } catch (e) { gl = null; }
  let done = 0; const first = ['street', 'in1', 'in2', 'hub'];
  try { await Promise.all(first.map(k => load(k).then(() => { $('#bar').style.width = ++done / first.length * 100 + '%'; }))); }
  catch (e) { $('#loadt').innerHTML = 'फ़ोटो नहीं आ पाईं। इंटरनेट देखकर दोबारा खोलिए।'; return; }
  DEPTS.reduce((p, d) => p.then(() => load(d.id)).catch(() => {}), Promise.resolve()).then(() => DEPTS.forEach(d => d.cats.forEach(c => c.photos.forEach(product))));

  let at = 'street', show = 'street', walk = null, opened = null, busy = 0;
  const eye = { yaw: 0, pitch: 0, zoom: 0, ox: 0, oy: 0 };

  /* ---------- चलना: एक फ़ोटो के अंदर आगे बढ़ते हुए अगली फ़ोटो में पहुँचना ---------- */
  async function goTo(id) {
    closeBox(); if (id === at && !walk) return;
    const from = at, my = ++busy; let path = [id];
    if (from === 'street') path = id === 'hub' ? ['in1', 'in2', 'hub'] : ['in1', 'in2', 'hub', id]; else if (id === 'street') path = from === 'hub' ? ['in2', 'in1', 'street'] : ['hub', 'in1', 'street'];
    if (walk) { show = walk.b; walk = null; path = [id]; }
    at = id; ui(); spots(); try { await Promise.all(path.map(load)); } catch (e) { if (my === busy) { at = show in NAME ? show : 'hub'; ui(); spots(); } return; }
    if (my !== busy) return; if (!gl || calm) { show = id; eye.yaw = eye.pitch = 0; back(); spots(); return; }
    step(path, id === 'street' || (id === 'hub' && from !== 'street'), id);
  }
  function step(path, rev, id) {
    if (show === path[0]) path.shift(); if (!path.length) { walk = null; spots(); return; }
    const b = path[0], A = SC[show], B = SC[b], tgt = (S, k) => { const g = (S.go && S.go[k]) || S.in || [.5, .5]; return S.at(...g); };
    walk = { a: show, b, t: 0, T: b === 'in2' || b === 'in1' ? 1.15 : 1.5, rev, path: path.slice(1), id, pa: rev ? V(0, 0, .16) : (show === 'street' ? A.at(...A.in) : tgt(A, id)).multiplyScalar(.36), pb: rev ? tgt(B, SC[show].go ? id : show).multiplyScalar(.3) : V(0, 0, .14), y: eye.yaw, p: eye.pitch };
  }
  const back = () => { $('#bg').style.backgroundImage = `url(${SC[show].url})`; };

  /* ---------- डिब्बा खोलना: असली फ़ोटो डिब्बे से निकलकर सामने आती हैं ---------- */
  const over = gl && new THREE.Scene(); let cards = [];
  function openBox(h) {
    if (opened === h) return; closeBox(); opened = h; sheet(h); document.body.classList.add('open'); ui(); spots();
    Promise.all(h.cat.photos.map(product)).then(ims => {
      if (opened !== h) return; sheet(h, true); if (!gl) return;
      const L = ims.filter(Boolean).slice(0, 3);
      cards = [0, 1, 2].slice(0, L.length).map(i => { const t = new THREE.Texture(L[i]); t.needsUpdate = true; const g = new THREE.Group(), o = { transparent: true, depthTest: false }, f = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshBasicMaterial({ color: 0xffffff, ...o })), q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, ...o })); g.add(f, q); f.renderOrder = 10 - i * 2; q.renderOrder = 11 - i * 2; g.userData = { t: -.18 * i, i, tex: t }; g.visible = false; over.add(g); return g; });
    });
  }
  function closeBox() {
    cards.forEach(g => { over.remove(g); g.userData.tex.dispose(); }); cards = [];
    opened = null; $('#sheet').hidden = true; $('#sheet').classList.remove('tall'); document.body.classList.remove('open'); spots();
  }

  /* ---------- पर्ची / लिस्ट ---------- */
  const key = (h, it) => `${DEPTS[h.di].name} › ${h.cat.name} › ${it}`;
  function wa() {
    const L = [...picks], t = L.length ? `नमस्ते ${SHOP.name}, मुझे इन वैरायटी की फ़ोटो और होलसेल रेट भेजिए:\n` + L.map((x, i) => `${i + 1}. ${x}`).join('\n') : `नमस्ते ${SHOP.name}, मैंने आपकी ऑनलाइन दुकान देखी। होलसेल माल की जानकारी चाहिए।`;
    return `https://wa.me/${SHOP.wa}?text=${encodeURIComponent(t)}`;
  }
  function save() { try { localStorage.setItem('prachi3d', JSON.stringify([...picks])); } catch (e) {} $('#count').textContent = picks.size || ''; $('#wa').href = wa(); const g = $('#sheet .go'); if (g) { g.href = wa(); g.textContent = goText(); } }
  const goText = () => picks.size ? `${picks.size} वैरायटी का रेट WhatsApp पर पूछें` : 'WhatsApp पर रेट पूछें';
  function sheet(h) {
    const s = $('#sheet'), c = h.cat;
    s.innerHTML = `<header><h2>${esc(c.name)}<small>${esc(DEPTS[h.di].name)}, ${c.items.length} वैरायटी</small></h2><button class="x" aria-label="डिब्बा बंद करें">×</button></header>
      <div class="body">${c.photos.length ? `<div class="pics">${c.photos.filter(n => url[n]).map(n => `<button data-n="${n}" aria-label="फ़ोटो बड़ी करें"><img src="${url[n]}" alt="${esc(c.name)}"></button>`).join('')}</div>` : `<p class="note">इस माल की फ़ोटो अभी यहाँ नहीं है। वैरायटी चुनकर WhatsApp करें।</p>`}
      <ul class="list">${c.items.map((it, i) => `<li><button data-i="${i}" aria-pressed="${picks.has(key(h, it))}"><span>${esc(it)}</span><i></i></button></li>`).join('')}</ul></div>
      <a class="go" target="_blank" rel="noopener"></a>`;
    const mark = b => b.querySelector('i').textContent = b.getAttribute('aria-pressed') === 'true' ? 'चुना' : 'चुनें';
    s.querySelectorAll('[data-i]').forEach(b => { mark(b); b.onclick = () => { const k = key(h, c.items[b.dataset.i]), on = !picks.has(k); on ? picks.add(k) : picks.delete(k); b.setAttribute('aria-pressed', on); mark(b); save(); }; });
    s.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const d = document.createElement('button'); d.id = 'big'; d.setAttribute('aria-label', 'बंद करें'); d.innerHTML = `<img src="${url[b.dataset.n]}" alt="">`; d.onclick = () => d.remove(); document.body.append(d); d.focus(); });
    s.querySelector('.x').onclick = () => { closeBox(); ui(); }; s.hidden = false; save();
  }
  /* पूरे माल की लिस्ट एक साथ */
  $('#all').onclick = () => {
    closeBox(); const s = $('#sheet');
    s.innerHTML = `<header><h2>माल की लिस्ट<small>जो चाहिए उसे चुनें, फिर WhatsApp करें</small></h2><button class="x" aria-label="लिस्ट बंद करें">×</button></header><div class="body">${DEPTS.map((d, di) => `<h3>${esc(d.name)}</h3>${d.cats.map((c, ci) => `<details><summary>${esc(c.name)}<small>${c.items.length} वैरायटी</small></summary><button class="see" data-d="${di}" data-c="${ci}">दुकान में देखें</button><ul class="list">${c.items.map((it, i) => `<li><button data-p="${di},${ci},${i}" aria-pressed="${picks.has(key({ di, cat: c }, it))}"><span>${esc(it)}</span><i></i></button></li>`).join('')}</ul></details>`).join('')}`).join('')}</div><a class="go" target="_blank" rel="noopener"></a>`;
    const mark = b => b.querySelector('i').textContent = b.getAttribute('aria-pressed') === 'true' ? 'चुना' : 'चुनें';
    s.querySelectorAll('[data-p]').forEach(b => { mark(b); b.onclick = () => { const [di, ci, i] = b.dataset.p.split(','), cat = DEPTS[di].cats[ci], k = key({ di, cat }, cat.items[i]), on = !picks.has(k); on ? picks.add(k) : picks.delete(k); b.setAttribute('aria-pressed', on); mark(b); save(); }; });
    s.querySelectorAll('.see').forEach(b => b.onclick = async () => { const di = +b.dataset.d, h = heroOf(di, +b.dataset.c), id = DEPTS[di].id; goTo(id); for (let i = 0; i < 150 && at === id && (walk || show !== id); i++) await new Promise(r => setTimeout(r, 80)); if (at === id && show === id) openBox(h); });
    s.querySelector('.x').onclick = () => { closeBox(); ui(); }; s.classList.add('tall'); s.hidden = false; document.body.classList.add('open'); save();
  };
  $('#info').onclick = () => {
    closeBox(); const s = $('#sheet'), q = encodeURIComponent('Prachi Jewellers 5 Nai Bagad Ranipura Indore');
    s.innerHTML = `<header><h2>${SHOP.name}<small>सिर्फ़ होलसेल, 1-2 पीस नहीं</small></h2><button class="x" aria-label="बंद करें">×</button></header><div class="body"><dl>
      <div><dt>पता</dt><dd>${SHOP.address}<br>${SHOP.landmark}<br><a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">नक्शे पर देखें</a></dd></div>
      <div><dt>फ़ोन और WhatsApp</dt><dd>${SHOP.phone}</dd></div><div><dt>कम से कम ऑर्डर</dt><dd>${SHOP.minOrder}</dd></div>
      <div><dt>Instagram</dt><dd><a href="https://www.instagram.com/${SHOP.insta}" target="_blank" rel="noopener">@${SHOP.insta}</a></dd></div></dl></div><a class="go" target="_blank" rel="noopener"></a>`;
    s.querySelector('.x').onclick = () => { closeBox(); ui(); }; s.hidden = false; document.body.classList.add('open'); save();
  };

  /* ---------- फ़ोटो के ऊपर के निशान ---------- */
  const ARROW = '<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M50 4L96 50H70V76H30V50H4z"/><path d="M30 84H70V96H30zM30 104H70V114H30z"/></svg>';
  let pins = [];
  function spots() {
    const el = $('#spots'); el.innerHTML = ''; pins = []; if (walk || opened || show !== at || !gl) return;
    const add = (cls, html, uv, fn, name) => { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.setAttribute('aria-label', name); b.onclick = fn; el.append(b); pins.push({ b, p: SC[show].at(...uv), w: b.offsetWidth / 2 }); };
    Object.entries(SC[show].go || {}).forEach(([k, uv]) => add(show === 'street' ? 'floor' : 'pin to', show === 'street' ? ARROW : `<b>${esc(NAME[k])}</b>`, uv, () => goTo(k), show === 'street' ? 'दुकान के अंदर जाएँ' : NAME[k] + ' की तरफ़ जाएँ'));
    const di = DEPTS.findIndex(d => d.id === at); if (di >= 0) DEPTS[di].cats.forEach((c, ci) => { if (c.at) add('pin', `<b>${esc(c.name)}</b>`, c.at, () => openBox(heroOf(di, ci)), c.name + ' का डिब्बा खोलें'); });
  }

  /* ---------- नीचे के बटन ---------- */
  const memo = {}, heroOf = (di, ci) => memo[di + '_' + ci] = memo[di + '_' + ci] || { di, ci, cat: DEPTS[di].cats[ci] };
  $('#depts').innerHTML = ['street', ...DEPTS.map(d => d.id)].map(k => `<button data-k="${k}">${NAME[k]}</button>`).join('');
  $('#depts').onclick = e => { const b = e.target.closest('button'); if (b) goTo(b.dataset.k); };
  $('#enter').onclick = () => goTo('hub');
  const hop = k => goTo(TOUR[(TOUR.indexOf(at) + k + TOUR.length) % TOUR.length]);
  $('#next').onclick = () => hop(1); $('#prev').onclick = () => hop(-1);
  $('#boxes').onclick = e => { const b = e.target.closest('button'); if (b) openBox(heroOf(+b.dataset.d, +b.dataset.c)); };
  function ui() {
    const out = at === 'street', di = DEPTS.findIndex(d => d.id === at);
    $('#enter').hidden = !out; $('#walk').hidden = out;
    $('#boxes').innerHTML = di < 0 ? '' : DEPTS[di].cats.map((c, i) => `<button data-d="${di}" data-c="${i}">${esc(c.name)}</button>`).join('');
    document.querySelectorAll('#depts button').forEach(b => { const on = b.dataset.k === at; b.setAttribute('aria-current', on); if (on) { const r = $('#depts'); r.scrollTo({ left: b.offsetLeft - r.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); } });
  }
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { const b = $('#big'); b ? b.remove() : (closeBox(), ui()); }
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'ArrowUp') hop(1); if (e.key === 'ArrowDown') hop(-1); if (e.key === 'ArrowLeft') eye.yaw += .15; if (e.key === 'ArrowRight') eye.yaw -= .15;
  });

  /* ---------- उँगली / माउस ---------- */
  let drag = null, wheel = 0;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.m > 8 && !walk && !opened) { const k = 2 * SC[show].tv / H; eye.yaw += dx * k; eye.pitch += dy * k; } });
  const up = e => { if (drag && drag.m <= 8 && e.type === 'pointerup' && !walk) { if (!$('#sheet').hidden) { closeBox(); ui(); } else if (at === 'street') goTo('hub'); } drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (walk) return; wheel += e.deltaY; if (Math.abs(wheel) > 160) { hop(wheel < 0 ? 1 : -1); wheel = 0; } }, { passive: false });
  function size() { W = innerWidth; H = innerHeight; if (gl) { gl.setPixelRatio(Math.min(devicePixelRatio, W < 760 ? 2.5 : 2)); gl.setSize(W, H, false); } }
  addEventListener('resize', size); size();

  /* ---------- हर फ़्रेम ---------- */
  const ocam = gl && new THREE.PerspectiveCamera(60, 1, .01, 10), tmp = gl && V(0, 0, 0);
  function aim(S, pos, yaw, pitch, o, dim) {
    const av = W / H, wide = av > S.ap * 1.25; S.tv = (wide ? TH : Math.min(TH, TH * S.ap / av)) / (wide ? 1 : 1.07);
    const my = Math.max(wide ? .07 : .02, Math.atan(TH * S.ap) - Math.atan(S.tv * av) - .015), mp = Math.max(.02, Math.atan(TH) - Math.atan(S.tv) - .015);
    if (S === SC[show] && !walk) { eye.yaw = clamp(eye.yaw, -my, my); eye.pitch = clamp(eye.pitch, -mp, mp); yaw = clamp(yaw, -my - .5 * eye.zoom, my + .5 * eye.zoom); }
    const c = S.cam; c.fov = 2 * Math.atan(S.tv) * 180 / Math.PI; c.aspect = av; c.position.copy(pos); c.rotation.set(pitch, yaw, 0);
    if (eye.ox + eye.oy > .5) c.setViewOffset(W, H, eye.ox, eye.oy, W, H); else if (c.view && c.view.enabled) c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld();
    S.mat.opacity = o; S.mat.color.setScalar(dim); return c;
  }
  let last = 0; const pos = gl && V(0, 0, 0), foc = gl && V(0, 0, -1);
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; const T = ms / 1000, ez = calm ? 1 : 1 - Math.exp(-dt * 5), sh = $('#sheet'), on = !sh.hidden, wide = W >= 760;
    eye.ox += ((on && wide ? sh.offsetWidth / 2 : 0) - eye.ox) * ez; eye.oy += ((on && !wide ? sh.offsetHeight / 2 - 20 : 0) - eye.oy) * ez; eye.zoom += ((opened ? 1 : 0) - eye.zoom) * ez;
    gl.clear();
    if (walk) {
      walk.t = Math.min(1, walk.t + dt / walk.T); const k = walk.t, A = SC[walk.a], B = SC[walk.b], e = k * k * (1.6 - .6 * k), o = ss(.5, .95, k), bob = Math.sin(k * walk.T * 9) * .006;
      pos.copy(walk.pa).multiplyScalar(e); pos.y += bob; gl.render(A.scene, aim(A, pos, walk.y * (1 - k), walk.p * (1 - k), 1, 1)); gl.clearDepth();
      pos.copy(walk.pb).multiplyScalar((1 - k) * (1 - k) * 1.6); pos.y += bob; if (o > 0) gl.render(B.scene, aim(B, pos, 0, 0, o, 1));
      if (k >= 1) { show = walk.b; eye.yaw = eye.pitch = 0; back(); const w = walk; walk = null; if (w.path.length) step(w.path, w.rev, w.id); else spots(); }
      return;
    }
    const S = SC[show], z = eye.zoom; if (opened) { opened.pt = opened.pt || S.at(...(opened.cat.at || [.5, .45])); foc.copy(opened.pt); }
    pos.set(-eye.yaw * .3, eye.pitch * .2, 0); if (!calm) { pos.x += Math.sin(T * .55) * .022 * (1 - z); pos.y += Math.sin(T * .42) * .009 * (1 - z); }
    pos.lerp(tmp.copy(foc).multiplyScalar(.42), z * .9);
    const c = aim(S, pos, eye.yaw * (1 - z) + z * Math.atan2(-foc.x, -foc.z) * .5, eye.pitch * (1 - z), 1, 1 - .5 * z); gl.render(S.scene, c);
    pins.forEach(q => { tmp.copy(q.p).project(c); const x = (tmp.x + 1) / 2 * W, y = (1 - tmp.y) / 2 * H, vis = x > 6 && x < W - 6 && y > 60 && y < H - 60; q.b.style.visibility = vis ? '' : 'hidden'; if (vis) q.b.style.transform = `translate(${clamp(x, q.w + 6, Math.max(q.w + 6, W - q.w - 6))}px,${y}px)`; });
    if (cards.length) {
      ocam.fov = c.fov; ocam.aspect = c.aspect; if (c.view && c.view.enabled) ocam.setViewOffset(W, H, eye.ox, eye.oy, W, H); else ocam.clearViewOffset(); ocam.updateProjectionMatrix();
      tmp.copy(foc).applyMatrix4(c.matrixWorldInverse); const hw = S.tv * Math.min(c.aspect, .8), s = Math.min(1.18 * hw, .8 * S.tv);
      cards.forEach(g => { const u = g.userData; u.t = calm ? 1 : Math.min(1, u.t + dt / .85); const e = ss(0, 1, u.t), n = u.i ? (u.i === 1 ? -1 : 1) : 0, two = cards.length === 2; g.visible = u.t > 0; g.position.set(tmp.x / -tmp.z * (1 - e) + (two ? (u.i ? .5 : -.5) : n * .62) * hw * e, tmp.y / -tmp.z * (1 - e) + (Math.sin(e * Math.PI) * .1 + (n && !two ? .06 : -.01)) * S.tv + (calm ? 0 : Math.sin(T * 1.5 + u.i) * .006), -1); g.rotation.set(0, (1 - e) * 2.4 - (two ? 0 : n * .35) * e + (calm ? 0 : Math.sin(T * .9 + u.i) * .07), 0); g.scale.setScalar(Math.max(.001, e) * s * (two ? .8 : n ? .72 : 1)); });
      gl.clearDepth(); gl.render(over, ocam);
    }
  }

  save(); ui(); back(); $('#nav').hidden = false; $('#load').classList.add('off'); setTimeout(() => $('#load').remove(), 700);
  if (gl) { spots(); requestAnimationFrame(frame); } else document.body.classList.add('flat');
  window.__shop = { goTo, openBox, heroOf, closeBox, get at() { return at; }, get walking() { return !!walk || show !== at; }, get pins() { return pins.length; } };
})();
