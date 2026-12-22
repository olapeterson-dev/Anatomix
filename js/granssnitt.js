'use strict';
// Anatomix – Menyer, brödsmulor och infopanelen.
// Filerna delar på samma globala variabler och laddas i ordning av js/main.js.

/* ---------- Gränssnitt ---------- */

const LAY = ['', 'Ytligast', 'Lager 2', 'Lager 3', 'Lager 4', 'Djupast', 'Inga muskler'];
function ui() {
  document.querySelectorAll('.sys').forEach(e => { const on = st.on.has(e.dataset.k); e.classList.toggle('on', on); e.classList.toggle('off', !on); e.querySelector('.tg').setAttribute('aria-checked', on); });
  document.querySelectorAll('#sexbox button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.sex));
  document.querySelectorAll('#labels button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.lab));
  const th = document.documentElement.dataset.theme || '';
  document.querySelectorAll('#themebox button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === th));
  $('#layer').value = st.layer; $('#layerout').textContent = LAY[st.layer]; $('#layerbox').hidden = !st.on.has('musk');
  $('#back').hidden = st.reg === 'kropp' && !st.sel;
  $('#attleg').hidden = !st.att;
  const pn = $('#pinned'); pn.hidden = !st.pin.size; if (st.pin.size) pn.firstElementChild.textContent = st.pin.size === 1 ? '1 fäst del' : `${st.pin.size} fästa delar`;
  const r = $('#restore'); r.hidden = !st.hid.size; if (st.hid.size) r.firstElementChild.textContent = st.hid.size === 1 ? '1 del dold' : `${st.hid.size} delar dolda`;
  const path = []; for (let q = st.reg; q; q = REG[q].up) path.unshift(q);
  const ch = '<svg viewBox="0 0 7 11" stroke-width="1.5"><path d="M1 1l4.5 4.5L1 10"/></svg>';
  $('#crumbs').innerHTML = path.map(q => `<button data-r="${q}">${REG[q].n}</button>`).join(ch) + (st.sel ? ch + `<button data-i>${esc(ITEMS[st.sel.i].n)}</button>` : '');
}
const sideTxt = s => s === 1 ? 'vänster sida' : 'höger sida';
function facts(it) {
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
function info() {
  const el = $('#info');
  if (st.sel) {
    const s = st.sel, it = ITEMS[s.i], parts = SUBS.filter(q => q.i === s.i && sexOk(q)), one = parts.length === 1, att = it.s === 'musk' && A.files.fasten.p.some(q => q.i === s.i);
    const own = s.n && s.n.length > 8 && !one, pk = s.i * 2 + (s.m ? s.side : 0), pinned = st.pin.has(pk), musc = byNerve[s.i];
    el.innerHTML = `<h1>${esc(own ? s.n : it.n)}</h1><p class="lat la" lang="la">${esc(own ? s.l : it.l)}</p>
      <p class="where">${own ? esc(it.n) + ', ' : ''}${own ? esc(SYS[it.s].n.toLowerCase()) : esc(SYS[it.s].n)}${s.m ? ', ' + sideTxt(s.side) : ''}</p>
      <p class="d">${esc(it.d)}</p>
      <div class="act">${att ? `<button data-a="att" aria-pressed="${st.att}">Visa fästen</button>` : ''}<button data-a="xr" aria-pressed="${st.xr}">Genomskinligt</button><button data-a="iso" aria-pressed="${st.iso}">Visa ensam</button><button data-a="pin" aria-pressed="${pinned}">Fäst synlig</button><button data-a="hide">Dölj</button>${s.m ? `<button data-a="other">Andra sidan</button>` : ''}<button data-a="share">Kopiera länk</button></div>
      ${facts(it)}
      ${musc?.length ? `<h2>Försörjer muskler <small>${musc.length}</small></h2>${list(musc, musc.length > 16)}` : ''}
      ${one ? '' : `<h2>Delar <small>${parts.length}</small></h2><ul class="rows">${parts.map(q => `<li><button data-sub="${q.gid}" class="${q.gid === s.gid ? 'on' : ''}">${q.n ? esc(q.n) + `<em lang="la">${esc(q.l)}</em>` : `<span class="la" lang="la">${esc(q.l)}</span>`}</button></li>`).join('')}</ul>`}`;
  } else {
    const q = REG[st.reg], m = maskOf(st.reg), seen = {}, sysOn = Object.keys(SYS).filter(k => st.on.has(k));
    SUBS.forEach(s => { if (st.on.has(s.sys) && sexOk(s) && s.rg & m) (seen[s.sys] ??= new Set()).add(s.i); });
    const body = st.reg === 'kropp';
    el.innerHTML = `<h1>${q.n}</h1><p class="lat la" lang="la">${q.l}</p>${REG[st.reg].side ? `<p class="where">${sideTxt(st.side)[0].toUpperCase() + sideTxt(st.side).slice(1)}</p>` : ''}
      <p class="d">${body ? (matchMedia('(hover:none)').matches ? `Tryck på en kroppsdel för att gå närmare. Dra med ett finger för att flytta, nyp för att zooma och vrid med två fingrar.` : `Klicka på en kroppsdel för att gå närmare. Scrolla för att zooma dit du pekar, dra för att flytta och högerklicka och dra för att vrida.`) : q.d}</p>
      ${body ? tryList() : ''}
      ${q.sub ? `<div class="places">${q.sub.map(r => `<button data-go="${r}">${REG[r].n}</button>`).join('')}</div>` : ''}
      ${sysOn.filter(k => seen[k]).map(k => { const L = [...seen[k]]; return `<h2>${SYS[k].n} <small>${L.length}</small></h2>${list(L, body || L.length > 24)}`; }).join('')}`;
  }
  $('#panel').scrollTop = 0;
  $('#ptitle').textContent = $('#info h1')?.textContent || '';
}
function list(L, fold) {
  const li = i => `<li><button data-open="${i}">${esc(ITEMS[i].n)}<em lang="la">${esc(ITEMS[i].l)}</em></button></li>`;
  if (!fold) return `<ul class="rows">${L.map(li).join('')}</ul>`;
  const g = new Map(); L.forEach(i => { const k = ITEMS[i].g || 'Alla delar'; g.set(k, [...g.get(k) || [], i]); });
  return [...g].map(([k, v]) => `<details><summary>${esc(k)}<span>${v.length}</span></summary><ul class="rows">${v.map(li).join('')}</ul></details>`).join('');
}

$('#syslist').innerHTML = Object.entries(SYS).map(([k, s]) => `<div class="sys" data-k="${k}" style="--k:${s.c}"><button class="nm" data-name="${s.n}" title="${s.n} — visa bara detta system"><i></i>${s.n}</button><button class="tg" role="checkbox" aria-checked="false" aria-label="Lägg till eller ta bort ${s.n.toLowerCase()}"><span><svg viewBox="0 0 12 10"><path d="M1 5l3.5 3.5L11 1"/></svg></span></button></div>`).join('');
$('#syslist').onclick = e => {
  const k = e.target.closest('.sys')?.dataset.k; if (!k) return;
  if (e.target.closest('.tg')) { st.on.has(k) ? st.on.delete(k) : st.on.add(k); if (!st.on.size) st.on.add(k); if (!st.on.has('musk')) st.layer = 1; need(); if (st.sel && !st.on.has(ITEMS[st.sel.i].s)) st.sel = null; apply(); info(); syncUrl(); }
  else solo(k);
};
$('#layer').oninput = e => { st.layer = +e.target.value; if (st.sel && ITEMS[st.sel.i].s === 'musk' && ITEMS[st.sel.i].ly < st.layer) { st.sel = null; st.iso = st.att = st.xr = false; info(); } apply(); syncUrl(); };
$('#labels').onclick = e => { const b = e.target.closest('button'); if (b) { st.lab = b.dataset.v; ui(); unsettle(); } };
$('#themebox').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.v;
  if (v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme;
  try { localStorage.setItem('anatomix-theme', v); } catch {}
  theme(); ui();
};
function toggleMobileTools(open) {
  const sys = $('#systems'), on = open ?? !sys.classList.contains('mopen');
  sys.classList.toggle('mopen', on);
  $('#mtools').setAttribute('aria-expanded', on);
}
$('#mtools').onclick = () => toggleMobileTools();
addEventListener('pointerdown', e => { if ($('#systems').classList.contains('mopen') && !e.target.closest('.tools')) toggleMobileTools(false); });
$('#sexbox').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== st.sex) setSex(b.dataset.v); };
$('#views').onclick = e => { const b = e.target.closest('button'); if (b) { let a = +b.dataset.v; if (a === 90) a = st.side ? 90 : -90; flyTo({...T, t:[...T.t], az:a, el:3}, 800); } };
$('#pinned button').onclick = () => { st.pin.clear(); apply(); info(); };
$('#restore button').onclick = () => { st.hid.clear(); $('#restore').hidden = true; need(); apply(); };
$('#home').onclick = () => { st.hid.clear(); go('kropp'); };
const up = () => { if (st.sel) { st.sel = null; st.iso = st.att = st.xr = false; flyTo(regCam(st.reg)); apply(); info(); syncUrl(true); } else if (REG[st.reg].up) go(REG[st.reg].up); };
$('#back').onclick = up;
$('#crumbs').onclick = e => { const b = e.target.closest('button'); if (b?.dataset.r) go(b.dataset.r); };
$('#about').onclick = () => { toggleMobileTools(false); $('#dlg').showModal(); };
// mobil: dra panelen upp eller ned (tre lägen), eller tryck för att växla
{
  const grip = $('#grip'), p = $('#panel'); let y0 = null;
  const now = () => p.classList.contains('up') ? 'up' : p.classList.contains('down') ? 'down' : 'mid';
  const set = s => { p.classList.toggle('up', s === 'up'); p.classList.toggle('down', s === 'down'); document.body.classList.toggle('mdown', s === 'down'); };
  grip.addEventListener('pointerdown', e => { y0 = e.clientY; grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointerup', e => {
    if (y0 == null) return; const dy = e.clientY - y0, c = now(); y0 = null;
    if (dy < -25) set(c === 'down' ? 'mid' : 'up'); else if (dy > 25) set(c === 'up' ? 'mid' : 'down'); else set(c === 'mid' ? 'up' : 'mid');
  });
  grip.addEventListener('pointercancel', () => y0 = null);
}
// dator: fäll in menyn till vänster och panelen till höger
function foldPanel(side, closed) {
  document.body.classList.toggle(side + 'closed', closed);
  const b = $('#' + side + 'fold'); b.setAttribute('aria-expanded', !closed);
  b.setAttribute('aria-label', (closed ? 'Visa ' : 'Dölj ') + (side === 'l' ? 'systemmenyn' : 'informationspanelen'));
  try { localStorage.setItem('anatomix-fold-' + side, closed ? '1' : ''); } catch {}
}
$('#lfold').onclick = () => foldPanel('l', !document.body.classList.contains('lclosed'));
$('#rfold').onclick = () => foldPanel('r', !document.body.classList.contains('rclosed'));
$('#ptitle').onclick = () => foldPanel('r', false);
try { for (const s of ['l', 'r']) if (localStorage.getItem('anatomix-fold-' + s)) foldPanel(s, true); } catch {}
$('#info').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) go(d.go);
  else if (d.open) openItem(+d.open);
  else if (d.sub) { const s = SUBS[+d.sub]; select(s, s.m ? st.sel.side : 0, true); }
  else if (d.a === 'xr') { st.xr = !st.xr; st.iso = st.att = false; apply(); info(); }
  else if (d.a === 'iso') { st.iso = !st.iso; st.att = st.xr = false; apply(); info(); }
  else if (d.a === 'att') { st.att = !st.att; st.iso = st.xr = false; fetchSys('fasten').catch(() => {}); fetchSys('skel'); if (st.att) focusOn(st.sel, st.sel.side); apply(); info(); }
  else if (d.a === 'pin') { const s = st.sel, pk = s.i * 2 + (s.m ? s.side : 0); st.pin.has(pk) ? st.pin.delete(pk) : st.pin.add(pk); need(); apply(); info(); }
  else if (d.a === 'hide') { const s = st.sel; SUBS.forEach(q => q.i === s.i && st.hid.add(q.gid * 2 + (q.m ? s.side : 0))); st.sel = null; st.iso = st.att = st.xr = false; apply(); info(); syncUrl(); }
  else if (d.a === 'other') { const s = st.sel; st.side = 1 - s.side; select(SUBS[s.gid], 1 - s.side, true); }
  else if (d.a === 'share') {
    syncUrl();
    const ok = () => { b.textContent = 'Kopierad!'; setTimeout(() => { if (b.isConnected) b.textContent = 'Kopiera länk'; }, 1600); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(location.href).then(ok).catch(() => prompt('Kopiera länk:', location.href));
    else prompt('Kopiera länk:', location.href);
  }
};

// Konkreta förslag att börja med, i stället för en välkomsttext
const TRY = [['Knät med korsbanden', 'go:kna'], ['Hjärtats vänstra kammare', 'Vänster kammare'], ['Rotatorkuffen', 'Övre skulderkamsmuskeln'], ['Ischiasnerven', 'Ischiasnerven'], ['Handens skelett', 'go:hand']];
function tryList() {
  const b = TRY.map(([t, k]) => k.startsWith('go:') ? `<button data-go="${k.slice(3)}">${t}</button>` : byName[k] != null ? `<button data-open="${byName[k]}">${t}</button>` : '').join('');
  return `<div class="try"><p>Börja till exempel med</p>${b}</div>`;
}
