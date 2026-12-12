/* Aravarma class · Básico 1 · Actividad "El verbo llamarse" (5 tarjetas).
   Si existen images/llamarse/tarjeta-2.webp … tarjeta-5.webp se usan como dibujo de cada tarjeta;
   si no, se muestra el pronombre en un globo de diálogo. */
(function () {
  'use strict';
  const mount = $('#act-llamarse'); if (!mount) return;

  /* ---------- Cuadro interactivo: definición, conjugación, ejemplos y recuerda ---------- */
  const infoMount = $('#ll-info');
  if (infoMount) {
    const FORMAS = [
      { pron: 'Yo', verbo: 'me llamo', ej: 'Me llamo Andrea.', preg: '¿Cómo te llamas?', nota: 'Me llamo = Yo' },
      { pron: 'Tú', verbo: 'te llamas', ej: '¿Cómo te llamas?', preg: '¿Cómo te llamas?', nota: 'Te llamas = Tú' },
      { pron: 'Él / Ella / Usted', verbo: 'se llama', ej: 'Ella se llama Mónica.', preg: '¿Cómo se llama usted?', nota: 'Se llama = Él, ella o usted' },
      { pron: 'Nosotros / Nosotras', verbo: 'nos llamamos', ej: 'Nos llamamos Luis y Ana.', preg: '¿Cómo se llaman?', nota: 'Nos llamamos = Nosotros' },
      { pron: 'Ellos / Ellas / Ustedes', verbo: 'se llaman', ej: 'Ellos se llaman Pedro y Rosa.', preg: '¿Cómo se llaman ustedes?', nota: 'Se llaman = Ellos, ellas o ustedes' },
    ];
    const EJEMPLOS = ['Me llamo Andrea.', '¿Cómo te llamas?', 'Ella se llama Mónica.', '¿Cómo se llama usted?'];
    const oir = txt => h('button', { class: 'btn sm ll-oir', type: 'button', 'aria-label': 'Escuchar: ' + txt, onclick: () => speak(txt) }, '🔊 Escuchar');
    const detalle = h('div', { class: 'll-det', 'aria-live': 'polite' });
    const botones = FORMAS.map((f, i) => h('button', { class: 'll-pron', type: 'button', 'aria-pressed': 'false', onclick: () => elige(i) }, f.pron));
    const filas = FORMAS.map((f, i) => h('tr', { 'data-i': i, onclick: () => elige(i) }, h('td', null, f.pron), h('td', null, h('b', null, f.verbo))));
    function elige(i) {
      const f = FORMAS[i];
      botones.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
      filas.forEach((r, k) => r.classList.toggle('on', k === i));
      detalle.replaceChildren(
        h('div', { class: 'll-big' }, h('span', { class: 'll-bp' }, f.pron), ' → ', h('span', { class: 'll-bv' }, f.verbo)),
        h('p', { class: 'll-ex' }, '“' + f.ej + '”'),
        h('div', { class: 'll-det-btns' }, oir(f.verbo + '. ' + f.ej)),
        h('p', { class: 'll-rec' }, '💡 ' + f.nota));
      speak(f.verbo);
    }
    const pestañas = {
      conj: h('div', null,
        h('p', { class: 'll-sub' }, 'Toca un pronombre para ver y escuchar cómo se conjuga.'),
        h('div', { class: 'll-prons' }, ...botones), detalle,
        h('div', { class: 'scroll-x' }, h('table', { class: 't ll-tabla' }, h('thead', null, h('tr', null, h('th', null, 'Pronombre'), h('th', null, 'Conjugación'))), h('tbody', null, ...filas)))),
      ejem: h('div', null,
        h('p', { class: 'll-sub' }, 'Toca una frase para escucharla.'),
        h('div', { class: 'll-ejs' }, ...EJEMPLOS.map(e => h('button', { class: 'll-ej', type: 'button', onclick: () => speak(e) }, '🔊 ' + e)))),
      rec: h('div', { class: 'll-recuerda' },
        h('p', null, 'Las formas ', h('b', null, 'me, te, se, nos'), ' y ', h('b', null, 'se'), ' acompañan al verbo llamarse.'),
        h('ul', null, ...FORMAS.map(f => h('li', null, f.nota)))),
    };
    const TABS = [['conj', 'Conjugación'], ['ejem', 'Ejemplos'], ['rec', 'Recuerda']];
    const panel = h('div', { class: 'll-panel' });
    const tabBtns = TABS.map(([k, t]) => h('button', { class: 'll-tab', type: 'button', 'aria-pressed': 'false', onclick: () => abre(k) }, t));
    function abre(k) {
      TABS.forEach(([kk], i) => tabBtns[i].setAttribute('aria-pressed', String(kk === k)));
      panel.replaceChildren(pestañas[k]);
    }
    infoMount.replaceChildren(
      h('div', { class: 'll-def' }, h('b', null, 'Definición: '), 'el verbo llamarse se utiliza para preguntar o expresar el nombre de una persona.'),
      h('div', { class: 'll-tabs' }, ...tabBtns), panel);
    abre('conj'); elige(0);
  }

  const TARJETAS = [
    { img: 'images/llamarse/tarjeta-1.webp', dice: 'Hola, me llamo Andrea', pron: 'Yo', pre: 'Yo', post: '', ok: ['me llamo', 'me llamo Andrea', 'me'], alt: 'Andrea saluda con la mano' },
    { pron: 'Tú', pre: 'Tú', post: 'llamas Mónica.', ok: ['te', 'te llamas'], alt: 'Dos personas conversan' },
    { pron: 'Ella', pre: 'Ella', post: 'llama Sofía.', ok: ['se'], alt: 'Una mujer se presenta' },
    { pron: 'Nosotros', pre: 'Nosotros', post: 'llamamos Luis y Ana.', ok: ['nos'], alt: 'Dos amigos se presentan' },
    { pron: 'Ellos', pre: 'Ellos', post: 'llaman Pedro y Rosa.', ok: ['se'], alt: 'Dos personas se presentan' },
  ];
  const N = TARJETAS.length;
  let actual = 0; const hecho = new Array(N).fill(false);

  const wrap = h('div', { class: 'll-wrap' });
  const dots = TARJETAS.map((_, i) => h('button', { class: 'll-dot', type: 'button', 'aria-label': `Tarjeta ${i + 1}`, onclick: () => ir(i) }));
  const bPrev = h('button', { class: 'btn sm', type: 'button', 'aria-label': 'Tarjeta anterior', onclick: () => ir(actual - 1) }, '◀');
  const bNext = h('button', { class: 'btn sm', type: 'button', 'aria-label': 'Tarjeta siguiente', onclick: () => ir(actual + 1) }, '▶');
  const bReset = h('button', { class: 'btn pink sm', type: 'button', onclick: () => { hecho.fill(false); setScore('llamA', 0); ir(0); } }, 'Empezar de nuevo');
  const nav = h('div', { class: 'll-nav' }, bPrev, h('div', { class: 'll-dots' }, ...dots), bNext);

  function dibujo(t) {
    const burbuja = () => h('div', { class: 'll-bubble' }, t.pron + '…');
    if (!t.img && !t.probar) {
      /* intenta cargar images/llamarse/tarjeta-N.webp; si no existe, queda el globo con el pronombre */
      const cont = h('div', { class: 'll-pic' }, burbuja());
      const src = `images/llamarse/tarjeta-${TARJETAS.indexOf(t) + 1}.webp`;
      const im = new Image(); im.alt = t.alt; im.onload = () => cont.replaceChildren(im); im.src = src;
      return cont;
    }
    return h('div', { class: 'll-pic' }, t.dice ? h('p', { class: 'll-say' }, t.dice) : null, h('img', { src: t.img, alt: t.alt, loading: 'lazy' }));
  }

  function pinta() {
    const t = TARJETAS[actual];
    const inp = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Tu respuesta', placeholder: 'Escribe tu respuesta…' });
    const fb = h('p', { class: 'feedback', 'aria-live': 'polite' });
    const bOk = h('button', { class: 'btn go', type: 'button' }, 'Comprobar');
    const pregunta = t.dice
      ? h('p', { class: 'll-q' }, '¿Cómo te presentas? Yo…')
      : h('p', { class: 'll-q' }, t.pre + ' ', h('span', { class: 'muted' }, '___'), ' ' + t.post);
    function comprobar() {
      const r = grade(inp.value || '', t.ok);
      if (r === 'no') { fb.className = 'feedback no'; fb.textContent = 'Casi. Mira el cuadro de arriba e inténtalo otra vez.'; return; }
      fb.className = 'feedback ok';
      fb.textContent = t.dice ? '¡Muy bien! Yo me llamo… 👏' : `¡Muy bien! ${t.pre} ${t.ok[0]} ${t.post}`.trim();
      inp.disabled = true; bOk.disabled = true;
      if (!hecho[actual]) { hecho[actual] = true; setScore('llamA', hecho.filter(Boolean).length); }
      const sig = hecho.findIndex((v, i) => !v && i > actual);
      if (sig !== -1) setTimeout(() => { if (actual === TARJETAS.indexOf(t)) ir(sig); }, 1100);
    }
    bOk.addEventListener('click', comprobar);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') comprobar(); });
    if (hecho[actual]) { inp.value = t.ok[0]; inp.disabled = true; bOk.disabled = true; fb.className = 'feedback ok'; fb.textContent = '¡Ya la completaste!'; }
    wrap.replaceChildren(
      h('div', { class: 'll-card' }, h('span', { class: 'll-n' }, `${actual + 1} / ${N}`), dibujo(t), pregunta, h('div', { class: 'll-row' }, inp, bOk), fb),
      nav, h('div', { class: 'll-nav' }, bReset));
    dots.forEach((d, i) => { d.classList.toggle('on', i === actual); d.classList.toggle('ok', hecho[i]); });
    bPrev.disabled = actual === 0; bNext.disabled = actual === N - 1;
  }
  function ir(i) { actual = Math.max(0, Math.min(N - 1, i)); pinta(); }

  mount.replaceChildren(wrap);
  pinta();
})();
