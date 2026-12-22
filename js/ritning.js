'use strict';
// Anatomix – Ritar varje bildruta, klick-träffar och etiketterna med linjer.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Ritning ---------- */

function setPass(ids) {
  for (const k in G) for (const p of [0, 1, 2, 3]) { const v = ids ? p === 3 && G[k].op && k !== 'fasten' : p === 0 ? G[k].op : p < 3 && G[k].gh; G[k].m[p].forEach(m => m.visible = !!v); }
}
let last = 0, raf = 0;
function wake() {
  if (raf || !R) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function frame(now) {
  raf = 0;
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  const moved = stepCam(now, dt), stM = stepStates(dt);
  let sexM = false;
  if (st.sexV !== st.sexT) { const e = st.sexT - st.sexV; st.sexV = calm || Math.abs(e) < .004 ? st.sexT : st.sexV + e * (1 - Math.exp(-dt * 6)); U.uSex.value = st.sexV; dirty = true; sexM = true; unsettle(); }
  if (moved || stM) { dirty = true; stillAt = now; }
  if (moved || dirty) railShow();
  if (dirty) { dirty = false; place(); setPass(false); R.setRenderTarget(null); R.render(scene, cam); }
  else if (!settled && now - stillAt > 130 && A && !ptr.size) settle();
  if (!raf && (moved || stM || sexM || dirty || (!settled && A && !ptr.size))) raf = requestAnimationFrame(frame);
}
function unsettle() { settled = false; stillAt = performance.now(); $('#stage').classList.add('still-no'); wake(); }

const rt1 = new THREE.WebGLRenderTarget(1, 1), px1 = new Uint8Array(4);
function pick(x, y) {
  if (!R) return null;
  place(); cam.setViewOffset(W, H, x, y, 1, 1); cam.updateProjectionMatrix();
  setPass(true); R.setRenderTarget(rt1); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt1, 0, 0, 1, 1, px1); R.setRenderTarget(null);
  setPass(false); place();
  const id = px1[0] + px1[1] * 256 + px1[2] * 65536;
  return id ? {s:SUBS[(id - 1) >> 1], side:(id - 1) & 1} : null;
}
const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _o = new THREE.Vector3();
function hitPoint(h, x, y) {   // närmaste träff på den valda delen
  _ndc.set(x / W * 2 - 1, 1 - y / H * 2);
  _ray.setFromCamera(_ndc, cam);
  const g = G[h.s.sys], m = h.side ? -1 : 1, sv = st.sexV; let best = 1e9, bp = null;
  const P = sv
    ? (i, v) => v.set(...warp([g.pos[i * 3] * m, g.pos[i * 3 + 1], g.pos[i * 3 + 2]], sv))
    : (i, v) => v.set(g.pos[i * 3] * m, g.pos[i * 3 + 1], g.pos[i * 3 + 2]);
  for (let i = h.s.i0; i < h.s.i0 + h.s.nt * 3; i += 3) if (_ray.ray.intersectTriangle(P(g.idx[i], _a), P(g.idx[i + 1], _b), P(g.idx[i + 2], _c), false, _o)) { const d = _o.distanceTo(cam.position); if (d < best) { best = d; bp = _o.toArray(); } }
  if (!bp) bp = warp([0, 1, 2].map(i => (h.s.mn[i] + h.s.mx[i]) / 2 * (i ? 1 : m)), sv);
  return bp;
}

/* ---------- Etiketter ---------- */

let idRT, idBuf, alBuf;
function alone(q, w, h) {   // hur många bildpunkter delen skulle täcka om inget låg framför
  const o = G[q.sys], S = o.S.slice(); let n = 0;
  o.S.fill(0); o.S[(q.side * o.subs.length + o.subs.findIndex(s => s.gid === q.gid)) * 4] = 255; o.tS.needsUpdate = true;
  for (const k in G) G[k].m[3].forEach(m => m.visible = k === q.sys);
  for (const k in G) for (const p of [0, 1, 2]) G[k].m[p].forEach(m => m.visible = false);
  R.setRenderTarget(idRT); R.clear(); R.render(scene, cam); alBuf = alBuf?.length === w * h * 4 ? alBuf : new Uint8Array(w * h * 4); R.readRenderTargetPixels(idRT, 0, 0, w, h, alBuf); R.setRenderTarget(null);
  o.S.set(S); o.tS.needsUpdate = true; setPass(false); dirty = true;
  for (let i = 0; i < alBuf.length; i += 4) if (alBuf[i] | alBuf[i + 1] | alBuf[i + 2]) n++;
  return n;
}
function settle() {
  settled = true;
  const w = Math.max(80, W >> 2), h = Math.max(80, H >> 2), tags = $('#tags'), lead = $('#lead');
  if (!idRT || idRT.width !== w || idRT.height !== h) { idRT?.dispose(); idRT = new THREE.WebGLRenderTarget(w, h); idBuf = new Uint8Array(w * h * 4); }
  place(); setPass(true); R.setRenderTarget(idRT); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(idRT, 0, 0, w, h, idBuf); R.setRenderTarget(null); setPass(false);
  $('#load').style.opacity = 0;
  tags.innerHTML = lead.innerHTML = ''; lead.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const botPad = small() ? 56 : 70, topPad = small() ? 78 : 66;
  let L = [];
  const proj = p => { const v = new THREE.Vector3(...p).project(cam); return [(v.x + 1) * W / 2, (1 - v.y) * H / 2]; };
  // är den valda delen skymd görs omgivningen genomskinlig
  if (st.sel && st.auto && !fly) {
    st.auto = false; let n = 0; const q = st.sel, id0 = q.gid * 2 + q.side + 1;
    for (let o = 0; o < idBuf.length; o += 4) if (idBuf[o] + idBuf[o + 1] * 256 + idBuf[o + 2] * 65536 === id0) n++;
    const full = alone(q, w, h);
    if (n < full * .3 && !st.iso && !st.att) { st.xr = true; apply(); info(); return; }
  }
  // områden att gå vidare till
  const subs = REG[st.reg].sub;
  if (subs && !st.sel) for (const r of subs) {
    const q = REG[r], sd = q.side ? (MAIN.includes(r) ? 0 : st.side) : 0;
    const [x, y] = proj(warp([q.c[0] * (sd ? 1 : -1), q.c[1], q.c[2]], st.sexV));
    if (x < 20 || x > W - 60 || y < topPad || y > H - botPad || C.d < fitDist(REG[st.reg].h, REG[st.reg].w) * .6) continue;
    L.push({x, y, t:st.lab === 'la' ? q.l : q.n, la:st.lab === 'la', big:1, go:() => go(r, sd), side:st.reg === 'kropp' ? (r === 'ben' || r === 'arm' ? 'l' : 'r') : 'l'});
  }
  let x0 = w, x1 = 0; for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (idBuf[o] | idBuf[o + 1] | idBuf[o + 2]) { if (x < x0) x0 = x; if (x > x1) x1 = x; } }
  x0 *= W / w; x1 *= W / w;
  if (st.lab && (st.reg !== 'kropp' || C.d < 2.4)) {
    const M = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, id = idBuf[o] + idBuf[o + 1] * 256 + idBuf[o + 2] * 65536; if (!id) continue; const s = SUBS[(id - 1) >> 1], key = s.i * 2 + (s.m ? (id - 1) & 1 : 0); let e = M.get(key); if (!e) M.set(key, e = {n:0, sx:0, sy:0, s, side:(id - 1) & 1, pts:[]}); e.n++; e.sx += x; e.sy += y; if (e.n % 3 === 1) e.pts.push(x, y); }
    const seen = new Set(), selI = st.sel && st.sel.i, max = small() ? 6 : subs && !free ? 8 : 16;
    const list = [...M.values()].filter(e => e.n > w * h * .00045).sort((a, b) => (b.s.i === selI) - (a.s.i === selI) || b.n - a.n);
    for (const e of list) {
      if (seen.has(e.s.i) || seen.size >= max) continue; seen.add(e.s.i);
      const cx = e.sx / e.n, cy = e.sy / e.n; let bd = 1e9, bx, by;
      for (let i = 0; i < e.pts.length; i += 2) { const d = (e.pts[i] - cx) ** 2 + (e.pts[i + 1] - cy) ** 2; if (d < bd) { bd = d; bx = e.pts[i]; by = e.pts[i + 1]; } }
      const it = ITEMS[e.s.i], x = bx / w * W, y = H - by / h * H;
      if (y > H - botPad + 20 || y < topPad - 30) continue;
      L.push({x, y, t:st.lab === 'la' ? it.l : it.n, la:st.lab === 'la', sel:e.s.i === selI, go:() => select(e.s, e.side, true), side:subs && !st.sel ? 'r' : ''});
    }
  }
  // två spalter, fördelade i höjdled så att linjerna inte korsar varandra
  const loose = L.filter(a => !a.side).sort((a, b) => a.x - b.x); loose.forEach((a, i) => a.side = i < loose.length / 2 ? 'l' : 'r');
  const edge = small() ? 10 : 26, wide = small() ? 96 : 150;
  for (const sd of ['l', 'r']) {
    const c = L.filter(a => a.side === sd).sort((a, b) => a.y - b.y); if (!c.length) continue;
    c.forEach(a => { const b = document.createElement('button'); b.textContent = a.t; b.className = sd + (a.big ? ' big' : '') + (a.sel ? ' sel' : '') + (a.la ? ' la' : ''); b.onclick = a.go; tags.append(b); a.el = b; a.h = b.offsetHeight; a.w = b.offsetWidth; });
    const xs = L.map(a => a.x), in0 = sd === 'l' ? Math.min(...xs) : Math.max(...xs);
    // spalten läggs nära figuren men aldrig utanför ytan
    const gap = small() ? 26 : Math.min(120, W * .12), ext = sd === 'l' ? x0 : x1;
    const col = sd === 'l' ? Math.max(edge + (small() ? 60 : wide), Math.min(in0 - gap, ext - 14)) : Math.min(W - edge - (small() ? 112 : wide + 46), Math.max(in0 + gap, ext + 14));
    let y = topPad; c.forEach(a => { a.ty = Math.max(y, a.y - a.h / 2); y = a.ty + a.h; });
    let lim = H - botPad; for (let i = c.length - 1; i >= 0; i--) { if (c[i].ty + c[i].h > lim) c[i].ty = lim - c[i].h; lim = c[i].ty; }
    c.forEach(a => {
      if (a.ty < topPad - 40) { a.el.remove(); return; }
      a.el.style.top = a.ty + 'px'; a.el.style.left = (sd === 'l' ? Math.max(4, col - a.w) : Math.min(col, W - a.w - (small() ? 44 : 60))) + 'px';
      const my = a.ty + a.h / 2, k = sd === 'l' ? 1 : -1, x0 = col + 6 * k, x1 = col + 20 * k;
      lead.insertAdjacentHTML('beforeend', `<polyline points="${x0},${my} ${x1},${my} ${a.x},${a.y}"/><circle cx="${a.x}" cy="${a.y}" r="3"/>`);
    });
  }
  $('#stage').classList.remove('still-no');
}
