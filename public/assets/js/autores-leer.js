/* Autores independientes · Lee el libro en el equipo de la persona: PDF, Word (.docx), EPUB y texto.
   Devuelve bloques {t, h}: h marca un título. armar() los convierte en las partes que usa el lector.
   Lo que no toca el navegador es puro y se prueba en tests/auditoria/autores.test.js. */
(function (raiz) {
  'use strict';
  var MB = 40, PAGINAS = 1500;
  var RE_CAP = /^(cap[ií]tulo|chapter|chapitre|parte|part|libro|book|acto|escena|canto|pr[oó]logo|ep[ií]logo|introducci[oó]n|prefacio|agradecimientos|dedicatoria|conclusi[oó]n|cuento)\b[^.!?]{0,70}$/i;
  function aviso(t) { return Object.assign(new Error(t), { propio: true }); }
  function limpio(s) { return String(s || '').replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim(); }
  function moda(l) { var c = {}, m = null; l.forEach(function (x) { c[x[0]] = (c[x[0]] || 0) + x[1]; }); for (var k in c) if (m === null || c[k] > c[m]) m = k; return m === null ? 0 : Number(m); }

  /* ── PDF: de líneas con posición a párrafos ── */
  function paginasABloques(paginas) {
    var todas = [].concat.apply([], paginas), alto = moda(todas.map(function (l) { return [Math.round(l.h * 2) / 2, l.t.length]; })) || 12;
    // Encabezados y pies que se repiten, y números de página.
    var bordes = {}, clave = function (l) { return l.t.toLowerCase().replace(/\d+/g, '#'); };
    paginas.forEach(function (p) { [p[0], p[1], p[p.length - 1]].filter(function (l, i, a) { return l && a.indexOf(l) === i; }).forEach(function (l) { bordes[clave(l)] = (bordes[clave(l)] || 0) + 1; }); });
    var tope = Math.max(3, paginas.length * 0.08);
    paginas = paginas.map(function (p) {
      return p.filter(function (l, i) { var borde = i < 2 || i === p.length - 1; return !(borde && (/^[-–—\s]*(\d{1,4}|[ivxlc]{1,7})[-–—\s]*$/i.test(l.t) || bordes[clave(l)] >= tope)) && !/(\.\s?){5,}\s*\d+$/.test(l.t); });
    });
    var saltos = [], margenes = {};
    paginas.forEach(function (p, n) { for (var i = 1; i < p.length; i++) { var d = p[i - 1].y - p[i].y; if (d > 0 && d < alto * 4) saltos.push([Math.round(d), 1]); } margenes[n] = moda(p.map(function (l) { return [Math.round(l.x), 1]; })); });
    var salto = moda(saltos) || alto * 1.3, ancho = Math.max.apply(null, todas.map(function (l) { return l.w || 0; }).concat(1)), out = [], buf = null;
    var cierra = function () {
      if (!buf) return;
      var verso = buf.l.length > 1 && buf.l.every(function (l) { return l.w < ancho * 0.72; });
      out.push({ h: buf.h, t: verso && !buf.h ? buf.l.map(function (l) { return l.t; }).join('\n') : limpio(buf.l.map(function (l) { return l.t; }).join(' ').replace(/([a-záéíóúñüç])[-\u2010] (?=[a-záéíóúñüç])/g, '$1')) }); buf = null;
    };
    paginas.forEach(function (p, n) {
      p.forEach(function (l, i) {
        var h = l.h > alto * 1.18 && l.t.length < 110, prev = buf && buf.l[buf.l.length - 1], d = i ? p[i - 1].y - l.y : 0;
        var corto = prev && prev.w < ancho * 0.8 && /[.!?…:»”"]$/.test(prev.t), sangria = l.x - margenes[n] > 7 && l.x - margenes[n] < 60;
        var nuevo = !buf || h !== buf.h || (i ? d > salto * 1.45 || d < 0 || (!h && (sangria || corto)) : !prev || /[.!?…»”"]$/.test(prev.t));
        if (nuevo) { cierra(); buf = { h: h, l: [] }; } buf.l.push(l);
      });
    });
    cierra(); return out;
  }

  /* ── De bloques a partes ── */
  function armar(bloques) {
    var partes = [], a = { t: '', p: [] }, hay = bloques.some(function (b) { return b.h; });
    bloques.forEach(function (b) {
      var t = b.t.trim(); if (!t) return;
      var titulo = (b.h && t.length < 160) || (t.length < 90 && t.indexOf('\n') < 0 && RE_CAP.test(t)) || (!hay && t.length < 60 && /^[IVXLC]{1,7}\.?$|^\d{1,3}\.?$/.test(t));
      if (!titulo) { a.p.push(t); return; }
      if (a.p.length) { partes.push(a); a = { t: '', p: [] }; }
      a.t = limpio((a.t ? a.t + ' · ' : '') + t).slice(0, 200);
    });
    if (a.p.length) partes.push(a);
    // Una portadilla de una o dos líneas no merece su propia parte: se une a la siguiente.
    var r = [];
    partes.forEach(function (s) {
      var u = r[r.length - 1], n = u && u.p.join(' ').split(' ').length;
      if (u && r.length === 1 && n < 40 && !RE_CAP.test(u.t.split(' · ')[0])) { s.p = (u.t ? [u.t] : []).concat(u.p, s.p); if (!s.t) s.t = u.t; r.pop(); }
      r.push(s);
    });
    r.forEach(function (s, i) { if (!s.t) s.t = i ? 'Parte ' + (i + 1) : 'Inicio'; });
    if (r.length > 600) r = [{ t: 'Inicio', p: [].concat.apply([], r.map(function (s) { return [s.t].concat(s.p); })) }];
    return r;
  }
  function textoABloques(t) {
    return t.replace(/\r\n?/g, '\n').split(/\n\s*\n/).map(function (x) {
      var l = x.split('\n').map(function (y) { return y.trim(); }).filter(Boolean), verso = l.length > 1 && l.every(function (y) { return y.length < 60; });
      return { h: false, t: l.join(verso ? '\n' : ' ') };
    }).filter(function (b) { return b.t; });
  }

  /* ── Navegador ── */
  function cargarPdf() {
    if (raiz.pdfjsLib) return Promise.resolve(raiz.pdfjsLib);
    return new Promise(function (ok, mal) {
      var s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js'; s.integrity = 'sha384-uLiAv4VcjM5H2Jsqzl8EajEaxPugj1CIzQaCjQ8c5//vC+elhxO5pZfXGxoLQi1W'; s.crossOrigin = 'anonymous';
      s.onload = function () { pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js'; ok(pdfjsLib); };
      s.onerror = function () { mal(aviso('No se pudo cargar el lector de PDF. Revisa tu conexión e intenta de nuevo.')); }; document.head.appendChild(s);
    });
  }
  function leerPdf(b, avance) {
    return cargarPdf().then(function (L) { return L.getDocument({ data: new Uint8Array(b), isEvalSupported: false }).promise; })
      .catch(function (e) { throw e.propio ? e : aviso(e.name === 'PasswordException' ? 'Ese PDF tiene clave. Guarda una copia sin clave y súbela.' : 'No se pudo abrir ese PDF. Puede estar dañado.'); })
      .then(function (d) {
        var paginas = [], k = 0, letras = 0;
        if (d.numPages > PAGINAS) throw aviso('Ese PDF tiene más de ' + PAGINAS + ' páginas. Divídelo en tomos.');
        function sigue() {
          if (++k > d.numPages) {
            d.destroy();
            if (letras / paginas.length < 60) throw aviso('Este PDF parece hecho de fotos de las páginas: no trae texto que se pueda leer. Sube el archivo de Word con que lo escribiste.');
            return paginasABloques(paginas);
          }
          if (avance) avance(k, d.numPages);
          return d.getPage(k).then(function (p) { return p.getTextContent(); }).then(function (t) {
            var l = [], a = null;
            t.items.forEach(function (i) {
              if (!i.str.trim() && !a) return;
              var x = i.transform[4], y = i.transform[5], h = i.height || Math.abs(i.transform[3]) || 10;
              if (a && Math.abs(a.y - y) <= Math.max(2, h * 0.4)) { a.t += i.str; a.w = Math.max(a.w, x + i.width - a.x); if (i.str.trim()) a.h = Math.max(a.h, h); }
              else { if (a) l.push(a); a = { t: i.str, x: x, y: y, h: h, w: i.width }; }
              if (i.hasEOL && a) { l.push(a); a = null; }
            });
            if (a) l.push(a);
            l = l.map(function (z) { z.t = limpio(z.t); return z; }).filter(function (z) { return z.t; });
            l.forEach(function (z) { letras += z.t.length; }); paginas.push(l);
          }).then(sigue);
        }
        return sigue();
      });
  }
  // Word y EPUB son archivos comprimidos: se abren sin librerías.
  function abrirZip(b) {
    var v = new DataView(b), fin = -1, d = new TextDecoder(), m = {};
    for (var i = b.byteLength - 22; i >= 0 && i > b.byteLength - 66000; i--) if (v.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    if (fin < 0 || typeof DecompressionStream === 'undefined') throw new Error('zip');
    var p = v.getUint32(fin + 16, true), n = v.getUint16(fin + 10, true);
    while (n-- && v.getUint32(p, true) === 0x02014b50) {
      var ln = v.getUint16(p + 28, true); m[d.decode(new Uint8Array(b, p + 46, ln))] = { o: v.getUint32(p + 42, true), tam: v.getUint32(p + 20, true), met: v.getUint16(p + 10, true) };
      p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return { nombres: Object.keys(m), leer: function (x) {
      var e = m[x]; if (!e) return Promise.reject(new Error('falta ' + x));
      var ini = e.o + 30 + v.getUint16(e.o + 26, true) + v.getUint16(e.o + 28, true), c = new Blob([new Uint8Array(b, ini, e.tam)]);
      return e.met ? hastaTope(c.stream().pipeThrough(new DecompressionStream('deflate-raw'))) : c.text();
    } };
  }
  function hastaTope(s) {
    var r = s.getReader(), d = new TextDecoder(), t = '';
    return (function sigue() { return r.read().then(function (x) { if (x.done) return t + d.decode(); t += d.decode(x.value, { stream: true }); if (t.length > 40e6) { r.cancel(); throw new Error('grande'); } return sigue(); }); })();
  }
  function leerDocx(b) {
    return Promise.resolve().then(function () { return abrirZip(b); }).then(function (z) {
      return Promise.all([z.leer('word/document.xml'), z.leer('word/styles.xml').catch(function () { return ''; })]);
    }).then(function (x) {
      var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', lee = function (t) { return new DOMParser().parseFromString(t, 'application/xml'); }, titulos = {}, out = [];
      if (x[1]) Array.prototype.forEach.call(lee(x[1]).getElementsByTagNameNS(W, 'style'), function (e) {
        var n = e.getElementsByTagNameNS(W, 'name')[0]; if (n && /^(heading|t[ií]tulo) ?[1-3]$|^title$/i.test(n.getAttributeNS(W, 'val') || '')) titulos[e.getAttributeNS(W, 'styleId')] = 1;
      });
      Array.prototype.forEach.call(lee(x[0]).getElementsByTagNameNS(W, 'p'), function (e) {
        var t = '', s = e.getElementsByTagNameNS(W, 'pStyle')[0];
        Array.prototype.forEach.call(e.getElementsByTagNameNS(W, '*'), function (z) { if (z.localName === 't') t += z.textContent; else if (z.localName === 'br' && z.getAttributeNS(W, 'type') !== 'page') t += '\n'; else if (z.localName === 'tab' && z.parentNode.localName === 'r') t += ' '; });
        t = t.split('\n').map(limpio).filter(Boolean).join('\n'); if (t && !/(\.\s?){5,}\s*\d+$/.test(t)) out.push({ h: !!(s && titulos[s.getAttributeNS(W, 'val')]), t: t });
      });
      if (!out.length) throw new Error('vacío'); return out;
    }).catch(function () { throw aviso('No se pudo abrir ese documento de Word. Guárdalo como .docx o PDF y prueba de nuevo.'); });
  }
  function leerEpub(b) {
    var z, base;
    return Promise.resolve().then(function () { z = abrirZip(b); return z.leer('META-INF/container.xml'); }).then(function (x) {
      var opf = new DOMParser().parseFromString(x, 'application/xml').getElementsByTagName('rootfile')[0].getAttribute('full-path'); base = opf.replace(/[^/]*$/, ''); return z.leer(opf);
    }).then(function (x) {
      var X = new DOMParser().parseFromString(x, 'application/xml'), m = {}, out = [], l;
      Array.prototype.forEach.call(X.getElementsByTagNameNS('*', 'item'), function (i) { if (!/\bnav\b/.test(i.getAttribute('properties') || '')) m[i.getAttribute('id')] = i.getAttribute('href'); });
      l = Array.prototype.map.call(X.getElementsByTagNameNS('*', 'itemref'), function (i) { return m[i.getAttribute('idref')]; }).filter(Boolean);
      return l.reduce(function (q, h) {
        return q.then(function () { return z.leer(base + decodeURIComponent(h)).catch(function () { return ''; }); }).then(function (t) {
          var D = new DOMParser().parseFromString(t, 'text/html'); Array.prototype.forEach.call(D.querySelectorAll('script,style,nav'), function (e) { e.remove(); });
          Array.prototype.forEach.call(D.querySelectorAll('br'), function (e) { e.replaceWith('\n'); });
          Array.prototype.forEach.call(D.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,pre,div'), function (e) {
            if (/^(DIV|BLOCKQUOTE|LI)$/.test(e.tagName) && e.querySelector('h1,h2,h3,h4,p,div,li,blockquote')) return;
            var v = e.textContent.split('\n').map(limpio).filter(Boolean).join(e.innerHTML.indexOf('\n') >= 0 && !/<br/i.test(t) ? ' ' : '\n'); if (v) out.push({ h: /^H[1-4]$/.test(e.tagName), t: v });
          });
        });
      }, Promise.resolve()).then(function () { if (!out.length) throw new Error('vacío'); return out; });
    }).catch(function () { throw aviso('No se pudo abrir ese EPUB. Puede estar dañado o protegido. Prueba con el PDF o el Word.'); });
  }
  function leer(f, avance) {
    var ext = String((f.name.match(/\.([a-z0-9]+)$/i) || [])[1] || '').toLowerCase();
    if (['pdf', 'docx', 'epub', 'txt'].indexOf(ext) < 0) return Promise.reject(aviso('Sube tu libro en PDF, Word (.docx), EPUB o texto (.txt).'));
    if (f.size > MB * 1048576) return Promise.reject(aviso('Ese archivo pesa más de ' + MB + ' MB. Guarda una copia sin imágenes o en Word.'));
    return f.arrayBuffer().then(function (b) {
      if (ext === 'pdf') return leerPdf(b, avance); if (ext === 'docx') return leerDocx(b); if (ext === 'epub') return leerEpub(b);
      var t = new TextDecoder('utf-8').decode(b); if (t.indexOf('\ufffd') >= 0) t = new TextDecoder('windows-1252').decode(b); return textoABloques(t);
    }).then(armar);
  }
  // La portada se achica en el equipo: así pesa poco y pierde la ubicación y otros datos de la foto.
  function portada(f) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return Promise.reject(aviso('La portada tiene que ser una imagen JPG, PNG o WebP.'));
    return new Promise(function (ok, mal) {
      var u = URL.createObjectURL(f), i = new Image(); i.onerror = function () { URL.revokeObjectURL(u); mal(aviso('No se pudo abrir esa imagen.')); };
      i.onload = function () {
        var k = Math.min(1, 640 / i.width, 960 / i.height), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        var q = 0.86, d = c.toDataURL('image/jpeg', q); while (d.length > 380000 && q > 0.4) { q -= 0.12; d = c.toDataURL('image/jpeg', q); } ok(d);
      }; i.src = u;
    });
  }
  var API = { leer: leer, portada: portada, armar: armar, paginasABloques: paginasABloques, textoABloques: textoABloques };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.LDLeerLibro = API;
})(typeof window !== 'undefined' ? window : globalThis);
