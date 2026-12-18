import { $, esc, REG, ALIAS, data } from './data.js';
import { go, openItem } from './navigation.js';

/* sökning */
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let hits = [], hi = 0;

function search(v) {
  const { ITEMS, SUBS } = data;
  const q = fold(v.trim()), ul = $('#hits'); if (q.length < 2) { ul.hidden = true; return; }
  const sc = t => { const f = fold(t), i = f.indexOf(q); return i < 0 ? 0 : i === 0 ? 4 : /[\s(-]/.test(f[i - 1]) ? 3 : 1; }, r = [];
  const al = Object.entries(ALIAS).filter(([k]) => fold(k).startsWith(q) || q.startsWith(fold(k))).flatMap(a => a[1]);
  ITEMS.forEach((it, i) => { const s = Math.max(sc(it.n), sc(it.l), al.includes(it.n) ? 5 : 0); if (s) r.push({i, s:s + .5, t:it.n, l:it.l}); });
  SUBS.forEach(p => { if (r.some(a => a.i === p.i && a.gid == null)) return; const s = Math.max(sc(p.l), p.n ? sc(p.n) : 0); if (s) r.push({i:p.i, gid:p.gid, s, t:p.n || ITEMS[p.i].n, l:p.l}); });
  Object.entries(REG).forEach(([k, g]) => { const s = Math.max(sc(g.n), sc(g.l)); if (s >= 3 && k !== 'kropp') r.push({r:k, s:s + 2, t:g.n, l:g.l}); });
  hits = r.sort((a, b) => b.s - a.s || a.t.length - b.t.length).slice(0, 30); hi = 0;
  ul.innerHTML = hits.length ? hits.map((h, i) => `<li><button data-h="${i}" class="${i ? '' : 'on'}">${esc(h.t)}<em lang="la">${esc(h.l)}</em></button></li>`).join('') : `<p>Inget heter "${esc(v)}". Prova ett kortare ord eller det latinska namnet.</p>`;
  ul.hidden = false;
}

function openHit(h) {
  if (!h) return;
  $('#hits').hidden = true; $('#q').blur(); $('#q').value = '';
  h.r ? go(h.r) : openItem(h.i, h.gid);
}

export function initSearch() {
  $('#q').oninput = e => search(e.target.value);
  $('#q').onfocus = e => search(e.target.value);
  $('#q').onkeydown = e => {
    if (e.key === 'Enter') openHit(hits[hi]); else if (e.key === 'Escape') { $('#hits').hidden = true; e.target.blur(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const b = document.querySelectorAll('#hits button'); if (!b.length) return; b[hi]?.classList.remove('on'); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length; b[hi].classList.add('on'); b[hi].scrollIntoView({block:'nearest'}); }
  };
  $('#hits').onclick = e => { const b = e.target.closest('button'); if (b) openHit(hits[b.dataset.h]); };
  addEventListener('pointerdown', e => { if (!e.target.closest('.find')) $('#hits').hidden = true; });
}
