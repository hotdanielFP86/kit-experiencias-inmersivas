/* Motor de experiencias inmersivas (Grupo Epya · Producción)
   Lee proyecto.json e imagenes.json y arma la experiencia completa.
   No se edita por proyecto: todo lo que cambia entre proyectos vive en proyectos/<nombre>/.
   Módulos: torres · pagina · personalizador · recorrido · foto · mapa (ver docs/proyecto-json.md). */
'use strict';
(async () => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PRO = matchMedia('(min-width:1100px) and (hover:hover) and (pointer:fine)').matches && !(navigator.connection && navigator.connection.saveData);
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 200);
const pausa = () => new Promise(r => idle(() => r()));

let P, IM = {};
try { P = await fetch('proyecto.json', { cache: 'no-cache' }).then(r => r.json()) }
catch (e) { document.body.insertAdjacentHTML('beforeend', '<p style="padding:120px 24px">No se encontró proyecto.json. Revisa que la carpeta del proyecto esté completa.</p>'); return }
try { IM = await fetch('imagenes.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}) } catch (e) { }
const MP = P.matterport_base || 'https://my.matterport.com/show/?m=';

/* ---------- marca ---------- */
{ const M = P.marca || {}, R = document.documentElement.style;
  [['acento', '--acento'], ['acento_tinta', '--acento-tinta'], ['secundario', '--secundario'], ['fondo', '--fondo'], ['fondo_2', '--fondo-2'], ['texto', '--texto'], ['tenue', '--tenue']]
    .forEach(([k, v]) => M[k] && R.setProperty(v, M[k]));
  if (M.logo_alto) R.setProperty('--logo-h', M.logo_alto + 'px');
  if (M.logo_alto_movil) R.setProperty('--logo-h-movil', M.logo_alto_movil + 'px');
  if (M.fuente) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(M.fuente)}:wght@200;300;400;500;600&display=swap`; document.head.appendChild(l);
    R.setProperty('--fuente', `"${M.fuente}",Helvetica,Arial,sans-serif`) }
  if (M.fondo) $('meta[name=theme-color]').content = M.fondo;
  const b = $('#marca'); b.setAttribute('aria-label', P.nombre || '');
  b.innerHTML = P.logo ? `<img src="${esc(P.logo)}" alt="${esc(P.nombre)}">` : `<b>${esc(P.nombre)}</b>`;
  if (P.logo) { const f = document.createElement('link'); f.rel = 'icon'; f.href = P.logo; document.head.appendChild(f) } }
const col = c => !c || c === 'acento' ? 'var(--acento)' : c === 'secundario' ? 'var(--secundario)' : c;

/* ---------- imágenes: cada foto existe en varios anchos (los genera herramientas/fotos.py) ---------- */
function fuente(b) {
  if (!b) return { src: '', srcset: '' };
  if (/\.(webp|jpe?g|png|svg|avif)$/i.test(b)) return { src: b, srcset: '' };
  const m = IM[b]; if (!m) return { src: b + '.webp', srcset: '' };
  const ws = m.w, mid = ws.find(w => w >= 1600) || ws[ws.length - 1];
  return { src: `${b}-${mid}.webp`, srcset: ws.map(w => `${b}-${w}.webp ${w}w`).join(', ') };
}
const prop = b => { const m = IM[b]; return m && m.ancho ? m.ancho / m.alto : 0 };
/* perezosa: data-src se vuelve src cuando la sección se abre o en la precarga */
function img(b, { alt = '', sizes = '100vw', cls = '', now = false, attrs = '' } = {}) {
  const f = fuente(b), p = now ? '' : 'data-';
  return `<img ${p}src="${esc(f.src)}"${f.srcset ? ` ${p}srcset="${esc(f.srcset)}"` : ''} sizes="${sizes}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''} decoding="async" ${attrs}>`;
}
function hydrate(root) { $$('img[data-src]', root).forEach(i => { if (i.dataset.srcset) i.srcset = i.dataset.srcset; i.src = i.dataset.src; i.removeAttribute('data-src') }) }
const listas = root => Promise.all($$('img', root).filter(i => i.currentSrc || i.src).map(i => i.complete ? 0 : new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }) })));
const KEEP = [];
const preI = b => new Promise(r => { const f = fuente(b), i = new Image(); i.sizes = 'min(1400px,96vw)'; if (f.srcset) i.srcset = f.srcset; i.onload = i.onerror = () => r(); i.src = f.src; KEEP.push(i) });

/* ---------- botones: [texto, destino, sólido] ---------- */
function boton(x) {
  const [t, ir = '', solido] = Array.isArray(x) ? x : [x.t, x.ir, x.solido];
  const cls = 'btn' + (solido ? ' solid' : '');
  if (ir.startsWith('#lead')) return `<button class="${cls}" type="button" data-lead="${esc(ir.slice(6))}">${esc(t)}</button>`;
  if (ir.startsWith('matterport:')) return `<a class="${cls}" href="${esc(MP + ir.slice(11))}" target="_blank" rel="noopener">${esc(t)} ↗</a>`;
  if (/^https?:/.test(ir)) return `<a class="${cls}" href="${esc(ir)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`;
  return `<a class="${cls}" href="${esc(ir)}">${esc(t)}</a>`;
}
const botones = (l, extra = '') => l && l.length ? `<div class="row"${extra}>${l.map(boton).join('')}</div>` : '';
const cam = '<svg class="cam" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 5.5h2.6L6 3.5h4l1.4 2H14v7H2z"/><circle cx="8" cy="9" r="2.3"/></svg>';

/* ---------- galería ---------- */
let GAL = [], gi = 0;
const G = $('#gal'), GI = $('#galImg');
function openGal(list, t, i = 0) { GAL = list; gi = i; $('#galT').textContent = t || ''; drawGal(); G.showModal() }
function drawGal() { const f = fuente(GAL[gi]); GI.style.minHeight = '50vh'; GI.onload = () => { GI.style.minHeight = '' }; GI.sizes = 'min(1400px,96vw)';
  if (f.srcset) GI.srcset = f.srcset; else GI.removeAttribute('srcset'); GI.src = f.src;
  $('#galC').textContent = (gi + 1) + ' / ' + GAL.length; $('#galP').hidden = $('#galN').hidden = GAL.length < 2 }
$('#galP').onclick = () => { gi = (gi - 1 + GAL.length) % GAL.length; drawGal() };
$('#galN').onclick = () => { gi = (gi + 1) % GAL.length; drawGal() };
$('#galX').onclick = () => G.close();
G.addEventListener('click', e => { if (e.target === G) return G.close();   // tocar fuera de la foto la cierra
  if (e.target === GI && GI.naturalWidth) { const r = GI.getBoundingClientRect(), k = Math.min(r.width / GI.naturalWidth, r.height / GI.naturalHeight), w = GI.naturalWidth * k, h = GI.naturalHeight * k,
    x = e.clientX - r.left - (r.width - w) / 2, y = e.clientY - r.top - (r.height - h) / 2; if (x < 0 || y < 0 || x > w || y > h) G.close() } });
addEventListener('keydown', e => { if (G.open && e.key === 'ArrowRight') $('#galN').click(); if (G.open && e.key === 'ArrowLeft') $('#galP').click() });

/* ---------- prospecto ---------- */
const L = P.prospecto || {}, LD = $('#lead');
if (L.boton) $('#openLead').textContent = L.boton;
if (L.kicker) $('#lfK').textContent = L.kicker;
if (L.titulo) $('#lfH').textContent = L.titulo;
function openLead(txt) { $('#lfMsg').textContent = ''; $('#lfInt').value = txt || ''; LD.showModal() }
document.addEventListener('click', e => { const b = e.target.closest('[data-lead]'); if (b) openLead(b.dataset.lead || '') });
$('#lfClose').onclick = () => LD.close();
$('#leadForm').addEventListener('submit', e => { e.preventDefault();
  const n = $('#lfName').value.trim(), c = $('#lfContact').value.trim(), t = $('#lfInt').value.trim();
  const msg = `Hola, soy ${n}. Me interesa ${P.nombre}.${t ? '\n' + t : ''}\nContacto: ${c}`;
  if (L.whatsapp) window.open(`https://wa.me/${L.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  else if (L.correo) location.href = `mailto:${L.correo}?subject=${encodeURIComponent('Solicitud · ' + P.nombre)}&body=${encodeURIComponent(msg)}`;
  $('#lfMsg').textContent = L.whatsapp || L.correo ? `Gracias, ${n.split(' ')[0]}. Te contactaremos pronto.` : (L.sin_destino || 'Falta configurar el WhatsApp o el correo de prospectos en proyecto.json.') });

/* ================= módulos ================= */
const MOD = {};

/* ---------- torres: el edificio con sus niveles seleccionables ---------- */
MOD.torres = (S, c) => {
  const W = c.ancho || (IM[c.imagen] || {}).ancho || 1000, H = c.alto || (IM[c.imagen] || {}).alto || 1400, NS = 'http://www.w3.org/2000/svg', T = c.torres || [];
  S.innerHTML = `<div class="stagewrap"><div class="stage" style="aspect-ratio:${W}/${H};--hmov:${(H / W * 100).toFixed(2)}vw">${img(c.imagen, { alt: c.alt || P.nombre, sizes: '(max-width:820px) 100vw, 60vw', now: true, attrs: 'fetchpriority="high"' })}
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Niveles"></svg><div class="lvltag" aria-hidden="true"></div><div class="etqs"></div></div></div>
    <button class="morehint liq" type="button" aria-label="Ver más"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg></button>
    <aside class="picker vidrio" aria-label="Elige tu nivel"><button class="btn pktog" type="button">Ocultar panel</button>
      <div class="intro liq">${c.kicker ? `<p class="kicker">${esc(c.kicker)}</p>` : ''}<h2>${esc(c.titulo || '')}</h2>${c.texto ? `<p class="sm tenue" style="margin:0">${esc(c.texto)}</p>` : ''}</div>
      ${c.cifras ? `<div class="facts">${c.cifras.map(([b, s]) => `<div class="fact liq"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>` : ''}
      <div class="lvlbar liq">${T.length > 1 ? `<div class="tw" role="group" aria-label="Torre">${T.map((t, i) => `<button type="button" data-t="${i}">${esc(t.corto || t.nombre)}</button>`).join('')}</div>` : '<span></span>'}
        <div class="lvl"><span class="lab"></span><b class="num"></b></div><div><input type="range" aria-label="Nivel"><div class="scale"><span class="lo"></span><span class="hi"></span></div></div></div>
      <div class="units"></div>${botones(c.botones)}</aside>
    <div class="card vidrio tarjeta" hidden><button class="x" type="button" aria-label="Cerrar">×</button><p class="kicker"></p><h3></h3><p class="tx"></p><div class="row bt"></div></div>`;
  const ov = $('svg', S), stage = $('.stage', S), tag = $('.lvltag', S), rng = $('input', S), info = $('.units', S), card = $('.tarjeta', S), ET = $('.etqs', S);
  const mk = (n, a) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); ov.appendChild(e); return e };
  T.forEach((t, ti) => {
    const g = t.geometria, N = t.niveles.hasta - t.niveles.desde + 1, y = (j, u) => g.abajo[j] + (g.arriba[j] - g.abajo[j]) * u, n = g.x.length;
    const fila = u => g.x.map((x, j) => `${x},${y(j, u)}`), poly = (u0, u1) => 'M' + [...fila(u0), ...fila(u1).reverse()].join(' L') + 'Z';
    Object.assign(t, { N, y, n, pisos: [], idx: ti, nombreNivel: l => (t.nombres || {})[l] || ('Nivel ' + l), seg: l => (t.segmentos || []).find(s => l >= s.desde && l <= s.hasta) });
    if (t.sombra) mk('path', { class: 'sombra', d: typeof t.sombra === 'string' ? t.sombra : poly(0, 1) });
    for (let k = 0; k < N; k++) { const l = t.niveles.desde + k, s = t.seg(l);
      const p = mk('path', { class: 'piso' + (s && s.sin_venta ? ' sinventa' : ''), d: poly(k / N, (k + 1) / N), style: `--c:${col(t.color)}` });
      p.dataset.t = ti; p.dataset.l = l; const tt = document.createElementNS(NS, 'title'); tt.textContent = t.nombre + ' · ' + t.nombreNivel(l); p.appendChild(tt); t.pisos.push(p) }
    // segmentos (precios por rango de niveles): divisiones y etiquetas
    const SG = t.segmentos || []; if (!SG.length) return;
    const xr = Math.max(...g.x), jr = g.x.indexOf(xr), top = y(jr, 1), bot = y(jr, 0), conEtq = SG.filter(s => s.etiqueta !== false).reverse();
    SG.forEach(s => { const u0 = (s.desde - t.niveles.desde) / N, u1 = (s.hasta - t.niveles.desde + 1) / N, um = (u0 + u1) / 2;
      if (s.desde > t.niveles.desde) mk('path', { class: 'div', d: 'M' + fila(u0).join(' L'), style: `--c:${col(t.color)}` });
      const add = (cls, x, yy, html) => { const d = document.createElement('button'); d.type = 'button'; d.className = 'etq ' + cls; d.style.cssText = `left:${x}%;top:${yy}%;--c:${col(t.color)}`; d.innerHTML = html; d.dataset.s = s.desde;
        d.onclick = () => { torre(ti); nivel(s.sin_venta ? s.desde : Math.round((s.desde + s.hasta) / 2), true) }; ET.appendChild(d) };
      const ys = y(jr, um), j = conEtq.indexOf(s);
      if (j >= 0) { const yl = conEtq.length > 1 ? top + 40 + (bot - top - 80) * j / (conEtq.length - 1) : ys;
        mk('path', { class: 'guia', d: `M${xr + 2},${ys} L${xr + 10},${ys} L${xr + 18},${yl} L${xr + 22},${yl}` });
        add('esc', (xr + 24) / W * 100, yl / H * 100, `<b>${esc(s.titulo)}</b><small>${esc(s.detalle || '')}</small>`) }
      if (s.movil !== false) { const xm = (g.x[0] + g.x[1]) / 2; add('mov', xm / W * 100, (g.abajo[0] + (g.arriba[0] - g.abajo[0]) * um) / H * 100, `<b>${esc(s.titulo_movil || s.titulo)}</b>${s.detalle_movil !== '' ? `<small>${esc(s.detalle_movil || s.detalle || '')}</small>` : ''}`) } });
  });
  // pines sobre la imagen
  const pines = [...T.filter(t => t.pin).map(t => ({ ...t.pin, titulo: t.nombre, detalle: t.estado, color: t.color, torre: t.idx, tarjeta: t.tarjeta })), ...(c.pins || [])];
  pines.forEach(p => { const d = document.createElement('button'); d.type = 'button'; d.className = 'pin liq'; d.style.cssText = `left:${p.x}%;top:${p.y}%;--c:${col(p.color)}`; if (p.movil === false) d.classList.add('solo-esc');
    d.innerHTML = `<span class="dot"></span>${esc(p.titulo)} <small>${esc(p.detalle || '')}</small>`;
    d.onclick = () => { if (p.torre != null) { torre(p.torre); nivel(T[p.torre].inicio || T[p.torre].niveles.desde, !!p.zoom) } if (p.tarjeta) tarjeta(p, p.tarjeta) }; stage.appendChild(d) });
  function tarjeta(p, t) { $('.kicker', card).textContent = t.kicker || p.detalle || ''; $('.kicker', card).style.color = col(p.color); $('h3', card).textContent = t.titulo || p.titulo; $('.tx', card).textContent = t.texto || '';
    $('.bt', card).innerHTML = (t.botones || []).map(boton).join(''); card.hidden = false }
  $('.x', card).onclick = () => card.hidden = true;
  let TW = 0;
  function torre(i) { TW = i; const t = T[i]; S.style.setProperty('--c', col(t.color)); $$('.tw button', S).forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === i));
    rng.min = t.niveles.desde; rng.max = t.niveles.hasta; $('.lo', S).textContent = t.nombreNivel(t.niveles.desde).replace('Nivel ', ''); $('.hi', S).textContent = t.nombreNivel(t.niveles.hasta).replace('Nivel ', '');
    $$('.piso', S).forEach(p => p.classList.remove('sel')); card.hidden = true }
  function nivel(l, zoom) { const t = T[TW], k = l - t.niveles.desde, s = t.seg(l), nm = t.nombreNivel(l);
    rng.value = l; $('.lab', S).textContent = (T.length > 1 ? t.nombre + ' · ' : '') + (s && s.sin_venta ? '' : 'nivel'); $('.num', S).textContent = s && s.sin_venta ? (s.corto || s.titulo) : nm.replace('Nivel ', '');
    t.pisos.forEach((p, i) => p.classList.toggle('sel', i === k || !!(s && s.sin_venta && t.seg(t.niveles.desde + i) === s)));
    $$('.etq', S).forEach(d => d.classList.toggle('on', !!s && +d.dataset.s === s.desde));
    const xl = Math.min(...t.geometria.x), jl = t.geometria.x.indexOf(xl);
    tag.textContent = s && s.sin_venta ? s.titulo : nm; tag.style.left = (xl - 6) / W * 100 + '%'; tag.style.top = t.y(jl, (k + .5) / t.N) / H * 100 + '%'; tag.style.transform = '';
    // si a la izquierda no cabe en pantalla (celular), la etiqueta pasa al lado derecho de la torre
    if (S.classList.contains('on') && tag.getBoundingClientRect().left < 8) { const xr = Math.max(...t.geometria.x), jr = t.geometria.x.indexOf(xr); tag.style.left = (xr + 6) / W * 100 + '%'; tag.style.top = t.y(jr, (k + .5) / t.N) / H * 100 + '%'; tag.style.transform = 'translate(0,-50%)' }
    const aqui = (t.unidades || []).filter(u => u.nivel === l), uh = u => `<a class="unit liq" href="${esc(MP + u.matterport)}" target="_blank" rel="noopener"><b>${esc(u.nombre)}</b><small>${u.m2 ? u.m2 + ' m² · ' : ''}${esc(u.texto || 'Recorrido 360° disponible')}</small><span class="go">Abrir ↗</span></a>`;
    let h = s ? `<div class="unit liq"><b>${esc(s.sin_venta ? s.titulo : nm + (s.titulo ? ' · ' + s.titulo : ''))}</b><small>${esc(s.texto || s.detalle || '')}</small></div>` : '';
    if (aqui.length) h += aqui.map(uh).join('');
    else if ((t.unidades || []).length && !s) { const near = t.unidades.slice().sort((a, b) => Math.abs(a.nivel - l) - Math.abs(b.nivel - l))[0];
      h += `<p class="sm tenue">Este nivel aún no tiene recorrido 360°. El más cercano es el del ${esc(t.nombreNivel(near.nivel).toLowerCase())}.</p>` + uh(near) }
    if (t.boton_info) h += `<a class="unit liq" href="${esc(t.boton_info[1])}"><b>${esc(t.boton_info[0])}</b><small>${esc(t.boton_info[2] || '')}</small><span class="go">Ver →</span></a>`;
    info.innerHTML = h;
    if (zoom && matchMedia('(min-width:821px)').matches) { const yy = t.y(0, (k + .5) / t.N) / H; stage.style.transform = `translateY(${(.5 - yy) * 55}%) scale(1.55)` } }
  ov.addEventListener('click', e => { const p = e.target.closest('.piso'); if (!p) return; if (+p.dataset.t !== TW) torre(+p.dataset.t); nivel(+p.dataset.l, true) });
  rng.addEventListener('input', () => nivel(+rng.value, false)); rng.addEventListener('change', () => nivel(+rng.value, true));
  $$('.tw button', S).forEach(b => b.onclick = () => { const i = +b.dataset.t; if (i === TW) return; torre(i); nivel(T[i].inicio || T[i].niveles.desde, false) });
  stage.addEventListener('dblclick', () => stage.style.transform = 'none');
  addEventListener('keydown', e => { if (e.key === 'Escape') { stage.style.transform = 'none'; card.hidden = true } });
  { const pk = $('.picker', S), tg = $('.pktog', S), set = m => { pk.classList.toggle('min', m); tg.textContent = m ? 'Ver panel' : 'Ocultar panel' }; set(innerWidth > 820 && c.panel_cerrado !== false); tg.onclick = () => set(!pk.classList.contains('min')) }
  $('.morehint', S).onclick = () => S.scrollTo({ top: innerHeight - 60, behavior: 'smooth' });
  const ini = c.inicio || {}; torre(ini.torre || 0); nivel(ini.nivel || T[ini.torre || 0].inicio || T[ini.torre || 0].niveles.desde, false);
  return { parallax: stage, entrar: () => requestAnimationFrame(() => nivel(+rng.value, false)) };
};

/* ---------- página con bloques (amenidades, entorno, tipologías, precios…) ---------- */
const BLOQUE = {
  encabezado: b => `<div class="head"${b.id ? ` id="${esc(b.id)}"` : ''}>${b.kicker ? `<p class="kicker">${esc(b.kicker)}</p>` : ''}${b.nivel === 2 ? `<h2>${esc(b.titulo)}</h2>` : `<h1>${esc(b.titulo)}</h1>`}${b.texto ? `<p>${esc(b.texto)}</p>` : ''}</div>`,
  cifras: b => `<div class="big">${b.items.map(([n, t]) => `<div><b>${esc(n)}</b><span>${esc(t)}</span></div>`).join('')}</div>`,
  video: b => `<figure class="film" data-v720="${esc(b.src || b.src_720)}" data-v1280="${esc(b.src_1280 || b.src || b.src_720)}" data-poster="${esc(b.poster || '')}"><video muted playsinline loop preload="none"></video><figcaption>${b.kicker ? `<p class="kicker">${esc(b.kicker)}</p>` : ''}<h2>${esc(b.titulo || '')}</h2></figcaption><button type="button" class="btn solid">${esc(b.boton || 'Ver video')}</button></figure>`,
  fachada: (b, k) => { let i = 0; const cols = b.columnas || [1, 1, 1], ar = b.proporcion || 1.1, g = b.separacion || 1.6;
    return `${b.titulo ? `<div class="head"><p class="kicker">${esc(b.kicker || '')}</p><h2>${esc(b.titulo)}</h2></div>` : ''}<div class="fac" role="list" data-gal="${k}" style="${b.marco ? `--marco:${b.marco};--marco-2:${b.marco_2 || b.marco};` : ''}${b.cristal ? `--cristal:${b.cristal}` : ''}"><div class="remate"></div>${b.patron.map(r =>
      `<div class="band" style="--g:${g};grid-template-columns:${cols.map(x => x + 'fr').join(' ')}">${[...r].map((ch, j) => { const st = `style="--ar:${(ar * cols[j] / cols[0]).toFixed(3)}"`;
        if (ch !== 'F' || i >= b.fotos.length) return `<div class="bay vid" ${st}><i class="gl"></i></div>`; const n = i++;
        return `<button type="button" class="bay" ${st} data-i="${n}" role="listitem" aria-label="Ver foto ${n + 1}">${img(b.fotos[n], { alt: b.alt || 'Fotografía', sizes: '(max-width:820px) 34vw, 360px' })}<i class="gl"></i></button>` }).join('')}</div>`).join('')}<div class="base"></div></div>` },
  amenidades: (b, k) => { const grupos = b.grupos || [...new Set(b.items.map(a => a.g).filter(Boolean))];
    return `<div class="filters" role="group" aria-label="Filtrar" data-am="${k}">${['Todas', ...grupos].map((g, i) => `<button type="button" aria-pressed="${!i}" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div><div class="agrid" data-am="${k}">${b.items.map((a, i) =>
      `<article class="am" data-g="${esc(a.g || '')}"><div class="ph">${a.img ? `${img(a.img, { alt: a.n, sizes: '(max-width:820px) 100vw, 400px', attrs: a.gal ? `data-i="${i}" style="cursor:zoom-in"` : '' })}<span class="tag">${esc(a.tag || '')}${a.gal && a.gal.length > 1 ? ' · ' + a.gal.length + ' fotos' : ''}</span>`
        : `<div class="pend"><span>${esc(a.n)}</span></div><span class="tag">${esc(a.pend || 'Foto pendiente')}</span>`}</div>
       <div class="bd">${a.g ? `<p class="kicker" style="font-size:10px">${esc(a.g)}</p>` : ''}<h3>${esc(a.n)}</h3><p>${esc(a.d || '')}</p>${(a.tours || []).length ? `<div class="lk">${a.tours.map(([t, id]) => `<a href="${esc(MP + id)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}</div>` : ''}</div></article>`).join('')}</div>` },
  destacado: b => feat(b, 'feat ancho'),
  dos_columnas: b => `<div class="split">${feat(b.grande, 'feat')}<div class="stack">${b.pila.map(x => feat(x, 'feat')).join('')}</div></div>`,
  mosaico: (b, k) => `<div class="bqg" data-gal="${k}">${b.fotos.map((f, i) => `<button type="button"${i === 0 && b.primera_ancha !== false ? ' class="w"' : ''} data-i="${i}">${img(f, { alt: (b.alts || [])[i] || '', sizes: i === 0 ? '(max-width:820px) 100vw, 90vw' : '(max-width:820px) 100vw, 30vw' })}</button>`).join('')}</div>`,
  tipologias: b => `<div class="types">${b.items.map(([m, t]) => `<div class="ty"><b>${esc(m)}</b><span>${esc(t)}</span></div>`).join('')}</div>`,
  precios: b => { const M = Math.max(...b.items.map(x => x[1])); return `<div class="prices">${b.items.map(([l, n]) => `<div class="pr"><b>${esc(l)}</b><div class="pb"><i style="width:${n / M * 100}%"></i></div><span>${n} ${esc(b.unidad || '')}</span></div>`).join('')}</div>` },
  botones: b => botones(b.items),
  nota: b => `<p class="nota">${esc(b.texto)}</p>`,
};
function feat(x, cls) { return `<div class="${cls}">${img(x.img, { alt: x.alt || x.titulo, sizes: cls.includes('ancho') ? '(max-width:820px) 100vw, 90vw' : '(max-width:820px) 100vw, 50vw' })}<div class="ov"></div><div class="tx">${x.kicker ? `<p class="kicker">${esc(x.kicker)}</p>` : ''}<h2>${esc(x.titulo || '')}</h2>${x.texto ? `<p>${esc(x.texto)}</p>` : ''}${botones(x.botones)}</div></div>` }
MOD.pagina = (S, c) => {
  S.classList.add('pagina');
  S.innerHTML = (c.fondo ? `<div class="fondoTorre" aria-hidden="true">${img(c.fondo, { sizes: '(max-width:820px) 480px, 70vw' })}</div>` : '') + `<div class="wrap">${c.bloques.map((b, k) => (BLOQUE[b.tipo] || (() => `<p class="nota">Bloque desconocido: ${esc(b.tipo)}</p>`))(b, k)).join('')}</div>`;
  c.bloques.forEach((b, k) => {
    if (b.tipo === 'fachada' || b.tipo === 'mosaico') $(`[data-gal="${k}"]`, S).addEventListener('click', e => { const t = e.target.closest('[data-i]'); if (t) openGal(b.fotos, b.galeria || b.titulo || '', +t.dataset.i) });
    if (b.tipo === 'amenidades') { const F = $(`.filters[data-am="${k}"]`, S), A = $(`.agrid[data-am="${k}"]`, S);
      F.onclick = e => { const x = e.target.closest('button'); if (!x) return; $$('button', F).forEach(y => y.setAttribute('aria-pressed', y === x)); $$('.am', A).forEach(a => a.hidden = x.dataset.g !== 'Todas' && a.dataset.g !== x.dataset.g) };
      A.onclick = e => { const i = e.target.closest('img[data-i]'); if (i) { const a = b.items[+i.dataset.i]; openGal(a.gal, a.n) } } } });
  // video: en computadora corre solo mientras se ve; en celular se descarga solo si lo tocan
  $$('.film', S).forEach(f => { const v = $('video', f); if (f.dataset.poster) v.poster = f.dataset.poster;
    const play = () => { if (!v.src) v.src = PRO ? f.dataset.v1280 : f.dataset.v720; f.classList.add('playing'); v.play().catch(() => f.classList.remove('playing')) };
    $('button', f).onclick = play;
    if (PRO && !REDUCE) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) play(); else if (v.src) v.pause() }), { threshold: .35 }).observe(f) });
  // la torre de fondo baja al ritmo del scroll
  const I = $('.fondoTorre img', S); if (I) { let q = 0; const mv = () => { q = 0; const m = S.scrollHeight - S.clientHeight, k = m > 0 ? S.scrollTop / m : 0, d = Math.max(0, I.offsetHeight - S.clientHeight); I.style.transform = `translate(-50%,${-d * k}px)` };
    S.addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(mv) }, { passive: true }); addEventListener('resize', mv); I.addEventListener('load', mv) }
  return {};
};

/* ---------- foto a pantalla completa ---------- */
MOD.foto = (S, c) => {
  S.innerHTML = `<div class="full">${img(c.img, { alt: c.alt || c.titulo, cls: 'on', attrs: c.enfoque ? `style="object-position:${esc(c.enfoque)}"` : '' })}</div><div class="shade"></div>
    <div class="caption">${c.kicker ? `<p class="kicker">${esc(c.kicker)}</p>` : ''}<h1>${esc(c.titulo || '')}</h1>${c.texto ? `<p>${esc(c.texto)}</p>` : ''}${botones(c.botones, ' style="margin-top:6px"')}</div>`;
  return { panear: $('.full img', S) };
};

/* ---------- recorrido por espacios (renders o fotos con puntos de interés) ---------- */
MOD.recorrido = (S, c) => {
  const E = c.espacios; let cur = E[0].k;
  S.innerHTML = `<div class="full">${E.map(e => img(e.img, { alt: e.alt || e.titulo, attrs: `data-r="${esc(e.k)}"` })).join('')}</div><div class="shade"></div><div class="full capa"></div>
    <div class="rooms seg" role="group" aria-label="Espacios">${E.map(e => `<button type="button" data-k="${esc(e.k)}">${esc(e.boton || e.titulo)}</button>`).join('')}</div>
    <div class="caption"><p class="kicker"></p><h1></h1><p class="tx"></p></div><div class="dock">${(c.botones || []).map(boton).join('')}</div>`;
  const capa = $('.capa', S);
  function set(k) { cur = k; const e = E.find(x => x.k === k); $$('.full img', S).forEach(i => { const on = i.dataset.r === k; i.classList.toggle('on', on); if (on && i.dataset.src) hydrate({ querySelectorAll: () => [i] }) });
    $$('.rooms button', S).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); $('.caption .kicker', S).textContent = e.kicker || ''; $('.caption h1', S).textContent = e.titulo; $('.caption .tx', S).textContent = e.texto || '';
    capa.innerHTML = ''; (e.puntos || []).forEach(([x, y, t, d]) => { const b = document.createElement('button'); b.className = 'hs'; b.type = 'button'; b.dataset.x = x; b.dataset.y = y; b.innerHTML = `<span class="ring"></span><span>${esc(t)}</span>`;
      b.onclick = ev => { ev.stopPropagation(); $$('.card', capa).forEach(q => q.remove()); const q = document.createElement('div'); q.className = 'card vidrio'; q.style.cssText = `right:16px;top:calc(var(--barra-alto) + 56px)`;
        q.innerHTML = `<button class="x" type="button" aria-label="Cerrar">×</button><h3>${esc(t)}</h3><p>${esc(d)}</p>${e.boton_punto ? boton(e.boton_punto) : ''}`; $('.x', q).onclick = () => q.remove(); capa.appendChild(q) }; capa.appendChild(b) });
    colocar() }
  function colocar() { const i = $('.full img.on', S); if (!i || !i.naturalWidth) { if (i) i.onload = colocar; return } const R = i.getBoundingClientRect(), ir = i.naturalWidth / i.naturalHeight, ar = R.width / R.height;
    const w = ar > ir ? R.width : R.height * ir, h = ar > ir ? R.width / ir : R.height, ox = (R.width - w) / 2, oy = (R.height - h) / 2, ct = $('.caption', S).getBoundingClientRect().top - R.top;
    $$('.hs', capa).forEach(b => { const x = ox + b.dataset.x / 100 * w, y = oy + b.dataset.y / 100 * h; b.style.left = x + 'px'; b.style.top = y + 'px'; b.hidden = x < 16 || x > R.width - 16 || y < 110 || y > ct - 10 }) }
  $('.rooms', S).onclick = e => { const b = e.target.closest('button'); if (b) set(b.dataset.k) };
  addEventListener('resize', colocar);
  return { entrar: () => set(cur) };
};

/* ---------- mapa: foto con puntos que parpadean y abren fotos ---------- */
MOD.mapa = (S, c) => {
  const V = c.vistas;
  S.innerHTML = V.map((v, i) => { const W = v.ancho || (IM[v.img] || {}).ancho || 2000, H = v.alto || (IM[v.img] || {}).alto || 1125;
    return `<div class="aview" data-v="${i}"${i ? ' hidden' : ''}><div class="bx" style="--ar:${W}/${H}">${img(v.img, { alt: v.alt || v.nombre || '', sizes: 'max(100vw,178vh)' })}
      ${(v.zonas || []).length ? `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${v.zonas.map(z => `<polygon class="zona" points="${esc(z)}"/>`).join('')}</svg>` : ''}
      ${(v.pins || []).map((p, j) => `<button type="button" class="pin liq" data-p="${j}" style="left:${p.x}%;top:${p.y}%"><span class="dot${p.color === 'secundario' ? ' sec' : ''}"></span>${esc(p.t)}${p.d ? ` <small>${esc(p.d)}</small>` : ''}${(p.fotos || []).length ? cam : ''}</button>`).join('')}</div></div>` }).join('')
    + `<div class="shade" style="pointer-events:none"></div><div class="caption">${c.kicker ? `<p class="kicker">${esc(c.kicker)}</p>` : ''}<h1>${esc(c.titulo || '')}</h1>${c.texto ? `<p>${esc(c.texto)}</p>` : ''}
      ${V.length > 1 ? `<div class="seg" role="group" aria-label="Vista">${V.map((v, i) => `<button type="button" aria-pressed="${!i}" data-v="${i}">${esc(v.nombre)}</button>`).join('')}</div>` : ''}</div>`;
  $$('.aview', S).forEach((a, i) => a.addEventListener('click', e => { const b = e.target.closest('.pin[data-p]'); if (!b) return; const p = V[i].pins[+b.dataset.p]; if ((p.fotos || []).length) openGal(p.fotos, p.galeria || p.t) }));
  const seg = $('.seg', S); if (seg) seg.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', seg).forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.aview', S).forEach(a => a.hidden = a.dataset.v !== b.dataset.v); hydrate(S) };
  return { entrar: () => { const a = $('.aview:not([hidden])', S); setTimeout(() => { a.scrollLeft = (a.scrollWidth - a.clientWidth) * (c.inicio_scroll ?? .5) }, 350) }, parallax2: S };
};

/* ---------- personalizador 360°: vistas equirectangulares + capas por opción ---------- */
MOD.personalizador = (S, c) => {
  const DIR = (c.carpeta || 'pn').replace(/\/$/, ''), CAT = c.categorias, VIS = c.vistas, ORDEN = c.orden || Object.keys(CAT);
  const AMB = c.ambientes || { dia: 'Día' }, DEF = Object.fromEntries(Object.entries(CAT).map(([k, v]) => [k, v.opciones[0].k]));
  const ST = { stop: c.inicio || Object.keys(VIS)[0], cat: c.categoria_inicio || Object.keys(CAT)[0], sel: { ...DEF }, panelMin: matchMedia('(max-width:900px)').matches, mood: 'dia' };
  const pz = c.puertas;
  S.innerHTML = `<div id="c3dCanvas"></div><div id="pnHS"></div><div class="c3d-load">Cargando…</div>
    <div class="c3d-top">${c.kicker ? `<p class="kicker">${esc(c.kicker)}</p>` : ''}<div class="seg sp" role="group" aria-label="Espacio"></div>${Object.keys(AMB).length > 1 ? '<div class="seg mood" role="group" aria-label="Hora del día"></div>' : ''}</div>
    <aside class="c3d-panel vidrio" aria-label="Opciones"><div class="phead"><p class="kicker">Personaliza</p><button class="btn ptog" type="button">Ocultar</button></div>
      <div class="cats" role="group" aria-label="Elemento"></div><div class="opts"></div><div class="prod"></div>
      ${c.plano ? img(c.plano, { cls: 'c3d-plan', alt: c.plano_alt || 'Plano', sizes: '380px' }) : ''}<div class="sumblk"><p class="kicker" style="margin-bottom:8px">Tu selección</p><div class="summary"></div></div>
      <div class="row acts"><button class="btn solid qall" type="button">Cotizar esta selección</button><button class="btn rst" type="button">Restablecer</button></div></aside>
    <div class="c3d-hint">${esc(c.ayuda || 'Arrastra para mirar alrededor · toca un punto para moverte')}</div>
    ${pz ? `<div id="c3dDoors" aria-hidden="true"><div class="dl"></div><div class="dr"></div><div class="dt">${pz.kicker ? `<p class="kicker">${esc(pz.kicker)}</p>` : ''}<h2>${esc(pz.titulo || '')}</h2><p>${esc(pz.texto || '')}</p></div></div>` : ''}`;
  const load = $('.c3d-load', S), suf = c.cotizar_sufijo ? ' ' + c.cotizar_sufijo : '';
  let C = { apply() { }, go() { }, goTo() { }, redraw() { }, active: false }, started = false, MF = null;
  const nombre = k => CAT[k].opciones.find(x => x.k === ST.sel[k]);
  function drawUI() {
    const sp = $('.sp', S); sp.innerHTML = ''; Object.entries(VIS).forEach(([k, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v.nombre; b.setAttribute('aria-pressed', k === ST.stop); b.onclick = () => C.go(k); sp.appendChild(b) });
    const md = $('.mood', S); if (md) { md.innerHTML = ''; Object.entries(AMB).forEach(([k, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.setAttribute('aria-pressed', k === ST.mood); b.onclick = () => { if (ST.mood === k) return; ST.mood = k; C.apply(); drawUI() }; md.appendChild(b) }) }
    const ct = $('.cats', S); ct.innerHTML = ''; Object.keys(CAT).forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.textContent = CAT[k].nombre; b.setAttribute('aria-pressed', k === ST.cat); b.onclick = () => { ST.cat = k; ST.panelMin = false; C.goTo(k); drawUI() }; ct.appendChild(b) });
    $('.c3d-panel', S).classList.toggle('min', ST.panelMin); $('.ptog', S).textContent = ST.panelMin ? 'Mostrar opciones' : 'Ocultar';
    const op = $('.opts', S); op.innerHTML = ''; CAT[ST.cat].opciones.forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', ST.sel[ST.cat] === o.k);
      b.innerHTML = `<div class="sw" style="background-image:url(${DIR}/sw-${ST.cat}-${o.k}.webp)"></div><span>${esc(o.n)}</span><small>${esc(o.s || '')}</small>`;
      b.onclick = () => { const pv = ST.sel[ST.cat]; if (pv === o.k) return; ST.sel[ST.cat] = o.k; C.apply(ST.cat, pv); drawUI() }; op.appendChild(b) });
    const o = nombre(ST.cat);
    $('.prod', S).innerHTML = `<p class="kicker" style="font-size:10px">${esc(CAT[ST.cat].nombre)}</p><h3>${esc(o.n)}</h3><p>${esc(o.s || '')}</p>${o.proveedor ? `<p class="sup">${esc(o.proveedor)}</p>` : ''}<div class="row"><button class="btn" type="button" data-lead="${esc(`Cotización: ${CAT[ST.cat].nombre} — ${o.n}${o.s ? ' (' + o.s + ')' : ''}${suf}.`)}">Cotizar esto</button></div>`;
    $('.summary', S).innerHTML = Object.keys(CAT).map(k => `<div><span class="tenue">${esc(CAT[k].nombre)}</span><span>${esc(nombre(k).n)}</span></div>`).join('');
    $('.qall', S).dataset.lead = `Cotización de mi selección${suf}:\n` + Object.keys(CAT).map(k => `· ${CAT[k].nombre}: ${nombre(k).n}`).join('\n') }
  $('.ptog', S).onclick = () => { ST.panelMin = !ST.panelMin; drawUI() };
  $('.rst', S).onclick = () => { ST.sel = { ...DEF }; C.apply(); drawUI() };
  // puertas de elevador: se abren cuando el departamento ya cargó (máx. 7 s)
  let doorTok = 0, ready = null;
  function puertas() { const D = $('#c3dDoors', S); if (!D) return; const t = ++doorTok, t0 = performance.now(); D.classList.remove('open'); D.classList.add('on');
    const abre = () => { if (t !== doorTok) return; setTimeout(() => { if (t !== doorTok) return; D.classList.add('open'); setTimeout(() => { if (t === doorTok) D.classList.remove('on') }, 1250) }, Math.max(0, 650 - (performance.now() - t0))) };
    const espera = () => { if (t !== doorTok) return; if (ready) Promise.race([ready, new Promise(r => setTimeout(r, 7000))]).then(abre, abre); else if (performance.now() - t0 > 7000) abre(); else setTimeout(espera, 60) }; espera() }
  const manifiesto = () => MF || (MF = fetch(`${DIR}/capas.json`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('capas.json'); return r.json() }));
  function tam(tams) { let mx = 4096, g2 = false; try { const cv = document.createElement('canvas'), g = (g2 = !!cv.getContext('webgl2')) ? cv.getContext('webgl2') : cv.getContext('webgl'); mx = g ? g.getParameter(g.MAX_TEXTURE_SIZE) : 2048; const x = g && g.getExtension('WEBGL_lose_context'); x && x.loseContext() } catch (e) { }
    const tope = (navigator.connection && navigator.connection.saveData) || mx < 4096 ? 2048 : (g2 && mx >= 8192 && matchMedia('(min-width:1100px) and (pointer:fine)').matches ? 6144 : 4096);
    const ok = tams.filter(z => z <= tope); return ok.length ? Math.max(...ok) : Math.min(...tams) }
  const PRB = {};
  const preB = u => PRB[u] || (PRB[u] = fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.blob() }).catch(e => { delete PRB[u]; throw e }));
  const urlB = (k, M, z) => `${DIR}/${k}${M}-${z}.webp`, urlL = (k, cat, o, M, z) => `${DIR}/${k}_${cat}_${o}${M}-${z}.webp`;
  async function init() {
    const host = $('#c3dCanvas', S), cv = document.createElement('canvas'); host.appendChild(cv);
    const OPT = { antialias: false, alpha: false }, GL2 = cv.getContext('webgl2', OPT), gl = GL2 || cv.getContext('webgl', OPT); if (!gl) throw new Error('sin webgl');
    const man = await manifiesto(), SZ = tam(man.tamanos), MIN = Math.min(...man.tamanos);
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'));
    // proyección equirectangular + un poco de nitidez
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 f;uniform vec2 a;uniform vec2 x_;const float P=3.14159265;void main(){vec3 d=normalize(vec3(v*f,-1.));float cp=cos(a.y),sp=sin(a.y),cy=cos(a.x),sy=sin(a.x);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);float u=atan(d.x,-d.z)/(2.*P)+.5;float w=.5-asin(clamp(d.y,-1.,1.))/P;vec2 st=vec2(u,w);vec3 c=texture2D(t,st).rgb;vec3 n=(texture2D(t,st+vec2(x_.x,0.)).rgb+texture2D(t,st-vec2(x_.x,0.)).rgb+texture2D(t,st+vec2(0.,x_.y)).rgb+texture2D(t,st-vec2(0.,x_.y)).rgb)*.25;gl_FragColor=vec4(c+(c-n)*.45,1.);}'));
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr);
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uF = gl.getUniformLocation(pr, 'f'), uA = gl.getUniformLocation(pr, 'a'); gl.uniform2f(gl.getUniformLocation(pr, 'x_'), 1 / SZ, 2 / SZ);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const comp = document.createElement('canvas'); comp.width = SZ; comp.height = SZ / 2; const cx = comp.getContext('2d');
    const got = new Set(), bmc = new Map(), blob = u => preB(u).then(b => { got.add(u); return b });
    const dec = b => window.createImageBitmap ? createImageBitmap(b) : new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(b) });
    // pocas imágenes decodificadas en memoria para no saturar el celular
    const im = u => { if (bmc.has(u)) { const p = bmc.get(u); bmc.delete(u); bmc.set(u, p); return p } const p = blob(u).then(dec); bmc.set(u, p);
      while (bmc.size > (SZ > 4096 ? 10 : 7)) { const [k0, p0] = bmc.entries().next().value; bmc.delete(k0); p0.then(b => b.close && b.close()).catch(() => { }) } return p };
    const sub = document.createElement('canvas'), sx = sub.getContext('2d');
    const FOV0 = () => innerHeight > innerWidth ? 96 : 75; let yaw = 0, pit = 0, fov = FOV0(), dirty = 3, job = 0, vy = 0, vp = 0;
    const capas = (m, k) => ((man.ambientes[m] || man.ambientes.dia)[k] || {});
    const Msuf = m => m === 'dia' ? '' : '_' + m;
    function render() { const w = cv.width, h = cv.height, t = Math.tan(fov * Math.PI / 360); gl.viewport(0, 0, w, h); gl.uniform2f(uF, t * w / h, t); gl.uniform2f(uA, yaw, pit); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    const place = [], HS = $('#pnHS', S);
    function hotspots() { const r = cv.getBoundingClientRect(), t = Math.tan(fov * Math.PI / 360), asp = r.width / r.height;
      place.forEach(({ el, u, v }) => { const lon = (u - .5) * 2 * Math.PI - yaw, lat = (.5 - v) * Math.PI, x = Math.cos(lat) * Math.sin(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon);
        const y2 = y * Math.cos(pit) - z * Math.sin(pit), z2 = y * Math.sin(pit) + z * Math.cos(pit), px = x / (z2 * t * asp), py = y2 / (z2 * t);
        const on = z2 > .15 && Math.abs(px) < 1 && Math.abs(py) < 1; el.style.display = on ? '' : 'none'; if (on) { el.style.left = (px * .5 + .5) * r.width + 'px'; el.style.top = (.5 - py * .5) * r.height + 'px' } }) }
    function drawHS(k) { HS.innerHTML = ''; place.length = 0; (VIS[k].puntos || []).forEach(h => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pnh' + (h.cat ? ' cat' : ''); b.innerHTML = `<span></span><b>${esc(h.t)}</b>`;
      b.onclick = () => { if (h.ir) go(h.ir); else { ST.cat = h.cat; ST.panelMin = false; drawUI() } }; HS.appendChild(b); place.push({ el: b, u: h.u, v: h.v }) }) }
    async function compose(k) { const my = ++job, m = ST.mood, M = Msuf(m), cp = capas(m, k);
      // vista previa ligera mientras llega la versión completa
      const z0 = SZ > MIN && !got.has(urlB(k, M, SZ)) ? MIN : SZ;
      for (const z of z0 === SZ ? [SZ] : [MIN, SZ]) {
        const list = [im(urlB(k, M, z))], ls = [];
        for (const cat of ORDEN) { const l = (cp[cat] || {})[ST.sel[cat]]; if (l) { ls.push(l); list.push(im(urlL(k, cat, ST.sel[cat], M, z))) } }
        const r = await Promise.all(list); if (my !== job) return;
        cx.drawImage(r[0], 0, 0, SZ, SZ / 2); r.slice(1).forEach((i, n) => { const l = ls[n]; cx.drawImage(i, l.x * SZ, l.y * SZ / 2, l.w * SZ, l.h * SZ / 2) });
        gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, comp); dirty = 2; load.hidden = true }
      prefetch(k) }
    // al cambiar una sola pieza solo se vuelve a pintar su rectángulo
    async function part(k, cat, prev) { const m = ST.mood, M = Msuf(m), cp = capas(m, k), Lc = cp[cat] || {}, rs = [Lc[prev], Lc[ST.sel[cat]]].filter(Boolean); if (!rs.length) return;
      const my = ++job, X = Math.max(0, Math.floor(Math.min(...rs.map(r => r.x)) * SZ)), Y = Math.max(0, Math.floor(Math.min(...rs.map(r => r.y)) * SZ / 2)),
        X1 = Math.min(SZ, Math.ceil(Math.max(...rs.map(r => r.x + r.w)) * SZ)), Y1 = Math.min(SZ / 2, Math.ceil(Math.max(...rs.map(r => r.y + r.h)) * SZ / 2)), w = X1 - X, h = Y1 - Y;
      const list = [im(urlB(k, M, SZ))], ls = [];
      for (const c2 of ORDEN) { const l = (cp[c2] || {})[ST.sel[c2]]; if (l && l.x * SZ < X1 && (l.x + l.w) * SZ > X && l.y * SZ / 2 < Y1 && (l.y + l.h) * SZ / 2 > Y) { ls.push(l); list.push(im(urlL(k, c2, ST.sel[c2], M, SZ))) } }
      const r = await Promise.all(list); if (my !== job) return;
      sub.width = w; sub.height = h; sx.drawImage(r[0], X, Y, w, h, 0, 0, w, h); r.slice(1).forEach((i, n) => { const l = ls[n]; sx.drawImage(i, l.x * SZ - X, l.y * SZ / 2 - Y, l.w * SZ, l.h * SZ / 2) });
      gl.bindTexture(gl.TEXTURE_2D, tx); gl.texSubImage2D(gl.TEXTURE_2D, 0, X, Y, gl.RGB, gl.UNSIGNED_BYTE, sub); cx.drawImage(sub, X, Y); dirty = 2 }
    // en ratos libres se descargan las demás opciones y vistas (solo bytes comprimidos)
    function prefetch(k) { const m = ST.mood, M = Msuf(m), cp = capas(m, k), q = [];
      Object.entries(cp).forEach(([cat, os]) => Object.entries(os).forEach(([o, l]) => { if (l) q.push(urlL(k, cat, o, M, SZ)) }));
      Object.keys(VIS).forEach(v => { if (v !== k) q.push(urlB(v, M, SZ)) });
      const next = () => { if (!q.length || ST.stop !== k || ST.mood !== m) return; blob(q.shift()).catch(() => { }).then(() => idle(next)) }; idle(next) }
    async function go(k) { ST.stop = k; load.hidden = false; load.textContent = 'Cargando la vista…'; drawUI(); drawHS(k); yaw = VIS[k].yaw || 0; pit = 0; fov = FOV0(); fxFade(); await compose(k); if (ST.stop !== k) return; load.hidden = true; dirty = 2 }
    function goTo(cat) { const cp = man.ambientes.dia; if ((cp[ST.stop] || {})[cat]) return; const dst = Object.keys(VIS).find(n => (cp[n] || {})[cat]); if (dst) go(dst) }
    let dn = null, pts = new Map(), pd = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); dn = [e.clientX, e.clientY]; vy = vp = 0 });
    cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) fov = Math.max(38, Math.min(105, fov * pd / d)); pd = d; dirty = 2; return }
      const k = fov / cv.clientHeight * Math.PI / 180, dx = (e.clientX - dn[0]) * k, dy = (e.clientY - dn[1]) * k; dn = [e.clientX, e.clientY]; yaw -= dx; pit = Math.max(-1.35, Math.min(1.35, pit + dy)); vy = -dx; vp = dy; dirty = 2 });
    const up = e => { pts.delete(e.pointerId); pd = 0 }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); fov = Math.max(38, Math.min(105, fov + e.deltaY * .04)); dirty = 2 }, { passive: false });
    function resize() { const q = Math.min(2, devicePixelRatio || 1); cv.width = (host.clientWidth || innerWidth) * q; cv.height = (host.clientHeight || innerHeight) * q; dirty = 2 } addEventListener('resize', resize); resize();
    function loop() { requestAnimationFrame(loop); if (!C.active) return;
      if (!pts.size && (Math.abs(vy) > 1e-4 || Math.abs(vp) > 1e-4)) { yaw += vy; pit = Math.max(-1.35, Math.min(1.35, pit + vp)); vy *= .92; vp *= .92; dirty = 2 }
      if (dirty <= 0) return; dirty--; render(); hotspots() }
    // fundido entre vistas (solo computadora)
    function fxFade() { if (!PRO || REDUCE) return; render(); const s = document.createElement('canvas'); s.width = cv.width; s.height = cv.height; s.getContext('2d').drawImage(cv, 0, 0); s.className = 'fx-fade'; host.appendChild(s);
      requestAnimationFrame(() => requestAnimationFrame(() => { s.style.opacity = 0 })); setTimeout(() => s.remove(), 1000) }
    Object.assign(C, { apply(cat, prev) { if (cat) part(ST.stop, cat, prev); else { fxFade(); compose(ST.stop) } }, go, goTo, redraw() { dirty = 3; resize() } });
    drawUI(); ready = go(ST.stop); requestAnimationFrame(loop) }
  return {
    entrar() { C.active = true; if (!started) { started = true; init().catch(() => { load.hidden = false; load.textContent = 'No se pudo cargar el recorrido. Revisa tu conexión y vuelve a abrir esta sección.' }) } else C.redraw(); puertas() },
    salir() { C.active = false },
    async precarga(paso) { const man = await manifiesto(), z = tam(man.tamanos), k = ST.stop;
      await paso(() => Promise.all(Object.entries(CAT).flatMap(([cat, v]) => v.opciones.map(o => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = `${DIR}/sw-${cat}-${o.k}.webp`; KEEP.push(i) })))));
      await paso(() => preB(urlB(k, '', Math.min(...man.tamanos)))); if (z > Math.min(...man.tamanos)) await paso(() => preB(urlB(k, '', z)));
      return async () => { for (const v of Object.keys(VIS)) if (v !== k) await paso(() => preB(urlB(v, '', z))) } }
  };
};

/* ================= arma las escenas ================= */
const SECS = P.secciones || [], INST = {}, main = $('#escenas'), menu = $('#menu');
SECS.forEach(c => {
  const S = document.createElement('section'); S.className = 'escena ' + c.tipo; S.id = c.id; S.setAttribute('aria-label', c.menu || c.titulo || c.id); main.appendChild(S);
  if (c.menu) menu.insertAdjacentHTML('beforeend', `<a href="#${esc(c.id)}"${c.destacado ? ' class="hot"' : ''}>${esc(c.menu)}</a>`);
  try { INST[c.id] = (MOD[c.tipo] || (() => { S.innerHTML = `<p style="padding:140px 24px">Módulo desconocido: ${esc(c.tipo)}</p>`; return {} }))(S, c) || {} }
  catch (e) { console.error(c.id, e); S.innerHTML = `<p style="padding:140px 24px">Error en la sección "${esc(c.id)}": ${esc(e.message)}</p>`; INST[c.id] = {} } });
$('#marca').href = '#' + (SECS[0] || {}).id;
if (P.titulo_pagina || P.nombre) document.title = P.titulo_pagina || P.nombre;

/* ---------- navegación: #seccion o #seccion/ancla ---------- */
let actual = null; const c_ = id => SECS.find(x => x.id === id);
function show() {
  const [h, ancla] = decodeURIComponent(location.hash.slice(1)).split('/'), s = SECS.find(x => x.id === h) ? h : SECS[0].id, S = document.getElementById(s);
  if (c_(s).tipo !== 'recorrido') hydrate(S);
  if (actual !== s) { if (actual && INST[actual].salir) INST[actual].salir(); $$('.escena').forEach(e => e.classList.toggle('on', e.id === s)); actual = s; if (INST[s].entrar) INST[s].entrar(); fx.entrar(s) }
  $$('a', menu).forEach(a => { if (a.getAttribute('href') === '#' + s) { a.setAttribute('aria-current', 'page'); $('#navCur').textContent = a.textContent } else a.removeAttribute('aria-current') });
  if (ancla) setTimeout(() => { const t = document.getElementById(ancla); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, 350);
}
const navB = $('#navBtn'), navOpen = o => { menu.classList.toggle('open', o); navB.setAttribute('aria-expanded', o) };
navB.onclick = e => { e.stopPropagation(); navOpen(!menu.classList.contains('open')) };
menu.addEventListener('click', () => navOpen(false));
document.addEventListener('click', e => { if (!menu.contains(e.target)) navOpen(false) });

/* ---------- efectos de computadora: barrido oscuro entre secciones, cifras que cuentan, movimiento con el cursor ---------- */
const fx = { entrar() { } };
if (PRO && !REDUCE) {
  document.documentElement.classList.add('fx-on');
  const wipe = document.createElement('div'); wipe.id = 'fxWipe'; document.body.appendChild(wipe); wipe.addEventListener('animationend', () => wipe.classList.remove('go'));
  const contadas = new Set();
  const cuenta = el => { const m = el.textContent.match(/^(\D*)([\d,]+)(.*)$/); if (!m) return; const fin = +m[2].replace(/,/g, ''), t0 = performance.now();
    (function tick(now) { const k = Math.min(1, (now - t0) / 1400), v = Math.round(fin * (1 - Math.pow(1 - k, 4))); el.textContent = m[1] + v.toLocaleString('en-US') + m[3]; if (k < 1) requestAnimationFrame(tick) })(t0) };
  let primero = true;
  fx.entrar = s => { if (!primero) wipe.classList.add('go'); primero = false; if (!contadas.has(s)) { contadas.add(s); $$(`#${CSS.escape(s)} .fact b, #${CSS.escape(s)} .big b`).forEach(cuenta) } };
  let pend = null; addEventListener('pointermove', e => { pend = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5] });
  (function frame() { requestAnimationFrame(frame); if (!pend) return; const [x, y] = pend; pend = null; const I = INST[actual] || {};
    if (I.parallax && !I.parallax.style.transform.includes('scale')) I.parallax.style.translate = `${x * 14}px ${y * 8}px`;
    if (I.panear) I.panear.style.objectPosition = `${(x + .5) * 100}% 50%` })();
}

/* ---------- precarga: mientras ves una sección, las demás se descargan en segundo plano ---------- */
async function precarga() {
  await new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }));
  await listas($('.escena.on') || document.body); await pausa();
  const paso = async f => { try { await f() } catch (e) { } await pausa() }, despues = [];
  for (const c of SECS) { const I = INST[c.id]; if (I.precarga) { const r = await I.precarga(paso).catch(() => null); if (r) despues.push(r) } }
  for (const c of SECS) { const S = document.getElementById(c.id); hydrate(S); await paso(() => listas(S)) }
  for (const f of despues) await f();
  // fotos grandes de las galerías
  const fotos = new Set(); const junta = o => { if (Array.isArray(o)) o.forEach(junta); else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => { if ((k === 'fotos' || k === 'gal') && Array.isArray(v)) v.forEach(f => fotos.add(f)); else junta(v) }) };
  junta(SECS); for (const f of fotos) await paso(() => preI(f));
}
addEventListener('hashchange', show);
show(); precarga();
})();
