/* Clío · Leer una página pública a partir de su enlace, a pedido de la persona.
   Trae el título, la fecha y los párrafos tal como están; no resume ni usa IA. No guarda la página.
   Quien pega el enlace elige la dirección, así que el servidor solo abre sitios de internet:
   se revisa la dirección IP al conectar (también al redirigir), nunca redes internas.
   Respeta robots.txt y no intenta pasar claves ni verificaciones humanas. */
'use strict';
const http = require('http'), https = require('https'), dns = require('dns'), net = require('net'), zlib = require('zlib');
const { _fechaDeEnlace: fechaDeEnlace, _fechaDePagina: fechaDePagina } = require('./prensa');

const MAX = 1500000, TOTAL = 20000, AGENTE = 'LogoDemocracy-Clio/1.0', MAX_TEXTO = 80000;
const falla = (codigo, texto) => Object.assign(new Error(texto), { status: 422, codigo });
const F = {
  url: () => falla('url', 'Ese enlace no se puede abrir. Copia la dirección completa de una página pública.'),
  permiso: () => falla('permiso', 'Este sitio pide que los programas no lean esa página. Ábrela tú, guárdala como PDF y agrégala como documento.'),
  verificacion: () => falla('verificacion', 'Esa página pide una clave o comprobar que eres una persona, y Clío no puede hacerlo por ti. Ábrela tú, guárdala como PDF y agrégala como documento.'),
  documento: () => falla('documento', 'Ese enlace es un documento, no una página. Descárgalo y agrégalo como documento.'),
  vacia: () => falla('vacia', 'Abrí la página, pero no pude leer su texto. Ábrela tú, guárdala como PDF y agrégala como documento.'),
  caida: () => falla('caida', 'La página no respondió. Revisa el enlace o intenta de nuevo en un rato.')
};

/* ---------- solo internet, nunca redes internas ---------- */
const internas = new net.BlockList();
[['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]].forEach(r => internas.addSubnet(r[0], r[1], 'ipv4'));
// En IPv6 solo se aceptan direcciones globales (2000::/3), sin las que esconden una IPv4 dentro.
const globales6 = new net.BlockList(); globales6.addSubnet('2000::', 3, 'ipv6');
const raras6 = new net.BlockList(); [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]].forEach(r => raras6.addSubnet(r[0], r[1], 'ipv6'));
function ipPublica(ip) {
  const v = net.isIP(ip);
  return v === 4 ? !internas.check(ip, 'ipv4') : v === 6 ? globales6.check(ip, 'ipv6') && !raras6.check(ip, 'ipv6') : false;
}
function direccion(texto) {
  let u; try { u = new URL(String(texto || '').trim()); } catch (e) { throw F.url(); }
  const h = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password || u.href.length > 600) throw F.url();
  if (net.isIP(h.replace(/^\[|\]$/g, '')) || !/^[a-z0-9.-]+\.[a-z0-9-]{2,}$/.test(h) || /(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|example|onion|arpa)$/.test(h)) throw F.url();
  u.hash = ''; return u;
}
// La revisión se hace en la misma consulta que usa la conexión: así no se puede cambiar la dirección entre medio.
function resolver(host, opciones, listo) {
  dns.lookup(host, { all: true }, (e, l) => {
    if (e) return listo(e);
    if (!l.length || !l.every(x => ipPublica(x.address))) return listo(F.url());
    return opciones && opciones.all ? listo(null, l) : listo(null, l[0].address, l[0].family);
  });
}
function pedir(u, hasta, max) {
  return new Promise((ok, mal) => {
    const queda = hasta - Date.now(); if (queda < 500) return mal(F.caida());
    const q = (u.protocol === 'https:' ? https : http).get(u, { lookup: resolver, agent: false, headers: { 'User-Agent': AGENTE, Accept: 'text/html,application/xhtml+xml,text/plain;q=0.8', 'Accept-Language': 'es', 'Accept-Encoding': 'gzip, deflate, br' } }, r => {
      const partes = []; let n = 0;
      const fin = () => { clearTimeout(t); ok({ estado: r.statusCode, cab: r.headers, cuerpo: abrir(Buffer.concat(partes), r.headers['content-encoding'], max) }); };
      if (r.statusCode >= 300 && r.statusCode < 400) { fin(); return q.destroy(); }
      r.on('data', b => { n += b.length; partes.push(b); if (n >= max) { fin(); q.destroy(); } }); r.on('end', fin); r.on('error', e => { clearTimeout(t); mal(e); });
    });
    const t = setTimeout(() => q.destroy(F.caida()), queda);
    q.on('error', e => { clearTimeout(t); mal(e); });
  });
}
// Descomprime con tope: una respuesta pequeña no puede llenar la memoria.
function abrir(b, tipo, max) {
  const op = { maxOutputLength: max * 4, finishFlush: zlib.constants.Z_SYNC_FLUSH };
  try {
    if (/gzip|deflate/.test(tipo || '')) return zlib.unzipSync(b, op);
    if (/br/.test(tipo || '')) return zlib.brotliDecompressSync(b, { maxOutputLength: max * 4 });
  } catch (e) { return Buffer.alloc(0); }
  return b;
}

/* ---------- robots.txt ---------- */
function calza(regla, ruta) {   // con * y $, sin expresiones regulares: el archivo lo escribe un tercero
  const fin = regla.endsWith('$'), p = (fin ? regla.slice(0, -1) : regla).split('*'); let i = 0;
  if (!ruta.startsWith(p[0])) return false; i = p[0].length;
  for (let k = 1; k < p.length; k++) {
    if (k === p.length - 1 && fin) return ruta.length - p[k].length >= i && ruta.endsWith(p[k]);
    const j = ruta.indexOf(p[k], i); if (j < 0) return false; i = j + p[k].length;
  }
  return !fin || i === ruta.length;
}
function permite(robots, ruta) {
  const grupos = []; let g = null, enReglas = true;
  String(robots || '').slice(0, 200000).split(/\r?\n/).slice(0, 5000).forEach(l => {
    const m = l.replace(/#.*/, '').match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i); if (!m) return; const k = m[1].toLowerCase(), v = m[2].slice(0, 500);
    if (k === 'user-agent') { if (enReglas) { g = { a: [], r: [] }; grupos.push(g); enReglas = false; } g.a.push(v.toLowerCase()); }
    else if ((k === 'allow' || k === 'disallow') && g) { enReglas = true; if (v) g.r.push([k === 'allow', v]); }
  });
  const mios = grupos.filter(x => x.a.some(a => a !== '*' && a && 'logodemocracy-clio'.startsWith(a))), l = mios.length ? mios : grupos.filter(x => x.a.includes('*'));
  let mejor = [true, ''];
  l.forEach(x => x.r.forEach(([si, v]) => { if (calza(v, ruta) && (v.length > mejor[1].length || (v.length === mejor[1].length && si))) mejor = [si, v]; }));
  return mejor[0];
}
async function puedeLeer(u, hasta) {
  try {
    let d = new URL('/robots.txt', u);
    for (let k = 0; k < 3; k++) {
      const r = await pedir(d, Math.min(hasta, Date.now() + 5000), 200000);
      if (r.estado >= 300 && r.estado < 400 && r.cab.location) { d = direccion(new URL(r.cab.location, d).href); continue; }
      return r.estado !== 200 || /^\s*</.test(r.cuerpo.toString('utf8', 0, 200)) || permite(r.cuerpo.toString('utf8'), u.pathname + u.search);
    }
  } catch (e) { /* sin robots.txt legible no hay una prohibición que respetar */ }
  return true;
}

/* ---------- de HTML a párrafos, en una sola pasada ---------- */
const NOMBRES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', hellip: '…', iexcl: '¡', iquest: '¿', ordm: 'º', ordf: 'ª', deg: '°', ntilde: 'ñ', Ntilde: 'Ñ', uuml: 'ü', Uuml: 'Ü', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú' };
const entidades = s => s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (t, k) => {
  if (k[0] !== '#') return Object.hasOwn(NOMBRES, k) ? NOMBRES[k] : t;
  const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1); return n > 31 && n < 0x110000 && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : ' ';
});
const plano = s => entidades(s).replace(/\s+/g, ' ').trim();
const FUERA = new Set(['nav', 'header', 'footer', 'aside', 'form', 'noscript', 'svg', 'button', 'select', 'iframe', 'template']);
const CRUDAS = new Set(['script', 'style', 'textarea']);
const SEGUIDO = new Set(['a', 'b', 'i', 'em', 'strong', 'span', 'u', 'small', 'sup', 'sub', 'mark', 'abbr', 'font', 'cite', 'q', 'time', 'label', 'wbr', 'img', 'ins', 'del', 's', 'code']);
function atributos(t) { const o = {}; for (const m of t.matchAll(/([a-z][a-z:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) o[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4]; return o; }
function leerHtml(html) {
  const metas = {}, l = []; let i = 0, fuera = 0, dentro = 0, buf = '', titulo = '', h1 = '', enTitulo = false, enH1 = false, fechaMeta = null;
  const re = /<(\/?)([a-z][a-z0-9]*)|<!--/giy;
  const cerrar = () => { const t = plano(buf); buf = ''; if (t.length >= 30 && l.length < 3000) l.push([dentro > 0, t]); };
  while (i < html.length) {
    const a = html.indexOf('<', i), hasta = a < 0 ? html.length : a;
    if (hasta > i) { const t = html.slice(i, hasta); if (enTitulo) titulo += t; else if (!fuera) { buf += t; if (enH1) h1 += t; } }
    if (a < 0) break;
    re.lastIndex = a; const m = re.exec(html);
    if (!m) { if (!fuera) buf += '<'; i = a + 1; continue; }
    if (m[0] === '<!--') { const f = html.indexOf('-->', a); if (f < 0) break; i = f + 3; continue; }
    const f = html.indexOf('>', re.lastIndex); if (f < 0) break;
    const cierra = m[1] === '/', tag = m[2].toLowerCase(); i = f + 1;
    if (!cierra && tag === 'meta') { const x = html.slice(a, Math.min(f + 1, a + 3000)), o = atributos(x), k = (o.property || o.name || o.itemprop || '').toLowerCase(); if (k && o.content && !Object.hasOwn(metas, k)) metas[k] = plano(o.content); fechaMeta = fechaMeta || fechaDePagina(x); }
    if (!cierra && CRUDAS.has(tag)) {
      const c = new RegExp('</' + tag, 'gi'); c.lastIndex = i; const e = c.exec(html); if (!e) break;
      if (tag === 'script' && !fechaMeta) { const d = html.slice(i, e.index).match(/"datePublished"\s{0,5}:\s{0,5}"[^"]{8,40}"/); if (d) fechaMeta = fechaDePagina(d[0]); }
      i = e.index; continue;
    }
    if (tag === 'title' && !fuera) { enTitulo = !cierra && !titulo; continue; }
    if (FUERA.has(tag)) { cerrar(); fuera = Math.max(0, fuera + (cierra ? -1 : 1)); continue; }
    if (SEGUIDO.has(tag)) continue;
    cerrar();
    if (tag === 'h1') enH1 = !cierra && !h1;
    if (tag === 'article' || tag === 'main') dentro = Math.max(0, dentro + (cierra ? -1 : 1));
  }
  cerrar();
  const propios = l.filter(x => x[0]), usar = propios.reduce((n, x) => n + x[1].length, 0) > 400 ? propios : l, vistos = new Set(), parrafos = []; let n = 0;
  for (const [, t] of usar) { if (vistos.has(t) || n + t.length > MAX_TEXTO) continue; vistos.add(t); parrafos.push(t.slice(0, 6000)); n += t.length; }
  return { titulo: (metas.citation_title || metas['og:title'] || plano(h1) || plano(titulo)).slice(0, 300), sitio: (metas['og:site_name'] || '').slice(0, 120), descripcion: (metas['og:description'] || metas.description || '').slice(0, 500), fecha: fechaMeta, parrafos };
}
function decodificar(b, tipo) {
  const m = String(tipo || '').match(/charset=["']?([\w-]+)/i) || b.toString('latin1', 0, 3000).match(/<meta[^>]{0,200}charset=["']?([\w-]+)/i);
  try { return new TextDecoder(m ? m[1] : 'utf-8').decode(b); } catch (e) { return b.toString('utf8'); }
}
const MURO = /captcha|cf-chl|challenge-platform|verify you are human|verifi(?:ca|que) que eres|no soy un robot|are you a robot|inicia(?:r)? sesi[oó]n|clave [uú]nica|access denied|acceso denegado/i;

async function leer(texto) {
  const hasta = Date.now() + TOTAL; let u = direccion(texto);
  for (let salto = 0; salto < 5; salto++) {
    if (!await puedeLeer(u, hasta)) throw F.permiso();
    let r; try { r = await pedir(u, hasta, MAX); } catch (e) { throw e.codigo ? e : F.caida(); }
    if (r.estado >= 300 && r.estado < 400 && r.cab.location) { let d; try { d = new URL(r.cab.location, u).href; } catch (e) { throw F.caida(); } u = direccion(d); continue; }
    if ([401, 403, 407, 429].includes(r.estado)) throw F.verificacion();
    const tipo = r.cab['content-type'] || '';
    if (/pdf|msword|officedocument|octet-stream/i.test(tipo)) throw F.documento();
    if (tipo && !/text\/|html|xml/i.test(tipo)) throw F.vacia();
    const html = decodificar(r.cuerpo, tipo);
    if (r.estado !== 200) throw MURO.test(html.slice(0, 50000)) ? F.verificacion() : F.caida();
    const p = /text\/plain/i.test(tipo) ? { titulo: '', sitio: '', descripcion: '', fecha: null, parrafos: html.slice(0, MAX_TEXTO).split(/\n\s*\n/).map(x => x.replace(/\s+/g, ' ').trim()).filter(x => x.length >= 30) } : leerHtml(html);
    const largo = p.parrafos.reduce((n, x) => n + x.length, 0);
    if (largo < 1200 && MURO.test(p.titulo + ' ' + p.parrafos.join(' ') + (largo < 200 ? html.slice(0, 50000) : ''))) throw F.verificacion();
    if (!p.parrafos.length) throw F.vacia();
    const host = u.hostname.replace(/^www\./, ''), fecha = fechaDeEnlace(u.href) || p.fecha;
    return { url: u.href, titulo: p.titulo || host, fuente: p.sitio || host, descripcion: p.descripcion, fecha: fecha || null, parrafos: p.parrafos };
  }
  throw F.caida();
}
module.exports = { leer, _direccion: direccion, _ipPublica: ipPublica, _permite: permite, _leerHtml: leerHtml, _resolver: resolver };
