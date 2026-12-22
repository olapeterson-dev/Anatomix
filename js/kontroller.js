'use strict';
// Anatomix – Fri rörelse, höjdreglage, sökning, mus och pekskärm.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* fri rörelse: lämnar man området visas hela kroppen igen */
function roam(t = T.t, d = T.d) {
  if (st.reg === 'kropp') return;
  const q = REG[st.reg];
  if (Math.abs(t[1] - q.c[1]) > q.h * 1.2 + .03 || d > fitDist(q.h, q.w) * 1.9) {
    st.reg = 'kropp'; free = true; apply(); info(); syncUrl();
  }
}

/* höjdreglage */
const RAIL = [['Huvud', 1.62], ['Hals', 1.47], ['Bröst', 1.28], ['Buk', 1.07], ['Höft', .89], ['Lår', .67], ['Knä', .45], ['Underben', .26], ['Fot', .07]], TOP = 1.76;
const railY = h => (TOP - h) / TOP * 100;
$('#rail ol').innerHTML = RAIL.map(([n, h], i) => `<li style="top:${railY(h)}%"><button data-h="${i}">${n}</button></li>`).join('');
function toHeight(h, zoomIn) {
  if (fly) { Object.assign(T, C, {t:[...C.t]}); fly = null; }
  T.t[1] = Math.min(1.8, Math.max(0, h)); free = true;
  if (zoomIn && T.d > 1.5) { T.d = 1.25; T.t[0] = 0; T.t[2] = 0; }
  dirty = true; unsettle(); seen(); roam();
}
$('#rail ol').onclick = e => { const b = e.target.closest('button'); if (!b) return; const [, h] = RAIL[b.dataset.h]; if (fly) { Object.assign(T, C, {t:[...C.t]}); fly = null; } const to = {...T, t:[T.d > 1.5 ? 0 : T.t[0], h, T.d > 1.5 ? 0 : T.t[2]], d:Math.min(T.d, 1.25)}; roam(to.t, to.d); flyTo(to, 700); seen(); };
{ const tr = $('#track'); let down = false;
  const at = e => { const r = tr.getBoundingClientRect(); return TOP - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * TOP; };
  tr.addEventListener('pointerdown', e => { down = true; tr.setPointerCapture(e.pointerId); toHeight(at(e), true); });
  tr.addEventListener('pointermove', e => { if (down) toHeight(at(e)); });
  tr.addEventListener('pointerup', () => down = false); tr.addEventListener('pointercancel', () => down = false);
  $('#knob').addEventListener('keydown', e => { const d = {ArrowUp:.05, ArrowDown:-.05, PageUp:.2, PageDown:-.2}[e.key]; if (d) { e.preventDefault(); toHeight(T.t[1] + d, true); } });
}
$('#zin').onclick = () => zoom(.7); $('#zout').onclick = () => zoom(1.43);
let railH = -1;
function railShow() {   // följer kamerans höjd
  const h = C.t[1]; if (Math.abs(h - railH) < .002) return; railH = h;
  $('#knob').style.top = railY(h) + '%'; $('#knob').setAttribute('aria-valuenow', Math.round(h * 100));
  let b = 0; RAIL.forEach(([, y], i) => { if (Math.abs(y - h) < Math.abs(RAIL[b][1] - h)) b = i; });
  document.querySelectorAll('#rail li').forEach((l, i) => l.classList.toggle('on', i === b && C.d < 2.6));
}
function seen() { const h = $('#hint'); if (!h.hidden) { h.classList.add('gone'); try { localStorage.setItem('anatomix-hint', '1'); } catch {} } }
try { if (localStorage.getItem('anatomix-hint')) $('#hint').hidden = true; } catch {}
$('#hint').addEventListener('transitionend', e => e.target.hidden = true);

/* sökning */
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let hits = [], hi = 0;
function closeHits() { $('#hits').hidden = true; $('#q').setAttribute('aria-expanded', 'false'); $('#q').removeAttribute('aria-activedescendant'); }
function search(v) {
  if (!ITEMS) return;
  const q = fold(v.trim()), ul = $('#hits'); if (q.length < 2) { closeHits(); return; }
  const sc = t => { const f = fold(t), i = f.indexOf(q); return i < 0 ? 0 : i === 0 ? 4 : /[\s(-]/.test(f[i - 1]) ? 3 : 1; }, r = [];
  const al = Object.entries(ALIAS).filter(([k]) => fold(k).startsWith(q) || q.startsWith(fold(k))).flatMap(a => a[1]);
  ITEMS.forEach((it, i) => { const s = Math.max(sc(it.n), sc(it.l), al.includes(it.n) ? 5 : 0); if (s) r.push({i, s:s + .5, t:it.n, l:it.l}); });
  SUBS.forEach(p => { if (r.some(a => a.i === p.i && a.gid == null)) return; const s = Math.max(sc(p.l), p.n ? sc(p.n) : 0); if (s) r.push({i:p.i, gid:p.gid, s, t:p.n || ITEMS[p.i].n, l:p.l}); });
  Object.entries(REG).forEach(([k, g]) => { const s = Math.max(sc(g.n), sc(g.l)); if (s >= 3 && k !== 'kropp') r.push({r:k, s:s + 2, t:g.n, l:g.l}); });
  hits = r.sort((a, b) => b.s - a.s || a.t.length - b.t.length).slice(0, 30); hi = 0;
  ul.innerHTML = hits.length ? hits.map((h, i) => `<li role="none"><button id="hit-${i}" role="option" aria-selected="${!i}" data-h="${i}" class="${i ? '' : 'on'}">${esc(h.t)}<em lang="la">${esc(h.l)}</em></button></li>`).join('') : noHit(v, q);
  ul.hidden = false;
  $('#q').setAttribute('aria-expanded', 'true');
  if (hits.length) $('#q').setAttribute('aria-activedescendant', 'hit-0'); else $('#q').removeAttribute('aria-activedescendant');
}
function noHit(v, q) {   // föreslå närmaste namn (matchar både hela namn, enskilda ord och alias)
  const d = (a, b) => { const m = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return m[b.length]; };
  let best = null, bd = 1e9;
  const check = (w, i) => { if (w.length < 2) return; const s = d(q, w.slice(0, q.length + 2)); if (s < bd) { bd = s; best = i; } };
  ITEMS.forEach((it, i) => { for (const t of [it.n, it.l]) { const f = fold(t); check(f, i); for (const w of f.split(/[\s(),/-]+/)) check(w, i); } });
  for (const [k, names] of Object.entries(ALIAS)) { const idx = byName[names[0]]; if (idx != null) check(fold(k), idx); }
  hits = best != null && bd <= Math.max(2, Math.floor(q.length / 3)) ? [{i:best, t:ITEMS[best].n, l:ITEMS[best].l}] : [];
  return `<p>Inget heter "${esc(v)}".${hits.length ? ` Menade du <button id="hit-0" role="option" aria-selected="true" class="sug" data-h="0">${esc(ITEMS[best].n)}</button>?` : ' Sök på ett kortare ord, till exempel "lår" eller "nerv".'}</p>`;
}
function openHit(h) { if (!h) return; closeHits(); $('#q').blur(); $('#q').value = ''; h.r ? go(h.r) : openItem(h.i, h.gid); }
$('#q').oninput = e => search(e.target.value);
$('#q').onfocus = e => search(e.target.value);
$('#q').onkeydown = e => {
  if (e.key === 'Enter') openHit(hits[hi]); else if (e.key === 'Escape') { closeHits(); e.target.blur(); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const b = document.querySelectorAll('#hits button'); if (!b.length) return; b[hi]?.classList.remove('on'); b[hi]?.setAttribute('aria-selected', 'false'); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length; b[hi].classList.add('on'); b[hi].setAttribute('aria-selected', 'true'); $('#q').setAttribute('aria-activedescendant', b[hi].id); b[hi].scrollIntoView({block:'nearest'}); }
};
$('#hits').onclick = e => { const b = e.target.closest('button'); if (b) openHit(hits[b.dataset.h]); };
addEventListener('pointerdown', e => { if (!e.target.closest('.find')) closeHits(); });

/* pekare */
const ptr = new Map(); let mvd = 0, pinch = 0, hoverT = 0, pan = false;
const loc = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function panBy(dx, dy) {
  const k = 2 * C.d * Math.tan(cam.fov * Math.PI / 360) / H, a = C.az * Math.PI / 180;
  T.t[0] -= dx * k * Math.cos(a); T.t[2] += dx * k * Math.sin(a); T.t[1] = Math.min(1.8, Math.max(0, T.t[1] + dy * k));
}
const HOME = [0, .875, 0];
const _zRay = new THREE.Raycaster(), _zNdc = new THREE.Vector2(), _zDir = new THREE.Vector3(), _zPt = new THREE.Vector3(), _zTgt = new THREE.Vector3(), _zPlane = new THREE.Plane();
function zoom(f, px = W / 2, py = H / 2) {   // zooma mot den punkt pekaren står på
  if (fly) { Object.assign(T, C, {t:[...C.t]}); fly = null; }
  const nd = Math.min(7.5, Math.max(.16, T.d * f)); f = nd / T.d;
  place(T);
  _zNdc.set(px / W * 2 - 1, 1 - py / H * 2);
  _zRay.setFromCamera(_zNdc, cam); cam.getWorldDirection(_zDir);
  _zPlane.setFromNormalAndCoplanarPoint(_zDir, _zTgt.set(...T.t));
  if (_zRay.ray.intersectPlane(_zPlane, _zPt)) T.t = T.t.map((v, i) => _zPt.getComponent(i) + (v - _zPt.getComponent(i)) * f);
  if (f > 1) { const k = sst(.7, 4.2, nd) * (1 - 1 / f) * 1.6; T.t = T.t.map((v, i) => v + (HOME[i] - v) * Math.min(1, k)); }   // utzoomat: glid tillbaka mot hela kroppen
  free = true;
  T.t[1] = Math.min(1.8, Math.max(0, T.t[1])); T.d = nd; dirty = true; unsettle(); seen(); roam();
}
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, loc(e)); mvd = ptr.size > 1 ? 99 : 0; pinch = 0; pan = !(e.button === 2 || e.ctrlKey || e.altKey || e.shiftKey); fly = null; Object.assign(T, C, {t:[...C.t]}); $('#tip').hidden = true; });
canvas.addEventListener('pointermove', e => {
  const p = loc(e), o = ptr.get(e.pointerId);
  if (!o) { const n = performance.now(); if (e.pointerType === 'mouse' && n - hoverT > 70 && !fly && settled && A && SUBS.length && Object.keys(G).length) { hoverT = n; const h = pick(...p), t = $('#tip'); canvas.classList.toggle('hit', !!h); t.hidden = !h; if (h) { t.textContent = h.s.n && h.s.n.length > 8 ? h.s.n : ITEMS[h.s.i].n; t.style.left = Math.min(W - t.offsetWidth - 8, p[0] + 16) + 'px'; t.style.top = Math.max(6, p[1] - 36) + 'px'; } } return; }
  const dx = p[0] - o[0], dy = p[1] - o[1]; mvd += Math.abs(dx) + Math.abs(dy); ptr.set(e.pointerId, p);
  if (mvd < 5) return; canvas.classList.add('drag'); unsettle();
  if (ptr.size === 1) { if (pan) { panBy(dx, dy); free = true; seen(); roam(); } else { T.az -= dx * .42; T.el = Math.max(-75, Math.min(80, T.el + dy * .3)); } }
  else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; T.az -= dx * .21; T.el = Math.max(-75, Math.min(80, T.el + dy * .15)); free = true; seen(); }
});
const end = e => { if (!ptr.delete(e.pointerId)) return; canvas.classList.remove('drag'); pinch = 0; stillAt = performance.now(); wake(); if (e.type === 'pointerup' && mvd < 6 && e.button === 0 && A) click(...loc(e)); };
canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
canvas.addEventListener('pointerleave', () => { $('#tip').hidden = true; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => {
  e.preventDefault(); $('#tip').hidden = true;
  const k = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1, dx = e.deltaX * k, dy = e.deltaY * k;
  if (!e.ctrlKey && Math.abs(dx) > Math.abs(dy) * 1.5) { if (fly) { Object.assign(T, C, {t:[...C.t]}); fly = null; } T.az -= dx * .25; unsettle(); return; }   // styrplatta i sidled vrider
  zoom(Math.exp(Math.max(-80, Math.min(80, dy)) * (e.ctrlKey ? .01 : .0024)), ...loc(e));
}, {passive:false});
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea,select') || $('#dlg').open) return;
  if (e.key === 'Escape') { if ($('#systems').classList.contains('mopen')) toggleMobileTools(false); else up(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === '/') { e.preventDefault(); $('#q').focus(); return; }
  if (e.key === '1' || e.key === '2' || e.key === '3') { const a = e.key === '1' ? 0 : e.key === '2' ? 180 : (st.side ? 90 : -90); flyTo({...T, t:[...T.t], az:a, el:3}, 800); return; }
  if (e.key === '0' || e.key === 'r' || e.key === 'R') { go('kropp'); return; }
  if (e.key === '+' || e.key === '=') { e.preventDefault(); zoom(.85); return; }
  if (e.key === '-') { e.preventDefault(); zoom(1.18); return; }
  if (document.activeElement === canvas) { const m = {ArrowLeft:() => T.az -= 15, ArrowRight:() => T.az += 15, ArrowUp:() => T.el = Math.min(80, T.el + 8), ArrowDown:() => T.el = Math.max(-75, T.el - 8), PageUp:() => toHeight(T.t[1] + .15), PageDown:() => toHeight(T.t[1] - .15), w:() => toHeight(T.t[1] + .06), s:() => toHeight(T.t[1] - .06)}[e.key]; if (m) { e.preventDefault(); fly = null; m(); unsettle(); } }
});

function theme() {
  const cs = getComputedStyle(document.body), num = s => { const m = s.match(/[\d.]+/g).map(Number); return new THREE.Color().setRGB(m[0] / 255, m[1] / 255, m[2] / 255, THREE.SRGBColorSpace); };
  U.uBg.value.copy(num(cs.backgroundColor)); U.uDark.value = U.uBg.value.r < .2 ? 1 : 0; U.uSel.value.set(U.uDark.value ? '#ff8a5c' : '#ff7a45'); dirty = true; wake();
}
new MutationObserver(theme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
const ro = new ResizeObserver(() => {
  if (!R) return;
  const r = $('#stage').getBoundingClientRect(); if (r.width < 10 || r.height < 10) return;
  const first = W === 1; W = r.width; H = r.height; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(W, H, false); cam.aspect = W / H; dirty = true; unsettle();
  if (!st.sel) { Object.assign(T, regCam(st.reg), first ? {} : {az:T.az, el:T.el}); if (first) Object.assign(C, T, {t:[...T.t], d:T.d * 1.06}); }
});
