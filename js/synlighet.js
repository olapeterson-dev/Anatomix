'use strict';
// Anatomix – Bestämmer vad som syns, tonas ned eller markeras.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Vad som syns ---------- */

const bit = r => { const i = A.reg.indexOf(r); return i < 0 ? 0 : 1 << i; };
const maskOf = r => r === 'kropp' ? ~0 : REG[r].sub ? REG[r].sub.reduce((a, b) => a | bit(b), 0) : bit(r);
const sexOk = s => !s.x || s.x === st.sex;
const inReg = (s, k) => st.reg === 'kropp' || ((s.rg & maskOf(st.reg)) && (!REG[st.reg].side || !s.m || k === st.side));
const EYE = /^(Sclera|Iris)/;
const GLASS = s => /^(Cornea|Corpus vitreum|Camera anterior|Segmentum|Pleura|Omentum|Mesocolon|Dura mater spinalis)/.test(s.l);

function apply() {
  if (!A) return;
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
          const pinned = st.pin.has(s.i * 2 + (s.m ? d : 0));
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
            if (pinned && !st.hid.has(s.gid * 2 + d) && !mine) { op = 1; gh = 0; dim = 0; }
          }
        }
        o.tgt.set([op, gh, hi, dim], (d * n + j) * 4);
      }
    });
    any = true;
  }
  if (any) { animating = performance.now(); dirty = true; unsettle(); }
  ui();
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
