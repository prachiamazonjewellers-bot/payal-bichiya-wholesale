/* बोली समझने वाला हिस्सा (बिना AI). parse(बोला हुआ) → काम की सूची; run(हालत, काम) → नई हालत.
   दोनों शुद्ध हैं: बोलते-बोलते हर बार शुरू की हालत से दोबारा चलता है, इसलिए सुनना सुधरे तो माला भी सुधर जाती है. */
export const norm = s => String(s).normalize("NFD").replace(/\u093c/g, "").normalize("NFC").replace(/ँ/g, "ं").replace(/[०-९]/g, d => "०१२३४५६७८९".indexOf(d)).toLowerCase();
const HN = "एक,दो,तीन,चार,पांच,छह,सात,आठ,नौ,दस,ग्यारह,बारह,तेरह,चौदह,पंद्रह,सोलह,सत्रह,अठारह,उन्नीस,बीस,इक्कीस,बाईस,तेईस,चौबीस,पच्चीस,छब्बीस,सत्ताईस,अट्ठाईस,उनतीस,तीस".split(","), NUM = new Map(HN.map((w, i) => [norm(w), i + 1]));
for (const [n, w] of Object.entries({ .5: "आधा आधी aadha half", 1.5: "डेढ़ dedh", 2.5: "ढाई अढाई dhai", 1.25: "सवा", 1: "ek one", 2: "do two", 3: "teen tin three", 4: "char chaar four", 5: "paanch panch five", 6: "छः छे छ chhe che six", 8: "aath eight", 18: "अट्ठारह अठरा atharah eighteen", 24: "chaubis twentyfour", 30: "tees thirty", 27: "सत्ताइस sattais", 36: "छत्तीस छतीस chhattis" })) for (const x of w.split(" ")) NUM.set(norm(x), +n);
const set = s => new Set(s.split(" ").map(norm));
const INCH = set("इंच इंची इन्च इंज inch inches इंचेस"), MMU = set("mm एमएम मिमी एमम मम मिलीमीटर millimeter एम.एम"), LINE = set("लाइन लाईन लाइने लाइनें लाइनों लड़ लड़ी लड़ियां line lines"), TIMES = set("बार दफा times"), PCS = set("पीस नग दाना दाने piece pieces");
const ADD = set("लगा लगाओ लगाना लगाई लगाया लगाए लगाते लगादो लगाव डाल डाली डालो डालना छोड़ छोड़ो जोड़ जोड़ो रख रखो बना बनाओ add laga lagao daal dalo"), DO = set("कर करो करना करदो kar karo"), DEL = set("हटा हटाओ हटादो निकाल निकालो मिटा मिटाओ काट काटो delete remove hata hatao"), AUX = set("दो दे दीजिए देना दीजिये दिया do de"), COLR = { black: set("काला काली काले kala kali black"), red: set("लाल lal red"), silver: set("सिल्वर सफेद चांदी silver white") };
const UNDO = set("वापस undo कैंसल cancel"), SAVE = set("सेव save"), CLEAR = set("साफ सब सारा सारी पूरी clear"), AGAIN = set("फिर दोबारा दुबारा वही सेम again"), GRP = set("गुच्छा गुच्छे गुच्छी guchha गुस्सा"), COPY = set("कॉपी copy पेस्ट"), NEXT = set("अगला अगली दूसरा दूसरी next"), BIG = set("बड़ा बड़ी"), SMALL = set("छोटा छोटी"), STOP = set("रुको रुक बस stop"), ZIN = set("ज़ूम zoom नजदीक"), NAYI = set("नई नयी नया");
const FILL = set("में को का की के से पर वाला वाली वाले है हैं और भी तो अब ये यह वो वह उसके उसका इसके इसमें उसमें बाद पास नीचे ऊपर बगल साथ एक-एक पीछे आगे पिछला पिछले आखिरी साइड तरफ तक बीच जो हम एकदम बिल्कुल मोती पारा moti ठीक हां जी प्लीज please भाई ऐसा जैसा जैसे मेरे मुझे ले जा जाए जाओ रहा mein ka ki ke one-by-one");
/* [किस्म, बोलने के तरीके]; अलग-अलग तरह से सुनाई देने वाले रूप भी */
const MOTI = [
  ["round", "एस राम|एस राउड|यश राउंड|ऐस राउंड|इस राउंड|एसएस राउंड|एस राउंड|एस राउन्ड|यस राउंड|s राउंड|s round|एसराउंड|एस गोल|राउंड|राउन्ड|round|एस कट|यस कट|s कट|s cut|एसकट"], ["oval", "एस ओवन|ओवन|इस ओवर|यश ओवर|एस ओ वाला|एसओ वाला|एस ओवल|यस ओवल|s ओवल|s oval|एस ओवर|यस ओवर|s ओवर|s over|एसओवल|ओवल|ओवर|oval"], ["bindi", "बिंदी प्यारा|हिंदी पारा|बिंदु पारा|बिंदिया|बिंदी पारा|भिंडी पारा|भिंदी पारा|बिंदी|बिन्दी|भिंदी|भिंडी|bindi"], ["dana", "डॉक्सी पारा|डॉक्सी|डॉट सीपारा|डॉट सिपारा|डॉट कॉम पारा|डॉट सी पारा|डॉट सी|डाट सी|डॉट c|dot c|डॉट पारा|डॉट|डाट|dot"], ["fcut", "वी कार्ड|विकट|विकेट|वी कैट|वी गेट|भी कट|विकट पारा|विकेट पारा|वी कट पारा|वी कट|वीकट|v कट|v cut|बी कट|वि कट"],
  ["cone", "थाली पारा लंबा|लंबा थाली पारा|थाली लंबा|लंबा थाली|लंबी थाली|थाली पारा लम्बा|लम्बा थाली"], ["disco", "खाली पारा|थाली प्यारा|ताली पारा|थाली पारा|थाली|ठाली|thali"], ["cut", "चौरसी|चोरसी|चौरस|चोरस|चोरसिम|चौरसिम|चौरसिया|चोरसा|चौरसा|chorsi|chaurasi|चौरासी"], ["piperg", "पाइप मोती मीना|मीना पाइप|मीना वाला पाइप|पाइप मीना|लाल हरा पाइप|मीना|meena"], ["sjali", "पाइप मोती|पाइप|पाईप|pipe"]
], CHID = "चिड़िया|चिड़ियां|चिड़ियों|चिट्ठी|छड़ी|छड़|झिड़|काली चिड़|चिड़|चिड़ी|चिड़की|चिड़कि|चीड़|चिढ़|चिर|छिड़|चिट|चिड़ा|पोत|पालिया|chid|chidh", TYRE = "टाइगर|तायर|डायर|तैयार|टायर|टाइर|टायरा|टायल|टियर|टाइल|क्रिस्टल|क्रिस्टल मोती|tyre|tire|crystal", PEND = "पेंडल|पेंडेंट|पैंडल|पेंडिल|पेंडुलम|पैंडेंट|पेन्डल|pendal|pendant|pendulum", MALA = "माला|मंगलसूत्र|mala";
const KNOWN = x => [INCH, MMU, LINE, TIMES, PCS, ADD, DO, DEL, AUX, UNDO, SAVE, CLEAR, AGAIN, GRP, COPY, NEXT, BIG, SMALL, STOP, ZIN, NAYI, FILL, ...Object.values(COLR)].some(q => q.has(x)) || NUM.has(x);
const lev1 = (a, b) => { if (a === b) return true; const m = a.length, n = b.length; if (Math.min(m, n) < 4 || Math.abs(m - n) > 1) return false; let i = 0; while (i < m && i < n && a[i] === b[i]) i++; return a.slice(i + (m >= n ? 1 : 0)) === b.slice(i + (n >= m ? 1 : 0)); };
/* एक जैसी आवाज़ वाले अक्षर एक मानो: इ/ई, उ/ऊ, ट/ठ/त, ड/ढ/द, श/स, ऑ/ओ, अनुस्वार */
const fold = w => w.replace(/[\u0901\u0902\u0903\u094d]/g, "").replace(/[ीि]/g, "ि").replace(/[ूु]/g, "ु").replace(/[ौोॉॊ]/g, "ो").replace(/[ैेॅॆ]/g, "े").replace(/ई/g, "इ").replace(/ऊ/g, "उ").replace(/[औऑ]/g, "ओ").replace(/[ठतथ]/g, "ट").replace(/[ढदध]/g, "ड").replace(/[शष]/g, "स").replace(/[णङञ]/g, "न").replace(/[भव]/g, "ब").replace(/ख/g, "क").replace(/घ/g, "ग").replace(/छ/g, "च").replace(/फ/g, "प");
const like = (a, b) => lev1(a, b) || a.length > 3 && b.length > 3 && fold(a) === fold(b);
/* दो बोलियाँ कितनी अलग हैं (0 = एक जैसी). मात्रा का फ़र्क आधा गिनते हैं */
const vow = ch => /[\u093e-\u094c]/.test(ch) ? .5 : 1;
function far(a, b) { let p = [0]; for (const y of b) p.push(p[p.length - 1] + vow(y)); for (const x of a) { const q = [p[0] + vow(x)]; let j = 0; for (const y of b) { j++; q.push(Math.min(p[j] + vow(x), q[j - 1] + vow(y), p[j - 1] + (x === y ? 0 : Math.max(vow(x), vow(y))))); } p = q; } let n = 0, m = 0; for (const x of a) n += vow(x); for (const y of b) m += vow(y); return p[p.length - 1] / Math.max(n, m, 1); }
const HARD = set("बीच पीछे आगे पहले पहला तक साइड तरफ अगल सिर्फ हर सभी दोनों बाकी नहीं मत गलत उल्टा बदल बदलो जितना");
function dictionary(own) { const L = []; const add = (t, s) => { for (const x of s.split("|")) { const w = norm(x).split(/\s+/).filter(Boolean); if (w.length) L.push([t, w]); } }; for (const [k, s] of MOTI) add({ e: "bead", k }, s); for (const [k, n] of own || []) if (n && !/^\d+$/.test(n)) add({ e: "bead", k }, n.replace(/\d+\s*[×x]\s*\d+/g, "").trim() || "\u0000"); add({ e: "chid" }, CHID); add({ e: "tyre" }, TYRE); add({ e: "pend" }, PEND); add({ e: "mala" }, MALA); return L.sort((a, b) => b[1].length - a[1].length || b[1].join("").length - a[1].join("").length); }

export function parse(text, own) {
  const w = norm(text).replace(/एम\s*\.?\s*एम\.?/g, " mm ").replace(/m\s*\.\s*m\.?/g, " mm ").replace(/(\d+)\s*(?:×|x|\*|बाय|बाई|by|गुणा)\s*(\d+)/g, " पाइप612 ").replace(/(^|\s)6\s*12(?=\s|$)/g, " पाइप612 ").replace(/["″]/g, " इंच ").replace(/(\d)(?=[^\d.\s])/g, "$1 ").replace(/([^\d.\s])(?=\d)/g, "$1 ").replace(/पाइप 612/g, "पाइप612").replace(/थ्री\s*डी|3\s*d(?![a-z])|3\s*डी/g, " 3dview ").replace(/[,;।|!?()]+/g, " , ").replace(/\.(?!\d)/g, " ").split(/\s+/).filter(Boolean), D = dictionary(own), out = [], bad = []; let sure = true;
  let c = {}, i = 0;
  const has = () => c.e || c.inch || c.mm || c.lines || c.n || c.col || c.grp || c.again || c.next || c.act || c.scale, flush = () => { if (has()) { const { t, ...q } = c; out.push(q); } c = {}; };
  const numAt = j => { const v = /^\d+(\.\d+)?$/.test(w[j] || "") ? +w[j] : NUM.get(w[j]); return v; }, entAt = j => { for (const fuzzy of [0, 1]) for (const [t, a] of D) if (a.every((x, z) => w[j + z] === x || fuzzy && w[j + z] && !KNOWN(w[j + z]) && like(w[j + z], x))) return [t, a.length, fuzzy]; return wide(j); }, seen = {};
  /* नाम किसी से हूबहू न मिले तो सबसे मिलती-जुलती बोली वाला मोती, पर तभी जब दूसरा कोई उतना पास न हो */
  const wide = j => { if (j in seen) return seen[j]; seen[j] = null; if (!w[j] || w[j] === "," || KNOWN(w[j]) || /\d/.test(w[j])) return null; let b = null, b2 = 9; for (let n = 1; n <= 3 && w[j + n - 1] && w[j + n - 1] !== ","; n++) { if (n > 1 && ADD.has(w[j + n - 1])) break; const a = fold(w.slice(j, j + n).join("")); if (a.length < 4) continue; for (const [t, z] of D) { const y = fold(z.join("")); if (y.length < 4) continue; const d = far(a, y), same = b && b[0].e === t.e && b[0].k === t.k; if (!b || d < b[3]) { if (b && !same) b2 = b[3]; b = [t, n, 1, d]; } else if (!same && d < b2) b2 = d; } } if (b && b[3] <= .3 && b2 - b[3] > .06) seen[j] = b; return seen[j]; };
  const colAt = j => { for (const k in COLR) if (COLR[k].has(w[j])) return k; return null; };
  const entSoon = j => { for (let z = 0; z < 7 && j < w.length; z++, j++) { if (entAt(j) || w[j] === "पाइप612") return true; if (!FILL.has(w[j]) && !colAt(j) && numAt(j) === undefined && !MMU.has(w[j]) && !INCH.has(w[j]) && !LINE.has(w[j])) return false; } return false; };
  const near = j => entAt(j) || colAt(j) && entAt(j + 1), KA = /^(का|की|के|वाला|वाली|वाले)$/;
  while (i < w.length) {
    const x = w[i];
    if (x === ",") { if (c.e || c.act) flush(); i++; continue; }
    if (x === "पाइप612") { if (c.e && !(c.e === "bead" && c.k === "sjali")) flush(); c.e = "bead"; c.k = "sjali"; i++; const n = entAt(i); if (n && n[0].k === "sjali") i += n[1]; continue; }
    if (x === "3dview") { flush(); out.push({ act: "3d" }); i++; while (AUX.has(w[i]) || FILL.has(w[i]) || /^दिखा|^देख/.test(w[i] || "")) i++; continue; }
    const n = numAt(i); if (n !== undefined) {
      const u = w[i + 1], after = i + 2, unit = INCH.has(u) ? "inch" : MMU.has(u) ? "mm" : LINE.has(u) ? "lines" : TIMES.has(u) ? "times" : null, fresh = entSoon(unit ? after : i + 1);
      if (unit === "times") { if (c.e && c.n !== undefined) flush(); c.n = n; i = after; continue; }
      if (unit) {
        const ka = KA.test(w[after] || ""), mine = unit === "mm" ? c.e === "bead" || c.e === "tyre" : unit === "inch" ? c.e === "chid" || c.e === "mala" : c.e === "chid" || c.e === "mala";
        if (c.e && (!mine || c[unit] !== undefined || ka && near(after + 1) && !(near(after + 1)[0]?.e === "mala" && unit !== "mm"))) flush();
        c[unit] = n; i = after;
        if (unit === "mm" && !c.e && !entSoon(i) || unit === "mm" && !c.e && ka && !near(i + 1)) { flush(); if (ka) i++; }
        continue;
      }
      if (c.e && fresh) flush(); if (c.e === "pend") c.no = n; else c.n = n; i++; continue;
    }
    if (HARD.has(x)) sure = false;
    const ent = entAt(i); if (ent) { const [t, l] = ent; if (ent[2]) sure = false; if (c.e === "bead" && t.e === "bead" && c.k === "sjali" && t.k === "piperg") { c.k = "piperg"; i += l; continue; }
      if (/^की$|^के$/.test(w[i + l] || "") && w[i + l + 1] === norm("जगह")) { flush(); c.from = t.e === "bead" ? t.k : t.e; i += l + 2; continue; }
      if (c.e || c.act) flush(); Object.assign(c, t); i += l; if (t.e === "chid" && l === 2) c.col = "black"; continue; }
    const col = colAt(i); if (col) { if (c.e && (c.col || entSoon(i + 1))) flush(); c.col = col; i++; continue; }
    const skip = () => { i++; while (AUX.has(w[i]) && !(INCH.has(w[i + 1]) || MMU.has(w[i + 1]) || LINE.has(w[i + 1]) || TIMES.has(w[i + 1])) && !(entSoon(i + 1) && !ADD.has(w[i - 1]) && !DEL.has(w[i - 1]) && !DO.has(w[i - 1]))) i++; };
    if (DEL.has(x)) { if (w[i - 1] === norm("वाला") && w[i - 2] === norm("पीछे")) sure = !bad.length; c.act = "del"; if (c.no === undefined && c.n && !c.e) c.cnt = c.n; skip(); flush(); continue; }
    if (UNDO.has(x)) { flush(); out.push({ act: "undo" }); i++; while (/^(लो|ले|जा|जाओ|करो|कर)$/.test(w[i] || "") || AUX.has(w[i])) i++; continue; }
    if (SAVE.has(x)) { flush(); out.push({ act: "save" }); i++; while (DO.has(w[i]) || AUX.has(w[i])) i++; continue; }
    if (x === norm("लिस्ट")) { flush(); out.push({ act: "list" }); i++; while (FILL.has(w[i]) || ADD.has(w[i]) || AUX.has(w[i])) i++; continue; }
    if (NAYI.has(x) && entAt(i + 1) && entAt(i + 1)[0].e === "mala" || x === norm("शुरू") && w[i + 1] === norm("से")) { flush(); out.push({ act: "clear" }); i += 2; while (ADD.has(w[i]) || AUX.has(w[i]) || DO.has(w[i])) i++; continue; }
    if (CLEAR.has(x) && w.slice(i + 1, i + 5).some(z => DEL.has(z)) || x === norm("साफ")) { flush(); out.push({ act: "clear" }); i++; let z = 0; while (i < w.length && z++ < 4 && !DEL.has(w[i]) && !DO.has(w[i])) i++; i++; while (AUX.has(w[i])) i++; continue; }
    if (GRP.has(x)) { if (c.e || c.inch) flush(); c.grp = 1; i++; continue; } if (AGAIN.has(x)) { if (c.e) { if (w[i + 1] === norm("से") && !entSoon(i + 2)) { c.n = c.n || 1; i += 2; continue; } flush(); } if (!entSoon(i + 1) && (x !== norm("फिर") || w[i + 1] === norm("से")) || GRP.has(w[i + 1])) c.again = 1; i++; continue; }
    if (x === norm("और") && c.n && !c.e && !entSoon(i + 1)) { c.again = 1; i++; continue; }
    if (COPY.has(x)) { if (!c.e) c.again = 1; i++; while (DO.has(w[i]) || AUX.has(w[i])) i++; if (c.again) flush(); continue; }
    if (NEXT.has(x)) { c.next = 1; i++; continue; } if (BIG.has(x) || SMALL.has(x)) { c.scale = BIG.has(x) ? 1.15 : .87; i++; continue; }
    if (ZIN.has(x)) { flush(); let z = "in"; if (/^(आउट|out|हटा|कम)$/.test(w[i + 1] || "")) { z = "out"; i++; } out.push({ act: "zoom", z }); i++; while (DO.has(w[i]) || AUX.has(w[i])) i++; continue; }
    if (x === norm("पूरी") || x === norm("पूरा")) { if (/^(दिखा|देख)/.test(w[i + 1] || "") || entAt(i + 1) && /^(दिखा|देख)/.test(w[i + 2] || "")) { flush(); out.push({ act: "zoom", z: "all" }); i += 3; continue; } i++; continue; }
    if (STOP.has(x)) { flush(); out.push({ act: "stop" }); i++; while (DO.has(w[i]) || AUX.has(w[i]) || /^जा/.test(w[i] || "")) i++; continue; }
    if (ADD.has(x) || DO.has(x) || x === norm("बदल") || x === norm("बदलो")) { if (x.startsWith(norm("बदल"))) c.chg = 1; if (DO.has(x)) c.do = 1; if (!has() && ADD.has(x)) { i++; while (AUX.has(w[i])) i++; continue; } skip(); flush(); continue; }
    if (!FILL.has(x) && !AUX.has(x) && x.length > 1) { if (c.e === "pend" || w.slice(i + 1, i + 3).some((_, z) => { const t = entAt(i + 1 + z); return t && t[0].e === "pend"; })) c.words = [...(c.words || []), x]; else bad.push(x); } i++;
  }
  flush(); return { cmds: out, bad, sure: sure && !bad.length };
}

/* हालत: {sz, col, lines, pen, ps, seq:[{t:'b',k,c,mm} | {t:'c',in}], h:[पुरानी]}; seq पेंडल से ऊपर की तरफ */
const SZS = [18, 24, 27, 30, 36];
export const blank = (o = {}) => ({ sz: 24, col: "black", lines: 3, pen: null, ps: null, seq: [], h: [], ...o });
export const GAP = 1.5, CU = .75 * 25.4;                    // बिना नाप की चिड़ (इंच), चित्र में एक इंच
export function run(s, c, X) {
  const core = ({ h, ...q }) => q, log = t => t, next = o => ({ ...s, ...o, h: [...s.h.slice(-60), core(s)] }), last = s.seq[s.seq.length - 1], CN = { black: "काली", red: "लाल", silver: "सिल्वर" }, TN = { black: "काला", red: "लाल", silver: "सिल्वर" };
  const ok = (st, t, fx) => ({ s: st, t, fx }), no = t => ({ s, t, err: 1 }), put = (arr, t) => X.fits([...s.seq, ...arr], s) ? ok(next({ seq: [...s.seq, ...arr] }), t) : no("माला भर गई, और जगह नहीं है");
  const isB = (q, c2) => c2.e === "tyre" ? q.t === "b" && q.k === "xt" : c2.e === "chid" ? q.t === "c" : c2.e === "bead" ? q.t === "b" && q.k === c2.k : false;
  if (c.act === "undo") { if (!s.h.length) return no("वापस लेने को कुछ नहीं है"); const p = s.h[s.h.length - 1]; return ok({ ...p, h: s.h.slice(0, -1) }, "वापस लिया"); }
  if (c.act === "clear") return ok(next({ seq: [] }), "नई माला शुरू");
  if (["save", "list", "3d", "zoom", "stop"].includes(c.act)) return ok(s, { save: "सेव", list: "लिस्ट में डाला", "3d": "3D", zoom: "ज़ूम", stop: "सुनना बंद" }[c.act], c);
  if (c.act === "del") {
    if (!s.seq.length) return no("हटाने को कुछ नहीं है"); let q = [...s.seq];
    if (c.grp) { let j = q.length; while (j && q[j - 1].t === "c") j--; while (j && q[j - 1].t === "b") j--; return ok(next({ seq: q.slice(0, j) }), "पिछला गुच्छा हटाया"); }
    if (c.e && ["bead", "tyre", "chid"].includes(c.e)) { let j = -1; q.forEach((z, i) => { if (isB(z, c)) j = i; }); if (j < 0) return no("ये माला में नहीं है"); q.splice(j, 1); return ok(next({ seq: q }), X.name(c) + " हटाया"); }
    const n = Math.min(q.length, Math.max(1, Math.round(c.cnt || 1))); return ok(next({ seq: q.slice(0, -n) }), n > 1 ? "पिछले " + n + " हटाए" : "पिछला हटाया");
  }
  if (c.from) { const f = c.from === "tyre" ? { e: "tyre" } : { e: "bead", k: c.from }; if (!c.e || !["bead", "tyre"].includes(c.e)) return no("किसकी जगह क्या लगाना है, पूरा बोलो"); let n = 0; const seq = s.seq.map(z => isB(z, f) ? (n++, { t: "b", k: c.e === "tyre" ? "xt" : c.k, c: c.e === "tyre" ? c.col || "black" : "", mm: c.mm || X.mm(c.e === "tyre" ? "xt" : c.k) }) : z); if (!X.fits(seq, s)) return no("इतनी जगह नहीं है"); return n ? ok(next({ seq }), X.name(f) + " की जगह " + X.name(c)) : no(X.name(f) + " माला में नहीं है"); }
  if (c.e === "pend" || (c.next || c.scale) && !c.e) {
    if (c.scale && !c.next) return ok(next({ ps: Math.max(.35, Math.min(2.2, (s.ps || X.ps(s.pen)) * c.scale)) }), "पेंडल " + (c.scale > 1 ? "बड़ा" : "छोटा") + " किया"); const p = X.pend(s.pen, c); return p ? ok(next({ pen: p.id, ps: null }), "पेंडल " + p.c + " " + p.n) : no("ये पेंडल नहीं मिला");
  }
  if (c.inch && !c.e && SZS.includes(c.inch) || c.e === "mala" && c.inch) { if (!SZS.includes(c.inch)) return no("माला 18, 24, 27, 30 या 36 इंच की होती है"); if (!X.fits(s.seq, { ...s, sz: c.inch })) return no(c.inch + " इंच में इतने मोती नहीं आएँगे"); return ok(next({ sz: c.inch, lines: c.lines || s.lines, col: c.col && c.col !== "silver" ? c.col : s.col }), c.inch + " इंच की माला"); }
  if (c.e === "mala") { if (!c.lines && !c.col) return ok(s, ""); return ok(next({ lines: Math.max(1, Math.min(6, c.lines || s.lines)), col: c.col === "red" ? "red" : c.col ? "black" : s.col }), [c.lines && c.lines + " लाइन", c.col && CN[c.col]].filter(Boolean).join(", ") + " माला"); }
  if (c.grp || c.again) {
    const q = s.seq; let e = q.length; while (e && q[e - 1].t === "c") e--; if (!e) return no("पहले एक गुच्छा लगाओ"); let a = e; while (a && q[a - 1].t === "b") a--; const n = Math.max(1, Math.min(12, Math.round(c.n || 1)));
    if (!c.grp) { const l = q[q.length - 1], arr = Array.from({ length: n }, () => ({ ...l })); return put(arr, "वही " + (n > 1 ? n + " बार " : "") + "फिर से"); }
    const g = q.slice(a, e), gap = (q.length > e ? q[q.length - 1] : 0) || q.slice(0, a).filter(z => z.t === "c").pop() || { t: "c", in: GAP }, arr = []; for (let i = 0; i < n; i++) { if (i || e === q.length) arr.push({ ...gap }); arr.push(...g.map(z => ({ ...z }))); } return put(arr, "गुच्छा " + (n > 1 ? n + " बार " : "") + "और लगाया");
  }
  if (c.e === "chid" || !c.e && (c.inch || c.lines)) {
    if (c.inch && !c.e && !c.lines && last && last.t === "c") return ok(next({ seq: [...s.seq.slice(0, -1), { t: "c", in: Math.max(.2, Math.min(14, c.inch)) }] }), "चिड़ " + c.inch + " इंच की");
    const o = {}; if (c.lines) o.lines = Math.max(1, Math.min(6, Math.round(c.lines))); if (c.col === "red" || c.col === "black") o.col = c.col; const T = [(o.lines || s.lines) + " लाइन", CN[o.col || s.col], "चिड़"].join(" ");
    if (!c.inch && (c.do || c.chg || !c.e || !s.seq.length || last.t === "c")) return Object.keys(o).length ? ok(next(o), T) : ok(s, ""); const inch = Math.max(.2, Math.min(14, c.inch || GAP)), seq = [...s.seq, { t: "c", in: inch }]; return X.fits(seq, { ...s, ...o }) ? ok(next({ ...o, seq }), inch + " इंच " + T) : no("माला भर गई, और जगह नहीं है");
  }
  if (c.e === "bead" || c.e === "tyre") { const k = c.e === "tyre" ? "xt" : c.k; let mm = c.mm; if (!mm) { const p = [...s.seq].reverse().find(z => z.t === "b" && z.k === k); mm = p ? p.mm : X.mm(k); } mm = X.fix(k, Math.max(2, Math.min(14, mm))); const n = Math.max(1, Math.min(20, Math.round(c.n || 1))), b = { t: "b", k, c: k === "xt" ? c.col || "black" : "", mm }; return put(Array.from({ length: n }, () => ({ ...b })), (n > 1 ? n + " " : "") + X.name({ ...c, mm })); }
  if (c.mm && last && last.t === "b") { if (last.mm === c.mm) return ok(s, ""); const seq = [...s.seq.slice(0, -1), { ...last, mm: X.fix(last.k, c.mm) }]; return X.fits(seq, s) ? ok(next({ seq }), "पिछला मोती " + c.mm + " mm किया") : no("इतनी जगह नहीं है"); }
  if (c.col === "red" || c.col === "black") return ok(next({ col: c.col }), CN[c.col] + " चिड़"); return ok(s, "");
}
export function runAll(s, text, X, live) { const q0 = parse(text, X.own()), { cmds, bad } = q0; let sure = q0.sure && cmds.length > 0; const log = [], fx = []; const z = cmds[cmds.length - 1]; const lw = norm(text).trim().split(/\s+/).pop();
  if (live) { if (z && !z.e && !z.act && !(ADD.has(lw) || DO.has(lw) || AUX.has(lw))) cmds.pop(); else if (z && z.n && z.e && (/^\d+$/.test(lw) || NUM.has(lw))) delete z.n; if (bad[bad.length - 1] === lw) bad.pop(); } for (const c of cmds) { const r = run(s, c, X); s = r.s; if (r.t) log.push([r.t, r.err]); if (r.err || !r.t) sure = false; if (r.fx) fx.push(r.fx); } return { s, log, fx, bad, sure }; }
/* कई तरह से सुना गया हो तो वह चुनो जिसमें सबसे ज़्यादा काम की बात है */
export function score(text, own) { const q = parse(text, own); let n = q.sure ? .6 : 0; for (const c of q.cmds) n += (c.e ? 2 : 0) + (c.mm || c.inch || c.lines ? .5 : 0) + (c.act ? 1 : 0) + (c.grp ? 1 : 0); return n - q.bad.length * 1.5; }
export const known = x => KNOWN(norm(x)) || /^\d+$/.test(x);
export const plain = t => norm(t).replace(/[।.,!?|"″]+/g, " ").replace(/(\d)(?=[^\d\s])/g, "$1 ").split(/\s+/).filter(Boolean);
export const ended = t => { const x = norm(t).replace(/[।.,!?|]+/g, " ").trim().split(/\s+/).pop(); return ADD.has(x) || DO.has(x) || DEL.has(x) || x === "दो" || x === "दे" || x === "लो"; };
