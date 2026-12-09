/* Cookie cutter shapes, faces, and geometry helpers.
 * Everything is drawn in a 400×400 "cookie space" centered on (200, 200). */
(function (CK) {
  'use strict';
  const U = CK.u;
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------------- geometry ---------------- */
  const geom = {
    _ctx: null,
    _p2d: new Map(),
    _el: null,
    _outline: new Map(),
    ctx() {
      if (!this._ctx) {
        const c = document.createElement('canvas');
        c.width = c.height = 4;
        this._ctx = c.getContext('2d');
      }
      return this._ctx;
    },
    path(d) {
      let p = this._p2d.get(d);
      if (!p) {
        if (this._p2d.size > 60) this._p2d.clear();
        p = new Path2D(d);
        this._p2d.set(d, p);
      }
      return p;
    },
    inside(d, x, y) {
      return this.ctx().isPointInPath(this.path(d), x, y);
    },
    /** Is (x, y) within `band` units of the outline? */
    nearEdge(d, x, y, band) {
      const c = this.ctx();
      c.lineWidth = band * 2;
      return c.isPointInStroke(this.path(d), x, y);
    },
    pathEl(d) {
      if (!this._el) {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('width', '0');
        svg.setAttribute('height', '0');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.cssText = 'position:absolute;left:-9999px;visibility:hidden';
        this._el = document.createElementNS(NS, 'path');
        svg.appendChild(this._el);
        document.body.appendChild(svg);
      }
      this._el.setAttribute('d', d);
      return this._el;
    },
    /** Points every ~`sp` units around the outline, pushed `inset` units inward.
     *  Each has tangent (tx, ty), inward normal (nx, ny) and ok (= still inside). */
    outline(d, sp, inset) {
      const key = d.length + ':' + d.slice(0, 40) + d.slice(-40) + '|' + sp.toFixed(2) + '|' + inset.toFixed(2);
      let out = this._outline.get(key);
      if (out) return out;
      const el = this.pathEl(d);
      const L = el.getTotalLength();
      const n = Math.max(8, Math.round(L / sp));
      const step = L / n;
      out = [];
      for (let i = 0; i < n; i++) {
        const s = i * step;
        const p = el.getPointAtLength(s);
        const q = el.getPointAtLength((s + 1.5) % L);
        const r = el.getPointAtLength((s - 1.5 + L) % L);
        let tx = q.x - r.x, ty = q.y - r.y;
        const tl = Math.hypot(tx, ty) || 1;
        tx /= tl; ty /= tl;
        let nx = -ty, ny = tx;
        if (!this.inside(d, p.x + nx * 2, p.y + ny * 2)) { nx = -nx; ny = -ny; }
        const x = p.x + nx * inset, y = p.y + ny * inset;
        out.push({ x, y, tx, ty, nx, ny, ok: inset <= 0 || this.inside(d, x, y) });
      }
      if (this._outline.size > 80) this._outline.clear();
      this._outline.set(key, out);
      return out;
    },
  };

  /* ---------------- path builders ---------------- */
  function roundPoly(pts, r) {
    const n = pts.length, f = U.f;
    let d = '';
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const rr = Math.min(r, la / 2, lb / 2);
      const s = [p[0] + (a[0] - p[0]) / la * rr, p[1] + (a[1] - p[1]) / la * rr];
      const e = [p[0] + (b[0] - p[0]) / lb * rr, p[1] + (b[1] - p[1]) / lb * rr];
      d += (i === 0 ? 'M' : 'L') + f(s[0]) + ' ' + f(s[1]) + 'Q' + f(p[0]) + ' ' + f(p[1]) + ' ' + f(e[0]) + ' ' + f(e[1]);
    }
    return d + 'Z';
  }

  /** Outline of a thick line along `center` with round ends. */
  function thick(center, hw) {
    const n = center.length, L = [], R = [];
    const tan = (i) => {
      const a = center[Math.max(0, i - 1)], b = center[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      return [dx / l, dy / l];
    };
    for (let i = 0; i < n; i++) {
      const [tx, ty] = tan(i), p = center[i];
      L.push([p[0] - ty * hw, p[1] + tx * hw]);
      R.push([p[0] + ty * hw, p[1] - tx * hw]);
    }
    const cap = (p, t, sign) => {
      const out = [], nx = -t[1], ny = t[0];
      for (let k = 1; k < 12; k++) {
        const phi = Math.PI * k / 12, c = Math.cos(phi), s = Math.sin(phi);
        out.push([p[0] + sign * hw * (nx * c + t[0] * s), p[1] + sign * hw * (ny * c + t[1] * s)]);
      }
      return out;
    };
    return [...L, ...cap(center[n - 1], tan(n - 1), 1), ...R.reverse(), ...cap(center[0], tan(0), -1)];
  }

  const mirror = (right) => right.concat(right.slice(1, -1).reverse().map(([x, y]) => [400 - x, y]));

  /* ---------------- cutters ---------------- */
  const CUTTERS = {};
  const ORDER = [];
  function add(key, label, pts, mode, extra) {
    CUTTERS[key] = Object.assign({ key, label, pts, mode }, extra || {});
    ORDER.push(key);
  }

  const starPts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 66 : 158;
    starPts.push([200 + r * Math.cos(a), 215 + r * Math.sin(a)]);
  }
  add('star', 'Star', starPts, 'round', { r: 16, anchor: [200, 220], face: { x: 200, y: 212, s: 42 }, text: { x: 200, y: 222, s: 24 } });

  const circ = [];
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; circ.push([200 + 145 * Math.cos(a), 200 + 145 * Math.sin(a)]); }
  add('circle', 'Circle', circ, 'cr', { face: { x: 200, y: 190, s: 100 }, text: { x: 200, y: 200, s: 36 } });

  add('tree', 'Tree', [[200, 50], [262, 135], [236, 135], [292, 215], [258, 215], [322, 300], [222, 300], [222, 348], [178, 348], [178, 300], [78, 300], [142, 215], [108, 215], [164, 135], [138, 135]], 'round',
    { r: 10, anchor: [200, 225], face: { x: 200, y: 205, s: 40 }, text: { x: 200, y: 255, s: 24 } });

  add('gingerman', 'Gingerbread person', mirror([[200, 40], [226, 45], [246, 62], [254, 88], [249, 114], [234, 134], [222, 146],
    [240, 152], [290, 153], [326, 160], [343, 178], [336, 200], [312, 208], [268, 210],
    [256, 222], [258, 256], [266, 286], [290, 320], [300, 345], [292, 364], [268, 368], [246, 352], [220, 318], [206, 302], [200, 300]]), 'cr',
    { anchor: [200, 235], face: { x: 200, y: 92, s: 46 }, text: { x: 200, y: 250, s: 18 } });

  add('bell', 'Bell', mirror([[200, 46], [214, 50], [219, 63], [212, 74], [232, 82], [256, 100], [268, 135], [273, 190], [284, 245], [306, 280], [330, 300], [330, 316], [300, 322], [232, 324], [230, 340], [216, 354], [200, 357]]), 'cr',
    { anchor: [200, 230], face: { x: 200, y: 205, s: 55 }, text: { x: 200, y: 240, s: 30 } });

  add('stocking', 'Stocking', [[110, 52], [272, 52], [274, 112], [258, 116], [258, 215], [290, 245], [335, 268], [355, 300], [345, 335], [310, 352], [230, 352], [175, 335], [145, 300], [134, 250], [132, 116], [112, 112]], 'cr',
    { anchor: [195, 220], face: { x: 195, y: 190, s: 45 }, text: { x: 191, y: 83, s: 24 } });

  const cane = [];
  for (let y = 352; y > 150; y -= 8) cane.push([262, y]);
  for (let k = 0; k <= 24; k++) { const a = -Math.PI * k / 24; cane.push([200 + 62 * Math.cos(a), 150 + 62 * Math.sin(a)]); }
  for (let y = 158; y <= 200; y += 8) cane.push([138, y]);
  add('candycane', 'Candy cane', thick(cane, 29), 'line', { anchor: [262, 280], face: { x: 262, y: 290, s: 22 }, text: { x: 262, y: 260, s: 14 } });

  const flake = [];
  const arm = [[50, -18], [82, -18], [108, -48], [124, -36], [104, -14], [140, -14], [152, 0], [140, 14], [104, 14], [124, 36], [108, 48], [82, 18], [50, 18]];
  for (let k = 0; k < 6; k++) {
    const t = -Math.PI / 2 + k * Math.PI / 3, c = Math.cos(t), s = Math.sin(t);
    for (const [u, v] of arm) flake.push([200 + u * c - v * s, 200 + u * s + v * c]);
  }
  add('snowflake', 'Snowflake', flake, 'round', { r: 4, face: { x: 200, y: 200, s: 38 }, text: { x: 200, y: 200, s: 18 } });

  add('ornament', 'Ornament', mirror([[200, 38], [215, 44], [218, 58], [236, 62], [238, 82], [262, 92], [302, 118], [330, 160], [340, 210], [328, 262], [298, 305], [252, 336], [200, 346]]), 'cr',
    { anchor: [200, 215], face: { x: 200, y: 205, s: 88 }, text: { x: 200, y: 220, s: 30 } });

  add('mitten', 'Mitten', [[125, 352], [275, 352], [276, 300], [288, 232], [294, 160], [282, 98], [250, 62], [208, 54], [170, 70], [152, 108], [150, 160], [124, 150], [94, 160], [82, 192], [98, 226], [134, 246], [142, 274], [124, 300]], 'cr',
    { anchor: [215, 210], face: { x: 220, y: 190, s: 52 }, text: { x: 202, y: 326, s: 18 } });

  function build(def) {
    const pts = def.pts;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys), x2 = Math.max(...xs), y2 = Math.max(...ys);
    const bbox = { x, y, x2, y2, w: x2 - x, h: y2 - y, cx: (x + x2) / 2, cy: (y + y2) / 2 };
    const d = def.mode === 'cr' ? U.smooth(pts, true) : def.mode === 'round' ? roundPoly(pts, def.r || 8) : U.poly(pts, true);
    const anchor = def.anchor || [bbox.cx, bbox.cy];
    return {
      key: def.key, d, bbox, anchor,
      face: def.face || { x: anchor[0], y: anchor[1], s: Math.round(Math.min(bbox.w, bbox.h) * 0.22) },
      text: def.text || { x: anchor[0], y: anchor[1], s: Math.round(Math.min(40, Math.max(14, Math.min(bbox.w, bbox.h) * 0.12))) },
    };
  }

  const customCache = new Map();
  /** Geometry for a shape state ({c, pts}). */
  function get(sh) {
    if (sh.c === 'custom' && sh.pts && sh.pts.length >= 3) {
      const key = sh.pts.join(';');
      let b = customCache.get(key);
      if (!b) {
        if (customCache.size > 20) customCache.clear();
        b = build({ key: 'custom', pts: sh.pts, mode: 'cr' });
        customCache.set(key, b);
      }
      return b;
    }
    const def = CUTTERS[sh.c] || CUTTERS.star;
    if (!def._b) def._b = build(def);
    return def._b;
  }

  /** Turn a freehand outline (viewBox coords) into stored integer points, or null if too small. */
  function fromDrawing(raw) {
    if (raw.length < 8) return null;
    const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    if (w < 40 || h < 40) return null;
    let eps = 1.5, pts = U.simplify(raw, eps);
    while (pts.length > 90) { eps *= 1.4; pts = U.simplify(raw, eps); }
    if (pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 12) pts.pop();
    if (pts.length < 3) return null;
    const sc = 290 / Math.max(w, h);
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    return pts.map(([x, y]) => [Math.round(200 + (x - cx) * sc), Math.round(200 + (y - cy) * sc)]);
  }

  /** Small shapes: linzer windows and wet-on-wet hearts. Heart points down (tip at +y). */
  function windowPath(kind, cx, cy, r) {
    const f = U.f;
    if (kind === 'circle') return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
    if (kind === 'star') {
      const pts = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r * 1.1; pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
      return U.poly(pts, true);
    }
    return `M${f(cx)} ${f(cy + r * 0.95)}C${f(cx - r * 1.35)} ${f(cy + r * 0.1)} ${f(cx - r * 0.95)} ${f(cy - r * 1.05)} ${f(cx)} ${f(cy - r * 0.38)}` +
      `C${f(cx + r * 0.95)} ${f(cy - r * 1.05)} ${f(cx + r * 1.35)} ${f(cy + r * 0.1)} ${f(cx)} ${f(cy + r * 0.95)}Z`;
  }

  /* ---------------- faces ---------------- */
  const arc = (x0, x1, yEdge, yMid, n = 9) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = -1 + 2 * i / (n - 1), x = (x0 + x1) / 2 + t * (x1 - x0) / 2;
      pts.push([x, yEdge + (yMid - yEdge) * (1 - t * t)]);
    }
    return pts;
  };
  const ring = (cx, cy, r, n = 14) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(i / n * 2 * Math.PI), cy + r * Math.sin(i / n * 2 * Math.PI)]);
  const PARTS = {
    eyes: { dots: [[-0.36, -0.2, 0.11], [0.36, -0.2, 0.11]] },
    wink: { dots: [[0.36, -0.2, 0.11]], strokes: [arc(-0.5, -0.22, -0.16, -0.28, 5)] },
    sleepy: { strokes: [arc(-0.5, -0.22, -0.22, -0.12, 5), arc(0.22, 0.5, -0.22, -0.12, 5)] },
    smile: { strokes: [arc(-0.42, 0.42, 0.2, 0.46)] },
    smallsmile: { strokes: [arc(-0.22, 0.22, 0.28, 0.4, 7)] },
    ooh: { strokes: [ring(0, 0.36, 0.13)] },
    buttons: { dots: [[0, 1.95, 0.13], [0, 2.6, 0.13], [0, 3.25, 0.13]] },
    buttons2: { dots: [[0, 2.3, 0.13], [0, 2.95, 0.13]] },
    bowtie: { strokes: [[[-0.4, 1.3], [-0.4, 1.72], [0.4, 1.3], [0.4, 1.72], [-0.4, 1.3]]], dots: [[0, 1.51, 0.08]] },
  };
  const FACE_DEFS = {
    happy: ['eyes', 'smile'],
    wink: ['wink', 'smile'],
    surprised: ['eyes', 'ooh'],
    sleepy: ['sleepy', 'smallsmile'],
    gingerman: ['eyes', 'smile', 'buttons'],
    dapper: ['eyes', 'smile', 'bowtie', 'buttons2'],
    buttons: ['buttons'],
  };
  /** A face preset placed at (x, y), scale s (≈ head radius), rotated deg. */
  function face(preset, x, y, s, deg) {
    const dots = [], strokes = [];
    for (const part of FACE_DEFS[preset] || FACE_DEFS.happy) {
      const P = PARTS[part];
      (P.dots || []).forEach(([px, py, r]) => { const q = U.place(px, py, x, y, s, deg); dots.push([q[0], q[1], r * s]); });
      (P.strokes || []).forEach((st) => strokes.push(st.map(([px, py]) => U.place(px, py, x, y, s, deg))));
    }
    return { dots, strokes };
  }

  CK.geom = geom;
  CK.shapes = { CUTTERS, ORDER, get, fromDrawing, windowPath, FACES: Object.keys(FACE_DEFS) };
  CK.faces = face;
})(window.CK = window.CK || {});
