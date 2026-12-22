'use strict';
// Anatomix – Startar sidan: hämtar atlas.json och de första modellerna.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Start ---------- */

addEventListener('claude:export', e => { if (A) e.detail.setRows('#info', ITEMS.map(i => ({Namn:i.n, Latin:i.l, System:SYS[i.s].n, Beskrivning:i.d, Funktion:i.a || '', Ursprung:i.u || '', Fäste:i.f || '', Nerv:i.nv || '', Fakta:i.fx || ''}))); });
(async () => {
  theme(); ro.observe($('#stage')); info0();
  if (glError) {
    $('#load').style.opacity = 1; $('#load p').textContent = glError; $('#load small').textContent = 'Prova en modernare webbläsare eller aktivera hårdvaruacceleration.';
    return;
  }
  try {
    A = await (await fetch('data/atlas.json')).json(); ITEMS = A.items; ITEMS.forEach((it, i) => byName[it.n] = i);
    ITEMS.forEach((it, i) => {
      if (!it.nv) return;
      const low = it.nv.toLowerCase(), hit = new Set();
      for (const [w, n] of NERVE) if (low.includes(w) && byName[n] != null) hit.add(byName[n]);
      for (const ni of hit) (byNerve[ni] ??= []).push(i);
    });
    let g = 0; for (const k in A.files) if (k !== 'fasten') A.files[k].p.forEach(s => { s.sys = k; s.gid = g++; SUBS.push(s); });
    const init = parseHash();
    if (init.sex === 'f') { st.sex = 'f'; st.sexT = st.sexV = 1; U.uSex.value = 1; }
    if (init.sys) st.on = new Set(init.sys);
    if (init.del != null && ITEMS[init.del] && !init.sys) {
      const ds = ITEMS[init.del].s;
      if (!st.on.has(ds)) st.on = new Set([ds, ...(SYS[ds].with || [])]);
    }
    st.reg = init.reg; st.side = init.side; st.layer = st.on.has('musk') ? init.layer : 1;
    const first = new Set(['skel', 'musk', 'sinne', ...st.on]);
    if (!['musk', 'hud', 'skel'].some(k => st.on.has(k))) { first.add('hud'); first.add('skel'); }
    wantBytes = [...first].reduce((a, k) => a + (A.files[k]?.z || 0), 0);
    info(); ui(); wake();
    await Promise.all([...first].map(k => fetchSys(k, 1)));
    if (init.del != null && ITEMS[init.del]) {
      fromPop = true;
      try { await openItem(init.del, init.gid, init.selSide, { keepSys: !!init.sys, keepLayer: init.layer > 1, noPush: true }); }
      finally { fromPop = false; }
    } else {
      go(st.reg, st.side, false, true);
    }
    lastUrl = location.hash || '';
    addEventListener('popstate', applyHash);
    addEventListener('hashchange', applyHash);
    const idle = self.requestIdleCallback || (f => setTimeout(f, 400));
    for (const k of ['hud', 'karl', 'nerv', 'led', 'mat', 'andn', 'fasten', 'urin', 'endo', 'lymf', 'fascia']) {
      if (first.has(k)) continue;
      await new Promise(r => idle(r));
      await fetchSys(k).catch(() => {});
    }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  } catch (e) {
    console.error(e); $('#load').style.opacity = 1; $('#load p').textContent = 'Modellen kunde inte hämtas'; $('#load small').textContent = 'Kontrollera uppkopplingen och ladda om sidan.';
  }
})();
function info0() { $('#info').innerHTML = `<h1>${REG.kropp.n}</h1><p class="lat la" lang="la">${REG.kropp.l}</p><p class="d">Laddar modellen. Klicka sedan på en kroppsdel för att gå närmare.</p>`; }
