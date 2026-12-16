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
    const opts = (displayMode) => ({ displayMode, throwOnError: false, trust: (c) => c.command === '\\htmlClass', macros, output: 'htmlAndMathml' });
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

  const start = () => { typeset(); wire(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
