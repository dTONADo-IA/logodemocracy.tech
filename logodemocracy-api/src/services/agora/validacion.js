// Validación de entradas de Ágora. Todo lo que llega del navegador pasa por aquí.
'use strict';

function error(mensaje, status) { return Object.assign(new Error(mensaje), { status: status || 400 }); }

function texto(v, { campo, min = 0, max = 2000, requerido = true } = {}) {
  const s = String(v == null ? '' : v).replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (requerido && s.length < Math.max(1, min)) throw error(min > 1 ? `${campo} debe tener al menos ${min} caracteres.` : `Falta ${campo}.`);
  if (!requerido && !s) return '';
  if (s.length < min) throw error(`${campo} debe tener al menos ${min} caracteres.`);
  if (s.length > max) throw error(`${campo} no puede superar ${max} caracteres.`);
  return s;
}

function opcion(v, lista, campo) {
  if (!lista.includes(v)) throw error(`${campo} no es válido.`);
  return v;
}

const HEX24 = /^[a-f0-9]{24}$/i;
function id(v, campo) {
  const s = String(v || '');
  if (!HEX24.test(s)) throw error(`${campo || 'El identificador'} no es válido.`);
  return s;
}

function url(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  let u;
  try { u = new URL(s); } catch (e) { throw error('Una de las fuentes no es un enlace válido.'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw error('Las fuentes deben ser enlaces http o https.');
  return u.toString().slice(0, 600);
}

// Fuentes: hasta 8, cada una con título y/o enlace.
function fuentes(v) {
  if (v == null || v === '') return [];
  if (!Array.isArray(v)) throw error('Las fuentes deben venir en una lista.');
  if (v.length > 8) throw error('Puedes adjuntar hasta 8 fuentes.');
  return v.map(f => {
    const titulo = texto(f && f.titulo, { campo: 'El título de la fuente', max: 200, requerido: false });
    const enlace = url(f && f.url);
    if (!titulo && !enlace) return null;
    return { titulo: titulo || enlace, url: enlace };
  }).filter(Boolean);
}

function lista(v, { campo, max = 10, maxLargo = 600 } = {}) {
  if (v == null || v === '') return [];
  const arr = Array.isArray(v) ? v : String(v).split('\n');
  const limpia = arr.map(x => String(x || '').trim()).filter(Boolean);
  if (limpia.length > max) throw error(`${campo}: máximo ${max} puntos.`);
  return limpia.map(x => texto(x, { campo, max: maxLargo }));
}

function fecha(v, campo) {
  const d = new Date(v);
  if (!v || isNaN(d.getTime())) throw error(`${campo} no es una fecha válida.`);
  return d;
}

function slug(v) {
  const s = String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  if (s.length < 3) throw error('El identificador corto del espacio debe tener al menos 3 letras o números.');
  return s;
}

module.exports = { error, texto, opcion, id, url, fuentes, lista, fecha, slug };
