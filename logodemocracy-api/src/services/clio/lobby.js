/* =========================================================
   Clío · Cruce con lobby
   Consulta el registro público InfoLobby (Consejo para la
   Transparencia, datos abiertos) por autoridad y por materia,
   dentro de un período. Devuelve lo que el registro dice: una
   audiencia cercana a una votación es una coincidencia, no una
   prueba de influencia.
   ========================================================= */
'use strict';
const SPARQL = 'https://datosinfolobby.cplt.cl/sparql';
const C = 'https://datosinfolobby.cplt.cl/ontologia/cplt#';
const REGISTRO_DESDE = '2014-11-28';
const TOPE = 40;
// Con varios temas se traen más audiencias de las que se muestran, para poder ordenarlas por cuánto coinciden.
const TOPE_TEMAS = 400;
const VACIAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'en', 'con', 'para', 'por', 'que', 'una', 'don', 'dona']);
const TILDE = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };

const sinTilde = s => s.replace(/[áéíóúü]/g, c => ({ á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' }[c]));
// El índice de InfoLobby distingue tildes: cada palabra se busca sin tilde y con la tilde en cada vocal posible.
function variantes(palabra) {
  const base = sinTilde(palabra), v = new Set([palabra, base]);
  for (let i = 0; i < base.length; i++) if (TILDE[base[i]]) v.add(base.slice(0, i) + TILDE[base[i]] + base.slice(i + 1));
  return [...v];
}
// Solo letras y números llegan a la consulta: nada de lo que escriba la persona puede alterarla.
function palabras(texto) {
  return String(texto || '').toLowerCase().replace(/[^a-záéíóúüñ0-9\s]/g, ' ').split(/\s+/)
    .filter(w => w.length > 2 && w.length < 30 && !VACIAS.has(w)).slice(0, 6);
}
function expresion(lista) {
  const partes = lista.map(palabras).filter(p => p.length)
    .map(p => '(' + p.map(w => '(' + variantes(w).map(v => `'${v}'`).join(' OR ') + ')').join(' AND ') + ')');
  return partes.length ? partes.join(' OR ') : null;
}
// Lo más reciente primero. Hasta el 29 de diciembre de 2026 se pedía al revés: con 40 reuniones de tope, un tema muy tratado se cortaba en marzo y nadie veía las nuevas.
// «y» agrega otra condición: reuniones con un organismo que además traten de un tema.
function consulta(campo, expr, desde, hasta, tope = TOPE, y = null) {
  return `PREFIX c: <${C}> SELECT DISTINCT ?r ?f ?p ?a ?e ?o ?m WHERE { ?r c:${campo} ?x ; c:fechaEvento ?f . ?x bif:contains "${expr}" .${y ? ` ?r c:observaciones ?z . ?z bif:contains "${y}" .` : ''}
    FILTER(STR(?f) >= "${desde}" && STR(?f) < "${hasta}T99")
    OPTIONAL { ?r c:datosPasivos ?p } OPTIONAL { ?r c:datosActivos ?a } OPTIONAL { ?r c:datosRepresentados ?e }
    OPTIONAL { ?r c:observaciones ?o } OPTIONAL { ?r c:datosMaterias ?m } } ORDER BY DESC(?f) LIMIT ${tope + 1}`;
}
const ENT = { quot: '"', amp: '&', lt: '<', gt: '>', apos: "'", nbsp: ' ' };
function limpio(s, n) {
  const t = String(s || '').replace(/&(quot|amp|lt|gt|apos|nbsp);/g, (_, e) => ENT[e]).replace(/&#(\d{1,5});/g, (_, d) => String.fromCharCode(+d))
    .replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '').trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
}
// Un tema coincide si la materia registrada tiene todas sus palabras. Los temas que aparecen en pocas audiencias pesan más:
// «río Mapocho» dice más que «contaminación». A igual coincidencia, primero lo más reciente.
function ordenar(audiencias, textos, temas) {
  const claves = temas.map(t => ({ tema: String(t).replace(/\s+/g, ' ').trim().slice(0, 80), ws: palabras(t).map(sinTilde) })).filter(x => x.ws.length);
  const n = claves.map(() => 0);
  const filas = audiencias.map((a, i) => {
    const ws = new Set(sinTilde(textos[i].toLowerCase()).replace(/[^a-zñ0-9]+/g, ' ').split(' '));
    const ok = claves.map((c, k) => { const si = c.ws.every(w => ws.has(w)); if (si) n[k]++; return si; });
    return { a, ok };
  });
  const peso = n.map(x => Math.log(1 + audiencias.length / (1 + x)) + 0.2);
  filas.forEach(f => { f.p = f.ok.reduce((s, si, k) => s + (si ? peso[k] : 0), 0); f.a.menciona = claves.filter((_, k) => f.ok[k]).map(c => c.tema); });
  return filas.sort((x, y) => (y.p - x.p) || y.a.fecha.localeCompare(x.a.fecha)).map(f => f.a);
}
async function consultar(q, tope = TOPE, temas = null) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(`${SPARQL}?query=${encodeURIComponent(q)}&format=${encodeURIComponent('application/sparql-results+json')}`,
      { signal: ctl.signal, headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'LogoDemocracy-Clio/1.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = JSON.parse(await r.text());
    const filas = (j.results && j.results.bindings || []).map(b => { const o = {}; for (const k in b) o[k] = b[k].value; return o; });
    const vistos = new Set(), out = [], textos = [];
    for (const f of filas) {
      const id = String(f.r || '').split('/').pop(), fecha = String(f.f || '').slice(0, 10);
      if (!/^[a-z0-9]+$/i.test(id) || vistos.has(id) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) continue;
      vistos.add(id); textos.push(limpio(`${f.o || ''} ${f.m || ''}`, 20000));
      out.push({ id, fecha, autoridad: limpio(f.p, 260), asistentes: limpio(f.a, 260), representados: limpio(String(f.e || '').split(/\s-\s/).filter(x => !/^\s*S\/I\s*$/i.test(x)).join(' - '), 200).replace(/^S\/I$/i, ''),
        materia: limpio(f.o, 420) || limpio(f.m, 260), url: 'https://www.infolobby.cl/Ficha/Audiencia/' + id });
    }
    out.forEach((a, i) => { a._t = textos[i]; }); out.sort((a, b) => b.fecha.localeCompare(a.fecha)); const orden = out.map(a => a._t); out.forEach(a => { delete a._t; });
    const lista = temas && temas.length > 1 ? ordenar(out, orden, temas) : out;
    return { ...(tope === 200 ? { reuniones: out.slice().reverse().map(a => ({ id: a.id, fecha: a.fecha, con: a.autoridad, quienes: a.asistentes.slice(0, 160), materia: a.materia.slice(0, 260) })) } : {}), audiencias: lista.slice(0, TOPE), total: out.length, ...(filas.length > tope && out.length ? { muestra_desde: out[out.length - 1].fecha } : {}), hay_mas: out.length > TOPE || filas.length > tope };
  } finally { clearTimeout(tm); }
}
function sumarDias(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

// Audiencias en que figura una organización. Primero entre las representadas; si el registro no responde a eso o no trae nada,
// entre quienes asistieron. Van las más recientes primero.
async function buscarEmpresa(nombre, desde, hasta) {
  const e = expresion([nombre]);
  if (!e) return { nombre, audiencias: [], hay_mas: false };
  // Las dos a la vez: una tras otra, con el registro lento, se pasaba el tiempo que espera la pantalla.
  const campos = ['datosRepresentados', 'datosActivos'], l = await Promise.allSettled(campos.map(campo => consultar(consulta(campo, e, desde, hasta, 200), 200)));
  for (let i = 0; i < 2; i++) if (l[i].status === 'fulfilled' && l[i].value.audiencias.length) return { nombre, campo: campos[i], ...l[i].value };
  if (l.every(x => x.status === 'rejected')) throw Object.assign(new Error('InfoLobby no respondió. Intenta de nuevo en un rato.'), { status: 502 });
  return { nombre, audiencias: [], hay_mas: false };
}
async function buscarLobbyEmpresa({ nombre, fecha, dias = 45 }) {
  dias = Math.max(3, Math.min(180, parseInt(dias, 10) || 45));
  let desde = sumarDias(fecha, -dias); const hasta = sumarDias(fecha, dias);
  if (hasta < REGISTRO_DESDE) return { desde, hasta, sin_registro: true, nombre, audiencias: [] };
  if (desde < REGISTRO_DESDE) desde = REGISTRO_DESDE;
  const n = String(nombre || '').slice(0, 80), r = await require('./respaldo').conCopia('lobby:' + sinTilde(n.toLowerCase()).trim(), () => buscarEmpresa(n, desde, hasta), { sirve: v => v && v.audiencias.length > 0 });
  // La copia puede ser de otro período: solo valen las reuniones que caen en el que se preguntó.
  if (r.copia) { const en = x => x.fecha >= desde && x.fecha <= hasta; r.v = { ...r.v, audiencias: r.v.audiencias.filter(en), ...(r.v.reuniones ? { reuniones: r.v.reuniones.filter(en) } : {}) }; }
  return { desde, hasta, ...r.v, ...(r.copia ? { copia: r.copia } : {}) };
}
async function buscarLobby({ personas = [], temas = [], fecha, dias = 45 }) {
  dias = Math.max(3, Math.min(180, parseInt(dias, 10) || 45));
  let desde = sumarDias(fecha, -dias); const hasta = sumarDias(fecha, dias);
  if (hasta < REGISTRO_DESDE) return { desde, hasta, sin_registro: true, personas: null, temas: null };
  if (desde < REGISTRO_DESDE) desde = REGISTRO_DESDE;
  const eP = expresion(personas.slice(0, 12)), eT = expresion(temas.slice(0, 5));
  if (!eP && !eT) throw Object.assign(new Error('Escribe al menos un nombre o un tema para buscar.'), { status: 400 });
  const ts = temas.slice(0, 5), tope = TOPE_TEMAS;
  // El registro también se cae: la última respuesta buena de estos temas queda guardada, y se dice de qué día es.
  const conT = () => consultar(consulta('observaciones', eT, desde, hasta, tope), tope, ts), clave = 'lobby-temas:' + ts.map(x => sinTilde(String(x).toLowerCase()).trim()).sort().join('|').slice(0, 200) + ':' + desde.slice(0, 7) + ':' + hasta.slice(0, 7);
  const [p, t0] = await Promise.allSettled([eP ? consultar(consulta('datosPasivos', eP, desde, hasta)) : null, eT ? require('./respaldo').conCopia(clave, conT, { sirve: v => v && v.audiencias.length > 0 }) : null]);
  const copia = t0.status === 'fulfilled' && t0.value ? t0.value.copia : null, t = t0.status === 'fulfilled' ? { status: 'fulfilled', value: t0.value && t0.value.v } : t0;
  const pedidas = [eP && p, eT && t].filter(Boolean);
  if (pedidas.every(x => x.status === 'rejected')) throw Object.assign(new Error('InfoLobby no respondió. Usa la búsqueda guiada o intenta de nuevo en un rato.'), { status: 502 });
  return { desde, hasta, sin_registro: false, personas: p.status === 'fulfilled' ? p.value : { error: true }, temas: t.status === 'fulfilled' ? t.value : { error: true }, ...(copia ? { copia } : {}) };
}
// Reuniones con un organismo, cuando el caso no tiene una empresa: quién fue a hablar con Cenabast. Si es un ministerio, solo las que tratan del tema.
const NOMBRES = { cenabast: 'central abastecimiento', junaeb: 'junta auxilio escolar becas', junji: 'junta jardines infantiles', fonasa: 'fondo nacional salud', minsal: 'ministerio salud', minvu: 'ministerio vivienda urbanismo', mop: 'ministerio obras publicas', sma: 'superintendencia medio ambiente', dga: 'direccion general aguas', cne: 'comision nacional energia' };
async function buscarLobbyOrganismo({ nombre, temas = [], fecha, dias = 45 }) {
  dias = Math.max(3, Math.min(180, parseInt(dias, 10) || 45)); let desde = sumarDias(fecha, -dias); const hasta = sumarDias(fecha, dias), n = String(nombre || '').slice(0, 90); if (hasta < REGISTRO_DESDE) return { desde, hasta, sin_registro: true, nombre: n, audiencias: [] }; if (desde < REGISTRO_DESDE) desde = REGISTRO_DESDE;
  const sigla = palabras(n).map(sinTilde).find(w => Object.hasOwn(NOMBRES, w)), eO = expresion([sigla ? NOMBRES[sigla] : n]), eT = expresion(temas.slice(0, 5)); if (!eO) return { desde, hasta, nombre: n, audiencias: [] };
  const grande = /minister|subsecretar|gobierno|municip/i.test(sigla ? NOMBRES[sigla] : n), r = await require('./respaldo').conCopia('lobby-org:' + sinTilde(n.toLowerCase()).trim() + ':' + desde.slice(0, 7) + ':' + temas.join('|').slice(0, 80), async () => {
    let v = eT ? await consultar(consulta('datosPasivos', eO, desde, hasta, 200, eT), 201) : null; if ((!v || !v.audiencias.length) && !grande) v = { ...await consultar(consulta('datosPasivos', eO, desde, hasta, 200), 201), sin_tema: !!eT }; return v || { audiencias: [], total: 0, hay_mas: false };
  }, { sirve: v => v && v.audiencias.length > 0 }).catch(() => { throw Object.assign(new Error('InfoLobby no respondió. Intenta de nuevo en un rato.'), { status: 502 }); });
  return { desde, hasta, nombre: n, ...r.v, ...(r.copia ? { copia: r.copia } : {}) };
}

module.exports = { buscarLobby, buscarLobbyEmpresa, buscarLobbyOrganismo, _consulta: consulta, _expresion: expresion, _palabras: palabras };
