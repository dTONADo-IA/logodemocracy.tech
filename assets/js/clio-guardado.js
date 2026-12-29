/* Clío · autoguardado de las investigaciones de la persona.
   El 29 de diciembre de 2026 una llamada de WhatsApp cerró la pestaña y se perdió una investigación entera. Desde entonces:
     1. Cada cambio queda al instante en el equipo (localStorage), con varias investigaciones a la vez.
     2. Con sesión iniciada sube además a la cuenta, unos segundos después, y se puede seguir en otro equipo.
   Cada investigación tiene dueño: en un teléfono compartido nadie ve la de otra cuenta. Las hechas sin sesión pasan a la cuenta al iniciarla.
   Manda siempre la versión más nueva. Lo que no alcanzó a subir se sube la próxima vez. */
window.ClioGuardado = function (c) {
  'use strict';
  var INDICE = 'clio-guardadas', DATO = 'clio-guardada-', EN_EQUIPO = 12, reloj = null, enCurso = null, avisos = [], ultima = { ok: false, cuenta: false };
  function yo() { try { return c.token() && LDIdentityProvider.getUserId() || ''; } catch (e) { return ''; } }
  // Un nombre corto y fijo para cada pregunta.
  function clave(q) { var a = 5381, b = 52711, i, x; q = q.toLowerCase(); for (i = 0; i < q.length; i++) { x = q.charCodeAt(i); a = (a * 33 ^ x) >>> 0; b = (b * 31 ^ x) >>> 0; } return 'q' + a.toString(36) + b.toString(36); }
  function indice() { try { var l = JSON.parse(localStorage.getItem(INDICE)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function ponIndice(l) { try { localStorage.setItem(INDICE, JSON.stringify(l)); return true; } catch (e) { return false; } }
  function sitio(x) { return DATO + (x.due || 'sin') + '-' + x.k; }
  function de(l, k, due) { return l.filter(function (x) { return x.k === k && x.due === due; })[0]; }
  function suelta(x) { try { localStorage.removeItem(sitio(x)); } catch (e) {} }
  function viejas(l, menos) { return l.filter(function (x) { return x !== menos && !x.borrada && !x.lejos; }).sort(function (a, b) { return (a.sub >= a.ts ? 0 : 1) - (b.sub >= b.ts ? 0 : 1) || a.ts - b.ts; }); }
  // Hacer espacio: primero lo que ya está en la cuenta, que no se pierde.
  function espacio(l, x) { var v = viejas(l, x)[0]; if (!v) return false; suelta(v); if (v.sub >= v.ts) v.lejos = true; else l.splice(l.indexOf(v), 1); return true; }
  function guardar(R, resumen) {
    var u = yo(), l = indice(), k = clave(R.q), due = u || R.due || '', x = de(l, k, due), t, n = 0; R.due = due;
    if (!x) { x = { k: k, due: due, q: R.q }; l.push(x); }
    x.ts = R.ts = Math.max(Date.now(), (x.ts || 0) + 1); x.lejos = x.borrada = false; Object.keys(resumen).forEach(function (i) { x[i] = resumen[i]; });
    t = c.texto(R); ultima.ok = false;
    while (n++ < 14) { try { localStorage.setItem(sitio(x), t); ultima.ok = true; break; } catch (e) { if (!espacio(l, x)) break; } }
    while (viejas(l, x).length >= EN_EQUIPO && espacio(l, x)) { /* deja las más nuevas */ }
    if (ultima.ok) ultima.ok = ponIndice(l); ultima.cuenta = !!u;
    if (u) { clearTimeout(reloj); reloj = setTimeout(subir, 4000); }
  }
  function leer(q) { var x = de(indice(), clave(q), yo()); if (!x || x.borrada || x.lejos) return null; try { return JSON.parse(localStorage.getItem(sitio(x))); } catch (e) { return null; } }
  // Está guardada, pero en una cuenta que no tiene la sesión abierta.
  function ajena(q) { var k = clave(q); return !yo() && indice().some(function (x) { return x.k === k && x.due && !x.borrada; }); }
  function lista() { var u = yo(); return indice().filter(function (x) { return x.due === u && !x.borrada; }).sort(function (a, b) { return b.ts - a.ts; }); }
  function hayAjenas() { return !yo() && indice().some(function (x) { return x.due && !x.borrada; }); }
  function cambia(k, due, f) { var l = indice(), x = de(l, k, due); if (x) { f(x, l); ponIndice(l); } }
  function subir() {
    clearTimeout(reloj); var u = yo(); if (!u) return Promise.resolve(); if (enCurso) return enCurso.then(subir);
    var l = indice().filter(function (x) { return x.due === u && (x.borrada || !x.lejos && !(x.sub >= x.ts)); }), va = Promise.resolve();
    if (!l.length) return va;
    l.forEach(function (x) {
      va = va.then(function () {
        if (yo() !== u) return;
        if (x.borrada) return c.api('/puzzles/' + x.k, { method: 'DELETE' }).then(function () { cambia(x.k, u, function (y, z) { z.splice(z.indexOf(y), 1); }); });
        var t = ''; try { t = localStorage.getItem(sitio(x)); } catch (e) {} if (!t) return;
        return c.api('/puzzles/' + x.k, { method: 'PUT', body: { q: x.q, ts: x.ts, titulo: x.titulo, tipo: x.tipo, ya: x.ya, de: x.de, n: x.n, p: x.p, datos: t } }).then(function () { cambia(x.k, u, function (y) { y.sub = x.ts; }); });
      }).catch(function () { /* queda pendiente para la próxima vez */ });
    });
    enCurso = va.then(function () { enCurso = null; }); return enCurso;
  }
  // Lo hecho sin sesión pasa a la cuenta; lo que está en la cuenta y no aquí, aparece en la lista.
  function adoptar(u) {
    var l = indice(); l.filter(function (x) { return !x.due; }).forEach(function (x) {
      var t = null, y = de(l, x.k, u); try { t = localStorage.getItem(sitio(x)); } catch (e) {} if (!t) return; if (y && y.ts >= x.ts) { suelta(x); l.splice(l.indexOf(x), 1); return; }
      suelta(x); if (y) { suelta(y); l.splice(l.indexOf(y), 1); } x.due = u; x.sub = 0; try { localStorage.setItem(sitio(x), t); } catch (e) { x.due = ''; try { localStorage.setItem(sitio(x), t); } catch (e2) {} }
    }); ponIndice(l);
  }
  function sincronizar() {
    var u = yo(); if (!u) return Promise.resolve(false); adoptar(u);
    return c.api('/puzzles').then(function (r) {
      if (yo() !== u) return false; var l = indice(), hay = {};
      (r || []).forEach(function (s) {
        hay[s.k] = 1; var x = de(l, s.k, u); if (x && (x.borrada || x.ts >= s.ts)) return; if (!x) { x = { k: s.k, due: u }; l.push(x); } else suelta(x);
        ['q', 'ts', 'titulo', 'tipo', 'ya', 'de', 'n', 'p'].forEach(function (i) { x[i] = s[i]; }); x.sub = s.ts; x.lejos = true;
      });
      // Se borró desde otro equipo: aquí también se va, salvo que tenga cambios sin subir.
      l = l.filter(function (x) { if (x.due !== u || hay[x.k] || x.borrada || !(x.sub >= x.ts)) return true; suelta(x); return false; });
      ponIndice(l); subir(); avisos.forEach(function (f) { f(); }); return true;
    }).catch(function () { return false; });
  }
  // Trae de la cuenta una que no está en este equipo.
  function traer(q) {
    var u = yo(), k = clave(q); if (!u) return Promise.resolve(null);
    return c.api('/puzzles/' + k).then(function (s) { var R = JSON.parse(s.datos); if (!R || R.q !== q || yo() !== u) return null; R.due = u; return R; }).catch(function () { return null; });
  }
  function borrar(k) { var u = yo(); cambia(k, u, function (x, l) { suelta(x); if (u && x.sub) x.borrada = true; else l.splice(l.indexOf(x), 1); }); if (u) subir(); }
  // Al salir de la pestaña (una llamada, otra aplicación) se sube de inmediato lo que esté pendiente.
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') subir(); });
  window.addEventListener('online', function () { subir(); });
  if (window.EventBus && EventBus.on) EventBus.on('auth:changed', function () { if (yo()) sincronizar(); else avisos.forEach(function (f) { f(); }); });
  return { guardar: guardar, leer: leer, traer: traer, ajena: ajena, hayAjenas: hayAjenas, lista: lista, borrar: borrar, sincronizar: sincronizar, subir: subir, alCambiar: function (f) { avisos.push(f); }, estado: function () { return ultima; } };
};
