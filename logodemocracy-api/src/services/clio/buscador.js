/* =========================================================
   Clío · Buscador por inquietud (determinista)
   La persona escribe lo que le inquieta ("por qué sube la luz");
   Clío lo convierte en términos, suma sinónimos de una lista fija
   y busca en el índice de proyectos de la Cámara. Siempre muestra
   qué términos usó, para que la búsqueda sea transparente y repetible.
   ========================================================= */
'use strict';
let INDICE = null, TOKS = null, DF = null;
function cargar() {
  if (INDICE) return INDICE;
  try { INDICE = require('./data/indice-proyectos.json'); } catch (e) { INDICE = { proyectos: [] }; }
  INDICE.proyectos.forEach(p => { p[1] = String(p[1] || '').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&'); });
  TOKS = INDICE.proyectos.map(p => new Set(tokens(p[1] + ' ' + (p[4] || ''))));
  DF = new Map(); TOKS.forEach(s => s.forEach(t => DF.set(t, (DF.get(t) || 0) + 1)));
  return INDICE;
}
const Puente = require('./puente');
const VACIAS = new Set('a al algo alguien ante antes aqui asi aun bajo bien cada como con contra cual cuales cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta este esto estos fue ha han hace hacen hacer hay hasta la las le les lo los mas me mi mis muy nada ni no nos o otra otro para pero poco por porque que quien se sea segun ser si sin sobre son su sus tan tanto te tiene tienen todo todos tu un una uno unos y ya yo quiero saber saberlo entender pasa paso pasan sube suben baja bajan tema temas ley leyes proyecto proyectos chile chileno chilena gobierno congreso modifica modifican establece establecen normas norma materia materias cosas cosa gente persona personas por que porque cual mucho muchos poca'.split(' '));
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' '); }
function raiz(t) { if (t.length > 5 && t.endsWith('es')) return t.slice(0, -2); if (t.length > 4 && t.endsWith('s')) return t.slice(0, -1); return t; }
function tokens(s) { return norm(Puente.es(String(s == null ? '' : s))).split(/\s+/).filter(t => t.length > 2 && !VACIAS.has(t)).map(raiz); }

// Sinónimos ciudadanos → palabras que usan los proyectos de ley. Lista fija y revisable.
const SINONIMOS = [
  ['luz', 'electricidad', 'electrico', 'electrica', 'energia', 'tarifa', 'distribuidora'],
  ['agua', 'aguas', 'hidrico', 'hidrica', 'sequia', 'riego', 'sanitaria', 'sanitario'],
  ['pension', 'afp', 'previsional', 'jubilacion', 'jubilado', 'cotizacion', 'vejez'],
  ['salud', 'isapre', 'fonasa', 'hospital', 'medico', 'medicamento', 'remedio', 'farmacia', 'farmaco', 'enfermedad'],
  ['educacion', 'colegio', 'escuela', 'escolar', 'universidad', 'estudiante', 'profesor', 'docente', 'cae', 'credito universitario'],
  ['vivienda', 'arriendo', 'arrendamiento', 'habitacional', 'casa', 'toma', 'campamento', 'dividendo'],
  ['trabajo', 'laboral', 'trabajador', 'sueldo', 'salario', 'remuneracion', 'empleo', 'jornada', 'despido'],
  ['delincuencia', 'seguridad', 'delito', 'penal', 'robo', 'crimen', 'carabinero', 'policia', 'carcel'],
  ['ambiente', 'ambiental', 'contaminacion', 'emision', 'clima', 'climatico', 'basura', 'residuo', 'reciclaje'],
  ['transporte', 'transito', 'vial', 'micro', 'metro', 'vehiculo', 'conductor', 'autopista', 'peaje', 'tag'],
  ['impuesto', 'tributario', 'tributaria', 'iva', 'renta', 'contribucion'],
  ['mineria', 'minero', 'litio', 'cobre', 'royalty'],
  ['pesca', 'pesquero', 'pesquera', 'acuicultura', 'salmon', 'mar'],
  ['deuda', 'deudor', 'credito', 'banco', 'bancario', 'endeudamiento', 'interes', 'cobranza', 'tarjeta', 'consumidor'],
  ['mujer', 'genero', 'igualdad', 'violencia', 'femicidio', 'acoso'],
  ['nino', 'nina', 'infancia', 'menor', 'adolescente', 'sename'],
  ['migracion', 'migrante', 'extranjero', 'inmigrante', 'refugiado'],
  ['precio', 'costo', 'cuenta', 'alza', 'cobro', 'valor'],
  ['lobby', 'gestion de interes', 'transparencia', 'probidad', 'conflicto de interes'],
  ['eleccion', 'electoral', 'voto', 'campana', 'partido', 'financiamiento'],
  ['indigena', 'pueblo originario', 'mapuche', 'aymara', 'rapa nui'],
  ['animal', 'mascota', 'tenencia responsable', 'maltrato animal'],
  ['internet', 'digital', 'datos personales', 'telecomunicacion', 'telefonia', 'ciberseguridad'],
  ['alimento', 'comida', 'etiquetado', 'azucar', 'obesidad'],
  ['drogas', 'droga', 'alcohol', 'cannabis', 'marihuana', 'narcotrafico']
].map(g => g.map(raiz));

// Grupos que solo matizan (precio, cuenta…): suman puntaje, pero no bastan por sí solos
const GENERICOS = ['precio'];
// Palabras con que se cuenta una inquietud, pero que no dicen el tema. Se quitan solo de la pregunta, no del índice.
const CHARLA = new Set('inquieta inquietud preocupa preocupacion saber entender comprender averiguar investigar conocer quiero quisiera gustaria necesito creo pasa pasando paso ocurre ocurriendo ocurrio sucede sucediendo quienes cuanto cuanta cuantos cuantas nivel niveles responsable responsables culpable culpables detras realmente'.split(' ').map(raiz));
function interpretar(texto) {
  const todas = [...new Set(tokens(texto))], tema = todas.filter(t => !CHARLA.has(t));
  const base = tema.length ? tema : todas;
  return base.slice(0, 8).map(t => {
    const g = SINONIMOS.find(gr => gr.some(s => s === t || (t.length > 4 && s.startsWith(t)) || (s.length > 4 && t.startsWith(s))));
    return { palabra: t, variantes: [...new Set([t].concat(g || []))].slice(0, 10), generico: !!g && GENERICOS.includes(g[0]) };
  });
}
function buscarTema(texto, limite = 20) {
  const I = cargar();
  if (!I.proyectos.length) return { disponible: false, terminos: [], resultados: [] };
  const grupos = interpretar(texto);
  // Cómo escribió la persona cada palabra, para mostrársela igual y no recortada.
  const escrita = {}; String(texto || '').split(/[^\p{L}\p{N}]+/u).forEach(w => { const k = tokens(w)[0]; if (k && !escrita[k]) escrita[k] = w.toLowerCase(); });
  const dice = t => escrita[t] || t;
  if (!grupos.length) return { disponible: true, terminos: [], resultados: [] };
  const N = I.proyectos.length;
  const idf = t => Math.log(1 + N / (1 + (DF.get(t) || 0)));
  const res = [];
  const hayTema = grupos.some(g => !g.generico);
  I.proyectos.forEach((p, i) => {
    const toks = TOKS[i]; let puntaje = 0, grupos_ok = 0, literales = 0, tema_ok = !hayTema; const coinc = [];
    let textoNorm = null; // título + materias, para expresiones de varias palabras
    grupos.forEach(g => {
      let mejor = 0, cual = null;
      g.variantes.forEach((v, k) => {
        const partes = v.split(' ');
        const esta = partes.length > 1 ? (textoNorm || (textoNorm = norm(p[1] + ' ' + (p[4] || '')))).includes(v) : toks.has(v);
        const peso = esta ? (k === 0 ? 1.4 : 1) * (partes.length > 1 ? 4 : idf(v)) : 0;
        if (peso > mejor) { mejor = peso; cual = v; }
      });
      if (mejor) { puntaje += g.generico ? mejor * 0.5 : mejor; grupos_ok++; if (!g.generico) tema_ok = true; coinc.push({ palabra: g.palabra, variante: cual }); if (!g.generico && cual === g.palabra) literales++; }
    });
    // Títulos cortos y centrados en el tema pesan más que menciones de pasada en títulos largos
    const temas = grupos.filter(g => !g.generico); const faltan = temas.filter(g => !coinc.some(c => c.palabra === g.palabra)).map(g => g.palabra);
    if (grupos_ok && tema_ok) res.push({ i, coinc, faltan, literales, todas: !faltan.length, puntaje: puntaje * (1 + 0.6 * (grupos_ok - 1)) / Math.pow(Math.max(3, toks.size), 0.35) + (p[2] ? (parseInt(p[2], 10) - 2000) * 0.01 : 0) });
  });
  // Primero los que coinciden con todas las palabras de la inquietud. Entre los que coinciden con una parte, primero los que
  // tienen más palabras escritas por la persona: un sinónimo lejano («clima» por «contaminación») no debe ganarles.
  res.sort((a, b) => (b.todas - a.todas) || (a.todas ? 0 : b.literales - a.literales) || (b.puntaje - a.puntaje));
  return {
    disponible: true, generado: I.generado, total: res.length, total_todas: res.filter(r => r.todas).length,
    // Palabras que no aparecen en ningún proyecto, ni ellas ni sus sinónimos.
    en_ninguno: grupos.filter(g => !res.some(r => r.coinc.some(c => c.palabra === g.palabra)) && !g.variantes.some(v => DF.get(v))).map(g => dice(g.palabra)),
    terminos: grupos.map(g => ({ palabra: g.palabra, variantes: g.variantes })),
    resultados: res.slice(0, limite).map(r => { const p = I.proyectos[r.i]; return { boletin: p[0], titulo: p[1], fecha_ingreso: p[2], iniciativa: p[3], materias: p[4], fuente: 'Cámara', coincidencias: r.coinc, cobertura: r.todas ? 'todas' : 'parte', faltan: r.faltan, no_menciona: r.faltan.map(dice) }; })
  };
}
// Piloto automático: proyectos cuyo título nombra una de las frases tal cual (sin sinónimos), del más nuevo al más antiguo.
// Entre las palabras de la frase se admite una intercalada: «derechos de aprovechamiento de aguas» nombra «derechos de agua».
// «votado» es la fecha de su última votación del Senado en la BCN, según una copia con fecha (scripts/clio/copiar-votados.js).
let VOTADOS = null;
function votados() { if (!VOTADOS) { try { VOTADOS = require('./data/votados.json').votados; } catch (e) { VOTADOS = {}; } } return VOTADOS; }
function nombra(titulo, frase) {
  return titulo.some((_, i) => { const v = titulo.slice(i, i + frase.length + (frase.length > 1 ? 1 : 0)); return frase.every(t => v.includes(t)); });
}
function buscarFrases(frases, limite = 15) {
  const F = (frases || []).slice(0, 5).map(f => [...new Set(tokens(String(f).slice(0, 80)))].slice(0, 6)).filter(f => f.length);
  if (!F.length) return [];
  const l = cargar().proyectos.filter(p => { const t = tokens(p[1]); return F.some(f => nombra(t, f)); }).sort((a, b) => String(b[2]).localeCompare(String(a[2])));
  const V = votados(), r = l.slice(0, limite), conVotos = l.filter(p => V[p[0]]).sort((a, b) => V[b[0]].localeCompare(V[a[0]]))[0];
  // La que tiene la votación más reciente queda entre las cinco que se ven primero, aunque sea más antigua.
  if (conVotos && r.indexOf(conVotos) > 4 || conVotos && !r.includes(conVotos)) { if (r.includes(conVotos)) r.splice(r.indexOf(conVotos), 1); r.splice(4, 0, conVotos); }
  return r.slice(0, limite).map(p => ({ boletin: p[0], titulo: p[1], fecha_ingreso: p[2], iniciativa: p[3], materias: p[4], fuente: 'Cámara', coincidencias: [], cobertura: 'todas', faltan: [], no_menciona: [], exacta: true, votado: V[p[0]] || null }));
}
// Datos básicos de varios proyectos por su boletín.
function fichas(boletines) {
  const b = new Set(boletines), m = new Map();
  cargar().proyectos.forEach(p => { if (b.has(p[0])) m.set(p[0], { titulo: p[1], fecha_ingreso: p[2] }); });
  return m;
}
// En cuántos títulos aparece una palabra: mientras menos, más precisa es para buscar.
function rareza(palabra) { cargar(); const t = tokens(palabra)[0]; return t ? DF.get(t) || 0 : Infinity; }
module.exports = { fichas, rareza, buscarTema, buscarFrases, interpretar, _tokens: tokens };
