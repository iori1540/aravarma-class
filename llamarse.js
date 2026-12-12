/* Aravarma class · Básico 1 · Actividad "El verbo llamarse" (5 tarjetas).
   Si existen images/llamarse/tarjeta-2.webp … tarjeta-5.webp se usan como dibujo de cada tarjeta;
   si no, se muestra el pronombre en un globo de diálogo. */
(function () {
  'use strict';
  const mount = $('#act-llamarse'); if (!mount) return;

  /* ---------- Cuadro interactivo "El verbo llamarse" (mismo diseño que la infografía) ---------- */
  const infoMount = $('#ll-info');
  if (infoMount) {
    const FORMAS = [
      { pron: 'Yo', verbo: 'Me llamo', ej: 'Me llamo Andrea.' },
      { pron: 'Tú', verbo: 'Te llamas', ej: '¿Cómo te llamas?' },
      { pron: 'Él / Ella / Usted', verbo: 'Se llama', ej: 'Ella se llama Mónica.' },
      { pron: 'Nosotros/as', verbo: 'Nos llamamos', ej: 'Nos llamamos Luis y Ana.' },
      { pron: 'Ellos / Ellas / Ustedes', verbo: 'Se llaman', ej: 'Ellos se llaman Pedro y Rosa.' },
    ];
    const EJEMPLOS = ['Me llamo Andrea.', '¿Cómo te llamas?', 'Ella se llama Mónica.', '¿Cómo se llama usted?'];
    const RECUERDA = ['Me llamo = Yo', 'Te llamas = Tú', 'Se llama = Él, ella o usted'];
    const filas = FORMAS.map((f, i) => h('button', { class: 'lf-row', type: 'button', 'aria-pressed': 'false', 'aria-label': `${f.pron}: ${f.verbo}. Toca para escuchar`,
      onclick: () => { filas.forEach((r, k) => r.setAttribute('aria-pressed', String(k === i))); speak(f.verbo + '. ' + f.ej); } },
      h('span', { class: 'lf-c1' }, f.pron), h('span', { class: 'lf-c2' }, f.verbo)));
    const ejs = EJEMPLOS.map(e => h('button', { class: 'lf-ej', type: 'button', onclick: () => speak(e) }, '- ' + e));
    infoMount.replaceChildren(h('div', { class: 'lf' },
      h('h4', { class: 'lf-title' }, 'EL VERBO LLAMARSE'),
      h('div', { class: 'lf-grid' },
        h('div', { class: 'lf-left' },
          h('div', { class: 'lf-pill' }, 'DEFINICIÓN'),
          h('div', { class: 'lf-box lf-def' }, 'El verbo llamarse se utiliza para preguntar o expresar el nombre de una persona.'),
          h('div', { class: 'lf-tablewrap' },
            h('div', { class: 'lf-head' }, h('span', { class: 'lf-c1' }, 'Pronombre'), h('span', { class: 'lf-c2' }, 'Conjugación')),
            ...filas),
          h('p', { class: 'lf-hint' }, '👆 Toca una fila o una frase para escucharla.')),
        h('div', { class: 'lf-right' },
          h('div', { class: 'lf-pill' }, 'EJEMPLOS'),
          h('div', { class: 'lf-box lf-ejs' }, ...ejs),
          h('div', { class: 'lf-pill' }, 'RECUERDA'),
          h('div', { class: 'lf-box lf-rec' },
            h('p', null, 'Las formas me, te, se, nos y se acompañan al verbo llamarse.'),
            ...RECUERDA.map(r => h('div', { class: 'lf-r' }, '- ' + r)))))));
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
