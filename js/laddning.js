'use strict';
// Anatomix – Hämtar och packar upp 3D-modellerna och bygger geometrin.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Laddning ---------- */

const loading = {};
let gotBytes = 0, wantBytes = 0;
function fetchSys(k, count) {
  return loading[k] ??= (async () => {
    document.querySelector(`.sys[data-k=${k}]`)?.classList.add('wait');
    const res = await fetch(`data/${k}.bin`); if (!res.ok) throw Error(`${k}: ${res.status}`);
    const rd = res.body.getReader(), parts = []; let n = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; if (count) { gotBytes += value.length; progress(); } }
    let raw = new Uint8Array(await new Blob(parts).arrayBuffer());
    if (raw[0] === 31 && raw[1] === 139) raw = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    await MeshoptDecoder.ready;
    const F = A.files[k], h = new Uint32Array(raw.buffer.slice(0, 8)), V = new Uint8Array(F.nv * 8), I = new Uint8Array(F.nt * 12);
    MeshoptDecoder.decodeVertexBuffer(V, F.nv, 8, raw.subarray(8, 8 + h[0]));
    MeshoptDecoder.decodeIndexBuffer(I, F.nt * 3, 4, raw.subarray(8 + h[0], 8 + h[0] + h[1]));
    build(k, new Uint16Array(V.buffer), new Uint32Array(I.buffer));
    document.querySelector(`.sys[data-k=${k}]`)?.classList.remove('wait');
    apply();
  })().catch(e => { delete loading[k]; document.querySelector(`.sys[data-k=${k}]`)?.classList.remove('wait'); console.error(e); throw e; });
}
function progress() {
  const p = Math.min(1, gotBytes / wantBytes);
  $('#load i').style.width = p * 100 + '%'; $('#load small').textContent = Math.round(p * 100) + ' %';
}
function weld(p, n, subs, x) {   // jämna normaler över skarvarna mellan hudens regioner
  const M = new Map(), key = i => Math.round(p[i] * 1500) + '|' + Math.round(p[i + 1] * 1500) + '|' + Math.round(p[i + 2] * 1500);
  for (const q of subs) for (let i = q.v0 * 3; i < (q.v0 + q.nv) * 3; i += 3) { const k = key(i); let e = M.get(k); if (!e) M.set(k, e = [0, 0, 0]); const s = e[0] * n[i] + e[1] * n[i + 1] + e[2] * n[i + 2] < 0 ? -1 : 1; e[0] += n[i] * s; e[1] += n[i + 1] * s; e[2] += n[i + 2] * s; }
  for (const q of subs) if (x === 'm' ? q.x !== 'f' : q.x === 'f') for (let i = q.v0 * 3; i < (q.v0 + q.nv) * 3; i += 3) { const e = M.get(key(i)), mid = Math.abs(p[i]) < .0008 ? 0 : 1, l = Math.hypot(e[0] * mid, e[1], e[2]) || 1; n[i] = e[0] * mid / l; n[i + 1] = e[1] / l; n[i + 2] = e[2] / l; }
}
const unz = v => (v & 1) ? -((v + 1) >> 1) : v >> 1;

function build(k, V, IX) {
  const F = A.files[k], nv = F.nv, ni = F.nt * 3, subs = F.p, n = subs.length;
  const pos = new Float32Array(nv * 3), sid = new Float32Array(nv), aw = new Uint8Array(nv * 2).fill(255), idx = new Uint32Array(ni);
  let v0 = 0, i0 = 0;
  const axis = new Float32Array(n * 4), col = new Uint8Array(n * 8);
  subs.forEach((s, si) => {
    s.v0 = v0; s.i0 = i0; let q = [0, 0, 0];
    const mn = [9, 9, 9], mx = [-9, -9, -9], me = [0, 0, 0], ex = [0, 0, 0];
    for (let j = v0; j < v0 + s.nv; j++) {
      q[0] = V[j * 4]; q[1] = V[j * 4 + 1]; q[2] = V[j * 4 + 2];
      const x = A.min[0] + q[0] * A.sc, y = A.min[2] + q[2] * A.sc, z = -(A.min[1] + q[1] * A.sc);
      pos[j * 3] = x; pos[j * 3 + 1] = y; pos[j * 3 + 2] = z; sid[j] = si;
      const p = [x, y, z]; for (let a = 0; a < 3; a++) { me[a] += p[a]; if (p[a] < mn[a]) mn[a] = p[a]; if (p[a] > mx[a]) mx[a] = p[a]; }
      aw[j * 2] = V[j * 4 + 3] & 255; aw[j * 2 + 1] = V[j * 4 + 3] >> 8;
    }
    idx.set(IX.subarray(i0, i0 + s.nt * 3), i0);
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
