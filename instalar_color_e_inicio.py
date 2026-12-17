#!/usr/bin/env python3
"""
instalar_color_e_inicio.py - Dos cambios:

  1) UN solo boton "Color" que recorre 5 estilos (Papel, Oscuro, Verde + Oceano y Medianoche).
     Reemplaza los 3 botones de cada pagina (Academia, Logos, Sophia, Rey Filosofo).
     Recuerda la eleccion del usuario (localStorage ld-theme; las elecciones anteriores siguen valiendo).
  2) Nueva pagina de inicio (index.html): centrada en comprender la historia y en documentos de
     5 minutos como camino al pensamiento critico. Usa los mismos temas. Sin Aletheia, Mythos, Agora
     ni Laboratorio Civico (modulos aun no desarrollados). Conserva el login de la barra.

Se aplica a la carpeta principal y a public/. Backup en .backup_color_inicio/ (incluye el index anterior).

Uso (desde ~/logodemocracy_tech):
  python3 instalar_color_e_inicio.py          instala
  python3 instalar_color_e_inicio.py --undo   deshace
No hace commit, push ni deploy.
"""
import datetime, json, os, re, shutil, sys

BK = ".backup_color_inicio"
MARK_A, MARK_B = "/*TH5-START*/", "/*TH5-END*/"
PAGES = ["archive-template.html", "logos.html", "sophia.html", "rey-filosofo.html"]
BOTON = ('<div class="theme-switch"><button type="button" class="theme-cycle" data-theme-cycle '
         'aria-label="Cambiar color de la p&aacute;gina"><span class="ts-dot" aria-hidden="true"></span>'
         '<span>Color</span><span class="ts-live" role="status" aria-live="polite"></span></button></div>')

THEME_JS = r'''/* LogoDemocracia - selector unico de color: un boton "Color" que recorre 5 estilos. */
(function () {
  var KEY = 'ld-theme';
  var TEMAS = [
    { id: 'papel', nombre: 'Papel' },
    { id: 'oscuro', nombre: 'Oscuro' },
    { id: 'verde', nombre: 'Verde' },
    { id: 'oceano', nombre: 'Océano' },
    { id: 'medianoche', nombre: 'Medianoche' }
  ];
  function idx(id) { for (var i = 0; i < TEMAS.length; i++) if (TEMAS[i].id === id) return i; return -1; }
  function guardado() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function inicial() {
    var g = guardado();
    if (idx(g) > -1) return g;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'papel';
  }
  function marcar(t) {
    var i = idx(t), t0 = TEMAS[i < 0 ? 0 : i];
    document.querySelectorAll('[data-theme-cycle]').forEach(function (b) {
      var txt = 'Cambiar color. Ahora: ' + t0.nombre + ' (' + (idx(t0.id) + 1) + ' de ' + TEMAS.length + ')';
      b.setAttribute('aria-label', txt); b.setAttribute('title', txt);
      var live = b.querySelector('.ts-live'); if (live) live.textContent = 'Color: ' + t0.nombre;
    });
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-set') === t));
    });
  }
  function aplicar(t, guardar) {
    document.documentElement.setAttribute('data-theme', t);
    if (guardar) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    marcar(t);
  }
  function siguiente() {
    var actual = document.documentElement.getAttribute('data-theme');
    aplicar(TEMAS[(idx(actual) + 1) % TEMAS.length].id, true);
  }
  aplicar(inicial(), false);
  document.addEventListener('DOMContentLoaded', function () {
    marcar(document.documentElement.getAttribute('data-theme'));
    document.querySelectorAll('[data-theme-cycle]').forEach(function (b) { b.addEventListener('click', siguiente); });
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      b.addEventListener('click', function () { aplicar(b.getAttribute('data-theme-set'), true); });
    });
  });
})();
'''

THEMES_ADD = r'''/* Dos estilos nuevos: Oceano (claro, azul) y Medianoche (oscuro, ambar) */
[data-theme="oceano"] {
  color-scheme: light;
  --ld-bg:#f2f6fb; --ld-surface:#e3ebf4; --ld-card:#fafcfe; --ld-text:#14202e; --ld-muted:#475869;
  --ld-border:#c3d0de; --ld-track:#d2dce8; --ld-accent:#0a5cc2; --ld-on-accent:#ffffff;
  --ld-accent-soft:#d3e4f8; --ld-accent-soft-text:#0a3d7f;
}
[data-theme="medianoche"] {
  color-scheme: dark;
  --ld-bg:#0e1320; --ld-surface:#151c2d; --ld-card:#1a2236; --ld-text:#e8ecf5; --ld-muted:#a3adc2;
  --ld-border:#2b364f; --ld-track:#2b364f; --ld-accent:#f2b544; --ld-on-accent:#1a1405;
  --ld-accent-soft:#3a2f12; --ld-accent-soft-text:#f7d58a;
}
[data-theme="medianoche"] #ld-header-auth .auth-error, [data-theme="medianoche"] body #ld-header-auth .auth-error { color: #ff7b72; }

/* Boton unico "Color" */
.theme-switch .theme-cycle {
  display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px;
  border: 1px solid var(--ld-border); border-radius: 6px; background: var(--ld-card); color: var(--ld-text);
  font: 500 14px/1 Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; cursor: pointer;
}
.theme-switch .theme-cycle:hover { border-color: var(--ld-accent); }
.theme-switch .theme-cycle:focus-visible { outline: 2px solid var(--ld-accent); outline-offset: 2px; }
.theme-switch .ts-dot {
  width: 18px; height: 18px; border-radius: 50%; border: 1px solid var(--ld-muted);
  background: linear-gradient(90deg, var(--ld-bg) 50%, var(--ld-accent) 50%); flex: none;
}
.theme-switch .ts-live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
'''

INDEX = r'''<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>LogoDemocracy — Entender la historia para pensar mejor</title>
  <meta name="description" content="Documentos de cinco minutos sobre lo que quieras comprender, y herramientas para desarrollar pensamiento crítico: Academia, Rey Filósofo, Sophia y Logos.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/themes.css?v=@@V@@">
  <link rel="stylesheet" href="/assets/css/auth-v2.css?v=@@V@@">
  <script src="/assets/js/theme.js?v=@@V@@"></script>
  <script>document.documentElement.classList.add('js');</script>
  <style>
    :root { --ix-w: 1040px; --ix-serif: Fraunces, Georgia, "Times New Roman", serif; --ix-sans: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body { margin: 0; font-family: var(--ix-sans); font-size: 17px; line-height: 1.65; -webkit-font-smoothing: antialiased; }
    a { color: inherit; text-decoration: none; }
    h1, h2, h3, p { margin: 0; }
    .ix-wrap { width: 100%; max-width: var(--ix-w); margin: 0 auto; padding: 0 20px; }
    :focus-visible { outline: 2px solid var(--ld-accent); outline-offset: 2px; }

    /* cabecera */
    .ix-head { position: sticky; top: 0; z-index: 50; background: var(--ld-surface); border-bottom: 1px solid var(--ld-border); }
    .ix-head .ix-wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 20px; padding-top: 8px; padding-bottom: 8px; min-height: 56px; }
    .ix-brand { font-weight: 600; font-size: 14px; letter-spacing: .08em; color: var(--ld-accent); }
    .ix-nav { display: flex; flex-wrap: wrap; gap: 4px; }
    .ix-nav a { display: inline-block; padding: 10px 12px; border-radius: 6px; font-size: 14px; color: var(--ld-muted); }
    .ix-nav a:hover { color: var(--ld-text); background: var(--ld-card); }
    .ix-right { margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

    /* botones */
    .ix-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 0 22px; border-radius: 8px; font: 600 16px/1 var(--ix-sans); cursor: pointer; border: 1px solid var(--ld-border); background: var(--ld-card); color: var(--ld-text); }
    .ix-btn:hover { border-color: var(--ld-accent); }
    .ix-btn.pri { background: var(--ld-accent); color: var(--ld-on-accent); border-color: var(--ld-accent); }
    .ix-btn.pri:hover { filter: brightness(.94); }

    /* portada */
    .ix-hero { padding: 64px 0 56px; }
    .ix-hero .ix-wrap { display: grid; grid-template-columns: 1.1fr .9fr; gap: 48px; align-items: center; }
    .ix-kicker { font-size: 13px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--ld-accent); margin-bottom: 14px; }
    .ix-hero h1 { font-family: var(--ix-serif); font-weight: 600; font-size: clamp(34px, 5.4vw, 56px); line-height: 1.08; letter-spacing: -.01em; margin-bottom: 20px; }
    .ix-lead { font-size: 19px; color: var(--ld-muted); max-width: 34em; margin-bottom: 28px; }
    .ix-cta { display: flex; flex-wrap: wrap; gap: 12px; }
    .ix-note { margin-top: 14px; font-size: 14px; color: var(--ld-muted); }

    /* documento de ejemplo */
    .ix-doc { background: var(--ld-card); border: 1px solid var(--ld-border); border-radius: 16px; padding: 22px 22px 20px; box-shadow: 0 10px 30px rgba(0,0,0,.08); }
    .ix-doc-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: 13px; color: var(--ld-muted); margin-bottom: 14px; }
    .ix-chip { display: inline-block; font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; background: var(--ld-accent-soft); color: var(--ld-accent-soft-text); }
    .ix-doc h3 { font-family: var(--ix-serif); font-weight: 600; font-size: 24px; line-height: 1.2; margin-bottom: 14px; }
    .ix-idea { border-left: 3px solid var(--ld-accent); background: var(--ld-surface); border-radius: 0 10px 10px 0; padding: 12px 14px; font-size: 15px; margin-bottom: 16px; }
    .ix-idea b { display: block; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--ld-muted); margin-bottom: 4px; font-weight: 600; }
    .ix-lines { display: grid; gap: 8px; margin-bottom: 18px; }
    .ix-lines i { display: block; height: 8px; border-radius: 4px; background: var(--ld-track); }
    .ix-lines i:nth-child(2) { width: 92%; } .ix-lines i:nth-child(3) { width: 76%; }
    .ix-read { height: 6px; border-radius: 3px; background: var(--ld-track); overflow: hidden; margin-bottom: 14px; }
    .ix-read span { display: block; height: 100%; width: 0; background: var(--ld-accent); border-radius: 3px; }
    .ix-doc.go .ix-read span { width: 100%; transition: width 5s linear; }
    .ix-steps { display: flex; gap: 8px; align-items: center; font-size: 13px; color: var(--ld-muted); }
    .ix-steps i { width: 26px; height: 6px; border-radius: 3px; background: var(--ld-track); }
    .ix-steps i.on { background: var(--ld-accent); }
    .ix-ejemplo { font-size: 12px; color: var(--ld-muted); text-align: center; margin-top: 10px; }

    /* secciones */
    .ix-sec { padding: 64px 0; border-top: 1px solid var(--ld-border); }
    .ix-sec.alt { background: var(--ld-surface); }
    .ix-sec h2 { font-family: var(--ix-serif); font-weight: 600; font-size: clamp(26px, 3.6vw, 38px); line-height: 1.15; margin-bottom: 14px; max-width: 20em; }
    .ix-sub { color: var(--ld-muted); max-width: 40em; margin-bottom: 32px; font-size: 18px; }
    .ix-grid { display: grid; gap: 16px; }
    .ix-grid.g3 { grid-template-columns: repeat(3, 1fr); }
    .ix-grid.g2 { grid-template-columns: repeat(2, 1fr); }
    .ix-card { background: var(--ld-card); border: 1px solid var(--ld-border); border-radius: 14px; padding: 22px; }
    .ix-card h3 { font-size: 18px; font-weight: 600; line-height: 1.3; margin-bottom: 8px; }
    .ix-card p { color: var(--ld-muted); font-size: 16px; }
    .ix-num { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; background: var(--ld-accent); color: var(--ld-on-accent); font-weight: 600; font-size: 15px; margin-bottom: 14px; }
    a.ix-card { display: block; transition: border-color .15s, transform .15s; }
    a.ix-card:hover { border-color: var(--ld-accent); transform: translateY(-2px); }
    .ix-tool-name { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
    .ix-tool-name h3 { margin: 0; }
    .ix-go { color: var(--ld-accent); font-weight: 600; font-size: 15px; margin-top: 12px; display: inline-block; }
    .ix-tag { font-size: 12px; font-weight: 600; padding: 3px 10px; border-radius: 999px; background: var(--ld-accent-soft); color: var(--ld-accent-soft-text); white-space: nowrap; }

    /* cierre */
    .ix-close { padding: 72px 0; text-align: center; }
    .ix-close blockquote { margin: 0 auto 28px; max-width: 24em; font-family: var(--ix-serif); font-weight: 500; font-size: clamp(24px, 3.4vw, 34px); line-height: 1.25; }
    .ix-close blockquote span { color: var(--ld-accent); }

    /* pie */
    .ix-foot { background: var(--ld-surface); border-top: 1px solid var(--ld-border); padding: 36px 0 28px; font-size: 14px; color: var(--ld-muted); }
    .ix-foot .ix-wrap { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 28px; }
    .ix-foot b { display: block; color: var(--ld-text); font-size: 12px; letter-spacing: .1em; text-transform: uppercase; margin-bottom: 10px; }
    .ix-foot a { display: block; padding: 4px 0; color: var(--ld-muted); }
    .ix-foot a:hover { color: var(--ld-accent); }
    .ix-logo { font-weight: 600; letter-spacing: .1em; color: var(--ld-accent); font-size: 15px; display: block; margin-bottom: 8px; }
    .ix-copy { grid-column: 1 / -1; border-top: 1px solid var(--ld-border); padding-top: 16px; font-size: 13px; }

    /* aparicion suave */
    .js .ix-rv { opacity: 0; transform: translateY(14px); transition: opacity .6s ease, transform .6s ease; transition-delay: var(--d, 0ms); }
    .js .ix-rv.vis { opacity: 1; transform: none; }
    @media (prefers-reduced-motion: reduce) {
      html { scroll-behavior: auto; }
      .js .ix-rv { opacity: 1; transform: none; transition: none; }
      .ix-doc.go .ix-read span { transition: none; }
      a.ix-card:hover { transform: none; }
    }

    @media (max-width: 860px) {
      .ix-hero { padding: 36px 0 40px; }
      .ix-hero .ix-wrap { grid-template-columns: 1fr; gap: 32px; }
      .ix-sec { padding: 48px 0; }
      .ix-grid.g3, .ix-grid.g2 { grid-template-columns: 1fr; }
      .ix-foot .ix-wrap { grid-template-columns: 1fr; }
      .ix-lead { font-size: 18px; }
      .ix-btn { width: 100%; }
    }
  </style>
</head>
<body>

<header class="ix-head">
  <div class="ix-wrap">
    <a href="/" class="ix-brand">LOGODEMOCRACY</a>
    <nav class="ix-nav" aria-label="Módulos">
      <a href="/pages/archive-template.html">Academia</a>
      <a href="/pages/logos.html">Logos</a>
      <a href="/pages/sophia.html">Sophia</a>
      <a href="/pages/rey-filosofo.html">Rey Filósofo</a>
    </nav>
    <div class="ix-right">
      <div class="theme-switch"><button type="button" class="theme-cycle" data-theme-cycle aria-label="Cambiar color de la página"><span class="ts-dot" aria-hidden="true"></span><span>Color</span><span class="ts-live" role="status" aria-live="polite"></span></button></div>
      <div id="ld-header-auth"></div>
    </div>
  </div>
</header>

<main>
  <section class="ix-hero" id="inicio">
    <div class="ix-wrap">
      <div>
        <p class="ix-kicker ix-rv">Democracia aumentada</p>
        <h1 class="ix-rv" style="--d:80ms">Entender la historia para pensar mejor</h1>
        <p class="ix-lead ix-rv" style="--d:160ms">Elige lo que quieras comprender y recibe documentos de cinco minutos, escritos para leer con calma. Leer, preguntar y contrastar es el camino más simple hacia el pensamiento crítico.</p>
        <div class="ix-cta ix-rv" style="--d:240ms">
          <a class="ix-btn pri" href="/pages/rey-filosofo.html">Crear mi biblioteca →</a>
          <a class="ix-btn" href="/pages/archive-template.html">Leer en la Academia</a>
        </div>
        <p class="ix-note ix-rv" style="--d:300ms">Para crear tus propios documentos necesitas iniciar sesión.</p>
      </div>
      <div class="ix-rv" style="--d:200ms">
        <div class="ix-doc" id="ixDoc" aria-label="Ejemplo ilustrativo de un documento">
          <div class="ix-doc-top"><span class="ix-chip">Documento 1 de 5</span><span>5 min de lectura</span></div>
          <h3>Por qué las sociedades escriben sus leyes</h3>
          <div class="ix-idea"><b>Idea central</b>Una norma escrita permite que muchas personas coordinen lo que esperan unas de otras, sin depender de una sola voz.</div>
          <div class="ix-lines" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="ix-read" aria-hidden="true"><span></span></div>
          <div class="ix-steps" aria-hidden="true"><i class="on"></i><i></i><i></i><i></i><i></i></div>
        </div>
        <p class="ix-ejemplo">Ejemplo ilustrativo</p>
      </div>
    </div>
  </section>

  <section class="ix-sec" id="historia">
    <div class="ix-wrap">
      <h2 class="ix-rv">La historia entrena el juicio</h2>
      <p class="ix-sub ix-rv">No se trata de memorizar fechas, sino de comprender cómo las personas llegaron a decidir lo que decidieron, y qué podemos aprender para decidir mejor hoy.</p>
      <div class="ix-grid g3">
        <div class="ix-card ix-rv"><h3>Causas, no fechas</h3><p>Entender por qué ocurrieron las cosas: qué querían las personas, qué sabían y qué las limitaba.</p></div>
        <div class="ix-card ix-rv" style="--d:100ms"><h3>Varias miradas</h3><p>Casi todo hecho histórico admite más de una interpretación. Aprender a contrastarlas es pensar críticamente.</p></div>
        <div class="ix-card ix-rv" style="--d:200ms"><h3>Lo que hoy decidimos</h3><p>Una ciudadanía que entiende cómo llegó hasta aquí delibera mejor sobre hacia dónde quiere ir.</p></div>
      </div>
    </div>
  </section>

  <section class="ix-sec alt" id="como">
    <div class="ix-wrap">
      <h2 class="ix-rv">Cómo funciona</h2>
      <p class="ix-sub ix-rv">Tres pasos, sin prisa. Cada documento se lee en unos cinco minutos.</p>
      <div class="ix-grid g3">
        <div class="ix-card ix-rv"><span class="ix-num">1</span><h3>Dinos qué quieres entender</h3><p>Un tema, cuánto sabes de él, para qué lo necesitas y con qué estilo prefieres leerlo.</p></div>
        <div class="ix-card ix-rv" style="--d:100ms"><span class="ix-num">2</span><h3>Recibe cinco documentos</h3><p>Cada uno de unos cinco minutos de lectura, empezando desde lo más básico, con sus ideas fuerza.</p></div>
        <div class="ix-card ix-rv" style="--d:200ms"><span class="ix-num">3</span><h3>Piensa con ayuda</h3><p>Conversa sobre lo leído, revisa tu propio razonamiento o compara posiciones distintas.</p></div>
      </div>
      <div class="ix-cta ix-rv" style="margin-top:28px"><a class="ix-btn pri" href="/pages/rey-filosofo.html">Crear mi biblioteca →</a></div>
    </div>
  </section>

  <section class="ix-sec" id="herramientas">
    <div class="ix-wrap">
      <h2 class="ix-rv">Cuatro lugares para pensar mejor</h2>
      <p class="ix-sub ix-rv">Cada uno cumple una tarea distinta, y todos buscan lo mismo: que cada vez dependas menos de ayuda para pensar.</p>
      <div class="ix-grid g2">
        <a class="ix-card ix-rv" href="/pages/archive-template.html"><div class="ix-tool-name"><h3>Academia</h3><span class="ix-tag">Leer</span></div><p>Lecturas breves sobre democracia, inteligencia artificial y pensamiento crítico, una idea central por documento.</p><span class="ix-go">Ir a la Academia →</span></a>
        <a class="ix-card ix-rv" style="--d:80ms" href="/pages/rey-filosofo.html"><div class="ix-tool-name"><h3>Rey Filósofo</h3><span class="ix-tag">Conversar</span></div><p>Un tutor que conversa contigo y guarda tu biblioteca personal. Su meta es que cada vez lo necesites menos.</p><span class="ix-go">Conversar con el Rey Filósofo →</span></a>
        <a class="ix-card ix-rv" style="--d:160ms" href="/pages/sophia.html"><div class="ix-tool-name"><h3>Sophia</h3><span class="ix-tag">Revisar tu razonamiento</span></div><p>Pega un texto y mira dónde vale la pena prestar atención. No te pone nota: te muestra un mapa y cómo se detectó cada punto.</p><span class="ix-go">Probar Sophia →</span></a>
        <a class="ix-card ix-rv" style="--d:240ms" href="/pages/logos.html"><div class="ix-tool-name"><h3>Logos</h3><span class="ix-tag">Entender un desacuerdo</span></div><p>Compara dos posiciones sin buscar un ganador: reconstruye cada una, muestra en qué coinciden y dónde se separan de verdad.</p><span class="ix-go">Probar Logos →</span></a>
      </div>
    </div>
  </section>

  <section class="ix-sec alt" id="principio">
    <div class="ix-wrap">
      <h2 class="ix-rv">La inteligencia artificial no piensa por ti</h2>
      <p class="ix-sub ix-rv" style="margin-bottom:0">Democracia aumentada significa que la tecnología amplía tu capacidad de pensar en lugar de reemplazarla. Aquí la ayuda está pensada para ir disminuyendo a medida que ganas autonomía.</p>
    </div>
  </section>

  <section class="ix-close">
    <div class="ix-wrap">
      <blockquote class="ix-rv">La democracia no necesita ciudadanos perfectos. <span>Necesita ciudadanos que nunca dejen de aprender.</span></blockquote>
      <div class="ix-cta ix-rv" style="justify-content:center"><a class="ix-btn pri" href="/pages/rey-filosofo.html">Empezar a leer →</a></div>
    </div>
  </section>
</main>

<footer class="ix-foot">
  <div class="ix-wrap">
    <div><span class="ix-logo">LOGODEMOCRACY</span><p>Democracia aumentada · Pensamiento colectivo asistido</p></div>
    <nav aria-label="Ecosistema"><b>Ecosistema</b><a href="/pages/archive-template.html">Academia</a><a href="/pages/rey-filosofo.html">Rey Filósofo</a><a href="/pages/sophia.html">Sophia</a><a href="/pages/logos.html">Logos</a></nav>
    <div><b>Contacto</b><a href="mailto:contacto@logodemocracy.tech">contacto@logodemocracy.tech</a><p style="margin-top:8px">Una plataforma en construcción abierta.</p></div>
    <div class="ix-copy">© 2026 LogoDemocracy</div>
  </div>
</footer>

<script>
(function () {
  var els = document.querySelectorAll('.ix-rv');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('vis'); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('vis'); io.unobserve(x.target); } });
  }, { threshold: 0.12 });
  els.forEach(function (e) { io.observe(e); });
  var d = document.getElementById('ixDoc');
  if (d) setTimeout(function () { d.classList.add('go'); }, 900);
})();
</script>
<script src="/assets/js/platform/identity/HeaderAuth.js?v=13"></script>
</body>
</html>
'''


def leer(p):
    return open(p, encoding="utf-8").read()


def escribir(p, t):
    os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
    open(p, "w", encoding="utf-8").write(t)


def manifiesto():
    try:
        return json.load(open(os.path.join(BK, "ultimo.json")))
    except Exception:
        return {}


def archivos(base):
    lst = ["assets/css/themes.css", "assets/js/theme.js"]
    if os.path.isfile(os.path.join(base, "index.html")):
        lst.append("index.html")
    lst += ["pages/" + p for p in PAGES if os.path.isfile(os.path.join(base, "pages", p))]
    return lst


def instalar():
    stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    man, hecho = manifiesto(), []
    for base in [b for b in (".", "public") if os.path.isfile(os.path.join(b, "assets", "css", "themes.css"))]:
        etq = "principal" if base == "." else base
        lst = archivos(base)
        if etq not in man:
            for rel in lst:
                dst = os.path.join(BK, stamp, etq, rel)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copy2(os.path.join(base, rel), dst)
            man[etq] = {"dir": os.path.join(BK, stamp, etq), "archivos": lst}
        # 1) tema: JS y CSS
        escribir(os.path.join(base, "assets/js/theme.js"), THEME_JS)
        p = os.path.join(base, "assets/css/themes.css")
        t = leer(p)
        t = re.sub(re.escape(MARK_A) + r".*?" + re.escape(MARK_B) + r"\s*", "", t, flags=re.S)
        escribir(p, t.rstrip() + "\n\n" + MARK_A + "\n" + THEMES_ADD + "\n" + MARK_B + "\n")
        # 2) paginas de modulos: un solo boton
        for pg in PAGES:
            ruta = os.path.join(base, "pages", pg)
            if not os.path.isfile(ruta):
                continue
            h = leer(ruta)
            h, n = re.subn(r'<div class="theme-switch"[^>]*>.*?</div>', lambda m: BOTON, h, count=1, flags=re.S)
            if not n:
                print(f"- {etq}/{pg}: no encuentro el selector de tema; se omite el boton.")
            h = re.sub(r"(themes\.css)\?v=[^\"']*", r"\1?v=" + stamp, h)
            h = re.sub(r"(theme\.js)\?v=[^\"']*", r"\1?v=" + stamp, h)
            escribir(ruta, h)
        # 3) inicio
        if os.path.isfile(os.path.join(base, "index.html")):
            escribir(os.path.join(base, "index.html"), INDEX.replace("@@V@@", stamp))
        hecho.append(etq)
    if not hecho:
        sys.exit("No se instalo nada: ejecuta dentro de ~/logodemocracy_tech.")
    os.makedirs(BK, exist_ok=True)
    json.dump(man, open(os.path.join(BK, "ultimo.json"), "w"))
    print("Listo. Boton unico de Color (5 estilos) y nuevo inicio instalados en:", ", ".join(hecho))
    print("Para deshacer: python3 instalar_color_e_inicio.py --undo")
    print("No se hizo commit, push ni deploy.")


def deshacer():
    man = manifiesto()
    if not man:
        sys.exit("No hay instalacion previa que deshacer.")
    for etq, info in man.items():
        base = "." if etq == "principal" else etq
        for rel in info["archivos"]:
            src = os.path.join(info["dir"], rel)
            if os.path.isfile(src):
                shutil.copy2(src, os.path.join(base, rel))
    os.remove(os.path.join(BK, "ultimo.json"))
    print("Deshecho: archivos originales restaurados.")


if __name__ == "__main__":
    deshacer() if "--undo" in sys.argv else instalar()
