import * as THREE from 'three';
import { sst, warp } from './shaders.js';
import { $, small, SYS, REG, MAIN, data, G, st, flags, bit, sexOk, fetchSys, need } from './data.js';
import { canvas, cam, view, C, T, camState, apply, fitDist, regCam, flyTo, place, unsettle, pick, hitPoint } from './scene.js';

let onInfo = null;
const callInfo = () => onInfo?.();

/* ---------- Navigering ---------- */

export function go(r, side = st.side, keep) {
  flags.free = false;
  st.reg = r; st.side = REG[r].side ? side : st.side; st.layer = 1;
  if (!keep) { st.sel = null; st.iso = st.att = st.xr = false; }
  flyTo(regCam(r)); apply(); callInfo();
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
  if (!h) { if (st.sel) { st.sel = null; st.iso = st.att = st.xr = false; apply(); callInfo(); } return; }
  const p = hitPoint(h, x, y), q = REG[st.reg];
  if (flags.free && q.sub && C.d < fitDist(q.h, q.w) * .8) {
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
  const rs = data.A.reg.filter((r, i) => s.rg >> i & 1); if (rs.length === 1) return rs[0];
  const sz = [0, 1, 2].map(i => s.mx[i] - s.mn[i]), cy = (s.mn[1] + s.mx[1]) / 2, cx = -(s.mn[0] + s.mx[0]) / 2;
  const near = L => [...L].sort((a, b) => Math.hypot(REG[a].c[0] - (s.m ? cx : 0), REG[a].c[1] - cy) - Math.hypot(REG[b].c[0] - (s.m ? cx : 0), REG[b].c[1] - cy))[0];
  if (Math.max(...sz) < .22) return near(rs);
  const ups = new Set(rs.map(r => REG[r].up));
  if (ups.size === 1) return rs.length === 2 && s.a < 140 ? rs[0] : [...ups][0];
  return sz[1] > .75 ? 'kropp' : near(ups);
}

export async function select(s, side = 0, focus) {
  const same = st.sel && st.sel.gid === s.gid && st.sel.side === side;
  st.sel = {...s, side, oneSide:true, gid:s.gid, i:s.i}; if (!same) st.att = st.xr = false;
  apply(); callInfo();
  if (focus) { st.auto = true; focusOn(s, side); } else st.auto = false;
  if (small()) $('#panel').classList.remove('up');
}

export function focusOn(s, side) {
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

export async function openItem(i, gid, side = st.side) {      // från sökning, listor och länkar
  const { ITEMS, SUBS } = data;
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

export function solo(k, quiet) {
  st.solo = k; st.on = new Set([k, ...(SYS[k].with || [])]);
  if (k === 'hud') st.on = new Set(['hud']);
  if (st.layer > 1 && !st.on.has('musk')) st.layer = 1;
  need(); if (!quiet) { if (st.sel && !st.on.has(data.ITEMS[st.sel.i].s)) { st.sel = null; st.iso = st.att = st.xr = false; } apply(); callInfo(); }
}

export function setSex(v) {
  st.sex = v; st.sexT = v === 'f' ? 1 : 0;
  if (st.sel && !sexOk(st.sel)) { st.sel = null; st.iso = st.att = st.xr = false; }
  if (!st.sel) flyTo(regCam(st.reg), 700); apply(); callInfo();
}

export function up() {
  if (st.sel) { st.sel = null; st.iso = st.att = st.xr = false; flyTo(regCam(st.reg)); apply(); callInfo(); }
  else if (REG[st.reg].up) go(REG[st.reg].up);
}

export function fromHash() {
  const m = location.hash.slice(1).match(/^([a-z]+?)(-vanster)?$/);
  if (m && REG[m[1]] && m[1] !== 'kropp') { st.side = m[2] ? 1 : 0; return m[1]; }
  return 'kropp';
}

/* fri rörelse: lämnar man området visas hela kroppen igen */
function roam(t = T.t, d = T.d) {
  if (st.reg === 'kropp') return;
  const q = REG[st.reg];
  if (Math.abs(t[1] - q.c[1]) > q.h * 1.2 + .03 || d > fitDist(q.h, q.w) * 1.9) {
    st.reg = 'kropp'; flags.free = true; apply(); callInfo();
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  }
}

/* höjdreglage */
const RAIL = [['Huvud', 1.62], ['Hals', 1.47], ['Bröst', 1.28], ['Buk', 1.07], ['Höft', .89], ['Lår', .67], ['Knä', .45], ['Underben', .26], ['Fot', .07]], TOP = 1.76;
const railY = h => (TOP - h) / TOP * 100;

function toHeight(h, zoomIn) {
  if (camState.fly) { Object.assign(T, C, {t:[...C.t]}); camState.fly = null; }
  T.t[1] = Math.min(1.8, Math.max(0, h)); flags.free = true;
  if (zoomIn && T.d > 1.5) { T.d = 1.25; T.t[0] = 0; T.t[2] = 0; }
  flags.dirty = true; unsettle(); seen(); roam();
}

let railH = -1;
export function railShow() {   // följer kamerans höjd
  const h = C.t[1]; if (Math.abs(h - railH) < .002) return; railH = h;
  $('#knob').style.top = railY(h) + '%'; $('#knob').setAttribute('aria-valuenow', Math.round(h * 100));
  let b = 0; RAIL.forEach(([, y], i) => { if (Math.abs(y - h) < Math.abs(RAIL[b][1] - h)) b = i; });
  document.querySelectorAll('#rail li').forEach((l, i) => l.classList.toggle('on', i === b && C.d < 2.6));
}

function seen() { const h = $('#hint'); if (!h.hidden) { h.classList.add('gone'); try { localStorage.setItem('anatomix-hint', '1'); } catch {} } }

/* pekare */
export const ptr = new Map();
let mvd = 0, pinch = 0, hoverT = 0, pan = false;
const loc = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

function panBy(dx, dy) {
  const k = 2 * C.d * Math.tan(cam.fov * Math.PI / 360) / view.H, a = C.az * Math.PI / 180;
  T.t[0] -= dx * k * Math.cos(a); T.t[2] += dx * k * Math.sin(a); T.t[1] = Math.min(1.8, Math.max(0, T.t[1] + dy * k));
}

const HOME = [0, .875, 0];
export function zoom(f, px = view.W / 2, py = view.H / 2) {   // zooma mot den punkt pekaren står på
  if (camState.fly) { Object.assign(T, C, {t:[...C.t]}); camState.fly = null; }
  const nd = Math.min(7.5, Math.max(.16, T.d * f)); f = nd / T.d;
  place(T);
  const ray = new THREE.Raycaster(), dir = new THREE.Vector3(), p = new THREE.Vector3();
  ray.setFromCamera(new THREE.Vector2(px / view.W * 2 - 1, 1 - py / view.H * 2), cam); cam.getWorldDirection(dir);
  if (ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(dir, new THREE.Vector3(...T.t)), p)) T.t = T.t.map((v, i) => p.getComponent(i) + (v - p.getComponent(i)) * f);
  if (f > 1) { const k = sst(.7, 4.2, nd) * (1 - 1 / f) * 1.6; T.t = T.t.map((v, i) => v + (HOME[i] - v) * Math.min(1, k)); }   // utzoomat: glid tillbaka mot hela kroppen
  flags.free = true;
  T.t[1] = Math.min(1.8, Math.max(0, T.t[1])); T.d = nd; flags.dirty = true; unsettle(); seen(); roam();
}

export function initNavigation({ info }) {
  onInfo = info;

  $('#rail ol').innerHTML = RAIL.map(([n, h], i) => `<li style="top:${railY(h)}%"><button data-h="${i}">${n}</button></li>`).join('');
  $('#rail ol').onclick = e => { const b = e.target.closest('button'); if (!b) return; const [, h] = RAIL[b.dataset.h]; if (camState.fly) { Object.assign(T, C, {t:[...C.t]}); camState.fly = null; } const to = {...T, t:[T.d > 1.5 ? 0 : T.t[0], h, T.d > 1.5 ? 0 : T.t[2]], d:Math.min(T.d, 1.25)}; roam(to.t, to.d); flyTo(to, 700); seen(); };
  { const tr = $('#track'); let down = false;
    const at = e => { const r = tr.getBoundingClientRect(); return TOP - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * TOP; };
    tr.addEventListener('pointerdown', e => { down = true; tr.setPointerCapture(e.pointerId); toHeight(at(e), true); });
    tr.addEventListener('pointermove', e => { if (down) toHeight(at(e)); });
    tr.addEventListener('pointerup', () => down = false); tr.addEventListener('pointercancel', () => down = false);
    $('#knob').addEventListener('keydown', e => { const d = {ArrowUp:.05, ArrowDown:-.05, PageUp:.2, PageDown:-.2}[e.key]; if (d) { e.preventDefault(); toHeight(T.t[1] + d, true); } });
  }
  $('#zin').onclick = () => zoom(.7); $('#zout').onclick = () => zoom(1.43);
  try { if (localStorage.getItem('anatomix-hint')) $('#hint').hidden = true; } catch {}
  $('#hint').addEventListener('transitionend', e => e.target.hidden = true);

  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, loc(e)); mvd = ptr.size > 1 ? 99 : 0; pinch = 0; pan = !(e.button === 2 || e.ctrlKey || e.altKey || e.shiftKey); camState.fly = null; Object.assign(T, C, {t:[...C.t]}); $('#tip').hidden = true; });
  canvas.addEventListener('pointermove', e => {
    const p = loc(e), o = ptr.get(e.pointerId);
    if (!o) { const n = performance.now(); if (e.pointerType === 'mouse' && n - hoverT > 70 && !camState.fly && flags.settled && data.A && data.SUBS.length && Object.keys(G).length) { hoverT = n; const h = pick(...p), t = $('#tip'); canvas.classList.toggle('hit', !!h); t.hidden = !h; if (h) { t.textContent = h.s.n && h.s.n.length > 8 ? h.s.n : data.ITEMS[h.s.i].n; t.style.left = Math.min(view.W - t.offsetWidth - 8, p[0] + 16) + 'px'; t.style.top = Math.max(6, p[1] - 36) + 'px'; } } return; }
    const dx = p[0] - o[0], dy = p[1] - o[1]; mvd += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, p);
    if (mvd < 5) return; canvas.classList.add('drag'); unsettle();
    if (ptr.size === 1) { if (pan) { panBy(dx, dy); flags.free = true; seen(); roam(); } else { T.az -= dx * .42; T.el = Math.max(-75, Math.min(80, T.el + dy * .3)); } }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; T.az -= dx * .21; T.el = Math.max(-75, Math.min(80, T.el + dy * .15)); flags.free = true; seen(); }
  });
  const end = e => { if (!ptr.delete(e.pointerId)) return; canvas.classList.remove('drag'); pinch = 0; flags.stillAt = performance.now(); if (e.type === 'pointerup' && mvd < 6 && e.button === 0 && data.A) click(...loc(e)); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { $('#tip').hidden = true; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); $('#tip').hidden = true;
    const k = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1, dx = e.deltaX * k, dy = e.deltaY * k;
    if (!e.ctrlKey && Math.abs(dx) > Math.abs(dy) * 1.5) { if (camState.fly) { Object.assign(T, C, {t:[...C.t]}); camState.fly = null; } T.az -= dx * .25; unsettle(); return; }   // styrplatta i sidled vrider
    zoom(Math.exp(Math.max(-80, Math.min(80, dy)) * (e.ctrlKey ? .01 : .0024)), ...loc(e));
  }, {passive:false});
  addEventListener('keydown', e => {
    if (e.target.matches('input') || $('#dlg').open) return;
    if (e.key === 'Escape') up(); else if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
    else if (document.activeElement === canvas) { const m = {ArrowLeft:() => T.az -= 15, ArrowRight:() => T.az += 15, ArrowUp:() => T.el = Math.min(80, T.el + 8), ArrowDown:() => T.el = Math.max(-75, T.el - 8), PageUp:() => toHeight(T.t[1] + .15), PageDown:() => toHeight(T.t[1] - .15), w:() => toHeight(T.t[1] + .06), s:() => toHeight(T.t[1] - .06), '+':() => zoom(.85), '-':() => zoom(1.18)}[e.key]; if (m) { e.preventDefault(); camState.fly = null; m(); unsettle(); } }
  });
}
