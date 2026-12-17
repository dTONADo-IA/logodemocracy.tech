/* LogoDemocracia - Academia v2 */
(function () {
  "use strict";
  var KEY = "ld-ac", WIDE = 820, NARROW = 680;
  var S = { fs: 18, wide: false, lib: null, tools: null };
  try { var v = JSON.parse(localStorage.getItem(KEY) || "{}"); for (var k in S) if (v[k] !== undefined) S[k] = v[k]; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var $ = function (id) { return document.getElementById(id); };
  var mobile = function () { return window.matchMedia("(max-width: 1024px)").matches; };

  function init() {
    var body = document.body, root = document.documentElement.style;
    body.classList.add("ac");
    var lib = $("acLib"), tools = $("acTools"), content = $("content"), tree = $("tree");
    if (!lib || !tools || !content) return;

    var backdrop = document.createElement("div");
    backdrop.className = "ac-backdrop"; backdrop.addEventListener("click", function () { setLib(false); });
    body.appendChild(backdrop);

    // medir la cabecera fija para que los paneles queden debajo
    function medir() { var s = $("acSticky"); if (s) root.setProperty("--ac-head", s.offsetHeight + "px"); }
    medir(); window.addEventListener("resize", medir);

    function aplicarLectura() {
      root.setProperty("--ac-fs", S.fs + "px");
      root.setProperty("--ac-w", (S.wide ? WIDE : NARROW) + "px");
      var b = $("acWidthBtn"); if (b) b.textContent = S.wide ? "Ancho: amplio" : "Ancho: cómodo";
    }
    aplicarLectura();

    // ---- biblioteca ----
    function setLib(open, persist) {
      lib.classList.toggle("collapsed", !open);
      var t = $("acToggleLib"); if (t) t.setAttribute("aria-expanded", open ? "true" : "false");
      body.classList.toggle("ac-lib-open", open && mobile());
      if (persist !== false && !mobile()) { S.lib = open; save(); }
    }
    function setTools(open, persist) {
      tools.classList.toggle("is-hidden", !open);
      var t = $("acToggleTools"); if (t) t.setAttribute("aria-expanded", open ? "true" : "false");
      if (persist !== false && !mobile()) { S.tools = open; save(); }
    }
    var libInicial = mobile() ? false : (S.lib === null ? true : !!S.lib);
    var toolsInicial = mobile() ? false : (S.tools === null ? true : !!S.tools);
    setLib(libInicial, false); setTools(toolsInicial, false);
    $("acToggleLib").addEventListener("click", function () { setLib(lib.classList.contains("collapsed")); });
    $("acHideLib").addEventListener("click", function () { setLib(false); });
    $("acToggleTools").addEventListener("click", function () { setTools(tools.classList.contains("is-hidden")); });
    $("acHideTools").addEventListener("click", function () { setTools(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) setLib(lib.classList.contains("collapsed"));
      if (e.key === "Escape" && mobile() && !lib.classList.contains("collapsed")) setLib(false);
    });

    // ---- arbol: quitar emojis, marcar activo ----
    var emoji = /^[\s\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]+/u, lastTitle = "";
    function limpiarArbol() {
      if (!tree) return;
      tree.querySelectorAll("summary, .file").forEach(function (el) {
        var n = el.firstChild; while (n && n.nodeType !== 3) n = n.nextSibling;
        if (n && emoji.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(emoji, "");
      });
    }
    limpiarArbol();
    if (window.MutationObserver && tree) {
      var busyT = false;
      new MutationObserver(function () { if (busyT) return; busyT = true; limpiarArbol(); busyT = false; }).observe(tree, { childList: true, subtree: true });
      tree.addEventListener("click", function (e) {
        var f = e.target.closest && e.target.closest(".file");
        if (!f) return;
        tree.querySelectorAll(".file.is-active").forEach(function (x) { x.classList.remove("is-active"); });
        f.classList.add("is-active"); lastTitle = f.textContent.trim();
        if (mobile()) setLib(false);
      });
    }

    // ---- controles de lectura ----
    $("acBar").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-a]"); if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "menos") S.fs = Math.max(16, S.fs - 2);
      if (a === "mas") S.fs = Math.min(24, S.fs + 2);
      if (a === "ancho") S.wide = !S.wide;
      aplicarLectura(); save(); progreso();
    });

    // ---- contenido del documento ----
    var el = { welcome: $("acWelcome"), bar: $("acBar"), crumb: $("acCrumb"), crumbDoc: $("acCrumbDoc"), title: $("acTitle"),
      meta: $("acMeta"), steps: $("acSteps"), comp: $("acComp"), answer: $("acAnswer"),
      prog: $("acProgressFill"), pbar: $("acProgBar"), ptext: $("acProgText") };
    var docKey = "", minutos = 0, busy = false;

    function procesar() {
      if (busy) return; busy = true;
      try {
        var h1 = content.querySelector("h1"), titulo = "";
        if (h1) { titulo = h1.textContent.trim(); h1.parentNode.removeChild(h1); }
        var txt = (content.innerText || "").trim();
        var palabras = txt ? txt.split(/\s+/).length : 0, hay = palabras >= 15;
        [el.bar, el.crumb, el.title, el.meta, el.steps, el.comp].forEach(function (n) { n.hidden = !hay; });
        el.welcome.hidden = hay;
        if (hay) {
          var t = titulo || lastTitle || "Documento";
          el.title.textContent = t; el.crumbDoc.textContent = t;
          minutos = Math.max(1, Math.round(palabras / 200));
          el.meta.innerHTML = "<span>" + minutos + " min de lectura</span><span>" + palabras + " palabras</span>";
          if (docKey !== t) {
            docKey = t;
            try { el.answer.value = localStorage.getItem("ld-ac-r:" + t) || ""; } catch (e) { el.answer.value = ""; }
            window.scrollTo(0, 0);
          }
        } else { docKey = ""; minutos = 0; }
        progreso();
      } finally { busy = false; }
    }
    if (window.MutationObserver) new MutationObserver(procesar).observe(content, { childList: true });
    procesar();

    // ---- progreso de lectura ----
    function progreso() {
      var r = content.getBoundingClientRect(), vh = window.innerHeight || 800;
      var total = r.height - vh * 0.5, p = 0;
      if (minutos > 0 && total > 0) p = Math.max(0, Math.min(1, (-r.top + vh * 0.2) / total));
      var pct = Math.round(p * 100);
      el.prog.style.width = pct + "%"; el.pbar.style.width = pct + "%";
      el.ptext.textContent = minutos > 0
        ? "Leíste " + pct + "% · " + (pct >= 98 ? "terminaste" : "quedan unos " + Math.max(1, Math.round(minutos * (1 - p))) + " min")
        : "Elige un documento para empezar.";
      var sec = el.comp.getBoundingClientRect().top < vh * 0.6 && !el.comp.hidden;
      el.steps.querySelectorAll("button").forEach(function (b) {
        var on = (b.getAttribute("data-step") === (sec ? "comprender" : "leer"));
        b.classList.toggle("is-on", on); if (on) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
    }
    window.addEventListener("scroll", progreso, { passive: true });
    window.addEventListener("resize", progreso);

    // ---- pasos ----
    el.steps.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-step]"); if (!b) return;
      var s = b.getAttribute("data-step");
      if (s === "leer") window.scrollTo({ top: 0, behavior: "smooth" });
      if (s === "comprender") el.comp.scrollIntoView({ behavior: "smooth", block: "start" });
      if (s === "sophia") abrirSophia();
    });
    function abrirSophia() {
      if (typeof window.openAcademySophiaModal === "function") window.openAcademySophiaModal();
    }
    var sb = $("sophia-score-block");
    if (sb) {
      sb.addEventListener("click", abrirSophia);
      sb.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirSophia(); } });
    }

    // ---- comprension ----
    el.answer.addEventListener("input", function () {
      if (docKey) { try { localStorage.setItem("ld-ac-r:" + docKey, el.answer.value); } catch (e) {} }
    });
    $("acBack").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    $("acReview").addEventListener("click", function () {
      var txt = el.answer.value.trim();
      try {
        if (window.AcademyCartero && typeof window.AcademyCartero.open === "function") {
          window.AcademyCartero.open();
          setTimeout(function () {
            var q = $("academy-cartero-question");
            if (q && txt) {
              q.value = "Mi respuesta a «¿Cuál es la idea central de este texto?»: " + txt + " — ¿La comprendí bien?";
              q.dispatchEvent(new Event("input", { bubbles: true }));
            }
            window.scrollTo({ top: 0, behavior: "smooth" });
          }, 150);
        }
      } catch (e) {}
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
