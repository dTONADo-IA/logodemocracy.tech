#!/usr/bin/env python3
"""
instalar_logos_recorrido.py - Nueva presentacion del resultado de LOGOS: un RECORRIDO paso a paso,
una idea por pantalla ("pildoras"), respetando la logica de LOGOS (mapa del desacuerdo, no veredicto).

Principios (de la Academia):
  - LOGOS no decide quien tiene razon: reconstruye, verifica, relaciona y propone. Sin puntajes.
  - La Prueba de Reconstrucción sigue siendo el centro y SIGUE BLOQUEANDO: el mapa (comprension mutua,
    acuerdos, desacuerdos, convergencias, sintesis) no se abre hasta que ambas posiciones se confirman.
    La validacion usa los mismos botones y el mismo estado del modulo actual.
  - Trazabilidad completa: cada afirmacion se marca Explicito o Inferencia de LOGOS, con su evidencia;
    la tarjeta final muestra protocolo, sesion, iteraciones de validacion y huella SHA-256 de los textos.
  - Cada desacuerdo se explica segun su naturaleza (factual, causal, conceptual, normativo,
    metodologico, estrategico) y trae una pregunta guia. Convergencias "encontradas" y "posibles" se
    distinguen. La sintesis se presenta como propuesta; si el motor se abstiene, se dice con claridad.

Que hace:
  - Agrega assets/js/logos-recorrido.js y assets/css/logos-recorrido.css
  - Los enlaza en pages/logos.html (carpeta principal y public/)
  - NO modifica logos.js: se monta sobre el resultado; si algo falla, queda la vista anterior.
  - Todo texto del servidor/IA se escapa.

Uso (desde ~/logodemocracy_tech):
  python3 instalar_logos_recorrido.py          instala
  python3 instalar_logos_recorrido.py --undo   deshace
No hace commit, push ni deploy.
"""
import datetime, json, os, re, shutil, sys

BK = ".backup_logos_recorrido"
CSS_REL = "assets/css/logos-recorrido.css"
JS_REL = "assets/js/logos-recorrido.js"

CSS = r'''/* LOGOS - recorrido del mapa del desacuerdo. Usa los temas si existen. */
.lr { --lr-bg: var(--ld-bg, #0d1117); --lr-card: var(--ld-card, #161b22); --lr-surface: var(--ld-surface, #11161d);
  --lr-text: var(--ld-text, #e6edf3); --lr-muted: var(--ld-muted, #8b949e); --lr-border: var(--ld-border, #30363d);
  --lr-accent: var(--ld-accent, #3fb950); --lr-on: var(--ld-on-accent, #0d1117);
  --lr-soft: var(--ld-accent-soft, rgba(63,185,80,.15)); --lr-soft-text: var(--ld-accent-soft-text, #3fb950);
  --lr-warn: #d4a72c; max-width: 760px; margin: 0 auto; color: var(--lr-text); font-family: Inter, system-ui, sans-serif; scroll-margin-top: calc(var(--md-head, 60px) + 12px); }
.lr * { box-sizing: border-box; }
.lr-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.lr-dots { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.lr-dot { width: 10px !important; height: 10px !important; min-height: 0 !important; border-radius: 50% !important; border: 0 !important; padding: 0 !important; background: var(--lr-border) !important; background-image: none !important; cursor: pointer; transition: transform .2s, background .2s; position: relative; }
.lr-dot::after { content: ""; position: absolute; inset: -17px -4px; }
.lr-dot.done { background: var(--lr-muted) !important; }
.lr-dot.on { background: var(--lr-accent) !important; transform: scale(1.5); }
.lr-count { font-size: 13px; color: var(--lr-muted); margin-left: 8px; }
.lr-mode { display: inline-flex; border: 1px solid var(--lr-border); border-radius: 8px; overflow: hidden; }
.lr-mode button { min-height: 44px !important; padding: 0 14px !important; border: 0 !important; border-radius: 0 !important; background: transparent !important; background-image: none !important; color: var(--lr-muted) !important; font: 500 13px Inter, system-ui, sans-serif !important; cursor: pointer; }
.lr-mode button[aria-pressed="true"] { background: var(--lr-soft) !important; color: var(--lr-soft-text) !important; font-weight: 600 !important; }

.lr-deck { position: relative; }
.lr-card { background: var(--lr-card); border: 1px solid var(--lr-border); border-radius: 16px; padding: 28px 24px; margin-bottom: 16px; }
.lr[data-mode="step"] .lr-card { display: none; min-height: 320px; }
.lr[data-mode="step"] .lr-card.on { display: block; animation: lr-in .45s cubic-bezier(.2,.7,.2,1) both; }
.lr[data-mode="all"] .lr-card { animation: none; }
.lr-kicker { font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--lr-accent); margin: 0 0 10px; }
.lr h2 { font: 600 clamp(24px, 4.5vw, 32px)/1.2 Fraunces, Georgia, serif; margin: 0 0 14px; color: var(--lr-text); }
.lr h3 { font: 600 16px/1.3 Inter, system-ui, sans-serif !important; margin: 22px 0 8px; color: var(--lr-text); }
.lr p { font-size: 17px; line-height: 1.65; margin: 0 0 14px; color: var(--lr-text); }
.lr .lr-muted { color: var(--lr-muted); font-size: 15px; }
.lr-big { font: 600 64px/1 Fraunces, Georgia, serif; color: var(--lr-accent); margin: 6px 0 4px; }
.lr-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.lr-chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: var(--lr-surface); border: 1px solid var(--lr-border); font-size: 14px; color: var(--lr-text); }
.lr-chip b { font-weight: 600; }
.lr-layers { display: grid; gap: 10px; margin: 18px 0 4px; }
@media (min-width: 640px) { .lr-layers { grid-template-columns: 1fr 1fr; } }
.lr-layer { border: 1px solid var(--lr-border); border-radius: 12px; padding: 12px 14px; background: var(--lr-surface); }
.lr-layer b { display: block; font-size: 13px; margin-bottom: 4px; }
.lr-layer span { font-size: 14px; color: var(--lr-muted); line-height: 1.5; }
.lr-l1 { border-left: 3px solid var(--lr-accent); } .lr-l2 { border-left: 3px solid var(--lr-warn); }
.lr-tag { display: inline-block; font-size: 12px; font-weight: 600; padding: 3px 9px; border-radius: 999px; margin-bottom: 10px; }
.lr-tag.l1 { background: var(--lr-soft); color: var(--lr-soft-text); }
.lr-tag.l2 { background: rgba(212,167,44,.15); color: var(--lr-warn); }

.lr-text { background: var(--lr-surface); border: 1px solid var(--lr-border); border-radius: 12px; padding: 16px; font-size: 16px; line-height: 1.8; max-height: 420px; overflow: auto; white-space: pre-wrap; word-break: break-word; }
.lr-text mark { background: var(--lr-soft); color: inherit !important; border-bottom: 2px solid var(--lr-accent); border-radius: 3px; padding: 1px 2px; cursor: pointer; }
.lr-text mark:hover, .lr-text mark:focus-visible { background: var(--lr-accent); color: var(--lr-on); outline: none; }

.lr-dims { display: grid; gap: 10px; margin-top: 8px; }
.lr-dim { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; align-items: center; width: 100%; text-align: left; border: 1px solid var(--lr-border); background: var(--lr-surface); border-radius: 12px; padding: 12px 14px; color: var(--lr-text); font: inherit; cursor: default; }
button.lr-dim { cursor: pointer; min-height: 0 !important; background: var(--lr-surface) !important; background-image: none !important; color: var(--lr-text) !important; border: 1px solid var(--lr-border) !important; padding: 12px 14px !important; font: inherit !important; text-align: left !important; } button.lr-dim:hover { border-color: var(--lr-accent) !important; }
.lr-dim .n { font-weight: 600; font-size: 15px; } .lr-dim .c { font-size: 13px; color: var(--lr-muted); white-space: nowrap; }
.lr-dim .d { grid-column: 1 / -1; font-size: 13px; color: var(--lr-muted); line-height: 1.45; }
.lr-bar { grid-column: 1 / -1; height: 6px; border-radius: 3px; background: var(--lr-border); overflow: hidden; }
.lr-bar i { display: block; height: 100%; width: 0; background: var(--lr-accent); border-radius: 3px; transition: width .9s cubic-bezier(.2,.7,.2,1) .25s; }
.lr-bar i.warn { background: var(--lr-warn); }

.lr-quote { margin: 12px 0; padding: 14px 16px; border-left: 3px solid var(--lr-accent); background: var(--lr-surface); border-radius: 0 12px 12px 0; font-size: 17px; line-height: 1.6; font-style: italic; }
.lr-ask { margin: 16px 0; padding: 14px 16px; border-radius: 12px; background: var(--lr-soft); color: var(--lr-soft-text); font-size: 17px; line-height: 1.55; font-weight: 500; }
.lr-ask small { display: block; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; margin-bottom: 4px; opacity: .85; }
.lr details { border: 1px solid var(--lr-border); border-radius: 12px; background: var(--lr-surface); margin-top: 12px; }
.lr summary { min-height: 44px; display: flex; align-items: center; padding: 0 14px; cursor: pointer; font-size: 15px; font-weight: 500; color: var(--lr-text); list-style: none; }
.lr summary::-webkit-details-marker { display: none; }
.lr summary::after { content: "+"; margin-left: auto; color: var(--lr-muted); font-size: 18px; }
.lr details[open] > summary::after { content: "\2212"; }
.lr .lr-in { padding: 4px 14px 14px; font-size: 15px; line-height: 1.6; }
.lr dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; font-size: 14px; }
.lr dt { color: var(--lr-muted); } .lr dd { margin: 0; word-break: break-word; }
.lr .lr-atom { border: 0 !important; background: transparent !important; padding: 0 !important; color: var(--lr-accent) !important; font: 600 13px ui-monospace, Menlo, monospace !important; text-decoration: underline dotted; cursor: pointer; min-height: 32px !important; }
.lr ul { margin: 6px 0 12px; padding-left: 20px; } .lr li { font-size: 15px; line-height: 1.6; margin-bottom: 4px; }
.lr-route { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0; }
.lr-step { padding: 8px 14px; border-radius: 999px; border: 1px solid var(--lr-border); background: var(--lr-surface); font-size: 14px; }
.lr-step.gap { border-color: var(--lr-warn); color: var(--lr-warn); border-style: dashed; }
.lr-arrow { color: var(--lr-muted); }
.lr textarea { width: 100%; min-height: 96px; padding: 12px; border-radius: 10px; border: 1px solid var(--lr-border); background: var(--lr-bg); color: var(--lr-text); font: 16px/1.5 Inter, system-ui, sans-serif; resize: vertical; }
.lr textarea:focus { outline: 2px solid var(--lr-accent); outline-offset: 1px; }
.lr-act { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
.lr-btn { min-height: 44px !important; padding: 0 18px !important; border-radius: 8px !important; border: 1px solid var(--lr-border) !important; background: var(--lr-card) !important; background-image: none !important; color: var(--lr-text) !important; font: 600 15px Inter, system-ui, sans-serif !important; cursor: pointer; }
.lr-btn.pri { background: var(--lr-accent) !important; color: var(--lr-on) !important; border-color: var(--lr-accent) !important; }
.lr-btn:hover { filter: brightness(1.06); } .lr-btn:disabled { opacity: .4; cursor: default; }
.lr-nav { display: flex; justify-content: space-between; gap: 12px; margin: 4px 0 20px; }
.lr[data-mode="all"] .lr-nav, .lr[data-mode="all"] .lr-dots, .lr[data-mode="all"] .lr-count { display: none; }
.lr :focus-visible { outline: 2px solid var(--lr-accent); outline-offset: 2px; }
.lr-hint { text-align: center; font-size: 12px; color: var(--lr-muted); margin-top: -8px; }

.lr-rv { opacity: 0; transform: translateY(10px); }
.lr-card.on .lr-rv, .lr[data-mode="all"] .lr-rv { animation: lr-in .5s cubic-bezier(.2,.7,.2,1) both; animation-delay: calc(var(--i, 0) * 110ms + 120ms); }
@keyframes lr-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .lr-rv { opacity: 1; transform: none; }
  .lr-card.on, .lr-card.on .lr-rv, .lr[data-mode="all"] .lr-rv { animation: none !important; }
  .lr-bar i { transition: none; }
}
@media (max-width: 640px) { .lr { padding-bottom: 76px; } .lr-card { padding: 22px 16px; border-radius: 14px; } .lr-big { font-size: 52px; } .lr-top { gap: 8px; } }

/* --- especificos de LOGOS --- */
.lr [hidden]{ display: none !important; }
.lr-text{ white-space: normal; }
.lr-route{ display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 14px 0; }
.lr-step{ padding: 8px 14px; border-radius: 999px; border: 1px solid var(--lr-border); background: var(--lr-surface); font-size: 14px; color: var(--lr-text); }
.lr-step b{ color: var(--lr-accent); margin-right: 4px; }
.lr-arrow{ color: var(--lr-muted); }
.lr-b{ display: inline-block; font-size: 12px; font-weight: 600; padding: 2px 9px; border-radius: 999px; margin-right: 6px; vertical-align: middle; white-space: nowrap; }
.lr-b.exp{ background: var(--lr-soft); color: var(--lr-soft-text); }
.lr-b.inf{ background: rgba(212,167,44,.15); color: var(--lr-warn); }
.lr-b.na{ background: var(--lr-surface); color: var(--lr-muted); border: 1px solid var(--lr-border); }
.lr-claims,.lr-pills{ list-style: none; padding: 0 !important; margin: 8px 0 14px !important; display: grid; gap: 8px; }
.lr-claim,.lr-pills li{ background: var(--lr-surface); border: 1px solid var(--lr-border); border-radius: 12px; padding: 12px 14px !important; font-size: 16px !important; line-height: 1.55; color: var(--lr-text); margin: 0 !important; }
.lr-id{ font: 600 12px ui-monospace, Menlo, monospace; color: var(--lr-muted); margin-right: 8px; }
.lr-q{ font-style: italic; margin: 0 0 6px !important; font-size: 15px !important; }
.lr-st{ display: inline-block; font-size: 13px; font-weight: 600; padding: 4px 12px; border-radius: 999px; border: 1px solid var(--lr-border); background: var(--lr-surface); color: var(--lr-muted); }
.lr-st.ok{ background: var(--lr-soft); color: var(--lr-soft-text); border-color: transparent; }
.lr-st.pend{ background: rgba(212,167,44,.15); color: var(--lr-warn); border-color: transparent; }
.lr-note{ font-size: 14px !important; color: var(--lr-muted); margin: 10px 0 0 !important; line-height: 1.5 !important; }
.lr-note.ok{ color: var(--lr-soft-text); } .lr-note.warn{ color: var(--lr-warn); }
.lr-corr{ margin-top: 14px; }
.lr-corr label{ display: block; margin-bottom: 6px; font-size: 14px; }
.lr-gate-row{ display: flex; flex-wrap: wrap; align-items: center; gap: 10px; justify-content: space-between; padding: 12px 14px; border: 1px solid var(--lr-border); border-radius: 12px; background: var(--lr-surface); margin-bottom: 10px; font-size: 16px; }
.lr-ask ul{ margin: 6px 0 0; padding-left: 18px; } .lr-ask li{ font-size: 16px; }
.lr-layer b{ color: var(--lr-text); }
'''

JS = r'''/* LOGOS - recorrido del mapa del desacuerdo (pildoras). Se monta sobre el resultado existente. */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof window.LOGOS === 'undefined') return;

  /* ---------- utilidades ---------- */
  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function plural(n, s, p) { return n === 1 ? s : p; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function hash32(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function rv(html, i) { return '<div class="lr-rv" style="--i:' + i + '">' + html + '</div>'; }
  function stOf(ses, lado) { return ses.reconstructionValidation[lado].status; }

  /* ---------- naturaleza del desacuerdo (Academia: que-es-logos, seccion 5) ---------- */
  var TIPOS = [
    { re: /factual/i, nombre: 'Factual', que: 'Discrepan sobre los hechos.', preg: '¿Qué dato o evidencia permitiría saber qué ocurrió realmente?' },
    { re: /causal/i, nombre: 'Causal', que: 'Discrepan sobre qué causa qué.', preg: '¿Qué mostraría que el efecto viene de esa causa y no de otra?' },
    { re: /conceptual/i, nombre: 'Conceptual', que: 'Usan o entienden de manera distinta un mismo concepto.', preg: '¿Qué significa para cada posición la palabra clave? ¿Están hablando de lo mismo?' },
    { re: /normativ/i, nombre: 'Normativo', que: 'Discrepan sobre valores, principios o criterios de deseabilidad.', preg: '¿Qué valor está en juego para cada posición, y cuál priorizaría cada una?' },
    { re: /metodol/i, nombre: 'Metodológico', que: 'Discrepan sobre cómo conocer o evaluar el problema.', preg: '¿Qué tipo de evidencia aceptaría cada parte como suficiente?' },
    { re: /estrat/i, nombre: 'Estratégico', que: 'Comparten un objetivo, pero no el camino para alcanzarlo.', preg: '¿Qué objetivo comparten? ¿Qué cambiaría si acordaran el camino?' }
  ];
  function tipoInfo(t) {
    var s = String(t || '');
    for (var i = 0; i < TIPOS.length; i++) if (TIPOS[i].re.test(s)) return TIPOS[i];
    return { nombre: s || 'Sin clasificar', que: 'LOGOS no pudo clasificar esta diferencia con certeza.', preg: '¿Es una diferencia sobre hechos, sobre valores o sobre cómo se definen las palabras?' };
  }
  var FASES = ['Reconstruir', 'Verificar', 'Acuerdos y diferencias', 'Convergencias', 'Síntesis'];

  /* ---------- afirmaciones (trazabilidad epistemica) ---------- */
  function grupos(rec) {
    var g = { exp: [], inf: [], na: [] };
    arr(rec && rec.coreClaims).filter(Boolean).forEach(function (c) {
      var s = String(c.epistemicStatus || c.status || '').toUpperCase();
      (s.indexOf('EXPLIC') >= 0 ? g.exp : (s.indexOf('INFER') >= 0 ? g.inf : g.na)).push(c);
    });
    return g;
  }
  function claimLi(c) {
    var ev = arr(c.evidence).filter(Boolean);
    return '<li class="lr-claim">' + (c.id ? '<span class="lr-id">' + esc(c.id) + '</span>' : '') + esc(c.text || '') +
      (ev.length ? '<details><summary>En qué parte del texto aparece</summary><div class="lr-in">' + ev.map(function (e) {
        return '<p class="lr-q">“' + esc(e.quote || '') + '”' + (e.source ? ' <span class="lr-muted">— ' + esc(e.source) + '</span>' : '') + '</p>';
      }).join('') + '</div></details>' : '') + '</li>';
  }

  /* ---------- tarjetas previas a la validacion ---------- */
  function cardApertura() {
    return '<article class="lr-card" data-key="apertura" data-label="Inicio">' +
      rv('<p class="lr-kicker">LOGOS · mapa del desacuerdo</p>', 0) +
      rv('<h2>No vamos a decidir quién tiene razón</h2>', 1) +
      rv('<p>LOGOS ayuda a <b>comprender</b> un desacuerdo: qué sostiene cada posición, en qué coinciden y dónde se separan de verdad. Qué posición aceptar sigue siendo una decisión de las personas.</p>', 2) +
      rv('<div class="lr-route">' + FASES.map(function (f, i) { return (i ? '<span class="lr-arrow">→</span>' : '') + '<span class="lr-step"><b>' + (i + 1) + '</b> ' + esc(f) + '</span>'; }).join('') + '</div>', 3) +
      rv('<p class="lr-muted">Primero comprobamos que entendimos bien cada posición. <b>Hasta que ambas queden confirmadas, el resto del mapa permanece cerrado:</b> un análisis construido sobre una lectura equivocada no sirve.</p>', 4) +
      rv('<div class="lr-layers"><div class="lr-layer lr-l1"><b>Explícito</b><span>Aparece efectivamente en los textos. Siempre puedes ver en qué parte.</span></div>' +
        '<div class="lr-layer lr-l2"><b>Inferencia de LOGOS</b><span>LOGOS la reconstruyó a partir del material. Revísala con más cuidado: aquí es donde más puede alejarse de lo que querías decir.</span></div></div>', 5) +
      '</article>';
  }

  function valHtml(lado, ses, estado) {
    var rvv = ses.reconstructionValidation[lado], L = lado.toUpperCase(), s = rvv.status;
    var chip = s === 'CONFIRMED' ? '<span class="lr-st ok">✓ Confirmada como fiel</span>' : (s === 'REJECTED' ? '<span class="lr-st pend">Con correcciones pendientes</span>' : '<span class="lr-st">Sin confirmar</span>');
    var banner = '';
    if (rvv.iteration > 1 && rvv.lastChangeDetected !== null) {
      banner = rvv.lastChangeDetected
        ? '<p class="lr-note ok">↻ Tu corrección modificó esta reconstrucción (iteración ' + rvv.iteration + ').</p>'
        : '<p class="lr-note warn">LOGOS no detectó un cambio sustancial tras tu corrección (iteración ' + rvv.iteration + '). Revisa si esta versión representa realmente la posición.</p>';
    }
    var busy = estado && estado.busy;
    return '<div class="lr-ask"><small>Prueba de Reconstrucción</small>¿Reconoces esto como una representación fiel de la Posición ' + L + '? <span class="lr-muted">Si no es tu posición, pídele a quien la sostiene que la revise.</span></div>' +
      '<div>' + chip + '</div>' + banner +
      '<div class="lr-act">' +
        '<button type="button" class="lr-btn pri" data-act="confirm" data-lado="' + lado + '"' + (busy ? ' disabled' : '') + '>✓ Sí, es fiel</button>' +
        '<button type="button" class="lr-btn" data-act="reject" data-lado="' + lado + '"' + (busy ? ' disabled' : '') + '>✕ Hay algo que corregir</button></div>' +
      '<div class="lr-corr" data-corr="' + lado + '"' + ((s === 'REJECTED' || busy) ? '' : ' hidden') + '>' +
        '<label for="lr-corr-' + lado + '" class="lr-muted">¿Qué está mal o qué falta en esta reconstrucción?</label>' +
        '<textarea id="lr-corr-' + lado + '" placeholder="Escribe con tus palabras lo que quieres decir realmente"' + (busy ? ' disabled' : '') + '></textarea>' +
        '<div class="lr-act"><button type="button" class="lr-btn pri" data-act="resend" data-lado="' + lado + '"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Reconstruyendo…' : 'Corregir y reconstruir de nuevo →') + '</button></div>' +
        '<p class="lr-note" data-msg="' + lado + '" aria-live="polite">' + (busy ? 'LOGOS está reconstruyendo la posición con tu aclaración. Puede tardar un par de minutos.' : '') + '</p></div>';
  }

  function cardRec(lado, ctx) {
    var L = lado.toUpperCase();
    var rec = (ctx.data.reconstructions || {})[lado] || null;
    var head = rv('<span class="lr-tag l1">Fase 1 · Reconstrucción</span>', 0) +
      rv('<h2>Esto es lo que LOGOS entendió de la Posición ' + L + '</h2><p class="lr-muted">Debería poder leerse como lo diría quien la sostiene, no como lo diría un adversario.</p>', 1);
    if (!rec) {
      return '<article class="lr-card" data-key="rec' + lado + '" data-label="Posición ' + L + '">' + head +
        rv('<p class="lr-muted">El servidor no devolvió una reconstrucción para esta posición.</p>', 2) + '</article>';
    }
    var g = grupos(rec);
    var body = '';
    if (rec.summary) body += '<div class="lr-quote">' + esc(rec.summary) + '</div>';
    if (g.exp.length) body += '<h3><span class="lr-b exp">Explícito</span> Lo que la posición sostiene (' + g.exp.length + ')</h3><ul class="lr-claims">' + g.exp.map(claimLi).join('') + '</ul>';
    if (g.inf.length) body += '<h3><span class="lr-b inf">Inferencia de LOGOS</span> Lo que LOGOS dedujo (' + g.inf.length + ')</h3><p class="lr-muted">Son supuestos o ideas que el texto no dice tal cual. Si alguna no te representa, es una buena razón para corregir.</p><ul class="lr-claims">' + g.inf.map(claimLi).join('') + '</ul>';
    if (g.na.length) body += '<h3><span class="lr-b na">Sin clasificar</span> (' + g.na.length + ')</h3><p class="lr-muted">El servidor no declaró si aparecen en el texto o son inferencias.</p><ul class="lr-claims">' + g.na.map(claimLi).join('') + '</ul>';
    if (!body) body = '<p class="lr-muted">Sin afirmaciones reconstruidas.</p>';
    return '<article class="lr-card" data-key="rec' + lado + '" data-label="Posición ' + L + '">' + head +
      rv(body, 2) + rv('<div id="lr-val-' + lado + '">' + valHtml(lado, ctx.ses) + '</div>', 3) + '</article>';
  }

  function gateHtml(ctx) {
    var ses = ctx.ses;
    function row(l) {
      var s = stOf(ses, l);
      return '<div class="lr-gate-row"><span>Posición ' + l.toUpperCase() + '</span>' +
        (s === 'CONFIRMED' ? '<span class="lr-st ok">✓ Confirmada</span>' : '<span class="lr-st ' + (s === 'REJECTED' ? 'pend' : '') + '">' + (s === 'REJECTED' ? 'Con correcciones pendientes' : 'Sin confirmar') + '</span> <button type="button" class="lr-btn" data-goto="rec' + l + '">Ir a revisarla</button>') + '</div>';
    }
    var both = stOf(ses, 'a') === 'CONFIRMED' && stOf(ses, 'b') === 'CONFIRMED';
    return row('a') + row('b') + (both
      ? '<p>Las dos reconstrucciones fueron confirmadas. Ahora sí podemos mirar cómo se relacionan.</p><div class="lr-act"><button type="button" class="lr-btn pri" data-act="open">Abrir el mapa del desacuerdo →</button></div>'
      : '<p class="lr-muted">🔒 El mapa sigue cerrado. Confirma (o corrige) las dos posiciones para abrirlo.</p>');
  }
  function cardPuerta(ctx) {
    return '<article class="lr-card" data-key="puerta" data-label="Antes de seguir">' +
      rv('<span class="lr-tag l1">Fase 2 · Verificar</span>', 0) +
      rv('<h2>Antes de seguir: ¿entendimos bien?</h2><p class="lr-muted">Comprender no es estar de acuerdo. Es poder representar una posición de modo que su autor la reconozca.</p>', 1) +
      rv('<div id="lr-gate">' + gateHtml(ctx) + '</div>', 2) + '</article>';
  }

  /* ---------- tarjetas del mapa (despues de la validacion) ---------- */
  function cardComprension(ctx) {
    var m = ctx.data.mutualUnderstanding; if (!m || (!m.a_understands_b && !m.b_understands_a)) return '';
    return '<article class="lr-card" data-key="comprension" data-label="Comprensión mutua">' +
      rv('<span class="lr-tag l1">Fase 3 · Comprensión mutua</span>', 0) +
      rv('<h2>Cómo se entiende cada posición a la otra</h2>', 1) +
      rv('<h3>Lo que A entiende de B</h3><div class="lr-quote">' + esc(m.a_understands_b || '(sin texto)') + '</div>', 2) +
      rv('<h3>Lo que B entiende de A</h3><div class="lr-quote">' + esc(m.b_understands_a || '(sin texto)') + '</div>', 3) +
      rv('<div class="lr-ask"><small>Pregunta para pensar</small>¿La otra persona reconocería esta descripción de su posición?</div><p class="lr-muted">Esta lectura la genera LOGOS y la parte contraria todavía no la ha validado: tú puedes comprobarlo preguntándole.</p>', 4) + '</article>';
  }

  function cardAcuerdos(ctx) {
    var ag = arr(ctx.data.agreements).filter(Boolean), sa = arr(ctx.data.sharedAssumptions).filter(Boolean);
    if (!ag.length && !sa.length) return '';
    return '<article class="lr-card" data-key="acuerdos" data-label="Coincidencias">' +
      rv('<span class="lr-tag l1">Fase 3 · Acuerdos y diferencias</span>', 0) +
      rv('<h2>En qué coinciden</h2><p class="lr-muted">Dos posiciones que parecen opuestas pueden compartir buena parte de sus premisas. A veces el desacuerdo se concentra en uno o dos puntos.</p>', 1) +
      (ag.length ? rv('<h3>Acuerdos (' + ag.length + ')</h3><ul class="lr-pills">' + ag.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>', 2) : '') +
      (sa.length ? rv('<h3>Supuestos compartidos (' + sa.length + ')</h3><p class="lr-muted">Ideas que ambas dan por sentadas, aunque no siempre lo digan.</p><ul class="lr-pills">' + sa.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>', 3) : '') +
      rv('<div class="lr-ask"><small>Pregunta para pensar</small>¿Habías notado este terreno común?</div>', 4) + '</article>';
  }

  function cardDesResumen(ctx, ds) {
    var cuenta = {}, orden = [];
    ds.forEach(function (d, i) { var t = tipoInfo(d.primaryType).nombre; if (!(t in cuenta)) { cuenta[t] = []; orden.push(t); } cuenta[t].push(i); });
    var max = Math.max.apply(null, orden.map(function (t) { return cuenta[t].length; }).concat([1]));
    var rows = orden.map(function (t, i) {
      var info = tipoInfo(t), first = cuenta[t][0];
      return rv('<button type="button" class="lr-dim" data-goto="d' + first + '"><span class="n">' + esc(info.nombre) + '</span><span class="c">' + cuenta[t].length + ' ' + plural(cuenta[t].length, 'desacuerdo', 'desacuerdos') + '</span><span class="d">' + esc(info.que) + '</span><span class="lr-bar"><i data-w="' + Math.round(100 * cuenta[t].length / max) + '"></i></span></button>', i + 2);
    }).join('');
    return '<article class="lr-card" data-key="desacuerdos" data-label="Diferencias">' +
      rv('<span class="lr-tag l1">Fase 3 · Acuerdos y diferencias</span>', 0) +
      rv('<h2>' + (ds.length === 1 ? 'Hay un punto donde se separan' : 'Hay ' + ds.length + ' puntos donde se separan') + '</h2><p class="lr-muted">No todos los desacuerdos son del mismo tipo. Saber de cuál se trata evita discutir en círculos. Esto describe la naturaleza de la diferencia, no un puntaje.</p>', 1) +
      '<div class="lr-dims">' + rows + '</div></article>';
  }
  function cardDesacuerdo(d, i, total) {
    var info = tipoInfo(d.primaryType);
    var sec = arr(d.secondaryTypes).filter(Boolean);
    var base = d.basis ? arr(d.basis.positionAClaims).filter(Boolean).concat(arr(d.basis.positionBClaims).filter(Boolean)) : [];
    return '<article class="lr-card" data-key="d' + i + '" data-label="Diferencia ' + (i + 1) + '">' +
      rv('<span class="lr-tag l1">Desacuerdo ' + (i + 1) + ' de ' + total + '</span>', 0) +
      rv('<h2>Un desacuerdo ' + esc(info.nombre.toLowerCase()) + '</h2><p class="lr-muted">' + esc(info.que) + '</p>', 1) +
      rv('<div class="lr-quote">' + esc(d.text || '') + '</div>', 2) +
      rv('<div class="lr-ask"><small>Pregunta para examinarlo</small>' + esc(info.preg) + '</div>', 3) +
      rv('<details><summary>De dónde sale esta clasificación</summary><div class="lr-in"><dl><dt>Tipo principal</dt><dd>' + esc(d.primaryType || 'Sin clasificar') + '</dd>' +
        (sec.length ? '<dt>También</dt><dd>' + sec.map(esc).join(', ') + '</dd>' : '') +
        '<dt>Basado en</dt><dd>' + (base.length ? base.map(esc).join(', ') : 'El servidor no indicó en qué afirmaciones se apoya.') + '</dd></dl></div></details>', 4) + '</article>';
  }

  function cardConvergencias(ctx) {
    var cs = arr(ctx.data.convergences).filter(Boolean);
    if (!cs.length) return '';
    return '<article class="lr-card" data-key="convergencias" data-label="Convergencias">' +
      rv('<span class="lr-tag l1">Fase 4 · Convergencias</span>', 0) +
      rv('<h2>Dónde podrían encontrarse</h2><p class="lr-muted">Una convergencia <b>encontrada</b> ya está en el material. Una <b>posible</b> solo aparece si se cumple una condición: no es un acuerdo, es una posibilidad para examinar.</p>', 1) +
      rv('<ul class="lr-pills">' + cs.map(function (c) {
        var raw = String(c.status || '').toLowerCase();
        var enc = raw.indexOf('encontr') >= 0 || raw.indexOf('found') >= 0, pos = raw.indexOf('posible') >= 0 || raw.indexOf('possible') >= 0;
        return '<li><span class="lr-b ' + (enc ? 'exp' : 'inf') + '">' + (enc ? 'Encontrada' : (pos ? 'Posible' : esc(c.status || 'Estado no especificado'))) + '</span> ' + esc(c.text || '') +
          (c.condition ? '<br><span class="lr-muted">Condición: ' + esc(c.condition) + '</span>' : '') + '</li>';
      }).join('') + '</ul>', 2) +
      rv('<div class="lr-ask"><small>Pregunta para pensar</small>Si se cumpliera la condición, ¿ambas partes aceptarían este punto de encuentro?</div>', 3) + '</article>';
  }

  function cardSintesis(ctx) {
    var d = ctx.data, el = d.synthesisEligibility || {};
    var abst = d.state === 'ABSTAINED' || d.status === 'abstained';
    var out = [];
    if (abst) {
      out.push('<article class="lr-card" data-key="sintesis" data-label="Síntesis">' +
        rv('<span class="lr-tag l1">Fase 5 · Síntesis</span>', 0) +
        rv('<h2>LOGOS prefirió no sintetizar</h2><p>' + esc(el.reason || 'El motor determinó que todavía no se cumplen las condiciones mínimas para sintetizar.') + '</p>', 1) +
        rv('<p class="lr-muted">Esto no es un error: es el motor negándose a inventar una síntesis cuando el material no la sostiene.</p>', 2) + '</article>');
      return out;
    }
    var rel = d.synthesis && d.synthesis.relational;
    if (rel) out.push('<article class="lr-card" data-key="sintesis" data-label="Síntesis">' +
      rv('<span class="lr-tag l1">Fase 5 · Síntesis relacional</span>', 0) +
      rv('<h2>¿Cómo se relacionan A y B?</h2>', 1) + rv('<p>' + esc(rel) + '</p>', 2) +
      rv('<p class="lr-muted">Una síntesis es una propuesta de lectura, no una conclusión obligatoria.</p>', 3) + '</article>');
    arr(d.synthesis && d.synthesis.generative).filter(Boolean).forEach(function (s, i) {
      var prob = s.type === 'problema', df = s.derivedFrom || {};
      var from = arr(df.positionAClaims).filter(Boolean).concat(arr(df.positionBClaims).filter(Boolean));
      var nuevos = arr(df.newElements).filter(Boolean);
      out.push('<article class="lr-card" data-key="gen' + i + '" data-label="' + (prob ? 'Otra pregunta' : 'Propuesta') + '">' +
        rv('<span class="lr-tag l2">Fase 5 · Síntesis generativa · propuesta, no conclusión</span>', 0) +
        rv('<h2>' + (prob ? 'Quizá la pregunta estaba mal planteada' : 'Una propuesta que ninguna posición tenía por separado') + (s.title ? ' — ' + esc(s.title) : '') + '</h2>', 1) +
        rv('<div class="lr-quote">' + esc(s.text || '') + '</div>', 2) +
        rv('<div class="lr-ask"><small>Pregunta para pensar</small>' + (prob ? '¿Qué dimensión del problema no estaba mirando ninguna de las dos posiciones?' : '¿Qué tendría que cumplirse para que ambas partes consideraran esto aceptable?') + '</div>', 3) +
        ((from.length || nuevos.length) ? rv('<details><summary>De dónde surge</summary><div class="lr-in"><dl>' + (from.length ? '<dt>Surge de</dt><dd>' + from.map(esc).join(', ') + '</dd>' : '') + (nuevos.length ? '<dt>Elementos nuevos de LOGOS</dt><dd>' + nuevos.map(esc).join(', ') + '</dd>' : '') + '</dl></div></details>', 4) : '') + '</article>');
    });
    return out;
  }

  function cardAbiertas(ctx) {
    var q = arr(ctx.data.openQuestions).filter(Boolean), u = arr(ctx.data.uncertainties).filter(Boolean);
    if (!q.length && !u.length) return '';
    return '<article class="lr-card" data-key="abiertas" data-label="Lo abierto">' +
      rv('<p class="lr-kicker">Lo que sigue abierto</p><h2>Preguntas para seguir deliberando</h2>', 0) +
      (q.length ? rv('<div class="lr-ask"><small>Preguntas deliberativas</small><ul>' + q.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>', 1) : '') +
      (u.length ? rv('<details><summary>Incertidumbres declaradas (' + u.length + ')</summary><div class="lr-in"><ul>' + u.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div></details>', 2) : '') + '</article>';
  }

  var CRIT = { questionAlignment: 'Alineación con la pregunta', informationSufficiency: 'Suficiencia de información', conceptualClarity: 'Claridad conceptual', evidenceSufficiency: 'Suficiencia de evidencia' };
  function cardTraza(ctx) {
    var d = ctx.data, ses = ctx.ses, el = d.synthesisEligibility || {};
    function cnt(l) { var g = grupos((d.reconstructions || {})[l]); return g.exp.length + plural(g.exp.length, ' explícita', ' explícitas') + ' · ' + g.inf.length + plural(g.inf.length, ' inferida', ' inferidas') + (g.na.length ? ' · ' + g.na.length + ' sin clasificar' : ''); }
    var crit = Object.keys(CRIT).map(function (k) { var c = (el.criteria || {})[k]; return c && c.reason && c.reason !== 'Asumido' ? '<dt>' + esc(CRIT[k]) + '</dt><dd>' + esc(c.status || '') + ' — ' + esc(c.reason) + '</dd>' : ''; }).join('');
    var mapeado = /mapeado/i.test(String(d.protocolVersion || ''));
    var itA = ses.reconstructionValidation.a.iteration, itB = ses.reconstructionValidation.b.iteration;
    return '<article class="lr-card" data-key="traza" data-label="Trazabilidad">' +
      rv('<span class="lr-tag l1">Trazabilidad</span>', 0) +
      rv('<h2>Cómo se construyó este mapa</h2><p>Cada afirmación indica si es <b>explícita</b> o una <b>inferencia de LOGOS</b>, y la reconstrucción solo se usó después de que fue confirmada. Así puedes revisar, repetir y discutir cada paso.</p>', 1) +
      rv('<dl><dt>Protocolo</dt><dd>' + esc(d.protocolVersion || 'no informado') + '</dd>' +
        (d.sessionId ? '<dt>Sesión</dt><dd>' + esc(d.sessionId) + '</dd>' : '') +
        '<dt>Última fase completada</dt><dd>' + esc(d.lastCompletedPhase || 'no informada') + '</dd>' +
        '<dt>Prueba de Reconstrucción</dt><dd>A: ' + (stOf(ses, 'a') === 'CONFIRMED' ? 'confirmada' : 'pendiente') + ' · iteración ' + itA + '<br>B: ' + (stOf(ses, 'b') === 'CONFIRMED' ? 'confirmada' : 'pendiente') + ' · iteración ' + itB + '</dd>' +
        '<dt>Afirmaciones de A</dt><dd>' + esc(cnt('a')) + '</dd><dt>Afirmaciones de B</dt><dd>' + esc(cnt('b')) + '</dd>' +
        '<dt>Huella del texto A</dt><dd data-huella="a">calculando…</dd><dt>Huella del texto B</dt><dd data-huella="b">calculando…</dd>' +
        '<dt>Fecha</dt><dd>' + esc(new Date().toLocaleString('es-CL')) + '</dd>' + crit + '</dl>', 2) +
      rv('<p class="lr-muted" style="margin-top:14px">La huella (SHA-256) identifica el texto exacto enviado' + ((itA > 1 || itB > 1) ? ', incluidas tus aclaraciones' : '') + ': si cambias una coma, cambia.' +
        (mapeado ? ' Esta respuesta llegó en un formato anterior del motor, por eso algunos datos de trazabilidad (por ejemplo, en qué afirmaciones se apoya cada desacuerdo) no están disponibles.' : '') + '</p>', 3) + '</article>';
  }

  function cardCierre(ctx) {
    var saved = lsGet('ld-lr-turno:' + ctx.key) || '';
    return '<article class="lr-card" data-key="cierre" data-label="Tu turno">' +
      rv('<p class="lr-kicker">Tu turno</p><h2>¿Qué cambió en tu comprensión?</h2>', 0) +
      rv('<p>LOGOS te entregó un mapa. Comprender el desacuerdo no significa dejar de estar en desacuerdo.</p><div class="lr-ask"><small>Pregunta final</small>Antes de ver el mapa, ¿en qué creías que estaban en desacuerdo? ¿Sigue siendo así?</div>', 1) +
      rv('<textarea id="lrTurno" aria-label="Tu reflexión" placeholder="Escribe aquí tus ideas (queda solo en tu navegador)">' + esc(saved) + '</textarea><div class="lr-hint" style="text-align:left;margin-top:6px">Esto no se envía a ningún servidor.</div>', 2) +
      rv('<div class="lr-act"><button type="button" class="lr-btn pri" data-act="rey">Conversar con el Rey Filósofo sobre esto</button>' +
        '<button type="button" class="lr-btn" data-act="otra">Comparar otras posiciones</button></div>', 3) +
      rv('<details><summary>Enviar un comentario sobre LOGOS</summary><div class="lr-in"><textarea id="lrFb" aria-label="Comentario" placeholder="¿Qué te gustó, qué no, qué mejorarías?"></textarea>' +
        '<div class="lr-act"><button type="button" class="lr-btn" data-act="fb">Enviar comentario</button></div><p class="lr-note" id="lrFbMsg" aria-live="polite"></p></div></details>', 4) + '</article>';
  }

  /* ---------- ensamblado ---------- */
  function build(ctx) {
    var cards = [cardApertura(), cardRec('a', ctx), cardRec('b', ctx)];
    if (!ctx.open) cards.push(cardPuerta(ctx));
    else {
      var ds = arr(ctx.data.disagreements).filter(Boolean);
      cards = cards.concat([cardComprension(ctx), cardAcuerdos(ctx)]);
      if (ds.length) cards = cards.concat([cardDesResumen(ctx, ds)], ds.map(function (d, i) { return cardDesacuerdo(d, i, ds.length); }));
      else cards.push('<article class="lr-card" data-key="desacuerdos" data-label="Diferencias">' + rv('<span class="lr-tag l1">Fase 3 · Acuerdos y diferencias</span><h2>LOGOS no identificó desacuerdos explícitos</h2><p class="lr-muted">Puede significar que las posiciones son compatibles, o que el material no alcanza para ver la diferencia.</p>', 0) + '</article>');
      cards = cards.concat([cardConvergencias(ctx)], cardSintesis(ctx), [cardAbiertas(ctx), cardTraza(ctx), cardCierre(ctx)]);
    }
    cards = cards.filter(Boolean);
    var mode = lsGet('ld-lr-mode') === 'all' ? 'all' : 'step';
    return '<div class="lr" data-mode="' + mode + '">' +
      '<div class="lr-top"><div class="lr-dots" role="tablist" aria-label="Pasos del mapa"></div><span class="lr-count" aria-live="polite"></span>' +
      '<div class="lr-mode" role="group" aria-label="Modo de lectura"><button type="button" data-mode="step">Paso a paso</button><button type="button" data-mode="all">Ver todo</button></div></div>' +
      '<div class="lr-deck">' + cards.join('') + '</div>' +
      '<div class="lr-nav"><button type="button" class="lr-btn" data-nav="-1">← Atrás</button><button type="button" class="lr-btn pri" data-nav="1">Siguiente →</button></div>' +
      '<div class="lr-hint">Puedes usar las flechas del teclado o deslizar.</div></div>';
  }

  var failed = false;
  function render(out, ctx, startKey) {
    var old = out.querySelector('.lr'); if (old) old.remove();
    var holder = document.createElement('div'); holder.innerHTML = build(ctx);
    var root = holder.firstChild; out.appendChild(root);
    wire(root, out, ctx, startKey);
  }

  function mount(out, ses) {
    var ctx = { ses: ses, data: ses.data || {}, key: hash32((ses.posicionA_original || '') + '\u0001' + (ses.posicionB_original || '')) };
    var both = stOf(ses, 'a') === 'CONFIRMED' && stOf(ses, 'b') === 'CONFIRMED';
    if (!both) ses.lrUnlocked = false;
    ctx.open = !!(ses.lrUnlocked && both);
    [].forEach.call(out.children, function (c) { c.style.display = 'none'; c.setAttribute('data-lr-legacy', '1'); });
    var jump = ses.lrJump || null; ses.lrJump = null;
    render(out, ctx, jump);
  }

  function fallback(out) {
    failed = true;
    var r = out.querySelector('.lr'); if (r) r.remove();
    [].forEach.call(out.querySelectorAll('[data-lr-legacy]'), function (c) { c.style.display = ''; });
  }

  function check() {
    if (failed) return;
    var out = document.getElementById('logos-output'); if (!out) return;
    if (out.querySelector('.lr')) return;
    if (!out.querySelector('#logos-validacion-section')) return;
    var ses = window.LOGOS._sesionComparar; if (!ses || !ses.data) return;
    try { mount(out, ses); } catch (e) { console.error('LOGOS recorrido: se usa la vista anterior.', e); fallback(out); }
  }

  /* ---------- comportamiento ---------- */
  function legacyBtn(sel) { return document.querySelector('#logos-output [data-lr-legacy] ' + sel) || document.querySelector(sel); }

  function wire(root, out, ctx, startKey) {
    var ses = ctx.ses;
    var cards = [].slice.call(root.querySelectorAll('.lr-card'));
    var dotsBox = root.querySelector('.lr-dots'), count = root.querySelector('.lr-count');
    var prev = root.querySelector('[data-nav="-1"]'), next = root.querySelector('[data-nav="1"]');
    var cur = 0, busy = {};
    cards.forEach(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'lr-dot'; b.setAttribute('aria-label', 'Ir a: ' + (c.dataset.label || i + 1));
      b.addEventListener('click', function () { go(i); }); dotsBox.appendChild(b);
    });
    var dots = [].slice.call(dotsBox.children);
    function bars(card) { [].forEach.call(card.querySelectorAll('.lr-bar i'), function (b) { b.style.width = '0'; requestAnimationFrame(function () { requestAnimationFrame(function () { b.style.width = (b.dataset.w || 0) + '%'; }); }); }); }
    function go(i, scroll) {
      cur = Math.max(0, Math.min(cards.length - 1, i));
      cards.forEach(function (c, j) { c.classList.toggle('on', j === cur); });
      dots.forEach(function (d, j) { d.classList.toggle('on', j === cur); d.classList.toggle('done', j < cur); d.setAttribute('aria-current', j === cur ? 'step' : 'false'); });
      count.textContent = (cur + 1) + ' de ' + cards.length;
      prev.disabled = cur === 0; next.disabled = cur === cards.length - 1;
      next.textContent = cards[cur + 1] && cards[cur + 1].dataset.key === 'cierre' ? 'Tu turno →' : 'Siguiente →';
      bars(cards[cur]);
      if (scroll !== false) { try { root.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); } catch (e) {} }
    }
    function setMode(m) {
      root.dataset.mode = m; lsSet('ld-lr-mode', m);
      [].forEach.call(root.querySelectorAll('.lr-mode button'), function (b) { b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'); });
      if (m === 'all') cards.forEach(bars); else go(cur, false);
    }
    function target(k) { for (var i = 0; i < cards.length; i++) if (cards[i].dataset.key === k) return i; return -1; }
    function refresh(lado) {
      var v = root.querySelector('#lr-val-' + lado); if (v) {
        var keepTxt = (root.querySelector('#lr-corr-' + lado) || {}).value || '';
        v.innerHTML = valHtml(lado, ses, { busy: !!busy[lado] });
        var t = root.querySelector('#lr-corr-' + lado); if (t && keepTxt) t.value = keepTxt;
      }
      var g = root.querySelector('#lr-gate'); if (g) g.innerHTML = gateHtml(ctx);
    }

    root.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      var m = t.closest('[data-mode]'); if (m && m.closest('.lr-mode')) return setMode(m.dataset.mode);
      var n = t.closest('[data-nav]'); if (n) return go(cur + Number(n.dataset.nav));
      var g = t.closest('[data-goto]'); if (g) { var i = target(g.dataset.goto); if (i >= 0) { if (root.dataset.mode === 'all') cards[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); else go(i); } return; }
      var a = t.closest('[data-act]'); if (!a || a.disabled) return;
      var k = a.dataset.act, lado = a.dataset.lado;
      if (k === 'confirm') {
        var lb = legacyBtn('.logos-valid-btn[data-lado="' + lado + '"][data-valor="confirmada"]');
        if (lb) lb.click(); else { ses.reconstructionValidation[lado].status = 'CONFIRMED'; ses.reconstructionValidation[lado].correction = null; }
        refresh(lado);
      } else if (k === 'reject') {
        var lr = legacyBtn('.logos-valid-btn[data-lado="' + lado + '"][data-valor="rechazada"]');
        if (lr) lr.click(); else ses.reconstructionValidation[lado].status = 'REJECTED';
        if (ctx.open) { ses.lrUnlocked = false; ctx.open = false; render(out, ctx, 'rec' + lado); return; }
        refresh(lado);
        var ta = root.querySelector('#lr-corr-' + lado); if (ta) ta.focus();
      } else if (k === 'resend') {
        var ta2 = root.querySelector('#lr-corr-' + lado), nota = ta2 ? ta2.value.trim() : '';
        var msg = root.querySelector('[data-msg="' + lado + '"]');
        if (!nota) { if (msg) { msg.textContent = 'Escribe qué está mal antes de corregir.'; msg.className = 'lr-note warn'; } return; }
        var lta = legacyBtn('#logos-valid-' + lado + '-nota textarea'), lrs = legacyBtn('.logos-resend-btn[data-lado="' + lado + '"]');
        var lrj = legacyBtn('.logos-valid-btn[data-lado="' + lado + '"][data-valor="rechazada"]');
        if (!lta || !lrs) { if (msg) { msg.textContent = 'No se pudo enviar la corrección desde esta vista. Recarga la página e inténtalo de nuevo.'; msg.className = 'lr-note warn'; } return; }
        if (lrj) lrj.click();
        lta.value = nota; ses.lrJump = 'rec' + lado; busy[lado] = true; refresh(lado);
        lrs.click();
      } else if (k === 'open') {
        var cb = legacyBtn('#logos-continuar-btn');
        try { if (cb && !cb.disabled) cb.click(); } catch (er) { console.warn('LOGOS recorrido: la vista anterior no pudo abrirse.', er); }
        ses.lrUnlocked = true; ctx.open = true;
        render(out, ctx, 'comprension');
      } else if (k === 'rey') { try { window.LOGOS.openReyFilosofo(); } catch (er) { console.error(er); }
      } else if (k === 'otra') { window.LOGOS.navigate('comparar');
      } else if (k === 'fb') {
        var fb = root.querySelector('#lrFb'), fm = root.querySelector('#lrFbMsg'), txt = fb ? fb.value.trim() : '';
        if (!txt) { fm.textContent = 'Escribe algo antes de enviar.'; fm.className = 'lr-note warn'; return; }
        a.disabled = true; fm.textContent = 'Enviando…'; fm.className = 'lr-note';
        fetch('/api/logos/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          comentario: txt,
          reconstructionValidation: { a: { status: stOf(ses, 'a'), iteration: ses.reconstructionValidation.a.iteration }, b: { status: stOf(ses, 'b'), iteration: ses.reconstructionValidation.b.iteration } },
          sessionId: ctx.data.sessionId || null, timestamp: new Date().toISOString() }) })
          .then(function (r) { if (!r.ok) throw new Error('El servidor respondió ' + r.status); fm.textContent = '¡Gracias! Tu comentario fue enviado.'; fm.className = 'lr-note ok'; fb.value = ''; })
          .catch(function () { fm.textContent = 'No se pudo enviar. Inténtalo de nuevo más tarde.'; fm.className = 'lr-note warn'; })
          .then(function () { a.disabled = false; });
      }
    });
    root.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('mark[data-goto]')) { e.preventDefault(); e.target.click(); }
    });
    document.addEventListener('keydown', function onKey(e) {
      if (!document.body.contains(root)) return document.removeEventListener('keydown', onKey);
      if (root.dataset.mode !== 'step' || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1);
    });
    var x0 = null; root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (x0 === null || root.dataset.mode !== 'step') return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (/TEXTAREA|INPUT/.test((e.target || {}).tagName || '')) return;
      if (Math.abs(dx) > 60) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    var tu = root.querySelector('#lrTurno'); if (tu) tu.addEventListener('input', function () { lsSet('ld-lr-turno:' + ctx.key, tu.value); });

    ['a', 'b'].forEach(function (l) {
      var el = root.querySelector('[data-huella="' + l + '"]'); if (!el) return;
      var txt = l === 'a' ? (ses.posicionA_original || '') : (ses.posicionB_original || '');
      try {
        if (window.crypto && crypto.subtle && txt) crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (buf) {
          var hex = [].map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
          el.textContent = hex.slice(0, 16) + '… (' + txt.length + ' caracteres)';
        }); else el.textContent = 'no disponible en este navegador';
      } catch (e) { el.textContent = 'no disponible en este navegador'; }
    });
    var start = startKey ? target(startKey) : -1;
    cur = start >= 0 ? start : 0;
    setMode(root.dataset.mode);
    go(cur, true);
  }

  /* ---------- enganche: observa el contenedor de resultados ---------- */
  function start() {
    var host = document.getElementById('viewContent') || document.body;
    new MutationObserver(function () { setTimeout(check, 0); }).observe(host, { childList: true, subtree: true });
    check();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
'''


def prefijar(css):
    """Antepone '#viewContent ' a cada selector (fuera de @keyframes) para que estas reglas
    ganen a las reglas globales de los modulos sin depender de !important en todo."""
    out, i, n = [], 0, len(css)
    def bloque(texto):
        res, k = [], 0
        while k < len(texto):
            if texto[k:k+2] == "/*":
                e = texto.index("*/", k) + 2
                res.append(texto[k:e]); k = e; continue
            if texto[k].isspace():
                res.append(texto[k]); k += 1; continue
            b = texto.index("{", k)
            sel = texto[k:b]
            depth, e = 1, b + 1
            while depth:
                if texto[e] == "{": depth += 1
                elif texto[e] == "}": depth -= 1
                e += 1
            cuerpo = texto[b+1:e-1]
            if sel.strip().startswith("@media"):
                res.append(sel + "{" + bloque(cuerpo) + "}")
            elif sel.strip().startswith("@"):
                res.append(sel + "{" + cuerpo + "}")
            else:
                res.append(",".join("#viewContent " + x.strip() for x in sel.split(",")) + "{" + cuerpo + "}")
            k = e
        return "".join(res)
    return bloque(css)


def manifiesto():
    try:
        return json.load(open(os.path.join(BK, "ultimo.json")))
    except Exception:
        return {}


def instalar():
    stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    man, hecho = manifiesto(), []
    for base in [b for b in (".", "public") if os.path.isfile(os.path.join(b, "pages", "logos.html"))]:
        etq = "principal" if base == "." else base
        page = os.path.join(base, "pages", "logos.html")
        html = open(page, encoding="utf-8").read()
        if not re.search(r'<script[^>]*src="[^"]*logos\.js[^"]*"[^>]*></script>', html):
            print(f"- {etq}: SALTADO (no encuentro el script logos.js en logos.html)")
            continue
        if "logos-recorrido.js" not in html and etq not in man:
            os.makedirs(os.path.join(BK, stamp, etq), exist_ok=True)
            shutil.copy2(page, os.path.join(BK, stamp, etq, "logos.html"))
            man[etq] = os.path.join(BK, stamp, etq, "logos.html")
        html = re.sub(r'\s*<link[^>]*logos-recorrido\.css[^>]*>', "", html)
        html = re.sub(r'\s*<script[^>]*logos-recorrido\.js[^>]*></script>', "", html)
        html = html.replace("</head>", f'  <link rel="stylesheet" href="/{CSS_REL}?v={stamp}">\n</head>', 1)
        html = re.sub(r'(<script[^>]*src="[^"]*logos\.js[^"]*"[^>]*></script>)',
                      lambda m: m.group(1) + f'\n<script src="/{JS_REL}?v={stamp}"></script>', html, count=1)
        open(page, "w", encoding="utf-8").write(html)
        for rel, txt in ((CSS_REL, prefijar(CSS)), (JS_REL, JS)):
            os.makedirs(os.path.dirname(os.path.join(base, rel)), exist_ok=True)
            open(os.path.join(base, rel), "w", encoding="utf-8").write(txt)
        hecho.append(etq)
    if not hecho:
        sys.exit("No se instalo nada: ejecuta dentro de ~/logodemocracy_tech.")
    os.makedirs(BK, exist_ok=True)
    json.dump(man, open(os.path.join(BK, "ultimo.json"), "w"))
    print("Listo. Recorrido de resultados de LOGOS instalado en:", ", ".join(hecho))
    print("Para deshacer: python3 instalar_logos_recorrido.py --undo")
    print("No se hizo commit, push ni deploy.")


def deshacer():
    man = manifiesto()
    if not man:
        sys.exit("No hay instalacion previa que deshacer.")
    for etq, orig in man.items():
        base = "." if etq == "principal" else etq
        if os.path.isfile(orig):
            shutil.copy2(orig, os.path.join(base, "pages", "logos.html"))
        for rel in (CSS_REL, JS_REL):
            try:
                os.remove(os.path.join(base, rel))
            except OSError:
                pass
    os.remove(os.path.join(BK, "ultimo.json"))
    print("Deshecho: logos.html original restaurado.")


if __name__ == "__main__":
    deshacer() if "--undo" in sys.argv else instalar()
