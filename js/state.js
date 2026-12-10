/* The cookie design model: defaults, validation, and the shareable cookie code.
 *
 * Keys are kept short because they end up in cookie codes. Never rename a key
 * or an enum value once guests have RSVP'd, or old codes will stop matching. */
(function (CK) {
  'use strict';

  const DOUGHS = ['sugar', 'ginger', 'short', 'choc', 'snicker', 'linzer'];
  const WINDOWS = ['heart', 'circle', 'star'];
  const BASES = ['none', 'royal', 'glaze', 'dipFull', 'dipHalf', 'dipCorner', 'sanding'];
  const COVS = ['full', 'inset', 'partial'];
  const KINDS = ['pipe', 'wet', 'spr', 'candy'];
  const PIPE_PATS = ['outline', 'dots', 'zigzag', 'swirls', 'drizzle', 'free', 'text', 'face'];
  const WET_PATS = ['feather', 'hearts', 'web', 'marble'];
  const SPR_TYPES = ['non', 'jim', 'conf'];
  const SPR_LOCS = ['all', 'edge', 'center', 'text', 'face'];
  const CANDY_TYPES = ['mm', 'kiss', 'pep', 'chip', 'drag', 'redhot'];
  const CANDY_LOCS = ['scatter', 'edge', 'spots', 'text', 'face'];
  const MAX_LAYERS = 12;
  const MAX_FREE_PTS = 700;

  /* ---------- validators: anything malformed falls back to a default ---------- */
  const num = (v, min, max, def, dec = 3) => {
    if (typeof v !== 'number' || !isFinite(v)) return def;
    const p = Math.pow(10, dec);
    return Math.round(Math.min(max, Math.max(min, v)) * p) / p;
  };
  const en = (v, list, def) => (list.includes(v) ? v : def);
  const col = (v, def) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : def);
  const str = (v, max, multiline) => {
    if (typeof v !== 'string') return '';
    const re = multiline ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g;
    return v.replace(re, '').slice(0, max);
  };
  const seed = (v) => (Number.isInteger(v) && v > 0 && v < 2147483647 ? v : 1);
  const pt = (p) => (Array.isArray(p) && p.length === 2 ? [num(p[0], -50, 450, 200, 0), num(p[1], -50, 450, 200, 0)] : null);
  const pts = (v, max) => (Array.isArray(v) ? v.slice(0, max).map(pt).filter(Boolean) : []);
  const palKey = (v) => en(v, Object.keys(CK.palettes).concat('custom'), 'classic');
  const cpal = (v) => CK.CUSTOM_PAL.colors.map((d, i) => col(Array.isArray(v) ? v[i] : null, d));

  function layer(l) {
    if (!l || typeof l !== 'object') return null;
    const k = en(l.k, KINDS, null);
    if (!k) return null;
    const L = {
      k,
      on: l.on === 0 ? 0 : 1,
      seed: seed(l.seed),
      x: num(l.x, 0, 400, 200, 0),
      y: num(l.y, 0, 400, 200, 0),
      s: num(l.s, 5, 200, 30, 0),
      r: num(l.r, -180, 180, 0, 0),
      txt: str(l.txt, 30, true),
      face: en(l.face, CK.shapes.FACES, 'happy'),
      dens: num(l.dens, 0, 1, 0.5, 2),
    };
    if (k === 'pipe') {
      L.pat = en(l.pat, PIPE_PATS, 'outline');
      L.col = col(l.col, '#c8102e');
      L.w = num(l.w, 2, 14, 5, 1);
      L.ins = num(l.ins, 4, 40, 12, 0);
      let budget = MAX_FREE_PTS;
      L.free = (Array.isArray(l.free) ? l.free : []).slice(0, 80).map((s) => {
        const p = pts(s, budget);
        budget -= p.length;
        return p;
      }).filter((s) => s.length);
    } else if (k === 'wet') {
      L.pat = en(l.pat, WET_PATS, 'feather');
      const c = Array.isArray(l.cols) ? l.cols : [];
      L.cols = [col(c[0], '#c8102e'), col(c[1], '#1b6b3a')];
      L.ang = num(l.ang, -90, 90, 0, 0);
    } else if (k === 'spr') {
      L.typ = en(l.typ, SPR_TYPES, 'non');
      L.sz = num(l.sz, 0.5, 2, 1, 2); // piece size for jimmies & confetti; codes without it read as 1
      L.loc = en(l.loc, SPR_LOCS, 'all');
      L.pal = palKey(l.pal);
    } else {
      L.typ = en(l.typ, CANDY_TYPES, 'mm');
      L.loc = en(l.loc, CANDY_LOCS, 'scatter');
      L.pal = palKey(l.pal);
      L.n = num(l.n, 1, 60, 10, 0);
      L.spots = pts(l.spots, 60);
    }
    return L;
  }

  /* Dough, cutter, base coat and palette may be null: "not chosen yet" (a blank
   * cookie). Only an explicit null counts; a missing or invalid value still
   * falls back to the default, so older codes read exactly as before. */
  const opt = (v, fn) => (v === null ? null : fn(v));

  /** Returns a clean, complete, valid design from anything (even garbage). */
  function sanitize(o) {
    o = o && typeof o === 'object' ? o : {};
    const d = o.dough || {}, sh = o.shape || {}, b = o.base || {}, bi = o.bite || {}, m = o.meta || {};
    const cutters = CK.shapes.ORDER.concat('custom');
    const S = {
      v: 1,
      pal: opt(o.pal, palKey),
      cpal: cpal(o.cpal),
      dough: { t: opt(d.t, (v) => en(v, DOUGHS, 'sugar')), th: num(d.th, 0, 1, 0.5, 2), win: en(d.win, WINDOWS, 'heart') },
      shape: { c: opt(sh.c, (v) => en(v, cutters, 'star')), pts: null, sz: num(sh.sz, 0, 1, 0.7, 2), rot: num(sh.rot, -180, 180, 0, 0) },
      base: { t: opt(b.t, (v) => en(v, BASES, 'royal')), col: col(b.col, '#fbf7ef'), cov: en(b.cov, COVS, 'inset'), seed: seed(b.seed) },
      layers: (Array.isArray(o.layers) ? o.layers : []).map(layer).filter(Boolean).slice(0, MAX_LAYERS),
      bake: num(o.bake, 0, 1, 0.45, 2),
      bite: { on: bi.on ? 1 : 0, a: num(bi.a, -180, 180, -40, 0), sz: num(bi.sz, 0, 1, 0.5, 2), seed: seed(bi.seed) },
      meta: { n: str(m.n, 40), cn: str(m.cn, 40) },
    };
    if (S.shape.c === 'custom') {
      const p = pts(sh.pts, 120);
      if (p.length >= 3) S.shape.pts = p; else S.shape.c = 'star';
    }
    return S;
  }

  /* ---------- new things ---------- */
  function newLayer(k, S) {
    const pal = S.pal || 'classic';
    const P = CK.palColors(S, pal);
    const sh = CK.shapes.get(S.shape);
    const L = { k, seed: CK.newSeed(), x: sh.text.x, y: sh.text.y, s: sh.text.s, r: 0, txt: 'JOY', face: S.shape.c === 'gingerman' ? 'gingerman' : 'happy', dens: 0.5 };
    if (k === 'pipe') Object.assign(L, { pat: 'outline', col: P[0], w: 5, ins: 12, free: [] });
    if (k === 'wet') Object.assign(L, { pat: 'feather', cols: [P[0], P[1]], ang: 0 });
    if (k === 'spr') Object.assign(L, { typ: 'non', loc: 'all', pal });
    if (k === 'candy') Object.assign(L, { typ: 'mm', loc: 'scatter', pal, n: 10, spots: [] });
    return layer(L);
  }

  /** An empty plate: nothing chosen in any step yet. */
  function blank() {
    return sanitize({
      pal: null,
      dough: { t: null, th: 0.45 },
      shape: { c: null, sz: 0.72 },
      base: { t: null, col: '#fbf7ef', cov: 'inset', seed: CK.newSeed() },
      bake: 0.42,
      bite: { on: 0, a: -40, sz: 0.5, seed: CK.newSeed() },
    });
  }

  /** True once there is a cookie to show: a dough and a shape are chosen. */
  const ready = (S) => !!(S.dough.t && S.shape.c);

  /** "Surprise me": a random (but tasteful-ish) cookie. */
  function random() {
    const r = CK.rng(CK.newSeed());
    const pal = r.pick(Object.keys(CK.palettes));
    const P = CK.palettes[pal].colors;
    const c = r.pick(CK.shapes.ORDER);
    const bt = r.pick(['none', 'royal', 'royal', 'royal', 'glaze', 'dipFull', 'dipHalf', 'dipCorner', 'sanding']);
    const bcol = bt.startsWith('dip') ? r.pick(['#4a2a1a', '#2b1a10', '#f3e9d2']) : bt === 'sanding' ? r.pick(P) : r.pick(['#fbf7ef', '#fbf7ef', ...P]);
    const S = sanitize({
      pal,
      dough: { t: r.pick(DOUGHS), th: r.range(0.2, 0.9), win: r.pick(WINDOWS) },
      shape: { c, sz: r.range(0.55, 0.9), rot: r.chance(0.75) ? 0 : r.int(-20, 20) },
      base: { t: bt, col: bcol, cov: r.pick(['full', 'inset', 'inset', 'partial']), seed: CK.newSeed() },
      bake: r.range(0.3, 0.6),
      bite: { on: r.chance(0.15) ? 1 : 0, a: r.int(-180, 180), sz: r.range(0.3, 0.7), seed: CK.newSeed() },
    });
    const n = r.int(1, 3);
    const others = P.filter((x) => x !== bcol);
    for (let i = 0; i < n; i++) {
      const k = r.pick(bt === 'royal' || bt === 'glaze' ? KINDS : ['pipe', 'spr', 'candy']);
      const L = newLayer(k, S);
      if (k === 'pipe') { L.pat = r.pick(['outline', 'dots', 'zigzag', 'swirls', 'drizzle']); L.col = r.pick(others); L.w = r.range(3, 7); }
      if (k === 'wet') { L.pat = r.pick(WET_PATS); L.cols = [r.pick(others), r.pick(others)]; L.dens = r.range(0.2, 0.8); L.ang = r.pick([0, 0, 45, -30]); }
      if (k === 'spr') { L.typ = r.pick(SPR_TYPES); L.loc = r.pick(['all', 'edge', 'center']); L.dens = r.range(0.2, 0.8); }
      if (k === 'candy') { L.typ = r.pick(CANDY_TYPES); L.loc = r.pick(['scatter', 'edge']); L.n = r.int(4, 14); }
      S.layers.push(L);
    }
    if (c === 'gingerman') {
      const L = newLayer('pipe', S);
      Object.assign(L, { pat: 'face', face: r.pick(['gingerman', 'dapper']), col: '#ffffff', w: 4 }, CK.shapes.get(S.shape).face);
      S.layers.push(L);
    }
    return sanitize(S);
  }

  /* ---------- cookie codes: "CK1." + base64url(deflate(JSON)) ---------- */
  function b64u(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function pipe(bytes, Stream) {
    const stream = new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  /** True if the design uses its custom palette anywhere. */
  const usesCustom = (S) => S.pal === 'custom' || S.layers.some((L) => L.pal === 'custom');

  async function encode(S) {
    S = sanitize(S);
    if (!usesCustom(S)) delete S.cpal; // keep codes short; decoding restores the default
    const bytes = new TextEncoder().encode(JSON.stringify(S));
    if (typeof CompressionStream !== 'undefined') {
      try { return 'CK1.' + b64u(await pipe(bytes, CompressionStream)); } catch (e) { /* fall through */ }
    }
    return 'CK0.' + b64u(bytes);
  }

  /** Accepts a bare code, a code with stray whitespace, or a link containing #c=CODE. Throws if invalid. */
  async function decode(text) {
    const m = /(CK[01])\.([A-Za-z0-9_-]+)/.exec(String(text).replace(/\s+/g, ''));
    if (!m) throw new Error('No cookie code found');
    let bytes = unb64u(m[2]);
    if (m[1] === 'CK1') {
      if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot read cookie codes');
      bytes = await pipe(bytes, DecompressionStream);
    }
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if (!obj || obj.v !== 1) throw new Error('Unknown cookie version');
    return sanitize(obj);
  }

  CK.state = {
    DOUGHS, WINDOWS, BASES, COVS, KINDS, PIPE_PATS, WET_PATS, SPR_TYPES, SPR_LOCS, CANDY_TYPES, CANDY_LOCS,
    MAX_LAYERS, MAX_FREE_PTS, sanitize, newLayer, blank, ready, random, encode, decode,
  };
})(window.CK = window.CK || {});
