/* Design → SVG. Pure and deterministic: the same design always gives the same SVG string. */
(function (CK) {
  'use strict';
  const U = CK.u, f = U.f;
  const G = () => CK.geom;

  const DOUGH = {
    sugar:   { name: 'Sugar cookie',  raw: '#f4e2bd', gold: '#e7bf7f', burnt: '#5a3416' },
    ginger:  { name: 'Gingerbread',   raw: '#bd8049', gold: '#985829', burnt: '#3a1e0c' },
    short:   { name: 'Shortbread',    raw: '#f8eac8', gold: '#efcd8e', burnt: '#6e451e' },
    choc:    { name: 'Chocolate',     raw: '#74472e', gold: '#52301e', burnt: '#1d110a' },
    snicker: { name: 'Snickerdoodle', raw: '#f0d4a4', gold: '#deb276', burnt: '#654020' },
    linzer:  { name: 'Linzer',        raw: '#eed8ab', gold: '#ddb67b', burnt: '#6a4322' },
  };
  function doughColor(t, bake) {
    const D = DOUGH[t] || DOUGH.sugar;
    return bake < 0.5 ? U.mix(D.raw, D.gold, bake / 0.5) : U.mix(D.gold, D.burnt, Math.pow((bake - 0.5) / 0.5, 1.3));
  }
  const cookieScale = (sz) => 0.62 + sz * 0.4;
  const inches = (sz) => (2.5 + sz * 2.5).toFixed(1);
  const rgb01 = (h) => U.hex2rgb(h).map((v) => (v / 255).toFixed(3));
  const FULL = 'filterUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="600" color-interpolation-filters="sRGB"';

  /* ---------------- shared defs ---------------- */
  function commonDefs(id, S, top) {
    const th = S.dough.th, sd = (S.base.seed % 997) + 1;
    const dk = rgb01(U.shade(top, -0.38)), lt = rgb01(U.shade(top, 0.3)), lump = rgb01(U.shade(top, -0.18));
    const grain = (0.8 - th * 0.45).toFixed(3);
    const noise = (fid, freq, s, rgb, row, extra = '') =>
      `<filter id="${id}${fid}" ${FULL}><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${extra || 2}" seed="${s}"/>` +
      `<feColorMatrix type="matrix" values="0 0 0 0 ${rgb[0]} 0 0 0 0 ${rgb[1]} 0 0 0 0 ${rgb[2]} ${row}"/></filter>`;
    const bevel = (fid, blur, scale, spec) =>
      `<filter id="${id}${fid}" ${FULL}><feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="b"/>` +
      `<feSpecularLighting in="b" surfaceScale="${scale}" specularConstant="${spec}" specularExponent="22" lighting-color="#ffffff" result="sp"><feDistantLight azimuth="235" elevation="50"/></feSpecularLighting>` +
      `<feComposite in="sp" in2="SourceAlpha" operator="in" result="spi"/>` +
      `<feGaussianBlur in="SourceAlpha" stdDeviation="1.4"/><feOffset dx="0.8" dy="1.8" result="o"/>` +
      `<feComponentTransfer in="o" result="sh"><feFuncA type="linear" slope=".3"/></feComponentTransfer>` +
      `<feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="spi"/></feMerge></filter>`;
    return [
      `<filter id="${id}shadow" ${FULL}><feGaussianBlur stdDeviation="6"/></filter>`,
      `<filter id="${id}b3" ${FULL}><feGaussianBlur stdDeviation="3"/></filter>`,
      `<filter id="${id}b9" ${FULL}><feGaussianBlur stdDeviation="9"/></filter>`,
      `<filter id="${id}wet" ${FULL}><feGaussianBlur stdDeviation=".45"/></filter>`,
      noise('gd', grain, sd, dk, '2.3 0 0 0 -1.12'),
      noise('gl', grain, sd + 7, lt, '0 2.1 0 0 -1.08'),
      noise('lump', (0.028 + (1 - th) * 0.02).toFixed(3), sd + 3, lump, '1.9 0 0 0 -0.85', 3),
      noise('char', '0.045', sd + 11, ['0.07', '0.04', '0.02'], '2.7 0 0 0 -1.4', 3),
      noise('powder', '0.9', sd + 5, ['1', '1', '1'], '2.8 0 0 0 -1.05'),
      bevel('puff', 1.6, 2.6, 0.9),
      bevel('puffB', 4, 4, 0.8),
      bevel('puffG', 3, 2, 0.55),
      `<filter id="${id}drop" ${FULL}><feGaussianBlur in="SourceAlpha" stdDeviation=".9"/><feOffset dx=".9" dy="1.5" result="o"/>` +
        `<feComponentTransfer in="o" result="s"><feFuncA type="linear" slope=".45"/></feComponentTransfer><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
      `<filter id="${id}dropC" ${FULL}><feGaussianBlur in="SourceAlpha" stdDeviation="1.6"/><feOffset dx="1.6" dy="2.6" result="o"/>` +
        `<feComponentTransfer in="o" result="s"><feFuncA type="linear" slope=".45"/></feComponentTransfer><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
      `<radialGradient id="${id}hl" cx="36%" cy="28%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></radialGradient>`,
      `<linearGradient id="${id}gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".3"/>` +
        `<stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".68" stop-color="#fff" stop-opacity=".12"/><stop offset=".78" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
      `<radialGradient id="${id}cshade" cx="42%" cy="38%" r="65%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>`,
      `<radialGradient id="${id}kiss" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#8f5e3f"/><stop offset=".6" stop-color="#4b2a17"/><stop offset="1" stop-color="#2a150a"/></radialGradient>`,
      `<radialGradient id="${id}silver" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#cfd5dc"/><stop offset="1" stop-color="#6d747c"/></radialGradient>`,
      `<radialGradient id="${id}jam" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#e3243f"/><stop offset="1" stop-color="#7e0a1c"/></radialGradient>`,
    ].join('');
  }

  /* ---------------- sampling ---------------- */
  function sampleInside(sh, n, r, o = {}) {
    const bb = sh.bbox, d = sh.d, g = G(), out = [];
    let tries = 0;
    const max = n * 40 + 200;
    while (out.length < n && tries++ < max) {
      const x = bb.x + r() * bb.w, y = bb.y + r() * bb.h;
      if (!g.inside(d, x, y)) continue;
      if (o.margin && g.nearEdge(d, x, y, o.margin)) continue;
      if (o.edge && !g.nearEdge(d, x, y, o.edge)) continue;
      if (o.center && Math.hypot(x - o.center[0], y - o.center[1]) > o.center[2]) continue;
      if (onJam(o.jam, x, y, o.pad)) continue;
      if (o.minDist && out.some((p) => Math.hypot(p[0] - x, p[1] - y) < o.minDist)) continue;
      out.push([x, y]);
    }
    return out;
  }

  /** A Linzer's jam window (where it sits and how big), or null for other doughs. */
  function jamWindow(S, sh) {
    if (S.dough.t !== 'linzer') return null;
    const bb = sh.bbox, [x, y] = sh.anchor;
    const r = U.clamp(Math.min(bb.w, bb.h) * 0.12, 14, 26);
    return { x, y, r, d: CK.shapes.windowPath(S.dough.win, x, y, r) };
  }
  /** Would something of radius pad at (x, y) touch the jam? (A circle round every window kind.) */
  const onJam = (J, x, y, pad = 0) => !!J && Math.hypot(x - J.x, y - J.y) < J.r * 1.12 + 2 + pad;
  /** A mask attribute that cuts the jam window out of continuous decorations (lines, wet icing). */
  function jamMask(J, id, defs) {
    if (!J) return '';
    if (!defs.jam) {
      defs.push(`<mask id="${id}nojam" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="600"><rect x="-100" y="-100" width="600" height="600" fill="#fff"/>` +
        `<path d="${J.d}" fill="#000" stroke="#000" stroke-width="3" stroke-linejoin="round"/></mask>`);
      defs.jam = true;
    }
    return ` mask="url(#${id}nojam)"`;
  }

  /** Text or face strokes/dots for a layer placed by the guest. */
  function placed(L, mode) {
    if (mode === 'text') return { strokes: CK.font.layout(L.txt, L.x, L.y, L.s, L.r), dots: [] };
    return CK.faces(L.face, L.x, L.y, L.s, L.r);
  }

  /* ---------------- base coat ---------------- */
  function blob(sh, seed) {
    const r = CK.rng(seed + 101), bb = sh.bbox;
    const cx = sh.anchor[0] + r.range(-0.12, 0.12) * bb.w, cy = sh.anchor[1] + r.range(-0.12, 0.12) * bb.h;
    const R = 0.42 * Math.max(bb.w, bb.h), pts = [];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, rr = R * r.range(0.55, 1.05);
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
    return U.smooth(pts, true);
  }

  function dipPath(sh, b) {
    const r = CK.rng(b.seed + 7), bb = sh.bbox;
    let p0, n;
    if (b.t === 'dipHalf') {
      p0 = [bb.cx, bb.cy + bb.h * 0.04];
      const a = 72 * Math.PI / 180;
      n = [Math.cos(a), Math.sin(a)];
    } else {
      p0 = [bb.cx + bb.w * 0.2, bb.cy + bb.h * 0.2];
      n = [Math.SQRT1_2, Math.SQRT1_2];
    }
    const t = [-n[1], n[0]], ph = r() * 6;
    const drips = [0, 1, 2].map(() => [r.range(-150, 150), r.range(5, 11)]);
    const pts = [];
    for (let s = -320; s <= 320; s += 6) {
      let w = 2.6 * Math.sin(s * 0.09 + ph) + 1.4 * Math.sin(s * 0.23 + ph * 2);
      for (const [ds, amp] of drips) w -= amp * Math.exp(-Math.pow((s - ds) / 5, 2));
      pts.push([p0[0] + t[0] * s + n[0] * w, p0[1] + t[1] * s + n[1] * w]);
    }
    pts.push([p0[0] + t[0] * 320 + n[0] * 600, p0[1] + t[1] * 320 + n[1] * 600]);
    pts.push([p0[0] - t[0] * 320 + n[0] * 600, p0[1] - t[1] * 320 + n[1] * 600]);
    return U.poly(pts, true);
  }

  /** Clip/mask wrappers for where the base coat (and wet-on-wet) lives. */
  function region(S, sh, id, defs) {
    const b = S.base;
    let open = `<g clip-path="url(#${id}clip)">`, close = '</g>';
    if (!b.t || b.t === 'none') return { open, close };
    if (b.cov === 'inset') {
      if (!defs.ins) {
        defs.push(`<mask id="${id}ins" maskUnits="userSpaceOnUse" x="-50" y="-50" width="500" height="500"><path d="${sh.d}" fill="#fff" stroke="#000" stroke-width="20"/></mask>`);
        defs.ins = true;
      }
      open += `<g mask="url(#${id}ins)">`;
      close = '</g>' + close;
    } else if (b.cov === 'partial') {
      if (!defs.part) { defs.push(`<clipPath id="${id}part"><path d="${blob(sh, b.seed)}"/></clipPath>`); defs.part = true; }
      open += `<g clip-path="url(#${id}part)">`;
      close = '</g>' + close;
    }
    if (b.t === 'dipHalf' || b.t === 'dipCorner') {
      if (!defs.dip) { defs.push(`<clipPath id="${id}dip"><path d="${dipPath(sh, b)}"/></clipPath>`); defs.dip = true; }
      open += `<g clip-path="url(#${id}dip)">`;
      close = '</g>' + close;
    }
    return { open, close };
  }

  function baseCoat(S, sh, id, defs) {
    const b = S.base, d = sh.d, c = b.col;
    if (!b.t || b.t === 'none') return '';
    const R = region(S, sh, id, defs);
    if (b.t === 'royal') return `<g filter="url(#${id}puffB)">${R.open}<path d="${d}" fill="${c}"/>${R.close}</g>`;
    if (b.t === 'glaze') return `<g filter="url(#${id}puffG)" opacity=".8">${R.open}<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#${id}gloss)"/>${R.close}</g>`;
    if (b.t === 'sanding') {
      const r = CK.rng(b.seed + 3);
      let dots = '';
      for (let i = 0; i < 80; i++) {
        const tone = r() < 0.12 ? '#ffffff' : U.shade(c, r.range(-0.25, 0.3));
        dots += `<circle cx="${f(r() * 40)}" cy="${f(r() * 40)}" r="${f(r.range(0.45, 1.25))}" fill="${tone}" opacity="${r.range(0.6, 1).toFixed(2)}"/>`;
      }
      defs.push(`<pattern id="${id}sug" patternUnits="userSpaceOnUse" width="40" height="40">${dots}</pattern>`);
      return `<g>${R.open}<path d="${d}" fill="${c}" opacity=".2"/><path d="${d}" fill="url(#${id}sug)"/>${R.close}</g>`;
    }
    // chocolate dips
    return `<g filter="url(#${id}puffB)">${R.open}<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#${id}gloss)" opacity=".55"/>${R.close}</g>`;
  }

  /* ---------------- dough ---------------- */
  function doughSurface(S, sh, id, top, defs) {
    const d = sh.d, th = S.dough.th, bake = S.bake, D = DOUGH[S.dough.t];
    const R = `<rect x="-50" y="-50" width="500" height="500"`;
    let s = '';
    s += `${R} filter="url(#${id}lump)" opacity="${(0.25 + th * 0.6).toFixed(2)}"/>`;
    s += `${R} filter="url(#${id}gd)" opacity=".8"/>`;
    s += `${R} filter="url(#${id}gl)" opacity=".7"/>`;
    if (S.dough.t === 'snicker' || S.dough.t === 'ginger') {
      const r = CK.rng(S.base.seed + 19);
      const n = S.dough.t === 'snicker' ? 34 : 12;
      let dots = '';
      for (let i = 0; i < n; i++) {
        dots += `<circle cx="${f(r() * 50)}" cy="${f(r() * 50)}" r="${f(r.range(0.5, 1.4))}" fill="${S.dough.t === 'snicker' ? '#7a3b12' : '#3d200c'}" opacity="${r.range(0.4, 0.9).toFixed(2)}"/>`;
      }
      defs.push(`<pattern id="${id}spk" patternUnits="userSpaceOnUse" width="50" height="50">${dots}</pattern>`);
      s += `<path d="${d}" fill="url(#${id}spk)"/>`;
    }
    if (S.dough.t === 'linzer') s += `${R} filter="url(#${id}powder)" opacity=".85"/>`;
    // rounded, puffy edges on thick cookies
    s += `<path d="${d}" fill="none" stroke="${U.shade(top, -0.3)}" stroke-width="${f(6 + th * 12)}" opacity="${(0.2 + th * 0.45).toFixed(2)}" filter="url(#${id}b3)"/>`;
    // edges brown first as they bake
    s += `<path d="${d}" fill="none" stroke="${D.burnt}" stroke-width="${f(8 + bake * 40)}" opacity="${(0.08 + Math.pow(bake, 1.5) * 0.85).toFixed(2)}" filter="url(#${id}b9)"/>`;
    s += `<path d="${d}" fill="url(#${id}hl)" opacity="${(0.3 + th * 0.55).toFixed(2)}"/>`;
    if (bake > 0.72) s += `${R} filter="url(#${id}char)" opacity="${Math.min(1, (bake - 0.72) / 0.28).toFixed(2)}"/>`;
    return s;
  }

  function linzerWindow(S, sh, id, top) {
    const { x, y, r, d: wp } = jamWindow(S, sh);
    return `<path d="${wp}" fill="#5e0714" transform="translate(0 2)"/><path d="${wp}" fill="url(#${id}jam)"/>` +
      `<path d="${wp}" fill="none" stroke="${U.shade(top, -0.35)}" stroke-width="2.2"/>` +
      `<ellipse cx="${f(x - r * 0.3)}" cy="${f(y - r * 0.3)}" rx="${f(r * 0.28)}" ry="${f(r * 0.13)}" fill="#fff" opacity=".5" transform="rotate(-25 ${f(x - r * 0.3)} ${f(y - r * 0.3)})"/>`;
  }

  /* ---------------- decorations ---------------- */
  function pipeLayer(L, i, S, sh, id, defs) {
    const d = sh.d, w = L.w, col = L.col, r = CK.rng(L.seed), J = jamWindow(S, sh);
    const stroke = `fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"`;
    let inner = '';
    switch (L.pat) {
      case 'outline': {
        const ins = Math.max(L.ins, w / 2 + 1);
        defs.push(`<mask id="${id}ring${i}" maskUnits="userSpaceOnUse" x="-50" y="-50" width="500" height="500">` +
          `<path d="${d}" fill="none" stroke="#fff" stroke-width="${f(2 * ins + w)}" stroke-linejoin="round"/>` +
          `<path d="${d}" fill="none" stroke="#000" stroke-width="${f(Math.max(0, 2 * ins - w))}" stroke-linejoin="round"/></mask>`);
        inner = `<g mask="url(#${id}ring${i})"><path d="${d}" fill="${col}"/></g>`;
        break;
      }
      case 'dots': {
        const pts = G().outline(d, w * 2.7, L.ins).filter((p) => p.ok && !onJam(J, p.x, p.y, w * 0.8));
        inner = `<g fill="${col}">` + pts.map((p) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(w * 0.8)}"/>`).join('') + '</g>';
        break;
      }
      case 'zigzag': {
        let pts = G().outline(d, Math.max(w * 1.6, 5), L.ins);
        if (pts.length % 2) pts = pts.slice(0, -1);
        const amp = Math.max(w * 1.2, 5);
        inner = `<path d="${U.poly(pts.map((p, j) => { const a = (j % 2 ? 1 : -1) * amp; return [p.x + p.nx * a, p.y + p.ny * a]; }), true)}" ${stroke}/>`;
        break;
      }
      case 'swirls': {
        // Each swirl must sit wholly inside the cookie and clear of the others. Sizes
        // are picked first; when the cookie is crowded a swirl shrinks (down to Rmin)
        // before giving up, so "Lots" means "as many as fit".
        const want = 3 + Math.round(L.dens * 9), gap = 4, Rmin = Math.max(6 + w * 0.5, w), bb = sh.bbox, g = G(), swirls = [];
        for (let k = 0; k < want; k++) {
          let R = 9 + w * 1.6 + r() * 6, spot = null;
          for (let t = 0; t < 240 && !spot; t++) {
            if (t && t % 60 === 0) R = Math.max(Rmin, R * 0.8);
            const x = bb.x + r() * bb.w, y = bb.y + r() * bb.h;
            if (!g.inside(d, x, y) || g.nearEdge(d, x, y, R + w / 2 + 2) || onJam(J, x, y, R + w / 2 + 2)) continue;
            if (swirls.some((s) => Math.hypot(s[0] - x, s[1] - y) < s[2] + R + w + gap)) continue;
            spot = [x, y, R];
          }
          if (!spot) break;
          swirls.push(spot);
        }
        inner = swirls.map(([cx, cy, R]) => {
          // fewer turns when the line is thick for the swirl's size, so the arms stay apart
          const turns = Math.min(2.2, Math.max(0.9, R / (w * 1.5))), dir = r() < 0.5 ? 1 : -1, a0 = r() * Math.PI * 2, pts = [];
          for (let t = 0; t <= turns * Math.PI * 2; t += 0.3) {
            const rr = R * t / (turns * Math.PI * 2);
            pts.push([cx + rr * Math.cos(a0 + dir * t), cy + rr * Math.sin(a0 + dir * t)]);
          }
          return `<path d="${U.smooth(pts, false)}" ${stroke}/>`;
        }).join('');
        break;
      }
      case 'drizzle': {
        const bb = sh.bbox, R = Math.max(bb.w, bb.h) * 0.62, n = 4 + Math.round(L.dens * 12);
        const ang = r.range(-40, 40) * Math.PI / 180, c = Math.cos(ang), s = Math.sin(ang), pts = [];
        for (let k = 0; k <= n; k++) {
          const x = -R + 2 * R * k / n + r.range(-6, 6), y = (k % 2 ? 1 : -1) * R * 1.1;
          pts.push([bb.cx + x * c - y * s, bb.cy + x * s + y * c]);
        }
        inner = `<path d="${U.poly(pts)}" ${stroke}/>`;
        break;
      }
      case 'free':
        inner = L.free.map((st) => `<path d="${st.length < 3 ? U.poly(st) : U.smooth(st, false)}" ${stroke}/>`).join('');
        break;
      case 'text':
        inner = `<path d="${placed(L, 'text').strokes.map((st) => U.poly(st)).join('')}" ${stroke}/>`;
        break;
      case 'face': {
        const F = placed(L, 'face');
        inner = (F.strokes.length ? `<path d="${F.strokes.map((st) => U.poly(st)).join('')}" ${stroke}/>` : '') +
          `<g fill="${col}">` + F.dots.map(([x, y, rr]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(rr, w * 0.75))}"/>`).join('') + '</g>';
        break;
      }
    }
    // hand-drawn lines go where the guest put them; generated ones keep off the jam
    const m = L.pat === 'free' ? '' : jamMask(J, id, defs);
    return `<g filter="url(#${id}puff)"><g clip-path="url(#${id}clip)"><g${m}>${inner}</g></g></g>`;
  }

  function wetLayer(L, i, S, sh, id, defs) {
    const r = CK.rng(L.seed), bb = sh.bbox, [c1, c2] = L.cols;
    const R = Math.hypot(bb.w, bb.h) / 2 + 24;
    const [ax, ay] = sh.anchor;
    let inner = '';
    if (L.pat === 'feather') {
      const gap = 26 - L.dens * 13, lw = gap * 0.45, dg = gap * 1.7, A = gap * 0.95, sig = dg * 0.5;
      const off = r() * dg, drags = [];
      let k = 0;
      for (let x = -R - dg; x <= R + dg; x += dg) drags.push([x + off, k++ % 2 ? 1 : -1]);
      const paths = ['', ''];
      let row = 0;
      for (let y = -R; y <= R; y += gap, row++) {
        const pts = [];
        for (let x = -R; x <= R; x += 4) {
          let yy = y;
          for (const [xd, dir] of drags) { const t = 1 - Math.abs(x - xd) / sig; if (t > 0) yy += dir * A * t * t; }
          pts.push([x, yy]);
        }
        paths[row % 2] += U.poly(pts);
      }
      inner = `<g transform="translate(${f(bb.cx)} ${f(bb.cy)}) rotate(${f(L.ang)})" fill="none" stroke-width="${f(lw)}" stroke-linecap="round">` +
        `<path d="${paths[0]}" stroke="${c1}"/><path d="${paths[1]}" stroke="${c2}"/></g>`;
    } else if (L.pat === 'hearts') {
      const rings = L.dens > 0.55 ? [22, 52] : [22];
      rings.forEach((ins, ri) => {
        const pts = G().outline(sh.d, 30 - L.dens * 10, ins).filter((p) => p.ok);
        const hs = 6.5 - ri;
        pts.forEach((p, j) => {
          const a = Math.atan2(p.ty, p.tx) * 180 / Math.PI - 90;
          const c = (j + ri) % 2 ? c2 : c1;
          inner += `<path d="${CK.shapes.windowPath('heart', 0, 0, hs)}" fill="${c}" transform="translate(${f(p.x)} ${f(p.y)}) rotate(${f(a)})"/>`;
        });
      });
    } else if (L.pat === 'web') {
      const step = 22 - L.dens * 10, nd = L.dens > 0.6 ? 12 : 8, A = step * 0.85, sig = 9 + step * 0.6, off = r() * Math.PI * 2;
      const paths = ['', ''];
      let idx = 0;
      for (let rr = step * 0.7; rr < R; rr += step, idx++) {
        const pts = [];
        for (let j = 0; j < 144; j++) {
          const th = j / 144 * Math.PI * 2;
          let R2 = rr;
          for (let m = 0; m < nd; m++) {
            let dth = th - (off + m * Math.PI * 2 / nd);
            dth = Math.atan2(Math.sin(dth), Math.cos(dth));
            const t = 1 - Math.abs(dth) * rr / sig;
            if (t > 0) R2 += (m % 2 ? 1 : -1) * A * t * t;
          }
          pts.push([ax + R2 * Math.cos(th), ay + R2 * Math.sin(th)]);
        }
        paths[idx % 2] += U.poly(pts, true);
      }
      inner = `<g fill="none" stroke-width="${f(step * 0.4)}" stroke-linejoin="round"><path d="${paths[0]}" stroke="${c1}"/><path d="${paths[1]}" stroke="${c2}"/></g>`;
    } else {
      // marble: bands of color pushed around by turbulence
      const fid = `${id}mb${i}`;
      defs.push(`<filter id="${fid}" ${FULL}><feTurbulence type="turbulence" baseFrequency="${(0.007 + L.dens * 0.01).toFixed(4)}" numOctaves="2" seed="${L.seed % 997}" result="t"/>` +
        `<feDisplacementMap in="SourceGraphic" in2="t" scale="${f(55 + L.dens * 55)}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
      const n = 6 + Math.round(L.dens * 9);
      let bands = '';
      for (let k = 0; k < n; k++) {
        const y = -R + r() * 2 * R, h = r.range(3, 11);
        bands += `<rect x="${f(-R - 60)}" y="${f(y)}" width="${f(2 * R + 120)}" height="${f(h)}" fill="${k % 2 ? c2 : c1}"/>`;
      }
      inner = `<g filter="url(#${fid})"><g transform="translate(${f(bb.cx)} ${f(bb.cy)}) rotate(${f(L.ang)})">${bands}</g></g>`;
    }
    const Rg = region(S, sh, id, defs);
    return `<g filter="url(#${id}wet)">${Rg.open}<g${jamMask(jamWindow(S, sh), id, defs)}>${inner}</g>${Rg.close}</g>`;
  }

  /** Points spread evenly along a stroke, centered (half a gap in from each tip), so even a
   *  sparse layout keeps every stroke of a letter or face visible. With `atLeast`, the gaps are
   *  never shorter than sp (for pieces that must not touch). */
  function along(st, sp, atLeast) {
    const seg = [];
    let len = 0;
    for (let k = 1; k < st.length; k++) { const l = Math.hypot(st[k][0] - st[k - 1][0], st[k][1] - st[k - 1][1]); seg.push(l); len += l; }
    if (!len) return st.length ? [st[0].slice()] : [];
    const n = Math.max(1, atLeast ? Math.floor(len / sp) : Math.round(len / sp)), out = [];
    let k = 0, at = 0;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) * len / n;
      while (k < seg.length - 1 && at + seg[k] < t) at += seg[k++];
      const u = seg[k] ? (t - at) / seg[k] : 0;
      out.push([st[k][0] + (st[k + 1][0] - st[k][0]) * u, st[k][1] + (st[k + 1][1] - st[k][1]) * u]);
    }
    return out;
  }

  function sprinkleLayer(L, i, S, sh, id) {
    const r = CK.rng(L.seed), bb = sh.bbox, colors = CK.palettes[L.pal].colors;
    const area = bb.w * bb.h * 0.6 / 1000;
    const per = { non: [2, 12], jim: [0.6, 4.5], conf: [0.3, 2.2] }[L.typ];
    // jimmies & confetti can be resized; bigger pieces come in somewhat fewer numbers.
    // Confetti on text or a face also follows the letter/face size, so a letter is always
    // several pieces tall and stays readable (Sprinkle size then adjusts from there).
    const onLines = L.loc === 'text' || L.loc === 'face';
    const sz = L.typ === 'non' ? 1 : L.sz * (L.typ === 'conf' && onLines ? U.clamp(L.s / 70, 0.35, 1.5) : 1);
    const n = area * (per[0] + L.dens * per[1]) / sz;
    // confetti pieces are big enough to notice overlaps: keep their centers at least
    // one piece apart (max radius 4.4 + stroke, twice, plus a hair of space)
    const conf = L.typ === 'conf', minDist = conf ? 10 * sz : 0;
    // keep every piece off a Linzer's jam: pad by the biggest piece's reach
    const jam = jamWindow(S, sh), pad = { non: 2.2, jim: 6.1 * sz, conf: 5.2 * sz }[L.typ];
    let pts;
    if (L.loc === 'all') pts = sampleInside(sh, Math.min(900, Math.round(n)), r, { margin: 2, minDist, jam, pad });
    else if (L.loc === 'edge') pts = sampleInside(sh, Math.min(600, Math.round(n * 0.4)), r, { edge: 20, minDist, jam, pad });
    else if (L.loc === 'center') pts = sampleInside(sh, Math.min(500, Math.round(n * 0.35)), r, { center: [sh.anchor[0], sh.anchor[1], Math.min(bb.w, bb.h) * 0.3], minDist, jam, pad });
    else {
      // Density sweeps the spacing along the lines from sparse to packed, evenly across the
      // slider (geometric, so every step looks like a similar change). Confetti goes no closer
      // than one piece apart, since closer pieces would overlap.
      const sp = conf ? minDist * (1.9 - 0.9 * L.dens) : { non: 3.4, jim: 6.5 * sz }[L.typ] * { non: 5, jim: 4 }[L.typ] * Math.pow({ non: 0.11, jim: 0.14 }[L.typ], L.dens);
      const jit = conf ? 0 : 1 + L.dens * 1.5;
      // nonpareils pile up two deep at full density, one deep at the sparse end
      const deep = () => (L.typ === 'non' ? 1 + (r() < L.dens ? 1 : 0) : 1);
      const g = placed(L, L.loc);
      pts = [];
      g.strokes.forEach((st) => along(st, sp, conf).forEach(([x, y]) => {
        for (let k = deep(); k > 0; k--) pts.push([x + r.range(-jit, jit), y + r.range(-jit, jit)]);
      }));
      g.dots.forEach(([x, y, rr]) => {
        const R = Math.max(rr, 3), k = Math.max(1, Math.round(Math.PI * R * R / (sp * sp)) * (L.typ === 'non' ? 2 : 1));
        for (let j = 0; j < k; j++) { const a = r() * Math.PI * 2, q = R * Math.sqrt(r()); pts.push([x + q * Math.cos(a), y + q * Math.sin(a)]); }
      });
      // where letter strokes meet or cross, drop confetti that would land on a neighbor
      if (conf) pts = pts.reduce((keep, p) => (keep.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < minDist) ? keep : keep.concat([p])), []);
      pts = pts.filter(([x, y]) => !onJam(jam, x, y, pad));
    }
    let out = '';
    for (const [x, y] of pts) {
      const c = r.pick(colors);
      if (L.typ === 'non') out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r.range(1.5, 2.2))}" fill="${c}"/>`;
      else if (L.typ === 'jim') {
        const a = r() * Math.PI, len = r.range(3, 4.6) * sz, dx = Math.cos(a) * len, dy = Math.sin(a) * len;
        out += `<path d="M${f(x - dx)} ${f(y - dy)}L${f(x + dx)} ${f(y + dy)}" stroke="${c}"/>`;
      } else out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r.range(3.4, 4.4) * sz)}" fill="${c}" stroke="${U.shade(c, -0.15)}" stroke-width="${f(0.8 * sz)}"/>`;
    }
    const attrs = L.typ === 'jim' ? ` stroke-width="${f(3 * sz)}" stroke-linecap="round"` : '';
    return `<g filter="url(#${id}drop)"${attrs}>${out}</g>`;
  }

  const CANDY_SIZE = { mm: 9, kiss: 11, chip: 7, drag: 3.8, redhot: 4.6, pep: 5 };
  function candyLayer(L, i, S, sh, id) {
    const r = CK.rng(L.seed), sz = CANDY_SIZE[L.typ], colors = CK.palettes[L.pal].colors;
    const many = L.typ === 'pep' ? 4 : 1;
    const minDist = L.typ === 'pep' ? 4 : sz * 2.1;
    const jam = jamWindow(S, sh), pad = L.typ === 'kiss' ? 12 : L.typ === 'pep' ? 6 : sz;
    let pts;
    if (L.loc === 'scatter') pts = sampleInside(sh, L.n * many, r, { minDist, margin: sz * 0.6, jam, pad });
    else if (L.loc === 'edge') pts = sampleInside(sh, L.n * many, r, { minDist, edge: 14 + sz, jam, pad });
    else if (L.loc === 'spots') pts = L.spots.map((p) => p.slice());
    else {
      const g = placed(L, L.loc);
      pts = [];
      g.strokes.forEach((st) => U.resample(st, L.typ === 'pep' ? 4 : sz * 2.1).forEach((p) => pts.push(p)));
      g.dots.forEach(([x, y]) => pts.push([x, y]));
      pts = pts.filter(([x, y]) => !onJam(jam, x, y, pad));
    }
    let out = '';
    for (const [x, y] of pts) {
      const T = `translate(${f(x)} ${f(y)})`;
      switch (L.typ) {
        case 'mm':
          out += `<g transform="${T}"><ellipse rx="9" ry="8.4" fill="${r.pick(colors)}"/><ellipse rx="9" ry="8.4" fill="url(#${id}cshade)"/>` +
            `<ellipse cx="-2.8" cy="-3.6" rx="3.4" ry="1.8" fill="#fff" opacity=".55" transform="rotate(-30 -2.8 -3.6)"/></g>`;
          break;
        case 'kiss':
          out += `<g transform="${T} rotate(${f(r.range(-12, 12))})"><path d="M0 -12C2.5 -6 10 -3 11 3C11.6 8.5 6 11 0 11C-6 11 -11.6 8.5 -11 3C-10 -3 -2.5 -6 0 -12Z" fill="url(#${id}kiss)"/>` +
            `<path d="M-2 -7C-4.5 -3 -6.5 0 -6.5 4" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/></g>`;
          break;
        case 'chip':
          out += `<g transform="${T} rotate(${f(r.range(-60, 60))}) scale(.62)"><path d="M0 -12C2.5 -6 10 -3 11 3C11.6 8.5 6 11 0 11C-6 11 -11.6 8.5 -11 3C-10 -3 -2.5 -6 0 -12Z" fill="#3a2213"/>` +
            `<path d="M-2 -7C-4.5 -3 -6.5 0 -6.5 4" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/></g>`;
          break;
        case 'drag':
          out += `<circle cx="${f(x)}" cy="${f(y)}" r="3.8" fill="url(#${id}silver)"/>`;
          break;
        case 'redhot':
          out += `<g transform="${T}"><circle r="4.6" fill="#d10f1f"/><circle r="4.6" fill="url(#${id}cshade)"/><circle cx="-1.5" cy="-1.6" r="1.2" fill="#fff" opacity=".6"/></g>`;
          break;
        case 'pep': {
          const k = r.int(4, 6), angs = Array.from({ length: k }, () => r() * Math.PI * 2).sort((a, b) => a - b);
          const c = r.pick(['#ffffff', '#ffffff', '#e4002b', '#ffd6dc', '#e4002b', '#f7f7f7']);
          const poly = angs.map((a) => { const rr = r.range(2, 6); return [x + rr * Math.cos(a), y + rr * Math.sin(a)]; });
          out += `<path d="${U.poly(poly, true)}" fill="${c}" stroke="#000" stroke-opacity=".08" stroke-width=".6"/>`;
          break;
        }
      }
    }
    return `<g filter="url(#${id}dropC)">${out}</g>`;
  }

  /* ---------------- bite ---------------- */
  function bite(S, sh, id, top) {
    const r = CK.rng(S.bite.seed), [ax, ay] = sh.anchor, a = S.bite.a * Math.PI / 180;
    const dx = Math.cos(a), dy = Math.sin(a);
    let ex = ax, ey = ay;
    for (let t = 0; t < 420; t += 2) {
      const x = ax + dx * t, y = ay + dy * t;
      if (!G().inside(sh.d, x, y)) break;
      ex = x; ey = y;
    }
    const R = 26 + S.bite.sz * 44, mx = ex + dx * R * 0.42, my = ey + dy * R * 0.42;
    // Tooth marks go all the way round the bite, so wherever it cuts the cookie (on angular
    // shapes it can reach past the side facing the middle) the edge is scalloped, never a
    // smooth arc. The teeth overlap their neighbors so no plain stretch shows between them.
    const circles = [[mx, my, R]], inward = a + Math.PI, teeth = 16;
    for (let j = 0; j < teeth; j++) {
      const b = inward + j * Math.PI * 2 / teeth + r.range(-0.04, 0.04);
      circles.push([mx + Math.cos(b) * R * 0.97, my + Math.sin(b) * R * 0.97, R * r.range(0.24, 0.3)]);
    }
    const cs = circles.map(([x, y, rr]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}"/>`).join('');
    const crumb = U.shade(DOUGH[S.dough.t].raw, 0.05);
    // Crumbs fall on the plate, never past its rim. The plate is a circle round the middle of
    // the picture and the cookie is scaled about that same point, so measure in cookie units
    // (rotation doesn't matter). When there's no room out past the bite, a crumb lands closer
    // in, and as a last resort it's pulled straight back onto the plate.
    const plateR = 178 / cookieScale(S.shape.sz) - 5;
    const onPlate = (x, y) => Math.hypot(x - 200, y - 200) <= plateR;
    let crumbs = '';
    const n = r.int(4, 8);
    for (let k = 0; k < n; k++) {
      let cx, cy;
      for (let t = 0; t < 30; t++) {
        const reach = 1 - t / 30;
        const dist = R * (0.3 + 0.6 * reach) + r.range(6, 6 + 34 * reach), side = r.range(-R * 0.9, R * 0.9);
        cx = ex + dx * dist - dy * side; cy = ey + dy * dist + dx * side;
        if (onPlate(cx, cy)) break;
      }
      const off = Math.hypot(cx - 200, cy - 200);
      if (off > plateR) { cx = 200 + (cx - 200) * plateR / off; cy = 200 + (cy - 200) * plateR / off; }
      const m = r.int(4, 6), poly = [];
      for (let j = 0; j < m; j++) { const aa = j / m * Math.PI * 2 + r.range(-0.3, 0.3), rr = r.range(1.5, 4.5); poly.push([cx + rr * Math.cos(aa), cy + rr * Math.sin(aa)]); }
      crumbs += `<path d="${U.poly(poly, true)}" fill="${r() < 0.5 ? top : crumb}"/>`;
    }
    return {
      mask: `<mask id="${id}bite" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="600"><rect x="-100" y="-100" width="600" height="600" fill="#fff"/><g fill="#000">${cs}</g></mask>`,
      rim: `<g clip-path="url(#${id}clip)" fill="none" stroke="${crumb}" stroke-width="8">${cs}</g>`,
      crumbs: `<g filter="url(#${id}drop)">${crumbs}</g>`,
    };
  }

  /* ---------------- main ---------------- */
  function render(input, opts = {}) {
    const S = CK.state.sanitize(input);
    const size = opts.size || 400;
    // nothing to draw until a dough and a shape are chosen: just the empty plate
    if (!CK.state.ready(S)) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="${size}" height="${size}"></svg>`;
    const id = (opts.uid || 'ck') + '-';
    const sh = CK.shapes.get(S.shape), d = sh.d;
    const top = doughColor(S.dough.t, S.bake);
    const th = S.dough.th;
    const defs = [];
    defs.push(`<clipPath id="${id}clip"><path d="${d}"/></clipPath>`);
    defs.push(commonDefs(id, S, top));

    const depth = 3 + th * 13, side = U.shade(top, -0.3);
    let c = `<path d="${d}" transform="translate(2 ${f(depth + 5)})" fill="#000" opacity=".3" filter="url(#${id}shadow)"/>`;
    for (let k = 3; k >= 1; k--) c += `<path d="${d}" transform="translate(0 ${f(depth * k / 3)})" fill="${U.shade(side, -0.07 * (k - 1))}"/>`;
    c += `<path d="${d}" fill="${top}"/>`;
    c += `<g clip-path="url(#${id}clip)">${doughSurface(S, sh, id, top, defs)}</g>`;
    c += `<path d="${d}" fill="none" stroke="${U.shade(top, -0.2)}" stroke-width=".8"/>`;
    c += baseCoat(S, sh, id, defs);
    if (S.dough.t === 'linzer') c += linzerWindow(S, sh, id, top);
    S.layers.forEach((L, i) => {
      if (!L.on) return;
      if (L.k === 'pipe') c += pipeLayer(L, i, S, sh, id, defs);
      else if (L.k === 'wet') c += wetLayer(L, i, S, sh, id, defs);
      else if (L.k === 'spr') c += sprinkleLayer(L, i, S, sh, id);
      else c += candyLayer(L, i, S, sh, id);
    });

    let mask = '', crumbs = '';
    if (S.bite.on) {
      const b = bite(S, sh, id, top);
      defs.push(b.mask);
      c += b.rim;
      mask = ` mask="url(#${id}bite)"`;
      crumbs = b.crumbs;
    }
    const T = `translate(200 200) rotate(${f(S.shape.rot)}) scale(${cookieScale(S.shape.sz).toFixed(3)}) translate(-200 -200)`;
    const title = S.meta.cn ? `<title>${U.esc(S.meta.cn)}${S.meta.n ? ' by ' + U.esc(S.meta.n) : ''}</title>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="${size}" height="${size}">${title}<defs>${defs.join('')}</defs>` +
      `<g transform="${T}"><g${mask}>${c}</g>${crumbs}</g></svg>`;
  }

  render.DOUGH = DOUGH;
  render.doughColor = doughColor;
  render.scale = cookieScale;
  render.inches = inches;
  CK.render = render;
})(window.CK = window.CK || {});
