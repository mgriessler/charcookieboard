/* Small shared helpers: math, colors, path strings. */
(function (CK) {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  /** Format a number for SVG output: one decimal place, no trailing zeros. */
  const f = (n) => String(Math.round(n * 10) / 10 || 0);

  function hex2rgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb2hex(c) {
    return '#' + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  }
  function mix(a, b, t) {
    const A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex(A.map((v, i) => lerp(v, B[i], t)));
  }
  /** t < 0 darkens toward black, t > 0 lightens toward white. */
  function shade(h, t) {
    return t < 0 ? mix(h, '#000000', -t) : mix(h, '#ffffff', t);
  }
  function lum(h) {
    const [r, g, b] = hex2rgb(h);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /** Straight-segment path through points. */
  function poly(pts, close) {
    if (!pts.length) return '';
    let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    if (pts.length === 1) return d + 'l.01 0';
    for (let i = 1; i < pts.length; i++) d += 'L' + f(pts[i][0]) + ' ' + f(pts[i][1]);
    return close ? d + 'Z' : d;
  }

  /** Catmull-Rom spline through points, as cubic Béziers. */
  function smooth(pts, closed) {
    const n = pts.length;
    if (n < 3) return poly(pts, closed);
    let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p1 = pts[i], p2 = pts[(i + 1) % n];
      const p0 = closed ? pts[(i - 1 + n) % n] : i > 0 ? pts[i - 1] : p1;
      const p3 = closed ? pts[(i + 2) % n] : i + 2 < n ? pts[i + 2] : p2;
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) +
        ' ' + f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) +
        ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return closed ? d + 'Z' : d;
  }

  /** Points every `sp` units along a polyline (first point included). */
  function resample(pts, sp) {
    if (!pts.length) return [];
    const out = [pts[0].slice()];
    let carry = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (!L) continue;
      let t = sp - carry;
      while (t <= L) {
        out.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]);
        t += sp;
      }
      carry = L - (t - sp);
    }
    return out;
  }

  /** Ramer–Douglas–Peucker line simplification. */
  function simplify(pts, eps) {
    if (pts.length < 3) return pts.map((p) => p.slice());
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [s, e] = stack.pop();
      const a = pts[s], b = pts[e];
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      let md = -1, mi = -1;
      for (let i = s + 1; i < e; i++) {
        const p = pts[i];
        const dd = L < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs(dy * (p[0] - a[0]) - dx * (p[1] - a[1])) / L;
        if (dd > md) { md = dd; mi = i; }
      }
      if (mi > 0 && md > eps) { keep[mi] = 1; stack.push([s, mi], [mi, e]); }
    }
    return pts.filter((_, i) => keep[i]).map((p) => p.slice());
  }

  /** Rotate+scale+translate a local point (used for text and faces). */
  function place(px, py, x, y, s, deg) {
    const a = deg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
    return [x + s * (px * c - py * sn), y + s * (px * sn + py * c)];
  }

  CK.u = { clamp, lerp, f, hex2rgb, rgb2hex, mix, shade, lum, esc, poly, smooth, resample, simplify, place };
})(window.CK = window.CK || {});
