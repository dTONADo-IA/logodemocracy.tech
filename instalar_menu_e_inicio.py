#!/usr/bin/env python3
"""
instalar_menu_e_inicio.py - Cambios acordados:

  1) INICIO (index.html): vuelve el contenido original de las tres primeras secciones
     (titular de pensamiento colectivo, "Que significa Democracia Aumentada?", atencion y voluntad colectiva),
     seguido de la Academia (biblioteca con profesor incorporado) y de "Tu biblioteca personal: como funciona",
     que explica por que cinco minutos de lectura. Sin Aletheia ni modulos aun no desarrollados.
  2) MENU: un boton "Protesis cognitiva" que despliega Academia, Logos, Sophia y Rey Filosofo
     (mas "Inicio"), en el inicio y en las 4 paginas de modulos.
  3) BARRA DE UNA SOLA ALTURA en todas las paginas (tambien en el celular). "Tutor y herramientas"
     de la Academia pasa a la barra de lectura, junto a los controles de tamano de letra.
  4) Incluye el boton unico "Color" de 5 estilos (si ya lo instalaste, se reaplica sin problema).

Se aplica a la carpeta principal y a public/. Backup en .backup_menu_inicio/. No hace commit, push ni deploy.

Uso (desde ~/logodemocracy_tech):
  python3 instalar_menu_e_inicio.py          instala
  python3 instalar_menu_e_inicio.py --undo   deshace
"""
import datetime, json, os, re, shutil, sys

BK = ".backup_menu_inicio"
MARK = {"TH5": ("/*TH5-START*/", "/*TH5-END*/"), "PC": ("/*PC-START*/", "/*PC-END*/")}
PAGES = {"archive-template.html": "Academia", "logos.html": "Logos", "sophia.html": "Sophia", "rey-filosofo.html": "Rey Fil&oacute;sofo"}
ITEMS = [("/pages/archive-template.html", "Academia", "Biblioteca para leer y comprender"),
         ("/pages/logos.html", "Logos", "Entender un desacuerdo"),
         ("/pages/sophia.html", "Sophia", "Examinar tu razonamiento"),
         ("/pages/rey-filosofo.html", "Rey Fil&oacute;sofo", "Tutor personal y tu biblioteca")]
BOTON = ('<div class="theme-switch"><button type="button" class="theme-cycle" data-theme-cycle '
         'aria-label="Cambiar color de la p&aacute;gina"><span class="ts-dot" aria-hidden="true"></span>'
         '<span>Color</span><span class="ts-live" role="status" aria-live="polite"></span></button></div>')
TOOLS_BTN = ('<button type="button" class="ac-ctl ac-tools-btn" id="acToggleTools" aria-expanded="true" aria-controls="acTools">'
             '<span class="ac-long">Tutor y herramientas</span><span class="ac-short">Herramientas</span></button>')


def menu_html(pagina):
    items = ['<a role="menuitem" href="/">Inicio</a><div class="pc-sep" aria-hidden="true"></div>']
    for href, nombre, desc in ITEMS:
        act = ' aria-current="page"' if href.endswith(pagina) else ""
        items.append(f'<a role="menuitem" href="{href}"{act}>{nombre}<small>{desc}</small></a>')
    actual = [n for h, n, d in ITEMS if h.endswith(pagina)]
    cur = f'<span class="pc-cur">&middot; {actual[0]}</span>' if actual else ""
    return ('<!--PC-START--><div class="pc-menu" data-pc><button type="button" class="pc-btn" aria-haspopup="true" '
            'aria-expanded="false" aria-controls="pcList"><span>Pr&oacute;tesis cognitiva</span>' + cur +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'
            '<div class="pc-list" id="pcList" role="menu" hidden>' + "".join(items) + '</div></div><!--PC-END-->')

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

MENU_CSS = r'''/* Menu "Protesis cognitiva" + barra de una sola altura */
.pc-menu { position: relative; }
.pc-btn { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--ld-border); background: var(--ld-card); color: var(--ld-text); font: 600 14px/1 Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.pc-btn:hover, .pc-btn[aria-expanded="true"] { border-color: var(--ld-accent); }
.pc-btn:focus-visible { outline: 2px solid var(--ld-accent); outline-offset: 2px; }
.pc-btn > span { white-space: nowrap; }
.pc-btn svg { flex: none; transition: transform .15s; }
.pc-btn[aria-expanded="true"] svg { transform: rotate(180deg); }
.pc-cur { font-weight: 400; color: var(--ld-muted); }
.pc-list { position: absolute; top: calc(100% + 6px); left: 0; min-width: 280px; z-index: 1500; padding: 6px;
  background: var(--ld-card); border: 1px solid var(--ld-border); border-radius: 10px; box-shadow: 0 16px 40px rgba(0,0,0,.28); }
.pc-list[hidden] { display: none !important; }
.pc-list a { display: block; padding: 10px 12px; border-radius: 6px; color: var(--ld-text) !important; text-decoration: none !important;
  font: 600 15px/1.3 Inter, system-ui, sans-serif; }
.pc-list a small { display: block; margin-top: 2px; font-weight: 400; font-size: 13px; color: var(--ld-muted); }
.pc-list a:hover, .pc-list a:focus-visible { background: var(--ld-surface); outline: none; }
.pc-list a[aria-current] { background: var(--ld-accent-soft); color: var(--ld-accent-soft-text) !important; }
.pc-list a[aria-current] small { color: inherit; opacity: .85; }
.pc-sep { height: 1px; margin: 4px 6px; background: var(--ld-border); }

/* barra de menu: SIEMPRE una sola fila, misma altura en todas las paginas */
body .md-header, body .ac-header { flex-wrap: nowrap !important; gap: 10px 14px !important; }
body .md-right, body .ac-right { display: flex !important; flex-wrap: nowrap !important; margin-left: auto; align-items: center; gap: 8px; flex: none; }
body .md-header .brand, body .ac-header .brand { flex: none; white-space: nowrap; }
.theme-switch .theme-cycle { white-space: nowrap; }

/* boton "Tutor y herramientas" dentro de la barra de lectura de la Academia */
.ac-reading-bar .ac-tools-btn { padding: 0 14px; font-size: 14px; }
.ac-reading-bar .ac-tools-btn[aria-expanded="true"] { border-color: var(--ld-accent); }

/* inicio: misma barra de una sola fila que los modulos */
body .ix-head .ix-wrap { flex-wrap: nowrap !important; }
body .ix-head .ix-right { flex-wrap: nowrap; }

@media (max-width: 640px) {
  body .ix-head .ix-wrap { gap: 8px !important; padding-left: 10px !important; padding-right: 10px !important; }
  body .ix-head #ld-header-auth .user-menu { display: none; }
  .pc-menu { position: static; }
  .pc-list { left: 12px; right: 12px; min-width: 0; }
  .pc-cur { display: none; }
  .pc-btn { padding: 0 10px; font-size: 13px; }
  body .md-header, body .ac-header { gap: 8px !important; padding: 8px 10px !important; }
  body .md-header .brand, body .ac-header .brand, body .ix-head .ix-brand { display: none; }
  .theme-switch .theme-cycle { padding: 0; width: 44px; justify-content: center; }
  .theme-switch .theme-cycle > span:nth-child(2) { display: none; }
  body #ld-header-auth { margin-left: 0 !important; order: 0 !important; }
  body #ld-header-auth .auth-btn, body #ld-header-auth #authButton { padding: 0 10px !important; font-size: 13px !important; white-space: nowrap; }
  body .theme-switch { order: 0 !important; }
  .footer .container { width: 100% !important; max-width: 100% !important; box-sizing: border-box; padding-left: 16px; padding-right: 16px; }
}
@media (max-width: 400px) {
  body .ix-head .ix-wrap { gap: 6px !important; padding-left: 8px !important; padding-right: 8px !important; }
  .pc-btn { padding: 0 8px; font-size: 12px; gap: 4px; }
  body .md-header, body .ac-header { gap: 6px !important; padding: 8px !important; }
  body #ld-header-auth .auth-btn, body #ld-header-auth #authButton { padding: 0 8px !important; font-size: 12px !important; }
  body .md-right, body .ac-right { gap: 6px; }
}
'''

MENU_JS = r'''/* LogoDemocracia - menu desplegable "Protesis cognitiva" */
(function () {
  function init() {
    document.querySelectorAll('[data-pc]').forEach(function (m) {
      var b = m.querySelector('.pc-btn'), l = m.querySelector('.pc-list');
      if (!b || !l) return;
      var items = function () { return [].slice.call(l.querySelectorAll('a')); };
      function set(open, focus) {
        l.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && focus) { var a = l.querySelector('a[aria-current]') || items()[0]; if (a) a.focus(); }
      }
      b.addEventListener('click', function (e) { e.stopPropagation(); set(l.hidden); });
      b.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); set(true, true); } });
      l.addEventListener('keydown', function (e) {
        var it = items(), i = it.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); it[(i + 1) % it.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); it[(i - 1 + it.length) % it.length].focus(); }
        else if (e.key === 'Escape') { set(false); b.focus(); }
        else if (e.key === 'Tab') { set(false); }
      });
      document.addEventListener('click', function (e) { if (!m.contains(e.target)) set(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !l.hidden) { set(false); b.focus(); } });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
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
    .ix-right { margin-left: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

    /* botones */
    .ix-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 0 22px; border-radius: 8px; font: 600 16px/1 var(--ix-sans); cursor: pointer; border: 1px solid var(--ld-border); background: var(--ld-card); color: var(--ld-text); }
    .ix-btn:hover { border-color: var(--ld-accent); }
    .ix-btn.pri { background: var(--ld-accent); color: var(--ld-on-accent); border-color: var(--ld-accent); }
    .ix-btn.pri:hover { filter: brightness(.94); }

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
      .ix-sec { padding: 48px 0; }
      .ix-grid.g3, .ix-grid.g2 { grid-template-columns: 1fr; }
      .ix-foot .ix-wrap { grid-template-columns: 1fr; }
      .ix-lead { font-size: 18px; }
      .ix-btn { width: 100%; }
    }

    /* portada (texto original, centrada) */
    .ix-kicker { font-size: 13px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--ld-accent); margin-bottom: 14px; }
    .ix-hero h1 { font-family: var(--ix-serif); font-weight: 600; line-height: 1.1; letter-spacing: -.01em; }
    .ix-lead { font-size: 19px; color: var(--ld-muted); max-width: 34em; margin-bottom: 28px; }
    .ix-cta { display: flex; flex-wrap: wrap; gap: 12px; }
    .ix-note { margin-top: 14px; font-size: 14px; color: var(--ld-muted); }
    .ix-hero { padding: 88px 0 72px; text-align: center; }
    .ix-hero .ix-wrap { display: block; max-width: 860px; }
    .ix-hero h1 { font-size: clamp(34px, 5.6vw, 58px); margin-bottom: 22px; }
    .ix-hero .ix-lead { margin-left: auto; margin-right: auto; }
    .ix-hero .ix-cta { justify-content: center; }
    .ix-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 28px; }
    .ix-chip-link { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border: 1px solid var(--ld-border); border-radius: 999px; background: var(--ld-card); font-size: 15px; color: var(--ld-text); }
    .ix-chip-link:hover { border-color: var(--ld-accent); }
    .ix-chip-link span { color: var(--ld-accent); font-weight: 600; }

    /* fundamento */
    .ix-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-bottom: 36px; }
    .ix-cols p { margin-bottom: 14px; }
    .ix-cols p:last-child { margin-bottom: 0; }
    .ix-formula { display: grid; grid-template-columns: 1fr auto 1fr auto 1fr auto 1fr; gap: 12px; align-items: stretch; }
    .ix-fb { background: var(--ld-card); border: 1px solid var(--ld-border); border-radius: 14px; padding: 18px; }
    .ix-fb b { display: block; font-family: var(--ix-serif); font-size: 20px; margin-bottom: 6px; }
    .ix-fb span { font-size: 14px; color: var(--ld-muted); line-height: 1.5; display: block; }
    .ix-fb.res { background: var(--ld-accent); border-color: var(--ld-accent); display: flex; align-items: center; justify-content: center; text-align: center; }
    .ix-fb.res b { color: var(--ld-on-accent); margin: 0; }
    .ix-op { align-self: center; font-size: 26px; color: var(--ld-muted); }

    /* atencion */
    .ix-att { background: var(--ld-card); border: 1px solid var(--ld-border); border-radius: 18px; padding: 40px 36px; }
    .ix-att h2 { text-align: center; max-width: 18em; margin-left: auto; margin-right: auto; margin-bottom: 26px; }
    .ix-att p { margin-bottom: 14px; }
    .ix-att .ix-grid { margin: 26px 0; }
    .ix-callout { border-left: 4px solid var(--ld-accent); background: var(--ld-surface); border-radius: 0 12px 12px 0; padding: 18px 22px; margin: 26px 0; }
    .ix-callout p { margin: 0 0 10px; } .ix-callout p:last-child { margin: 0; color: var(--ld-muted); }
    .ix-q { text-align: center; font-weight: 600; font-family: var(--ix-serif); font-size: 22px; line-height: 1.35; margin-top: 26px !important; }

    /* academia */
    .ix-aca { display: grid; grid-template-columns: 1.05fr .95fr; gap: 44px; align-items: start; }
    .ix-aca h2 { max-width: 12em; }
    .ix-aca p { margin-bottom: 14px; }
    .ix-feat { list-style: none; padding: 0; margin: 18px 0 24px; display: grid; gap: 10px; }
    .ix-feat li { display: flex; gap: 12px; align-items: flex-start; font-size: 16px; }
    .ix-feat li::before { content: ""; flex: none; width: 8px; height: 8px; margin-top: 10px; border-radius: 50%; background: var(--ld-accent); }
    .ix-chat { background: var(--ld-card); border: 1px solid var(--ld-border); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,.08); }
    .ix-chat-h { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-bottom: 1px solid var(--ld-border); font-size: 14px; font-weight: 600; background: var(--ld-surface); }
    .ix-chat-h i { width: 8px; height: 8px; border-radius: 50%; background: var(--ld-accent); }
    .ix-chat-b { padding: 16px; display: grid; gap: 12px; min-height: 380px; align-content: start; }
    .ix-msg { max-width: 88%; padding: 11px 14px; border-radius: 14px; font-size: 15px; line-height: 1.55; opacity: 0; transform: translateY(8px); transition: opacity .5s, transform .5s; }
    .ix-msg.show { opacity: 1; transform: none; }
    .ix-msg.rey { background: var(--ld-surface); border: 1px solid var(--ld-border); justify-self: start; }
    .ix-msg.yo { background: var(--ld-accent); color: var(--ld-on-accent); justify-self: end; }
    .ix-chat-f { padding: 12px 16px; border-top: 1px solid var(--ld-border); font-size: 13px; color: var(--ld-muted); }

    /* biblioteca personal */
    .ix-why { max-width: 44em; margin-bottom: 36px; }
    .ix-why p { margin-bottom: 14px; }
    .ix-why p.big { font-family: var(--ix-serif); font-size: clamp(22px, 3vw, 28px); line-height: 1.3; color: var(--ld-text); }
    .ix-how { display: grid; grid-template-columns: 1.1fr .9fr; gap: 36px; align-items: start; }
    .ix-how .ix-grid { gap: 14px; }
    .ix-how .ix-card { display: grid; grid-template-columns: auto 1fr; gap: 0 16px; align-items: start; }
    .ix-how .ix-num { margin: 0; grid-row: span 2; }
    .ix-how .ix-card h3 { margin-bottom: 4px; }
    @media (max-width: 860px) {
      .ix-hero { padding: 48px 0 44px; }
      .ix-cols, .ix-aca, .ix-how { grid-template-columns: 1fr; gap: 28px; }
      .ix-formula { grid-template-columns: 1fr; }
      .ix-op { text-align: center; line-height: 1; }
      .ix-att { padding: 26px 20px; }
      .ix-chat-b { min-height: 0; }
      .ix-chips .ix-chip-link { width: 100%; justify-content: space-between; }
    }
    @media (prefers-reduced-motion: reduce) { .ix-msg { opacity: 1; transform: none; transition: none; } }
  </style>
</head>
<body>

<header class="ix-head topbar">
  <div class="ix-wrap">
    <a href="/" class="ix-brand">LOGODEMOCRACY</a>
    <div class="pc-menu" data-pc>
        <button type="button" class="pc-btn" aria-haspopup="true" aria-expanded="false" aria-controls="pcList"><span>Pr&oacute;tesis cognitiva</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <div class="pc-list" id="pcList" role="menu" hidden>
          <a role="menuitem" href="/">Inicio</a><div class="pc-sep" aria-hidden="true"></div>
          <a role="menuitem" href="/pages/archive-template.html">Academia<small>Biblioteca para leer y comprender</small></a>
          <a role="menuitem" href="/pages/logos.html">Logos<small>Entender un desacuerdo</small></a>
          <a role="menuitem" href="/pages/sophia.html">Sophia<small>Examinar tu razonamiento</small></a>
          <a role="menuitem" href="/pages/rey-filosofo.html">Rey Fil&oacute;sofo<small>Tutor personal y tu biblioteca</small></a>
        </div>
      </div>
    <div class="ix-right">
      <div class="theme-switch"><button type="button" class="theme-cycle" data-theme-cycle aria-label="Cambiar color de la p&aacute;gina"><span class="ts-dot" aria-hidden="true"></span><span>Color</span><span class="ts-live" role="status" aria-live="polite"></span></button></div>
      <div id="ld-header-auth"></div>
    </div>
  </div>
</header>

<main>
  <section class="ix-hero" id="inicio">
    <div class="ix-wrap">
      <p class="ix-kicker ix-rv">Democracia Aumentada</p>
      <h1 class="ix-rv" style="--d:80ms">La democracia es un proceso de pensamiento colectivo.</h1>
      <p class="ix-lead ix-rv" style="--d:160ms">Tecnología e Inteligencia artificial al servicio de la deliberación, la educación y la ciudadanía.</p>
      <div class="ix-cta ix-rv" style="--d:240ms"><a class="ix-btn pri" href="#concepto">Explorar el ecosistema ↓</a></div>
      <div class="ix-chips ix-rv" style="--d:320ms">
        <a class="ix-chip-link" href="/pages/sophia.html">Desafía tu manera de pensar con Sophia <span>→</span></a>
        <a class="ix-chip-link" href="/pages/logos.html">Piensa con otros en Logos <span>→</span></a>
        <a class="ix-chip-link" href="/pages/archive-template.html">Conocer al Rey Filósofo en la Academia <span>→</span></a>
      </div>
    </div>
  </section>

  <section class="ix-sec" id="concepto">
    <div class="ix-wrap">
      <p class="ix-kicker ix-rv">Fundamento</p>
      <h2 class="ix-rv">¿Qué significa Democracia Aumentada?</h2>
      <div class="ix-cols ix-rv" style="margin-top:26px">
        <div>
          <p>La democracia es, en su esencia, un proceso de comunicación colectiva. Las tecnologías que median esa comunicación determinan las formas en que los ciudadanos deliberan, aprenden y deciden.</p>
          <p>La inteligencia artificial no reemplaza al ciudadano. Aumenta sus capacidades cognitivas: ayuda a comprender argumentos complejos, detecta manipulación, facilita el diálogo y estructura el conocimiento compartido.</p>
          <p><b>Una democracia que aprende es una democracia que mejora.</b></p>
        </div>
        <div>
          <p>LogoDemocracy propone una infraestructura filosófica y tecnológica para que las instituciones, los ciudadanos y los procesos de toma de decisión evolucionen juntos.</p>
          <p>No es una herramienta de eficiencia. Es un sistema de pensamiento colectivo asistido, diseñado para profundizar —no simplificar— la experiencia democrática.</p>
        </div>
      </div>
      <div class="ix-formula ix-rv" role="img" aria-label="Democracia más Educación más I.A. igual LogoDemocracy">
        <div class="ix-fb"><b>Democracia</b><span>Participación, representación, deliberación colectiva</span></div>
        <span class="ix-op" aria-hidden="true">+</span>
        <div class="ix-fb"><b>Educación</b><span>Formación continua, metacognición, ciudadanía crítica</span></div>
        <span class="ix-op" aria-hidden="true">+</span>
        <div class="ix-fb"><b>I.A.</b><span>Prótesis cognitiva, análisis del discurso, síntesis</span></div>
        <span class="ix-op" aria-hidden="true">=</span>
        <div class="ix-fb res"><b>LogoDemocracy</b></div>
      </div>
    </div>
  </section>

  <section class="ix-sec alt" id="atencion">
    <div class="ix-wrap">
      <div class="ix-att ix-rv">
        <h2>Voluntad colectiva: pensar juntos aquello que nos importa</h2>
        <p><b>Nuestra atención es limitada.</b></p>
        <p>Y nuestra atención tiene valor. Durante años hemos construido tecnologías cada vez más eficientes para capturarla, fragmentarla y mantenerla ocupada. El problema es que cada minuto que entregamos a algo deja de estar disponible para otra cosa.</p>
        <div class="ix-grid g3">
          <div class="ix-card"><h3>Capturar</h3><p>Gran parte de la economía digital compite por conseguir unos segundos más de nuestra atención.</p></div>
          <div class="ix-card"><h3>Estimular</h3><p>Pequeños estímulos y recompensas nos mantienen desplazándonos de una cosa a otra, muchas veces sin un propósito consciente.</p></div>
          <div class="ix-card"><h3>Invertir</h3><p>Pero nuestra atención también puede utilizarse para comprender, cuestionar, imaginar y resolver aquello que nos importa.</p></div>
        </div>
        <div class="ix-callout">
          <p><b>Una red social puede utilizar nuestra atención para venderla. LogoDemocracy explora otra posibilidad: reunir nuestra atención para convertirla en inteligencia colectiva.</b></p>
          <p>Cuando muchas personas concentran su atención sobre un mismo problema, cada una puede aportar aquello que las demás no ven.</p>
        </div>
        <p>No se trata de pensar todos igual. Se trata de utilizar mejor un recurso que todos poseemos y que, precisamente por ser limitado, deberíamos decidir dónde invertir.</p>
        <p>Tal vez necesitamos menos tecnologías diseñadas para entretener nuestra atención y más tecnologías diseñadas para hacerla útil.</p>
        <p class="ix-q">¿Qué pasaría si la tecnología pudiera ayudarnos a decidir no solamente qué queremos, sino también qué merece nuestra atención?</p>
      </div>
    </div>
  </section>

  <section class="ix-sec" id="academia">
    <div class="ix-wrap ix-aca">
      <div>
        <p class="ix-kicker ix-rv">Academia</p>
        <h2 class="ix-rv">Una biblioteca con profesor incorporado</h2>
        <p class="ix-rv">La Academia es una biblioteca digital viva para aprender, comprender y desarrollar ideas. Reúne documentos de lectura de unos cinco minutos, conocimientos, herramientas y aportaciones ciudadanas en un mismo lugar, con la ayuda de inteligencia artificial para mejorar la comprensión de lectura y facilitar el aprendizaje.</p>
        <p class="ix-rv">Y tiene un profesor incorporado: el Rey Filósofo, un tutor personalizado que te explica a tu medida, con peras y manzanas. Puedes aprender sobre democracia y pensamiento crítico, descubrir cómo desarrollar tus propias ideas con inteligencia artificial, conocer los instrumentos de LogoDemocracy o publicar tus propios documentos para someterlos al análisis de Sophia.</p>
        <ul class="ix-feat ix-rv">
          <li>Aprende con bibliotecas creadas para ciudadanos</li>
          <li>Lee acompañado por el Rey Filósofo</li>
          <li>Examina tus ideas con Sophia</li>
          <li>Comparte y desarrolla tus propias ideas</li>
          <li>Aprende a pensar críticamente en el mundo digital</li>
        </ul>
        <div class="ix-cta ix-rv"><a class="ix-btn pri" href="/pages/archive-template.html">Entrar a la Academia →</a></div>
      </div>
      <div class="ix-rv" style="--d:120ms">
        <div class="ix-chat" id="ixChat" aria-label="Ejemplo de conversación con el Rey Filósofo">
          <div class="ix-chat-h"><i></i>Rey Filósofo · tutor cognitivo</div>
          <div class="ix-chat-b">
            <div class="ix-msg rey">¿Qué te gustaría aprender hoy?</div>
            <div class="ix-msg yo">¿Qué significa la pauta que conecta?</div>
            <div class="ix-msg rey">Es una idea de Gregory Bateson que nos invita a mirar cómo se relacionan las cosas. Una pauta es un patrón que se repite en esas relaciones. Por eso, para entender algo, no basta con mirar cada parte por separado: también hay que observar cómo se conectan entre sí.</div>
            <div class="ix-msg yo">¿Y eso de qué me sirve?</div>
            <div class="ix-msg rey">Te sirve para entender mejor lo que pasa a tu alrededor. Cuando algo parece complicado, puedes dejar de mirar solo cada cosa por separado y preguntarte cómo se relacionan. A veces, al mirar esas conexiones, aparece una explicación que antes no podías ver.</div>
          </div>
          <div class="ix-chat-f">Ejemplo ilustrativo de una conversación</div>
        </div>
      </div>
    </div>
  </section>

  <section class="ix-sec alt" id="biblioteca-personal">
    <div class="ix-wrap">
      <p class="ix-kicker ix-rv">Tu biblioteca personal</p>
      <h2 class="ix-rv">Crea tu propia biblioteca: cómo funciona</h2>
      <div class="ix-why ix-rv" style="margin-top:20px">
        <p class="big">Cinco minutos para detenerte y profundizar en algo.</p>
        <p>Una lectura de cinco minutos te desconecta por un rato de lo que estás haciendo y te invita a quedarte con una sola idea. No importa cuál sea: algo que te intriga, una época, un concepto, una duda. Lo que importa es decidir dónde poner tu atención y sostenerla el tiempo suficiente para comprender.</p>
        <p>En tu biblioteca personal tú eliges el tema, y el Rey Filósofo, con ayuda de la inteligencia artificial, prepara los documentos a tu medida.</p>
      </div>
      <div class="ix-how">
        <div class="ix-grid">
          <div class="ix-card ix-rv"><span class="ix-num">1</span><h3>Elige algo que te importe</h3><p>Escribe el tema y cuéntale cuánto sabes de él, para qué lo necesitas y con qué estilo prefieres leerlo.</p></div>
          <div class="ix-card ix-rv" style="--d:100ms"><span class="ix-num">2</span><h3>Recibe cinco documentos</h3><p>Cinco lecturas encadenadas de unos cinco minutos cada una, que parten desde lo más básico y destacan sus ideas fuerza.</p></div>
          <div class="ix-card ix-rv" style="--d:200ms"><span class="ix-num">3</span><h3>Lee, pregunta y piensa</h3><p>Pregúntale al Rey Filósofo lo que no entiendas, examina tu razonamiento con Sophia o contrasta posiciones en Logos.</p></div>
        </div>
        <div class="ix-rv" style="--d:150ms">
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
      <div class="ix-cta ix-rv" style="margin-top:28px"><a class="ix-btn pri" href="/pages/rey-filosofo.html">Crear mi biblioteca →</a></div>
      <p class="ix-note ix-rv">Para crear tus propios documentos necesitas iniciar sesión.</p>
    </div>
  </section>

  <section class="ix-close">
    <div class="ix-wrap">
      <blockquote class="ix-rv">La democracia no necesita ciudadanos perfectos. <span>Necesita ciudadanos que nunca dejen de aprender.</span></blockquote>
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
  if (d) { var io2 = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { d.classList.add('go'); io2.disconnect(); } }, { threshold: 0.4 }); io2.observe(d); }
  var chat = document.getElementById('ixChat');
  if (chat) {
    var msgs = [].slice.call(chat.querySelectorAll('.ix-msg'));
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || !('IntersectionObserver' in window)) { msgs.forEach(function (m) { m.classList.add('show'); }); }
    else {
      var io3 = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return; io3.disconnect();
        msgs.forEach(function (m, i) { setTimeout(function () { m.classList.add('show'); }, 600 + i * 1700); });
      }, { threshold: 0.3 });
      io3.observe(chat);
    }
  }
})();
</script>
<script src="/assets/js/menu-pc.js?v=@@V@@"></script>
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


def poner_bloque(texto, clave, contenido):
    a, b = MARK[clave]
    texto = re.sub(re.escape(a) + r".*?" + re.escape(b) + r"\s*", "", texto, flags=re.S)
    return texto.rstrip() + "\n\n" + a + "\n" + contenido + "\n" + b + "\n"


def archivos(base):
    lst = ["assets/css/themes.css", "assets/js/theme.js", "assets/js/menu-pc.js"]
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
            nuevos = []
            for rel in lst:
                src = os.path.join(base, rel)
                if os.path.isfile(src):
                    dst = os.path.join(BK, stamp, etq, rel)
                    os.makedirs(os.path.dirname(dst), exist_ok=True)
                    shutil.copy2(src, dst)
                else:
                    nuevos.append(rel)
            man[etq] = {"dir": os.path.join(BK, stamp, etq), "archivos": [r for r in lst if r not in nuevos], "nuevos": nuevos}
        # temas, menu y estilos
        escribir(os.path.join(base, "assets/js/theme.js"), THEME_JS)
        escribir(os.path.join(base, "assets/js/menu-pc.js"), MENU_JS)
        p = os.path.join(base, "assets/css/themes.css")
        t = poner_bloque(leer(p), "TH5", THEMES_ADD)
        escribir(p, poner_bloque(t, "PC", MENU_CSS))
        # paginas de modulos
        for pg in PAGES:
            ruta = os.path.join(base, "pages", pg)
            if not os.path.isfile(ruta):
                continue
            h = leer(ruta)
            h, n1 = re.subn(r'<div class="theme-switch"[^>]*>.*?</div>', lambda m: BOTON, h, count=1, flags=re.S)
            if "<!--PC-START-->" in h:
                h, n2 = re.subn(r"<!--PC-START-->.*?<!--PC-END-->", lambda m: menu_html(pg), h, count=1, flags=re.S)
            else:
                h, n2 = re.subn(r'<nav class="module-nav[^"]*"[^>]*>.*?</nav>', lambda m: menu_html(pg), h, count=1, flags=re.S)
            if not n1 or not n2:
                print(f"- {etq}/{pg}: aviso: no encontre " + ("el selector de tema " if not n1 else "") + ("la navegacion de modulos" if not n2 else ""))
            if pg == "archive-template.html":
                h = re.sub(r'<button[^>]*id="acToggleTools"[^>]*>.*?</button>\s*', "", h, flags=re.S)
                h, n3 = re.subn(r'(<span class="ac-muted ac-grow">Lectura</span>)', lambda m: m.group(1) + "\n        " + TOOLS_BTN, h, count=1)
                if not n3:
                    print(f"- {etq}/{pg}: aviso: no encontre la barra de lectura; el boton Tutor y herramientas no se movio.")
            h = re.sub(r"(themes\.css)\?v=[^\"']*", r"\1?v=" + stamp, h)
            h = re.sub(r"(theme\.js)\?v=[^\"']*", r"\1?v=" + stamp, h)
            h = re.sub(r'\s*<script[^>]*menu-pc\.js[^>]*></script>', "", h)
            h = re.sub(r'(<script[^>]*theme\.js[^>]*></script>)', lambda m: m.group(1) + f'\n  <script src="/assets/js/menu-pc.js?v={stamp}" defer></script>', h, count=1)
            escribir(ruta, h)
        if os.path.isfile(os.path.join(base, "index.html")):
            escribir(os.path.join(base, "index.html"), INDEX.replace("@@V@@", stamp))
        hecho.append(etq)
    if not hecho:
        sys.exit("No se instalo nada: ejecuta dentro de ~/logodemocracy_tech.")
    os.makedirs(BK, exist_ok=True)
    json.dump(man, open(os.path.join(BK, "ultimo.json"), "w"))
    print("Listo. Nuevo inicio, menu Protesis cognitiva y barra de una sola altura instalados en:", ", ".join(hecho))
    print("Para deshacer: python3 instalar_menu_e_inicio.py --undo")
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
        for rel in info.get("nuevos", []):
            try:
                os.remove(os.path.join(base, rel))
            except OSError:
                pass
    os.remove(os.path.join(BK, "ultimo.json"))
    print("Deshecho: archivos originales restaurados.")


if __name__ == "__main__":
    deshacer() if "--undo" in sys.argv else instalar()
