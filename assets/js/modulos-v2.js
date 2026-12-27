/* LogoDemocracia - modulos v2 */
(function () {
  "use strict";
  var KEY = "ld-md-nav";
  var $ = function (id) { return document.getElementById(id); };
  var mobile = function () { return window.matchMedia("(max-width: 1024px)").matches; };
  function init() {
    var nav = $("mdNav"), btn = $("mdToggleNav"), body = document.body, cerrado = body.hasAttribute("data-nav-cerrado"); // la página parte con el panel cerrado
    if (!nav || !btn) return;
    var bd = document.createElement("div"); bd.className = "md-backdrop";
    bd.addEventListener("click", function () { set(false); }); body.appendChild(bd);
    function medir() { var s = $("mdSticky"); if (s) document.documentElement.style.setProperty("--md-head", s.offsetHeight + "px"); }
    medir(); window.addEventListener("resize", medir);
    function set(open, persist) {
      nav.classList.toggle("collapsed", !open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      body.classList.toggle("md-nav-open", open && mobile());
      if (persist !== false && !mobile() && !cerrado) { try { localStorage.setItem(KEY, open ? "1" : "0"); } catch (e) {} }
    }
    var ini = true;
    if (mobile() || cerrado) ini = false; else { try { ini = localStorage.getItem(KEY) !== "0"; } catch (e) {} }
    set(ini, false);
    btn.addEventListener("click", function () { set(nav.classList.contains("collapsed")); });
    nav.addEventListener("click", function (e) {
      if (mobile() && e.target.closest && e.target.closest("[class*='nav-item']")) set(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) set(nav.classList.contains("collapsed"));
      if (e.key === "Escape" && mobile() && !nav.classList.contains("collapsed")) set(false);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
