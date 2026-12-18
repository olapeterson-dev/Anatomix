import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const small = () => innerWidth <= 900;

/* ---------- Innehåll ---------- */

// System i den ordning de visas. `with` slås på tillsammans, `ctx` visas som genomskinlig omgivning.
export const SYS = {
  hud:   {n:'Hud och hår',          c:'#d3a184'},
  musk:  {n:'Muskler',              c:'#a83f34', with:['skel']},
  fascia:{n:'Fascior',c:'#cfc4ae', with:['musk','skel']},
  skel:  {n:'Skelett',              c:'#d9c79f'},
  led:   {n:'Leder, ligament',   c:'#8fa9a4', with:['skel']},
  nerv:  {n:'Nervsystem',           c:'#dba52a', ctx:1},
  sinne: {n:'Sinnesorgan',          c:'#6d87a8', ctx:1},
  karl:  {n:'Hjärta och kärl',  c:'#c22f28', ctx:1},
  lymf:  {n:'Lymfsystem',           c:'#6b9a5b', ctx:1},
  andn:  {n:'Andning',              c:'#d48d8a', ctx:1},
  mat:   {n:'Matsmältning',         c:'#c98345', ctx:1},
  urin:  {n:'Urinvägar', c:'#a8573f', ctx:1},
  endo:  {n:'Hormonkörtlar',        c:'#8a6bab', ctx:1},
};

// c = mitt [|x|, höjd, djup], h/w = halva höjden/bredden som ska få plats, i meter
export const REG = {
  kropp:    {n:'Kroppen', l:'Corpus humanum', c:[0,.875,0], h:.93, w:.42, sub:['huvudhals','bal','arm','ben']},
  huvudhals:{n:'Huvud och hals', l:'Caput et collum', up:'kropp', c:[0,1.57,0], h:.205, w:.16, az:-28, sub:['huvud','hals'], d:'Här samlas hjärnan, sinnesorganen och de flesta kranialnerverna. Halsen är passagen för luft, mat, blod och nervsignaler.'},
  bal:      {n:'Bålen', l:'Truncus', up:'kropp', c:[0,1.12,0], h:.37, w:.24, sub:['brost','buk','backen'], d:'Bålen bär upp kroppen och skyddar de inre organen. Ryggraden är dess stomme.'},
  arm:      {n:'Armen', l:'Membrum superius', up:'kropp', c:[.22,1.1,0], h:.39, w:.17, side:1, az:-14, sub:['axel','overarm','armbage','underarm','hand'], d:'Armen är byggd för rörlighet. Axeln ger räckvidd, armbågen längd och handen precision.'},
  ben:      {n:'Benet', l:'Membrum inferius', up:'kropp', c:[.09,.49,0], h:.53, w:.2, side:1, az:-14, sub:['hoft','lar','kna','underben','fot'], d:'Benet är byggt för att bära vikt och ta oss framåt. Här finns kroppens största muskel, längsta ben och största led.'},
  huvud:    {n:'Huvudet', l:'Caput', up:'huvudhals', c:[0,1.595,0], h:.15, w:.095, az:-32, d:'Skallen består av 22 ben. Under huden ligger de mimiska musklerna, som fäster i huden och ger oss ansiktsuttryck.'},
  hals:     {n:'Halsen', l:'Collum', up:'huvudhals', c:[0,1.475,0], h:.085, w:.1, az:-25, d:'Sju halskotor bär huvudet, som väger 4–5 kg. Framför dem ligger struphuvud, sköldkörtel och de stora halskärlen.'},
  brost:    {n:'Bröstkorgen', l:'Thorax', up:'bal', c:[0,1.28,0], h:.2, w:.2, d:'Tolv par revben skyddar hjärta och lungor och rör sig ungefär 15 gånger i minuten när vi andas i vila.'},
  buk:      {n:'Buken', l:'Abdomen', up:'bal', c:[0,1.06,0], h:.17, w:.18, d:'Bukväggen består av flera muskellager med fibrer i olika riktningar. Innanför ligger matsmältningens organ.'},
  backen:   {n:'Bäckenet', l:'Pelvis', up:'bal', c:[0,.91,0], h:.15, w:.2, d:'Bäckenet för över bålens vikt till benen. Det är bredare hos kvinnan, med större plats i mitten.'},
  axel:     {n:'Axeln', l:'Regio deltoidea', up:'arm', c:[.15,1.375,0], h:.11, w:.12, side:1, az:-30, d:'Kroppens rörligaste led. Fyra muskler, rotatorkuffen, håller ledkulan på plats i den grunda ledskålen.'},
  overarm:  {n:'Överarmen', l:'Brachium', up:'arm', c:[.2,1.235,0], h:.17, w:.1, side:1, az:-20, d:'Böjarna ligger på framsidan och sträckaren på baksidan av överarmsbenet.'},
  armbage:  {n:'Armbågen', l:'Cubitus', up:'arm', c:[.243,1.09,-.01], h:.085, w:.08, side:1, d:'Tre ben möts i en gemensam ledkapsel. Armbågen både böjs och låter underarmen vridas.'},
  underarm: {n:'Underarmen', l:'Antebrachium', up:'arm', c:[.257,.97,0], h:.145, w:.09, side:1, d:'Här sitter de flesta musklerna som rör fingrarna. Böjarna utgår från armbågens insida, sträckarna från utsidan.'},
  hand:     {n:'Handen', l:'Manus', up:'arm', c:[.272,.79,.02], h:.115, w:.08, side:1, az:20, d:'27 ben och ett trettiotal små muskler i och kring handen ger både kraftgrepp och pincettgrepp.'},
  hoft:     {n:'Höften', l:'Coxa', up:'ben', c:[.1,.885,0], h:.14, w:.12, side:1, az:-30, d:'En djup kulled som bär hela överkroppen. Runt den ligger kroppens kraftigaste muskler.'},
  lar:      {n:'Låret', l:'Femur', up:'ben', c:[.09,.665,0], h:.23, w:.11, side:1, d:'Framsidans muskler sträcker knät, baksidans böjer det och insidans för benen ihop.'},
  kna:      {n:'Knät', l:'Genu', up:'ben', c:[.083,.445,0], h:.105, w:.09, side:1, az:-18, d:'Kroppens största led. Två korsband, två sidoligament och två menisker håller den stabil.'},
  underben: {n:'Underbenet', l:'Crus', up:'ben', c:[.08,.255,0], h:.21, w:.1, side:1, d:'Vaden trycker ifrån mot marken, framsidans muskler lyfter foten. Skenbenet bär nästan hela vikten.'},
  fot:      {n:'Foten', l:'Pes', up:'ben', c:[.083,.06,.045], h:.085, w:.13, side:1, az:-48, el:22, d:'26 ben bildar valv som fjädrar vid varje steg. Fotleden rör foten upp och ned, fotroten vrider den.'},
};
export const MAIN = ['huvudhals','bal','arm','ben'];

export const NERVE = [['facialis','Ansiktsnerven (VII)'],['mandibularis','Trillingnerven (V)'],['mylohyoideus','Trillingnerven (V)'],['oculomotorius','Ögonrörelsenerven (III)'],['trochlearis','Trokleanerven (IV)'],['abducens','Abducensnerven (VI)'],['hypoglossus','Tungrörelsenerven (XII)'],['vagus','Vagusnerven (X)'],['laryngeus','Vagusnerven (X)'],['glossopharyngeus','Tung-svalgnerven (IX)'],['accessorius','Accessoriusnerven (XI)'],['axillaris','Axillarisnerven'],['musculocutaneus','Musculocutaneusnerven'],['radialis','Radialisnerven'],['interosseus posterior','Radialisnerven'],['medianus','Medianusnerven'],['interosseus anterior','Medianusnerven'],['ulnaris','Ulnarisnerven'],['femoralis','Femoralisnerven'],['obturatorius','Obturatoriusnerven'],['gluteus','Sätets nerver'],['ischiadicus','Ischiasnerven'],['plantaris','Fotsulans nerver'],['tibialis','Tibialisnerven'],['fibularis','Peroneusnerven'],['pudendus','Pudendusnerven'],['intercostales','Revbensnerverna'],['subscapular','Armnervflätan'],['suprascapularis','Armnervflätan'],['pectoral','Armnervflätan'],['thoracodorsalis','Armnervflätan'],['thoracicus longus','Armnervflätan'],['dorsalis scapulae','Armnervflätan'],['subclavius','Armnervflätan']];
export const ALIAS = {quadriceps:['Raka lårmuskeln','Yttre lårmuskeln','Inre lårmuskeln','Mellersta lårmuskeln'],hamstring:['Tvåhövdade lårmuskeln','Halvsenmuskeln','Halvhinnemuskeln'],akilles:['Hälsenan'],achilles:['Hälsenan'],ischias:['Ischiasnerven'],sexpack:['Raka bukmuskeln'],rotatorkuff:['Övre skulderkamsmuskeln','Nedre skulderkamsmuskeln','Lilla rundmuskeln','Underskulderbladsmuskeln'],iliopsoas:['Stora ländmuskeln (psoas)','Tarmbensmuskeln'],korsband:['Främre korsbandet','Bakre korsbandet'],'diskbråck':['Mellankotskivor'],'magmuskel':['Raka bukmuskeln'],'vad':['Vadmuskeln','Sulamuskeln'],'rumpa':['Stora sätesmuskeln'],trapezius:['Kappmuskeln'],'hjärta':['Vänster kammare','Höger kammare','Vänster förmak','Höger förmak'],'lunga':['Höger lunga','Vänster lunga'],'peroneus':['Peroneusnerven','Långa vadbensmuskeln','Korta vadbensmuskeln'],'hjärna':['Pannloben','Hjässloben','Tinningloben','Nackloben','Lillhjärnan'],pulsåder:['Aorta','Gemensamma halsartären','Strålbensartären'],'karpaltunnel':['Medianusnerven','Handledens senband'],'menisk':['Inre menisken','Yttre menisken']};

export function tint(p, it, sys) {
  const m = p.mt || '', L = p.l || '';
  if (sys === 'musk') return m === 'Tendon' ? '#ddd1bb' : 0;
  if (sys === 'skel') return m === 'Teeth' ? '#f1ece0' : m === 'Cartilage' ? '#bccac8' : '#e2d2b0';
  if (sys === 'led') return m === 'Cartilage' ? '#a9c0c0' : m === 'Articular capsule' ? '#c3b698' : m === 'Fat' ? '#e4c46a' : '#d8cfb9';
  if (sys === 'fascia') return m === 'Bursa' ? '#86a7b4' : m === 'Articular capsule' ? '#9fb5b6' : '#ddd5c4';
  if (sys === 'karl') {
    if (/ventric|atrium|papillar/i.test(L) && !/vena|arteria|rami/i.test(L)) return '#a8423a';
    if (m === 'Vein' || m === 'Pulmonary artery' || /truncus pulm/i.test(L)) return '#45618f';
    return m === 'Cartilage' || m === 'Ligament' ? '#dcc9b2' : '#bb2a24';
  }
  if (sys === 'nerv') return ({'Frontal lobe':'#d9a08c','Parietal lobe':'#d8b48a','Temporal lobe':'#c99a9c','Occipital lobe':'#c48f78','Limbic lobe':'#b98a8e','Interlobar sulci':'#c58f84',Insula:'#b57a6c',Cerebellum:'#c08a7a','White matter':'#e8ddc6',Nucleus:'#a56a5c',LCR:'#7fa6bb',Brain:'#c99c8a','Brain-Inner':'#e0cdb4','Nucleus (efferent fibers)':'#b4553f','Nucleus (afferent fibers)':'#4f7794'})[m] || (it.n === 'Hårda hjärnhinnan' ? '#cbbfa9' : '#dca62c');
  if (sys === 'sinne') return /sclera/i.test(L) ? '#efece6' : /cornea|corpus vit|camera|segment/i.test(L) ? '#c4d6dc' : /iris/i.test(L) ? '#4f7387' : /lens|zonul|lig/i.test(L) ? '#d5dfe0' : /retina/i.test(L) ? '#cf7a4f' : /gland|lacrim/i.test(L) ? '#cfa184' : '#c9ab86';
  if (sys === 'andn') return it.n === 'Lungsäcken' ? '#d9bdb8' : /bronch|trachea/i.test(L) ? '#cfc7b2' : /epiglott/i.test(L) ? '#d9c08e' : /pulm/i.test(it.l) ? (/(medius|media)/i.test(L) ? '#cf8d89' : /inferior/i.test(L) ? '#c57f7e' : '#d99a94') : '#c9706a';
  if (sys === 'mat') return ({Levern:'#8a3a2c',Gallblåsan:'#5f7d3f',Bukspottkörteln:'#d8b172',Magsäcken:'#cf8f7d',Matstrupen:'#c4796a',Tunntarmen:'#d99f88',Tolvfingertarmen:'#d08d72',Tjocktarmen:'#b98568','Blindtarmens bihang':'#b4674f',Tungan:'#b9504b',Tandköttet:'#cf7f7a','Mjuka gommen och gomspenen':'#c7716a','Tarmkäxen och bukhinneveck':'#e0c489'})[it.n] || '#d3ab80';
  if (sys === 'urin') return it.n === 'Njurarna' ? '#8f4034' : it.n === 'Urinblåsan' ? '#d1a277' : '#d8b98a';
  if (sys === 'endo') return it.n === 'Sköldkörteln' ? '#a84a3f' : it.n === 'Binjuren' ? '#d9a94e' : '#c08a5a';
  if (sys === 'lymf') return it.n === 'Mjälten' ? '#7d3440' : it.n === 'Brässen' ? '#d6a997' : it.n === 'Halsmandeln' ? '#c97a72' : '#6f9d5f';
  if (sys === 'hud') return it.n === 'Hår och ögonbryn' ? '#4a372b' : it.n === 'Naglar' ? '#e6c3b4' : '#d8a88d';
  return '#ccc';
}

/* ---------- Tillstånd ---------- */

export const data = { A: null, ITEMS: null, byName: {}, SUBS: [] };   // atlas, poster, alla delar
export const G = {};                                                   // laddad geometri per system
export const st = { on:new Set(['musk','skel']), solo:'musk', sex:'m', sexT:0, sexV:0, reg:'kropp', side:0, sel:null, layer:1, iso:false, att:false, xr:false, hid:new Set(), lab:'sv' };
export const flags = { free: false, dirty: true, animating: 0, stillAt: 0, settled: false };

export const bit = r => { const i = data.A.reg.indexOf(r); return i < 0 ? 0 : 1 << i; };
export const maskOf = r => r === 'kropp' ? ~0 : REG[r].sub ? REG[r].sub.reduce((a, b) => a | bit(b), 0) : bit(r);
export const sexOk = s => !s.x || s.x === st.sex;
export const inReg = (s, k) => st.reg === 'kropp' || ((s.rg & maskOf(st.reg)) && (!REG[st.reg].side || !s.m || k === st.side));
export const EYE = /^(Sclera|Iris)/;
export const GLASS = s => /^(Cornea|Corpus vitreum|Camera anterior|Segmentum|Pleura|Omentum|Mesocolon|Dura mater spinalis)/.test(s.l);

/* ---------- Laddning ---------- */

const loading = {};
let gotBytes = 0, wantBytes = 0;
let onBuild = null, onApply = null;

export function initData({ build, apply }) {
  onBuild = build;
  onApply = apply;
}

export async function loadAtlas() {
  const A = await (await fetch('data/atlas.json')).json();
  data.A = A;
  data.ITEMS = A.items;
  data.ITEMS.forEach((it, i) => data.byName[it.n] = i);
  let g = 0;
  for (const k in A.files) if (k !== 'fasten') A.files[k].p.forEach(s => { s.sys = k; s.gid = g++; data.SUBS.push(s); });
  wantBytes = A.files.skel.z + A.files.musk.z + A.files.sinne.z;
}

function progress() {
  const p = Math.min(1, gotBytes / wantBytes);
  $('#load i').style.width = p * 100 + '%'; $('#load small').textContent = Math.round(p * 100) + ' %';
}

export function fetchSys(k, count) {
  return loading[k] ??= (async () => {
    document.querySelector(`.sys[data-k=${k}]`)?.classList.add('wait');
    const res = await fetch(`data/${k}.bin`); if (!res.ok) throw Error(`${k}: ${res.status}`);
    const rd = res.body.getReader(), parts = []; let n = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; if (count) { gotBytes += value.length; progress(); } }
    let raw = new Uint8Array(await new Blob(parts).arrayBuffer());
    if (raw[0] === 31 && raw[1] === 139) raw = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    await MeshoptDecoder.ready;
    const F = data.A.files[k], h = new Uint32Array(raw.buffer.slice(0, 8)), V = new Uint8Array(F.nv * 8), I = new Uint8Array(F.nt * 12);
    MeshoptDecoder.decodeVertexBuffer(V, F.nv, 8, raw.subarray(8, 8 + h[0]));
    MeshoptDecoder.decodeIndexBuffer(I, F.nt * 3, 4, raw.subarray(8 + h[0], 8 + h[0] + h[1]));
    onBuild(k, new Uint16Array(V.buffer), new Uint32Array(I.buffer));
    document.querySelector(`.sys[data-k=${k}]`)?.classList.remove('wait');
    onApply();
  })().catch(e => { delete loading[k]; document.querySelector(`.sys[data-k=${k}]`)?.classList.remove('wait'); console.error(e); throw e; });
}

export function need() {
  const w = [...st.on]; if (!['musk', 'hud', 'skel'].some(k => st.on.has(k))) w.push('hud', 'skel'); if (st.on.has('musk') || st.on.has('hud')) w.push('sinne');
  w.forEach(k => fetchSys(k).catch(() => { const l = $('#restore'); l.hidden = false; l.firstElementChild.textContent = `${SYS[k].n} kunde inte hämtas.`; }));
}
