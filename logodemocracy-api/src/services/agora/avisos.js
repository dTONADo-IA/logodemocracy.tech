// Aviso por correo al equipo de cuidado cuando hay una alerta en Ágora.
// El correo NO lleva mensajes, alias, cuentas ni explicaciones: solo que hay algo que revisar.
// Nunca bloquea ni hace fallar la conversación. Destinatarios: AGORA_AVISOS_CORREO o, si falta, AGORA_MODERADORES.
'use strict';
const correo = require('../emailService');

const ESPERA_MS = 4000;
const REPETIR_MS = 10 * 60000; // misma conversación y misma categoría: un solo correo cada 10 minutos
const URGENTES = ['autolesion', 'grooming', 'sexual', 'menor', 'acoso'];
const NOMBRES = {
  autolesion: 'posible riesgo de autolesión', grooming: 'posible acercamiento indebido a un menor', sexual: 'contenido sexual',
  menor: 'posible edad falsa', acoso: 'acoso', contacto: 'intercambio de datos de contacto', odio: 'discurso de odio', incomodo: 'conversación incómoda'
};

function destinatarios() {
  const lista = v => String(v || '').split(/[,;\s]+/).map(s => s.trim().toLowerCase()).filter(s => /^[^@]+@[^@]+\.[^@]+$/.test(s));
  const propios = lista(process.env.AGORA_AVISOS_CORREO);
  return [...new Set(propios.length ? propios : lista(process.env.AGORA_MODERADORES))].slice(0, 10);
}

// Entre adolescentes se avisa todo; entre adultos, solo lo grave.
function corresponde(alerta) { return alerta.grupo === 'adolescente' || URGENTES.includes(alerta.categoria); }

function redactar(alerta) {
  const urgente = URGENTES.includes(alerta.categoria);
  const espacio = alerta.grupo === 'adolescente' ? 'adolescentes' : 'personas adultas';
  const motivo = NOMBRES[alerta.categoria] || 'otro motivo';
  const url = (process.env.AGORA_URL_BASE || 'https://www.logodemocracy.tech').replace(/\/+$/, '') + '/pages/agora.html';
  const lineas = [
    'Hay una alerta nueva en el espacio de ' + espacio + ' de Ágora.',
    'Motivo: ' + motivo + '.',
    'Para revisarla, entra a Ágora con tu cuenta del equipo y abre el panel de cuidado: ' + url,
    'Por privacidad, este correo no incluye mensajes ni datos de las personas.'
  ];
  return {
    subject: (urgente ? 'Urgente: ' : '') + 'alerta en Ágora (' + espacio + ')',
    textContent: lineas.join('\n\n'),
    htmlContent: '<!DOCTYPE html><html lang="es"><body style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5">' + lineas.map(l => '<p>' + l + '</p>').join('') + '</body></html>'
  };
}

// anteriores: alertas ya registradas de la misma conversación, sin contar esta.
async function avisar(alerta, anteriores = []) {
  try {
    if (!corresponde(alerta)) return 'no_corresponde';
    const desde = Date.now() - REPETIR_MS;
    if (anteriores.some(a => a.categoria === alerta.categoria && new Date(a.fecha).getTime() > desde)) return 'repetida';
    const para = destinatarios();
    if (!para.length || !process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) {
      console.warn('[Ágora] Alerta sin aviso por correo: falta configurar destinatarios o Brevo.');
      return 'sin_configurar';
    }
    const mensaje = redactar(alerta);
    let reloj;
    const limite = new Promise((_, no) => { reloj = setTimeout(() => no(new Error('tiempo agotado')), ESPERA_MS); });
    // Un envío por persona, para que nadie vea los correos del resto.
    const envios = Promise.allSettled(para.map(toEmail => correo.sendTransactionalEmail(Object.assign({ toEmail }, mensaje))));
    const r = await Promise.race([envios, limite]).finally(() => clearTimeout(reloj));
    const fallidos = r.filter(x => x.status === 'rejected').length;
    if (fallidos) console.error('[Ágora] Avisos de alerta no enviados:', fallidos, 'de', para.length);
    return fallidos === para.length ? 'fallo' : 'enviado';
  } catch (e) {
    console.error('[Ágora] No se pudo avisar la alerta:', e.message);
    return 'fallo';
  }
}

module.exports = { avisar, redactar, destinatarios, corresponde };
