import { $, SYS, data, st, initData, loadAtlas, fetchSys } from './data.js';
import { initScene, build, apply, frame, theme, ro } from './scene.js';
import { initNavigation, go, select, fromHash, railShow, ptr } from './navigation.js';
import { initUI, ui, info, info0 } from './ui.js';
import { initSearch } from './search.js';

initData({ build, apply });
initScene({ ui, info, railShow, go, select, hasPointers: () => ptr.size > 0 });
initNavigation({ info });
initUI();
initSearch();

/* ---------- Start ---------- */

addEventListener('claude:export', e => { if (data.A) e.detail.setRows('#info', data.ITEMS.map(i => ({Namn:i.n, Latin:i.l, System:SYS[i.s].n, Beskrivning:i.d, Funktion:i.a || '', Ursprung:i.u || '', Fäste:i.f || '', Nerv:i.nv || '', Fakta:i.fx || ''}))); });

(async () => {
  theme(); ro.observe($('#stage')); info0();
  try {
    await loadAtlas();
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
