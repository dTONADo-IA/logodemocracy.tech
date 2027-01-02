// logodemocracy-api/src/services/rf/ejemplos.js
//
// Tres personas ficticias para mostrar cómo se ve «Mi hipótesis de aprendizaje». Aquí solo se inventa lo que HICIERON.
// Lo que se concluye de eso lo calculan las mismas funciones que usa el perfil real: si cambia una regla, cambia el ejemplo.
'use strict';
const C = require('./viaje/todo'), motor = require('./hypothesisEngine'), zona = require('./zona'), cambios = require('./cambios'), insignias = require('./insignias');
const DIA = 864e5;

function taller(ahora) {
  const evs = []; let n = 0;
  const pon = (hace, kind, observation, context, mas) => { n++; evs.push(Object.assign({ _id: 'ej' + n, source: 'ciclo', judge: 'regla', kind, observation, context: context || {}, help_level: null, help_type: null, createdAt: new Date(Math.floor(ahora / DIA) * DIA - hace * DIA + 15 * 36e5 + n * 6e4) }, mas || {})); };
  const mala = p => p.tipo === 'uno' ? p.o.findIndex((_, i) => i !== p.ok) : p.tipo === 'separa' ? p.ok.map((v, i) => i < 2 ? 1 - v : v) : null;
  return { evs,
    // cae(p): en qué problemas se equivocó primero y los sacó con ayuda. hasta: cuántos jugó.
    historia(num, hace, dias, cae, hasta) { const v = C.viaje(num); C.secuencia(v, null).slice(0, hasta || 99).forEach((p, i, l) => { const no = cae(p);
      pon(hace - Math.floor(i * dias / l.length), 'viaje_problema', { viaje: num, id: p.id, n: p.n, primera: no ? mala(p) : p.tipo === 'uno' ? p.ok : p.tipo === 'separa' ? p.ok : null, ok: !no, okFinal: true, pistas: 0, pistasTot: no ? 1 + i % 2 : 0, forma: no && i % 2 ? 'ejemplo' : null, apuesta: no ? 1 : p.n < 4 ? 2 : 1, intentos: no ? 2 : 1, seg: no ? 95 : 48 + i, min: 10 + i % 15 }); }); },
    lectura(hace, titulo, ayuda, logra, texto) { const c = { module: 'academia', documentId: titulo, documentTitle: titulo, episodeId: 'l' + hace + titulo };
      pon(hace, 'tutor_interaccion', { mode: ayuda ? 'apoyo' : 'pregunta', texto: '¿Qué quiere decir aquí?' }, c, { help_level: ayuda, help_type: ayuda === 2 ? 'ejemplo' : null }); pon(hace, 'tutor_reformulacion', { verdict: logra ? 'logrado' : 'parcial', texto: texto }, c, { judge: 'ia' }); },
    ciclo(hace, modulo, tema, anticipo, gestos) { const c = { module: modulo, documentTitle: modulo === 'clio' || modulo === 'cefiro' ? null : tema, episodeId: 'c' + hace + modulo };
      if (anticipo) { pon(hace, 'ciclo_anticipa', { texto: anticipo[1] || null }, c, { judge: 'persona', help_level: 0 }); pon(hace, 'ciclo_cotejo', { anticipo: anticipo[0] }, c, { judge: 'ia', help_level: 0 }); }
      gestos.forEach(g => pon(hace, 'ciclo_gesto', { gesto: g[0], texto: g[2] }, c, { judge: 'ia', help_level: g[1] })); },
    retoma(hace, de, modulo, gesto, texto) { pon(hace, 'ciclo_retoma', { gesto: gesto, texto: texto || null }, { module: modulo, episodeId: 'c' + de + modulo }, { judge: 'ia', help_level: 0 }); },
    compara(hace, a, b, antes, despues) { pon(hace, 'parecido_comparacion', { a, b, nivel_intuicion: antes }, { module: 'parecido' }, { judge: 'ia' }); if (despues) pon(hace, 'parecido_formulacion', { a, b, nivel: despues, preguntas: 2 }, { module: 'parecido' }, { judge: 'ia' }); },
    diagnostico(hace, caps) { pon(hace, 'matematica_diagnostico', { intentos: caps.map(c => ({ cap: c[0], ok: c[1] })) }, { module: 'principia' }); },
    ejercicio(hace, cap, o) { pon(hace, 'matematica_ejercicio', Object.assign({ cap, ok: true, intentos: 1, pistas: 0, repaso: false }, o), { module: 'principia' }); },
    clio(hace, tema, o) { pon(hace, 'clio_revision', Object.assign({ tema, veo: 'v' + hace, piezas: 5, oficiales: 2, version: true, avisos: 0, huecos: 0, revisado: true, duda: false }, o), { module: 'clio' }); },
    cefiro(hace, dos) { pon(hace, 'cefiro_lados', { dos }, { module: 'cefiro', episodeId: 'f' + hace }); },
    agora(hace, ok) { pon(hace, 'agora_reformulacion', { confirmada: ok }, { module: 'agora' }, { judge: 'persona' }); },
    libro(hace, titulo, min, fin) { pon(hace, 'lectura_sesion', { fuente: 'g', obraId: titulo, titulo, formato: 'texto', minutos: min, terminado: !!fin }, { module: 'lectura' }); },
    pon };
}

const PERSONAS = [
  { id: 'ana', nombre: 'Ana', resumen: 'Recién empieza. Usó la plataforma dos días.', hace(t) {
    t.historia(3, 2, 1, p => p.n >= 4, 9);
    t.lectura(1, 'La alegoría de la caverna', 1, true, 'Que las sombras les parecen reales porque nunca vieron otra cosa.');
    t.ciclo(1, 'sophia', 'Las redes sociales nos hacen más solos', ['cerca', 'Creo que me va a decir que generalizo.'], [['comprende', 1, 'o sea que usé «todos» sin mostrar de dónde lo saco']]);
  }, local: {} },
  { id: 'martin', nombre: 'Martín', resumen: 'Va a medio camino. Lee mucho y lleva tres semanas.', hace(t) {
    t.historia(1, 20, 9, p => p.n >= 4 && p.c < 4);
    [[19, 2], [15, 1], [11, 1], [6, 0]].forEach((x, i) => t.lectura(x[0], ['Sobre la libertad', 'El contrato social', 'La banalidad del mal', 'Apología de Sócrates'][i], x[1], true, ['Que otros pueden limitarte solo si dañas a alguien.', 'Que obedecer vale si uno también participó en hacer la regla.', 'Que el mal puede hacerlo gente que dejó de pensar.', 'Que prefirió morir antes que dejar de preguntar.'][i]));
    t.libro(12, 'Meditaciones', 40); t.libro(8, 'Meditaciones', 35);
    t.compara(14, 'Un río', 'Una conversación', 1, 2); t.compara(5, 'Una colmena', 'Una ciudad', 3, 3);
    t.ciclo(13, 'sophia', 'La meritocracia es justa', ['lejos', 'No creo que encuentre nada raro.'], [['evalua', 1, 'no me convence porque habla de esfuerzo como si todos partieran igual']]);
    t.ciclo(7, 'logos', 'Dos posturas sobre el voto obligatorio', ['cerca', 'El otro lado va a hablar de libertad.'], [['comprende', 0, 'las dos posturas quieren que la gente se sienta representada'], ['problematiza', 1, 'da por hecho que quien no vota no está interesado']]);
    t.ciclo(4, 'parecido', 'Una colmena y una ciudad', null, [['evalua', 0, 'me convence la pauta porque en las dos nadie manda en todo']]);
    t.retoma(3, 7, 'logos', 'evalua', 'sigo creyendo que el voto debe ser voluntario porque obligar no crea interés');
    t.diagnostico(10, [['numeros', true], ['potencias', false]]); [[9, 1], [9, 0], [6, 2]].forEach(x => t.ejercicio(x[0], 'potencias', { pistas: x[1], intentos: 1 + (x[1] > 0) }));
  }, local: { 'sophia-primero': 13, 'logos-primero': 7 } },
  { id: 'elena', nombre: 'Elena', resumen: 'Usó todos los módulos durante seis semanas.', hace(t) {
    t.historia(1, 41, 8, p => p.n >= 4 && p.c < 2); t.historia(2, 30, 4, p => p.n === 5); t.historia(3, 18, 4, p => p.n === 4 && p.c < 2); t.historia(4, 9, 4, p => p.n === 5 && p.c < 1);
    [[40, 2], [34, 1], [27, 1], [19, 0], [12, 0], [5, 0]].forEach((x, i) => t.lectura(x[0], ['La condición humana', 'Ideas para postergar el fin del mundo', 'El mundo de ayer', 'Una habitación propia', 'El miedo a la libertad', 'La caverna y las pantallas'][i], x[1], true,
      ['Que actuar es mostrarse frente a otros.', 'Que no somos dueños de la tierra, somos parte de ella.', 'Que nadie creyó que se iba a acabar, y por eso nadie lo cuidó.', 'Que sin tiempo ni dinero propios nadie alcanza a escribir.', 'Que ser libre también asusta, y a veces preferimos que otro decida.', 'Que hoy las sombras las elegimos nosotros, y por eso cuesta más salir.'][i]));
    t.libro(28, 'Frankenstein', 50); t.libro(21, 'Frankenstein', 45, true); t.pon(21, 'lectura_reflexion', { fuente: 'g', obraId: 'Frankenstein', titulo: 'Frankenstein', seccion: 'Final', texto: 'Que el monstruo pedía lo mismo que cualquiera: que alguien lo mirara.' }, { module: 'lectura' });
    t.compara(36, 'Un mapa', 'Una partitura', 1, 2); t.compara(24, 'Una mano', 'Una hoja de árbol', 2, 3); t.compara(11, 'Un idioma', 'Una ciudad', 3, 3); t.compara(3, 'Un juicio', 'Un experimento', 3, 3);
    t.ciclo(35, 'sophia', 'Los jóvenes ya no leen', ['lejos', 'Me va a decir que está bien argumentado.'], [['comprende', 0, 'estoy pasando de mi sobrino a todos los jóvenes'], ['problematiza', 1, 'falta saber si leen otras cosas que no contamos como leer']]);
    t.ciclo(26, 'logos', 'Dos posturas sobre prohibir celulares en clases', ['cerca', 'Los dos lados están preocupados por la atención.'], [['evalua', 0, 'me convence más la segunda porque propone algo que se puede probar'], ['transforma', 1, 'entonces no es prohibir o permitir, es decidir para qué sirve la clase']]);
    t.ciclo(17, 'clio', null, ['cerca', 'Creo que el atraso fue por el presupuesto.'], [['problematiza', 0, 'la fecha del decreto es anterior, así que el presupuesto no puede ser la causa']]);
    t.ciclo(10, 'parecido', 'Un idioma y una ciudad', null, [['evalua', 0, 'me convence porque las dos crecen sin que nadie las dibuje completas']]);
    t.ciclo(4, 'principia', 'La derivada', null, [['transforma', 0, 'es lo mismo que mirar el velocímetro en vez del mapa']]);
    t.retoma(22, 26, 'logos', 'evalua', 'hoy lo defendería igual, porque la clase tiene que valer la pena'); t.retoma(12, 17, 'clio', 'problematiza', 'me faltaba preguntar quién firmó antes de esa fecha'); t.retoma(6, 10, 'parecido', null);
    t.diagnostico(38, [['numeros', true], ['potencias', true], ['lenguaje', false]]);
    [[37, 'lenguaje', 1, 2], [33, 'lenguaje', 0, 2], [32, 'lenguaje', 0, 2], [25, 'funciones', 2, 1], [20, 'funciones', 0, 2], [16, 'funciones', 0, 2], [13, 'pendiente', 1, 1], [8, 'pendiente', 0, 2], [7, 'pendiente', 0, 2], [4, 'limites', 1, 1]].forEach(x => t.ejercicio(x[0], x[1], { pistas: x[2], intentos: 1 + (x[2] > 0), confianza: x[3] }));
    t.pon(16, 'matematica_autoexplicacion', { cap: 'funciones', texto: 'Una función es una máquina: entra algo y sale siempre lo mismo.' }, { module: 'principia' });
    t.clio(29, 'obra', { version: false, avisos: 2, veo: 'a' }); t.clio(28, 'obra', { avisos: 0, veo: 'b' }); t.clio(17, 'decreto', { oficiales: 3 }); t.clio(6, 'licitacion', { duda: true });
    [[23, false], [23, true], [15, true], [2, true]].forEach(x => t.agora(x[0], x[1]));
    t.pon(14, 'cuestionamiento', { hypothesisKey: 'forma:entrada_al_contenido', motivo: 'Depende del tema.' });
  }, local: { 'sophia-primero': 35, 'sophia-tres': 12, 'logos-primero': 26, 'clio-primera': 29, 'agora-valores': 24, 'agora-primera-voz': 23 } }
];

/** Lo mismo que recibe el perfil real, para una persona ficticia. null si no existe. */
function ver(id, ahora, cefiro) {
  const p = PERSONAS.find(x => x.id === (id || 'elena')); if (!p) return null;
  const t = taller(ahora); p.hace(t);
  // Mientras Céfiro esté en pausa para el público, el ejemplo no lo nombra.
  if (cefiro && p.id === 'elena') { t.cefiro(20, false); t.cefiro(9, true); t.ciclo(9, 'cefiro', null, ['cerca', null], [['problematiza', 0, null]]); }
  const evs = t.evs.sort((a, b) => a.createdAt - b.createdAt), r = motor.build(evs), fecha = h => new Date(ahora - h * DIA).toISOString().slice(0, 10);
  const describe = require('./evidenceRecorder').describe, ganadas = insignias.calcular(evs, true);
  Object.keys(p.local).forEach(k => { ganadas[k] = fecha(p.local[k]); });
  return Object.assign({ personas: PERSONAS.map(x => ({ id: x.id, nombre: x.nombre, resumen: x.resumen })), persona: p.id,
    retrato: zona.retrato(r, motor.DIMENSIONS.entrada_al_contenido.indicadores), desafio: zona.desafio(r, ahora), cambios: cambios.calcular(evs), ganadas, avances: insignias.avances(evs),
    catalogo: C.lista().map(v => { const h = evs.filter(e => e.kind === 'viaje_problema' && e.observation.viaje === v.num).length, n = C.secuencia(v, null).length; return { id: v.id, titulo: v.titulo, habilidad: v.habilidad, total: n, hechos: h, terminado: h === n }; }),
    recorrido: require('./crecimiento').antesYAhora(evs.slice().reverse()),
    evidencia: evs.slice().reverse().map(e => ({ id: e._id, fecha: e.createdAt, descripcion: describe(e), texto: e.observation.texto || null, juez: e.judge })) }, r);
}
module.exports = { ver, PERSONAS };
