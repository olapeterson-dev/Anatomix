import * as THREE from 'three';
import { VERT, FRAG, warp } from './shaders.js';
import { $, calm, small, REG, MAIN, tint, data, G, st, flags, sexOk, inReg, EYE, GLASS } from './data.js';

/* ---------- Scen ---------- */

export const canvas = $('#c');
export const R = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'high-performance'});
R.outputColorSpace = THREE.LinearSRGBColorSpace;      // shadern gör egen gammakorrektion
R.setClearColor(0, 0);
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .05, 12);
export const view = { W: 1, H: 1 };
export const U = { uSex:{value:0}, uBg:{value:new THREE.Color()}, uSel:{value:new THREE.Color()}, uKey:{value:new THREE.Vector3()}, uDark:{value:0} };

let hooks = {};
export function initScene(h) {
  hooks = h;
  new MutationObserver(theme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
}

/* ---------- Geometri ---------- */

function weld(p, n, subs, x) {   // jämna normaler över skarvarna mellan hudens regioner
  const M = new Map(), key = i => Math.round(p[i] * 1500) + '|' + Math.round(p[i + 1] * 1500) + '|' + Math.round(p[i + 2] * 1500);
  for (const q of subs) for (let i = q.v0 * 3; i < (q.v0 + q.nv) * 3; i += 3) { const k = key(i); let e = M.get(k); if (!e) M.set(k, e = [0, 0, 0]); const s = e[0] * n[i] + e[1] * n[i + 1] + e[2] * n[i + 2] < 0 ? -1 : 1; e[0] += n[i] * s; e[1] += n[i + 1] * s; e[2] += n[i + 2] * s; }
  for (const q of subs) if (x === 'm' ? q.x !== 'f' : q.x === 'f') for (let i = q.v0 * 3; i < (q.v0 + q.nv) * 3; i += 3) { const e = M.get(key(i)), mid = Math.abs(p[i]) < .0008 ? 0 : 1, l = Math.hypot(e[0] * mid, e[1], e[2]) || 1; n[i] = e[0] * mid / l; n[i + 1] = e[1] / l; n[i + 2] = e[2] / l; }
}
const unz = v => (v & 1) ? -((v + 1) >> 1) : v >> 1;

export function build(k, B) {
  const { A, ITEMS } = data;
  const F = A.files[k], nv = F.nv, ni = F.nt * 3, subs = F.p, n = subs.length;
  const pos = new Float32Array(nv * 3), sid = new Float32Array(nv), aw = new Uint8Array(nv * 2).fill(255), idx = new Uint32Array(ni);
  const pl = [0, 1, 2].map(a => a * 3 * nv), io = 9 * nv, ao = io + 3 * ni;
  let v0 = 0, i0 = 0;
  const axis = new Float32Array(n * 4), col = new Uint8Array(n * 8);
  subs.forEach((s, si) => {
    s.v0 = v0; s.i0 = i0; let q = [0, 0, 0];
    const mn = [9, 9, 9], mx = [-9, -9, -9], me = [0, 0, 0], ex = [0, 0, 0];
    for (let j = v0; j < v0 + s.nv; j++) {
      for (let a = 0; a < 3; a++) { const o = pl[a]; q[a] += unz(B[o + j] | B[o + nv + j] << 8 | B[o + 2 * nv + j] << 16); }
      const x = A.min[0] + q[0] * A.sc, y = A.min[2] + q[2] * A.sc, z = -(A.min[1] + q[1] * A.sc);
      pos[j * 3] = x; pos[j * 3 + 1] = y; pos[j * 3 + 2] = z; sid[j] = si;
      const p = [x, y, z]; for (let a = 0; a < 3; a++) { me[a] += p[a]; if (p[a] < mn[a]) mn[a] = p[a]; if (p[a] > mx[a]) mx[a] = p[a]; }
      if (k === 'fasten') aw[j * 2 + 1] = 0; else { aw[j * 2] = B[ao + j]; aw[j * 2 + 1] = B[ao + nv + j]; }
    }
    let r = 0; for (let j = i0; j < i0 + s.nt * 3; j++) { r += unz(B[io + j] | B[io + ni + j] << 8 | B[io + 2 * ni + j] << 16); idx[j] = r + v0; }
    for (let a = 0; a < 3; a++) me[a] /= s.nv;
    s.mn = mn; s.mx = mx;
    // huvudriktning (potensmetoden på kovariansen)
    const C = [0, 0, 0, 0, 0, 0], step = Math.max(1, s.nv / 400 | 0);
    for (let j = v0; j < v0 + s.nv; j += step) { const x = pos[j * 3] - me[0], y = pos[j * 3 + 1] - me[1], z = pos[j * 3 + 2] - me[2]; C[0] += x * x; C[1] += x * y; C[2] += x * z; C[3] += y * y; C[4] += y * z; C[5] += z * z; }
    let d = [.3, 1, .2]; for (let t = 0; t < 24; t++) { const e = [C[0] * d[0] + C[1] * d[1] + C[2] * d[2], C[1] * d[0] + C[3] * d[1] + C[4] * d[2], C[2] * d[0] + C[4] * d[1] + C[5] * d[2]], l = Math.hypot(...e) || 1; d = e.map(v => v / l); }
    axis.set([...d, s.m ? 1 : 0], si * 4);
    const it = ITEMS[s.i];
    let c = k === 'fasten' ? (s.o ? '#d2372c' : '#2f6fb5') : tint(s, it, k);
    const cc = new THREE.Color(c || '#93382e'); // linjärt
    if (!c) { const h = Math.sin(s.i * 12.9898) * .5 + .5; cc.lerp(new THREE.Color(h > .5 ? '#a84a3c' : '#74261e'), Math.abs(h - .5) * .75); }
    const c2 = new THREE.Color([0, '#e4dac6', '#c4d2d0', '#dfcfa8', '#d9bba6'][s.cl || 0] || '#e4dac6');
    col.set([cc.r, cc.g, cc.b].map(v => Math.sqrt(v) * 255), si * 4); col[si * 4 + 3] = k === 'musk' && s.mt === 'Tendon' ? 40 : 255;
    col.set([c2.r, c2.g, c2.b].map(v => Math.sqrt(v) * 255), (n + si) * 4); col[(n + si) * 4 + 3] = 255;
    if (/^Vesica urinaria/.test(s.l || '')) axis[si * 4 + 3] = 2;
    v0 += s.nv; i0 += s.nt * 3;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); if (k === 'hud') for (const x of ['m', 'f']) weld(pos, g.attributes.normal.array, subs.filter(s => x === 'm' ? s.x !== 'f' : s.x === 'f' || !s.x), x);
  g.setAttribute('sid', new THREE.BufferAttribute(sid, 1)); g.setAttribute('aw', new THREE.BufferAttribute(aw, 2, true));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .87, 0), 2);
  const tex = (d, w, h, t) => { const x = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, t); x.magFilter = x.minFilter = THREE.NearestFilter; x.needsUpdate = true; return x; };
  const S = new Uint8Array(n * 8), tS = tex(S, n, 2, THREE.UnsignedByteType);
  const o = G[k] = {pos, idx, nor:g.attributes.normal.array, subs, S, tS, cur:new Float32Array(n * 8), tgt:new Float32Array(n * 8), m:{}};
  const base = k === 'fasten' ? 1e6 : subs[0].gid * 2;
  const shared = {tState:{value:tS}, tCol:{value:tex(col, n, 2, THREE.UnsignedByteType)}, tAxis:{value:tex(axis, n, 1, THREE.FloatType)}, uN:{value:n}, uBase:{value:base}, uSkin:{value:k === 'hud' ? 1 : 0}, uLift:{value:k === 'fasten' ? .004 : 0}, uMusc:{value:k === 'musk' ? 1 : 0}, ...U};
  for (const pass of [0, 1, 2, 3]) o.m[pass] = [1, -1].map(mir => {
    const mt = new THREE.ShaderMaterial({vertexShader:VERT, fragmentShader:FRAG, uniforms:{...shared, uMir:{value:mir}, uPass:{value:pass}}, side:THREE.DoubleSide, glslVersion:null});
    if (pass === 1) { mt.colorWrite = false; mt.transparent = true; }
    if (pass === 2) { mt.transparent = true; mt.depthWrite = false; mt.depthFunc = THREE.LessEqualDepth; mt.blending = THREE.CustomBlending; mt.blendSrc = THREE.OneFactor; mt.blendDst = THREE.OneMinusSrcAlphaFactor; }
    if (k === 'fasten') { mt.polygonOffset = true; mt.polygonOffsetFactor = -2; mt.polygonOffsetUnits = -6; }
    const me = new THREE.Mesh(g, mt); me.frustumCulled = false; me.matrixAutoUpdate = false;
    me.renderOrder = pass === 0 ? 0 : (k === 'hud' ? 20 : k === 'skel' ? 10 : 5) + pass; me.visible = false; scene.add(me); return me;
  });
}

/* ---------- Vad som syns ---------- */

export function apply() {
  if (!data.A) return;
  const { ITEMS, SUBS } = data;
  const sel = st.sel, si = sel && sel.i, ctx = !st.on.has('musk') && !st.on.has('hud') && !st.on.has('skel');
  let any = false;
  for (const k in G) {
    const o = G[k], on = st.on.has(k), n = o.subs.length;
    o.subs.forEach((s, j) => {
      const it = ITEMS[s.i];
      for (let d = 0; d < 2; d++) {
        let op = 0, gh = 0, hi = 0, dim = 0;
        if ((s.m || !d) && sexOk(s)) {
          const mine = sel && s.i === si && (!s.m || sel.side === d || !sel.oneSide);
          if (k === 'fasten') { op = st.att && sel && s.i === si && s.m && d === sel.side ? 1 : 0; }
          else {
            const reg = k === 'hud' || inReg(s, d);   // huden klipps aldrig av
            op = (on || (k === 'sinne' && (st.on.has('musk') || st.on.has('hud')) && EYE.test(s.l))) && reg ? 1 : 0;
            if (op && k === 'musk' && it.ly < st.layer) op = 0;
            if (op && k === 'fascia' && st.layer > 1) op = 0;
            if (op && st.hid.has(s.gid * 2 + d)) op = 0;
            if (!op && reg && ctx && (k === 'skel' || k === 'hud')) gh = k === 'skel' ? .6 : 1;
            if (op && GLASS(s)) { op = 0; gh = .5; }
            if (mine) { op = 1; gh = 0; }
            if (sel) { if (mine) hi = s.gid === sel.gid ? 1 : .55; else dim = 1; }
            if (st.iso && !mine) { gh = k === 'skel' && reg ? .5 : gh && k !== 'skel' ? gh : 0; op = 0; if (k === 'hud') gh = reg ? .7 : 0; }
            if (st.xr && !mine && op) { op = 0; gh = k === 'skel' ? .8 : k === SUBS[sel.gid].sys ? .4 : 0; dim = 0; }
            if (st.att) { if (k === 'skel') { op = reg ? 1 : 0; gh = 0; dim = 0; } else if (mine) { op = 0; gh = 1; hi = .3; } else { op = 0; gh = 0; } }
          }
        }
        o.tgt.set([op, gh, hi, dim], (d * n + j) * 4);
      }
    });
    any = true;
  }
  if (any) { flags.animating = performance.now(); flags.dirty = true; unsettle(); }
  hooks.ui?.();
}

function stepStates(dt) {
  let mov = false; const r = calm ? 1 : 1 - Math.exp(-dt * 11);
  for (const k in G) {
    const o = G[k], c = o.cur, t = o.tgt, S = o.S; let ch = false, op = false, gh = false;
    for (let i = 0; i < c.length; i++) {
      let e = t[i] - c[i];
      if (e) { c[i] = Math.abs(e) < .012 ? t[i] : c[i] + e * r; S[i] = c[i] * 255; ch = true; }
    }
    for (let i = 0; i < c.length; i += 4) { op ||= c[i] > .004; gh ||= c[i + 1] > .004; }
    if (ch) { o.tS.needsUpdate = true; mov = true; }
    o.op = op; o.gh = gh;
  }
  return mov;
}

/* ---------- Kamera ---------- */

export const C = {t:[0, .875, 0], d:5, az:0, el:2};
export const T = {t:[0, .875, 0], d:5, az:0, el:2};
export const camState = { fly: null };

export function fitDist(h, w) {
  const pad = small() ? 1.1 : 1.05, tan = Math.tan(cam.fov * Math.PI / 360);
  const ww = small() ? w * 1.35 : w + Math.min(w * .9, .3);   // plats för etiketter i sidled
  return Math.max(h * pad / tan, ww / (tan * view.W / view.H)) + .07;
}

export function regCam(r, side = st.side) {
  const q = REG[r], x = q.c[0] * (side ? 1 : -1), s = side ? -1 : 1;
  const t = warp([x, q.c[1], q.c[2]], st.sex === 'f' ? 1 : 0);
  return {t, d:fitDist(q.h, q.w) * (st.sex === 'f' ? .95 : 1), az:(q.az || 0) * s, el:q.el ?? 3};
}

export function flyTo(to, ms = 1050) {
  if (calm) { Object.assign(T, to, {t:[...to.t]}); Object.assign(C, T, {t:[...T.t]}); camState.fly = null; flags.dirty = true; unsettle(); return; }
  let az = to.az; while (az - C.az > 180) az -= 360; while (az - C.az < -180) az += 360;
  camState.fly = {a:{...C, t:[...C.t]}, b:{...to, az}, s:performance.now(), ms}; unsettle(); flags.dirty = true;
}

function stepCam(now, dt) {
  const fly = camState.fly;
  if (fly) {
    const u = Math.min(1, (now - fly.s) / fly.ms), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, {a, b} = fly;
    // zooma logaritmiskt med en liten båge utåt när man rör sig långt
    const far = Math.hypot(...a.t.map((v, i) => v - b.t[i])), arc = Math.sin(Math.PI * e) * Math.min(.25, far * .35);
    C.d = Math.exp(Math.log(a.d) * (1 - e) + Math.log(b.d) * e) * (1 + arc);
    C.t = a.t.map((v, i) => v + (b.t[i] - v) * e); C.az = a.az + (b.az - a.az) * e; C.el = a.el + (b.el - a.el) * e;
    Object.assign(T, C, {t:[...C.t]}); if (u >= 1) camState.fly = null; return true;
  }
  const r = calm ? 1 : 1 - Math.exp(-dt * 16); let m = 0;
  for (const k of ['d', 'az', 'el']) { const e = T[k] - C[k]; m = Math.max(m, Math.abs(e)); C[k] += e * r; }
  C.t = C.t.map((v, i) => { const e = T.t[i] - v; m = Math.max(m, Math.abs(e) * 20); return v + e * r; });
  return m > .002;
}

export function place(S = C) {
  const a = S.az * Math.PI / 180;
  const e = S.el * Math.PI / 180;
  cam.position.set(S.t[0] + S.d * Math.sin(a) * Math.cos(e), S.t[1] + S.d * Math.sin(e), S.t[2] + S.d * Math.cos(a) * Math.cos(e));
  cam.lookAt(...S.t); cam.near = Math.max(.01, S.d * .05); cam.far = S.d + 3;
  cam.clearViewOffset();
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  U.uKey.value.set(-.55, .75, .75).applyQuaternion(cam.quaternion);
}

/* ---------- Ritning ---------- */

function setPass(ids) {
  for (const k in G) for (const p of [0, 1, 2, 3]) { const v = ids ? p === 3 && G[k].op && k !== 'fasten' : p === 0 ? G[k].op : p < 3 && G[k].gh; G[k].m[p].forEach(m => m.visible = !!v); }
}

let last = 0;
export function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const moved = stepCam(now, dt), stM = stepStates(dt);
  if (st.sexV !== st.sexT) { const e = st.sexT - st.sexV; st.sexV = calm || Math.abs(e) < .004 ? st.sexT : st.sexV + e * (1 - Math.exp(-dt * 6)); U.uSex.value = st.sexV; flags.dirty = true; unsettle(); }
  if (moved || stM) { flags.dirty = true; flags.stillAt = now; }
  if (moved || flags.dirty) hooks.railShow?.();
  if (flags.dirty) { flags.dirty = false; place(); setPass(false); R.setRenderTarget(null); R.render(scene, cam); }
  else if (!flags.settled && now - flags.stillAt > 130 && data.A && !hooks.hasPointers?.()) settle();
}

export function unsettle() { flags.settled = false; flags.stillAt = performance.now(); $('#stage').classList.add('still-no'); }

const rt1 = new THREE.WebGLRenderTarget(1, 1), px1 = new Uint8Array(4);
export function pick(x, y) {
  place(); cam.setViewOffset(view.W, view.H, x, y, 1, 1); cam.updateProjectionMatrix();
  setPass(true); R.setRenderTarget(rt1); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt1, 0, 0, 1, 1, px1); R.setRenderTarget(null); flags.dirty = true;
  const id = px1[0] + px1[1] * 256 + px1[2] * 65536; place();
  return id ? {s:data.SUBS[(id - 1) >> 1], side:(id - 1) & 1} : null;
}

export function hitPoint(h, x, y) {   // närmaste träff på den valda delen
  const ray = new THREE.Raycaster(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), o = new THREE.Vector3();
  ray.setFromCamera(new THREE.Vector2(x / view.W * 2 - 1, 1 - y / view.H * 2), cam);
  const g = G[h.s.sys], m = h.side ? -1 : 1; let best = 1e9, bp = null;
  const P = (i, v) => v.set(...warp([g.pos[i * 3] * m, g.pos[i * 3 + 1], g.pos[i * 3 + 2]], st.sexV));
  for (let i = h.s.i0; i < h.s.i0 + h.s.nt * 3; i += 3) if (ray.ray.intersectTriangle(P(g.idx[i], a), P(g.idx[i + 1], b), P(g.idx[i + 2], c), false, o)) { const d = o.distanceTo(cam.position); if (d < best) { best = d; bp = o.toArray(); } }
  if (!bp) bp = warp([0, 1, 2].map(i => (h.s.mn[i] + h.s.mx[i]) / 2 * (i ? 1 : m)), st.sexV);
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
  o.S.set(S); o.tS.needsUpdate = true; setPass(false); flags.dirty = true;
  for (let i = 0; i < alBuf.length; i += 4) if (alBuf[i] | alBuf[i + 1] | alBuf[i + 2]) n++;
  return n;
}

function settle() {
  flags.settled = true;
  const { ITEMS, SUBS } = data;
  const W = view.W, H = view.H;
  const w = Math.max(80, W >> 2), h = Math.max(80, H >> 2), tags = $('#tags'), lead = $('#lead');
  if (!idRT || idRT.width !== w || idRT.height !== h) { idRT?.dispose(); idRT = new THREE.WebGLRenderTarget(w, h); idBuf = new Uint8Array(w * h * 4); }
  place(); setPass(true); R.setRenderTarget(idRT); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(idRT, 0, 0, w, h, idBuf); R.setRenderTarget(null); setPass(false);
  $('#load').style.opacity = 0;
  tags.innerHTML = lead.innerHTML = ''; lead.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const botPad = small() ? 56 : 70, topPad = small() ? 78 : 66;
  let L = [];
  const proj = p => { const v = new THREE.Vector3(...p).project(cam); return [(v.x + 1) * W / 2, (1 - v.y) * H / 2]; };
  // är den valda delen skymd görs omgivningen genomskinlig
  if (st.sel && st.auto && !camState.fly) {
    st.auto = false; let n = 0; const q = st.sel, id0 = q.gid * 2 + q.side + 1;
    for (let o = 0; o < idBuf.length; o += 4) if (idBuf[o] + idBuf[o + 1] * 256 + idBuf[o + 2] * 65536 === id0) n++;
    const full = alone(q, w, h);
    if (n < full * .3 && !st.iso && !st.att) { st.xr = true; apply(); hooks.info?.(); return; }
  }
  // områden att gå vidare till
  const subs = REG[st.reg].sub;
  if (subs && !st.sel) for (const r of subs) {
    const q = REG[r], sd = q.side ? (MAIN.includes(r) ? 0 : st.side) : 0;
    const [x, y] = proj(warp([q.c[0] * (sd ? 1 : -1), q.c[1], q.c[2]], st.sexV));
    if (x < 20 || x > W - 60 || y < topPad || y > H - botPad || C.d < fitDist(REG[st.reg].h, REG[st.reg].w) * .6) continue;
    L.push({x, y, t:st.lab === 'la' ? q.l : q.n, la:st.lab === 'la', big:1, go:() => hooks.go(r, sd), side:st.reg === 'kropp' ? (r === 'ben' || r === 'arm' ? 'l' : 'r') : 'l'});
  }
  let x0 = w, x1 = 0; for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (idBuf[o] | idBuf[o + 1] | idBuf[o + 2]) { if (x < x0) x0 = x; if (x > x1) x1 = x; } }
  x0 *= W / w; x1 *= W / w;
  if (st.lab && (st.reg !== 'kropp' || C.d < 2.4)) {
    const M = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, id = idBuf[o] + idBuf[o + 1] * 256 + idBuf[o + 2] * 65536; if (!id) continue; const s = SUBS[(id - 1) >> 1], key = s.i * 2 + (s.m ? (id - 1) & 1 : 0); let e = M.get(key); if (!e) M.set(key, e = {n:0, sx:0, sy:0, s, side:(id - 1) & 1, pts:[]}); e.n++; e.sx += x; e.sy += y; if (e.n % 3 === 1) e.pts.push(x, y); }
    const seen = new Set(), selI = st.sel && st.sel.i, max = small() ? 6 : subs && !flags.free ? 8 : 16;
    const list = [...M.values()].filter(e => e.n > w * h * .00045).sort((a, b) => (b.s.i === selI) - (a.s.i === selI) || b.n - a.n);
    for (const e of list) {
      if (seen.has(e.s.i) || seen.size >= max) continue; seen.add(e.s.i);
      const cx = e.sx / e.n, cy = e.sy / e.n; let bd = 1e9, bx, by;
      for (let i = 0; i < e.pts.length; i += 2) { const d = (e.pts[i] - cx) ** 2 + (e.pts[i + 1] - cy) ** 2; if (d < bd) { bd = d; bx = e.pts[i]; by = e.pts[i + 1]; } }
      const it = ITEMS[e.s.i], x = bx / w * W, y = H - by / h * H;
      if (y > H - botPad + 20 || y < topPad - 30) continue;
      L.push({x, y, t:st.lab === 'la' ? it.l : it.n, la:st.lab === 'la', sel:e.s.i === selI, go:() => hooks.select(e.s, e.side, true), side:subs && !st.sel ? 'r' : ''});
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

/* ---------- Tema och storlek ---------- */

export function theme() {
  const cs = getComputedStyle(document.body), num = s => { const m = s.match(/[\d.]+/g).map(Number); return new THREE.Color().setRGB(m[0] / 255, m[1] / 255, m[2] / 255, THREE.SRGBColorSpace); };
  U.uBg.value.copy(num(cs.backgroundColor)); U.uDark.value = U.uBg.value.r < .2 ? 1 : 0; U.uSel.value.set(U.uDark.value ? '#ff8a5c' : '#ff7a45'); flags.dirty = true;
}

export const ro = new ResizeObserver(() => {
  const r = $('#stage').getBoundingClientRect(); if (r.width < 10 || r.height < 10) return;
  const first = view.W === 1; view.W = r.width; view.H = r.height; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(view.W, view.H, false); cam.aspect = view.W / view.H; flags.dirty = true; unsettle();
  if (!st.sel) { Object.assign(T, regCam(st.reg), first ? {} : {az:T.az, el:T.el}); if (first) Object.assign(C, T, {t:[...T.t], d:T.d * 1.06}); }
});
