// Perfil de valores de Ágora: Cuestionario de Valores Humanos de 21 ítems (PVQ-21),
// la versión corta del cuestionario de Shalom Schwartz que usa la Encuesta Social
// Europea (ESS) desde 2002. Mide 10 valores básicos y 4 grandes dimensiones.
// Cada ítem describe a una persona; quien responde indica cuánto se parece a sí.
'use strict';

// Escala de respuesta (6 = se parece muchísimo a mí, 1 = no se parece nada a mí).
const ESCALA = [
  { v: 6, t: 'Se parece muchísimo a mí' },
  { v: 5, t: 'Se parece mucho a mí' },
  { v: 4, t: 'Se parece algo a mí' },
  { v: 3, t: 'Se parece poco a mí' },
  { v: 2, t: 'No se parece a mí' },
  { v: 1, t: 'No se parece nada a mí' }
];

// Texto en español neutro, adaptado de la versión ESS. Orden y valor medido según la ESS.
const ITEMS = [
  { n: 1, valor: 'autodireccion', t: 'Para esta persona es importante tener ideas nuevas y ser creativa. Le gusta hacer las cosas a su manera.' },
  { n: 2, valor: 'poder', t: 'Para esta persona es importante ser rica. Quiere tener mucho dinero y cosas caras.' },
  { n: 3, valor: 'universalismo', t: 'Cree que es importante que todas las personas del mundo sean tratadas por igual. Piensa que todos deberían tener las mismas oportunidades en la vida.' },
  { n: 4, valor: 'logro', t: 'Para esta persona es importante mostrar sus capacidades. Quiere que la gente admire lo que hace.' },
  { n: 5, valor: 'seguridad', t: 'Para esta persona es importante vivir en un entorno seguro. Evita cualquier cosa que pueda poner en peligro su seguridad.' },
  { n: 6, valor: 'estimulacion', t: 'Le gustan las sorpresas y siempre busca cosas nuevas que hacer. Cree que es importante hacer muchas cosas distintas en la vida.' },
  { n: 7, valor: 'conformidad', t: 'Cree que las personas deben hacer lo que se les dice. Piensa que hay que seguir las reglas siempre, incluso cuando nadie está mirando.' },
  { n: 8, valor: 'universalismo', t: 'Para esta persona es importante escuchar a quienes son distintos a ella. Incluso cuando no está de acuerdo, quiere entenderlos.' },
  { n: 9, valor: 'tradicion', t: 'Para esta persona es importante ser humilde y modesta. Trata de no llamar la atención.' },
  { n: 10, valor: 'hedonismo', t: 'Para esta persona es importante pasarlo bien. Le gusta darse gustos.' },
  { n: 11, valor: 'autodireccion', t: 'Para esta persona es importante tomar sus propias decisiones sobre lo que hace. Le gusta ser libre y no depender de otros.' },
  { n: 12, valor: 'benevolencia', t: 'Para esta persona es muy importante ayudar a quienes la rodean. Quiere cuidar su bienestar.' },
  { n: 13, valor: 'logro', t: 'Para esta persona es importante tener mucho éxito. Espera que la gente reconozca sus logros.' },
  { n: 14, valor: 'seguridad', t: 'Para esta persona es importante que el Estado la proteja de todas las amenazas. Quiere un Estado fuerte que pueda defender a la ciudadanía.' },
  { n: 15, valor: 'estimulacion', t: 'Busca aventuras y le gusta arriesgarse. Quiere tener una vida emocionante.' },
  { n: 16, valor: 'conformidad', t: 'Para esta persona es importante comportarse siempre de manera correcta. Quiere evitar hacer cualquier cosa que la gente considere incorrecta.' },
  { n: 17, valor: 'poder', t: 'Para esta persona es importante que los demás la respeten. Quiere que la gente haga lo que dice.' },
  { n: 18, valor: 'benevolencia', t: 'Para esta persona es importante ser leal con sus amistades. Quiere dedicarse a las personas cercanas.' },
  { n: 19, valor: 'universalismo', t: 'Cree firmemente que las personas deben cuidar la naturaleza. Para esta persona es importante cuidar el medio ambiente.' },
  { n: 20, valor: 'tradicion', t: 'Para esta persona la tradición es importante. Trata de seguir las costumbres que le transmitieron su religión o su familia.' },
  { n: 21, valor: 'hedonismo', t: 'Busca cada oportunidad para divertirse. Para esta persona es importante hacer cosas que le den placer.' }
];

const VALORES = {
  autodireccion: { nombre: 'Autonomía', frase: 'pensar y decidir por cuenta propia' },
  estimulacion: { nombre: 'Novedad', frase: 'la novedad y los desafíos' },
  hedonismo: { nombre: 'Disfrute', frase: 'disfrutar la vida' },
  logro: { nombre: 'Logro', frase: 'el éxito y mostrar capacidades' },
  poder: { nombre: 'Influencia', frase: 'el reconocimiento y la influencia' },
  seguridad: { nombre: 'Seguridad', frase: 'la seguridad y el orden' },
  conformidad: { nombre: 'Normas', frase: 'respetar las normas y a los demás' },
  tradicion: { nombre: 'Tradición', frase: 'las tradiciones y la humildad' },
  benevolencia: { nombre: 'Cuidado de los cercanos', frase: 'el cuidado de las personas cercanas' },
  universalismo: { nombre: 'Igualdad y naturaleza', frase: 'la igualdad, la tolerancia y la naturaleza' }
};
const ORDEN = Object.keys(VALORES);

// Las cuatro grandes dimensiones del modelo de Schwartz (el hedonismo comparte
// apertura y autopromoción; la ESS lo suele asignar a apertura).
const DIMENSIONES = {
  apertura: { nombre: 'Apertura al cambio', valores: ['autodireccion', 'estimulacion', 'hedonismo'] },
  conservacion: { nombre: 'Conservación', valores: ['seguridad', 'conformidad', 'tradicion'] },
  autotrascendencia: { nombre: 'Autotrascendencia', valores: ['universalismo', 'benevolencia'] },
  autopromocion: { nombre: 'Autopromoción', valores: ['poder', 'logro'] }
};

function error(m) { return Object.assign(new Error(m), { status: 400 }); }

function validarRespuestas(r) {
  if (!Array.isArray(r) || r.length !== ITEMS.length) throw error('Responde las ' + ITEMS.length + ' preguntas.');
  return r.map((x, i) => {
    const v = Number(x);
    if (!Number.isInteger(v) || v < 1 || v > 6) throw error('Falta responder la pregunta ' + (i + 1) + '.');
    return v;
  });
}

// Puntaje "centrado": a cada valor se le resta el promedio personal de las 21
// respuestas. Así se corrige el estilo de respuesta (quien marca todo alto) y lo
// que queda es la prioridad relativa de cada valor, como recomienda Schwartz.
function calcularPerfil(respuestas) {
  const r = validarRespuestas(respuestas);
  const media = r.reduce((a, b) => a + b, 0) / r.length;
  const suma = {}, n = {};
  ITEMS.forEach((it, i) => { suma[it.valor] = (suma[it.valor] || 0) + r[i]; n[it.valor] = (n[it.valor] || 0) + 1; });
  const valores = {};
  for (const k of ORDEN) valores[k] = redondear(suma[k] / n[k] - media);
  const dimensiones = {};
  for (const [k, d] of Object.entries(DIMENSIONES)) {
    dimensiones[k] = redondear(d.valores.reduce((a, v) => a + valores[v], 0) / d.valores.length);
  }
  const principales = ORDEN.slice().sort((a, b) => valores[b] - valores[a]).slice(0, 3);
  return { valores, dimensiones, principales, media: redondear(media), version: 'pvq21-ess' };
}
const redondear = x => Math.round(x * 1000) / 1000;

// Cercanía entre dos perfiles: correlación de Pearson entre los 10 valores centrados.
// Va de -1 (prioridades opuestas) a 1 (mismas prioridades). No depende de la escala.
function correlacion(a, b) {
  const x = ORDEN.map(k => Number(a && a.valores ? a.valores[k] : a && a[k]) || 0);
  const y = ORDEN.map(k => Number(b && b.valores ? b.valores[k] : b && b[k]) || 0);
  const mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < x.length; i++) { num += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2; }
  if (!dx || !dy) return 0;
  return redondear(num / Math.sqrt(dx * dy));
}

// Umbral entre "cercanos" y "distintos". Configurable para ajustarlo con datos reales.
function umbral() { const u = Number(process.env.AGORA_UMBRAL_CERCANIA); return isFinite(u) && u > -1 && u < 1 ? u : 0.3; }
function relacion(a, b) { return correlacion(a, b) >= umbral() ? 'afin' : 'distinto'; }

// Frase en palabras simples para la persona (nunca se muestra a la otra parte).
function describir(perfil) {
  if (!perfil || !perfil.principales) return '';
  const f = perfil.principales.slice(0, 2).map(k => VALORES[k].frase);
  return 'Lo que más pesa para ti: ' + f.join(' y ') + '.';
}

function cuestionario() {
  return { version: 'pvq21-ess', escala: ESCALA, items: ITEMS.map(i => ({ n: i.n, texto: i.t })), fuente: 'Cuestionario de Valores Humanos de 21 ítems (Schwartz), versión de la Encuesta Social Europea.' };
}

module.exports = { ITEMS, ESCALA, VALORES, DIMENSIONES, ORDEN, calcularPerfil, correlacion, relacion, umbral, describir, cuestionario };
