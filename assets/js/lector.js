/* LogoDemocracia - lector Academia */
(function () {
  "use strict";
  var KEY = "ld-lector", WIDTHS = [600, 720, 920], NAMES = {600: "Estrecho", 720: "Normal", 920: "Ancho"};
  var S = { size: 19, width: 720 };
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (v.size >= 15 && v.size <= 26) S.size = v.size;
      if (WIDTHS.indexOf(v.width) > -1) S.width = v.width;
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function apply(label) {
    var r = document.documentElement.style;
    r.setProperty("--lector-size", S.size + "px");
    r.setProperty("--lector-width", S.width + "px");
    if (label) label.textContent = NAMES[S.width];
  }

  function init() {
    var scroller = document.querySelector(".document-content");
    var content = document.getElementById("content");
    var doc = document.querySelector(".document");
    if (!scroller || !content || !doc || document.querySelector(".lector-bar")) return;
    load();

    var bar = document.createElement("div");
    bar.className = "lector-bar";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Controles de lectura");
    bar.innerHTML =
      '<span class="lector-time" aria-live="polite"></span>' +
      '<button type="button" data-a="menos" aria-label="Texto más pequeño">A−</button>' +
      '<button type="button" data-a="mas" aria-label="Texto más grande">A+</button>' +
      '<button type="button" data-a="ancho" aria-label="Cambiar ancho de lectura">↔ <span class="lector-ancho"></span></button>';
    scroller.insertBefore(bar, content);
    var timeEl = bar.querySelector(".lector-time");
    var anchoEl = bar.querySelector(".lector-ancho");
    apply(anchoEl);

    bar.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-a]");
      if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "menos") S.size = Math.max(15, S.size - 1);
      if (a === "mas") S.size = Math.min(26, S.size + 1);
      if (a === "ancho") S.width = WIDTHS[(WIDTHS.indexOf(S.width) + 1) % WIDTHS.length];
      apply(anchoEl); save(); progreso();
    });

    var prog = document.createElement("div");
    prog.className = "lector-progress";
    prog.setAttribute("aria-hidden", "true");
    doc.insertBefore(prog, doc.firstChild);

    // Avance sobre el TEXTO (sirve si scrollea la ventana o un contenedor interno)
    function progreso() {
      var r = content.getBoundingClientRect(), vh = window.innerHeight || 800;
      var total = r.height - vh * 0.5;
      var p = total > 0 ? (-r.top + vh * 0.2) / total : 0;
      prog.style.width = Math.max(0, Math.min(1, p)) * 100 + "%";
    }
    function tiempo() {
      var txt = (content.innerText || "").trim();
      var palabras = txt ? txt.split(/\s+/).length : 0;
      timeEl.textContent = palabras < 40 ? "Elige un documento de la biblioteca"
        : "≈ " + Math.max(1, Math.round(palabras / 200)) + " min de lectura";
      progreso();
    }
    window.addEventListener("scroll", progreso, { passive: true, capture: true });
    window.addEventListener("resize", progreso);
    if (window.MutationObserver) new MutationObserver(tiempo).observe(content, { childList: true, subtree: true });
    tiempo();

    // Biblioteca: recordar plegado + teclado
    var sb = document.querySelector(".sidebar"), tg = document.querySelector(".sidebar-toggle");
    if (sb && tg) {
      tg.setAttribute("role", "button"); tg.setAttribute("tabindex", "0");
      tg.setAttribute("aria-label", "Mostrar u ocultar la biblioteca");
      var estado = function () {
        tg.setAttribute("aria-expanded", sb.classList.contains("collapsed") ? "false" : "true");
      };
      try {
        var st = localStorage.getItem("ld-sidebar");
        if (st === "1" && !sb.classList.contains("collapsed")) { sb.classList.add("collapsed"); tg.textContent = "▸"; }
        if (st === "0" && sb.classList.contains("collapsed") && window.innerWidth > 1024) { sb.classList.remove("collapsed"); tg.textContent = "◂"; }
      } catch (e) {}
      estado();
      tg.addEventListener("click", function () {
        setTimeout(function () {
          estado();
          try { localStorage.setItem("ld-sidebar", sb.classList.contains("collapsed") ? "1" : "0"); } catch (e) {}
        }, 0);
      });
      tg.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tg.click(); }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) tg.click();
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
