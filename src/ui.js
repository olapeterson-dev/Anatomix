import { $, esc, SYS, REG, NERVE, data, st, maskOf, sexOk, fetchSys, need } from './data.js';
import { T, apply, flyTo, unsettle } from './scene.js';
import { go, select, focusOn, openItem, solo, setSex, up } from './navigation.js';

/* ---------- Gränssnitt ---------- */

const LAY = ['', 'Ytligast', 'Lager 2', 'Lager 3', 'Lager 4', 'Djupast', 'Inga muskler'];

export function ui() {
  document.querySelectorAll('.sys').forEach(e => { const on = st.on.has(e.dataset.k); e.classList.toggle('on', on); e.classList.toggle('off', !on); e.querySelector('.tg').setAttribute('aria-checked', on); });
  document.querySelectorAll('#sexbox button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.sex));
  document.querySelectorAll('#labels button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.lab));
  $('#layer').value = st.layer; $('#layerout').textContent = LAY[st.layer]; $('#layerbox').hidden = !st.on.has('musk');
  $('#back').hidden = st.reg === 'kropp' && !st.sel;
  const r = $('#restore'); r.hidden = !st.hid.size; if (st.hid.size) r.firstElementChild.textContent = st.hid.size === 1 ? '1 del dold' : `${st.hid.size} delar dolda`;
  const path = []; for (let q = st.reg; q; q = REG[q].up) path.unshift(q);
  const ch = '<svg viewBox="0 0 7 11" stroke-width="1.5"><path d="M1 1l4.5 4.5L1 10"/></svg>';
  $('#crumbs').innerHTML = path.map(q => `<button data-r="${q}">${REG[q].n}</button>`).join(ch) + (st.sel ? ch + `<button data-i>${esc(data.ITEMS[st.sel.i].n)}</button>` : '');
}

const sideTxt = s => s === 1 ? 'vänster sida' : 'höger sida';

function facts(it) {
  const { byName } = data;
  const row = (t, v, k) => v ? `<div><dt>${k ? `<i style="--k:${k}"></i>` : ''}${esc(t)}</dt><dd>${v}</dd></div>` : '';
  let h = '';
  if (it.u || it.a) {
    const ny = !it.nv ? '' : (() => { let t = esc(it.nv); const hit = []; for (const [w, n] of NERVE) if (it.nv.toLowerCase().includes(w) && !hit.includes(n) && byName[n] != null) hit.push(n);
      return t + (hit.length ? '<br>' + hit.slice(0, 3).map(n => `<button data-open="${byName[n]}">Visa ${esc(n[0].toLowerCase() + n.slice(1))}</button>`).join('<br>') : ''); })();
    h = row('Funktion', esc(it.a || '')) + row('Ursprung', esc(it.u || ''), st.att ? '#d2372c' : '') + row('Fäste', esc(it.f || ''), st.att ? '#2f6fb5' : '') + row('Nerv', ny);
  }
  (it.fx || '').split(';').filter(Boolean).forEach(f => { const j = f.indexOf(':'); h += row(f.slice(0, j), esc(f.slice(j + 1).trim())); });
  return h ? `<dl>${h}</dl>` : '';
}

export function info() {
  const { A, ITEMS, SUBS } = data;
  const el = $('#info');
  if (st.sel) {
    const s = st.sel, it = ITEMS[s.i], parts = SUBS.filter(q => q.i === s.i && sexOk(q)), one = parts.length === 1, att = it.s === 'musk' && A.files.fasten.p.some(q => q.i === s.i);
    const own = s.n && s.n.length > 8 && !one;
    el.innerHTML = `<h1>${esc(own ? s.n : it.n)}</h1><p class="lat la" lang="la">${esc(own ? s.l : it.l)}</p>
      <p class="where">${own ? esc(it.n) + ', ' : ''}${own ? esc(SYS[it.s].n.toLowerCase()) : esc(SYS[it.s].n)}${s.m ? ', ' + sideTxt(s.side) : ''}</p>
      <p class="d">${esc(it.d)}</p>
      <div class="act">${att ? `<button data-a="att" aria-pressed="${st.att}">Visa fästen</button>` : ''}<button data-a="xr" aria-pressed="${st.xr}">Genomskinligt</button><button data-a="iso" aria-pressed="${st.iso}">Visa ensam</button><button data-a="hide">Dölj</button>${s.m ? `<button data-a="other">Andra sidan</button>` : ''}</div>
      ${facts(it)}
      ${one ? '' : `<h2>Delar <small>${parts.length}</small></h2><ul class="rows">${parts.map(q => `<li><button data-sub="${q.gid}" class="${q.gid === s.gid ? 'on' : ''}">${q.n ? esc(q.n) + `<em lang="la">${esc(q.l)}</em>` : `<span class="la" lang="la">${esc(q.l)}</span>`}</button></li>`).join('')}</ul>`}`;
  } else {
    const q = REG[st.reg], m = maskOf(st.reg), seen = {}, sysOn = Object.keys(SYS).filter(k => st.on.has(k));
    SUBS.forEach(s => { if (st.on.has(s.sys) && sexOk(s) && s.rg & m) (seen[s.sys] ??= new Set()).add(s.i); });
    const body = st.reg === 'kropp';
    el.innerHTML = `<h1>${q.n}</h1><p class="lat la" lang="la">${q.l}</p>${REG[st.reg].side ? `<p class="where">${sideTxt(st.side)[0].toUpperCase() + sideTxt(st.side).slice(1)}</p>` : ''}
      <p class="d">${body ? `Klicka på kroppen för att gå närmare, först till en kroppsdel och sedan till enskilda muskler, ben, kärl och nerver. Dra för att flytta dig och högerklicka och dra för att vrida (på mobil: två fingrar). Scrolla eller nyp för att zooma dit du pekar.` : q.d}</p>
      ${q.sub ? `<div class="places">${q.sub.map(r => `<button data-go="${r}">${REG[r].n}</button>`).join('')}</div>` : ''}
      ${sysOn.filter(k => seen[k]).map(k => { const L = [...seen[k]]; return `<h2>${SYS[k].n} <small>${L.length}</small></h2>${list(L, body || L.length > 24)}`; }).join('')}`;
  }
  $('#panel').scrollTop = 0;
}

export function info0() {
  $('#info').innerHTML = `<h1>${REG.kropp.n}</h1><p class="lat la" lang="la">${REG.kropp.l}</p><p class="d">Klicka på kroppen för att gå närmare, först till en kroppsdel och sedan till enskilda muskler, ben, kärl och nerver. Dra för att flytta dig och högerklicka och dra för att vrida (på mobil: två fingrar). Scrolla eller nyp för att zooma dit du pekar.</p>`;
}

function list(L, fold) {
  const { ITEMS } = data;
  const li = i => `<li><button data-open="${i}">${esc(ITEMS[i].n)}<em lang="la">${esc(ITEMS[i].l)}</em></button></li>`;
  if (!fold) return `<ul class="rows">${L.map(li).join('')}</ul>`;
  const g = new Map(); L.forEach(i => { const k = ITEMS[i].g || 'Alla delar'; g.set(k, [...g.get(k) || [], i]); });
  return [...g].map(([k, v]) => `<details><summary>${esc(k)}<span>${v.length}</span></summary><ul class="rows">${v.map(li).join('')}</ul></details>`).join('');
}

export function initUI() {
  $('#syslist').innerHTML = Object.entries(SYS).map(([k, s]) => `<div class="sys" data-k="${k}" style="--k:${s.c}"><button class="nm" title="Visa bara ${s.n.toLowerCase()}"><i></i>${s.n}</button><button class="tg" role="checkbox" aria-checked="false" aria-label="Lägg till eller ta bort ${s.n.toLowerCase()}"><span><svg viewBox="0 0 12 10"><path d="M1 5l3.5 3.5L11 1"/></svg></span></button></div>`).join('');
  $('#syslist').onclick = e => {
    const k = e.target.closest('.sys')?.dataset.k; if (!k) return;
    if (e.target.closest('.tg')) { st.on.has(k) ? st.on.delete(k) : st.on.add(k); if (!st.on.size) st.on.add(k); if (!st.on.has('musk')) st.layer = 1; need(); if (st.sel && !st.on.has(data.ITEMS[st.sel.i].s)) st.sel = null; apply(); info(); }
    else solo(k);
  };
  $('#layer').oninput = e => { st.layer = +e.target.value; if (st.sel && data.ITEMS[st.sel.i].ly < st.layer) { st.sel = null; st.iso = st.att = st.xr = false; info(); } apply(); };
  $('#labels').onclick = e => { const b = e.target.closest('button'); if (b) { st.lab = b.dataset.v; ui(); unsettle(); } };
  $('#sexbox').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== st.sex) setSex(b.dataset.v); };
  $('#views').onclick = e => { const b = e.target.closest('button'); if (b) { let a = +b.dataset.v; if (a === 90) a = st.side ? 90 : -90; flyTo({...T, t:[...T.t], az:a, el:3}, 800); } };
  $('#restore button').onclick = () => { st.hid.clear(); $('#restore').hidden = true; need(); apply(); };
  $('#home').onclick = () => { st.hid.clear(); go('kropp'); };
  $('#back').onclick = up;
  $('#crumbs').onclick = e => { const b = e.target.closest('button'); if (b?.dataset.r) go(b.dataset.r); };
  $('#about').onclick = () => $('#dlg').showModal();
  $('#grip').onclick = () => $('#panel').classList.toggle('up');
  $('#info').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.go) go(d.go);
    else if (d.open) openItem(+d.open);
    else if (d.sub) { const s = data.SUBS[+d.sub]; select(s, s.m ? st.sel.side : 0, true); }
    else if (d.a === 'xr') { st.xr = !st.xr; st.iso = st.att = false; apply(); info(); }
    else if (d.a === 'iso') { st.iso = !st.iso; st.att = st.xr = false; apply(); info(); }
    else if (d.a === 'att') { st.att = !st.att; st.iso = st.xr = false; fetchSys('fasten').catch(() => {}); fetchSys('skel'); if (st.att) focusOn(st.sel, st.sel.side); apply(); info(); }
    else if (d.a === 'hide') { const s = st.sel; data.SUBS.forEach(q => q.i === s.i && st.hid.add(q.gid * 2 + (q.m ? s.side : 0))); st.sel = null; st.iso = st.att = st.xr = false; apply(); info(); }
    else if (d.a === 'other') { const s = st.sel; st.side = 1 - s.side; select(data.SUBS[s.gid], 1 - s.side, true); }
  };
}
