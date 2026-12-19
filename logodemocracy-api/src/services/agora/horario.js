// Horario de los encuentros diarios de Ágora (hora de Chile, con cambio de horario incluido).
//   Adultos:      20:00   ·   Adolescentes: 17:00   (configurables)
// Cada encuentro: sala de espera 5 min antes, ronda 1 (20 min), pausa (5 min), ronda 2 (20 min).
// Funciones puras: reciben la hora "ahora" para poder probarlas.
'use strict';

const ZONA = 'America/Santiago';
const MIN = 60000;
const SALA_ANTES = 5, RONDA = 20, PAUSA = 5;
const DURACION_TOTAL = RONDA + PAUSA + RONDA; // 45 min desde el inicio

function horaConfig(grupo) {
  const v = grupo === 'adolescente' ? (process.env.AGORA_HORA_ADOLESCENTES || '17:00') : (process.env.AGORA_HORA_ADULTOS || '20:00');
  const m = /^(\d{1,2}):(\d{2})$/.exec(v) || [0, grupo === 'adolescente' ? 17 : 20, 0];
  return { h: Math.min(23, Number(m[1])), m: Math.min(59, Number(m[2])) };
}

// Diferencia (en minutos) entre la hora local de la zona y UTC en un instante dado.
function desfase(fecha, zona = ZONA) {
  const p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(fecha).forEach(x => { p[x.type] = x.value; });
  const comoUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((comoUTC - Math.floor(fecha.getTime() / 1000) * 1000) / MIN);
}
// Fecha local (AAAA-MM-DD) en la zona.
function diaLocal(fecha, zona = ZONA) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(fecha);
}
// Instante UTC que corresponde a "día local + hora local".
function instante(dia, h, m, zona = ZONA) {
  const [Y, M, D] = dia.split('-').map(Number);
  let t = Date.UTC(Y, M - 1, D, h, m);
  // Dos pasadas bastan incluso en el día del cambio de horario.
  for (let i = 0; i < 2; i++) t = Date.UTC(Y, M - 1, D, h, m) - desfase(new Date(t), zona) * MIN;
  return new Date(t);
}
function sumarDias(dia, n) {
  const [Y, M, D] = dia.split('-').map(Number);
  return new Date(Date.UTC(Y, M - 1, D + n)).toISOString().slice(0, 10);
}

function idEncuentro(dia, grupo) { return dia + '-' + (grupo === 'adolescente' ? 'adolescentes' : 'adultos'); }
function leerId(id) {
  const m = /^(\d{4}-\d{2}-\d{2})-(adultos|adolescentes)$/.exec(String(id || ''));
  return m ? { dia: m[1], grupo: m[2] === 'adolescentes' ? 'adolescente' : 'adulto' } : null;
}

// Describe un encuentro concreto y en qué fase está respecto de "ahora".
function encuentro(dia, grupo, ahora = new Date()) {
  const { h, m } = horaConfig(grupo);
  const inicio = instante(dia, h, m);
  const t = inicio.getTime();
  const marcas = {
    sala: new Date(t - SALA_ANTES * MIN),
    inicio,
    finRonda1: new Date(t + RONDA * MIN),
    inicioRonda2: new Date(t + (RONDA + PAUSA) * MIN),
    fin: new Date(t + DURACION_TOTAL * MIN)
  };
  const a = ahora.getTime();
  let fase;
  if (a < marcas.sala.getTime()) fase = 'proximo';
  else if (a < t) fase = 'sala';
  else if (a < marcas.finRonda1.getTime()) fase = 'ronda1';
  else if (a < marcas.inicioRonda2.getTime()) fase = 'pausa';
  else if (a < marcas.fin.getTime()) fase = 'ronda2';
  else fase = 'terminado';
  const ronda = fase === 'ronda1' || fase === 'sala' ? 1 : fase === 'pausa' || fase === 'ronda2' ? 2 : null;
  // Una conversación de ronda termina cuando termina su ronda.
  const terminaRonda = ronda === 1 ? marcas.finRonda1 : ronda === 2 ? marcas.fin : null;
  return { id: idEncuentro(dia, grupo), dia, grupo, hora: String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'), zona: ZONA, fase, ronda, terminaRonda, marcas, abiertoParaEntrar: ['sala', 'ronda1', 'pausa', 'ronda2'].includes(fase) };
}

// El encuentro que importa ahora: el de hoy si no ha terminado; si no, el de mañana.
function proximo(grupo, ahora = new Date()) {
  const hoy = diaLocal(ahora);
  const e = encuentro(hoy, grupo, ahora);
  return e.fase === 'terminado' ? encuentro(sumarDias(hoy, 1), grupo, ahora) : e;
}

// Semana ISO (AAAA-Www) en hora de Chile: el tema de la semana cambia el lunes.
function semana(ahora = new Date()) {
  const dia = diaLocal(ahora);
  const [Y, M, D] = dia.split('-').map(Number);
  const d = new Date(Date.UTC(Y, M - 1, D));
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow);
  const y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const w = Math.ceil(((d - y0) / 86400000 + 1) / 7);
  return d.getUTCFullYear() + '-W' + String(w).padStart(2, '0');
}
// Lunes (día local) de una semana ISO.
function lunesDe(sem) {
  const m = /^(\d{4})-W(\d{2})$/.exec(sem); if (!m) return null;
  const y = +m[1], w = +m[2];
  const ene4 = new Date(Date.UTC(y, 0, 4));
  const lunes1 = new Date(ene4); lunes1.setUTCDate(ene4.getUTCDate() - ((ene4.getUTCDay() || 7) - 1));
  lunes1.setUTCDate(lunes1.getUTCDate() + (w - 1) * 7);
  return lunes1.toISOString().slice(0, 10);
}
function semanaSiguiente(sem) { const l = lunesDe(sem); return semana(instante(sumarDias(l, 7), 12, 0)); }
function semanaAnterior(sem) { const l = lunesDe(sem); return semana(instante(sumarDias(l, -7), 12, 0)); }
// La votación de la semana S se cierra el domingo de S a las 23:59 (hora de Chile).
function cierreVotacion(sem) { return instante(sumarDias(lunesDe(sem), 6), 23, 59); }

// Recordatorio de calendario (.ics) para un encuentro.
function ics(e, urlPagina) {
  const f = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const titulo = e.grupo === 'adolescente' ? 'Ágora · encuentro de adolescentes' : 'Ágora · encuentro para conversar';
  const lineas = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LogoDemocracy//Agora//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:' + e.id + '@logodemocracy.tech',
    'DTSTAMP:' + f(new Date()),
    'DTSTART:' + f(e.marcas.inicio),
    'DTEND:' + f(e.marcas.fin),
    'SUMMARY:' + titulo,
    'DESCRIPTION:Dos conversaciones de 20 minutos con personas de valores distintos o parecidos a los tuyos. La sala abre 5 minutos antes.',
    'URL:' + urlPagina,
    'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:' + titulo + ' empieza en 10 minutos', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ];
  return lineas.join('\r\n') + '\r\n';
}

module.exports = { ZONA, RONDA, PAUSA, SALA_ANTES, desfase, diaLocal, instante, sumarDias, encuentro, proximo, idEncuentro, leerId, semana, lunesDe, semanaSiguiente, semanaAnterior, cierreVotacion, ics, horaConfig };
