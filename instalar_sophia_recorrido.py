#!/usr/bin/env python3
"""
instalar_sophia_recorrido.py - Nueva presentacion del resultado de SOPHIA: un RECORRIDO
paso a paso, una idea por pantalla ("pildoras"), con animaciones suaves.

Principios (de la Academia):
  - SOPHIA no califica: entrega un mapa de atencion. No se muestran puntajes ni notas.
  - La trazabilidad se conserva COMPLETA y las dos capas siguen separadas:
      Capa 1 = motor determinista (que regla se activo, donde, con que fragmento)
      Capa 2 = lectura contextual con IA (aporta contexto, NO cambia el conteo)
  - El objetivo es que la persona examine su propio razonamiento: cada punto trae una
    pregunta guia y un espacio "tu turno" (queda solo en su navegador).

Que hace:
  - Agrega assets/js/sophia-recorrido.js y assets/css/sophia-recorrido.css
  - Enlaza ambos en pages/sophia.html (en la carpeta principal y en public/)
  - Reemplaza SOPHIA._renderEvaluation; el original queda como respaldo automatico si algo falla.
  - Todo texto que viene del servidor/IA se escapa (el render anterior no lo hacia).

Uso (desde ~/logodemocracy_tech):
  python3 instalar_sophia_recorrido.py          instala
  python3 instalar_sophia_recorrido.py --undo   deshace
No hace commit, push ni deploy.
"""
import datetime, json, os, re, shutil, sys

BK = ".backup_sophia_recorrido"
CSS_REL = "assets/css/sophia-recorrido.css"
JS_REL = "assets/js/sophia-recorrido.js"

CSS = r'''/* SOPHIA - recorrido de resultado (pildoras). Usa los temas si existen. */
.sr { --sr-bg: var(--ld-bg, #0d1117); --sr-card: var(--ld-card, #161b22); --sr-surface: var(--ld-surface, #11161d);
  --sr-text: var(--ld-text, #e6edf3); --sr-muted: var(--ld-muted, #8b949e); --sr-border: var(--ld-border, #30363d);
  --sr-accent: var(--ld-accent, #3fb950); --sr-on: var(--ld-on-accent, #0d1117);
  --sr-soft: var(--ld-accent-soft, rgba(63,185,80,.15)); --sr-soft-text: var(--ld-accent-soft-text, #3fb950);
  --sr-warn: #d4a72c; max-width: 760px; margin: 0 auto; color: var(--sr-text); font-family: Inter, system-ui, sans-serif; scroll-margin-top: calc(var(--md-head, 60px) + 12px); }
.sr * { box-sizing: border-box; }
.sr-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.sr-dots { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.sr-dot { width: 10px !important; height: 10px !important; min-height: 0 !important; border-radius: 50% !important; border: 0 !important; padding: 0 !important; background: var(--sr-border) !important; background-image: none !important; cursor: pointer; transition: transform .2s, background .2s; position: relative; }
.sr-dot::after { content: ""; position: absolute; inset: -17px -4px; }
.sr-dot.done { background: var(--sr-muted) !important; }
.sr-dot.on { background: var(--sr-accent) !important; transform: scale(1.5); }
.sr-count { font-size: 13px; color: var(--sr-muted); margin-left: 8px; }
.sr-mode { display: inline-flex; border: 1px solid var(--sr-border); border-radius: 8px; overflow: hidden; }
.sr-mode button { min-height: 44px !important; padding: 0 14px !important; border: 0 !important; border-radius: 0 !important; background: transparent !important; background-image: none !important; color: var(--sr-muted) !important; font: 500 13px Inter, system-ui, sans-serif !important; cursor: pointer; }
.sr-mode button[aria-pressed="true"] { background: var(--sr-soft) !important; color: var(--sr-soft-text) !important; font-weight: 600 !important; }

.sr-deck { position: relative; }
.sr-card { background: var(--sr-card); border: 1px solid var(--sr-border); border-radius: 16px; padding: 28px 24px; margin-bottom: 16px; }
.sr[data-mode="step"] .sr-card { display: none; min-height: 320px; }
.sr[data-mode="step"] .sr-card.on { display: block; animation: sr-in .45s cubic-bezier(.2,.7,.2,1) both; }
.sr[data-mode="all"] .sr-card { animation: none; }
.sr-kicker { font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--sr-accent); margin: 0 0 10px; }
.sr h2 { font: 600 clamp(24px, 4.5vw, 32px)/1.2 Fraunces, Georgia, serif; margin: 0 0 14px; color: var(--sr-text); }
.sr h3 { font: 600 16px/1.3 Inter, system-ui, sans-serif !important; margin: 22px 0 8px; color: var(--sr-text); }
.sr p { font-size: 17px; line-height: 1.65; margin: 0 0 14px; color: var(--sr-text); }
.sr .sr-muted { color: var(--sr-muted); font-size: 15px; }
.sr-big { font: 600 64px/1 Fraunces, Georgia, serif; color: var(--sr-accent); margin: 6px 0 4px; }
.sr-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
.sr-chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: var(--sr-surface); border: 1px solid var(--sr-border); font-size: 14px; color: var(--sr-text); }
.sr-chip b { font-weight: 600; }
.sr-layers { display: grid; gap: 10px; margin: 18px 0 4px; }
@media (min-width: 640px) { .sr-layers { grid-template-columns: 1fr 1fr; } }
.sr-layer { border: 1px solid var(--sr-border); border-radius: 12px; padding: 12px 14px; background: var(--sr-surface); }
.sr-layer b { display: block; font-size: 13px; margin-bottom: 4px; }
.sr-layer span { font-size: 14px; color: var(--sr-muted); line-height: 1.5; }
.sr-l1 { border-left: 3px solid var(--sr-accent); } .sr-l2 { border-left: 3px solid var(--sr-warn); }
.sr-tag { display: inline-block; font-size: 12px; font-weight: 600; padding: 3px 9px; border-radius: 999px; margin-bottom: 10px; }
.sr-tag.l1 { background: var(--sr-soft); color: var(--sr-soft-text); }
.sr-tag.l2 { background: rgba(212,167,44,.15); color: var(--sr-warn); }

.sr-text { background: var(--sr-surface); border: 1px solid var(--sr-border); border-radius: 12px; padding: 16px; font-size: 16px; line-height: 1.8; max-height: 420px; overflow: auto; white-space: pre-wrap; word-break: break-word; }
.sr-text mark { background: var(--sr-soft); color: inherit !important; border-bottom: 2px solid var(--sr-accent); border-radius: 3px; padding: 1px 2px; cursor: pointer; }
.sr-text mark:hover, .sr-text mark:focus-visible { background: var(--sr-accent); color: var(--sr-on); outline: none; }

.sr-dims { display: grid; gap: 10px; margin-top: 8px; }
.sr-dim { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; align-items: center; width: 100%; text-align: left; border: 1px solid var(--sr-border); background: var(--sr-surface); border-radius: 12px; padding: 12px 14px; color: var(--sr-text); font: inherit; cursor: default; }
button.sr-dim { cursor: pointer; min-height: 0 !important; background: var(--sr-surface) !important; background-image: none !important; color: var(--sr-text) !important; border: 1px solid var(--sr-border) !important; padding: 12px 14px !important; font: inherit !important; text-align: left !important; } button.sr-dim:hover { border-color: var(--sr-accent) !important; }
.sr-dim .n { font-weight: 600; font-size: 15px; } .sr-dim .c { font-size: 13px; color: var(--sr-muted); white-space: nowrap; }
.sr-dim .d { grid-column: 1 / -1; font-size: 13px; color: var(--sr-muted); line-height: 1.45; }
.sr-bar { grid-column: 1 / -1; height: 6px; border-radius: 3px; background: var(--sr-border); overflow: hidden; }
.sr-bar i { display: block; height: 100%; width: 0; background: var(--sr-accent); border-radius: 3px; transition: width .9s cubic-bezier(.2,.7,.2,1) .25s; }
.sr-bar i.warn { background: var(--sr-warn); }

.sr-quote { margin: 12px 0; padding: 14px 16px; border-left: 3px solid var(--sr-accent); background: var(--sr-surface); border-radius: 0 12px 12px 0; font-size: 17px; line-height: 1.6; font-style: italic; }
.sr-ask { margin: 16px 0; padding: 14px 16px; border-radius: 12px; background: var(--sr-soft); color: var(--sr-soft-text); font-size: 17px; line-height: 1.55; font-weight: 500; }
.sr-ask small { display: block; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; margin-bottom: 4px; opacity: .85; }
.sr details { border: 1px solid var(--sr-border); border-radius: 12px; background: var(--sr-surface); margin-top: 12px; }
.sr summary { min-height: 44px; display: flex; align-items: center; padding: 0 14px; cursor: pointer; font-size: 15px; font-weight: 500; color: var(--sr-text); list-style: none; }
.sr summary::-webkit-details-marker { display: none; }
.sr summary::after { content: "+"; margin-left: auto; color: var(--sr-muted); font-size: 18px; }
.sr details[open] > summary::after { content: "\2212"; }
.sr .sr-in { padding: 4px 14px 14px; font-size: 15px; line-height: 1.6; }
.sr dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; font-size: 14px; }
.sr dt { color: var(--sr-muted); } .sr dd { margin: 0; word-break: break-word; }
.sr .sr-atom { border: 0 !important; background: transparent !important; padding: 0 !important; color: var(--sr-accent) !important; font: 600 13px ui-monospace, Menlo, monospace !important; text-decoration: underline dotted; cursor: pointer; min-height: 32px !important; }
.sr ul { margin: 6px 0 12px; padding-left: 20px; } .sr li { font-size: 15px; line-height: 1.6; margin-bottom: 4px; }
.sr-route { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0; }
.sr-step { padding: 8px 14px; border-radius: 999px; border: 1px solid var(--sr-border); background: var(--sr-surface); font-size: 14px; }
.sr-step.gap { border-color: var(--sr-warn); color: var(--sr-warn); border-style: dashed; }
.sr-arrow { color: var(--sr-muted); }
.sr textarea { width: 100%; min-height: 96px; padding: 12px; border-radius: 10px; border: 1px solid var(--sr-border); background: var(--sr-bg); color: var(--sr-text); font: 16px/1.5 Inter, system-ui, sans-serif; resize: vertical; }
.sr textarea:focus { outline: 2px solid var(--sr-accent); outline-offset: 1px; }
.sr-act { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
.sr-btn { min-height: 44px !important; padding: 0 18px !important; border-radius: 8px !important; border: 1px solid var(--sr-border) !important; background: var(--sr-card) !important; background-image: none !important; color: var(--sr-text) !important; font: 600 15px Inter, system-ui, sans-serif !important; cursor: pointer; }
.sr-btn.pri { background: var(--sr-accent) !important; color: var(--sr-on) !important; border-color: var(--sr-accent) !important; }
.sr-btn:hover { filter: brightness(1.06); } .sr-btn:disabled { opacity: .4; cursor: default; }
.sr-nav { display: flex; justify-content: space-between; gap: 12px; margin: 4px 0 20px; }
.sr[data-mode="all"] .sr-nav, .sr[data-mode="all"] .sr-dots, .sr[data-mode="all"] .sr-count { display: none; }
.sr :focus-visible { outline: 2px solid var(--sr-accent); outline-offset: 2px; }
.sr-hint { text-align: center; font-size: 12px; color: var(--sr-muted); margin-top: -8px; }

.sr-rv { opacity: 0; transform: translateY(10px); }
.sr-card.on .sr-rv, .sr[data-mode="all"] .sr-rv { animation: sr-in .5s cubic-bezier(.2,.7,.2,1) both; animation-delay: calc(var(--i, 0) * 110ms + 120ms); }
@keyframes sr-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .sr-rv { opacity: 1; transform: none; }
  .sr-card.on, .sr-card.on .sr-rv, .sr[data-mode="all"] .sr-rv { animation: none !important; }
  .sr-bar i { transition: none; }
}
@media (max-width: 640px) { .sr { padding-bottom: 76px; } .sr-card { padding: 22px 16px; border-radius: 14px; } .sr-big { font-size: 52px; } .sr-top { gap: 8px; } }
'''

JS = r'''/* SOPHIA - recorrido de resultado (pildoras). Reemplaza SOPHIA._renderEvaluation. */
(function () {
  'use strict';
  if (typeof SOPHIA === 'undefined' || typeof SOPHIA._renderEvaluation !== 'function') return;
  var legacy = SOPHIA._renderEvaluation;
  SOPHIA._renderEvaluationLegacy = legacy;

  var PREGUNTA = {
    '1.1': '¿Hay afirmaciones que se contradicen entre sí sin resolverse?',
    '1.2': '¿El hilo de las ideas se mantiene, o el sentido de los términos cambia en el camino?',
    '1.3': '¿De verdad solo hay dos opciones, o se están dejando otras fuera?',
    '1.4': '¿Las premisas están respaldadas, o se dan por sentadas?',
    '2.1': '¿La conclusión se sigue de lo que se dijo antes, o hay un salto?',
    '2.2': '¿Se muestra una causa, o solo dos cosas que ocurren juntas?',
    '2.3': '¿La conclusión es más amplia que los casos que la sostienen?',
    '2.4': '¿La conclusión ya estaba supuesta en las premisas?',
    '3.1': '¿Se puede saber de dónde sale esta evidencia?',
    '3.2': '¿La seguridad con que se afirma es proporcional a lo que se sabe?',
    '3.3': '¿Qué parte es un hecho y qué parte es una valoración?',
    '3.4': '¿Falta contexto que cambiaría cómo se lee esto?',
    '4.1': '¿La postura contraria se presenta en su mejor versión?',
    '4.2': '¿La emoción acompaña las razones o las reemplaza?',
    '4.3': '¿Se discute la idea o a la persona?',
    '4.4': '¿Las palabras clave tienen un significado claro?',
    '5.1': '¿Esto ayuda a responder la pregunta que se discute?',
    '5.2': '¿Se propone algo que otros puedan usar para avanzar?',
    '5.3': '¿Se aplicaría el mismo criterio si el caso fuera el contrario?',
    '5.4': '¿Podría mostrarse que esto está equivocado? ¿Cómo?'
  };
  var FASES = ['fase1', 'fase2', 'fase3', 'fase4', 'fase5'];
  var NATURALEZA = { SC: 'Científica', INF: 'Informativa', ARG: 'Argumentativa', POL: 'Política deliberativa', NORM: 'Normativa o propositiva' };
  var RIESGO_TXT = { 'Normal': 'Normal', 'Atención': 'Con atención', 'Alta Fragilidad': 'Alta fragilidad', 'Riesgo Extremo': 'Riesgo extremo' };

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : null; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function critId(c) { var m = /^(\d\.\d)/.exec(String(c || '')); return m ? m[1] : null; }
  function critNombre(c) {
    var id = critId(c);
    if (typeof CRITERIO_NOMBRE !== 'undefined' && id && CRITERIO_NOMBRE[id]) return CRITERIO_NOMBRE[id];
    return String(c || 'Criterio').replace(/^\d\.\d\s*-\s*/, '');
  }
  function faseNombre(f) { return f && f.nombre ? f.nombre : ((typeof FASE_NOMBRE !== 'undefined' && FASE_NOMBRE[f && f.id]) || 'Dimensión'); }
  function plural(n, s, p) { return n === 1 ? s : p; }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function glosarioDe(id) {
    try { return (typeof getSophiaGlosario === 'function' ? getSophiaGlosario() : []).find(function (a) { return a.id === id; }) || null; }
    catch (e) { return null; }
  }
  function hash32(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function pick(o, keys) {
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (o && o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k];
      if (o && o.revision_semantica && o.revision_semantica[k]) return o.revision_semantica[k];
    }
    return null;
  }
  function rv(html, i) { return '<div class="sr-rv" style="--i:' + i + '">' + html + '</div>'; }

  /* ---------- modelo de datos ---------- */
  function buildPoints(data) {
    var ev = arr(data.evidencias).slice();
    var used = {};
    var pts = [];
    arr(data.fases).forEach(function (f) {
      arr(f.infracciones).forEach(function (inf) {
        var at = inf.constructo || (inf.atomos_activados && inf.atomos_activados[0] && inf.atomos_activados[0].atomo) || null;
        var idx = -1;
        for (var i = 0; i < ev.length; i++) { if (!used[i] && ev[i] && ev[i].atomo === at && (!ev[i].criterio || ev[i].criterio === critId(inf.criterio))) { idx = i; break; } }
        if (idx === -1) for (var j = 0; j < ev.length; j++) { if (!used[j] && ev[j] && ev[j].atomo === at) { idx = j; break; } }
        if (idx >= 0) used[idx] = true;
        pts.push({ fase: f, inf: inf, atomo: at, crit: critId(inf.criterio), evid: idx >= 0 ? ev[idx] : null,
          mitigado: !!(inf.mitigado_parcialmente || inf.mitigado), n: pts.length });
      });
    });
    return pts;
  }
  function semanticFor(data, atomo) {
    return arr(data.semantic_review).filter(function (it) {
      return it && typeof it === 'object' && atomo && (pick(it, ['atomo', 'atom', 'ATOMO_CAUSALIDAD']) === atomo);
    });
  }
  function resaltar(texto, pts) {
    var ranges = [];
    pts.forEach(function (p) {
      var frag = p.evid && p.evid.fragmento ? String(p.evid.fragmento) : '';
      if (!frag) return;
      var i = texto.indexOf(frag);
      if (i < 0) i = texto.toLowerCase().indexOf(frag.toLowerCase());
      if (i >= 0) ranges.push({ a: i, b: i + frag.length, n: p.n });
    });
    ranges.sort(function (x, y) { return x.a - y.a; });
    var out = '', pos = 0;
    ranges.forEach(function (r) {
      if (r.a < pos) return;
      out += esc(texto.slice(pos, r.a)) + '<mark tabindex="0" role="button" data-goto="p' + r.n + '" title="Ver este punto">' + esc(texto.slice(r.a, r.b)) + '</mark>';
      pos = r.b;
    });
    return { html: out + esc(texto.slice(pos)), marcados: ranges.length };
  }

  /* ---------- píldoras ---------- */
  function cardApertura(data, pts, texto) {
    var n = pts.length;
    var words = texto ? texto.trim().split(/\s+/).filter(Boolean).length : 0;
    var nat = data.naturaleza_documental ? (NATURALEZA[data.naturaleza_documental] || data.naturaleza_documental) + (data.hibrido ? ' (híbrido)' : '') : null;
    var cautela = data.naturaleza_documental && (data.confianza_clasificacion || 0) < 0.5
      ? '<p class="sr-muted">SOPHIA no pudo establecer con suficiente confianza qué tipo de texto es; interprétalo con cautela.</p>' : '';
    var riesgo = data.riesgo ? RIESGO_TXT[data.riesgo] || data.riesgo : null;
    var head = n === 0 ? 'No identifiqué puntos de atención' : (n === 1 ? 'Hay un punto que vale la pena examinar' : 'Hay ' + n + ' puntos que valen la pena examinar');
    return '<article class="sr-card" data-key="apertura" data-label="Inicio">' +
      rv('<p class="sr-kicker">Lo que SOPHIA vio en tu texto</p>', 0) +
      rv('<div class="sr-big" data-count="' + n + '">' + n + '</div>', 1) +
      rv('<h2>' + esc(head) + '</h2>', 2) +
      rv('<p>No es una nota ni un veredicto. Es un <b>mapa de atención</b>: te muestra dónde mirar, y la decisión de qué pensar después es tuya.' + (n === 0 ? ' Que no haya puntos no significa que el razonamiento sea correcto; solo que, según las reglas del protocolo, nada se activó.' : '') + '</p>', 3) +
      rv('<div class="sr-chips">' + (nat ? '<span class="sr-chip">Tipo de texto: <b>' + esc(nat) + '</b></span>' : '') +
        (words ? '<span class="sr-chip"><b>' + words + '</b> palabras</span>' : '') +
        (riesgo ? '<span class="sr-chip">Fragilidad del razonamiento: <b>' + esc(riesgo) + '</b></span>' : '') + '</div>' + cautela, 4) +
      rv('<div class="sr-layers"><div class="sr-layer sr-l1"><b>Capa 1 · Motor determinista</b><span>Aplica reglas fijas: el mismo texto da siempre el mismo resultado. Dice qué se activó, dónde y por qué.</span></div>' +
        '<div class="sr-layer sr-l2"><b>Capa 2 · Lectura con IA</b><span>Aporta contexto para interpretar los hallazgos. No cambia el conteo de puntos.</span></div></div>', 5) +
      '</article>';
  }

  function cardTexto(texto, pts) {
    if (!texto) return '';
    var r = resaltar(texto, pts);
    if (!r.marcados) return '';
    return '<article class="sr-card" data-key="texto" data-label="Tu texto">' +
      rv('<p class="sr-kicker">Dónde se activaron las señales</p>', 0) +
      rv('<h2>Tu texto, con los puntos marcados</h2>', 1) +
      rv('<p class="sr-muted">Toca un fragmento marcado para ver qué detectó SOPHIA allí.</p>', 2) +
      rv('<div class="sr-text">' + r.html + '</div>', 3) + '</article>';
  }

  function cardDimensiones(data, pts) {
    var porFase = {};
    pts.forEach(function (p) { (porFase[p.fase.id] = porFase[p.fase.id] || []).push(p); });
    var rows = arr(data.fases).map(function (f, i) {
      var c = (porFase[f.id] || []).length;
      var desc = (typeof FASE_DESCRIPCION !== 'undefined' && FASE_DESCRIPCION[f.id]) || '';
      var first = c ? porFase[f.id][0].n : null;
      var inner = '<span class="n">' + esc(faseNombre(f)) + '</span><span class="c">' + (c === 0 ? 'sin puntos' : c + ' ' + plural(c, 'punto', 'puntos')) + '</span>' +
        '<span class="d">' + esc(desc) + '</span><span class="sr-bar"><i data-w="' + (c ? 100 : 0) + '"></i></span>';
      return rv(c ? '<button type="button" class="sr-dim" data-goto="p' + first + '">' + inner + '</button>' : '<div class="sr-dim">' + inner + '</div>', i + 2);
    }).join('');
    return '<article class="sr-card" data-key="dimensiones" data-label="Dimensiones">' +
      rv('<p class="sr-kicker">Cinco formas de mirar un razonamiento</p>', 0) +
      rv('<h2>Dónde apareció algo que examinar</h2>', 1) +
      '<div class="sr-dims">' + rows + '</div></article>';
  }

  function atomBtn(id) { return id ? '<button type="button" class="sr-atom" data-atomo="' + esc(id) + '">' + esc(id) + '</button>' : '—'; }

  function cardPunto(data, p, total) {
    var cid = p.crit, nombre = critNombre(p.inf.criterio);
    var g = glosarioDe(p.atomo);
    var preg = (cid && PREGUNTA[cid]) || '¿Qué hay aquí que valga la pena examinar?';
    var frag = p.evid && p.evid.fragmento;
    var sem = semanticFor(data, p.atomo);
    var atomosAct = arr(p.inf.atomos_activados);
    var semHtml = sem.length ? '<details><summary>Lectura con IA de este punto <span class="sr-muted" style="margin-left:8px">(Capa 2)</span></summary><div class="sr-in">' +
      sem.map(function (it) {
        var res = pick(it, ['resultado', 'result', 'veredicto']), raz = pick(it, ['razon', 'reason', 'observacion', 'descripcion', 'explicacion']);
        return (res ? '<p><b>' + esc(res) + '</b></p>' : '') + (raz ? '<p class="sr-muted">' + esc(raz) + '</p>' : '');
      }).join('') + '</div></details>' : '';
    var traza = '<details><summary>Cómo lo detectó el motor <span class="sr-muted" style="margin-left:8px">(Capa 1)</span></summary><div class="sr-in"><dl>' +
      '<dt>Dimensión</dt><dd>' + esc(faseNombre(p.fase)) + '</dd>' +
      '<dt>Criterio</dt><dd>' + esc(p.inf.criterio || nombre) + '</dd>' +
      '<dt>Átomo</dt><dd>' + atomBtn(p.atomo) + '</dd>' +
      (atomosAct.length ? '<dt>Activaciones</dt><dd>' + atomosAct.map(function (a) {
        return esc(a.atomo) + (a.segmento !== undefined ? ' · segmento ' + (Number(a.segmento) + 1) : '') + (a.heredado ? ' · heredado' : ''); }).join('<br>') + '</dd>' : '') +
      '<dt>Estado</dt><dd>' + (p.mitigado ? 'Señal contextualizada: el motor encontró algo en el texto que la matiza.' : 'Señal activa: vale la pena examinar.') + '</dd>' +
      (p.inf.meta_regla_aplicada ? '<dt>Meta-regla</dt><dd>' + esc(p.inf.meta_regla_aplicada) + '</dd>' : '') +
      (g ? '<dt>Definición</dt><dd>' + esc(g.definicion) + '</dd>' : '') + '</dl></div></details>';
    return '<article class="sr-card" data-key="p' + p.n + '" data-label="Punto ' + (p.n + 1) + '">' +
      rv('<span class="sr-tag l1">Punto ' + (p.n + 1) + ' de ' + total + ' · ' + esc(faseNombre(p.fase)) + '</span>', 0) +
      rv('<h2>' + esc(nombre) + '</h2>', 1) +
      (frag ? rv('<h3>Lo que dice tu texto</h3><div class="sr-quote">“' + esc(frag) + '”</div>', 2) : rv('<p class="sr-muted">El motor no devolvió un fragmento para este punto.</p>', 2)) +
      rv('<div class="sr-ask"><small>Pregunta para examinarlo</small>' + esc(preg) + '</div>', 3) +
      rv(traza + semHtml, 4) + '</article>';
  }

  function cardRuta(data) {
    var r = data.rutas_evaluadas;
    var saltos = r && arr(r.saltos_detectados);
    if (!r || !saltos.length) return '';
    var esperada = arr(r.ruta_esperada);
    var present = r.pasos_presentes || {};
    var chain = esperada.map(function (s, i) {
      var falta = present[s] === false;
      return (i ? '<span class="sr-arrow">→</span>' : '') + '<span class="sr-step' + (falta ? ' gap' : '') + '">' + esc(s) + (falta ? ' (falta)' : '') + '</span>';
    }).join('');
    return '<article class="sr-card" data-key="ruta" data-label="Ruta">' +
      rv('<span class="sr-tag l1">Capa 1 · Motor determinista</span>', 0) +
      rv('<h2>El camino de tu razonamiento</h2><p class="sr-muted">La pregunta es: ¿qué pasos llevan desde la evidencia hasta la conclusión?</p>', 1) +
      rv('<div class="sr-route">' + chain + '</div>', 2) +
      rv('<h3>Saltos detectados</h3><ul>' + saltos.map(function (s) { return '<li>' + esc(s.descripcion || s) + '</li>'; }).join('') + '</ul>', 3) + '</article>';
  }

  function claimText(c) {
    if (c === null || c === undefined) return '(afirmación sin texto)';
    if (typeof c === 'string') return c;
    return c.canonical_text || (Array.isArray(c.original_texts) ? c.original_texts.join(' / ') : null) || c.text || c.claim || '(afirmación sin texto)';
  }
  function cardFactual(data) {
    var cf = data.confiabilidad_factual;
    if (!cf) return '';
    var G = [['Verificadas', cf.claims_verificados], ['Refutadas', cf.claims_refutados], ['En conflicto', cf.claims_en_conflicto],
             ['Evidencia insuficiente', cf.claims_evidencia_insuficiente], ['No aplicables', cf.claims_no_aplicables]];
    var total = G.reduce(function (a, g) { return a + arr(g[1]).length; }, 0);
    var body = total === 0 ? '<p class="sr-muted">No se identificaron afirmaciones verificables en el texto.</p>' :
      '<div class="sr-chips">' + G.filter(function (g) { return arr(g[1]).length; }).map(function (g) { return '<span class="sr-chip">' + esc(g[0]) + ': <b>' + arr(g[1]).length + '</b></span>'; }).join('') + '</div>' +
      G.filter(function (g) { return arr(g[1]).length; }).map(function (g) {
        return '<details><summary>' + esc(g[0]) + ' (' + arr(g[1]).length + ')</summary><div class="sr-in">' + arr(g[1]).map(function (c) {
          var f = (c && typeof c === 'object') ? arr(c.fuentes || c.sources) : [];
          var fh = f.map(function (s) {
            var t = typeof s === 'string' ? s : (s && (s.title || s.uri)) || '(fuente)'; var u = s && typeof s === 'object' ? safeUrl(s.uri) : null;
            return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" style="color:var(--sr-accent)">' + esc(t) + '</a>' : esc(t);
          }).join(', ');
          return '<p>' + esc(claimText(c)) + '<br><span class="sr-muted">' + (fh ? 'Fuentes: ' + fh : 'Sin fuentes registradas') + '</span></p>';
        }).join('') + '</div></details>';
      }).join('');
    return '<article class="sr-card" data-key="factual" data-label="Hechos">' +
      rv('<span class="sr-tag l2">Verificación factual</span>', 0) +
      rv('<h2>¿Lo que se afirma es verificable?</h2><p class="sr-muted">Comprobar hechos es distinto de examinar el razonamiento: una afirmación puede ser cierta y estar mal argumentada.</p>', 1) +
      rv(body, 2) + '</article>';
  }

  function cardIA(data) {
    var l = data.llm, g = data.gemini_review, sem = arr(data.semantic_review);
    if (!l && !g && !sem.length && !data.llmError) return '';
    var parts = '';
    if (l) {
      if (l.overall_comment) parts += '<p>' + esc(l.overall_comment) + '</p>';
      var chips = [];
      if (l.evidence_quality) chips.push('Calidad de la evidencia: <b>' + esc(l.evidence_quality) + '</b>');
      if (l.tone_proportionality) chips.push('Proporción del tono: <b>' + esc(l.tone_proportionality) + '</b>');
      if (chips.length) parts += '<div class="sr-chips">' + chips.map(function (c) { return '<span class="sr-chip">' + c + '</span>'; }).join('') + '</div>';
      [['Falacias adicionales', l.additional_fallacies], ['Sesgos detectados', l.bias_detected], ['Recursos retóricos', l.rhetorical_devices]].forEach(function (x) {
        if (arr(x[1]).length) parts += '<details><summary>' + x[0] + ' (' + arr(x[1]).length + ')</summary><div class="sr-in"><ul>' + arr(x[1]).map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div></details>';
      });
    } else if (data.llmError) {
      parts += '<p class="sr-muted">La lectura con IA no estuvo disponible esta vez. El análisis del motor (Capa 1) no depende de ella.</p>';
    }
    if (g) {
      if (g.interpretacion) parts += '<h3>Interpretación</h3><p>' + esc(g.interpretacion) + '</p>';
      if (g.contexto) parts += '<h3>Contexto</h3><p>' + esc(g.contexto) + '</p>';
      if (g.observaciones) parts += '<h3>Observaciones</h3>' + (Array.isArray(g.observaciones) ?
        '<ul>' + g.observaciones.map(function (o) { return '<li>' + (typeof o === 'string' ? esc(o) : '<b>' + esc(o.tipo || '') + '</b> ' + esc(o.descripcion || o.texto || '')) + '</li>'; }).join('') + '</ul>' : '<p>' + esc(g.observaciones) + '</p>');
    }
    if (sem.length) {
      parts += '<details><summary>Revisión de cada señal del motor (' + sem.length + ')</summary><div class="sr-in">' + sem.map(function (it) {
        if (!it || typeof it !== 'object') return '<p>' + esc(it) + '</p>';
        var a = pick(it, ['atomo', 'atom', 'ATOMO_CAUSALIDAD']), c = pick(it, ['criterio', 'criterion']), r = pick(it, ['resultado', 'result', 'veredicto']), z = pick(it, ['razon', 'reason', 'observacion', 'descripcion', 'explicacion']);
        return '<p>' + (a ? '<span class="sr-muted">' + esc(a) + (c ? ' · ' + esc(c) : '') + '</span><br>' : '') + (r ? '<b>' + esc(r) + '</b> ' : '') + (z ? esc(z) : '') + '</p>';
      }).join('') + '</div></details>';
    }
    var preg = g && arr(g.preguntas_reflexivas).length ? '<div class="sr-ask"><small>Para pensar</small><ul style="margin:6px 0 0;padding-left:18px">' + g.preguntas_reflexivas.map(function (p) { return '<li style="font-size:16px">' + esc(p) + '</li>'; }).join('') + '</ul></div>' : '';
    return '<article class="sr-card" data-key="ia" data-label="Lectura IA">' +
      rv('<span class="sr-tag l2">Capa 2 · Lectura con IA · no cambia el conteo</span>', 0) +
      rv('<h2>Qué podría significar esto en tu texto</h2><p class="sr-muted">La IA aporta contexto: puede decir que algo que el motor marcó era, en realidad, una hipótesis, un ejemplo o una metáfora. Es una interpretación, no una regla.</p>', 1) +
      rv(parts + preg, 2) + '</article>';
  }

  function cardTraza(data, pts, texto) {
    var md = data.metadata || {};
    var ver = md.module_versions || {};
    var verRows = Object.keys(ver).filter(function (k) { return k !== 'protocol'; }).map(function (k) { return '<dt>' + esc(k) + '</dt><dd>' + esc(ver[k]) + '</dd>'; }).join('');
    var proto = ver.protocol || ((typeof getSophiaVersion === 'function') ? getSophiaVersion() : null);
    var atomos = {};
    pts.forEach(function (p) { if (p.atomo) atomos[p.atomo] = (atomos[p.atomo] || 0) + 1; });
    var atomosHtml = Object.keys(atomos).length ? Object.keys(atomos).map(function (a) { return atomBtn(a) + ' ×' + atomos[a]; }).join('<br>') : 'Ninguno se activó';
    var auth = md.authority_map && typeof md.authority_map === 'object' ? Object.keys(md.authority_map).map(function (k) { return '<dt>' + esc(k) + '</dt><dd>' + esc(typeof md.authority_map[k] === 'object' ? JSON.stringify(md.authority_map[k]) : md.authority_map[k]) + '</dd>'; }).join('') : '';
    return '<article class="sr-card" data-key="traza" data-label="Trazabilidad">' +
      rv('<span class="sr-tag l1">Trazabilidad</span>', 0) +
      rv('<h2>Cómo se obtuvo este resultado</h2><p>Los puntos y su conteo los calcula el <b>motor determinista</b>: reglas explícitas, el mismo texto produce el mismo resultado. La lectura con IA se muestra aparte y no los modifica. Así puedes comprobar, repetir y discutir cada hallazgo.</p>', 1) +
      rv('<dl>' + (proto ? '<dt>Protocolo</dt><dd>' + esc(proto) + '</dd>' : '') + verRows +
        '<dt>Huella del texto</dt><dd data-huella>calculando…</dd>' +
        '<dt>Fecha del análisis</dt><dd>' + esc(new Date().toLocaleString('es-CL')) + '</dd>' +
        '<dt>Átomos activados</dt><dd>' + atomosHtml + '</dd>' +
        (md.evidence_density !== undefined ? '<dt>Densidad de evidencia</dt><dd>' + esc(Number(md.evidence_density).toFixed(4)) + '</dd>' : '') + auth + '</dl>', 2) +
      rv('<p class="sr-muted" style="margin-top:14px">La huella (SHA-256) identifica el texto exacto que se analizó: si cambias una coma, cambia.</p>', 3) + '</article>';
  }

  function cardCierre(pts, key) {
    var saved = lsGet('ld-sr-turno:' + key) || '';
    var top = pts.length ? 'Elige el punto que revisarías primero y explica por qué. Después, decide tú si cambias algo.' : 'Aunque no se activó ninguna señal, ¿qué parte de tu razonamiento revisarías tú mismo?';
    return '<article class="sr-card" data-key="cierre" data-label="Tu turno">' +
      rv('<p class="sr-kicker">Tu turno</p><h2>¿Qué piensas ahora?</h2>', 0) +
      rv('<p>SOPHIA te mostró dónde mirar. El pensamiento es tuyo.</p><div class="sr-ask"><small>Pregunta final</small>' + esc(top) + '</div>', 1) +
      rv('<textarea id="srTurno" placeholder="Escribe aquí tus ideas (queda solo en tu navegador)">' + esc(saved) + '</textarea><div class="sr-hint" style="text-align:left;margin-top:6px">Esto no se envía a ningún servidor.</div>', 2) +
      rv('<div class="sr-act"><button type="button" class="sr-btn pri" data-act="rey">Conversar con el Rey Filósofo sobre esto</button>' +
        '<button type="button" class="sr-btn" data-act="atomos">Ver el glosario de átomos</button>' +
        '<button type="button" class="sr-btn" data-act="inicio">Volver al inicio</button></div>', 3) + '</article>';
  }

  /* ---------- ensamblado y comportamiento ---------- */
  SOPHIA._renderEvaluation = function (data, out) {
    try {
      if (!data || data.motor_no_disponible) return legacy.call(this, data, out);
      var texto = (this._lastEvaluationData && this._lastEvaluationData.text) || '';
      var pts = buildPoints(data);
      var key = hash32(texto || JSON.stringify(data.fases || []));
      var cards = [cardApertura(data, pts, texto), cardTexto(texto, pts), cardDimensiones(data, pts)]
        .concat(pts.map(function (p) { return cardPunto(data, p, pts.length); }))
        .concat([cardRuta(data), cardFactual(data), cardIA(data), cardTraza(data, pts, texto), cardCierre(pts, key)]).filter(Boolean);
      var mode = lsGet('ld-sr-mode') === 'all' ? 'all' : 'step';
      out.innerHTML = '<div class="sr" data-mode="' + mode + '">' +
        '<div class="sr-top"><div class="sr-dots" role="tablist" aria-label="Pasos del resultado"></div><span class="sr-count" aria-live="polite"></span>' +
        '<div class="sr-mode" role="group" aria-label="Modo de lectura"><button type="button" data-mode="step">Paso a paso</button><button type="button" data-mode="all">Ver todo</button></div></div>' +
        '<div class="sr-deck">' + cards.join('') + '</div>' +
        '<div class="sr-nav"><button type="button" class="sr-btn" data-nav="-1">← Atrás</button><button type="button" class="sr-btn pri" data-nav="1">Siguiente →</button></div>' +
        '<div class="sr-hint">Puedes usar las flechas del teclado o deslizar.</div></div>';
      wire(out.querySelector('.sr'), key, texto);
    } catch (e) {
      console.error('SOPHIA recorrido: se usa el render anterior.', e);
      legacy.call(this, data, out);
    }
  };

  function wire(root, key, texto) {
    var cards = [].slice.call(root.querySelectorAll('.sr-card'));
    var dotsBox = root.querySelector('.sr-dots'), count = root.querySelector('.sr-count');
    var prev = root.querySelector('[data-nav="-1"]'), next = root.querySelector('[data-nav="1"]');
    var cur = 0;
    cards.forEach(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sr-dot'; b.setAttribute('aria-label', 'Ir a: ' + (c.dataset.label || i + 1));
      b.addEventListener('click', function () { go(i); }); dotsBox.appendChild(b);
    });
    var dots = [].slice.call(dotsBox.children);
    function bars(card) { [].forEach.call(card.querySelectorAll('.sr-bar i'), function (b) { b.style.width = '0'; requestAnimationFrame(function () { requestAnimationFrame(function () { b.style.width = (b.dataset.w || 0) + '%'; }); }); }); }
    function countUp(card) {
      var el = card.querySelector('[data-count]'); if (!el) return;
      var to = Number(el.dataset.count) || 0; if (reduced() || to === 0) { el.textContent = to; return; }
      var t0 = null; function f(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 800); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); } el.textContent = '0'; requestAnimationFrame(f);
    }
    function go(i, scroll) {
      cur = Math.max(0, Math.min(cards.length - 1, i));
      cards.forEach(function (c, j) { c.classList.toggle('on', j === cur); });
      dots.forEach(function (d, j) { d.classList.toggle('on', j === cur); d.classList.toggle('done', j < cur); d.setAttribute('aria-current', j === cur ? 'step' : 'false'); });
      count.textContent = (cur + 1) + ' de ' + cards.length;
      prev.disabled = cur === 0; next.disabled = cur === cards.length - 1; next.textContent = cur === cards.length - 2 ? 'Tu turno →' : 'Siguiente →';
      bars(cards[cur]); countUp(cards[cur]);
      if (scroll !== false) { try { root.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); } catch (e) {} }
    }
    function setMode(m) {
      root.dataset.mode = m; lsSet('ld-sr-mode', m);
      [].forEach.call(root.querySelectorAll('.sr-mode button'), function (b) { b.setAttribute('aria-pressed', b.dataset.mode === m ? 'true' : 'false'); });
      if (m === 'all') cards.forEach(function (c) { bars(c); countUp(c); }); else go(cur, false);
    }
    function target(k) { for (var i = 0; i < cards.length; i++) if (cards[i].dataset.key === k) return i; return -1; }

    root.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target : null; if (!t) return;
      var m = t.closest('[data-mode]'); if (m && m.closest('.sr-mode')) return setMode(m.dataset.mode);
      var n = t.closest('[data-nav]'); if (n) return go(cur + Number(n.dataset.nav));
      var g = t.closest('[data-goto]'); if (g) { var i = target(g.dataset.goto); if (i >= 0) { if (root.dataset.mode === 'all') cards[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); else go(i); } return; }
      var a = t.closest('[data-atomo]'); if (a) { var id = a.dataset.atomo, gl = glosarioDe(id);
        var def = gl ? gl.definicion + ' (criterio ' + gl.criterio + ' — ' + gl.nombreCriterio + ')' : 'Definición no disponible (el motor no está cargado o el átomo no existe en el glosario).';
        if (typeof showDefinitionPopup === 'function') showDefinitionPopup('Átomo: ' + esc(id), esc(def)); return; }
      var act = t.closest('[data-act]'); if (act) { var k = act.dataset.act;
        if (k === 'rey') SOPHIA.openReyFilosofo(); else if (k === 'atomos') SOPHIA.navigate('atomos'); else if (k === 'inicio') go(0); }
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
      if (/TEXTAREA|INPUT/.test((e.target || {}).tagName || '') || (e.target.closest && e.target.closest('.sr-text'))) return;
      if (Math.abs(dx) > 60) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    var ta = root.querySelector('#srTurno'); if (ta) ta.addEventListener('input', function () { lsSet('ld-sr-turno:' + key, ta.value); });

    try {
      if (window.crypto && crypto.subtle && texto) {
        crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)).then(function (buf) {
          var hex = [].map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
          var el = root.querySelector('[data-huella]'); if (el) el.textContent = hex.slice(0, 16) + '… (' + texto.length + ' caracteres)';
        });
      } else { var el = root.querySelector('[data-huella]'); if (el) el.textContent = 'no disponible en este navegador'; }
    } catch (e) {}
    setMode(root.dataset.mode);
    try { root.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); } catch (e) {}
  }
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
    for base in [b for b in (".", "public") if os.path.isfile(os.path.join(b, "pages", "sophia.html"))]:
        etq = "principal" if base == "." else base
        page = os.path.join(base, "pages", "sophia.html")
        html = open(page, encoding="utf-8").read()
        if not re.search(r'<script[^>]*src="[^"]*sophia\.js[^"]*"[^>]*></script>', html):
            print(f"- {etq}: SALTADO (no encuentro el script sophia.js en sophia.html)")
            continue
        if "sophia-recorrido.js" not in html and etq not in man:
            os.makedirs(os.path.join(BK, stamp, etq), exist_ok=True)
            shutil.copy2(page, os.path.join(BK, stamp, etq, "sophia.html"))
            man[etq] = os.path.join(BK, stamp, etq, "sophia.html")
        html = re.sub(r'\s*<link[^>]*sophia-recorrido\.css[^>]*>', "", html)
        html = re.sub(r'\s*<script[^>]*sophia-recorrido\.js[^>]*></script>', "", html)
        html = html.replace("</head>", f'  <link rel="stylesheet" href="/{CSS_REL}?v={stamp}">\n</head>', 1)
        html = re.sub(r'(<script[^>]*src="[^"]*sophia\.js[^"]*"[^>]*></script>)',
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
    print("Listo. Recorrido de resultados de SOPHIA instalado en:", ", ".join(hecho))
    print("Para deshacer: python3 instalar_sophia_recorrido.py --undo")
    print("No se hizo commit, push ni deploy.")


def deshacer():
    man = manifiesto()
    if not man:
        sys.exit("No hay instalacion previa que deshacer.")
    for etq, orig in man.items():
        base = "." if etq == "principal" else etq
        if os.path.isfile(orig):
            shutil.copy2(orig, os.path.join(base, "pages", "sophia.html"))
        for rel in (CSS_REL, JS_REL):
            try:
                os.remove(os.path.join(base, rel))
            except OSError:
                pass
    os.remove(os.path.join(BK, "ultimo.json"))
    print("Deshecho: sophia.html original restaurado.")


if __name__ == "__main__":
    deshacer() if "--undo" in sys.argv else instalar()
