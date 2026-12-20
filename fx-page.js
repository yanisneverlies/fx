// fx – shared page behaviour for entry pages: typeset the maths, tie each
// symbol in a formula to the slider that controls it, and lay the page out as
// a workbench (demo and controls on one side, the text in a tabbed panel on
// the other). Demos stay inline in their own pages; this file knows nothing
// about any effect.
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

  // ---------------------------------------------------------------- workbench
  // The page is written as one column: header, demo, buttons, sliders, then
  // sections. At load this gathers the demo and its controls into a stage and
  // the rest into a panel with one tab per section. Nothing in a page needs
  // to change for it, and ?embed pages are left alone.
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };
  const pressed = (b) => b.getAttribute('aria-pressed') === 'true';
  const svg = (d) => `<svg viewBox="0 0 12 12" aria-hidden="true">${d}</svg>`;
  const ICON = {
    pause: svg('<rect x="2.5" y="2" width="2.6" height="8" rx=".6"/><rect x="6.9" y="2" width="2.6" height="8" rx=".6"/>'),
    play: svg('<path d="M3.2 1.9v8.2a.5.5 0 0 0 .76.43l6.6-4.1a.5.5 0 0 0 0-.86l-6.6-4.1a.5.5 0 0 0-.76.43z"/>'),
    more: svg('<circle cx="2" cy="6" r="1.2"/><circle cx="6" cy="6" r="1.2"/><circle cx="10" cy="6" r="1.2"/>'),
  };
  const WIDE = '(min-width: 901px), (min-width: 640px) and (max-height: 519px)';

  // The stage. Wide: sliders sit compact under the demo, one caption line
  // describes the slider in hand, and the demo takes the height that is left.
  // Narrow: a row of chips, one slider open at a time.
  function stage(shell, demo) {
    const aside = el('aside', 'fx-stage'), pin = el('div', 'fx-stage-pin'), tools = el('div', 'fx-stage-tools');
    const bar = el('div', 'fx-stage-bar'), chips = el('div', 'fx-chips'), cap = el('p', 'fx-stage-cap');
    aside.setAttribute('aria-label', 'Demo and controls');
    const rest = [];
    for (let n = demo.nextElementSibling; n && !n.matches('.fx-section'); n = n.nextElementSibling) rest.push(n);
    const controls = rest.filter((n) => n.matches('.fx-controls'));
    demo.before(aside);
    aside.append(pin);
    bar.append(...rest.filter((n) => !controls.includes(n)));
    tools.append(bar, ...controls);
    pin.append(demo, chips, tools, cap);

    const knobs = $$('.fx-knob', pin);
    const chipOf = new Map();
    const mq = matchMedia(WIDE), short = matchMedia('(max-height: 519px)');
    let held = null;
    function hold(k) {
      held = k;
      knobs.forEach((x) => x.classList.toggle('is-held', x === k));
      chipOf.forEach((c, x) => c.setAttribute('aria-pressed', String(x === k)));
      const why = k && $('.fx-knob-why', k);
      cap.innerHTML = why ? `<span class="fx-stage-cap-name">${$('span', k).innerHTML}</span> ${why.innerHTML}` : '';
    }
    if (!$('.fx-knob-why', pin)) cap.hidden = true;

    const play = $('#play', bar);
    if (play) {
      const c = el('button', 'fx-chip is-icon'); c.type = 'button';
      const paint = () => { c.innerHTML = pressed(play) ? ICON.pause : ICON.play; c.setAttribute('aria-label', pressed(play) ? 'Pause' : 'Play'); };
      c.addEventListener('click', () => play.click());
      new MutationObserver(paint).observe(play, { attributes: true, attributeFilter: ['aria-pressed'] });
      paint();
      chips.append(c);
    }
    for (const k of knobs) {
      const input = $('input', k), label = $('span', k), out = $('output', k);
      if (!input || !label) continue;
      const sym = $('.fx-sym', k)?.textContent || label.textContent.trim().slice(0, 3);
      const c = el('button', 'fx-chip', `<i></i><span></span>`); c.type = 'button';
      c.firstChild.textContent = sym;
      c.setAttribute('aria-label', label.textContent.trim());
      const paint = () => { c.lastChild.textContent = String(+(+input.value).toFixed(3)); };
      if (out) new MutationObserver(paint).observe(out, { childList: true, characterData: true, subtree: true });
      input.addEventListener('input', paint);
      paint();
      c.addEventListener('click', () => hold(held === k ? null : k));
      chipOf.set(k, c);
      chips.append(c);
      k.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold(k); });
      k.addEventListener('focusin', () => hold(k));
      k.addEventListener('input', () => hold(k));
    }
    if (bar.children.length) {
      const c = el('button', 'fx-chip is-icon is-more', ICON.more); c.type = 'button';
      c.setAttribute('aria-label', 'More controls');
      c.setAttribute('aria-expanded', 'false');
      c.addEventListener('click', () => c.setAttribute('aria-expanded', String(aside.classList.toggle('is-more'))));
      chips.append(c);
    }
    // A symbol in a formula opens its slider before the page reveals it.
    document.addEventListener('click', (e) => {
      const v = e.target.closest('.fx-var, .fx-v');
      const row = v && knobs.find((k) => k.dataset.knob === v.dataset.knob);
      if (row) hold(row);
    }, true);

    // Wide: the demo gets whatever height the controls leave, down to a floor;
    // past the floor the controls scroll on their own. A wider demo can let the
    // sliders take fewer rows, so measure a few times until it settles.
    const px = (v) => parseFloat(v) || 0;
    function fit() {
      if (!mq.matches) { pin.style.width = ''; tools.style.maxHeight = ''; return; }
      const cs = getComputedStyle(aside);
      const room = aside.clientHeight - px(cs.paddingTop) - px(cs.paddingBottom);
      const full = aside.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight);
      const r = demo.getBoundingClientRect();
      const ratio = r.height ? r.width / r.height : 1.6;
      const floor = Math.min(full, Math.max(320, room * 0.44 * ratio));
      let w = pin.getBoundingClientRect().width, under = 0;
      tools.style.maxHeight = 'none';
      for (let n = 0; n < 4; n++) {
        under = pin.scrollHeight - demo.getBoundingClientRect().height;
        const next = Math.round(Math.max(floor, Math.min(full, (room - under) * ratio)));
        if (Math.abs(next - w) < 1) break;
        w = next;
        pin.style.width = w + 'px';
      }
      const fixed = under - tools.scrollHeight;
      tools.style.maxHeight = Math.max(72, room - w / ratio - fixed) + 'px';
    }
    let queued = 0;
    const refit = () => { queued ||= requestAnimationFrame(() => { queued = 0; fit(); }); };
    new ResizeObserver(refit).observe(aside);
    new ResizeObserver(refit).observe(bar);
    new ResizeObserver(refit).observe(cap);

    const mode = () => {
      shell.classList.toggle('fx-wide', mq.matches);
      shell.classList.toggle('fx-narrow', !mq.matches);
      shell.classList.toggle('fx-short', short.matches);
      if (!held) hold(knobs[0] || null);
      fit();
    };
    mq.addEventListener('change', mode);
    short.addEventListener('change', mode);
    return { aside, mode };
  }

  // Tips. The whole tip is the target: a mouse resting on it plays it, a click
  // or tap anywhere on it does the same. The page's own button stays and is
  // drawn as a round control, so the pressed state and the way to clear it
  // are the ones the page already has.
  //
  // A demo marked data-stills (one canvas that redraws at once when a preset
  // is pressed) also gets a small picture per tip, taken from the demo itself:
  // press the tip's button, copy the frame, move on. All in one task before
  // the first paint, so nothing shows on screen.
  function tips(demo) {
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const list = $$('.fx-tips li');
    for (const li of list) {
      const btn = $('.fx-try', li);
      const mark = el('span', 'fx-tip-mark');
      li.prepend(mark);
      li.classList.add('fx-tip');
      if (!btn) continue;
      mark.append(btn);
      li.classList.add('is-playable');
      const play = () => { if (!pressed(btn)) btn.click(); };
      let t = 0;
      li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && fine.matches) t = setTimeout(play, 110); });
      li.addEventListener('pointerleave', () => clearTimeout(t));
      li.addEventListener('click', (e) => { if (!e.target.closest('button, a')) play(); });
      new MutationObserver(() => li.classList.toggle('is-current', pressed(btn)))
        .observe(btn, { attributes: true, attributeFilter: ['aria-pressed'] });
    }
    const cv = $$('canvas', demo);
    const playable = list.map((li) => [li, $('.fx-try', li)]).filter(([, b]) => b);
    if (!demo.hasAttribute('data-stills') || cv.length !== 1 || !cv[0].width || playable.length < 2) return;
    const reveal = window.fxReveal;
    const small = el('canvas');
    small.width = 264; small.height = 198;
    const g = small.getContext('2d', { willReadFrequently: true });
    const shots = [];
    window.fxReveal = () => {};
    try {
      for (const [, btn] of playable) {
        if (!pressed(btn)) btn.click();
        // centre of the frame, cropped to 4:3
        const h = cv[0].height * 0.84, w = Math.min(cv[0].width, h * 4 / 3);
        g.drawImage(cv[0], (cv[0].width - w) / 2, (cv[0].height - h) / 2, w, h, 0, 0, small.width, small.height);
        const data = g.getImageData(0, 0, small.width, small.height).data;
        let sum = 0;
        for (let n = 0; n < data.length; n += 404) sum += data[n] + data[n + 1] + data[n + 2];
        shots.push(sum ? small.toDataURL('image/jpeg', 0.88) : '');
      }
    } catch { shots.length = 0; }
    const on = playable.find(([, b]) => pressed(b));
    if (on) on[1].click();
    window.fxReveal = reveal;
    // A blank or repeated frame means the demo did not redraw in time: no pictures.
    if (shots.length !== playable.length || shots.includes('') || new Set(shots).size !== shots.length) return;
    playable.forEach(([li], n) => {
      const img = el('img');
      img.alt = '';
      img.src = shots[n];
      $('.fx-tip-mark', li).prepend(img);
      li.classList.add('has-still');
    });
  }

  // The contents rail: one stripe per step or formula, shown on How it works
  // only (Cooking and Sources are short lists that need no map). The stripe for the part at the top of the view is full length; hover
  // one to see what it is, click to go there.
  function rail(nav, body, offset) {
    const FALL = [1, 0.78, 0.58, 0.42];
    let items = [], active = 0, hovered = null, queued = 0;
    const paint = () => {
      const centre = hovered ?? active;
      items.forEach((it, n) => {
        const near = FALL[Math.abs(n - centre)] ?? 0;
        it.a.style.setProperty('--s', hovered === null && n !== active ? it.rest : Math.max(it.rest, near));
        it.a.classList.toggle('is-hover', n === hovered);
        if (n === active) it.a.setAttribute('aria-current', 'location'); else it.a.removeAttribute('aria-current');
      });
    };
    const track = () => {
      queued = 0;
      if (!items.length) return;
      const line = body.getBoundingClientRect().top + offset() + 56;
      let at = 0;
      items.forEach((it, n) => { if (it.el.getBoundingClientRect().top <= line) at = n; });
      if (body.scrollTop + body.clientHeight >= body.scrollHeight - 2) at = items.length - 1;
      if (at !== active) { active = at; paint(); }
    };
    body.addEventListener('scroll', () => { queued ||= requestAnimationFrame(track); }, { passive: true });
    const first = (t) => (t.match(/^.*?[.!?](?=\s|$)/) || [t])[0];
    const describe = (n) => {
      if (n.matches('.fx-step')) return [String($$('.fx-step', n.parentElement).indexOf(n) + 1).padStart(2, '0'), $('.fx-step-h', n)?.textContent];
      return ['Formula', first($('p', n)?.textContent || '')];
    };
    const go = (node) => {
      const y = body.scrollTop + node.getBoundingClientRect().top - body.getBoundingClientRect().top - offset() - 14;
      body.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    };
    const fill = (sec) => {
      nav.replaceChildren();
      hovered = null; active = 0;
      items = (sec.id === 'how' ? $$('.fx-step, .fx-eq', sec) : []).map((node, n) => {
        const minor = node.matches('.fx-eq');
        const [tag, text] = describe(node).map((t) => (t || '').trim());
        const a = el('a', minor ? 'is-minor' : 'is-major');
        a.href = '#';
        a.setAttribute('aria-label', [tag, text].filter(Boolean).join(': '));
        const tip = el('span', 'fx-rail-tip');
        tip.setAttribute('role', 'tooltip');
        tip.append(Object.assign(el('b'), { textContent: tag }), text);
        a.append(el('i'), tip);
        const over = (v) => () => { hovered = v; paint(); };
        a.addEventListener('pointerenter', over(n));
        a.addEventListener('pointerleave', over(null));
        a.addEventListener('focus', over(n));
        a.addEventListener('blur', over(null));
        a.addEventListener('click', (e) => { e.preventDefault(); go(node); });
        nav.append(a);
        return { el: node, a, rest: minor ? 0.22 : 0.4 };
      });
      nav.hidden = items.length < 2;
      track();
      paint();
    };
    return { fill, go };
  }

  function bench() {
    const root = document.documentElement;
    const shell = $('main.fx-page'), demo = shell && $(':scope > .fx-demo', shell);
    if (!demo || root.classList.contains('fx-embed')) return;
    const secs = $$(':scope > .fx-section', shell).filter((s) => !s.hidden);
    if (!secs.length) return;
    // How it works opens first; the rest keep the page's order.
    secs.sort((x, y) => (y.id === 'how') - (x.id === 'how'));
    shell.classList.add('fx-bench');
    const st = stage(shell, demo);
    const panel = el('div', 'fx-panel'), body = el('div', 'fx-panel-body'), head = el('header', 'fx-panel-head');
    const bar = el('div', 'fx-tabs-bar'), tabs = el('div', 'fx-tabs'), nav = el('nav', 'fx-rail');
    tabs.setAttribute('role', 'tablist');
    nav.setAttribute('aria-label', 'On this page');
    head.append(...[...shell.children].filter((n) => n !== st.aside && !n.matches('.fx-section')));
    const LABEL = { cooking: 'Cooking', how: 'How it works', code: 'Code', sources: 'Sources' };
    const contents = rail(nav, body, () => bar.offsetHeight);
    const show = (id, byHand) => {
      for (const s of secs) s.hidden = s.id !== id;
      for (const t of tabs.children) {
        const on = t.dataset.tab === id;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      }
      // keep the tabs where they are; start the new tab from its top
      if (byHand) body.scrollTop = Math.min(body.scrollTop, head.offsetHeight + parseFloat(getComputedStyle(bar).marginTop));
      contents.fill(secs.find((s) => s.id === id));
    };
    secs.forEach((s, n) => {
      if (!s.id) s.id = 'fx-section-' + n;
      const t = el('button', 'fx-tab'); t.type = 'button';
      t.id = 'fx-tab-' + s.id;
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', s.id);
      t.dataset.tab = s.id;
      t.textContent = LABEL[s.id] || $('.fx-h', s)?.textContent || s.id;
      t.addEventListener('click', () => show(s.id, true));
      tabs.append(t);
      s.setAttribute('role', 'tabpanel');
      s.setAttribute('aria-labelledby', t.id);
    });
    tabs.addEventListener('keydown', (e) => {
      const step = (e.key === 'ArrowRight') - (e.key === 'ArrowLeft');
      if (!step) return;
      const all = [...tabs.children], next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
      next.focus();
      next.click();
    });
    bar.append(tabs);
    body.append(head, bar, ...secs);
    panel.append(nav, body);
    shell.append(panel);
    root.classList.add('fx-benched');
    st.mode();
    tips(demo);
    // #how, #sources or the id of anything inside a section opens its tab.
    const follow = (byHand) => {
      let target = null;
      try { target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch { /* not an id */ }
      const sec = target && secs.find((s) => s.contains(target));
      show(sec ? sec.id : secs[0].id, byHand);
      if (sec && target !== sec) contents.go(target);
    };
    follow(false);
    addEventListener('hashchange', () => follow(true));
  }

  // Copy prompt: a prompt for a coding agent with the reader's slider values,
  // built from the page itself, so every entry gets one. A page can add
  // reference code to it with a template:
  //   <script type="text/plain" id="fx-take" data-file="spring.js">…{{k}}…</script>
  // {{id}} is a knob's current value, {{id:f}} the same with a decimal point
  // (for GLSL). window.fxTakeVars(values) may add derived values.
  function take() {
    const shell = $('main.fx-page');
    if (!shell || document.documentElement.classList.contains('fx-embed')) return;
    const tpl = $('#fx-take');
    const clean = (s) => s.replace(/\s+/g, ' ').trim();
    const title = clean($('.fx-title')?.textContent || document.title);
    const slug = location.pathname.split('/').pop().replace(/\.html$/, '') || 'fx';
    const url = 'https://fx.yanisneverlies.com/' + slug;
    const rows = () => $$('.fx-knob', shell).map((r) => ({
      id: r.dataset.knob,
      label: clean(r.querySelector('span')?.textContent || ''),
      value: r.querySelector('input')?.value,
      shown: clean(r.querySelector('output')?.textContent || ''),
    }));
    const values = () => {
      const v = {};
      for (const r of rows()) if (r.id) v[r.id] = r.value;
      return Object.assign(v, window.fxTakeVars ? window.fxTakeVars({ ...v }) : {});
    };
    // A template can't hold a closing script tag, so pages write it as <\/script>.
    const code = () => tpl && tpl.textContent.replace(/^\n+|\s+$/g, '').replace(/<\\\/script>/g, '</' + 'script>').replace(/\{\{(\w+)(:f)?\}\}/g, (m, id, f) => {
      const v = values()[id];
      if (v == null) return m;
      return f && /^-?\d+$/.test(String(v)) ? v + '.0' : String(v);
    });
    const tipsOf = (sel) => $$(sel + ' .fx-tips > li', shell).map((li) => '- ' + clean(li.textContent)).join('\n');
    const prompt = () => {
      const knobs = rows().filter((r) => r.label).map((r) => `- ${r.label}: ${r.shown || r.value}`).join('\n');
      const good = tipsOf('.fx-verdict.is-good'), bad = tipsOf('.fx-verdict.is-bad');
      return [
        `Add this effect to my project: ${title}.`,
        clean($('.fx-def')?.textContent || ''),
        knobs && `Start from these settings, tuned by eye on ${url}:\n${knobs}`,
        good && `Do:\n${good}`,
        bad && `Avoid:\n${bad}`,
        `The maths and a live demo are on ${url}.`,
        'Use what my project already has (framework, styling, animation library). No new dependencies unless they save a lot of code. Honour prefers-reduced-motion.',
        tpl && `Working reference (${tpl.dataset.file}), with the settings above. Adapt it to my stack rather than starting from zero:\n\n\`\`\`\n${code()}\n\`\`\``,
      ].filter(Boolean).join('\n\n');
    };

    // The copy button from labs 002: label and check swap places on one
    // track, so the button never changes width.
    const ICON = '<svg class="fx-copy-icon" viewBox="0 0 16 16" fill="none"><rect x="5.25" y="5.25" width="8" height="8" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 3.6V3.5a1.25 1.25 0 0 0-1.25-1.25h-5.5A1.25 1.25 0 0 0 2.5 3.5V9a1.25 1.25 0 0 0 1.25 1.25h.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
    const copyButton = (name, text, cls = '') => {
      const btn = el('button', ('fx-copy ' + cls).trim());
      btn.type = 'button';
      btn.dataset.state = 'idle';
      btn.innerHTML = `<span class="fx-copy-track" aria-hidden="true">
        <span class="fx-copy-face" data-face="idle">${ICON}${name}</span>
        <span class="fx-copy-face" data-face="done"><svg class="fx-copy-check" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5 6.5 11.5 12.5 5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>Copied</span>
        <span class="fx-copy-face" data-face="error">Couldn’t copy</span>
      </span><span class="fx-sr" data-copy-label>${name}</span><span class="fx-sr" role="status"></span>`;
      const label = $('[data-copy-label]', btn), status = $('[role="status"]', btn);
      let timer;
      btn.addEventListener('click', async () => {
        clearTimeout(timer);
        let state = 'done';
        try { await navigator.clipboard.writeText(text()); } catch { state = 'error'; }
        btn.dataset.state = state;
        label.textContent = status.textContent = state === 'done' ? 'Copied' : 'Couldn’t copy';
        timer = setTimeout(() => {
          btn.dataset.state = 'idle';
          label.textContent = name;
          status.textContent = '';
        }, 1800);
      });
      return btn;
    };

    const btn = copyButton('Copy prompt', prompt);
    btn.title = 'A prompt for Claude, Cursor or Codex with your slider values' + (tpl ? ' and the code' : '');
    const row = el('div', 'fx-take');
    row.append(btn);
    ($('.fx-def', shell) || $('.fx-title', shell)).after(row);

    // The Code tab: the reference file, with the sliders' values in it.
    if (!tpl) return;
    const sec = el('section', 'fx-section fx-code');
    sec.id = 'code';
    sec.append(el('h2', 'fx-h', 'Code'));
    sec.append(el('p', 'fx-code-lede', (tpl.dataset.note || 'One file, no libraries.') + ' The values follow the sliders. MIT.'));
    const card = el('div', 'fx-code-card'), head = el('div', 'fx-code-head'), acts = el('div', 'fx-code-acts');
    const dl = el('button', 'fx-code-dl', 'Download');
    dl.type = 'button';
    dl.addEventListener('click', () => {
      const a = el('a');
      a.href = URL.createObjectURL(new Blob([code()], { type: 'text/plain' }));
      a.download = tpl.dataset.file;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    acts.append(dl, copyButton('Copy', code, 'is-small'));
    head.append(el('p', 'fx-code-name', tpl.dataset.file), acts);
    const pre = el('pre', 'fx-code-body');
    card.append(head, pre);
    sec.append(card);
    const before = $('#sources', shell);
    if (before) before.before(sec); else shell.append(sec);
    let queued = false;
    const render = () => { queued = false; pre.textContent = code(); };
    shell.addEventListener('input', () => { if (!queued) { queued = true; requestAnimationFrame(render); } });
    shell.addEventListener('click', (e) => { if (e.target.closest('button') && !e.target.closest('.fx-copy, .fx-code')) setTimeout(render, 0); });
    render();
  }

  const start = () => {
    knobNotes(); typeset(); wire();
    try { take(); } catch (e) { console.error(e); }
    // Whatever happens in bench(), the page must end up visible.
    try { bench(); } finally { document.documentElement.classList.add('fx-ready'); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
