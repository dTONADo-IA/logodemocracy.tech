/* Clío · Lo que nos cuentan quienes la usan
   Está en prueba: se dice con todas sus letras, y hay dos maneras de ayudar a calibrarla.
     encuesta   seis preguntas con alternativas y espacio para escribir. Va al final, nunca interrumpe. Sin nombre ni cuenta; el tema, solo si lo autorizan.
     reporte    «Esto está mal», junto a lo que escribió la IA: envía esa frase y su fuente, y antes muestra qué se va a enviar. */
(function (g) {
  'use strict';
  var PREGUNTAS = [
    ['encontro', '¿Encontraste lo que buscabas?', [['si', 'Sí'], ['parte', 'En parte'], ['no', 'No']], false, '¿Qué te faltó encontrar?'],
    ['sirvio', '¿Qué fue lo que más te sirvió?', [['oficiales', 'Los documentos oficiales'], ['noticias', 'Las noticias ordenadas'], ['preguntas', 'Las preguntas que me hizo'], ['balance', 'El balance y las observaciones'], ['compartir', 'El texto o la imagen para compartir'], ['nada', 'Nada en especial']], true, 'Cuéntanos por qué'],
    ['molesto', '¿Qué te molestó o te confundió?', [['demora', 'Se demoró mucho'], ['confuso', 'Frases que no se entienden'], ['ajeno', 'Cosas que no eran de mi tema'], ['errado', 'Un dato equivocado'], ['perdido', 'No supe qué hacer'], ['nada', 'Nada']], true, '¿Dónde te pasó?'],
    ['parte', '¿Quién sacó la conclusión de tu investigación?', [['yo', 'Yo'], ['ia', 'La inteligencia artificial'], ['ambos', 'Entre los dos'], ['nose', 'No me quedó claro']], false, '¿Qué hiciste tú que Clío no podía hacer?'],
    ['confia', '¿Confiarías en este resultado para contárselo a otra persona?', [['si', 'Sí'], ['parte', 'Solo después de abrir las fuentes'], ['no', 'No']], false, '¿Qué te haría confiar más?'],
    ['cambio', '¿Qué le cambiarías primero?', [['rapida', 'Que sea más rápida'], ['fuentes', 'Que traiga mejores fuentes'], ['simple', 'Que explique más simple'], ['pasos', 'Que tenga menos pasos'], ['errores', 'Que se equivoque menos']], false, 'Escribe tu idea']
  ];
  var MOTIVOS = [['falso', 'No es verdad'], ['fecha', 'La fecha está mal'], ['yaestaba', 'Dice que falta algo que sí está'], ['ajeno', 'No es de mi tema'], ['confuso', 'No se entiende'], ['otro', 'Otra cosa']];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function aviso() { return '<aside class="op-beta"><b>Clío está en prueba</b> <span>Puede equivocarse en una fecha, dejar algo fuera o decir que falta un dato que sí está.</span> <span>Abre la fuente antes de publicar, y cuéntanos qué falló: así la vamos calibrando.</span></aside>'; }

  /* ---------- la encuesta ---------- */
  // Una pregunta a la vez, hacia el lado.
  function enFila(l) { return g.ClioPasos ? g.ClioPasos.carril('opinion', l.map(function (x) { return '<li>' + x + '</li>'; }), 'Pregunta') : l.join(''); }
  function formulario(modo) {
    return '<h2>¿Cómo te fue?</h2><p>Clío está en prueba y la estamos calibrando. Lo que nos digas aquí decide qué arreglamos primero.</p><form class="op-f" data-op-f="' + modo + '">' + enFila(PREGUNTAS.map(function (p, n) {
      return '<fieldset class="op-p"><legend><span data-no-i18n>' + (n + 1) + '.</span> <span>' + p[1] + '</span></legend>' + (p[3] ? '<p class="ca-help">Puedes marcar varias.</p>' : '') + '<div class="op-a">' + p[2].map(function (o) { return '<label><input type="' + (p[3] ? 'checkbox' : 'radio') + '" name="' + p[0] + '" value="' + o[0] + '"> <span>' + o[1] + '</span></label>'; }).join('') + '</div>' +
        '<label class="op-l" for="op-' + modo + '-' + p[0] + '">' + p[4] + '</label><textarea id="op-' + modo + '-' + p[0] + '" name="t_' + p[0] + '" maxlength="500" rows="2"></textarea></fieldset>';
    })) + '<label class="op-tema"><input type="checkbox" name="contema"> <span>También pueden saber qué tema investigué</span></label><p class="ca-help">No guardamos tu nombre, tu cuenta ni tu conexión. No escribas datos personales.</p>' +
      '<div class="ca-actions"><button class="clio-btn clio-btn--primary" type="submit">Enviar mis respuestas</button></div><p class="ca-save" aria-live="polite"></p></form>';
  }
  var dadas = {}, temas = {};
  function encuesta(el, modo, tema) { if (!el) return; temas[modo] = tema || ''; el.innerHTML = dadas[modo] ? '<h2>¿Cómo te fue?</h2><p>Gracias. Tu respuesta ayuda a decidir qué arreglamos primero.</p>' : formulario(modo); }
  function leer(f) {
    var b = { modo: f.getAttribute('data-op-f'), textos: {} };
    PREGUNTAS.forEach(function (p) { var m = [].slice.call(f.querySelectorAll('[name="' + p[0] + '"]:checked')).map(function (x) { return x.value; }); if (m.length) b[p[0]] = p[3] ? m : m[0]; var t = f.elements['t_' + p[0]].value.trim(); if (t) b.textos[p[0]] = t; });
    if (f.elements.contema.checked) b.tema = temas[b.modo] || ''; return b;
  }

  /* ---------- «Esto está mal» ---------- */
  var frases = [];
  function boton(lugar, texto, fuente) { frases.push({ lugar: lugar, frase: String(texto || '').slice(0, 900), fuente: String(fuente || '').slice(0, 300) }); return '<span class="op-m"><button type="button" class="op-mal" data-op-mal="' + (frases.length - 1) + '">Esto está mal</button></span>'; }
  function abrir(b) {
    var k = +b.getAttribute('data-op-mal'), x = frases[k], s = b.parentNode; if (!x) return;
    s.innerHTML = '<span class="op-r" role="group" aria-label="Avisar de un error"><b>¿Qué está mal?</b><span class="op-a">' + MOTIVOS.map(function (m, i) { return '<label><input type="radio" name="opm' + k + '" value="' + m[0] + '"' + (i ? '' : ' checked') + '> <span>' + m[1] + '</span></label>'; }).join('') + '</span>' +
      '<label class="op-l" for="opt' + k + '">¿Cómo debería decir? (opcional)</label><textarea id="opt' + k + '" maxlength="500" rows="2"></textarea><span class="op-e"><span>Vamos a enviar solo esta frase' + (x.fuente ? ' y su fuente' : '') + ':</span> <q data-no-i18n>' + esc(x.frase) + '</q></span>' +
      '<span class="ca-actions"><button type="button" class="clio-btn clio-btn--primary" data-op-envia="' + k + '">Enviar este aviso</button><button type="button" class="clio-btn" data-op-no="' + k + '">Cancelar</button></span><span class="ca-save" aria-live="polite"></span></span>';
    s.querySelector('input').focus();
  }
  function montar(root, api) {
    root.addEventListener('submit', function (ev) {
      var f = ev.target; if (!f.hasAttribute || !f.hasAttribute('data-op-f')) return; ev.preventDefault();
      var b = leer(f), m = f.querySelector('.ca-save'), s = f.querySelector('[type=submit]'); if (!b.encontro && !b.confia && !b.cambio && !b.sirvio && !b.molesto && !Object.keys(b.textos).length) { m.textContent = 'Responde al menos una pregunta.'; return; }
      s.disabled = true; api('/opiniones', { method: 'POST', body: b }).then(function () { dadas[b.modo] = 1; encuesta(f.parentNode, b.modo, temas[b.modo]); }).catch(function (e) { s.disabled = false; m.textContent = g.LDEspera ? g.LDEspera.texto(e) : e.message; });
    });
    root.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-op-mal')) return abrir(t);
      if (t.hasAttribute('data-op-no')) { var k = t.getAttribute('data-op-no'), c = t.closest('.op-m'); c.innerHTML = '<button type="button" class="op-mal" data-op-mal="' + k + '">Esto está mal</button>'; return c.firstChild.focus(); }
      if (!t.hasAttribute('data-op-envia')) return;
      var c2 = t.closest('.op-m'), x = frases[+t.getAttribute('data-op-envia')], m = c2.querySelector('.ca-save'), r = c2.querySelector('input:checked'); t.disabled = true;
      api('/reportes', { method: 'POST', body: { lugar: x.lugar, frase: x.frase, fuente: x.fuente, motivo: r ? r.value : 'otro', texto: c2.querySelector('textarea').value } }).then(function () { c2.innerHTML = '<span class="op-ok" role="status">Gracias, lo vamos a revisar.</span>'; }).catch(function (e) { t.disabled = false; m.textContent = g.LDEspera ? g.LDEspera.texto(e) : e.message; });
    });
  }
  /* ---------- lo que lee el equipo ---------- */
  function resumen(o, fecha) {
    function tabla(p) { var c = (o.preguntas || {})[p[0]] || {}; return '<h2>' + p[1] + '</h2><table class="cr-tabla"><tbody>' + p[2].map(function (a) { return '<tr><th scope="row">' + a[1] + '</th><td data-no-i18n>' + (c[a[0]] || 0) + '</td></tr>'; }).join('') + '</tbody></table>'; }
    function lista(l, f) { return l.length ? '<ul class="ct-hechos">' + l.map(f).join('') + '</ul>' : '<p class="ca-muted">Todavía no hay.</p>'; }
    var n = {}; PREGUNTAS.forEach(function (p) { n[p[0]] = p[1]; }); var mo = {}; MOTIVOS.forEach(function (m) { mo[m[0]] = m[1]; });
    return '<h1>Lo que dicen quienes usan Clío</h1><p><span>Respuestas:</span> <b data-no-i18n>' + o.total + '</b> · <span>Avisos de error:</span> <b data-no-i18n>' + (o.reportes || []).length + '</b></p><h2>«Esto está mal»</h2>' + lista(o.reportes || [], function (x) { return '<li><span class="ca-date">' + fecha(x.dia) + '</span> <b>' + mo[x.motivo] + '</b> <q data-no-i18n>' + esc(x.frase) + '</q>' + (x.texto ? '<p data-no-i18n>' + esc(x.texto) + '</p>' : '') + (x.fuente ? '<p class="ca-muted" data-no-i18n>' + esc(x.fuente) + '</p>' : '') + '</li>'; }) +
      PREGUNTAS.map(tabla).join('') + '<h2>Lo que escribieron</h2>' + lista(o.comentarios || [], function (x) { return '<li><span class="ca-date">' + fecha(x.dia) + '</span> <b>' + (n[x.pregunta] || 'Qué les costó') + '</b> <span data-no-i18n>' + esc(x.texto) + '</span></li>'; });
  }
  var api = { PREGUNTAS: PREGUNTAS, MOTIVOS: MOTIVOS, aviso: aviso, encuesta: encuesta, boton: boton, montar: montar, resumen: resumen };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.ClioOpinion = api;
})(typeof window !== 'undefined' ? window : this);
