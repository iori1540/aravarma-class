/* Aravarma class · pestaña LECTURAS
   Se instala sola: crea el botón «Lecturas» a la derecha de «Actividades extras»
   y el panel con sus dos lecturas. Usa las funciones de app.js (h, $, $$, speak, setScore, createBoard). */
(function () {
  'use strict';
  if (window.__lecturasListas) return;
  window.__lecturasListas = true;

  const IMG = 'images/lecturas/';
  const SVGS = ['jardin', 'sarten', 'vaso', 'taza', 'licuadora', 'fresa'];
  const src = n => IMG + n + (SVGS.includes(n) ? '.svg' : '.webp');
  const pic = (n, alt = '', cls = '') => h('img', { src: src(n), alt, class: cls, loading: 'lazy', decoding: 'async', draggable: 'false' });
  const IR = typeof ICON_REDO !== 'undefined' ? ICON_REDO : '';
  const IE = typeof ICON_ERASE !== 'undefined' ? ICON_ERASE : '';
  const norm = s => String(s).toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'ñ')
    .replace(/[¿?¡!.,;:«»"“”]/g, '').replace(/\s+/g, ' ').trim();
  const talk = () => {};
  const mulberry = a => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function shuffle(arr, keepOut) {
    const a = arr.slice();
    for (let t = 0; t < 20; t++) {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      if (!keepOut || a.some((v, i) => v !== arr[i])) break;
    }
    return a;
  }

  /* ---------- progreso (sin voz de felicitación) ---------- */
  const NEW_PG = [
    ['lecA', 'Luna: preguntas', 4], ['lecMapa', 'Mapa de Luna', 9], ['lecVoc', 'Vocabulario', 10], ['lecSopa', 'Sopa de Luna', 10], ['lecMsg', 'Mensaje', 4],
    ['recMapa', 'Mapa instructivo', 5], ['recA', 'Receta A', 4], ['recB', 'Receta B', 4], ['recC', 'Receta C', 4], ['recD', 'Receta D', 5],
  ];
  try {
    if (typeof PG !== 'undefined' && Array.isArray(PG)) NEW_PG.forEach(r => { if (!PG.some(p => p[0] === r[0])) PG.push(r); });
    if (typeof ACT_BOX !== 'undefined') NEW_PG.forEach(([id]) => { ACT_BOX[id] = '#lec-' + id; });
  } catch (e) { /* nada */ }
  function puntos(id, n) {
    if (typeof setScore !== 'function') return;
    let was = null;
    try { if (typeof state !== 'undefined') { was = state.sound; state.sound = false; } } catch (e) { was = null; }
    try { setScore(id, n); } catch (e) { /* nada */ }
    try { if (was !== null) state.sound = was; } catch (e) { /* nada */ }
  }

  /* ---------- barra Borrar / Rehacer (igual que el resto de la web) ---------- */
  function barra(api, ...extra) {
    let guardado = null;
    return h('div', { class: 'row-actions act-bar' }, ...extra,
      h('button', { class: 'btn pink', type: 'button', html: IE + '<span>Borrar</span>', onclick: () => { guardado = api.snap(); api.clear(); } }),
      h('button', { class: 'btn', type: 'button', html: IR + '<span>Rehacer</span>', onclick: () => {
        if (guardado) { const s = guardado; guardado = null; api.restore(s); } else api.restart();
      } }));
  }
  const fbox = () => h('p', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const say = (el, cls, txt) => { el.className = 'feedback ' + cls; el.textContent = txt; };
  const card = (...k) => h('div', { class: 'card' }, ...k);
  const actCard = (id, titulo, ayuda, ...k) => h('div', { class: 'card act', id: 'lec-' + id },
    h('div', { class: 'act-head' }, h('h4', null, titulo), ayuda ? h('p', null, ayuda) : null), ...k);

  /* ============================================================
     Contenido común: galería de imágenes que se pueden tocar
     ============================================================ */
  function galeria(items, cls = '') {
    return h('div', { class: 'lec-gal ' + cls }, ...items.map(([img, nombre, voz]) => h('button', {
      class: 'lec-item', type: 'button', 'aria-label': nombre,
      onclick: ev => { $$('.lec-item', ev.currentTarget.parentNode).forEach(b => b.classList.remove('on')); ev.currentTarget.classList.add('on'); talk(voz || nombre); },
    }, h('span', { class: 'lec-ph' }, pic(img, '')), h('b', null, nombre))));
  }
  const tabla = (cab, filas) => h('div', { class: 'scroll-x' }, h('table', { class: 't lec-t' },
    h('thead', null, h('tr', null, ...cab.map(c => h('th', null, c)))),
    h('tbody', null, ...filas.map(f => h('tr', { tabindex: '0', onclick: () => talk(f.join('. ')) }, ...f.map((c, i) => (i === 0 ? h('th', { scope: 'row' }, c) : h('td', null, c))))))));
  const lista = arr => h('ul', { class: 'lec-ul' }, ...arr.map(t => {
    const i = t.indexOf(': ');
    return h('li', null, i > 0 ? [h('b', null, t.slice(0, i + 1)), ' ' + t.slice(i + 2)] : t);
  }));

  /* ============================================================
     Juego de ordenar: sílabas que suben al panel / pasos de una receta
     ============================================================ */
  function ordenar(cfg) {
    // cfg.items: textos en el orden correcto · cfg.modo: 'sil' | 'paso' · cfg.alResolver(bool) · cfg.alCambiar()
    const n = cfg.items.length;
    let orden = shuffle(cfg.items.map((_, i) => i), true), puestos = [], marcas = null;
    const panel = h('div', { class: 'ord-panel ' + cfg.modo, 'aria-label': cfg.panel || 'Panel', role: 'group' });
    const pool = h('div', { class: 'ord-pool ' + cfg.modo, role: 'group', 'aria-label': 'Piezas' });
    const fb = fbox();

    function paint() {
      panel.replaceChildren();
      if (!puestos.length) panel.append(h('span', { class: 'ord-ph' }, cfg.vacio || 'Toca las piezas para subirlas aquí…'));
      puestos.forEach((id, k) => {
        const cls = 'ord-t ' + cfg.modo + (marcas ? (marcas[k] ? ' ok' : ' no') : '') + (cfg._nuevo === id ? ' up' : '');
        const b = h('button', { class: cls, type: 'button', 'aria-label': `${cfg.items[id]}. Toca para quitar`, onclick: () => quitar(id) },
          cfg.modo === 'paso' ? [h('span', { class: 'ord-n' }, String(k + 1)), h('span', null, cfg.items[id])] : cfg.items[id]);
        if (cfg.fin && cfg.fin[k] === false) b.classList.add('junta');
        panel.append(b);
      });
      pool.replaceChildren(...orden.filter(id => !puestos.includes(id)).map(id => h('button', {
        class: 'ord-t ' + cfg.modo + ' pool', type: 'button', onclick: () => poner(id),
      }, cfg.items[id])));
      cfg._nuevo = null;
      if (cfg.alCambiar) cfg.alCambiar();
    }
    function poner(id) { marcas = null; puestos.push(id); cfg._nuevo = id; fb.textContent = ''; paint(); if (puestos.length === n && cfg.auto) comprobar(); }
    function quitar(id) { marcas = null; puestos = puestos.filter(x => x !== id); fb.textContent = ''; paint(); }
    function comprobar() {
      if (puestos.length < n) { say(fb, 'hint', cfg.modo === 'sil' ? 'Usa todas las sílabas para formar el mensaje.' : 'Coloca todos los pasos en el panel.'); return 0; }
      marcas = puestos.map((id, k) => cfg.items[id] === cfg.items[k]);
      const bien = marcas.filter(Boolean).length, todo = bien === n;
      paint();
      if (todo) say(fb, 'ok', cfg.bien || '¡Muy bien!');
      else say(fb, 'no', cfg.modo === 'sil' ? 'Casi. Toca una sílaba del panel para quitarla y prueba otra vez.' : `Hay ${bien} de ${n} en su lugar. Toca un paso para quitarlo y ordénalo otra vez.`);
      if (cfg.alResolver) cfg.alResolver(todo, bien);
      return bien;
    }
    const api = {
      el: h('div', { class: 'ord' }, panel, pool, fb),
      comprobar, paint,
      snap: () => ({ p: puestos.slice() }),
      clear: () => { puestos = []; marcas = null; fb.textContent = ''; paint(); if (cfg.alResolver) cfg.alResolver(false, 0, true); },
      restore: s => { puestos = s.p.slice(); marcas = null; paint(); if (cfg.auto && puestos.length === n) comprobar(); },
      restart: () => { orden = shuffle(cfg.items.map((_, i) => i), true); puestos = []; marcas = null; fb.textContent = ''; paint(); if (cfg.alResolver) cfg.alResolver(false, 0, true); },
      resuelto: () => puestos.length === n && puestos.every((id, k) => cfg.items[id] === cfg.items[k]),
      fb,
    };
    paint();
    return api;
  }

  /* ============================================================
     LECTURA 1 · El viaje de Luna
     ============================================================ */
  const CUENTO = 'El viaje de Luna. Luna es una gatita curiosa que vive en una casa pequeña al borde del bosque. Un día, decidió explorar más allá del jardín. '
    + 'Caminó entre los árboles, escuchó el canto de los pájaros y descubrió un lago brillante. Allí hizo un nuevo amigo: un patito que había perdido a su familia. '
    + 'Luna lo acompañó de regreso y juntos encontraron su camino a casa. Desde ese día, se hicieron inseparables.';

  function momentos() {
    const M = [
      ['1', 'Antes de leer', ['Observar el título.', 'Activar conocimientos previos y formular hipótesis.']],
      ['2', 'Durante la lectura', ['Subrayar palabras clave y verificar predicciones.']],
      ['3', 'Después de leer', ['Resumir ideas centrales y opinar críticamente.']],
    ];
    return h('div', { class: 'lec-moms' }, ...M.map(([n, t, ls]) => h('button', {
      class: 'lec-mom', type: 'button',
      onclick: ev => { const b = ev.currentTarget; b.classList.toggle('on'); talk(t + '. ' + ls.join(' ')); },
    }, h('span', { class: 'lec-num' }, n), h('b', null, t), ...ls.map(l => h('span', { class: 'lec-mom-t' }, l)))));
  }

  /* --- A. Lee, comprende y responde --- */
  const PREG = [
    ['¿Quién es la protagonista de la historia?', ['luna', 'gatita', 'gata'], 'Luna, una gatita curiosa.'],
    ['¿Dónde vive Luna?', ['casa', 'bosque'], 'En una casa pequeña al borde del bosque.'],
    ['¿Qué decidió hacer un día?', ['explor'], 'Decidió explorar más allá del jardín.'],
    ['¿A quién encontró en el lago?', ['patito', 'pato'], 'A un patito que había perdido a su familia.'],
  ];
  const PREG_IMG = ['gatita', 'casa', 'bosque', 'patito'];
  function tarjetaPreg(i, q, inp, mark, onOk) {
    const btn = h('button', { class: 'btn go sm lec-qgo', type: 'button', onclick: onOk }, 'Comprobar');
    let slot;
    const card = h('div', { class: 'msg-card lec-qc' },
      h('div', { class: 'msg-inner' },
        h('div', { class: 'msg-frame' }, h('div', { class: 'msg-win' }, h('span', { class: 'msg-q', 'aria-hidden': 'true' }, '?'), pic(PREG_IMG[i], '', 'msg-img'))),
        h('p', { class: 'lec-qctxt' }, h('b', null, (i + 1) + '. '), q),
        (slot = h('div', { class: 'lec-qcin' }))));
    Promise.resolve().then(() => slot.append(inp, mark, btn));
    return card;
  }
  function actLeer() {
    let vals = PREG.map(() => ''), res = PREG.map(() => null);
    const filas = PREG.map(([q], i) => {
      const inp = h('input', { type: 'text', class: 'qin lec-in', autocomplete: 'off', spellcheck: 'false', placeholder: 'Escribe tu respuesta', 'aria-label': `Respuesta ${i + 1}` });
      inp.addEventListener('input', () => { vals[i] = inp.value; res[i] = null; paint(); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); comprobar(); } });
      const mark = h('span', { class: 'lec-mk', 'aria-hidden': 'true' });
      const card = tarjetaPreg(i, q, inp, mark, () => {
        if (!vals[i].trim()) { say(fb, 'hint', 'Escribe tu respuesta y toca Comprobar.'); return; }
        const t = norm(vals[i]); res[i] = PREG[i][1].some(k => t.includes(k)); paint();
        puntos('lecA', res.filter(r => r === true).length);
        if (res.every(r => r === true)) say(fb, 'ok', '\u00a1Excelente! Entendiste muy bien el cuento.');
        else if (res[i]) say(fb, 'ok', '\u00a1Muy bien! Respuesta correcta.');
        else say(fb, 'no', 'Int\u00e9ntalo otra vez, lee el cuento.');
      });
      return { inp, mark, card, row: h('div', { class: 'lec-q' }, h('b', { class: 'lec-qn' }, `${i + 1}.`), h('div', { class: 'lec-qb' }, h('span', { class: 'lec-qt' }, q), h('span', { class: 'lec-qi' }, inp, mark))) };
    });
    const fb = fbox();
    function paint() {
      filas.forEach((f, i) => {
        if (f.inp.value !== vals[i]) f.inp.value = vals[i];
        f.row.classList.toggle('ok', res[i] === true); f.row.classList.toggle('no', res[i] === false); f.card.classList.toggle('ok', res[i] === true); f.card.classList.toggle('no', res[i] === false);
        f.mark.textContent = res[i] === true ? '✓' : res[i] === false ? '✕' : '';
      });
    }
    function comprobar() {
      if (vals.every(v => !v.trim())) { say(fb, 'hint', 'Escribe tus respuestas y toca Comprobar.'); return; }
      res = vals.map((v, i) => { if (!v.trim()) return null; const t = norm(v); return PREG[i][1].some(k => t.includes(k)); });
      paint();
      const bien = res.filter(r => r === true).length;
      puntos('lecA', bien);
      if (bien === PREG.length) say(fb, 'ok', '¡Excelente! Entendiste muy bien el cuento.');
      else if (res.some(r => r === false)) say(fb, 'no', 'Lee otra vez el cuento y corrige las respuestas marcadas.');
      else say(fb, 'hint', 'Te faltan respuestas por escribir.');
    }
    const api = {
      snap: () => vals.slice(), clear: () => { vals = PREG.map(() => ''); res = PREG.map(() => null); fb.textContent = ''; puntos('lecA', 0); paint(); },
      restore: s => { vals = s.slice(); res = PREG.map(() => null); paint(); }, restart() { this.clear(); },
    };
    const caja = actCard('lecA', 'A. Lee, comprende y responde', 'Lee el cuento y responde las preguntas con tus palabras.',
      h('div', { class: 'lec-lee' },
        h('div', { class: 'lec-story' },
          h('div', { class: 'lec-book' },
            h('div', { class: 'lec-bt' },
              h('h5', { class: 'lec-bh' }, 'EL VIAJE DE LUNA'),
              h('p', null, 'Luna es una gatita curiosa que vive en una casa pequeña al borde del bosque. Un día, decidió explorar más allá del jardín.'),
              h('p', null, 'Caminó entre los árboles, escuchó el canto de los pájaros y descubrió un lago brillante. Allí hizo un nuevo amigo: un patito que había perdido a su familia.'),
              h('p', null, 'Luna lo acompañó de regreso y juntos encontraron su camino a casa. Desde ese día, se hicieron inseparables.')),
            h('div', { class: 'lec-bs', 'aria-hidden': 'true' })),
        ),
        h('div', { class: 'lec-qs lec-qcards' }, ...filas.map(f => f.card))),
      fb, barra(api, h('button', { class: 'btn go', type: 'button', onclick: comprobar }, 'Comprobar')));
    paint();
    return caja;
  }

  /* --- B. Mapa conceptual con animaciones --- */
  const MAPA = [
    ['gatita', 'Luna es una gatita curiosa.'],
    ['casa', 'Vive en una casa pequeña al borde del bosque.'],
    ['bosque', 'Un día, decidió explorar más allá del jardín.'],
    ['arboles', 'Caminó entre los árboles.'],
    ['pajaros', 'Escuchó el canto de los pájaros.'],
    ['lago', 'Descubrió un lago brillante.'],
    ['patito', 'Allí hizo un nuevo amigo: un patito que había perdido a su familia.'],
    ['camino', 'Luna lo acompañó de regreso y juntos encontraron su camino a casa.'],
    ['amigos', 'Desde ese día, se hicieron inseparables.'],
  ];
  function actMapa() {
    let n = 0;
    const fb = fbox();
    const items = MAPA.map(([img, t], i) => {
      const dot = h('button', { class: 'lm-dot', type: 'button', 'aria-label': `Clip ${i + 1}`, onclick: () => tocar(i) }, String(i + 1));
      const cuerpo = h('div', { class: 'lm-card', onclick: () => { if (i < n) talk(t); } }, pic(img, '', 'lm-img'), h('p', null, h('b', null, `${i + 1}. `), t));
      return h('li', { class: 'lm-item ' + (i % 2 ? 'r' : 'l') }, h('div', { class: 'lm-box' }, cuerpo), dot);
    });
    const raiz = h('div', { class: 'lm-root' }, pic('gatita', '', 'lm-root-img'), h('b', null, 'El viaje de Luna'), h('span', null, 'Toca cada clip en orden'));
    const lista = h('ol', { class: 'lm-list' }, ...items);
    function paint() {
      items.forEach((el, i) => {
        el.classList.toggle('on', i < n); el.classList.toggle('seg', i + 1 < n);
        const d = $('.lm-dot', el); d.classList.toggle('next', i === n); d.classList.toggle('done', i < n);
        $('.lm-card', el).setAttribute('aria-hidden', String(i >= n));
      });
      raiz.classList.toggle('on', n > 0);
      puntos('lecMapa', n);
      if (n === 0) say(fb, 'hint', 'Toca el clip 1 para empezar.');
      else if (n === MAPA.length) say(fb, 'ok', '¡Mapa completo! Luna y el patito son amigos inseparables.');
      else say(fb, 'hint', `Muy bien. Ahora toca el clip ${n + 1}.`);
    }
    function tocar(i) {
      if (i < n) { talk(MAPA[i][1]); return; }
      if (i > n) {
        const d = $('.lm-dot', items[n]); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake');
        say(fb, 'no', `Sigue el orden del cuento: primero toca el clip ${n + 1}.`); return;
      }
      n++; paint(); talk(MAPA[i][1]);
      const el = items[i]; setTimeout(() => { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* nada */ } }, 120);
    }
    const api = { snap: () => n, clear: () => { n = 0; paint(); }, restore: s => { n = s; paint(); }, restart: () => { n = 0; paint(); } };
    const caja = actCard('lecMapa', 'B. Mapa conceptual: el viaje de Luna', 'Toca los clips en el orden del cuento y mira cómo aparece cada idea.',
      h('div', { class: 'lm' }, raiz, lista), fb,
      barra(api, h('button', { class: 'btn go', type: 'button', onclick: () => tocar(n < MAPA.length ? n : MAPA.length - 1) }, 'Mostrar siguiente')));
    paint();
    return caja;
  }

  /* --- Vocabulario + sopa de letras --- */
  const VOC = [
    ['gatita', 'la gatita'], ['casa', 'la casa'], ['bosque', 'el bosque'], ['arboles', 'los árboles'], ['pajaros', 'los pájaros'],
    ['lago', 'el lago'], ['patito', 'el patito'], ['camino', 'el camino'], ['amigos', 'el amigo'], ['patos', 'la familia'],
  ];
  const SOPA = [['GATITA', 'GATITA'], ['CASA', 'CASA'], ['BOSQUE', 'BOSQUE'], ['ARBOLES', 'ÁRBOLES'], ['PAJAROS', 'PÁJAROS'],
    ['LAGO', 'LAGO'], ['PATITO', 'PATITO'], ['CAMINO', 'CAMINO'], ['AMIGO', 'AMIGO'], ['FAMILIA', 'FAMILIA']];
  function armarSopa(filas, cols) {
    const dirs = [[0, 1], [1, 0], [1, 1]];
    const orden = SOPA.map(([w]) => w).sort((a, b) => b.length - a.length);
    for (let semilla = Math.floor(Math.random() * 900) + 1; ; semilla++) {
      const rnd = mulberry(semilla);
      const g = Array.from({ length: filas }, () => Array(cols).fill(''));
      let todo = true;
      for (const w of orden) {
        const L = [...w]; let ok = false;
        for (let t = 0; t < 500 && !ok; t++) {
          const [dr, dc] = dirs[Math.floor(rnd() * dirs.length)];
          const r = Math.floor(rnd() * filas), c = Math.floor(rnd() * cols);
          if (r + dr * (L.length - 1) >= filas || c + dc * (L.length - 1) >= cols) continue;
          if (L.some((ch, k) => g[r + dr * k][c + dc * k] && g[r + dr * k][c + dc * k] !== ch)) continue;
          L.forEach((ch, k) => { g[r + dr * k][c + dc * k] = ch; }); ok = true;
        }
        if (!ok) { todo = false; break; }
      }
      if (!todo) continue;
      const pool = 'ABCDEFGHIJLMNOPQRSTUVZ';
      for (let r = 0; r < filas; r++) for (let c = 0; c < cols; c++) if (!g[r][c]) g[r][c] = pool[Math.floor(rnd() * pool.length)];
      return g;
    }
  }
  const VOC10 = [
    ['gatita', 'Luna, la gatita', 'La protagonista del cuento.'],
    ['casa', 'Casa', 'El hogar peque\u00f1o donde viv\u00eda Luna.'],
    ['bosque', 'Bosque', 'Sendero entre \u00e1rboles por donde camin\u00f3 Luna.'],
    ['jardin', 'Jard\u00edn', 'Espacio con flores y cerca alrededor de la casa.'],
    ['arboles', '\u00c1rboles', 'Plantas altas con tronco y ramas.'],
    ['pajaros', 'P\u00e1jaros', 'Aves que cantaban alegremente en el bosque.'],
    ['lago', 'Lago', 'Agua tranquila y brillante que descubri\u00f3 Luna.'],
    ['patito', 'Patito', 'El nuevo amigo que Luna encontr\u00f3 en el lago.'],
    ['patos', 'Familia', 'Los seres queridos con los que volvi\u00f3 el patito.'],
    ['camino', 'Camino', 'El sendero de regreso que encontraron juntos a casa.'],
  ];
  function actVoc() {
    let on = VOC10.map(() => false);
    const fb = fbox();
    const li = [], dots = [];
    VOC10.forEach(([img, tit, txt], i) => {
      const dot = h('button', { class: 'lm-dot', type: 'button', 'aria-label': 'Descubrir ' + tit, onclick: e => { e.stopPropagation(); alternar(i); } }, String(i + 1));
      const cuerpo = h('div', { class: 'lm-card', onclick: () => alternar(i) }, pic(img, tit, 'lm-img'), h('b', { class: 'lm-tt' }, (i + 1) + '. ' + tit), h('p', null, txt));
      li.push(h('li', { class: 'lm-item ' + (i % 2 ? 'r' : 'l') }, h('div', { class: 'lm-box' }, cuerpo), dot));
      dots.push(dot);
    });
    const lista = h('ol', { class: 'lm-list lec-voc-g' }, ...li);
    function alternar(i) { on[i] = !on[i]; paint(); }
    function paint() {
      li.forEach((el, i) => { el.classList.toggle('on', on[i]); dots[i].classList.toggle('done', on[i]); });
      const n = on.filter(Boolean).length;
      puntos('lecVoc', n);
      if (n === VOC10.length) say(fb, 'ok', '\u00a1Conoces todas las palabras del cuento!'); else fb.textContent = '';
    }
    const api = {
      snap: () => on.slice(), clear: () => { on = VOC10.map(() => false); paint(); },
      restore: s => { on = s.slice(); paint(); }, restart() { this.clear(); },
    };
    paint();
    return actCard('lecVoc', 'C. Vocabulario del cuento', 'Toca cada tarjeta para descubrir la imagen y su significado.', lista, fb, barra(api));
  }
  function actSopa() {
    const ROWS = 12, COLS = 12;
    let G = armarSopa(ROWS, COLS), found = [], sel = [], anchor = null, drag = null;
    const soup = h('div', { class: 'soup lec-soup', style: `grid-template-columns:repeat(${COLS},1fr)`, role: 'group', 'aria-label': 'Sopa de letras' });
    let cells = [];
    function dibujar() {
      soup.replaceChildren(); cells = G.map((row, r) => row.map((ch, c) => {
        const b = h('button', { class: 'sc', type: 'button', 'data-r': r, 'data-c': c, 'aria-label': `${ch}, fila ${r + 1}, columna ${c + 1}`, tabindex: r === 0 && c === 0 ? '0' : '-1' }, ch);
        soup.append(b); return b;
      }));
    }
    const words = h('div', { class: 'words', 'aria-label': 'Palabras por encontrar' }, ...SOPA.map(([, lab], i) => h('span', { class: 'wd', 'data-i': i }, lab)));
    const fb = fbox();
    const line = (a, b) => {
      const dr = b[0] - a[0], dc = b[1] - a[1];
      if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) return [a];
      const k = Math.max(Math.abs(dr), Math.abs(dc)) + 1, sr = Math.sign(dr), sc = Math.sign(dc);
      return Array.from({ length: k }, (_, q) => [a[0] + sr * q, a[1] + sc * q]);
    };
    function paint() {
      cells.flat().forEach(el => { el.className = 'sc'; });
      found.forEach(f => f.cells.forEach(([r, c]) => cells[r][c].classList.add('f' + (f.wi % 6))));
      sel.forEach(([r, c]) => cells[r][c].classList.add('sel'));
      $$('.wd', words).forEach(w => w.classList.toggle('done', found.some(f => f.wi === +w.dataset.i)));
      puntos('lecSopa', found.length);
    }
    function fin(cs) {
      const s = cs.map(([r, c]) => G[r][c]).join(''), rev = [...s].reverse().join('');
      const wi = SOPA.findIndex(([w], i) => !found.some(f => f.wi === i) && (w === s || w === rev));
      if (wi >= 0) { found.push({ wi, cells: cs }); say(fb, 'ok', found.length === SOPA.length ? '¡Encontraste todas las palabras del cuento!' : `¡Muy bien! «${SOPA[wi][1]}».`); }
      else say(fb, 'no', 'Esa no es una de las palabras. Inténtalo otra vez.');
    }
    function tap(p) {
      if (anchor) {
        const same = anchor[0] === p[0] && anchor[1] === p[1], cs = same ? [] : line(anchor, p);
        anchor = null; sel = []; if (cs.length > 1) fin(cs); paint(); return;
      }
      anchor = p; sel = [p]; paint();
    }
    const cellOf = el => { const c = el && el.closest && el.closest('.sc'); return c ? [+c.dataset.r, +c.dataset.c] : null; };
    soup.addEventListener('pointerdown', e => {
      const p = cellOf(e.target); if (!p) return; e.preventDefault();
      if (anchor) { tap(p); return; }
      drag = { start: p, moved: false }; sel = [p]; paint();
      try { soup.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
    });
    soup.addEventListener('pointermove', e => {
      if (!drag) return; const p = cellOf(document.elementFromPoint(e.clientX, e.clientY)); if (!p) return;
      sel = line(drag.start, p); if (sel.length > 1) drag.moved = true; paint();
    });
    soup.addEventListener('pointerup', () => {
      if (!drag) return; const d = drag; drag = null;
      if (!d.moved) { anchor = d.start; sel = [d.start]; paint(); return; }
      const cs = sel; sel = []; fin(cs); paint();
    });
    soup.addEventListener('pointercancel', () => { drag = null; sel = []; paint(); });
    soup.addEventListener('click', e => { if (e.detail !== 0) return; const p = cellOf(e.target); if (p) tap(p); });
    const api = {
      snap: () => found.slice(), clear: () => { found = []; sel = []; anchor = null; fb.textContent = ''; paint(); },
      restore: s => { found = s.slice(); paint(); },
      restart: () => { G = armarSopa(ROWS, COLS); found = []; sel = []; anchor = null; fb.textContent = ''; dibujar(); paint(); },
    };
    dibujar(); paint();
    return actCard('lecSopa', 'D. Sopa de letras', 'Las palabras del cuento est\u00e1n escondidas. Búscalas en la sopa: toca la primera letra y la última, o arrastra el dedo. Las letras se encienden.',
      
      h('h5', { class: 'lec-h5' }, 'Busca estas palabras'),
      h('div', { class: 'soup-wrap' }, words, soup, fb), barra(api));
  }

  /* --- C. Un mensaje por descubrir --- */
  const MSG = [
    ['amigos', ['El', 'via', 'je', 'de', 'Lu', 'na'], 'El viaje de Luna'],
    ['gatita', ['Lu', 'na', 'es', 'una', 'ga', 'ti', 'ta', 'cu', 'rio', 'sa'], 'Luna es una gatita curiosa'],
    ['casa', ['vi', 've', 'en', 'una', 'ca', 'sa', 'pe', 'que', 'ña', 'al', 'bor', 'de', 'del', 'bos', 'que'], 'vive en una casa pequeña al borde del bosque'],
    ['lago', ['Es', 'cu', 'chó', 'el', 'can', 'to', 'de', 'los', 'pá', 'ja', 'ros', 'y', 'des', 'cu', 'brió', 'un', 'la', 'go', 'bri', 'llan', 'te'], 'Escuchó el canto de los pájaros y descubrió un lago brillante'],
  ];
  function finPal(sil, txt) {
    const fin = []; let i = 0;
    String(txt).trim().split(/\s+/).forEach(w => {
      let n = 0;
      while (n < w.length && i < sil.length) { n += sil[i].length; fin[i] = false; i++; }
      if (i > 0) fin[i - 1] = true;
    });

    return fin;
  }
  function actMensaje() {
    let k = 0; const hecho = MSG.map(() => false);
    const juegos = MSG.map(([, sil], i) => ordenar({
      items: sil, fin: finPal(sil, MSG[i][2]), modo: 'sil', auto: true, panel: 'Panel del mensaje', vacio: 'Toca las sílabas para que suban aquí…', bien: '¡Mensaje descubierto!',
      alResolver: (ok, _b, reinicio) => { hecho[i] = ok; if (reinicio || ok) { puntos('lecMsg', hecho.filter(Boolean).length); } pintar(); },
    }));
    const ventana = h('div', { class: 'msg-win' });
    const frase = h('p', { class: 'msg-frase' });
    const cuerpo = h('div', { class: 'msg-body' });
    const puntitos = h('div', { class: 'dots msg-dots' }, ...MSG.map((_, i) => h('button', { class: 'msg-dot', type: 'button', 'aria-label': `Mensaje ${i + 1}`, onclick: () => ir(i) })));
    const prev = h('button', { class: 'btn sm', type: 'button', onclick: () => ir(k - 1) }, '‹ Anterior');
    const next = h('button', { class: 'btn sm', type: 'button', onclick: () => ir(k + 1) }, 'Siguiente ›');
    function pintar() {
      const j = juegos[k], [img, , txt] = MSG[k];
      ventana.replaceChildren(hecho[k] ? pic(img, txt, 'msg-img show') : h('span', { class: 'msg-q' }, '?'));
      ventana.classList.toggle('open', hecho[k]);
      frase.textContent = hecho[k] ? txt.charAt(0).toUpperCase() + txt.slice(1) + '.' : 'Forma el mensaje con las sílabas para ver la imagen.';
      frase.classList.toggle('ok', hecho[k]);
      cuerpo.replaceChildren(j.el);
      $$('.msg-dot', puntitos).forEach((d, i) => { d.classList.toggle('on', i === k); d.classList.toggle('ok', hecho[i]); });
      prev.disabled = k === 0; next.disabled = k === MSG.length - 1;
    }
    function ir(i) { if (i < 0 || i >= MSG.length) return; k = i; pintar(); }
    const api = {
      snap: () => juegos[k].snap(), clear: () => juegos[k].clear(), restore: s => juegos[k].restore(s), restart: () => juegos[k].restart(),
    };
    const caja = actCard('lecMsg', 'E. Un mensaje por descubrir', 'Toca las sílabas en orden: suben al panel. Si te equivocas, toca una sílaba del panel para quitarla.',
      h('div', { class: 'msg-card' }, h('div', { class: 'msg-inner' }, h('div', { class: 'msg-frame' }, ventana), frase, cuerpo,
        h('div', { class: 'row-actions' }, prev, puntitos, next))),
      barra(api, h('button', { class: 'btn go', type: 'button', onclick: () => juegos[k].comprobar() }, 'Comprobar')));
    pintar();
    caja._reset = () => { MSG.forEach((_, i) => { hecho[i] = false; juegos[i].restart(); }); puntos('lecMsg', 0); pintar(); };
    return caja;
  }

  function lectura1() {
    const root = h('section', { class: 'lec-sec', id: 'lec-1' });
    root.append(
      card(h('h3', null, 'Lectura 1 · El viaje de Luna'),
        h('h4', null, 'Objetivo general'),
        h('p', null, 'Desarrollar las habilidades de comprensión lectora y auditiva mediante textos y audios adaptados al nivel básico de español, fortaleciendo la adquisición de vocabulario, la comprensión de información y la producción escrita.'),
        h('h4', null, 'Objetivos específicos'),
        h('ol', { class: 'goals' }, ...[
          'Identificar el tema y las ideas principales de textos breves.',
          'Reconocer información específica: nombres, lugares, fechas, actividades y características.',
          'Comprender instrucciones, diálogos y mensajes orales sencillos.',
          'Identificar palabras y expresiones de uso cotidiano en diferentes contextos.',
          'Responder preguntas relacionadas con textos escritos y escuchados.',
          'Organizar información para redactar oraciones y pequeños párrafos.',
          'Expresar información personal y describir situaciones cotidianas mediante la escritura.',
        ].map(t => h('li', null, t)))),
      card(h('h3', null, '¿Qué debemos tener en cuenta antes de leer?'),
        h('h4', null, 'Los tres momentos de la lectura'), h('p', { class: 'muted' }, 'Toca cada tarjeta para marcarla y escucharla.'), momentos(),
        h('h4', null, 'Los tres niveles de comprensión'),
        tabla(['Nivel', '¿Qué busca el lector?', 'Pregunta guía'], [
          ['Literal', 'Datos explícitos en el texto', '¿Qué dice exactamente?'],
          ['Inferencial', 'Ideas ocultas entre líneas', '¿Qué quiere decir el autor?'],
          ['Crítico', 'Valoración y postura propia', '¿Qué opino sobre el mensaje?'],
        ])),
      h('h3', { class: 'act-h' }, 'Actividades'),
      actLeer(), actMapa(), actVoc(), actSopa(), actMensaje());
    return root;
  }

  /* ============================================================
     LECTURA 2 · Texto instructivo: las recetas
     ============================================================ */
  const UTENSILIOS = [
    ['cuchara', 'la cuchara'], ['cuchillo', 'el cuchillo'], ['tenedor', 'el tenedor'], ['tazon', 'el tazón'], ['plato', 'el plato'], ['olla', 'la olla'],
    ['sarten', 'la sartén'], ['tabla', 'la tabla de cortar'], ['vaso', 'el vaso'], ['taza', 'la taza'], ['licuadora', 'la licuadora'],
  ];
  /* lec-utensilios-tarjetas */
  function utensilios() {
    let on = UTENSILIOS.map(() => false);
    const tiles = UTENSILIOS.map(([img, nombre], i) => h('button', { class: 'lec-ut', type: 'button', 'aria-label': 'Descubrir utensilio ' + (i + 1), onclick: () => { on[i] = !on[i]; paint(); } },
      h('span', { class: 'lec-ut-n' }, String(i + 1)),
      h('span', { class: 'lec-ut-q' }, '?'),
      h('span', { class: 'lec-ut-c' }, h('span', { class: 'lec-ut-ph' }, pic(img, nombre)), h('b', null, nombre))));
    const grid = h('div', { class: 'lec-ut-grid' }, ...tiles);
    const fb = fbox();
    function paint() {
      tiles.forEach((t, i) => t.classList.toggle('on', on[i]));
      const n = on.filter(Boolean).length;
      if (n === UTENSILIOS.length) say(fb, 'ok', '\u00a1Descubriste todos los utensilios!'); else fb.textContent = '';
    }
    const api = { snap: () => on.slice(), clear: () => { on = UTENSILIOS.map(() => false); paint(); }, restore: s => { on = s.slice(); paint(); }, restart() { this.clear(); } };
    return h('div', { class: 'lec-ut-wrap' }, grid, fb, barra(api));
  }
  const PASOS = [
    'Primero, lava todas las frutas.',
    'Después, pela el plátano y la naranja.',
    'Luego, corta la manzana, el plátano, las fresas y la naranja en trozos pequeños.',
    'A continuación, coloca todas las frutas en un recipiente.',
    'Agrega el yogur natural y mezcla los ingredientes.',
    'Finalmente, sirve la ensalada en un plato o recipiente pequeño.',
  ];
  const TEXTO_RECETA = 'Ensalada de frutas. Ingredientes: una manzana, un plátano, cinco fresas, una naranja, un yogur natural. Utensilios: un cuchillo, una tabla de cortar, un recipiente, una cuchara. Preparación. ' + PASOS.join(' ');

  /* lec-recetario-imagen */
  function recetarioImg() {
    const KEY = 'aravarma-recetario-img';
    let datos = {};
    try { datos = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { datos = {}; }
    const guarda = () => { try { localStorage.setItem(KEY, JSON.stringify(datos)); } catch (e) {} };
    const campos = [];
    const campo = (k, tag, cls, ph) => {
      const el = h(tag, Object.assign({ class: 'rci ' + cls, 'aria-label': ph, spellcheck: 'false' }, tag === 'input' ? { type: 'text' } : {}));
      el.value = datos[k] || '';
      el.addEventListener('input', () => { datos[k] = el.value; guarda(); });
      campos.push(el); return el;
    };
    const hoja = h('div', { class: 'rci-hoja' },
      pic('recetario', 'Recetario para escribir', 'rci-img'),
      campo('t', 'input', 'rci-t', 'Nombre de la receta'),
      campo('u', 'textarea', 'rci-u', 'Utensilios'),
      campo('i', 'textarea', 'rci-i', 'Ingredientes'),
      campo('p', 'textarea', 'rci-p', 'Preparación'),
      campo('ti', 'input', 'rci-ti', 'Tiempo'),
      campo('po', 'input', 'rci-po', 'Porciones'),
      campo('n', 'textarea', 'rci-n', 'Notas'));
    const panel = h('div', { class: 'rci-panel', hidden: true }, hoja,
      h('div', { class: 'row-actions' }, h('button', { class: 'btn sm', type: 'button', onclick: () => { datos = {}; guarda(); campos.forEach(el => { el.value = ''; }); } }, 'Borrar todo')));
    const btn = h('button', { class: 'rcw-btn', type: 'button', 'aria-expanded': 'false' }, h('span', { class: 'rcw-ic' }, '\u{1F4D6}'), h('b', null, 'Recetario'), h('span', { class: 'rcw-fl' }, '\u25BC'));
    btn.addEventListener('click', () => {
      const abre = panel.hidden; panel.hidden = !abre;
      btn.setAttribute('aria-expanded', String(abre)); btn.classList.toggle('abierto', abre);
    });
    return h('div', { class: 'rcw' }, btn, panel);
  }

  function recetaCard() {
    const ing = [['manzana', '1 manzana'], ['platano', '1 plátano'], ['fresa', '5 fresas'], ['naranja', '1 naranja'], ['yogur', '1 yogur natural']];
    const ute = [['cuchillo', 'Un cuchillo'], ['tabla', 'Una tabla de cortar'], ['recipiente', 'Un recipiente'], ['cuchara', 'Una cuchara']];
    const fila = ([i, t]) => h('li', { onclick: () => talk(t) }, h('span', { class: 'rc-ph' }, pic(i, '')), h('span', null, t));
    return h('div', { class: 'rc' },
      h('div', { class: 'rc-top' }, h('div', { class: 'rc-rib' }, h('span', null, 'RECETA:'), h('b', null, 'Ensalada de frutas')), pic('ensalada', 'Ensalada de frutas', 'rc-main')),
      h('div', { class: 'rc-cols' },
        h('div', { class: 'rc-box' }, h('h5', null, 'Ingredientes'), h('ul', { class: 'rc-ul' }, ...ing.map(fila))),
        h('div', { class: 'rc-box' }, h('h5', null, 'Utensilios'), h('ul', { class: 'rc-ul' }, ...ute.map(fila)))),
      h('div', { class: 'rc-box wide' }, h('h5', null, 'Preparación'),
        h('ol', { class: 'rc-ol' }, ...PASOS.map(p => { const m = p.match(/^([A-ZÁÉÍÓÚa-záéíóú ]+,)\s*(.*)$/); return h('li', { onclick: () => talk(p) }, m ? [h('b', null, m[1]), ' ' + m[2]] : [p]); }))),
      h('div', { class: 'rc-foot' }, h('span', null, h('b', null, 'Tiempo: '), '15 minutos')),
      h('div', { class: 'row-actions' }, h('button', { class: 'btn sm', type: 'button', onclick: () => talk(TEXTO_RECETA) }, '🔊 Escuchar la receta')));
  }

  /* A. Selecciona la respuesta correcta */
  const OPC = [
    ['¿Qué preparación se presenta en el texto?', ['Una sopa.', 'Una ensalada de frutas.', 'Un pastel.'], 1],
    ['¿Cuántas fresas se necesitan?', ['Tres.', 'Cinco.', 'Siete.'], 1],
    ['¿Qué ingrediente se agrega al final de la preparación?', ['Yogur natural.', 'Harina.', 'Arroz.'], 0],
    ['¿Cuánto tiempo se necesita para preparar la receta?', ['10 minutos.', '15 minutos.', '30 minutos.'], 1],
  ];
  function actOpciones() {
    let sel = OPC.map(() => null);
    const fb = fbox(), lst = h('div', { class: 'lec-mc' });
    function paint() {
      lst.replaceChildren(...OPC.map(([q, ops, ok], i) => h('div', { class: 'lec-mcq' + (sel[i] === ok ? ' ok' : sel[i] != null ? ' no' : '') },
        h('p', { class: 'lec-mct' }, h('b', null, `${i + 1}. `), q),
        h('div', { class: 'lec-mco', role: 'radiogroup', 'aria-label': `Opciones de la pregunta ${i + 1}` }, ...ops.map((o, k) => h('button', {
          class: 'qopt' + (sel[i] === k ? (k === ok ? ' ok' : ' no') : ''), type: 'button', role: 'radio', 'aria-checked': String(sel[i] === k),
          onclick: () => { sel[i] = k; paint(); },
        }, `${'ABC'[k]}. ${o}`))))));
      const bien = sel.filter((s, i) => s === OPC[i][2]).length;
      puntos('recA', bien);
      if (sel.every(s => s != null)) say(fb, bien === OPC.length ? 'ok' : 'no', bien === OPC.length ? '¡Excelente! Todas son correctas.' : `Tienes ${bien} de ${OPC.length}. Cambia las respuestas marcadas en rojo.`);
      else fb.textContent = '';
    }
    const api = { snap: () => sel.slice(), clear: () => { sel = OPC.map(() => null); paint(); }, restore: s => { sel = s.slice(); paint(); }, restart() { this.clear(); } };
    const caja = actCard('recA', 'Actividad A. Selecciona la respuesta correcta', 'Lee la receta y toca la respuesta correcta.', lst, fb, barra(api));
    paint(); return caja;
  }

  /* B. Verdadero o falso */
  const VF = [['La receta lleva una manzana.', true], ['Primero se cortan todas las frutas.', false], ['Se utiliza un cuchillo.', true], ['Finalmente, se sirve la ensalada.', true]];
  function actVF() {
    let sel = VF.map(() => null); const fb = fbox(), lst = h('div', { class: 'lec-vf' });
    function paint() {
      lst.replaceChildren(...VF.map(([t, ok], i) => {
        const mk = (v, lab) => h('button', { class: 'vf-b' + (sel[i] === v ? (v === ok ? ' ok' : ' no') : ''), type: 'button', 'aria-pressed': String(sel[i] === v), onclick: () => { sel[i] = v; paint(); } }, lab);
        return h('div', { class: 'vf-row' + (sel[i] === ok ? ' ok' : sel[i] != null ? ' no' : '') }, h('span', { class: 'vf-t' }, h('b', null, `${i + 1}. `), t), h('span', { class: 'vf-bs' }, mk(true, 'Verdadero'), mk(false, 'Falso')));
      }));
      const bien = sel.filter((s, i) => s === VF[i][1]).length;
      puntos('recB', bien);
      if (sel.every(s => s != null)) say(fb, bien === VF.length ? 'ok' : 'no', bien === VF.length ? '¡Muy bien! Todo correcto.' : `Tienes ${bien} de ${VF.length}. Revisa las marcadas en rojo.`);
      else fb.textContent = '';
    }
    const api = { snap: () => sel.slice(), clear: () => { sel = VF.map(() => null); paint(); }, restore: s => { sel = s.slice(); paint(); }, restart() { this.clear(); } };
    const caja = actCard('recB', 'Actividad B. Verdadero o falso', 'Decide si cada oración es verdadera o falsa según la receta.', lst, fb, barra(api));
    paint(); return caja;
  }

  /* C. Completa las oraciones */
  const COMP = [['Primero, ', ' todas las frutas.', 'lava'], ['Después, ', ' el plátano y la naranja.', 'pela'], ['Luego, ', ' las frutas en trozos pequeños.', 'corta'], ['Finalmente, ', ' la ensalada.', 'sirve']];
  function actCompleta() {
    let vals = COMP.map(() => ''), res = COMP.map(() => null);
    const fb = fbox();
    const inps = COMP.map(([, , a], i) => {
      const inp = h('input', { type: 'text', class: 'qin lec-in', size: 8, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': `Palabra de la oración ${i + 1}` });
      inp.addEventListener('input', () => { vals[i] = inp.value; res[i] = null; paint(); });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); comprobar(); } });
      return inp;
    });
    const filas = COMP.map(([a, b], i) => h('div', { class: 'lec-cp' }, h('b', { class: 'lec-qn' }, `${i + 1}.`), h('span', null, a), inps[i], h('span', null, b)));
    const banco = h('div', { class: 'chips lec-banco', 'aria-label': 'Palabras para completar' }, ...shuffle(COMP.map(c => c[2])).map(w => h('button', {
      class: 'chip chip-btn', type: 'button', onclick: () => { const k = vals.findIndex(v => !v.trim()); if (k >= 0) { vals[k] = w; res[k] = null; paint(); } },
    }, w)));
    function paint() {
      inps.forEach((inp, i) => { if (inp.value !== vals[i]) inp.value = vals[i]; inp.classList.toggle('ok', res[i] === true); inp.classList.toggle('no', res[i] === false); });
    }
    function comprobar() {
      if (vals.every(v => !v.trim())) { say(fb, 'hint', 'Escribe las palabras o toca las de abajo.'); return; }
      res = vals.map((v, i) => (v.trim() ? norm(v) === COMP[i][2] : null)); paint();
      const bien = res.filter(r => r === true).length; puntos('recC', bien);
      if (bien === COMP.length) say(fb, 'ok', '¡Excelente! Completaste todas las oraciones.');
      else if (res.some(r => r === false)) say(fb, 'no', 'Mira los verbos de acción y corrige las palabras marcadas.');
      else say(fb, 'hint', 'Te faltan palabras por completar.');
    }
    const api = { snap: () => vals.slice(), clear: () => { vals = COMP.map(() => ''); res = COMP.map(() => null); fb.textContent = ''; puntos('recC', 0); paint(); }, restore: s => { vals = s.slice(); res = COMP.map(() => null); paint(); }, restart() { this.clear(); } };
    const caja = actCard('recC', 'Actividad C. Completa las oraciones', 'Escribe la palabra que falta. Puedes usar las palabras de abajo.',
      h('div', { class: 'lec-cps' }, ...filas), banco, fb, barra(api, h('button', { class: 'btn go', type: 'button', onclick: comprobar }, 'Comprobar')));
    paint(); return caja;
  }

  /* D. Ordena los pasos */
  const ORDEN = ['Lavar las frutas.', 'Cortar los ingredientes.', 'Colocar las frutas en un recipiente.', 'Agregar el yogur.', 'Servir la ensalada.'];
  function actOrdena() {
    const j = ordenar({
      items: ORDEN, modo: 'paso', panel: 'Pasos en orden', vacio: 'Toca los pasos en el orden de la receta…', bien: '¡Perfecto! Ordenaste bien la receta.',
      alResolver: (_ok, bien, reinicio) => { puntos('recD', reinicio ? 0 : bien); },
    });
    return actCard('recD', 'Actividad D. Ordena los pasos', 'Ordena las acciones de acuerdo con la receta: toca cada paso y sube al panel.',
      j.el, barra(j, h('button', { class: 'btn go', type: 'button', onclick: () => j.comprobar() }, 'Comprobar')));
  }

  /* Producción escrita: Mi receta */
  function miReceta() {
    const campos = {}; let guardado = null;
    const inp = (k, cls = '', ph = '') => { const e = h('input', { type: 'text', class: 'mr-in ' + cls, autocomplete: 'off', spellcheck: 'false', 'aria-label': ph || k, placeholder: ph }); campos[k] = e; return e; };
    const lines = (pref, n, ph) => Array.from({ length: n }, (_, i) => h('li', null, inp(`${pref}${i}`, '', ph)));
    const prep = ['Primero,', 'Después,', 'Luego,', 'A continuación,', 'Finalmente,'].map((t, i) => h('div', { class: 'mr-prep' }, h('span', null, t), inp('p' + i, 'grow'), h('span', null, '.')));
    const body = h('div', { class: 'mr' },
      h('div', { class: 'mr-title' }, h('b', null, 'MI RECETA:'), inp('titulo', 'grow', 'Nombre de tu receta')),
      h('div', { class: 'mr-frame' },
        h('div', { class: 'mr-cols' },
          h('div', { class: 'mr-box' }, h('h5', null, 'UTENSILIOS'), h('ul', null, ...lines('u', 4, 'Utensilio'))),
          h('div', { class: 'mr-box' }, h('h5', null, 'INGREDIENTES'), h('ul', null, ...lines('i', 7, 'Ingrediente')))),
        h('div', { class: 'mr-box' }, h('h5', null, 'PREPARACIÓN'), ...prep),
        h('div', { class: 'mr-two' }, h('div', { class: 'mr-pill' }, h('b', null, 'TIEMPO:'), inp('tiempo', 'grow')), h('div', { class: 'mr-pill' }, h('b', null, 'PORCIONES:'), inp('porciones', 'grow'))),
        h('div', { class: 'mr-pill' }, h('b', null, 'NOTAS:'), inp('notas', 'grow'))));
    const api = {
      snap: () => Object.fromEntries(Object.entries(campos).map(([k, e]) => [k, e.value])),
      clear: () => Object.values(campos).forEach(e => { e.value = ''; }),
      restore: s => Object.entries(s).forEach(([k, v]) => { campos[k].value = v; }),
      restart() { this.clear(); },
    };
    return actCard('recP', 'Producción escrita: escribe tu propia receta', 'Completa la ficha con tu receta. Usa las palabras de secuencia: primero, después, luego, a continuación y finalmente.', body, barra(api));
  }

  function evaluacion() {
    const cuerpo = h('div', { class: 'ev-body', id: 'ev-cuerpo' }, h('div', { class: 'ev-in' },
      h('p', null, 'Se tendrá en cuenta si el estudiante:'),
      tabla(['Criterio', 'Aprendizaje esperado'], [
        ['Comprensión lectora', 'Identifica las partes y la información de una receta.'],
        ['Comprensión auditiva', 'Reconoce ingredientes y acciones al escuchar instrucciones.'],
        ['Vocabulario', 'Identifica alimentos y utensilios de cocina.'],
        ['Gramática', 'Utiliza verbos en imperativo y construcciones con se.'],
        ['Secuenciación', 'Organiza correctamente los pasos de preparación.'],
        ['Producción escrita', 'Redacta una receta sencilla y comprensible.'],
      ])));
    const btn = h('button', { class: 'ev-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'ev-cuerpo',
      onclick: () => { const o = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(o)); wrap.classList.toggle('open', o); } },
    h('span', { class: 'ev-t' }, 'Evaluación del aprendizaje'), h('span', { class: 'ev-ch', 'aria-hidden': 'true' }, '▾'));
    const wrap = h('div', { class: 'card ev' }, btn, cuerpo);
    return wrap;
  }

  const MI = [
    ['\u00bfQu\u00e9 es?', '#ff9fd0', [
      ['Finalidad:', 'orientar al lector para realizar una actividad.'],
      ['C\u00f3mo lo hace:', 'mediante indicaciones ordenadas y claras.'],
    ]],
    ['Ejemplo: la receta', '#c9b2ff', [
      ['', 'Las recetas de cocina son un ejemplo de texto instructivo.'],

      ['Se trabaja:', 'sus partes, el vocabulario de los alimentos, los utensilios y los verbos que expresan instrucciones.'],
    ]],
    ['Objetivo general', '#e58ad0', [
      ['', 'Desarrollar la comprensi\u00f3n lectora y la producci\u00f3n escrita.'],
      ['C\u00f3mo:', 'leyendo, interpretando y elaborando recetas sencillas.'],
      ['Con:', 'vocabulario de alimentos, utensilios de cocina y estructuras propias de los textos instructivos.'],
    ]],
    ['Objetivos espec\u00edficos', '#9d83ec', [
      ['1.', 'Reconocer las caracter\u00edsticas y la finalidad de un texto instructivo.'],
      ['2.', 'Identificar las partes principales de una receta.'],
      ['3.', 'Reconocer vocabulario de alimentos, ingredientes y utensilios de cocina.'],
      ['4.', 'Comprender instrucciones sencillas para preparar alimentos.'],
      ['5.', 'Identificar y utilizar verbos frecuentes en las instrucciones.'],
      ['6.', 'Ordenar correctamente los pasos de una preparaci\u00f3n.'],
      ['7.', 'Utilizar conectores temporales y de secuencia.'],
      ['8.', 'Redactar una receta sencilla siguiendo una estructura organizada.'],

    ]],
    ['\u00bfPor qu\u00e9 son importantes las recetas?', '#ff8cc6', [
      ['', 'Son un recurso did\u00e1ctico \u00fatil: presentan situaciones comunicativas reales y cercanas a la vida cotidiana.'],
      ['Ampliar el vocabulario:', 'alimentos, ingredientes, cantidades, utensilios y acciones de la cocina.'],
      ['Aprender verbos de uso cotidiano:', 'lavar, cortar, mezclar, agregar, colocar, cocinar, servir y retirar.'],
      ['Comprender instrucciones:', 'interpretar indicaciones y reconocer el orden en que se realizan.'],
      ['Practicar estructuras gramaticales:', 'el imperativo, los verbos en presente y las expresiones de cantidad.'],
      ['Desarrollar la comprensi\u00f3n lectora:', 'identificar informaci\u00f3n espec\u00edfica y comprender textos funcionales.'],
      ['Fortalecer la expresi\u00f3n escrita:', 'organizar ideas y redactar instrucciones claras.'],
      ['Desarrollar la comunicaci\u00f3n oral:', 'explicar c\u00f3mo se prepara un alimento y compartir recetas.'],
    ]],
  ];
  function mapaInstructivo() {
    let abierto = MI.map(() => false);
    const fin = h('p', { class: 'mi-fin', role: 'status', 'aria-live': 'polite' });
    const ramas = [], nodos = [];

    MI.forEach(([tit, col, hijos], i) => {
      const nodo = h('button', { class: 'mi-nodo', type: 'button', 'aria-expanded': 'false', onclick: () => { abierto[i] = !abierto[i]; paint(); } },
        h('span', { class: 'mi-n' }, String(i + 1)), h('span', { class: 'mi-t' }, tit));
      const cuerpo = h('div', { class: 'mi-hijos' }, h('div', { class: 'mi-in' },
        ...hijos.map(([a, b]) => h('div', { class: 'mi-h' }, a ? h('b', null, a + ' ') : null, b))));
      ramas.push(h('div', { class: 'mi-rama', style: '--c:' + col }, nodo, cuerpo));
      nodos.push(nodo);
    });
    const arbol = h('div', { class: 'mi' },
      h('div', { class: 'mi-root' }, pic('recetario', '', 'mi-img'),
        h('b', { class: 'mi-rt' }, 'Texto instructivo'), h('span', { class: 'mi-rs' }, 'Aprendemos a leer y escribir recetas')),
      h('div', { class: 'mi-ramas' }, ...ramas));
    function paint() {
      ramas.forEach((el, i) => { el.classList.toggle('open', abierto[i]); nodos[i].setAttribute('aria-expanded', String(abierto[i])); });
      const n = abierto.filter(Boolean).length;
      puntos('recMapa', n);

      fin.textContent = n === MI.length ? '\u00a1Completaste el mapa del texto instructivo!' : '';
    }
    const api = {
      snap: () => abierto.slice(), clear: () => { abierto = MI.map(() => false); paint(); },
      restore: s => { abierto = s.slice(); paint(); }, restart() { this.clear(); },
    };
    paint();
    return actCard('recMapa', '', 'Toca cada rama para desplegar la informaci\u00f3n esencial.', arbol, fin, barra(api));
  }
  function lectura2() {
    const root = h('section', { class: 'lec-sec', id: 'lec-2', hidden: true });
    root.append(mapaInstructivo());
    const tabla1 = tabla(['Parte', '¿Qué contiene?'], [
      ['Título', 'Nombre de la preparación.'], ['Ingredientes', 'Alimentos y productos necesarios.'], ['Cantidades', 'Medidas y proporciones.'],
      ['Utensilios', 'Objetos que se utilizan.'], ['Preparación', 'Pasos ordenados para elaborar la receta.'], ['Presentación', 'Forma de servir el alimento.'],
    ]);
    const verbos = tabla(['Verbo', 'Acción'], [
      ['Lavar', 'Limpiar los alimentos con agua.'], ['Pelar', 'Quitar la cáscara.'], ['Cortar', 'Dividir un alimento.'], ['Mezclar', 'Unir varios ingredientes.'],
      ['Agregar', 'Incorporar un ingrediente.'], ['Batir', 'Mezclar rápidamente.'], ['Hervir', 'Cocinar en agua caliente.'], ['Freír', 'Cocinar en aceite caliente.'],
      ['Servir', 'Colocar la preparación para consumirla.'],
    ]);
    const exps = ['Primero…', 'Después…', 'A continuación…', 'Luego…', 'Finalmente…', 'Para terminar…'];
    root.append(
      card(h('h3', null, 'Lectura 2 · Texto instructivo: aprendemos a leer y escribir recetas'),
        h('p', null, 'Los textos instructivos tienen como finalidad orientar al lector para realizar una actividad mediante indicaciones ordenadas y claras. En esta sesión trabajaremos las recetas de cocina como ejemplo de texto instructivo, identificando sus partes, el vocabulario de los alimentos, los utensilios y los verbos que se utilizan para expresar instrucciones.'),
        h('h4', null, 'Objetivo general'),
        h('p', null, 'Desarrollar la comprensión lectora y la producción escrita mediante la lectura, interpretación y elaboración de recetas sencillas, utilizando vocabulario de alimentos, utensilios de cocina y estructuras lingüísticas propias de los textos instructivos.'),
        h('h4', null, 'Objetivos específicos'),
        h('ol', { class: 'goals' }, ...[
          'Reconocer las características y la finalidad de un texto instructivo.', 'Identificar las partes principales de una receta.',
          'Reconocer vocabulario relacionado con alimentos, ingredientes y utensilios de cocina.', 'Comprender instrucciones sencillas para preparar alimentos.',
          'Identificar y utilizar verbos frecuentes en las instrucciones.', 'Ordenar correctamente los pasos de una preparación.',
          'Utilizar conectores temporales y de secuencia.', 'Redactar una receta sencilla siguiendo una estructura organizada.',
        ].map(t => h('li', null, t)))),
      card(h('h3', null, '¿Por qué es importante trabajar las recetas en el aprendizaje del español?'),
        h('p', null, 'Las recetas constituyen un recurso didáctico muy útil porque presentan situaciones comunicativas reales y cercanas a la vida cotidiana.'),
        h('p', null, h('b', null, 'Su aprendizaje permite:')),
        lista([
          'Ampliar el vocabulario: conocer alimentos, ingredientes, cantidades, utensilios y acciones relacionadas con la cocina.',
          'Aprender verbos de uso cotidiano: lavar, cortar, mezclar, agregar, colocar, cocinar, servir y retirar.',
          'Comprender instrucciones: interpretar indicaciones y reconocer el orden en que deben realizarse.',
          'Practicar estructuras gramaticales: utilizar el imperativo, los verbos en presente y las expresiones de cantidad.',
          'Desarrollar la comprensión lectora: identificar información específica y comprender textos funcionales.',
          'Fortalecer la expresión escrita: organizar ideas y redactar instrucciones claras.',
          'Desarrollar la comunicación oral: explicar cómo se prepara un alimento y compartir recetas.',
        ])),
      card(h('h3', null, 'Estructura de una receta'), h('p', { class: 'muted' }, 'Toca una fila para escucharla.'), tabla1),
      card(h('h3', null, 'Verbos de acción'), h('p', { class: 'muted' }, 'Toca una fila para escucharla.'), verbos),
      card(h('h3', null, 'Expresiones para dar instrucciones'),
        h('ol', { class: 'lec-exps' }, ...exps.map((t, i) => h('li', null, h('button', { class: 'lec-exp', type: 'button', onclick: () => talk(t.replace('…', '')) }, h('span', { class: 'lec-num' }, String(i + 1)), t))))),
      card(h('h3', null, 'Utensilios de cocina'), h('p', { class: 'muted' }, 'Toca cada tarjeta para descubrir el utensilio.'), utensilios()),
      card(h('h3', null, 'Comprendemos una receta'),
        h('div', { class: 'rc-fig' }, recetarioImg(),
          h('figure', null, pic('recetario', 'Un recetario con espacios para el nombre, los utensilios, los ingredientes y la preparación', 'rc-recetario'), h('figcaption', null, 'Un recetario: título, utensilios, ingredientes, preparación, tiempo, porciones y notas.')),
          recetaCard())),
      h('h3', { class: 'act-h' }, 'Actividades'),
      actOpciones(), actVF(), actCompleta(), actOrdena(), miReceta(), evaluacion(),
      card(h('h3', null, 'Tablero de escritura'), h('p', { class: 'muted' }, 'Escribe aquí con las letras: usa «Separar» entre palabra y palabra.'), h('div', { id: 'lec-tablero' })));
    return root;
  }

  /* ============================================================
     Instalación de la pestaña
     ============================================================ */
  function instalar() {
    const tabs = $('.tabs');
    if (!tabs || $('#tab-lecturas')) return;
    const todas = $$('.tab', tabs);
    const extra = todas.find(t => /actividades\s+extras/i.test(t.textContent)) || todas[todas.length - 1];
    if (!extra) return;
    const btn = extra.cloneNode(true);
    btn.id = 'tab-lecturas'; btn.setAttribute('data-tab', 'lecturas'); btn.setAttribute('aria-controls', 'lesson-lecturas');
    btn.setAttribute('aria-selected', 'false'); btn.tabIndex = -1;
    ['on', 'active', 'is-active', 'selected', 'current', 'sel'].forEach(c => btn.classList.remove(c));
    const w = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT); let nodo = null, t;
    while ((t = w.nextNode())) { if (/\S/.test(t.nodeValue)) { nodo = t; break; } }
    const mayus = nodo && nodo.nodeValue === nodo.nodeValue.toUpperCase();
    if (nodo) { nodo.nodeValue = mayus ? 'LECTURAS' : 'Lecturas'; Array.from(btn.childNodes).forEach(c => { if (c !== nodo && c.nodeType === 3) c.remove(); }); }
    else btn.textContent = 'LECTURAS';
    // si el botón tenía un subtítulo (como los de Básico), lo quitamos para que quede solo «Lecturas»
    try { $$('small, .sub, .tab-sub', btn).forEach(e => { if (!nodo || !e.contains(nodo)) e.remove(); }); } catch (e) { /* nada */ }
    extra.after(btn);

    const panelExtra = document.getElementById(extra.getAttribute('aria-controls') || '') || $$('.lesson').pop();
    const panel = h('article', { class: 'lesson lec', id: 'lesson-lecturas', role: 'tabpanel', 'aria-labelledby': 'tab-lecturas', hidden: true });
    if (panelExtra) panelExtra.after(panel); else tabs.parentNode.append(panel);

    const sub1 = h('button', { class: 'lec-tab', type: 'button', role: 'tab', 'aria-selected': 'true', 'data-lec': '1' }, h('b', null, 'Lectura 1'), 'El viaje de Luna');
    const sub2 = h('button', { class: 'lec-tab', type: 'button', role: 'tab', 'aria-selected': 'false', 'data-lec': '2' }, h('b', null, 'Lectura 2'), 'Texto instructivo: recetas');
    const subs = h('div', { class: 'lec-tabs', role: 'tablist', 'aria-label': 'Lecturas' }, sub1, sub2);
    const l1 = lectura1(), l2 = lectura2();
    panel.append(
      h('div', { class: 'card lead' }, h('h3', null, 'Lecturas'),
        h('p', null, 'La comprensión lectora permite desarrollar la capacidad de entender mensajes escritos y orales. Aprenderán a identificar información, reconocer vocabulario, comprender ideas principales y expresar sus propias ideas mediante la escritura.'),
        h('p', null, 'En esta sesión se integrarán cuatro habilidades fundamentales:'),
        h('div', { class: 'chips' }, ...['Leer', 'Escuchar', 'Comprender', 'Escribir'].map(x => h('span', { class: 'chip' }, x)))),
      subs, l1, l2);
    [sub1, sub2].forEach(b => b.addEventListener('click', () => {
      [sub1, sub2].forEach(x => x.setAttribute('aria-selected', String(x === b)));
      l1.hidden = b !== sub1; l2.hidden = b !== sub2;
      window.dispatchEvent(new Event('resize'));
    }));
    if (typeof createBoard === 'function') { try { createBoard($('#lec-tablero', panel), { speakKeys: false, placeholder: 'Escribe aquí tu receta…' }); } catch (e) { /* nada */ } }

    // navegación: usa goTab de app.js; si no existe, lo hace por su cuenta
    try { if (typeof TABS !== 'undefined' && Array.isArray(TABS) && !TABS.includes('lecturas')) TABS.push('lecturas'); } catch (e) { /* nada */ }
    const manual = () => {
      $$('.lesson').forEach(l => { l.hidden = l !== panel; });
      $$('.tab').forEach(x => { x.setAttribute('aria-selected', String(x === btn)); x.tabIndex = x === btn ? 0 : -1; });
      try { if (typeof state !== 'undefined') state.tab = 'lecturas'; } catch (e) { /* nada */ }
    };
    const ir = () => {
      try { if (typeof goTab === 'function' && typeof TABS !== 'undefined' && TABS.includes('lecturas')) goTab('lecturas'); } catch (e) { /* nada */ }
      if (panel.hidden) manual();
    };
    btn.addEventListener('click', ir);
    btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } });
    document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('.tab'); if (t && t !== btn) { panel.hidden = true; btn.setAttribute('aria-selected', 'false'); } });
    if (location.hash === '#lecturas') ir();
    try { if (typeof renderProgress === 'function') renderProgress(); } catch (e) { /* nada */ }

    // «Empezar de nuevo» del panel de progreso
    try {
      if (typeof initAll === 'function') {
        const orig = initAll;
        // eslint-disable-next-line no-global-assign
        initAll = function () { orig.apply(this, arguments); try { reiniciar(); } catch (e) { /* nada */ } };
      }
    } catch (e) { /* nada */ }
    function reiniciar() {
      $$('.lec-sec', panel).forEach(s => s.remove());
      const n1 = lectura1(), n2 = lectura2(); n2.hidden = sub2.getAttribute('aria-selected') !== 'true'; n1.hidden = !n2.hidden;
      subs.after(n1, n2);
      if (typeof createBoard === 'function') { try { createBoard($('#lec-tablero', panel), { speakKeys: false, placeholder: 'Escribe aquí tu receta…' }); } catch (e) { /* nada */ } }
      if (typeof renderProgress === 'function') renderProgress();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', instalar); else instalar();
})();

/* lec-leer: titulo en boton, clic en palabras las sombrea (sin lectura automatica) */
(function () {
  if (window.__lecLeer2) return;
  window.__lecLeer2 = true;
  function mejorar(st) {
    if (st.getAttribute('data-hl')) return;
    var book = st.querySelector('.lec-book');

    if (!book) return;
    st.setAttribute('data-hl', '1');
    var hh = book.querySelector('.lec-bh');
    var titulo = hh ? hh.textContent : 'EL VIAJE DE LUNA';
    if (hh) hh.parentNode.removeChild(hh);
    var words = [];
    book.querySelectorAll('.lec-bt p').forEach(function (p) {
      var partes = p.textContent.trim().split(/\s+/);
      p.textContent = '';
      partes.forEach(function (w, i) {
        var s = document.createElement('span');
        s.className = 'lec-w';
        s.textContent = w;
        s.addEventListener('click', function () {
          if (s.hasAttribute('data-m')) { s.removeAttribute('data-m'); } else { s.setAttribute('data-m', '1'); }
        });

        p.appendChild(s);
        if (i < partes.length - 1) p.appendChild(document.createTextNode(' '));
        words.push(s);
      });
    });
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn pink lec-titulo-btn';
    btn.textContent = titulo;
    var hint = document.createElement('div');
    hint.className = 'lec-hint';
    hint.textContent = 'Haz clic en cualquier palabra para sombrearla.';
    book.classList.add('lec-oculto');
    st.insertBefore(hint, book);
    st.insertBefore(btn, hint);
    btn.addEventListener('click', function () {

      if (book.classList.contains('lec-oculto')) {
        book.classList.remove('lec-oculto');
      } else {
        words.forEach(function (w) { w.removeAttribute('data-m'); });
        book.classList.add('lec-oculto');
      }
    });
  }
  function barrer() {
    document.querySelectorAll('.lec-story').forEach(mejorar);
  }
  barrer();
  new MutationObserver(barrer).observe(document.body, { childList: true, subtree: true });
})();