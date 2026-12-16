// fx – shared page behaviour for entry pages: typeset the maths, and tie
// each symbol in a formula to the slider that controls it. Demos stay
// inline in their own pages; this file knows nothing about any effect.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- maths
  // .tex is inline, .tex-d is display. \knob{id}{sym} marks a symbol that a
  // slider controls, so it can light up with it.
  function typeset() {
    if (!window.katex) return;
    const macros = { '\\knob': '\\htmlClass{fx-v fx-v-#1}{#2}' };
    const opts = (displayMode) => ({ displayMode, throwOnError: false, strict: false, trust: (c) => c.command === '\\htmlClass', macros, output: 'htmlAndMathml' });
    document.querySelectorAll('.tex, .tex-d').forEach((el) => {
      if (el.dataset.done) return;
      katex.render(el.textContent, el, opts(el.classList.contains('tex-d')));
      el.dataset.done = '1';
    });
    document.querySelectorAll('.fx-v').forEach((el) => {
      const id = [...el.classList].find((c) => c.startsWith('fx-v-')).slice(5);
      el.dataset.knob = id;
    });
    document.documentElement.classList.add('fx-typeset');
  }

  // ---------------------------------------------------------------- links
  const all = (id) => document.querySelectorAll(`[data-knob="${id}"]`);
  const light = (id, on) => all(id).forEach((el) => el.classList.toggle('is-linked', on));

  function flash(el) {
    el.classList.remove('is-flash'); void el.offsetWidth; el.classList.add('is-flash');
  }
  window.fxReveal = (el) => {
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    flash(el);
  };

  function wire() {
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest('[data-knob]'); if (el) light(el.dataset.knob, true);
    });
    document.addEventListener('pointerout', (e) => {
      const el = e.target.closest('[data-knob]'); if (el) light(el.dataset.knob, false);
    });
    document.addEventListener('click', (e) => {
      const el = e.target.closest('.fx-var, .fx-v'); if (!el) return;
      const row = document.querySelector(`.fx-knob[data-knob="${el.dataset.knob}"]`); if (!row) return;
      window.fxReveal(row);
      row.querySelector('input').focus({ preventScroll: true });
    });
    document.addEventListener('focusin', (e) => {
      const row = e.target.closest('.fx-knob'); if (row) light(row.dataset.knob, true);
    });
    document.addEventListener('focusout', (e) => {
      const row = e.target.closest('.fx-knob'); if (row) light(row.dataset.knob, false);
    });
  }

  // ---------------------------------------------------------------- knob notes
  // Pages written before v2 describe their knobs in a table. Move each row
  // under the slider it describes; drop the table only if every row and
  // every slider found its partner, so nothing is ever lost.
  const norm = (s) => s.toLowerCase().replace(/\(.*?\)|[^a-z0-9]+/g, '');
  function knobNotes() {
    const sec = document.getElementById('knob-notes');
    const knobs = [...document.querySelectorAll('.fx-knob')];
    if (!sec || !knobs.length || knobs.some((k) => k.querySelector('.fx-knob-why'))) return;
    const rows = [...sec.querySelectorAll('tbody tr')];
    const pairs = [];
    for (const tr of rows) {
      const [name, does, cause] = tr.children;
      if (!cause) continue;
      const key = norm(name.textContent.replace(/\s\S{1,3}$/, ''));
      const knob = knobs.find((k) => { const l = norm(k.querySelector('span').textContent); return l && key && (l.startsWith(key) || key.startsWith(l)); });
      if (knob && !pairs.some((p) => p.knob === knob)) pairs.push({ tr, knob, name, does, cause });
    }
    // every slider must find its row, or leave the table as it was
    if (pairs.length !== knobs.length) return;
    for (const { tr, knob, name, does, cause } of pairs) {
      const label = knob.querySelector('span');
      const sym = name.querySelector('.tex, code');
      if (sym && !label.textContent.trim().endsWith(' ' + sym.textContent.trim())) {
        const i = document.createElement('i'); i.className = 'fx-sym'; i.textContent = sym.textContent; label.append(' ', i);
      }
      const why = document.createElement('small');
      why.className = 'fx-knob-why';
      why.innerHTML = `<b>${does.innerHTML}</b> Real world: ${cause.innerHTML}`;
      knob.append(why);
      tr.remove();
    }
    // what's left are toggles and buttons; keep them in the table
    if (!sec.querySelector('tbody tr')) sec.hidden = true;
    else sec.querySelector('.fx-h').textContent = 'Toggles';
  }

  const start = () => { knobNotes(); typeset(); wire(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
