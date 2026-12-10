/* A tiny single-stroke font, so piped/sprinkled text looks hand-piped and
 * renders identically on every computer (no system fonts involved).
 * Glyphs live on a grid 6 units tall (y down). Strokes are separated by "|",
 * points by spaces. */
(function (CK) {
  'use strict';

  const O = '2,0 3.4,0.6 4,2 4,4 3.4,5.4 2,6 0.6,5.4 0,4 0,2 0.6,0.6 2,0';
  const P = '0,6 0,0 2.8,0 3.8,0.8 3.8,2.4 2.8,3.2 0,3.2';
  const star = (() => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.05 : 2.6;
      pts.push((2.3 + r * Math.cos(a)).toFixed(2) + ',' + (3.3 + r * Math.sin(a)).toFixed(2));
    }
    return pts.join(' ');
  })();
  /** A closed circle (or arc) as a stroke spec. */
  const ring = (cx, cy, r, n = 16) => Array.from({ length: n + 1 }, (_, i) => {
    const a = i / n * Math.PI * 2;
    return (cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2);
  }).join(' ');
  /** Snowflake: three crossing bars, each arm tipped with a small V. */
  const flake = (() => {
    const cx = 2.6, cy = 3, R = 2.8, out = [];
    const p = (r, a) => (cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2);
    for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * Math.PI / 3; out.push(p(R, a) + ' ' + p(R, a + Math.PI)); }
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 2 + k * Math.PI / 3, b = cx + 1.75 * Math.cos(a), c = cy + 1.75 * Math.sin(a);
      const v = (d) => (b + 0.85 * Math.cos(a + d)).toFixed(2) + ',' + (c + 0.85 * Math.sin(a + d)).toFixed(2);
      out.push(v(0.8) + ' ' + b.toFixed(2) + ',' + c.toFixed(2) + ' ' + v(-0.8));
    }
    return out.join('|');
  })();

  const RAW = {
    A: '0,6 2,0 4,6|0.8,3.8 3.2,3.8',
    B: '0,6 0,0 2.8,0 3.6,0.7 3.6,2.2 2.8,3 0,3|2.8,3 3.8,3.8 3.8,5.2 2.9,6 0,6',
    C: '3.9,1 3,0.1 1.2,0.1 0.1,1.4 0.1,4.6 1.2,5.9 3,5.9 3.9,5',
    D: '0,0 0,6 2.2,6 3.6,5 4,3 3.6,1 2.2,0 0,0',
    E: '4,0 0,0 0,6 4,6|0,3 3,3',
    F: '4,0 0,0 0,6|0,3 3,3',
    G: '3.9,1 3,0.1 1.2,0.1 0.1,1.4 0.1,4.6 1.2,5.9 3,5.9 4,4.8 4,3.4 2.4,3.4',
    H: '0,0 0,6|4,0 4,6|0,3 4,3',
    I: ['2.4', '1.2,0 1.2,6|0,0 2.4,0|0,6 2.4,6'],
    J: '4,0 4,4.6 3,5.9 1.2,5.9 0,4.6',
    K: '0,0 0,6|4,0 0,3.6|1.3,2.8 4,6',
    L: '0,0 0,6 4,6',
    M: ['5', '0,6 0,0 2.5,3.6 5,0 5,6'],
    N: '0,6 0,0 4,6 4,0',
    O: O,
    P: P,
    Q: O + '|2.6,4.4 4.2,6.2',
    R: P + '|2,3.2 4,6',
    S: '3.9,0.9 3,0.1 1,0.1 0.1,1 0.1,2.1 1,2.9 3,3.1 3.9,3.9 3.9,5 3,5.9 1,5.9 0.1,5.1',
    T: '0,0 4,0|2,0 2,6',
    U: '0,0 0,4.4 1,5.9 3,5.9 4,4.4 4,0',
    V: '0,0 2,6 4,0',
    W: ['5', '0,0 1.2,6 2.5,2.4 3.8,6 5,0'],
    X: '0,0 4,6|4,0 0,6',
    Y: '0,0 2,3 4,0|2,3 2,6',
    Z: '0,0 4,0 0,6 4,6',
    0: O,
    1: ['3', '0.4,1.2 1.6,0 1.6,6|0.2,6 3,6'],
    2: '0.1,1.2 1,0.1 3,0.1 3.9,1 3.9,2.2 0,6 4,6',
    3: '0.1,0.6 1,0 3,0 3.9,0.8 3.9,2.2 3,3 1.4,3|3,3 3.9,3.8 3.9,5.2 3,6 1,6 0,5.3',
    4: '3,6 3,0 0,4.2 4,4.2',
    5: '3.9,0 0.3,0 0.1,2.8 1.4,2.4 3,2.4 3.9,3.3 3.9,5.1 3,6 1,6 0,5.2',
    6: '3.6,0.4 2.4,0 1.2,0.2 0.2,1.6 0,3.6 0.2,5 1.2,6 2.8,6 3.8,5 3.8,3.6 2.8,2.8 1.2,2.8 0.1,3.6',
    7: '0,0 4,0 1.4,6',
    8: '2,3 0.6,2.4 0.3,1.3 1,0.1 3,0.1 3.7,1.3 3.4,2.4 2,3 0.4,3.8 0,4.8 0.8,5.9 3.2,5.9 4,4.8 3.6,3.8 2,3',
    9: '3.9,2.4 2.8,3.2 1.2,3.2 0.2,2.4 0.2,1 1.2,0 2.8,0 3.8,1 3.9,2.4 3.6,4.6 2.4,6 0.6,5.6',
    '!': ['1', '0.5,0 0.5,4.2|0.5,5.7 0.5,5.8'],
    '?': '0.3,1.2 1.2,0.1 2.8,0.1 3.8,1 3.8,2 2,3.2 2,4.2|2,5.7 2,5.8',
    '.': ['1', '0.5,5.7 0.5,5.8'],
    ',': ['1.2', '0.8,5.4 0.3,6.8'],
    "'": ['1', '0.5,0 0.5,1.5'],
    ':': ['1', '0.5,2 0.5,2.1|0.5,5.7 0.5,5.8'],
    '-': ['3', '0,3.2 3,3.2'],
    '+': '2,1.5 2,4.9|0.3,3.2 3.7,3.2',
    '&': '4,6 0.8,2 0.8,0.8 1.6,0 2.6,0 3.2,0.8 3,1.8 0.2,4 0.2,5.2 1.2,6 2.4,6 4,3.6',
    '♥': ['4.4', '2.2,1.6 1.7,0.6 0.9,0.2 0.1,1 0,2.2 0.6,3.8 2.2,6 3.8,3.8 4.4,2.2 4.3,1 3.5,0.2 2.7,0.6 2.2,1.6'],
    '*': ['4.6', star],
    // festive symbols (the text box has buttons for these)
    '❄': ['5.2', flake],
    '🎄': ['4.4', '2.2,0 0.7,2.2 1.5,2.2 0,4.6 4.4,4.6 2.9,2.2 3.7,2.2 2.2,0|2.2,4.6 2.2,6'],
    // snowman: head, body, top hat and stick arms (two circles alone read as an 8)
    '⛄': ['5.6', ring(2.8, 1.8, 1) + '|' + ring(2.8, 4.4, 1.6, 20) + '|1.8,0.8 3.8,0.8|2.3,0.8 2.3,0 3.3,0 3.3,0.8|1.4,3.8 0.2,2.7|4.2,3.8 5.4,2.7'],
    '🎁': ['4.4', '0.2,2.2 4.2,2.2 4.2,6 0.2,6 0.2,2.2|2.2,2.2 2.2,6|2.2,2.2 0.9,0.6 0.7,1.8 2.2,2.2 3.5,0.6 3.7,1.8 2.2,2.2'],
    '🔔': ['4.4', '0.2,5 0.9,4.1 1,2.2 1.5,1.1 2.2,0.7 2.9,1.1 3.4,2.2 3.5,4.1 4.2,5 0.2,5|2.2,0 2.2,0.7|1.7,5.7 2.7,5.7'],
    ' ': ['2.2', ''],
  };
  RAW['★'] = RAW['*'];
  RAW['☃'] = RAW['⛄'];

  const GLYPHS = {};
  for (const [ch, spec] of Object.entries(RAW)) {
    const [w, s] = Array.isArray(spec) ? [parseFloat(spec[0]), spec[1]] : [4, spec];
    GLYPHS[ch] = {
      w,
      strokes: s ? s.split('|').map((st) => st.trim().split(/\s+/).map((p) => p.split(',').map(Number))) : [],
    };
  }

  const GAP = 1.3, LINE = 8.6;

  /** Text → list of polylines (cookie coordinates), centered at (x, y), `size` px tall, rotated `deg`. */
  function layout(text, x, y, size, deg) {
    const lines = String(text || '').toUpperCase().split('\n').slice(0, 3);
    const sc = size / 6;
    const total = 6 + (lines.length - 1) * LINE;
    const out = [];
    lines.forEach((line, li) => {
      const glyphs = [...line].map((ch) => GLYPHS[ch]).filter(Boolean);
      const width = glyphs.reduce((a, g) => a + g.w, 0) + GAP * Math.max(0, glyphs.length - 1);
      let cx = -width / 2;
      const cy = -total / 2 + li * LINE;
      for (const g of glyphs) {
        for (const st of g.strokes) {
          out.push(st.map(([gx, gy]) => CK.u.place((cx + gx) * sc, (cy + gy) * sc, x, y, 1, deg)));
        }
        cx += g.w + GAP;
      }
    });
    return out;
  }

  CK.font = { layout, chars: Object.keys(GLYPHS).filter((c) => c !== ' ').join('') };
})(window.CK = window.CK || {});
