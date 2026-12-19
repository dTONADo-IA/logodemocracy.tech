// Verificación de edad y país con Didit (cédula o pasaporte + selfie con prueba de vida).
// Lo único que Ágora guarda del resultado: si la persona es adulta o adolescente,
// el país que emitió su documento y una huella irreversible del documento para que
// un mismo documento no verifique varias cuentas. Nunca guarda imágenes, nombre,
// número de documento ni fecha de nacimiento.
//
// Variables de entorno (solo en el servidor):
//   DIDIT_API_KEY        clave de la API (cabecera x-api-key)
//   DIDIT_WORKFLOW_ID    flujo creado en la consola de Didit (documento + prueba de vida + rostro)
//   DIDIT_WEBHOOK_SECRET secreto del webhook (opcional: el resultado igual se consulta a Didit)
'use strict';
const crypto = require('crypto');

const BASE = 'https://verification.didit.me/v3';
const EDAD_MINIMA = () => Number(process.env.AGORA_EDAD_MINIMA) || 14;

function configurado() { return !!(process.env.DIDIT_API_KEY && process.env.DIDIT_WORKFLOW_ID); }
function fallo(m, status) { return Object.assign(new Error(m), { status: status || 502 }); }

async function pedir(metodo, ruta, cuerpo) {
  let r;
  try {
    r = await fetch(BASE + ruta, {
      method: metodo,
      headers: { 'x-api-key': process.env.DIDIT_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      signal: AbortSignal.timeout(15000)
    });
  } catch (e) { throw fallo('No pudimos conectar con el servicio de verificación. Intenta de nuevo en un momento.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw fallo('El servicio de verificación respondió con un error (' + r.status + '). Intenta de nuevo más tarde.');
  return j;
}

// Crea una sesión de verificación y devuelve la dirección a la que se envía a la persona.
async function crearSesion({ referencia, volverA }) {
  if (!configurado()) throw fallo('La verificación de edad aún no está activada en el servidor.', 503);
  const j = await pedir('POST', '/session/', { workflow_id: process.env.DIDIT_WORKFLOW_ID, vendor_data: referencia, callback: volverA, language: 'es' });
  if (!j.session_id || !j.url) throw fallo('El servicio de verificación no devolvió una sesión válida.');
  return { sesionId: String(j.session_id), url: String(j.url) };
}

async function decision(sesionId) {
  if (!/^[a-zA-Z0-9-]{8,80}$/.test(String(sesionId || ''))) throw fallo('Sesión de verificación inválida.', 400);
  return pedir('GET', '/session/' + encodeURIComponent(sesionId) + '/decision/');
}

function edadDesde(fechaNac, hoy = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(fechaNac || ''));
  if (!m) return null;
  let e = hoy.getUTCFullYear() - +m[1];
  if (hoy.getUTCMonth() + 1 < +m[2] || (hoy.getUTCMonth() + 1 === +m[2] && hoy.getUTCDate() < +m[3])) e--;
  return e;
}

/**
 * Traduce la decisión de Didit a lo mínimo que Ágora necesita. Función pura.
 * @returns { estado: 'aprobada'|'rechazada'|'en_revision'|'pendiente', grupo, pais, huella, motivo }
 */
function interpretar(d, { referenciaEsperada, hoy = new Date(), sal = '' } = {}) {
  if (!d || typeof d !== 'object') return { estado: 'pendiente' };
  if (referenciaEsperada && d.vendor_data && String(d.vendor_data) !== String(referenciaEsperada)) {
    return { estado: 'rechazada', motivo: 'La verificación no corresponde a esta cuenta.' };
  }
  const st = String(d.status || '');
  if (st === 'Declined') return { estado: 'rechazada', motivo: 'La verificación no fue aprobada. Puedes intentarlo de nuevo con un documento vigente y buena luz.' };
  if (st === 'In Review') return { estado: 'en_revision' };
  if (st !== 'Approved') return { estado: 'pendiente' };
  const id = (Array.isArray(d.id_verifications) && d.id_verifications[0]) || d.id_verification || {};
  let edad = Number.isFinite(Number(id.age)) && id.age !== null && id.age !== '' ? Number(id.age) : null;
  const porFecha = edadDesde(id.date_of_birth, hoy);
  if (porFecha !== null) edad = porFecha; // la fecha manda: la edad informada puede ser de otro día
  const pais = /^[A-Z]{3}$/.test(String(id.issuing_state || '').toUpperCase()) ? String(id.issuing_state).toUpperCase() : null;
  if (edad === null || !pais) return { estado: 'rechazada', motivo: 'No pudimos leer la edad o el país en el documento. Intenta de nuevo con una foto más nítida.' };
  if (edad < EDAD_MINIMA()) return { estado: 'rechazada', menorDeEdadMinima: true, motivo: 'Por ahora Ágora está abierta desde los ' + EDAD_MINIMA() + ' años.' };
  const numero = String(id.document_number || id.personal_number || '').replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
  const huella = numero ? crypto.createHmac('sha256', sal || 'agora').update(pais + ':' + numero).digest('hex') : null;
  return { estado: 'aprobada', grupo: edad >= 18 ? 'adulto' : 'adolescente', pais, huella };
}

// Firma del webhook (X-Signature-V2: HMAC-SHA256 del JSON canónico con claves ordenadas).
// Se acepta además X-Signature sobre el cuerpo crudo si está disponible. En cualquier
// caso, el resultado se vuelve a pedir a Didit con nuestra clave antes de usarlo.
function canonico(x) {
  if (Array.isArray(x)) return '[' + x.map(canonico).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canonico(x[k])).join(',') + '}';
  return JSON.stringify(x === undefined ? null : x);
}
function igualSeguro(a, b) {
  const x = Buffer.from(String(a || ''), 'utf8'), y = Buffer.from(String(b || ''), 'utf8');
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}
function firmaValida(headers, cuerpo, crudo, secreto = process.env.DIDIT_WEBHOOK_SECRET, ahora = Date.now()) {
  if (!secreto) return false;
  const h = k => headers[k] || headers[k.toLowerCase()];
  const ts = Number(h('X-Timestamp'));
  if (!ts || Math.abs(ahora / 1000 - ts) > 300) return false;
  const v2 = h('X-Signature-V2');
  if (v2 && igualSeguro(v2, crypto.createHmac('sha256', secreto).update(canonico(cuerpo)).digest('hex'))) return true;
  const v1 = h('X-Signature');
  if (v1 && crudo && igualSeguro(v1, crypto.createHmac('sha256', secreto).update(crudo).digest('hex'))) return true;
  return false;
}

module.exports = { configurado, crearSesion, decision, interpretar, firmaValida, canonico, edadDesde, EDAD_MINIMA };
