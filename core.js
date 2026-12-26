/* साझा कोड: ग्राहक पेज (index.html) और एडमिन पेज (admin.html) दोनों इसी से एक ही डेटा पढ़ते हैं */
/* ============ helpers ============ */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const CFG = window.APP_CONFIG || {};
const CATS = { payal: 'पायल', bichiya: 'बिछिया', kandora: 'कंदोरा', bracelet: 'ब्रेसलेट', chudi: 'चूड़ी', chain: 'चेन',
  micro_ms: 'माइक्रो मंगलसूत्र', micro_km: 'माइक्रो कटोरी माला', chalu_ms: 'चालू मंगलसूत्र', chalu_km: 'चालू कटोरी माला' };
// दो हिस्से: सिल्वर (पुराना ग्राहक लिंक) और मंगलसूत्र (अलग ग्राहक लिंक: mangalsutra/)। डेटा, लॉगिन और फ़ोटो एक ही जगह।
const SECTIONS = {
  silver: { name: 'सिल्वर', title: 'पायल बिछिया', path: '', cats: ['payal','bichiya','kandora','bracelet','chudi','chain'] },
  mangal: { name: 'मंगलसूत्र', title: 'मंगलसूत्र माला', path: 'mangalsutra/', cats: ['micro_ms','micro_km','chalu_ms','chalu_km'] }
};
const sectionOf = c => Object.keys(SECTIONS).find(k => SECTIONS[k].cats.includes(c)) || 'silver';
const hasKilo = c => sectionOf(typeof c === 'string' ? c : c?.category) !== 'mangal'; // मंगलसूत्र/माला का रेट सिर्फ़ पीस से
// दूसरा रेट किस हिसाब से: जोड़ी या पीस
const CAT_UNIT = { payal: 'जोड़ी', bichiya: 'जोड़ी', kandora: 'पीस', bracelet: 'पीस', chudi: 'जोड़ी', chain: 'पीस', micro_ms: 'पीस', micro_km: 'पीस', chalu_ms: 'पीस', chalu_km: 'पीस' };
const unitOf = c => CAT_UNIT[typeof c === 'string' ? c : c?.category] || 'जोड़ी';
/* ===== आइकन: एक ही स्टाइल (outline, गोल किनारे) ===== */
const IC = {
  lock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  sort:'<path d="M7 4v16M3.5 7.5 7 4l3.5 3.5M17 20V4M13.5 16.5 17 20l3.5-3.5"/>',
  add:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  grid:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  share:'<path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 11H6a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 18 11h-1"/>',
  camera:'<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.5-2h5.6l1.5 2h1.2A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5Z"/><circle cx="12" cy="13" r="3.5"/>',
  rupee:'<path d="M7 4.5h10M7 9h10M7 4.5h3.5a4.5 4.5 0 0 1 0 9H7l8 6.5"/>',
  tag:'<path d="M3.5 12.6V5A1.5 1.5 0 0 1 5 3.5h7.6L21 12l-8.5 8.5Z"/><circle cx="8" cy="8" r="1.6"/>',
  photos:'<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m5 17 4.5-4.5 3 3 2.5-2.5 4 4"/>',
  megaphone:'<path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1Z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
  store:'<path d="M4 9.5 5.5 4h13L20 9.5a2.5 2.5 0 0 1-4.7 1.2 2.6 2.6 0 0 1-4.6 0A2.5 2.5 0 0 1 4 9.5Z"/><path d="M5 12v8h14v-8M10 20v-5h4v5"/>',
  phone:'<path d="M5 4h3l1.5 4-2 1.2a11 11 0 0 0 5.3 5.3l1.2-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.6v.4"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  refresh:'<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  spark:'<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8Z"/><path d="M18.5 16v4M16.5 18h4"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
  x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  down:'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  up:'<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>',
  out:'<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>',
  copy:'<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
  eye:'<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="3"/>',
  key:'<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l2.5 2.5M14 8l2 2"/>',
  box:'<path d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5Z"/><path d="M4 7.5 12 11l8-3.5M12 11v9"/>',
  trash:'<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
  payal:'<path d="M3 8c2 5 5 7 9 7s7-2 9-7"/><circle cx="7" cy="15.4" r="1.5"/><circle cx="12" cy="17" r="1.5"/><circle cx="17" cy="15.4" r="1.5"/>',
  bichiya:'<ellipse cx="12" cy="15" rx="7" ry="4.5"/><circle cx="12" cy="7.5" r="2.8"/>'
};
const ic = (n, cls = '') => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
// HTML में <span data-ic="lock"> जैसी जगहों पर आइकन भरें
document.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = ic(el.dataset.ic); });
const SHARE_ICON = ic('share');
const PLAY = '<svg viewBox="0 0 10 12"><path d="M0 0l10 6-10 6z"/></svg>';

let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true,2400); }

const DEFAULT_SETTINGS = {
  shopName: 'प्राची ज्वेलर्स, रानीपुरा इंदौर',
  whatsapp: '',
  custPass: '',  // खाली = ग्राहक लिंक बिना पासवर्ड खुलेगा
  notice: '',    // ग्राहक पेज पर सबसे ऊपर दिखने वाली सूचना (खाली = नहीं दिखेगी)
  info: 'पूरे भारत में कूरियर डिलीवरी (चार्ज वज़न और जगह के हिसाब से)\nपेमेंट: UPI से, माल भेजने से पहले पूरा पेमेंट\nसिर्फ़ टूटा या गलत माल बदला जाता है\nसिर्फ़ होलसेल, कोई कम से कम ऑर्डर नहीं'
};
// पिछले 7 दिन में डाला गया माल "नया" कहलाएगा
const NEW_DAYS = 7;
const isNew = p => !!p.is_new || (p.created_at && Date.now() - new Date(p.created_at).getTime() < NEW_DAYS * 864e5);

/* ============ price ============ */
// हर डिज़ाइन पर दो फ़िक्स रेट: किलो का और जोड़ी का
const rk = p => num(p.rate_kg), rp = p => num(p.rate_pair);
const rateKgTxt = p => rk(p) ? inr(rk(p)) + '/किलो' : '';
const ratePairTxt = p => rp(p) ? inr(rp(p)) + '/' + unitOf(p) : '';
const sortVal = p => rk(p) || rp(p) * 25;

/* ============ image compression ============ */
function compress(file, max = 1600, q = .85){
  return new Promise((res) => {
    const img = new Image(); const u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob(b => res(b || file), 'image/jpeg', q);
    };
    img.onerror = () => { URL.revokeObjectURL(u); res(file); };
    img.src = u;
  });
}

/* ============ sample art (demo only) ============ */
function payalSVG(bg, n){
  let beads = '', bells = '';
  for (let i=0;i<=16;i++){ const x=40+i*20, y=150+Math.sin(i/16*Math.PI)*70; beads += `<circle cx="${x}" cy="${y}" r="7" fill="url(#s)" stroke="#8a8f98" stroke-width="1"/>`;
    if (i%2===0 && i>0 && i<16) bells += `<line x1="${x}" y1="${y+7}" x2="${x}" y2="${y+20+n*2}" stroke="#9aa0a8" stroke-width="2"/><path d="M${x-7} ${y+30+n*2} q7 -16 14 0 z" fill="url(#s)" stroke="#7d828a"/><circle cx="${x}" cy="${y+31+n*2}" r="2.4" fill="#6c7078"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><radialGradient id="s" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#d9dde2"/><stop offset="1" stop-color="#9ca2aa"/></radialGradient></defs><rect width="400" height="400" fill="${bg}"/><ellipse cx="200" cy="330" rx="150" ry="18" fill="#000" opacity=".08"/>${bells}${beads}</svg>`;
}
function bichiyaSVG(bg, n){
  let petals='';
  for (let i=0;i<5+n;i++){ const a=i/(5+n)*Math.PI*2; petals += `<ellipse cx="${200+Math.cos(a)*26}" cy="${150+Math.sin(a)*26}" rx="18" ry="12" transform="rotate(${a*180/Math.PI} ${200+Math.cos(a)*26} ${150+Math.sin(a)*26})" fill="url(#s)" stroke="#8a8f98"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><radialGradient id="s" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#d9dde2"/><stop offset="1" stop-color="#9ca2aa"/></radialGradient></defs><rect width="400" height="400" fill="${bg}"/><ellipse cx="200" cy="335" rx="120" ry="14" fill="#000" opacity=".08"/><ellipse cx="200" cy="245" rx="110" ry="58" fill="none" stroke="#c9cdd3" stroke-width="16"/><ellipse cx="200" cy="245" rx="110" ry="58" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>${petals}<circle cx="200" cy="150" r="14" fill="url(#s)" stroke="#7d828a"/></svg>`;
}
function malaSVG(bg, n, katori){
  let beads = '';
  for (let i=0;i<=40;i++){ const a = Math.PI*(1.12 - i/40*1.24) , x=200+Math.cos(a)*(120-n*6), y=(i===0||i===40?70:70)+Math.sin(a)*205; const gold = i%(4+n)===0;
    beads += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${gold?7:6}" fill="url(#${gold?'g':'k'})"/>`; }
  const pend = katori ? `<path d="M158 282a20 20 0 0 0 40 0zM202 282a20 20 0 0 0 40 0z" fill="url(#g)" stroke="#a87412"/><circle cx="200" cy="284" r="5" fill="#b3202c"/>`
    : `<path d="M200 270l${26+n*4} 24-${26+n*4} 40-${26+n*4}-40z" fill="url(#g)" stroke="#a87412"/><circle cx="200" cy="298" r="8" fill="#b3202c"/><circle cx="200" cy="346" r="6" fill="url(#g)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><radialGradient id="g" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#e2b13c"/><stop offset="1" stop-color="#a87412"/></radialGradient><radialGradient id="k" cx=".35" cy=".3"><stop offset="0" stop-color="#777"/><stop offset=".5" stop-color="#222"/><stop offset="1" stop-color="#000"/></radialGradient></defs><rect width="400" height="400" fill="${bg}"/>${beads}${pend}<text x="200" y="388" text-anchor="middle" font-family="sans-serif" font-size="17" fill="#8a7a66">नमूना</text></svg>`;
}
const svgUrl = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
function sampleProducts(){
  const bgs = ['#f4e9e1','#e5eef5','#efe9f6','#eaf3ea','#f6efe0','#f3e6ea'];
  const P = [
    ['P-101','घुँघरू वाली भारी पायल',2200,95,true,'भारी घुँघरू, चलने पर छन-छन आवाज़। शादी सीज़न में सबसे ज़्यादा बिकने वाली।'],
    ['P-102','रोज़ पहनने वाली हल्की पायल',1900,45,true,'हल्की, पतली चेन। रोज़ पहनने के लिए।'],
    ['P-103','दुल्हन पायल — चौड़ी पट्टी',2400,160,false,'चौड़ी पट्टी, बारीक डिज़ाइन।'],
    ['P-104','बच्चों की पायल',1800,25,false,'छोटे साइज़, गोल किनारे।'],
    ['P-105','चेन डिज़ाइन पायल',2000,55,false,'सिंगल लाइन घुँघरू।'],
    ['P-106','राजस्थानी कड़ी पायल',2100,140,false,'पुराना राजस्थानी डिज़ाइन, भारी।']
  ];
  const B = [
    ['B-201','फूल वाली बिछिया',2300,18,true,'फूल डिज़ाइन, एडजस्टेबल।'],
    ['B-202','सादी छल्ला बिछिया',1900,10,false,'सादी, रोज़ पहनने वाली।'],
    ['B-203','मछली डिज़ाइन बिछिया',2200,15,false,'पारंपरिक मछली डिज़ाइन।'],
    ['B-204','घुँघरू बिछिया सेट (4 पीस)',2400,30,true,'दोनों पैरों के लिए 4 पीस का सेट।']
  ];
  const mk = (cat, a, i) => ({ id:'s'+cat+i, category:cat, code:a[0], title:a[1], rate_kg:a[2], rate_pair:a[3], is_new:a[4], description:a[5],
    in_stock: !(cat==='payal' && i===4), sort: 0, created_at: '2000-01-0' + (9 - i),
    media: [0,1,2].slice(0, i%3+1).map(k => ({ type:'image', url: svgUrl((cat==='payal'?payalSVG:bichiyaSVG)(bgs[(i+k)%6], (i+k)%3)) })) });
  const M = { micro_ms: ['MM-',101,180], micro_km: ['MK-',201,240], chalu_ms: ['CM-',301,45], chalu_km: ['CK-',401,65] };
  const ms = Object.entries(M).flatMap(([cat,[pre,no,rate]]) => [0,1,2].map(i => ({ id:'s'+cat+i, category:cat, code:pre+(no+i), title:'', rate_kg:null, rate_pair:rate+i*rate*.25, is_new:false, description:'', in_stock:true, sort:0, created_at:'2000-01-0'+(9-i),
    media:[{ type:'image', url: svgUrl(malaSVG(bgs[(i+no)%6], i, cat.endsWith('km'))) }] })));
  return [...P.map((a,i)=>mk('payal',a,i)), ...B.map((a,i)=>mk('bichiya',a,i)), ...ms];
}

/* ============ data stores ============ */
// Demo store: keeps everything in this browser (IndexedDB), falls back to memory.
function demoStore(){
  let state = { settings: {...DEFAULT_SETTINGS, whatsapp:'919999999999'}, products: sampleProducts() };
  // प्रीव्यू में दोनों पैनल एक ही पेज में हों तो एक ही डेटा बाँटें
  let hub = null; try { hub = window.parent !== window ? window.parent.__payalHub || null : null; } catch {}
  let bc = null; try { bc = new BroadcastChannel('payal-demo'); } catch {}
  let dbp = null;
  try { dbp = new Promise((res, rej) => { const r = indexedDB.open('payal-demo-4', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); } catch { dbp = null; }
  const idb = async (mode, fn) => { if (!dbp) return; const db = await dbp; return new Promise((res, rej) => { const tx = db.transaction('kv', mode); const q = fn(tx.objectStore('kv')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); };
  const load = async () => { try { const s = await idb('readonly', st => st.get('state')); if (s && s.products) state = s; } catch {} return state; };
  const persist = async () => { await idb('readwrite', s => s.put(state, 'state')).catch(()=>{}); hub && hub.listeners.forEach(f => { try { f(); } catch {} }); try { bc && bc.postMessage('changed'); } catch {} };
  let admin = false; try { admin = sessionStorage.getItem('demo-admin') === '1'; } catch {}
  return {
    demo: true,
    async init(){ if (hub) { hub.p = hub.p || load(); state = await hub.p; } else await load(); },
    onChange(cb){ hub && hub.listeners.push(async () => { cb(); }); bc && (bc.onmessage = async () => { if (!hub) await load(); cb(); }); },
    async getSettings(){ return {...DEFAULT_SETTINGS, ...state.settings}; },
    async saveSettings(d){ state.settings = d; await persist(); },
    async listProducts(){ return state.products.slice(); },
    async saveProduct(p){ if (!p.id) { p.id = 'd' + Date.now(); p.created_at = new Date().toISOString(); } const i = state.products.findIndex(x => x.id === p.id); if (i >= 0) state.products[i] = p; else state.products.unshift(p); await persist(); return p; },
    async deleteProduct(id){ state.products = state.products.filter(p => p.id !== id); await persist(); },
    async saveMany(rows){ const t = Date.now(); rows.forEach((p,i) => { p.id = 'd' + t + '-' + i; p.created_at = p.created_at || new Date(t + rows.length - i).toISOString(); }); state.products.unshift(...rows); await persist(); return rows; },
    async upload(file, type){ return { type, blob: file }; },
    async removeMedia(){},
    async login(email, pw){ if (pw !== '1234') throw new Error('पासवर्ड गलत है'); admin = true; try { sessionStorage.setItem('demo-admin','1'); } catch {} },
    async logout(){ admin = false; try { sessionStorage.removeItem('demo-admin'); } catch {} },
    async changePin(email, oldPw, newPw){ if (oldPw !== '1234') throw new Error('पुराना पिन गलत है'); },
    async isAdmin(){ return admin; }
  };
}

// Supabase store: real, shared with all customers.
function supaStore(){
  let sb;
  const B = CFG.BUCKET || 'media';
  return {
    demo: false,
    async init(){
      await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js'; s.onload = res; s.onerror = () => rej(new Error('इंटरनेट चेक करें')); document.head.appendChild(s); });
      sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
    },
    async getSettings(){ const { data } = await sb.from('settings').select('data').eq('id', 1).maybeSingle(); return {...DEFAULT_SETTINGS, ...(data?.data || {})}; },
    async saveSettings(d){ const { error } = await sb.from('settings').upsert({ id: 1, data: d }); if (error) throw error; },
    async listProducts(){ const { data, error } = await sb.from('products').select('*').order('sort', { ascending: true }).order('created_at', { ascending: false }); if (error) throw error; return data || []; },
    async saveProduct(p){
      const row = {...p}; if (!row.id) delete row.id;
      ['rate_kg','rate_pair'].forEach(k => row[k] = row[k] === '' || row[k] == null ? null : num(row[k]));
      const { data, error } = await sb.from('products').upsert(row).select().single(); if (error) throw error; return data;
    },
    async saveMany(rows){
      const clean = rows.map(r => ({...r, rate_kg: r.rate_kg === '' || r.rate_kg == null ? null : num(r.rate_kg), rate_pair: r.rate_pair === '' || r.rate_pair == null ? null : num(r.rate_pair)}));
      const { data, error } = await sb.from('products').insert(clean).select(); if (error) throw error; return data;
    },
    async deleteProduct(id, media){ const paths = (media||[]).flatMap(m => [m.path, m.tpath]).filter(Boolean); if (paths.length) await sb.storage.from(B).remove(paths); const { error } = await sb.from('products').delete().eq('id', id); if (error) throw error; },
    async upload(file, type){
      const ext = type === 'video' ? (file.name.split('.').pop() || 'mp4').toLowerCase() : 'jpg';
      const path = `${type}/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
      const { error } = await sb.storage.from(B).upload(path, file, { contentType: file.type || (type==='video'?'video/mp4':'image/jpeg'), cacheControl: '31536000' });
      if (error) throw error;
      return { type, path, url: sb.storage.from(B).getPublicUrl(path).data.publicUrl };
    },
    async removeMedia(...paths){ paths = paths.filter(Boolean); if (paths.length) await sb.storage.from(B).remove(paths); },
    async login(email, pw){ const { error } = await sb.auth.signInWithPassword({ email, password: pw }); if (error) { const c = error.code || ''; throw new Error(!email ? 'config.js में ADMIN_EMAIL नहीं भरा है' : c === 'email_not_confirmed' ? 'यूज़र कन्फ़र्म नहीं है: Supabase में Auto Confirm के साथ दोबारा बनाएँ' : c === 'invalid_credentials' ? 'पासवर्ड गलत है, या ' + email + ' नाम का यूज़र Supabase में नहीं है' : 'लॉगिन नहीं हुआ: ' + (error.message || c)); } },
    async logout(){ await sb.auth.signOut(); },
    async changePin(email, oldPw, newPw){
      const a = await sb.auth.signInWithPassword({ email, password: oldPw });
      if (a.error) throw new Error(a.error.code === 'invalid_credentials' ? 'पुराना पिन गलत है' : 'जाँच नहीं हुई: ' + (a.error.message || a.error.code));
      const { error } = await sb.auth.updateUser({ password: newPw });
      if (error) throw new Error(error.code === 'weak_password' ? 'नया पिन कम से कम 6 अंक का रखें' : error.code === 'same_password' ? 'नया पिन पुराने जैसा ही है' : 'पिन नहीं बदला: ' + (error.message || error.code));
    },
    async isAdmin(){ const { data } = await sb.auth.getSession(); return !!data.session; }
  };
}

const store = CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY ? supaStore() : demoStore();
let S = {...DEFAULT_SETTINGS};
let PRODUCTS = [];

const blobUrls = new WeakMap();
function mediaUrl(m){
  if (m.url) return /^(https:|data:image\/|blob:|\/)/.test(m.url) ? m.url : '';
  if (m.blob){ if (!blobUrls.has(m.blob)) blobUrls.set(m.blob, URL.createObjectURL(m.blob)); return blobUrls.get(m.blob); }
  return '';
}
// ग्रिड में छोटी कॉपी (thumb), डिज़ाइन खोलने पर बड़ी फ़ोटो
function thumbUrl(m){
  if (m.thumb && /^(https:|blob:|\/)/.test(m.thumb)) return m.thumb;
  if (m.tblob){ if (!blobUrls.has(m.tblob)) blobUrls.set(m.tblob, URL.createObjectURL(m.tblob)); return blobUrls.get(m.tblob); }
  return mediaUrl(m);
}
function mediaTag(m, opts = '', small = false){
  const u = esc(small && m.type !== 'video' ? thumbUrl(m) : mediaUrl(m));
  return m.type === 'video' ? `<video src="${u}#t=0.1" muted playsinline preload="metadata" ${opts}></video>` : `<img src="${u}" alt="" loading="lazy" ${opts}>`;
}

/* ============ links ============ */
// ग्राहक वाली वेबसाइट का पता (एडमिन पेज से भी सही बनेगा)
const shopUrl = () => new URL('./', location.href).href.replace(/admin\.html.*$/, '').replace(/mangalsutra\/$/, '');
const sectionUrl = sec => (sec === 'mangal' ? CFG.SHORT_LINK_MANGAL : CFG.SHORT_LINK) || shopUrl() + SECTIONS[sec].path;
const productLink = p => shopUrl() + SECTIONS[sectionOf(p.category)].path + '#p-' + p.id;
function waLink(text){
  const n = String(S.whatsapp || '').replace(/\D/g, '');
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
}
function waProduct(p){
  const r = [rateKgTxt(p), ratePairTxt(p)].filter(Boolean).join(' · ');
  return waLink(`नमस्ते! होलसेल में यह ${CATS[p.category]} चाहिए:\nडिज़ाइन कोड: ${p.code}\nरेट: ${r}\n${productLink(p)}\n\nकितना माल चाहिए: ${hasKilo(p) ? '____ किलो / ' : ''}____ ${unitOf(p)}\nशहर / पिनकोड: ____`);
}
async function share(title, url){
  try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('लिंक कॉपी हो गया — WhatsApp पर पेस्ट करें'); }
  catch { prompt0(url); }
}
function prompt0(url){ toast('लिंक: ' + url); }
const byOrder = (a,b) => (a.sort||0) - (b.sort||0) || String(b.created_at||b.id).localeCompare(String(a.created_at||a.id));

