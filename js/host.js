/* Host corner (#host): paste RSVP emails or codes, get a printable sheet of cookies. */
(function (CK) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const KEY = 'ck-host-input';

  /** Find every cookie code in arbitrary pasted text. Email clients sometimes wrap long
   *  codes across lines, so if a code doesn't decode we try gluing following lines on. */
  async function extract(text) {
    const lines = text.split(/\r?\n/);
    const found = [], bad = [], seen = new Set();
    for (let i = 0; i < lines.length; i++) {
      const re = /CK[01]\.[A-Za-z0-9_-]+/g;
      let m;
      while ((m = re.exec(lines[i]))) {
        let code = m[0], S = null;
        try { S = await CK.state.decode(code); } catch (e) {
          // try joining wrapped continuation lines
          let joined = code;
          for (let j = i + 1; j < Math.min(lines.length, i + 8) && !S; j++) {
            const cont = /^[A-Za-z0-9_-]+/.exec(lines[j].trim());
            if (!cont) break;
            joined += cont[0];
            try { S = await CK.state.decode(joined); code = joined; } catch (e2) { /* keep going */ }
          }
        }
        if (S) {
          const key = JSON.stringify(S);
          if (!seen.has(key)) { seen.add(key); found.push(S); }
        } else bad.push(code.length > 24 ? code.slice(0, 24) + '…' : code);
      }
    }
    return { found, bad };
  }

  async function show() {
    const text = $('#host-input').value;
    try { localStorage.setItem(KEY, text); } catch (e) { /* ignore */ }
    const { found, bad } = await extract(text);
    const sheet = $('#host-sheet');
    sheet.replaceChildren();
    found.forEach((S, i) => {
      const fig = document.createElement('figure');
      fig.className = 'host-card';
      const art = document.createElement('div');
      art.className = 'host-cookie';
      art.innerHTML = CK.render(S, { uid: 'h' + i, size: 400 });
      const cap = document.createElement('figcaption');
      const t = document.createElement('strong');
      t.textContent = S.meta.cn ? `“${S.meta.cn}”` : 'Untitled cookie';
      const by = document.createElement('span');
      by.textContent = S.meta.n ? 'by ' + S.meta.n : '';
      cap.append(t, by);
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'host-remove no-print';
      rm.title = 'Remove from sheet';
      rm.setAttribute('aria-label', 'Remove from sheet');
      rm.textContent = '✕';
      rm.onclick = () => { fig.remove(); count(); };
      fig.append(rm, art, cap);
      sheet.appendChild(fig);
    });
    const err = $('#host-errors');
    err.textContent = '';
    if (!found.length && !bad.length) err.textContent = 'No cookie codes found. Codes start with “CK1.”';
    if (bad.length) err.textContent = `Couldn't read ${bad.length} code${bad.length > 1 ? 's' : ''}: ${bad.join(', ')} (maybe cut off when copying?)`;
    count();
  }

  function count() {
    const n = document.querySelectorAll('.host-card').length;
    $('#host-count').textContent = n ? `${n} cookie${n > 1 ? 's' : ''} 🍪` : '';
  }

  function layout() {
    const sheet = $('#host-sheet');
    sheet.className = 'host-sheet per-' + $('#host-per').value + ($('#host-names').checked ? '' : ' no-names');
  }

  CK.host = {
    init() {
      try { $('#host-input').value = localStorage.getItem(KEY) || ''; } catch (e) { /* ignore */ }
      $('#host-go').addEventListener('click', show);
      $('#host-per').addEventListener('change', layout);
      $('#host-names').addEventListener('change', layout);
      $('#host-print').addEventListener('click', () => window.print());
      layout();
    },
    enter() {
      if ($('#host-input').value.trim() && !document.querySelector('.host-card')) show();
    },
    extract,
  };
})(window.CK = window.CK || {});
