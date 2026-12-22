'use strict';
// Anatomix – Zoom mellan kroppsdelar, val av delar och system, byte av kön.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Navigering ---------- */

let fromPop = false, lastUrl = '';
function buildHash() {
  const base = st.reg === 'kropp' ? '' : st.reg + (REG[st.reg].side && st.side ? '-vanster' : '');
  const p = new URLSearchParams();
  if (st.sel) {
    p.set('del', st.sel.i);
    if (st.sel.gid != null) p.set('gid', st.sel.gid);
    if (st.sel.m && st.sel.side) p.set('sida', 'v');
  }
  const sys = [...st.on].filter(k => SYS[k]).sort().join(',');
  if (sys && sys !== 'musk,skel') p.set('sys', sys);
  if (st.sex === 'f') p.set('kon', 'f');
  if (st.on.has('musk') && st.layer > 1) p.set('lager', st.layer);
  const qs = p.toString();
  if (!base && !qs) return '';
  return '#' + (base || 'kropp') + (qs ? '?' + qs : '');
}
function syncUrl(push = false) {
  if (fromPop) return;
  const h = buildHash();
  if ((location.hash || '') === h) { lastUrl = h; return; }
  const url = h || location.pathname + location.search;
  lastUrl = h;
  try { push ? history.pushState(null, '', url) : history.replaceState(null, '', url); } catch { if (h) location.hash = h; }
}
function parseHash() {
  const raw = location.hash.slice(1);
  const [base, qs] = raw.split('?');
  const m = base.match(/^([a-z]+?)(-vanster)?$/);
  const reg = m && REG[m[1]] ? m[1] : 'kropp';
  const side = m && m[2] ? 1 : 0;
  const p = new URLSearchParams(qs || '');
  const del = p.has('del') && /^\d+$/.test(p.get('del')) ? +p.get('del') : null;
  const gid = p.has('gid') && /^\d+$/.test(p.get('gid')) ? +p.get('gid') : null;
  const selSide = p.get('sida') === 'v' ? 1 : side;
  const sys = p.has('sys') ? p.get('sys').split(',').filter(k => SYS[k]) : null;
  const sex = p.get('kon') === 'f' ? 'f' : 'm';
  const layer = p.has('lager') ? Math.min(6, Math.max(1, +p.get('lager') || 1)) : 1;
  return { reg, side, del, gid, selSide, sys: sys?.length ? sys : null, sex, layer };
}
async function applyHash() {
  if (!A || (location.hash || '') === lastUrl) return;
  lastUrl = location.hash || '';
  const h = parseHash();
  fromPop = true;
  try {
    if (h.sex !== st.sex) { st.sex = h.sex; st.sexT = h.sex === 'f' ? 1 : 0; }
    st.on = new Set(h.sys || ['musk', 'skel']);
    st.layer = st.on.has('musk') ? h.layer : 1;
    need();
    if (h.del != null && ITEMS[h.del]) {
      await openItem(h.del, h.gid, h.selSide, { keepSys: !!h.sys, keepLayer: h.layer > 1, noPush: true });
    } else {
      go(h.reg, h.side, false, true);
    }
  } finally { fromPop = false; }
}

function go(r, side = st.side, keep, noPush) {
  free = false;
  st.reg = r; st.side = REG[r].side ? side : st.side; if (!keep && !noPush) st.layer = 1;
  if (!keep) { st.sel = null; st.iso = st.att = st.xr = false; }
  flyTo(regCam(r)); apply(); info();
  syncUrl(!noPush);
}
function nearestReg(h, p) {
  const [x, y, z] = p, side = h.side;
  const lv = st.reg === 'kropp' ? MAIN.flatMap(m => REG[m].sub) : REG[st.reg].sub;
  let b = null, bd = 1e9;
  for (const r of lv) { if (!(h.s.rg & bit(r))) continue; const q = REG[r], c = warp([q.c[0] * (x < 0 ? -1 : 1), q.c[1], q.c[2]], st.sexV), d = Math.hypot((x - c[0]) / q.w, (y - c[1]) / q.h); if (d < bd) { bd = d; b = r; } }
  return b;
}
function click(x, y) {
  const h = pick(x, y);
  if (!h) { if (st.sel) { st.sel = null; st.iso = st.att = st.xr = false; apply(); info(); syncUrl(true); } return; }
  const p = hitPoint(h, x, y), q = REG[st.reg];
  if (free && q.sub && C.d < fitDist(q.h, q.w) * .8) {
    const r = nearestReg(h, p) || st.reg; let f = r;
    while (REG[f].sub) { const g = REG[f].sub.find(c => h.s.rg & bit(c)); if (!g) break; f = g; }
    st.reg = f; if (REG[f].side) st.side = p[0] > 0 ? 1 : 0; return select(h.s, h.side);
  }
  if (!q.sub) return select(h.s, h.side);
  const r = nearestReg(h, p); if (!r) return select(h.s, h.side, true);
  const side = p[0] > 0 ? 1 : 0;
  if (st.reg === 'kropp') go(REG[r].up, side);
  else { go(r, q.side ? st.side : side); select(h.s, h.side); }
}
function homeReg(s) {   // minsta område som rymmer delen
  const rs = A.reg.filter((r, i) => s.rg >> i & 1); if (rs.length === 1) return rs[0];
  const sz = [0, 1, 2].map(i => s.mx[i] - s.mn[i]), cy = (s.mn[1] + s.mx[1]) / 2, cx = -(s.mn[0] + s.mx[0]) / 2;
  const near = L => [...L].sort((a, b) => Math.hypot(REG[a].c[0] - (s.m ? cx : 0), REG[a].c[1] - cy) - Math.hypot(REG[b].c[0] - (s.m ? cx : 0), REG[b].c[1] - cy))[0];
  if (Math.max(...sz) < .22) return near(rs);
  const ups = new Set(rs.map(r => REG[r].up));
  if (ups.size === 1) return rs.length === 2 && s.a < 140 ? rs[0] : [...ups][0];
  return sz[1] > .75 ? 'kropp' : near(ups);
}
async function select(s, side = 0, focus, noPush) {
  const same = st.sel && st.sel.gid === s.gid && st.sel.side === side;
  st.sel = {...s, side, oneSide:true, gid:s.gid, i:s.i}; if (!same) st.att = st.xr = false;
  apply(); info(); syncUrl(!noPush);
  if (focus) { st.auto = true; focusOn(s, side); } else st.auto = false;
  if (small()) $('#panel').classList.remove('up');
}
function focusOn(s, side) {
  const o = G[s.sys], it = o.subs.filter(q => q.i === s.i && sexOk(q) && (q.gid === s.gid || q.m === s.m));
  const all = it.length > 1 && it.length < 8 ? it : [s];
  const mn = [9, 9, 9], mx = [-9, -9, -9]; all.forEach(q => q.mn.forEach((v, a) => { mn[a] = Math.min(mn[a], v); mx[a] = Math.max(mx[a], q.mx[a]); }));
  const m = side ? -1 : 1, t = warp([(mn[0] + mx[0]) / 2 * m, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], st.sexT);
  const hh = Math.max(.045, (mx[1] - mn[1]) / 2 * 1.35), ww = Math.max(.045, Math.hypot(mx[0] - mn[0], mx[2] - mn[2]) / 2 * 1.2);
  // titta från det håll där delen är mest fri
  const n = [0, 0, 0], ao = o.m[0][0].geometry.attributes.aw.array, st_ = Math.max(1, s.nv / 600 | 0);
  for (let j = s.v0; j < s.v0 + s.nv; j += st_) { const w = (ao[j * 2] / 255) ** 2; n[0] += o.nor[j * 3] * w * m; n[2] += o.nor[j * 3 + 2] * w; }
  let az = Math.atan2(n[0], n[2] || .001) * 180 / Math.PI; if (Math.hypot(n[0], n[2]) < s.nv / st_ * .03) az = C.az;
  if (Math.abs(az) < 22) az *= .6;
  flyTo({t, d:fitDist(hh, ww), az, el:4}, 900);
}
async function openItem(i, gid, side = st.side, opts = {}) {      // från sökning, listor och länkar
  if (!ITEMS?.[i]) return;
  const sys = ITEMS[i].s;
  let s0 = SUBS.find(q => gid != null ? q.gid === gid : q.i === i && sexOk(q)) || SUBS.find(q => q.i === i);
  if (!s0) return;
  if (s0.x && s0.x !== st.sex) setSex(s0.x);
  await fetchSys(sys);
  if (!opts.keepSys && (!st.on.has(sys) || (SYS[sys].ctx && (st.on.has('musk') || st.on.has('hud'))))) solo(sys, true);
  if (gid == null) s0 = G[sys].subs.filter(q => q.i === i && sexOk(q)).sort((a, b) => b.a - a.a)[0] || s0;
  const r = homeReg(s0); st.reg = r; if (REG[r].side && s0.m) st.side = side; else if (s0.m && !REG[r].side) side = side || 0;
  if (!s0.m) side = 0;
  st.iso = st.att = st.xr = false;
  if (!opts.keepLayer) st.layer = sys === 'musk' ? ITEMS[i].ly || 1 : sys === 'skel' && st.on.has('musk') ? 6 : 1;
  st.hid.clear();
  if (!opts.keepSys && st.layer === 6 && sys === 'skel') { solo('skel', true); st.layer = 1; }
  select(s0, side, true, opts.noPush);
}
function solo(k, quiet) {
  st.solo = k; st.on = new Set([k, ...(SYS[k].with || [])]);
  if (k === 'hud') st.on = new Set(['hud']);
  if (st.layer > 1 && !st.on.has('musk')) st.layer = 1;
  need(); if (!quiet) { if (st.sel && !st.on.has(ITEMS[st.sel.i].s)) { st.sel = null; st.iso = st.att = st.xr = false; } apply(); info(); syncUrl(); }
}
function need() {
  const w = new Set(st.on);
  for (const pk of st.pin) { const s = ITEMS?.[pk >> 1]?.s; if (s) w.add(s); }
  if (!['musk', 'hud', 'skel'].some(k => st.on.has(k))) { w.add('hud'); w.add('skel'); }
  if (st.on.has('musk') || st.on.has('hud')) w.add('sinne');
  w.forEach(k => fetchSys(k).catch(() => { const l = $('#restore'); l.hidden = false; l.firstElementChild.textContent = `${SYS[k].n} kunde inte hämtas.`; }));
}
function setSex(v) {
  st.sex = v; st.sexT = v === 'f' ? 1 : 0;
  if (st.sel && !sexOk(st.sel)) { st.sel = null; st.iso = st.att = st.xr = false; }
  if (!st.sel) flyTo(regCam(st.reg), 700); apply(); info(); syncUrl();
}
