/* Startup, routing (#host, #c=CODE), header string lights and falling snow. */
(function (CK) {
  'use strict';
  const $ = (s) => document.querySelector(s);

  function partyInfo() {
    const c = CK.config;
    document.title = `${c.PARTY_TITLE} · Bake your RSVP`;
    $('#party-title').textContent = c.PARTY_TITLE;
    $('#party-when').textContent = [c.PARTY_DATE, c.PARTY_TIME, c.PARTY_PLACE].filter(Boolean).join(' · ');
    document.querySelectorAll('.host-name').forEach((el) => { el.textContent = c.HOST_NAME || 'the host'; });
  }

  function route() {
    const host = location.hash === '#host';
    $('#designer').hidden = host;
    $('#host').hidden = !host;
    document.body.classList.toggle('in-host', host);
    if (host) CK.host.enter();
  }

  async function loadFromHash() {
    const m = /^#c=(.+)$/.exec(location.hash);
    if (!m) return null;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const S = await CK.state.decode(decodeURIComponent(m[1]));
      setTimeout(() => CK.ui.toast(S.meta.cn ? `Here's “${S.meta.cn}”! 🍪` : 'Cookie loaded! 🍪'), 300);
      return S;
    } catch (e) {
      setTimeout(() => CK.ui.toast('Hmm, that cookie link looks broken.'), 300);
      return null;
    }
  }

  function snow() {
    const cv = $('#snow');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { cv.remove(); return; }
    const ctx = cv.getContext('2d');
    let W, H, flakes = [];
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.width = innerWidth * dpr;
      H = cv.height = innerHeight * dpr;
      const n = Math.round(Math.min(120, innerWidth / 12));
      flakes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 2.2 + 0.8) * dpr, s: Math.random() * 0.6 + 0.3, w: Math.random() * Math.PI * 2 }));
    };
    resize();
    addEventListener('resize', resize);
    const tick = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.beginPath();
        for (const p of flakes) {
          p.y += p.s * p.r * 0.6;
          p.w += 0.01;
          p.x += Math.sin(p.w) * 0.4;
          if (p.y > H + 5) { p.y = -5; p.x = Math.random() * W; }
          ctx.moveTo(p.x + p.r, p.y);
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // Draw the light-string wire as one gentle sag and hang every bulb's socket
  // exactly on it. The curve is a symmetric quadratic Bezier, i.e. a parabola,
  // so its height at any x is easy to compute; redone whenever the width changes.
  function lights() {
    const ul = $('.lights');
    if (!ul) return;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'wire');
    const path = document.createElementNS(NS, 'path');
    svg.appendChild(path);
    ul.append(svg); // after the bulbs so their nth-child colours stay put
    const bulbs = [...ul.querySelectorAll('li')];
    const END_Y = 3, MID_Y = 19, OVERHANG = 0.02, SOCKET = 2; // px; socket straddles the wire
    const layout = () => {
      const W = ul.clientWidth;
      if (!W) return;
      const x0 = -W * OVERHANG, x2 = W * (1 + OVERHANG);
      const yc = 2 * MID_Y - END_Y; // control point that puts the curve's lowest point at MID_Y
      path.setAttribute('d', `M${x0},${END_Y} Q${W / 2},${yc} ${x2},${END_Y}`);
      const yAt = (x) => { const t = (x - x0) / (x2 - x0); return END_Y + 4 * t * (1 - t) * (MID_Y - END_Y); };
      for (const li of bulbs) li.style.setProperty('--y', `${(yAt(li.offsetLeft + li.offsetWidth / 2) + SOCKET).toFixed(1)}px`);
    };
    layout();
    if (window.ResizeObserver) new ResizeObserver(layout).observe(ul);
    else addEventListener('resize', layout);
  }

  async function start() {
    partyInfo();
    lights();
    let S = await loadFromHash();
    if (!S) {
      try {
        const saved = localStorage.getItem('ck-design');
        if (saved) S = CK.state.sanitize(JSON.parse(saved));
      } catch (e) { /* ignore */ }
    }
    CK.ui.init(S || CK.state.blank());
    CK.host.init();
    route();
    addEventListener('hashchange', async () => {
      if (location.hash.startsWith('#c=')) {
        const S2 = await loadFromHash();
        if (S2) CK.ui.load(S2);
        route();
      } else route();
    });
    snow();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window.CK = window.CK || {});
