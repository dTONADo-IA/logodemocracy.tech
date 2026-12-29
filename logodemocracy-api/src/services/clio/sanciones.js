/* Clío · Sanciones ambientales firmes (Superintendencia del Medio Ambiente, SNIFA).
   Busca en una copia con fecha del registro público: qué se sancionó, dónde y con qué multa.
   No incluye procedimientos en curso ni cargos absueltos, y no muestra nombres de personas naturales. */
'use strict';
const TOPE = 40, BASE = 'https://snifa.sma.gob.cl/RegistroPublico';
const VACIAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'en', 'con', 'para', 'por', 'que', 'una']);
const plano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// «olores» y «olor», «ríos» y «río»: se compara sin la marca de plural.
const raiz = w => (w.length > 5 && w.endsWith('es') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);
const sueltas = s => plano(s).split(/[^a-z0-9]+/).filter(w => w.length > 1 && !VACIAS.has(w));
const palabras = s => sueltas(s).map(raiz);
// «sanciones río Mapocho»: lo que describe al registro entero no ayuda a buscar en él.
const DEL_REGISTRO = /^(sancion|sancionad[oa]|multa|infraccion|incumplimiento|ambiental|empresa|sma|superintendencia|fiscalizacion|cargo|recient[ei]?|impuesta?)$/;
const utiles = t => { const w = sueltas(t), u = w.filter(x => !DEL_REGISTRO.test(raiz(x)) && !DEL_REGISTRO.test(x)); return (u.length ? u : w).join(' '); };
// Las fichas de ruido hablan de «presión sonora» y casi nunca dicen «ruido».
const conRuido = h => (/presi[oó]n sonora|\bNPC\b|dB\(?A/i.test(h) ? h + ' ruidos molestos' : h);
const indice = s => { const ws = palabras(s); return new Set([...ws, ...ws.map(w => (w.endsWith('e') ? w.slice(0, -1) : w))]); };

let DATOS;
function cargar() {
  if (!DATOS) {
    const d = require('./data/sanciones.json');
    DATOS = { copiado: d.copiado, filas: d.sanciones.filter(s => s.hechos.length).map(s => ({ s,
      todo: indice([s.unidad, s.titulares.join(' '), s.comunas.join(' '), s.categoria, ...s.hechos.map(h => conRuido(h.hecho))].join(' ')),
      // La región se compara tal cual: «río» no es «Región de Los Ríos».
      region: new Set(sueltas(s.region)),
      hechos: s.hechos.map(h => indice(conRuido(h.hecho))) })) };
  }
  return DATOS;
}
const tiene = (set, ws) => ws.every(w => set.has(w) || (w.endsWith('e') && set.has(w.slice(0, -1))));

function buscarSanciones(temas, datos = cargar()) {
  const claves = temas.map(t => ({ tema: String(t).replace(/\s+/g, ' ').trim().slice(0, 80), ws: palabras(utiles(t)).slice(0, 6), tal: sueltas(utiles(t)).slice(0, 6) })).filter(c => c.ws.length).slice(0, 5);
  if (!claves.length) throw Object.assign(new Error('Escribe al menos una palabra para buscar.'), { status: 400 });
  const hallados = datos.filas.map(f => ({ f, ok: claves.map(c => tiene(f.todo, c.ws) || c.tal.every(w => f.region.has(w))) })).filter(x => x.ok.some(Boolean));
  // Igual que en lobby: el tema que aparece en menos registros pesa más; a igual coincidencia, lo más reciente.
  const peso = claves.map((_, k) => Math.log(1 + datos.filas.length / (1 + hallados.filter(x => x.ok[k]).length)));
  hallados.forEach(x => { x.p = x.ok.reduce((a, si, k) => a + (si ? peso[k] : 0), 0); });
  hallados.sort((a, b) => (b.p - a.p) || String(b.f.s.termino || '').localeCompare(String(a.f.s.termino || '')));
  return {
    copiado: datos.copiado, total: hallados.length, hay_mas: hallados.length > TOPE,
    sanciones: hallados.slice(0, TOPE).map(({ f, ok }) => {
      const s = f.s, usadas = claves.filter((_, k) => ok[k]);
      const n = s.hechos.map((_, i) => usadas.filter(c => tiene(f.hechos[i], c.ws)).length), mejor = n.indexOf(Math.max(...n));
      return { expediente: s.expediente, unidad: s.unidad, titulares: s.titulares, personas: s.personas, comunas: s.comunas, region: s.region,
        fecha: s.termino, multa_uta: s.multa_uta, pago: s.pago, hecho: s.hechos[mejor].hecho, otros_hechos: s.hechos.length - 1,
        menciona: usadas.map(c => c.tema), url: BASE + '/Ficha/' + s.id };
    })
  };
}
module.exports = { buscarSanciones };
