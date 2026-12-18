'use strict';
// Anatomix – Kamerans läge, mjuka förflyttningar och inpassning av regioner.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Kamera ---------- */

const C = {t:[0, .875, 0], d:5, az:0, el:2}, T = {t:[0, .875, 0], d:5, az:0, el:2};
let fly = null;
function fitDist(h, w) {
  const pad = small() ? 1.1 : 1.05, tan = Math.tan(cam.fov * Math.PI / 360);
  const ww = small() ? w * 1.35 : w + Math.min(w * .9, .3);   // plats för etiketter i sidled
  return Math.max(h * pad / tan, ww / (tan * W / H)) + .07;
}
function regCam(r, side = st.side) {
  const q = REG[r], x = q.c[0] * (side ? 1 : -1), s = side ? -1 : 1;
  const t = warp([x, q.c[1], q.c[2]], st.sex === 'f' ? 1 : 0);
  return {t, d:fitDist(q.h, q.w) * (st.sex === 'f' ? .95 : 1), az:(q.az || 0) * s, el:q.el ?? 3};
}
function flyTo(to, ms = 1050) {
  if (calm) { Object.assign(T, to, {t:[...to.t]}); Object.assign(C, T, {t:[...T.t]}); fly = null; dirty = true; unsettle(); return; }
  let az = to.az; while (az - C.az > 180) az -= 360; while (az - C.az < -180) az += 360;
  fly = {a:{...C, t:[...C.t]}, b:{...to, az}, s:performance.now(), ms}; unsettle(); dirty = true;
}
function stepCam(now, dt) {
  if (fly) {
    const u = Math.min(1, (now - fly.s) / fly.ms), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, {a, b} = fly;
    // zooma logaritmiskt med en liten båge utåt när man rör sig långt
    const far = Math.hypot(...a.t.map((v, i) => v - b.t[i])), arc = Math.sin(Math.PI * e) * Math.min(.25, far * .35);
    C.d = Math.exp(Math.log(a.d) * (1 - e) + Math.log(b.d) * e) * (1 + arc);
    C.t = a.t.map((v, i) => v + (b.t[i] - v) * e); C.az = a.az + (b.az - a.az) * e; C.el = a.el + (b.el - a.el) * e;
    Object.assign(T, C, {t:[...C.t]}); if (u >= 1) fly = null; return true;
  }
  const r = calm ? 1 : 1 - Math.exp(-dt * 16); let m = 0;
  for (const k of ['d', 'az', 'el']) { const e = T[k] - C[k]; m = Math.max(m, Math.abs(e)); C[k] += e * r; }
  C.t = C.t.map((v, i) => { const e = T.t[i] - v; m = Math.max(m, Math.abs(e) * 20); return v + e * r; });
  return m > .002;
}
function place(S = C) {
  const a = S.az * Math.PI / 180;
  const e = S.el * Math.PI / 180;
  cam.position.set(S.t[0] + S.d * Math.sin(a) * Math.cos(e), S.t[1] + S.d * Math.sin(e), S.t[2] + S.d * Math.cos(a) * Math.cos(e));
  cam.lookAt(...S.t); cam.near = Math.max(.01, S.d * .05); cam.far = S.d + 3;
  cam.clearViewOffset();
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  U.uKey.value.set(-.55, .75, .75).applyQuaternion(cam.quaternion);
}
