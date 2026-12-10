/* The designer: step panels, layer list, preview interactions, undo/redo. */
(function (CK) {
  'use strict';
  const U = CK.u;
  const $ = (s, el = document) => el.querySelector(s);

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'value') el.value = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
    return el;
  }

  const UI = { S: null, sel: -1, drawingShape: false, undo: [], redo: [], code: '' };

  const KIND = { pipe: ['🖌️', 'Piped icing'], wet: ['🌀', 'Wet-on-wet'], spr: ['✨', 'Sprinkles'], candy: ['🍬', 'Candies'] };
  const L_ = (list) => Object.fromEntries(list);
  const PIPE_PATS = [['outline', 'Outline'], ['dots', 'Dots'], ['zigzag', 'Zigzag'], ['swirls', 'Swirls'], ['drizzle', 'Drizzle'], ['free', 'Freehand'], ['text', 'Text'], ['face', 'Face']];
  const WET_PATS = [['feather', 'Feathered'], ['hearts', 'Dragged hearts'], ['web', 'Spiderweb'], ['marble', 'Marbled']];
  const SPR_TYPES = [['non', 'Nonpareils'], ['jim', 'Jimmies'], ['conf', 'Confetti']];
  const SPR_LOCS = [['all', 'Everywhere'], ['edge', 'Edges only'], ['center', 'Center'], ['text', 'Text'], ['face', 'Face']];
  const CANDY_TYPES = [['mm', 'M&M-style'], ['kiss', 'Chocolate kisses'], ['pep', 'Crushed peppermint'], ['chip', 'Chocolate chips'], ['drag', 'Silver dragées'], ['redhot', 'Red hots']];
  const CANDY_LOCS = [['scatter', 'Scattered'], ['edge', 'Edges'], ['spots', 'Click to place'], ['text', 'Text'], ['face', 'Face']];
  const FACES = [['happy', '🙂 Happy'], ['wink', '😉 Wink'], ['surprised', '😮 Surprised'], ['sleepy', '😌 Sleepy'], ['gingerman', 'Face + buttons'], ['dapper', 'Bow tie'], ['buttons', 'Buttons only']];
  const BASES = [['none', 'None'], ['royal', 'Royal icing'], ['glaze', 'Glaze'], ['dipFull', 'Chocolate dip'], ['dipHalf', 'Half dipped'], ['dipCorner', 'Corner dipped'], ['sanding', 'Sanding sugar']];
  const COVS = [['full', 'Full'], ['inset', 'Inset from edge'], ['partial', 'Partial']];
  const WINDOWS = [['heart', '♥ Heart'], ['circle', '● Circle'], ['star', '★ Star']];

  /* ---------------- state changes & history ---------------- */
  const snapshot = () => JSON.stringify(CK.state.sanitize(UI.S));
  function save(s) { try { localStorage.setItem('ck-design', s); } catch (e) { /* private mode etc. */ } }
  function commit() {
    const s = snapshot();
    if (UI.undo[UI.undo.length - 1] !== s) {
      UI.undo.push(s);
      if (UI.undo.length > 150) UI.undo.shift();
      UI.redo = [];
    }
    save(s);
    scheduleCode();
    updateToolbar();
  }
  /** Structural change: mutate, record history, rebuild panels, redraw. */
  function change(fn, rebuild = true) {
    fn(UI.S);
    commit();
    if (rebuild) buildPanels();
    preview();
  }
  /** Live change while dragging a slider/typing: redraw only (commit happens on 'change'). */
  function live(fn) {
    fn(UI.S);
    preview();
    scheduleCode();
  }
  function jump(s) {
    UI.S = JSON.parse(s);
    if (UI.sel >= UI.S.layers.length) UI.sel = UI.S.layers.length - 1;
    save(s);
    refresh();
    scheduleCode();
  }
  UI.undoStep = () => { if (UI.undo.length > 1) { UI.redo.push(UI.undo.pop()); jump(UI.undo[UI.undo.length - 1]); } };
  UI.redoStep = () => { if (UI.redo.length) { const s = UI.redo.pop(); UI.undo.push(s); jump(s); } };
  UI.load = (S) => { UI.S = S; UI.sel = -1; UI.drawingShape = false; commit(); refresh(); };
  function refresh() { buildPanels(); preview(); updateToolbar(); }

  /* ---------------- preview ---------------- */
  let raf = 0;
  function preview() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      try { $('#cookie-svg').innerHTML = CK.render(UI.S, { uid: 'pv' }); } catch (e) { console.error(e); }
      updateHint();
      updateCaption();
    });
  }
  function updateCaption() {
    const m = UI.S.meta;
    $('#caption').textContent = m.cn ? `“${m.cn}”${m.n ? ' by ' + m.n : ''}` : m.n ? `${m.n}'s cookie` : '';
  }

  let codeTimer = 0, codeTok = 0;
  function scheduleCode() { clearTimeout(codeTimer); codeTimer = setTimeout(updateCode, 200); }
  async function updateCode() {
    const tok = ++codeTok;
    const code = await CK.state.encode(UI.S);
    if (tok !== codeTok) return;
    UI.code = code;
    const box = $('#code-box');
    if (box) box.value = code;
    const warn = $('#code-warn');
    if (warn) warn.hidden = code.length < 1800;
  }

  /* ---------------- toasts ---------------- */
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }
  UI.toast = toast;

  /* ---------------- controls ---------------- */
  function card(n, title, ...content) {
    return h('section', { class: 'step', 'aria-labelledby': 'step' + n },
      h('h2', { id: 'step' + n }, h('span', { class: 'num' }, n), title), ...content);
  }
  function field(label, ...ctl) {
    return h('div', { class: 'field' }, h('div', { class: 'flabel' }, label), ...ctl);
  }
  function tiles(opts, value, pick, cls = '') {
    return h('div', { class: 'tiles ' + cls }, opts.map(([v, label, icon]) =>
      h('button', { type: 'button', class: 'tile' + (v === value ? ' on' : ''), 'aria-pressed': String(v === value), onclick: () => pick(v) },
        icon ? h('span', { class: 'ico', html: icon }) : null, h('span', { class: 'tl' }, label))));
  }
  function seg(opts, value, pick) {
    return h('div', { class: 'seg', role: 'group' }, opts.map(([v, label]) =>
      h('button', { type: 'button', class: v === value ? 'on' : '', 'aria-pressed': String(v === value), onclick: () => pick(v) }, label)));
  }
  function slider(label, value, min, max, step, onLive, fmt, ends) {
    const out = h('span', { class: 'val' }, fmt ? fmt(value) : String(value));
    const inp = h('input', { type: 'range', min, max, step, value, 'aria-label': label });
    inp.addEventListener('input', () => { const v = +inp.value; out.textContent = fmt ? fmt(v) : String(v); onLive(v); });
    inp.addEventListener('change', commit);
    return h('label', { class: 'ctl slider' }, h('span', { class: 'lbl' }, label, out), inp,
      ends ? h('span', { class: 'ends' }, h('span', null, ends[0]), h('span', null, ends[1])) : null);
  }
  function colorRow(value, pick) {
    const all = [...new Set([...CK.palColors(UI.S, UI.S.pal || 'classic'), ...CK.EXTRA_COLORS])];
    const custom = h('input', { type: 'color', value, 'aria-label': 'Custom color' });
    custom.addEventListener('input', () => live(() => pick(custom.value, true)));
    custom.addEventListener('change', () => { commit(); buildPanels(); });
    return h('div', { class: 'swatches' },
      all.map((c) => h('button', { type: 'button', class: 'sw' + (c === value ? ' on' : ''), style: `--c:${c}`, title: c, 'aria-label': 'Color ' + c, onclick: () => change(() => pick(c)) })),
      h('label', { class: 'sw custom' + (all.includes(value) ? '' : ' on'), title: 'Pick any color', style: all.includes(value) ? '' : `--c:${value}` }, custom, h('span', { 'aria-hidden': 'true' }, '🎨')));
  }
  /** Palette picker: the presets plus "Custom". With Custom chosen, its six colors can be edited
   *  here. There is one custom palette per cookie, so an edit shows everywhere it is used. */
  function paletteRow(value, pick, small) {
    const pals = [...Object.entries(CK.palettes), ['custom', { name: CK.CUSTOM_PAL.name, colors: UI.S.cpal }]];
    const row = h('div', { class: 'palettes' + (small ? ' small' : '') }, pals.map(([k, p]) =>
      h('button', { type: 'button', class: 'pal' + (k === 'custom' ? ' custom' : '') + (k === value ? ' on' : ''), 'aria-pressed': String(k === value), onclick: () => pick(k) },
        h('span', { class: 'strip' }, p.colors.map((c) => h('i', { style: `background:${c}` }))), h('span', { class: 'pname' }, k === 'custom' ? '🎨 ' + p.name : p.name))));
    return value === 'custom' ? h('div', null, row, customEditor()) : row;
  }
  /** Six color pickers for the custom palette. Icing and wet-on-wet colors taken from a slot follow
   *  it when it changes; sprinkles and candies read the palette directly. */
  function customEditor() {
    return h('div', { class: 'cpal-edit' }, h('span', { class: 'lbl' }, 'Your colors'), h('div', { class: 'swatches' }, UI.S.cpal.map((c, i) => {
      let prev = c;
      const inp = h('input', { type: 'color', value: c, 'aria-label': `Custom palette color ${i + 1}` });
      const sw = h('label', { class: 'sw custom', title: 'Change color ' + (i + 1), style: `--c:${c}` }, inp);
      inp.addEventListener('input', () => {
        const v = inp.value.toLowerCase(), old = prev;
        prev = v;
        sw.style.setProperty('--c', v);
        document.querySelectorAll(`.pal.custom .strip i:nth-child(${i + 1})`).forEach((el) => { el.style.background = v; });
        live((S) => {
          S.cpal[i] = v;
          if (S.pal !== 'custom') return;
          S.layers.forEach((L) => {
            if (L.k === 'pipe' && L.col === old) L.col = v;
            if (L.k === 'wet') L.cols = L.cols.map((x) => (x === old ? v : x));
          });
          if (S.base.t === 'sanding' && S.base.col === old) S.base.col = v;
        });
      });
      inp.addEventListener('change', () => { commit(); buildPanels(); });
      return sw;
    })));
  }
  const reshuffle = (fn, label = '🎲 Regenerate Seed') => h('button', { type: 'button', class: 'btn ghost sm', onclick: () => change((S) => fn(S)) }, label);
  const note = (text) => h('p', { class: 'note' }, text);
  /** A small ⓘ that shows `text` on hover, keyboard focus, or tap. */
  let tipId = 0;
  function info(text) {
    const id = 'tip' + ++tipId;
    return h('span', { class: 'info' },
      h('button', { type: 'button', class: 'info-btn', 'aria-label': 'What does this do?', 'aria-describedby': id }, 'i'),
      h('span', { class: 'tip', role: 'tooltip', id }, text));
  }
  /** Step 4's 🎲 Regenerate Seed button for layer i, with an ⓘ saying what it changes. */
  const randomize = (i, tip) => h('div', { class: 'row' },
    reshuffle((S) => { S.layers[i].seed = CK.newSeed(); }),
    info(tip + ' Everything else stays the same. Undo brings the old one back.'));

  /* ---------------- step panels ---------------- */
  function doughPanel() {
    const S = UI.S;
    const opts = CK.state.DOUGHS.map((k) => [k, CK.render.DOUGH[k].name, `<span class="dot" style="background:${CK.render.doughColor(k, 0.42)}"></span>`]);
    return [
      tiles(opts, S.dough.t, (v) => change((S) => { S.dough.t = v; }), 'dough'),
      slider('Thickness', S.dough.th, 0, 1, 0.01, (v) => live((S) => { S.dough.th = v; }), (v) => (v < 0.2 ? 'Thin & crisp' : v < 0.45 ? 'Medium-thin' : v < 0.7 ? 'Medium-thick' : 'Thick & soft'), ['Thin & crisp', 'Thick & soft']),
      S.dough.t === 'linzer' ? field('Jam window', seg(WINDOWS, S.dough.win, (v) => change((S) => { S.dough.win = v; }))) : null,
    ];
  }

  function repositionPlaced(S) {
    const sh = CK.shapes.get(S.shape);
    S.layers.forEach((L) => {
      const mode = L.k === 'pipe' ? L.pat : L.loc;
      if (mode === 'text') Object.assign(L, sh.text, { r: 0 });
      if (mode === 'face') Object.assign(L, sh.face, { r: 0 });
    });
  }

  function shapePanel() {
    const S = UI.S;
    const opts = CK.shapes.ORDER.map((k) => [k, CK.shapes.CUTTERS[k].label, `<svg viewBox="30 30 340 340" aria-hidden="true"><path d="${CK.shapes.get({ c: k }).d}"/></svg>`]);
    const customIcon = S.shape.c === 'custom' ? `<svg viewBox="30 30 340 340" aria-hidden="true"><path d="${CK.shapes.get(S.shape).d}"/></svg>` : '<span class="pencil">✏️</span>';
    opts.push(['custom', S.shape.c === 'custom' ? 'Redraw yours' : 'Draw your own', customIcon]);
    return [
      tiles(opts, S.shape.c, (v) => {
        if (v === 'custom') { UI.drawingShape = true; updateHint(); $('#preview').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
        UI.drawingShape = false;
        change((S) => { S.shape.c = v; S.shape.pts = null; repositionPlaced(S); });
      }, 'cutters'),
      slider('Size', S.shape.sz, 0, 1, 0.01, (v) => live((S) => { S.shape.sz = v; }), (v) => `${CK.render.inches(v)}″ across`),
      slider('Rotation', S.shape.rot, -180, 180, 1, (v) => live((S) => { S.shape.rot = v; }), (v) => `${Math.round(v)}°`),
    ];
  }

  function applyPalette(key) {
    change((S) => {
      S.pal = key;
      const P = CK.palColors(S, key);
      let pi = 0;
      S.layers.forEach((L) => {
        if (L.k === 'pipe') L.col = P[pi++ % P.length];
        if (L.k === 'wet') L.cols = [P[0], P[1]];
        if (L.k === 'spr' || L.k === 'candy') L.pal = key;
      });
      if (S.base.t === 'sanding') S.base.col = P[0];
    });
  }

  function basePanel() {
    const S = UI.S, b = S.base;
    const isDip = (t) => !!t && t.startsWith('dip');
    const out = [
      field('Color palette', paletteRow(S.pal, applyPalette)),
      field('Base coat', tiles(BASES, b.t, (v) => change((S) => {
        const was = S.base.t;
        S.base.t = v;
        if (isDip(v) && !isDip(was)) S.base.col = '#4a2a1a';
        else if (!isDip(v) && (isDip(was) || !was || was === 'none' || was === 'sanding')) S.base.col = v === 'sanding' ? CK.palColors(S, S.pal || 'classic')[0] : '#fbf7ef';
      }), 'small')),
    ];
    if (b.t && b.t !== 'none') {
      out.push(field(isDip(b.t) ? 'Chocolate' : b.t === 'sanding' ? 'Sugar color' : 'Icing color', colorRow(b.col, (c) => { UI.S.base.col = c; })));
      out.push(field('Coverage', seg(COVS, b.cov, (v) => change((S) => { S.base.cov = v; }))));
      if (b.cov === 'partial' || b.t === 'dipHalf' || b.t === 'dipCorner' || b.t === 'sanding') {
        const what = [];
        if (b.cov === 'partial') what.push('the shape of the partial icing');
        if (b.t === 'dipHalf' || b.t === 'dipCorner') what.push('the wiggle and drips of the chocolate line');
        if (b.t === 'sanding') what.push('how the sugar crystals are scattered');
        out.push(h('div', { class: 'row' },
          reshuffle((S) => { S.base.seed = CK.newSeed(); }),
          info(`Picks a new random layout for ${what.join(' and ')}. Your colors and choices stay the same, and the dough texture is regenerated with the new seed. Undo brings the old one back.`)));
      }
    }
    return out;
  }

  function placeControls(L, i, mode) {
    const lv = (fn) => live((S) => fn(S.layers[i]));
    const out = [];
    if (mode === 'text') {
      const ta = h('textarea', { rows: 2, maxlength: 30, class: 'txt', 'aria-label': 'Text', spellcheck: 'false', value: L.txt });
      ta.addEventListener('input', () => lv((L) => { L.txt = ta.value; }));
      ta.addEventListener('change', commit);
      // emoji can be two characters long, so only insert one if it fits whole (30 max)
      const ins = (ch) => h('button', { type: 'button', class: 'btn ghost sm', title: 'Add ' + ch, onclick: () => {
        if ((ta.value + ch).length > 30) { toast('That’s as much text as fits!'); return; }
        ta.value += ch; lv((L) => { L.txt = ta.value; }); commit();
      } }, ch);
      out.push(field('Your text', ta, h('div', { class: 'row' }, ['♥', '★', '❄', '🎄', '⛄', '🎁', '🔔'].map(ins)),
        h('span', { class: 'note' }, 'Letters A–Z, numbers, ! ? & + - . , and the symbols above. Enter for a new line.')));
    } else {
      out.push(field('Face', tiles(FACES, L.face, (v) => change((S) => { S.layers[i].face = v; }), 'small')));
    }
    out.push(slider(mode === 'text' ? 'Letter size' : 'Face size', L.s, 8, 120, 1, (v) => lv((L) => { L.s = v; })));
    out.push(slider('Tilt', L.r, -180, 180, 1, (v) => lv((L) => { L.r = v; }), (v) => `${Math.round(v)}°`));
    out.push(note('✋ Drag on the cookie to move it.'));
    return out;
  }

  function layerBody(L, i) {
    const set = (fn) => change((S) => fn(S.layers[i]));
    const lv = (fn) => live((S) => fn(S.layers[i]));
    const out = [];
    if (L.k === 'pipe') {
      out.push(field('Pattern', tiles(PIPE_PATS, L.pat, (v) => set((L) => {
        if ((v === 'text' || v === 'face') && v !== L.pat) Object.assign(L, CK.shapes.get(UI.S.shape)[v], { r: 0 });
        L.pat = v;
      }), 'small')));
      out.push(field('Icing color', colorRow(L.col, (c) => { UI.S.layers[i].col = c; })));
      out.push(slider('Line width', L.w, 2, 14, 0.5, (v) => lv((L) => { L.w = v; }), (v) => (v <= 3.5 ? 'Fine tip' : v <= 7 ? 'Medium' : 'Thick')));
      if (['outline', 'dots', 'zigzag'].includes(L.pat)) out.push(slider('Distance from edge', L.ins, 4, 40, 1, (v) => lv((L) => { L.ins = v; }), (v) => `${Math.round(v)}`));
      if (['swirls', 'drizzle'].includes(L.pat)) out.push(slider('Amount', L.dens, 0, 1, 0.01, (v) => lv((L) => { L.dens = v; }), (v) => (v < 0.33 ? 'A little' : v < 0.66 ? 'Some' : 'Lots')),
        randomize(i, L.pat === 'swirls' ? 'Picks new random spots, sizes and spin directions for the swirls.' : 'Picks a new random angle and wobble for the drizzle lines.'));
      if (L.pat === 'free') {
        out.push(note('🖌️ Draw on the cookie to pipe icing.'));
        out.push(h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn ghost sm', disabled: !L.free.length, onclick: () => set((L) => { L.free.pop(); }) }, '↶ Undo last stroke'),
          h('button', { type: 'button', class: 'btn ghost sm', disabled: !L.free.length, onclick: () => set((L) => { L.free = []; }) }, '🧽 Clear')));
      }
      if (L.pat === 'text' || L.pat === 'face') out.push(...placeControls(L, i, L.pat));
    } else if (L.k === 'wet') {
      if (!UI.S.base.t || UI.S.base.t === 'none') out.push(note('💡 Wet-on-wet is piped into a wet base coat. Pick royal icing or glaze in step 3 for the best look.'));
      out.push(field('Technique', tiles(WET_PATS, L.pat, (v) => set((L) => { L.pat = v; }), 'small')));
      out.push(field('Color 1', colorRow(L.cols[0], (c) => { UI.S.layers[i].cols[0] = c; })));
      out.push(field('Color 2', colorRow(L.cols[1], (c) => { UI.S.layers[i].cols[1] = c; })));
      out.push(slider('Spacing', L.dens, 0, 1, 0.01, (v) => lv((L) => { L.dens = v; }), (v) => (v < 0.33 ? 'Wide' : v < 0.66 ? 'Medium' : 'Tight')));
      if (L.pat === 'feather' || L.pat === 'marble') out.push(slider('Direction', L.ang, -90, 90, 1, (v) => lv((L) => { L.ang = v; }), (v) => `${Math.round(v)}°`));
      // dragged hearts are evenly spaced, with nothing random to change
      if (L.pat !== 'hearts') out.push(randomize(i, {
        feather: 'Moves where the drag lines cut across the stripes.',
        web: 'Turns the web so the drag lines fall in new places.',
        marble: 'Picks new places for the color bands and a new swirl.',
      }[L.pat]));
    } else if (L.k === 'spr') {
      out.push(field('Type', tiles(SPR_TYPES, L.typ, (v) => set((L) => { L.typ = v; }), 'small')));
      if (L.typ !== 'non') out.push(slider('Sprinkle size', L.sz, 0.5, 2, 0.05, (v) => lv((L) => { L.sz = v; }), (v) => (v < 0.8 ? 'Small' : v < 1.2 ? 'Regular' : v < 1.6 ? 'Big' : 'Jumbo'), ['Small', 'Jumbo']));
      out.push(field('Colors', paletteRow(L.pal, (v) => set((L) => { L.pal = v; }), true)));
      out.push(field('Where', seg(SPR_LOCS, L.loc, (v) => set((L) => {
        if ((v === 'text' || v === 'face') && v !== L.loc) Object.assign(L, CK.shapes.get(UI.S.shape)[v], { r: 0 });
        L.loc = v;
      }))));
      out.push(slider('Density', L.dens, 0, 1, 0.01, (v) => lv((L) => { L.dens = v; }), (v) => (v < 0.33 ? 'Light' : v < 0.66 ? 'Medium' : 'Heavy')));
      if (L.loc === 'text' || L.loc === 'face') out.push(...placeControls(L, i, L.loc));
      out.push(randomize(i, (L.loc === 'text' || L.loc === 'face'
        ? 'Re-sprinkles along the same lines: each sprinkle lands in a slightly different spot'
        : 'Scatters the sprinkles again: each one lands in a new random spot') + ', with a new color from its palette.'));
    } else {
      out.push(field('Candy', tiles(CANDY_TYPES, L.typ, (v) => set((L) => { L.typ = v; }), 'small')));
      if (L.typ === 'mm') out.push(field('Colors', paletteRow(L.pal, (v) => set((L) => { L.pal = v; }), true)));
      out.push(field('Where', seg(CANDY_LOCS, L.loc, (v) => set((L) => {
        if ((v === 'text' || v === 'face') && v !== L.loc) Object.assign(L, CK.shapes.get(UI.S.shape)[v], { r: 0 });
        L.loc = v;
      }))));
      if (L.loc === 'scatter' || L.loc === 'edge') out.push(slider(L.typ === 'pep' ? 'Handfuls' : 'How many', L.n, 1, 60, 1, (v) => lv((L) => { L.n = v; })));
      if (L.loc === 'spots') {
        out.push(note('🍬 Click the cookie to place a candy. Click one again to remove it.'));
        out.push(h('button', { type: 'button', class: 'btn ghost sm', disabled: !L.spots.length, onclick: () => set((L) => { L.spots = []; }) }, '🧽 Clear candies'));
      }
      if (L.loc === 'text' || L.loc === 'face') out.push(...placeControls(L, i, L.loc));
      // Silver dragées and red hots placed along text or a face have nothing random to change
      const look = { mm: 'new colors from the palette', kiss: 'a new tilt for each kiss', chip: 'a new tilt for each chip', pep: 'new crushed shapes and colors' }[L.typ];
      if (L.loc === 'scatter' || L.loc === 'edge') out.push(randomize(i, `Scatters the candies in new random spots${look ? ', with ' + look : ''}.`));
      else if (L.loc !== 'spots' && look) out.push(randomize(i, `Keeps the candies where they are and gives them ${look}.`));
    }
    return out;
  }

  function summary(L) {
    if (L.k === 'pipe') return L_(PIPE_PATS)[L.pat];
    if (L.k === 'wet') return L_(WET_PATS)[L.pat];
    if (L.k === 'spr') return `${L_(SPR_TYPES)[L.typ]} · ${L_(SPR_LOCS)[L.loc].toLowerCase()}`;
    return `${L_(CANDY_TYPES)[L.typ]} · ${L_(CANDY_LOCS)[L.loc].toLowerCase()}`;
  }

  function decoPanel() {
    const S = UI.S;
    const full = S.layers.length >= CK.state.MAX_LAYERS;
    const add = h('div', { class: 'add-row' }, Object.entries(KIND).map(([k, [ic, name]]) =>
      h('button', { type: 'button', class: 'btn add', disabled: full, onclick: () => { UI.sel = UI.S.layers.length; change((S) => { S.layers.push(CK.state.newLayer(k, S)); }); } }, h('span', { 'aria-hidden': 'true' }, ic), ' + ', name)));
    const op = (label, title, fn, disabled) => h('button', {
      type: 'button', class: 'op', title, 'aria-label': title, disabled,
      onclick: (e) => { e.stopPropagation(); fn(); },
    }, label);
    const list = S.layers.map((L, i) => {
      const sel = i === UI.sel;
      const head = h('div', {
        class: 'layer-head', role: 'button', tabindex: '0', 'aria-expanded': String(sel),
        onclick: () => { UI.sel = sel ? -1 : i; UI.drawingShape = false; buildPanels(); updateHint(); },
        onkeydown: (e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.currentTarget.click(); } },
      },
      h('span', { class: 'lic', 'aria-hidden': 'true' }, KIND[L.k][0]),
      h('span', { class: 'lname' }, KIND[L.k][1], h('small', null, summary(L))),
      h('span', { class: 'ops' },
        op('▲', 'Move under the layer before', () => { change((S) => { const [x] = S.layers.splice(i, 1); S.layers.splice(i - 1, 0, x); }); }, i === 0),
        op('▼', 'Move on top of the layer after', () => { change((S) => { const [x] = S.layers.splice(i, 1); S.layers.splice(i + 1, 0, x); }); }, i === S.layers.length - 1),
        op(L.on ? '👁' : '🙈', L.on ? 'Hide layer' : 'Show layer', () => change((S) => { S.layers[i].on = S.layers[i].on ? 0 : 1; })),
        op('🗑', 'Delete layer', () => { if (UI.sel === i) UI.sel = -1; else if (UI.sel > i) UI.sel--; change((S) => { S.layers.splice(i, 1); }); })));
      return h('div', { class: 'layer' + (sel ? ' sel' : '') + (L.on ? '' : ' off') }, head, sel ? h('div', { class: 'layer-body' }, layerBody(L, i)) : null);
    });
    return [
      add,
      S.layers.length ? h('div', { class: 'layers' }, list) : note('No decorations yet. Add some! 🎄'),
      S.layers.length > 1 ? note('Layers are added in order, so later ones sit on top.') : null,
    ];
  }

  function bakePanel() {
    const S = UI.S;
    const done = (v) => (v < 0.12 ? 'Barely baked' : v < 0.3 ? 'Soft & pale' : v < 0.55 ? 'Golden' : v < 0.72 ? 'Well done' : v < 0.88 ? 'Extra crispy' : 'Charcoal 🔥');
    const out = [
      slider('Doneness', S.bake, 0, 1, 0.01, (v) => live((S) => { S.bake = v; }), done, ['Underbaked', 'Burnt']),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!S.bite.on, onchange: (e) => change((S) => { S.bite.on = e.target.checked ? 1 : 0; }) }), ' Take a bite! 😋'),
    ];
    if (S.bite.on) {
      out.push(slider('Bite spot', S.bite.a, -180, 180, 1, (v) => live((S) => { S.bite.a = v; }), () => ''));
      out.push(slider('Bite size', S.bite.sz, 0, 1, 0.01, (v) => live((S) => { S.bite.sz = v; }), (v) => (v < 0.33 ? 'Nibble' : v < 0.66 ? 'Bite' : 'Chomp'), ['Nibble', 'Chomp']));
      out.push(reshuffle((S) => { S.bite.seed = CK.newSeed(); }, '🎲 New crumbs'));
    }
    return out;
  }

  function rsvpPanel() {
    const S = UI.S, host = CK.config.HOST_NAME || 'the host';
    const input = (key, label, ph) => {
      const el = h('input', { type: 'text', maxlength: 40, value: S.meta[key], placeholder: ph, id: 'rsvp-' + key, autocomplete: key === 'n' ? 'name' : 'off' });
      el.addEventListener('input', () => { live((S) => { S.meta[key] = el.value; }); el.classList.remove('bad'); });
      el.addEventListener('change', commit);
      return h('label', { class: 'ctl text' }, h('span', { class: 'lbl' }, label), el);
    };
    const box = h('input', { id: 'code-box', class: 'code-box', readonly: true, value: UI.code, 'aria-label': 'Your cookie code', onclick: (e) => e.target.select(), onfocus: (e) => e.target.select() });
    const copyBtn = h('button', { type: 'button', class: 'btn big', id: 'btn-copy' }, '📋 Copy cookie');
    copyBtn.addEventListener('click', async () => {
      if (!checkNames()) return;
      const code = await CK.state.encode(UI.S);
      if (await CK.exporter.copy(code)) {
        copyBtn.textContent = 'Copied! ✓';
        toast(`Copied! Now paste it in a message to ${host} 🎄`);
        setTimeout(() => { copyBtn.textContent = '📋 Copy cookie'; }, 2200);
      } else {
        box.focus();
        toast('Couldn’t copy automatically. The code is selected: press Ctrl+C (⌘C on a Mac).');
      }
    });
    const emailBtn = CK.config.HOST_EMAIL ? h('button', { type: 'button', class: 'btn big green', onclick: async () => {
      if (!checkNames()) return;
      const code = await CK.state.encode(UI.S);
      location.href = CK.exporter.mailto(CK.state.sanitize(UI.S), code);
    } }, '✉️ Email my RSVP') : null;
    const more = h('div', { class: 'more' },
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn ghost sm', onclick: () => CK.exporter.downloadPNG(UI.S).catch(() => toast('Sorry, the PNG download failed in this browser.')) }, '🖼️ Download PNG'),
        h('button', { type: 'button', class: 'btn ghost sm', onclick: () => CK.exporter.downloadSVG(UI.S) }, '📐 Download SVG'),
        h('button', { type: 'button', class: 'btn ghost sm', onclick: async () => { const ok = await CK.exporter.copy(CK.exporter.shareLink(await CK.state.encode(UI.S))); toast(ok ? 'Link copied! 🔗' : 'Couldn’t copy the link.'); } }, '🔗 Copy link to this cookie'),
        h('button', { type: 'button', class: 'btn ghost sm', onclick: openImport }, '📥 Import a cookie code')));
    return [
      h('div', { class: 'two' }, input('n', 'Your name', 'e.g. Jamie'), input('cn', 'Name your cookie', 'e.g. The Frosty Fred')),
      h('p', { class: 'instr' }, 'Click ', h('b', null, 'Copy cookie'), ` and send it to ${host} (text, email, however you like)`,
        emailBtn ? [' or click ', h('b', null, 'Email my RSVP'), ' to send it by email.'] : '.'),
      box,
      h('p', { class: 'note warn', id: 'code-warn', hidden: UI.code.length < 1800 }, 'This is a big cookie! The code is long, so copying it is safer than the email button.'),
      h('div', { class: 'row big-row' }, copyBtn, emailBtn),
      h('p', { class: 'err', id: 'rsvp-err', role: 'alert' }),
      more,
    ];
  }

  function checkNames() {
    const m = UI.S.meta, err = $('#rsvp-err');
    if (!CK.state.ready(UI.S)) {
      err.textContent = `Your plate is empty! Pick a dough (step 1) and a shape (step 2) first.`;
      return false;
    }
    const missing = [];
    if (!m.n.trim()) { missing.push('your name'); $('#rsvp-n').classList.add('bad'); }
    if (!m.cn.trim()) { missing.push('a name for your cookie'); $('#rsvp-cn').classList.add('bad'); }
    if (missing.length) {
      err.textContent = `Please add ${missing.join(' and ')} first.`;
      (m.n.trim() ? $('#rsvp-cn') : $('#rsvp-n')).focus();
      return false;
    }
    err.textContent = '';
    return true;
  }

  function buildPanels() {
    $('#steps').replaceChildren(
      card(1, 'Pick your dough', ...doughPanel()),
      card(2, 'Cut a shape', ...shapePanel()),
      card(3, 'Colors & base coat', ...basePanel()),
      card(4, 'Decorate', ...decoPanel()),
      card(5, 'Bake it (and maybe take a bite)', ...bakePanel()),
      card(6, 'RSVP with your cookie', ...rsvpPanel()),
    );
  }

  /* ---------------- import dialog ---------------- */
  function openImport() {
    const dlg = $('#import-dlg');
    $('#import-text').value = '';
    $('#import-err').textContent = '';
    dlg.showModal();
  }
  async function doImport(e) {
    e.preventDefault();
    try {
      const S = await CK.state.decode($('#import-text').value);
      $('#import-dlg').close();
      UI.load(S);
      toast('Cookie loaded! 🍪');
    } catch (err) {
      $('#import-err').textContent = 'That doesn’t look like a complete cookie code. Codes start with “CK1.”';
    }
  }

  /* ---------------- preview interactions ---------------- */
  function mode() {
    if (UI.drawingShape) return 'shape';
    const L = UI.S.layers[UI.sel];
    if (!L || !L.on) return null;
    if (L.k === 'pipe' && L.pat === 'free') return 'free';
    if (L.k === 'candy' && L.loc === 'spots') return 'spots';
    const m = L.k === 'pipe' ? L.pat : L.loc;
    if ((m === 'text' || m === 'face') && L.k !== 'wet') return 'move';
    return null;
  }
  const HINTS = {
    shape: '✏️ Draw your cookie’s outline in one stroke on the plate.',
    free: '🖌️ Draw on the cookie to pipe icing.',
    spots: '🍬 Click to place candies. Click one again to remove it.',
    move: '✋ Drag to move it around the cookie.',
  };
  function updateHint() {
    const m = mode(), hint = $('#hint');
    $('#overlay').classList.toggle('active', !!m);
    $('#overlay').dataset.mode = m || '';
    hint.replaceChildren();
    if (m) hint.append(HINTS[m]);
    else if (!CK.state.ready(UI.S)) hint.append(UI.S.dough.t ? '✂️ Now cut a shape in step 2.' : UI.S.shape.c ? '🧈 Now pick a dough in step 1.' : '🍪 Pick a dough and a shape to start your cookie.');
    if (m === 'shape') hint.append(' ', h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { UI.drawingShape = false; updateHint(); } }, 'Cancel'));
  }

  function setupPreview() {
    const ov = $('#overlay'), ink = $('#ink');
    const toView = (e) => {
      const p = ov.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      const q = p.matrixTransform(ov.getScreenCTM().inverse());
      return [q.x, q.y];
    };
    const toLocal = ([x, y]) => {
      const s = CK.render.scale(UI.S.shape.sz), a = -UI.S.shape.rot * Math.PI / 180;
      const dx = x - 200, dy = y - 200;
      return [200 + (dx * Math.cos(a) - dy * Math.sin(a)) / s, 200 + (dx * Math.sin(a) + dy * Math.cos(a)) / s];
    };
    const showInk = (pts) => {
      ink.setAttribute('d', U.poly(pts));
      const L = UI.S.layers[UI.sel];
      const w = UI.drawingShape ? 3 : (L && L.w ? L.w * CK.render.scale(UI.S.shape.sz) : 4);
      ink.setAttribute('stroke-width', w);
      ink.setAttribute('stroke', UI.drawingShape ? '#c8102e' : (L && L.col) || '#fff');
    };
    let drag = null;
    ov.addEventListener('pointerdown', (e) => {
      const m = mode();
      if (!m) return;
      e.preventDefault();
      try { ov.setPointerCapture(e.pointerId); } catch (err) { /* synthetic or already-released pointer */ }
      const v = toView(e);
      if (m === 'shape' || m === 'free') { drag = { m, view: [v], local: [toLocal(v)] }; showInk(drag.view); }
      else if (m === 'spots') {
        const p = toLocal(v);
        change((S) => {
          const L = S.layers[UI.sel];
          const k = L.spots.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 12);
          if (k >= 0) L.spots.splice(k, 1);
          else if (L.spots.length < 60) L.spots.push([Math.round(p[0]), Math.round(p[1])]);
          else toast('That’s plenty of candy! (60 max)');
        });
      } else if (m === 'move') {
        const L = UI.S.layers[UI.sel];
        drag = { m, p0: toLocal(v), x0: L.x, y0: L.y };
        ov.classList.add('grabbing');
      }
    });
    ov.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const v = toView(e);
      if (drag.m === 'move') {
        const p = toLocal(v);
        live((S) => {
          const L = S.layers[UI.sel];
          L.x = Math.round(U.clamp(drag.x0 + p[0] - drag.p0[0], 0, 400));
          L.y = Math.round(U.clamp(drag.y0 + p[1] - drag.p0[1], 0, 400));
        });
      } else {
        const last = drag.view[drag.view.length - 1];
        if (Math.hypot(v[0] - last[0], v[1] - last[1]) < 1.5) return;
        drag.view.push(v);
        drag.local.push(toLocal(v));
        showInk(drag.view);
      }
    });
    const end = () => {
      if (!drag) return;
      const d = drag;
      drag = null;
      ov.classList.remove('grabbing');
      if (d.m === 'move') { commit(); return; }
      if (d.m === 'free') {
        const pts = U.simplify(d.local, 0.7).map((p) => [Math.round(p[0]), Math.round(p[1])]);
        const L = UI.S.layers[UI.sel];
        const total = L.free.reduce((a, s) => a + s.length, 0);
        if (total + pts.length > CK.state.MAX_FREE_PTS) toast('That’s a lot of icing! Clear some strokes to draw more.');
        else change((S) => { S.layers[UI.sel].free.push(pts); });
        // keep the ink visible until the new render lands
        requestAnimationFrame(() => requestAnimationFrame(() => showInk([])));
        return;
      }
      showInk([]);
      const pts = CK.shapes.fromDrawing(d.view);
      if (!pts) { toast('Draw a bigger shape: one stroke all the way around.'); return; }
      UI.drawingShape = false;
      change((S) => { S.shape.c = 'custom'; S.shape.pts = pts; S.shape.rot = 0; repositionPlaced(S); });
      toast('Nice shape! ✂️');
    };
    ov.addEventListener('pointerup', end);
    ov.addEventListener('pointercancel', end);
  }

  /* ---------------- toolbar ---------------- */
  function updateToolbar() {
    $('#btn-undo').disabled = UI.undo.length < 2;
    $('#btn-redo').disabled = !UI.redo.length;
  }
  function setupToolbar() {
    $('#btn-undo').addEventListener('click', UI.undoStep);
    $('#btn-redo').addEventListener('click', UI.redoStep);
    $('#btn-surprise').addEventListener('click', () => {
      const S = CK.state.random();
      S.meta = Object.assign({}, UI.S.meta);
      S.cpal = UI.S.cpal.slice();
      UI.load(S);
    });
    $('#btn-reset').addEventListener('click', () => {
      if (!confirm('Start over with an empty plate?')) return;
      const S = CK.state.blank();
      S.meta = Object.assign({}, UI.S.meta);
      S.cpal = UI.S.cpal.slice();
      UI.load(S);
    });
    document.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (e.target.closest('input, textarea, select') && e.target.type !== 'range') return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); UI.undoStep(); }
      else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); UI.redoStep(); }
    });
    $('#import-form').addEventListener('submit', doImport);
    $('#import-cancel').addEventListener('click', () => $('#import-dlg').close());
  }

  UI.init = function (S) {
    UI.S = S;
    UI.undo = [snapshot()];
    UI.redo = [];
    setupPreview();
    setupToolbar();
    refresh();
    scheduleCode();
  };

  CK.ui = UI;
})(window.CK = window.CK || {});
