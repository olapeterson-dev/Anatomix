'use strict';
// Anatomix – Startar sidan: hämtar atlas.json och de första modellerna.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Start ---------- */

addEventListener('claude:export', e => { if (A) e.detail.setRows('#info', ITEMS.map(i => ({Namn:i.n, Latin:i.l, System:SYS[i.s].n, Beskrivning:i.d, Funktion:i.a || '', Ursprung:i.u || '', Fäste:i.f || '', Nerv:i.nv || '', Fakta:i.fx || ''}))); });
function fromHash() { const m = location.hash.slice(1).match(/^([a-z]+?)(-vanster)?$/); if (m && REG[m[1]] && m[1] !== 'kropp') { st.side = m[2] ? 1 : 0; return m[1]; } return 'kropp'; }
(async () => {
  theme(); ro.observe($('#stage')); info0();
  try {
    A = await (await fetch('data/atlas.json')).json(); ITEMS = A.items; ITEMS.forEach((it, i) => byName[it.n] = i);
    let g = 0; for (const k in A.files) if (k !== 'fasten') A.files[k].p.forEach(s => { s.sys = k; s.gid = g++; SUBS.push(s); });
    wantBytes = A.files.skel.z + A.files.musk.z + A.files.sinne.z;
    st.reg = fromHash(); info(); ui();
    requestAnimationFrame(frame);
    await Promise.all([fetchSys('skel', 1), fetchSys('musk', 1), fetchSys('sinne', 1)]);
    go(st.reg, st.side);
    addEventListener('hashchange', () => { const r = fromHash(); if (r !== st.reg) go(r, st.side); });
    const idle = self.requestIdleCallback || (f => setTimeout(f, 400));
    for (const k of ['hud', 'karl', 'nerv', 'led', 'mat', 'andn', 'fasten', 'urin', 'endo', 'lymf', 'fascia']) { await new Promise(r => idle(r)); await fetchSys(k).catch(() => {}); }
  } catch (e) {
    console.error(e); $('#load').style.opacity = 1; $('#load p').textContent = 'Modellen kunde inte hämtas'; $('#load small').textContent = 'Kontrollera uppkopplingen och ladda om sidan.';
  }
})();
function info0() { $('#info').innerHTML = `<h1>${REG.kropp.n}</h1><p class="lat la" lang="la">${REG.kropp.l}</p><p class="d">Klicka på kroppen för att gå närmare, först till en kroppsdel och sedan till enskilda muskler, ben, kärl och nerver. Dra för att flytta dig och högerklicka och dra för att vrida (på mobil: två fingrar). Scrolla eller nyp för att zooma dit du pekar.</p>`; }
