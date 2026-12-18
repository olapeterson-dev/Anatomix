'use strict';
// Anatomix – Zoom mellan kroppsdelar, val av delar och system, byte av kön.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Navigering ---------- */

function go(r, side = st.side, keep) {
  free = false;
  st.reg = r; st.side = REG[r].side ? side : st.side; st.layer = 1;
  if (!keep) { st.sel = null; st.iso = st.att = st.xr = false; }
  flyTo(regCam(r)); apply(); info();
  const h = r === 'kropp' ? '' : '#' + r + (REG[r].side && st.side ? '-vanster' : '');
  try { history.replaceState(null, '', h || location.pathname + location.search); } catch { if (h) location.hash = h; }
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
  if (!h) { if (st.sel) { st.sel = null; st.iso = st.att = st.xr = false; apply(); info(); } return; }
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
async function select(s, side = 0, focus) {
  const same = st.sel && st.sel.gid === s.gid && st.sel.side === side;
  st.sel = {...s, side, oneSide:true, gid:s.gid, i:s.i}; if (!same) st.att = st.xr = false;
  apply(); info();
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
async function openItem(i, gid, side = st.side) {      // från sökning, listor och länkar
  const sys = ITEMS[i].s;
  let s0 = SUBS.find(q => gid != null ? q.gid === gid : q.i === i && sexOk(q)) || SUBS.find(q => q.i === i);
  if (s0.x && s0.x !== st.sex) setSex(s0.x);
  await fetchSys(sys);
  if (!st.on.has(sys) || (SYS[sys].ctx && (st.on.has('musk') || st.on.has('hud')))) solo(sys, true);
  if (gid == null) s0 = G[sys].subs.filter(q => q.i === i && sexOk(q)).sort((a, b) => b.a - a.a)[0] || s0;
  const r = homeReg(s0); st.reg = r; if (REG[r].side && s0.m) st.side = side; else if (s0.m && !REG[r].side) side = side || 0;
  if (!s0.m) side = 0;
  st.iso = st.att = st.xr = false; st.layer = sys === 'musk' ? ITEMS[i].ly || 1 : sys === 'skel' && st.on.has('musk') ? 6 : 1; st.hid.clear();
  if (st.layer === 6 && sys === 'skel') { solo('skel', true); st.layer = 1; }
  select(s0, side, true);
}
function solo(k, quiet) {
  st.solo = k; st.on = new Set([k, ...(SYS[k].with || [])]);
  if (k === 'hud') st.on = new Set(['hud']);
  if (st.layer > 1 && !st.on.has('musk')) st.layer = 1;
  need(); if (!quiet) { if (st.sel && !st.on.has(ITEMS[st.sel.i].s)) { st.sel = null; st.iso = st.att = st.xr = false; } apply(); info(); }
}
function need() {
  const w = [...st.on]; if (!['musk', 'hud', 'skel'].some(k => st.on.has(k))) w.push('hud', 'skel'); if (st.on.has('musk') || st.on.has('hud')) w.push('sinne');
  w.forEach(k => fetchSys(k).catch(() => { const l = $('#restore'); l.hidden = false; l.firstElementChild.textContent = `${SYS[k].n} kunde inte hämtas.`; }));
}
function setSex(v) {
  st.sex = v; st.sexT = v === 'f' ? 1 : 0;
  if (st.sel && !sexOk(st.sel)) { st.sel = null; st.iso = st.att = st.xr = false; }
  if (!st.sel) flyTo(regCam(st.reg), 700); apply(); info();
}
