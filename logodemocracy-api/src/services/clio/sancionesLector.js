// Lee las páginas del Registro Público de Sanciones de SNIFA. Lo usa scripts/clio/copiar-sanciones.js.
'use strict';
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };
const limpio = h => String(h || '').replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/g, (m, e) => ENT[e] || m).replace(/\s+/g, ' ').trim();
const sinComentarios = h => String(h || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
const numero = t => { const m = String(t).replace(/\./g, '').match(/\d+(?:,\d+)?/); return m ? parseFloat(m[0].replace(',', '.')) : null; };
const iso = t => { const m = String(t || '').match(/(\d{2})-(\d{2})-(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };

// Una razón social se reconoce por su forma jurídica o por ser una institución. Ante la duda, se trata como persona natural.
const ENTIDAD = /\b(S\.? ?A\.?(?: ?C\.?)?|SPA|S\.P\.A\.?|LTDA|LIMITADA|E\.?I\.?R\.?L|SOCIEDAD|SOC|COMPA[ÑN][IÍ]A|C[IÍ]A|EMPRESAS?|COMERCIAL|CONSTRUCTORA|INMOBILIARIA|CONSORCIO|MINERA|CODELCO|CORPORACI[OÓ]N|FUNDACI[OÓ]N|COOPERATIVA|COMIT[EÉ]|ASOCIACI[OÓ]N|SINDICATO|CLUB|MUNICIPALIDAD|MINISTERIO|SERVICIO|SERVIU|DIRECCI[OÓ]N|GOBIERNO|EJ[EÉ]RCITO|ARMADA|UNIVERSIDAD|HOSPITAL|COLEGIO|IGLESIA|BANCO|COMUNIDAD|EDIFICIO|CONDOMINIO|JUNTA DE VECINOS|GOBERNACI[OÓ]N|INSTITUTO|SCM)\b/i;
const esEntidad = n => ENTIDAD.test(n);
// Cambia letra por letra, así las posiciones del texto original se conservan.
const plano = t => [...String(t)].map(c => { const b = c.normalize('NFD')[0]; return b.length === c.length ? b : c; }).join('').toLowerCase();
const palabras = n => plano(n).split(/[^\p{L}]+/u).filter(p => p.length > 3);
// Quita del texto los nombres de personas naturales (nombre completo o dos o más de sus palabras seguidas).
function sinPersonas(texto, personas) {
  let t = texto;
  for (const n of personas) {
    const ps = palabras(n); if (ps.length < 2) continue;
    const una = '(?:' + ps.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')';
    const re = new RegExp('(?<!\\p{L})' + una + '(?:\\s+(?:\\p{L}{1,3}\\.?\\s+)?' + una + ')+(?!\\p{L})', 'gu');
    for (const m of [...plano(t).matchAll(re)].reverse()) t = t.slice(0, m.index) + '(persona natural)' + t.slice(m.index + m[0].length);
  }
  return t;
}

// Fichas revisadas a mano: el local llevaba parte del nombre de su dueño. Va por número de ficha, sin escribir el nombre.
const REPASO = {
  "2521": "ASTILLERO ARTESANAL (persona natural)",
  "3305": "ESCOMBRERA HUMEDAL VASCO DA GAMA (persona natural)",
  "2407": "FÁBRICA DE BLOQUETAS (persona natural)",
  "2772": "TALLER DE MUEBLES (persona natural)",
  "87": "CENTRO COMERCIAL (persona natural)",
  "77": "LEÑERÍA (persona natural)"
};
function leerListado(html) {
  const s = sinComentarios(html);
  const filas = (s.match(/<tr[\s\S]*?<\/tr>/g) || []).map(tr => {
    const celda = n => { const m = tr.match(new RegExp(`<td data-label="${n}"[^>]*>([\\s\\S]*?)</td>`)); return m ? m[1] : ''; };
    const id = (tr.match(/\/RegistroPublico\/Ficha\/(\d+)/) || [])[1];
    if (!id) return null;
    const lista = h => [...h.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => limpio(m[1])).filter(Boolean);
    const titulares = lista(celda('Nombre Razon Social')), personas = titulares.filter(t => !esEntidad(t));
    return {
      id: +id, expediente: limpio(celda('Expediente')),
      _unidades: lista(celda('Unidad Fiscalizable')), titulares: titulares.filter(esEntidad),
      categoria: limpio(celda('Categoria')), region: limpio(celda('Region')),
      multa_uta: numero(limpio(celda('Multa'))), pago: limpio(celda('PagoMulta')), _personas: personas
    };
  }).filter(Boolean);
  // El registro repite la fila por cada titular o unidad: se juntan en una sola sanción.
  const porId = new Map(), unir = (a, b) => [...new Set([...a, ...b])];
  for (const f of filas) {
    const g = porId.get(f.id);
    if (!g) { porId.set(f.id, f); continue; }
    g.titulares = unir(g.titulares, f.titulares); g._personas = unir(g._personas, f._personas); g._unidades = unir(g._unidades, f._unidades);
  }
  return [...porId.values()].map(({ _unidades, _personas, ...f }) => {
    f.unidad = [...new Set(_unidades.map(u => sinPersonas(u, _personas)))].join(' / ').slice(0, 200);
    f.personas = _personas.length;
    if (f.personas) f.unidad = REPASO[f.id] || f.unidad.replace(/^(UNIDAD MÓVIL (?:CAMI[OÓ]N|CAMIONETA))\b.*/, '$1');
    return Object.defineProperty(f, '_personas', { value: _personas, enumerable: false });
  });
}

function leerFicha(html, personas = []) {
  const s = sinComentarios(html), t = limpio(s);
  const tabla = (s.match(/<table[\s\S]*?<\/table>/g) || []).find(x => /Hecho/.test(x) && /Sanci/.test(x)) || '';
  const hechos = (tabla.match(/<tr[\s\S]*?<\/tr>/g) || []).map(tr => [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => limpio(m[1])))
    .filter(c => c.length > 6 && c[1])
    // Un hecho del que se absolvió no es una sanción: no se copia.
    .filter(c => c[5] && !/absol|absuel/i.test(c[5])).map(c => ({ hecho: sinPersonas(c[1], personas).slice(0, 600), gravedad: (c.join(' ').match(/\b(Grav[ií]simas?|Graves?|Leves?)\b/) || [])[1] || null, sancion: c[5].slice(0, 120) }));
  const lugares = [...s.matchAll(/\/UnidadFiscalizable\/Ficha\/\d+"[^>]*>[\s\S]*?<\/a>\s*<br ?\/?>\s*([^<]+?)\s+-\s+Regi/g)].map(m => limpio(m[1]));
  return { inicio: iso((t.match(/Fecha Inicio ?: ?([\d-]+)/) || [])[1]), termino: iso((t.match(/Fecha Término ?: ?([\d-]+)/) || [])[1]),
    estado: ((t.match(/Estado: (.+?) Multa:/) || [])[1] || '').slice(0, 60) || null, comunas: [...new Set(lugares)], hechos };
}
module.exports = { leerListado, leerFicha, esEntidad, sinPersonas, limpio };
