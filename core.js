/* साझा कोड: ग्राहक पेज (index.html) और एडमिन पेज (admin.html) दोनों इसी से एक ही डेटा पढ़ते हैं */
/* ============ helpers ============ */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const CFG = window.APP_CONFIG || {};
const CATS = { payal: 'पायल', bichiya: 'बिछिया' };
const WA_ICON = '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>';
const SHARE_ICON = '<svg viewBox="0 0 24 24"><path d="M12 2.6 7.8 6.8l1.4 1.4L11 6.4V15h2V6.4l1.8 1.8 1.4-1.4L12 2.6ZM5 10v10h14V10h-3V8h5v14H3V8h5v2H5Z"/></svg>';
const PLAY = '<svg viewBox="0 0 10 12"><path d="M0 0l10 6-10 6z"/></svg>';

let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true,2400); }

const DEFAULT_SETTINGS = {
  shopName: 'चांदी पायल घर',
  whatsapp: '',
  custPass: '',  // खाली = ग्राहक लिंक बिना पासवर्ड खुलेगा
  notice: '',    // ग्राहक पेज पर सबसे ऊपर दिखने वाली सूचना (खाली = नहीं दिखेगी)
  info: '🚚 पूरे भारत में कूरियर डिलीवरी (चार्ज वज़न और जगह के हिसाब से)\n💳 पेमेंट: UPI से, माल भेजने से पहले पूरा पेमेंट\n🔄 सिर्फ़ टूटा या गलत माल बदला जाता है\n🏪 सिर्फ़ होलसेल, कोई कम से कम ऑर्डर नहीं'
};
// पिछले 7 दिन में डाला गया माल "नया" कहलाएगा
const NEW_DAYS = 7;
const isNew = p => !!p.is_new || (p.created_at && Date.now() - new Date(p.created_at).getTime() < NEW_DAYS * 864e5);

/* ============ price ============ */
// हर डिज़ाइन पर दो फ़िक्स रेट: किलो का और जोड़ी का
const rk = p => num(p.rate_kg), rp = p => num(p.rate_pair);
const rateKgTxt = p => rk(p) ? inr(rk(p)) + '/किलो' : '';
const ratePairTxt = p => rp(p) ? inr(rp(p)) + '/जोड़ी' : '';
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
  return [...P.map((a,i)=>mk('payal',a,i)), ...B.map((a,i)=>mk('bichiya',a,i))];
}

/* ============ data stores ============ */
// Demo store: keeps everything in this browser (IndexedDB), falls back to memory.
function demoStore(){
  let state = { settings: {...DEFAULT_SETTINGS, whatsapp:'919999999999'}, products: sampleProducts() };
  // प्रीव्यू में दोनों पैनल एक ही पेज में हों तो एक ही डेटा बाँटें
  let hub = null; try { hub = window.parent !== window ? window.parent.__payalHub || null : null; } catch {}
  let bc = null; try { bc = new BroadcastChannel('payal-demo'); } catch {}
  let dbp = null;
  try { dbp = new Promise((res, rej) => { const r = indexedDB.open('payal-demo-3', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); } catch { dbp = null; }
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
const shopUrl = () => new URL('./', location.href).href.replace(/admin\.html.*$/, '');
const productLink = p => shopUrl() + '#p-' + p.id;
function waLink(text){
  const n = String(S.whatsapp || '').replace(/\D/g, '');
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
}
function waProduct(p){
  const r = [rateKgTxt(p), ratePairTxt(p)].filter(Boolean).join(' · ');
  return waLink(`नमस्ते! होलसेल में यह ${CATS[p.category]} चाहिए:\nडिज़ाइन कोड: ${p.code}\nरेट: ${r}\n${productLink(p)}\n\nकितना माल चाहिए: ____ किलो / ____ जोड़ी\nशहर / पिनकोड: ____`);
}
async function share(title, url){
  try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('लिंक कॉपी हो गया — WhatsApp पर पेस्ट करें'); }
  catch { prompt0(url); }
}
function prompt0(url){ toast('लिंक: ' + url); }
const byOrder = (a,b) => (a.sort||0) - (b.sort||0) || String(b.created_at||b.id).localeCompare(String(a.created_at||a.id));

