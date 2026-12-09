/* Downloads, clipboard, share links and the RSVP email. */
(function (CK) {
  'use strict';

  function fileName(S, ext) {
    const base = (S.meta.cn || S.meta.n || 'my-cookie').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-cookie';
    return base + '.' + ext;
  }

  function download(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function svgText(S, size = 800) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + CK.render(S, { uid: 'ex', size });
  }

  function downloadSVG(S) {
    download(fileName(S, 'svg'), new Blob([svgText(S)], { type: 'image/svg+xml' }));
  }

  function downloadPNG(S, size = 1200) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(new Blob([svgText(S, size)], { type: 'image/svg+xml' }));
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = c.height = size;
        c.getContext('2d').drawImage(img, 0, 0, size, size);
        URL.revokeObjectURL(url);
        c.toBlob((blob) => {
          if (!blob) return reject(new Error('PNG failed'));
          download(fileName(S, 'png'), blob);
          resolve();
        }, 'image/png');
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('PNG failed')); };
      img.src = url;
    });
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { /* ignore */ }
      ta.remove();
      return ok;
    }
  }

  function siteUrl() {
    return CK.config.SITE_URL || location.href.split('#')[0];
  }
  const shareLink = (code) => siteUrl() + '#c=' + code;

  function mailto(S, code) {
    const host = CK.config.HOST_NAME || 'there';
    const subject = `Cookie RSVP: ${S.meta.n} — “${S.meta.cn}”`;
    let body = `Hi ${host}!\r\n\r\nCount me in for the cookie party! Here's my cookie, “${S.meta.cn}”:\r\n\r\n${code}\r\n\r\n`;
    const link = shareLink(code);
    if (!/^file:/.test(link) && (body.length + link.length) < 1800) body += `See it here: ${link}\r\n\r\n`;
    body += `— ${S.meta.n}`;
    return `mailto:${encodeURIComponent(CK.config.HOST_EMAIL).replace(/%40/g, '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  CK.exporter = { downloadSVG, downloadPNG, copy, shareLink, mailto };
})(window.CK = window.CK || {});
