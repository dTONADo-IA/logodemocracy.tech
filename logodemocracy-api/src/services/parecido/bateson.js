/* =========================================================
   ¿En qué se parece? · Motor de comparación (mirada de Bateson)
   La IA (Groq) propone; este archivo valida, recorta y ordena de forma
   determinista. Lo que no cumple el contrato se descarta o se marca:
   nunca se inventa contenido para rellenar un hueco.
   ========================================================= */
'use strict';
const crypto = require('crypto');
const { pedirJSON, pedirTexto } = require('./proveedores');

const VERSION = 'parecido-bateson-v2.1';
const ESTATUS = ['DATO', 'INTERPRETACION', 'METAFORA'];
const TIPOS = ['ser vivo', 'objeto', 'proceso', 'idea', 'persona', 'obra', 'institucion', 'lugar', 'otro'];

const corto = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const arr = x => (Array.isArray(x) ? x : []);
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function sistemaAnalisis() {
  return `Eres el motor de «¿En qué se parece?», un módulo de LogoDemocracy para ejercitar el razonamiento. Comparas dos cosas (seres, objetos, ideas, autores, procesos) con la mirada epistemológica de Gregory Bateson. Escribes en español de Chile (con ortografía cuidada: «inmanencia», no «immanencia»). Usa los conceptos técnicos precisos cuando sean los correctos (por ejemplo «inmanencia», «teleología», «monismo»): no los evites ni los simplifiques de más, porque la persona tiene un chat para preguntar lo que no entienda. Prioriza siempre la exactitud.

Principios de Bateson que guían tu trabajo:
1. «La información es una diferencia que hace una diferencia»: no listas todas las diferencias, solo las que cambian algo importante.
2. Describe cada cosa por sus RELACIONES y su contexto (qué hace, con qué se conecta, qué lugar ocupa), no solo por su sustancia o apariencia. Ejemplo de Bateson: la trompa del elefante es su «nariz» porque está entre los dos ojos, no por su material.
3. Hay tres niveles de parecido:
   - Nivel 1, superficie: parecidos de apariencia, material, tamaño o rasgos sueltos.
   - Nivel 2, estructura: la misma organización de relaciones entre partes, aunque las partes sean distintas (como la homología entre el cangrejo y la langosta, o entre el brazo humano y el ala del murciélago).
   - Nivel 3, la pauta que conecta: el principio o patrón más general del que ambas son una variación; un parecido entre parecidos.
4. Tipos lógicos: no confundas una clase con sus miembros, ni el nombre con la cosa nombrada. Si A y B son de distinto tipo lógico (por ejemplo, un perro y la idea de lealtad), adviértelo: la comparación sigue siendo posible, pero cambia de sentido.
5. El silogismo de la hierba («Los hombres mueren; la hierba muere; los hombres son hierba») es la lógica de la metáfora: identifica por predicados compartidos. Es creativa y es la lógica de lo vivo y de la poesía, pero puede engañar. Muéstralo y señala dónde se rompe.
6. Doble descripción (visión binocular): de dos descripciones combinadas surge algo que ninguna da por separado, como la profundidad al mirar con dos ojos.
7. El mapa no es el territorio: tu comparación es un mapa; di qué deja fuera.

Reglas de honestidad:
- La intuición previa de la persona NO es un dato: no la copies, no la repitas como hallazgo ni la uses como premisa. Solo la evalúas en "tu_intuicion". Si coincide con algo verdadero, formúlalo con tus propias palabras y con el estatus que corresponda a su contenido, nunca por haberlo dicho la persona.
- "DATO" exige que sea verificable y que esté bien atribuido: si dices que un autor sostuvo algo, debe ser algo que ese autor sostuvo explícitamente. Si es una lectura posible de su obra, es INTERPRETACION.
- Marca cada afirmación con un estatus: "DATO" (conocimiento establecido y verificable), "INTERPRETACION" (lectura razonable pero discutible) o "METAFORA" (parecido por predicado compartido, útil para pensar, no para concluir).
- Si no encuentras un parecido real en algún nivel, deja la lista vacía o la pauta en null. Es mejor abstenerse que inventar.
- Si la comparación es entre autores o posiciones filosóficas, no atribuyas a un autor algo que no sostuvo; si dudas, márcalo como INTERPRETACION.
- No decides cuál de las dos cosas es mejor.

Responde SOLO un objeto JSON con esta forma exacta:
{
 "a": {"tipo": uno de ${JSON.stringify(TIPOS)}, "en_relacion": "qué es A descrito por sus relaciones y su contexto (máx. 50 palabras)"},
 "b": {"tipo": ..., "en_relacion": "..."},
 "tipos_logicos": {"mismo_nivel": true o false, "advertencia": null o "si son de distinto tipo lógico o la comparación confunde nombre y cosa: una o dos oraciones completas que digan de qué tipo es cada una y qué cambia en la comparación por eso"},
 "diferencias": [{"texto": "una diferencia", "por_que_importa": "qué cambia por esa diferencia"}],  (2 a 4)
 "superficie": [{"texto": "...", "estatus": "DATO|INTERPRETACION|METAFORA"}],  (0 a 3)
 "estructura": [{"texto": "la relación compartida", "en_a": "cómo se da en A", "en_b": "cómo se da en B", "estatus": "..."}],  (0 a 3)
 "pauta": null o {"texto": "la pauta que conecta (máx. 45 palabras)", "estatus": "INTERPRETACION|METAFORA", "otros_ejemplos": ["1 o 2 cosas distintas que también siguen esta pauta"]},
 "silogismo_hierba": {"premisa_a": "A ... (con un predicado que A comparte con B, formulado por ti)", "premisa_b": "B ...", "conclusion": "por lo tanto A es (como) B", "donde_se_rompe": "en qué punto la metáfora deja de servir"},
 "vision_doble": "qué se ve al mirar ambas juntas que no se ve mirando cada una por separado (máx. 60 palabras)",
 "mapa_territorio": "qué deja fuera esta comparación (máx. 40 palabras)",
 "tu_intuicion": {"nivel": 0, 1, 2 o 3, "comentario": "comentario amable y concreto sobre la intuición de la persona, sin juzgarla (máx. 45 palabras)"},
 "preguntas": ["3 preguntas abiertas para seguir pensando"]
}
En "tu_intuicion": nivel 1 si la persona señaló rasgos de superficie, 2 si señaló relaciones o estructura, 3 si apuntó a un principio general, 0 si no se puede clasificar.`;
}

function usuarioAnalisis(e) {
  const lado = (L, x) => `${L}: ${x.nombre}${x.contexto ? `\nContexto que aporta la persona sobre ${L}: """${x.contexto}"""` : ''}`;
  return `${lado('A', e.a)}\n\n${lado('B', e.b)}\n\nIntuición previa de la persona (lo que cree que tienen en común): """${e.intuicion}"""`;
}

/* ---------- correcciones deterministas de forma ---------- */
const ORTO = [[/\b([Ii])mmanen/g, (m, i) => (i === 'I' ? 'In' : 'in') + 'manen'], [/\bcoche(s?)\b/g, 'auto$1']];
function orto(t) {
  let x = String(t || '');
  ORTO.forEach(([re, rep]) => { x = x.replace(re, rep); });
  return x ? x.charAt(0).toUpperCase() + x.slice(1) : x;
}
function palabras(t) { return new Set(norm(t).replace(/[^a-z0-9ñ\s]/g, ' ').split(/\s+/).filter(w => w.length > 3)); }
function parecida(a, b) {
  const A = palabras(a), B = palabras(b); if (!A.size || !B.size) return false;
  let comun = 0; A.forEach(w => { if (B.has(w)) comun++; });
  return comun / Math.min(A.size, B.size) >= 0.7;
}
// Recorre el resultado y corrige ortografía y mayúscula inicial en todos los textos.
function pulir(o) {
  if (Array.isArray(o)) return o.map(pulir);
  if (o && typeof o === 'object') { const r = {}; Object.keys(o).forEach(k => { r[k] = (k === 'estatus' || k === 'tipo') ? o[k] : pulir(o[k]); }); return r; }
  return typeof o === 'string' ? orto(o) : o;
}

/* ---------- validación determinista ---------- */
function estatus(v, porDefecto) {
  const s = norm(v).toUpperCase();
  if (s.startsWith('DATO')) return 'DATO';
  if (s.startsWith('METAF')) return 'METAFORA';
  if (s.startsWith('INTERP')) return 'INTERPRETACION';
  return porDefecto || 'INTERPRETACION';
}
function tipo(v) { const t = norm(v); return TIPOS.find(x => t.indexOf(norm(x)) === 0) || 'otro'; }
function lista(x, max, fn) { return arr(x).map(fn).filter(Boolean).slice(0, max); }

function validar(bruto, entrada) {
  let o = bruto && typeof bruto === 'object' ? bruto : {};
  const lado = x => ({ tipo: tipo(x && x.tipo), en_relacion: corto(x && x.en_relacion, 400) });
  const a = lado(o.a), b = lado(o.b);
  const tl = o.tipos_logicos || {};
  o = pulir(o);
  const superficie = lista(o.superficie, 3, p => { const t = corto(p && p.texto, 300); return t ? { texto: t, estatus: estatus(p.estatus, 'DATO') } : null; });
  const estructura = lista(o.estructura, 3, p => {
    const t = corto(p && p.texto, 320); if (!t) return null;
    return { texto: t, en_a: corto(p.en_a, 240), en_b: corto(p.en_b, 240), estatus: estatus(p.estatus) };
  });
  let pauta = null;
  if (o.pauta && corto(o.pauta.texto, 10)) {
    const est = estatus(o.pauta.estatus);
    pauta = { texto: corto(o.pauta.texto, 360), estatus: est === 'DATO' ? 'INTERPRETACION' : est, otros_ejemplos: lista(o.pauta.otros_ejemplos, 2, s => corto(s, 120) || null) };
  }
  const sh = o.silogismo_hierba || {};
  const silogismo = (sh.premisa_a && sh.premisa_b && sh.conclusion)
    ? { premisa_a: corto(sh.premisa_a, 200), premisa_b: corto(sh.premisa_b, 200), conclusion: corto(sh.conclusion, 200), donde_se_rompe: corto(sh.donde_se_rompe, 320) }
    : null;
  const ti = o.tu_intuicion || o['tu_intuición'] || o.intuicion || {};
  let nivel = parseInt(ti.nivel, 10); if (![0, 1, 2, 3].includes(nivel)) nivel = 0;

  // Reglas deterministas (no dependen de la IA):
  // - el mismo nivel lógico se decide también por los tipos declarados;
  // - la profundidad alcanzada es el nivel más alto con hallazgos;
  // - si no hay pauta, el resultado se declara como abstención parcial.
  const mismoTipo = a.tipo === b.tipo;
  const mismoNivel = typeof tl.mismo_nivel === 'boolean' ? tl.mismo_nivel : mismoTipo;
  let advertencia = corto(tl.advertencia, 400) || null;
  const explicacion = `Comparas un(a) ${a.tipo} con un(a) ${b.tipo}: son de distinto tipo lógico. Se pueden comparar, pero el parecido será más de relación o de metáfora que de sustancia.`;
  if (!mismoNivel && (!advertencia || advertencia.length < 60)) advertencia = explicacion;

  // La intuición de la persona nunca entra como dato: si un hallazgo la repite, baja a interpretación.
  let ecos = 0;
  superficie.concat(estructura).forEach(p => {
    if (p.estatus === 'DATO' && parecida(p.texto, entrada.intuicion)) { p.estatus = 'INTERPRETACION'; ecos++; }
  });
  const profundidad = pauta ? 3 : (estructura.length ? 2 : (superficie.length ? 1 : 0));
  const conteo = { superficie: superficie.length, estructura: estructura.length, pauta: pauta ? 1 : 0 };
  const metaforas = superficie.concat(estructura).filter(p => p.estatus === 'METAFORA').length + (pauta && pauta.estatus === 'METAFORA' ? 1 : 0);

  return {
    version: VERSION,
    entrada: { a: entrada.a.nombre, b: entrada.b.nombre, intuicion: entrada.intuicion, conContexto: !!(entrada.a.contexto || entrada.b.contexto) },
    a, b,
    tipos_logicos: { mismo_nivel: mismoNivel, mismo_tipo_declarado: mismoTipo, advertencia },
    diferencias: lista(o.diferencias, 4, d => { const t = corto(d && d.texto, 260); return t ? { texto: t, por_que_importa: corto(d.por_que_importa, 260) } : null; }),
    superficie, estructura, pauta,
    silogismo_hierba: silogismo,
    vision_doble: corto(o.vision_doble, 480) || null,
    mapa_territorio: corto(o.mapa_territorio, 320) || null,
    tu_intuicion: { nivel, comentario: corto(ti.comentario, 360) },
    preguntas: lista(o.preguntas, 3, s => corto(s, 220) || null),
    motor: { profundidad, conteo, metaforas, abstencion_pauta: !pauta, ecos_intuicion: ecos }
  };
}

function limpiarEntrada(body) {
  const b = body || {};
  const lado = x => ({ nombre: corto(x && x.nombre, 120), contexto: corto(x && x.contexto, 2500) });
  const e = { a: lado(b.a), b: lado(b.b), intuicion: corto(b.intuicion, 600) };
  const fallo = m => Object.assign(new Error(m), { status: 400 });
  // En chino y japonés un solo signo ya es una palabra («川» es río).
  const largo = s => s.length + (s.match(/[\u3040-\u30ff\u3400-\u9fff]/g) || []).length;
  if (largo(e.a.nombre) < 2 || largo(e.b.nombre) < 2) throw fallo('Escribe qué dos cosas quieres comparar.');
  if (norm(e.a.nombre) === norm(e.b.nombre) && norm(e.a.contexto) === norm(e.b.contexto)) throw fallo('Las dos cosas son iguales: para comparar hace falta una diferencia.');
  if (largo(e.intuicion) < 8) throw fallo('Antes de ver el análisis, escribe en una frase en qué crees tú que se parecen.');
  return e;
}

function huella(e) {
  return crypto.createHash('sha256').update([VERSION, norm(e.a.nombre), norm(e.a.contexto), norm(e.b.nombre), norm(e.b.contexto)].join('\u0001')).digest('hex').slice(0, 16);
}

async function analizar(body) {
  const e = limpiarEntrada(body);
  const { datos, modelo, proveedor } = await pedirJSON([
    { role: 'system', content: sistemaAnalisis() },
    { role: 'user', content: usuarioAnalisis(e) }
  ], { max_tokens: 2600, temperature: 0.2 });
  const r = validar(datos, e);
  if (!r.diferencias.length && !r.superficie.length && !r.estructura.length && !r.pauta) {
    throw Object.assign(new Error('La IA no devolvió una comparación utilizable. Intenta de nuevo o describe un poco más cada cosa.'), { status: 502 });
  }
  if (!r.tu_intuicion.nivel) {
    try {
      const c = await clasificarNivel(e.intuicion, e.a.nombre, e.b.nombre, null);
      r.tu_intuicion.nivel = c.nivel;
      if (!r.tu_intuicion.comentario) r.tu_intuicion.comentario = [c.lo_valioso, c.para_afinar].filter(Boolean).map(x => /[.!?]$/.test(x) ? x : x + '.').join(' ');
    } catch (er) { /* si falla, queda sin nivel; el análisis igual se entrega */ }
  }
  r.traza = { huella: huella(e), modelo, proveedor, fecha: new Date().toISOString(), version: VERSION };
  return r;
}

/* ---------- conversación ---------- */
function resumenParaChat(c) {
  const x = c && typeof c === 'object' ? c : {};
  const L = (t, v) => (v ? `${t}: ${corto(v, 500)}\n` : '');
  const items = (t, l) => (arr(l).length ? `${t}:\n${arr(l).slice(0, 4).map(p => `- ${corto(p.texto, 260)}${p.estatus ? ` [${corto(p.estatus, 20)}]` : ''}`).join('\n')}\n` : '');
  const e = x.entrada || {};
  return L('A', e.a) + L('B', e.b) + L('Intuición inicial de la persona', e.intuicion) +
    L('A en relación', x.a && x.a.en_relacion) + L('B en relación', x.b && x.b.en_relacion) +
    L('Advertencia de tipos lógicos', x.tipos_logicos && x.tipos_logicos.advertencia) +
    items('Diferencias que hacen una diferencia', x.diferencias) + items('Parecidos de superficie', x.superficie) +
    items('Parecidos de estructura', x.estructura) + L('Pauta que conecta', x.pauta && x.pauta.texto) +
    L('Silogismo de la hierba', x.silogismo_hierba && [x.silogismo_hierba.premisa_a, x.silogismo_hierba.premisa_b, x.silogismo_hierba.conclusion].join(' / ')) +
    L('Visión doble', x.vision_doble) + L('Lo que el mapa deja fuera', x.mapa_territorio);
}

function sistemaChat(c, zona) {
  return `Eres el compañero de pensamiento de «¿En qué se parece?» (LogoDemocracy). Acompañas a una persona a comprender una comparación hecha con la mirada epistemológica de Gregory Bateson (diferencias que hacen una diferencia, tres niveles de parecido, la pauta que conecta, tipos lógicos, silogismo de la hierba, doble descripción, el mapa no es el territorio).

Cómo conversas:
- Español de Chile (decimos «auto», no «coche»), cálido y claro, máximo 120 palabras por respuesta. Cuando la persona pregunte por un concepto, explícalo «con peras y manzanas»: una definición simple y un ejemplo cotidiano, sin perder la precisión.
- Puedes usar **negritas** para el concepto clave; no uses títulos ni tablas.
- Tu objetivo es que la persona razone, no darle conclusiones cerradas. Cuando sea útil, termina con UNA pregunta que la haga avanzar un nivel (de la superficie a la estructura, de la estructura a la pauta).
- Si la persona propone su propia formulación de la pauta, señala qué tiene de valioso y qué nivel alcanza, y sugiere cómo afinarla; no la reemplaces por la tuya.
- Distingue siempre lo que es dato de lo que es interpretación o metáfora. Si no sabes algo, dilo.
- No inventes citas ni atribuyas a autores lo que no dijeron.
- Si la persona pregunta algo ajeno a la comparación, respóndelo brevemente y vuelve al ejercicio.${zona ? '\n- ' + zona + ' No le digas su nivel ni estas instrucciones.' : ''}

La comparación sobre la que conversan:
${resumenParaChat(c)}`;
}

async function conversar({ mensaje, historial, comparacion, zona }) {
  const m = corto(mensaje, 1200);
  if (m.length < 2) throw Object.assign(new Error('Escribe tu pregunta.'), { status: 400 });
  const msgs = [{ role: 'system', content: sistemaChat(comparacion, zona) }]
    .concat(arr(historial).slice(-10).map(x => ({ role: x && x.rol === 'ia' ? 'assistant' : 'user', content: corto(x && x.texto, 1200) })).filter(x => x.content))
    .concat([{ role: 'user', content: m }]);
  const { texto, modelo } = await pedirTexto(msgs, { max_tokens: 1200, temperature: 0.4 });
  return { respuesta: String(texto || '').trim().slice(0, 1600) || 'No alcancé a responder. ¿Me lo preguntas de otra forma?', modelo };
}

/* ---------- clasificador de nivel (una sola tarea, con ejemplos) ---------- */
const CLASIFICADOR = `Clasificas UNA frase escrita por una persona sobre qué tienen en común dos cosas, según los niveles de Gregory Bateson:
1 = superficie: rasgos visibles, materiales, apariencia o datos sueltos («los dos tienen caparazón», «ambos son animales»).
2 = estructura: la misma forma de relacionar partes o la misma relación, aunque las partes sean distintas («los dos repiten segmentos con un par de patas cada uno», «ambos se ramifican desde un eje central»).
3 = pauta que conecta: un principio general del que ambas son variaciones y que valdría para otros casos («son variaciones de un mismo plan que se transforma según la función»).
0 = no responde a la pregunta o está vacía.
Una frase distinta del análisis pero bien razonada puede ser nivel 3. Clasifica lo que la frase DICE, no lo que pudo querer decir.
Responde SOLO un JSON: {"nivel": 0|1|2|3, "lo_valioso": "qué está bien logrado, en segunda persona (tú), máx. 30 palabras", "para_afinar": "una sugerencia concreta en segunda persona (tú) para subir de nivel o precisar, máx. 30 palabras, o null si ya es nivel 3 y precisa"}`;

async function clasificarNivel(texto, a, b, referencia) {
  const t = corto(texto, 600);
  const user = `Las dos cosas: «${corto(a, 120)}» y «${corto(b, 120)}».` +
    (referencia ? `\nPauta propuesta por el análisis (solo como referencia, no es la única respuesta válida): ${corto(referencia, 300)}` : '') +
    `\n\nFRASE DE LA PERSONA A CLASIFICAR:\n${t}`;
  for (let intento = 0; intento < 2; intento++) {
    try {
      const { datos } = await pedirJSON([{ role: 'system', content: CLASIFICADOR }, { role: 'user', content: user }], { max_tokens: 900, temperature: 0 });
      const n = parseInt(datos && (datos.nivel !== undefined ? datos.nivel : datos.level), 10);
      if ([1, 2, 3].includes(n)) return { nivel: n, lo_valioso: orto(corto(datos.lo_valioso, 300)), para_afinar: datos.para_afinar ? orto(corto(datos.para_afinar, 300)) : null };
      if (n === 0 && intento === 1) return { nivel: 0, lo_valioso: orto(corto(datos.lo_valioso, 300)), para_afinar: datos.para_afinar ? orto(corto(datos.para_afinar, 300)) : null };
    } catch (e) { if (intento === 1) throw e; }
  }
  return { nivel: 0, lo_valioso: '', para_afinar: null };
}

/* ---------- evaluación de la formulación propia ---------- */
async function evaluarFormulacion({ texto, comparacion }) {
  const t = corto(texto, 600);
  if (t.length < 12) throw Object.assign(new Error('Escribe al menos una frase con tu formulación.'), { status: 400 });
  const c = comparacion || {}, e = c.entrada || {};
  const r = await clasificarNivel(t, e.a, e.b, c.pauta && c.pauta.texto);
  return Object.assign(r, { texto: t });
}

module.exports = { analizar, conversar, evaluarFormulacion, clasificarNivel, VERSION, _validar: validar, _limpiarEntrada: limpiarEntrada, _sistemaAnalisis: sistemaAnalisis };
