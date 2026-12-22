/* Principia Matemática · Taller de ejercicios · capítulos 4 a 11
 * Funciones, razón de cambio, límites, derivada, reglas, optimizar, integral y teorema fundamental.
 * Misma estructura que principia-taller.js: subtemas con tres niveles (Básico, Intermedio, Desafío).
 * Se registra en window.PrincipiaTaller.
 */
(function () {
  'use strict';
  if (!window.PrincipiaTaller || !window.PrincipiaTaller.registrar) return;

  window.PrincipiaTaller.registrar(function (K) {
    var rnd = K.rnd, pick = K.pick, T = K.T, par = K.par, gcd = K.gcd, opcion = K.opcion, poly = K.poly, fx = K.fmtTex;

    function nz(a, b) { var v; do { v = rnd(a, b); } while (v === 0); return v; }
    function num(enunciado, formula, respuesta, errores, pistas, solucion) {
      return { enunciado: enunciado, formula: formula, tipo: 'num', respuesta: respuesta, errores: errores || [], pistas: pistas, solucion: solucion };
    }
    /* fracción reducida en tex */
    function fr(n, d) {
      var g = gcd(n, d); n /= g; d /= g; if (d < 0) { n = -n; d = -d; }
      return d === 1 ? String(n) : (n < 0 ? '-' : '') + '\\frac{' + Math.abs(n) + '}{' + d + '}';
    }
    /* «x - p» con el signo correcto */
    function xm(p) { return p === 0 ? 'x' : p < 0 ? 'x + ' + (-p) : 'x - ' + p; }
    function xp(p) { return xm(-p); }
    function lin(m, b) { return poly([[m, 'x'], [b, '']]); }
    /* Traducción (assets/js/i18n.js): el texto en español es la clave; sin catálogo queda en español. */
    function tx(s, vals) {
      var L = window.LDI18N, r = (L && typeof L.t === 'function') ? L.t(s, s) : s;
      return vals ? String(r).replace(/\{(\d+)\}/g, function (m, n) { return n in vals ? String(vals[n]) : m; }) : r;
    }
    function FR() { return ' ' + tx('Puedes responder con fracción (ej.: 8/3).'); }
    function pesos(x) { return '$' + String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

    return {
      /* ═════════════ Capítulo 4 · Funciones ═════════════ */
      funciones: [
        { id: 'evaluar', nombre: 'Evaluar una función', niveles: [
          [function () {
            var a = nz(-6, 6), b = rnd(-9, 9), x = rnd(1, 6), r = a * x + b;
            return num(tx('La máquina f recibe x y entrega f(x). ¿Cuánto entrega si le das {0}?', [x]), 'f(x) = ' + lin(a, b) + '\\\\ f(' + x + ') = \\;?', r,
              [{ v: a + x + b, msg: tx('{0} significa {1} por x, no {1} más x.', [T(a + 'x'), a]) }],
              [tx('Escribe {0} en cada lugar donde dice x.', [x]), b < 0 ? tx('{0}; ahora réstale {1}.', [T(a + '\\cdot ' + x + ' = ' + a * x), -b]) : tx('{0}; ahora súmale {1}.', [T(a + '\\cdot ' + x + ' = ' + a * x), b])],
              T('f(' + x + ') = ' + a + '\\cdot ' + x + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r));
          }],
          [function () {
            var b = nz(-5, 5), c = rnd(-9, 9), x = nz(-4, -1), r = x * x + b * x + c;
            return num(tx('Evalúa con cuidado: el número es negativo. Usa paréntesis al reemplazar.'), 'f(x) = ' + poly([[1, 'x^2'], [b, 'x'], [c, '']]) + '\\\\ f(' + x + ') = \\;?', r,
              [{ v: -(x * x) + b * x + c, msg: tx('{0} es positivo: menos por menos da más.', [T(par(x) + '^2')]) }],
              [tx('Reemplaza con paréntesis: {0}.', [T(par(x) + '^2 ' + (b < 0 ? '-' : '+') + ' ' + Math.abs(b) + '\\cdot' + par(x) + (c ? (c < 0 ? ' - ' + (-c) : ' + ' + c) : ''))]), tx('{0} y {1}.', [T(par(x) + '^2 = ' + x * x), T(b + '\\cdot' + par(x) + ' = ' + b * x)])],
              T('f(' + x + ') = ' + x * x + ' ' + (b * x < 0 ? '- ' + (-b * x) : '+ ' + b * x) + (c ? (c < 0 ? ' - ' + (-c) : ' + ' + c) : '') + ' = ' + r));
          }],
          [function () {
            var a = nz(-4, 5), b = rnd(-6, 6), k = nz(-3, 3), gk = k * k, r = a * gk + b, mal = Math.pow(a * k + b, 2);
            if (mal === r) { b += 1; r = a * gk + b; mal = Math.pow(a * k + b, 2); }
            return num(tx('Dos máquinas en cadena: primero g, después f. ¿Cuánto sale?'), 'f(x) = ' + lin(a, b) + '\\\\ g(x) = x^2\\\\ f(g(' + k + ')) = \\;?', r,
              [{ v: mal, msg: tx('Aplicaste primero f y después g. En {0} se empieza por dentro: primero g.', [T('f(g(x))')]) }],
              [tx('Se resuelve de adentro hacia afuera: primero {0}.', [T('g(' + k + ')')]), tx('{0}. Ahora calcula {1}.', [T('g(' + k + ') = ' + par(k) + '^2 = ' + gk), T('f(' + gk + ')')])],
              tx('{0}, entonces {1}.', [T('g(' + k + ') = ' + gk), T('f(' + gk + ') = ' + a + '\\cdot ' + gk + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r)]));
          }]
        ] },
        { id: 'ecuaciones', nombre: 'Al revés: ¿qué x da ese resultado?', niveles: [
          [function () {
            var b = nz(-9, 12), x = rnd(-5, 12), c = x + b;
            return num(tx('¿Qué número x hay que darle a la máquina para que entregue {0}?', [c]), 'f(x) = ' + xp(b) + '\\\\ f(x) = ' + c, x,
              [{ v: c + b, msg: tx('Para deshacer la máquina se hace la operación contraria.') }],
              [tx('Plantea la ecuación {0}.', [T(xp(b) + ' = ' + c)]), b > 0 ? tx('Resta {0} a ambos lados.', [b]) : tx('Suma {0} a ambos lados.', [-b])],
              T(xp(b) + ' = ' + c) + ' ⇒ ' + T('x = ' + x) + '.');
          }],
          [function () {
            var a = nz(-5, 6), x = nz(-6, 8), b = rnd(-10, 10), c = a * x + b;
            return num(tx('¿Qué número x hace que la máquina entregue {0}?', [c]), 'f(x) = ' + lin(a, b) + '\\\\ f(x) = ' + c, x,
              [{ v: (c + b) / a, msg: tx('Para deshacer {0} se hace lo contrario.', [b < 0 ? '«−' + (-b) + '»' : '«+' + b + '»']) }, { v: c - b, msg: tx('Vas bien: falta dividir por {0}.', [par(a)]) }],
              [tx('Plantea {0}.', [T(lin(a, b) + ' = ' + c)]), b < 0 ? tx('Deja sola la x: primero suma {0} y después divide por {1}.', [-b, par(a)]) : tx('Deja sola la x: primero resta {0} y después divide por {1}.', [b, par(a)])],
              T(a + 'x = ' + (c - b)) + ' ⇒ ' + T('x = ' + (c - b) + '\\div' + par(a) + ' = ' + x) + '.');
          }],
          [function () {
            var p = rnd(-6, 5), q = rnd(p + 1, 8);
            return num(tx('La función se anula (entrega 0) en dos valores de x. Escribe el mayor.'), 'f(x) = (' + xm(p) + ')(' + xm(q) + ')', q,
              [{ v: -q, msg: tx('Revisa el signo: {0} vale cero cuando x = {1}.', [T(xm(q)), q]) }, { v: p, msg: tx('Ese es el menor de los dos.') }],
              [tx('Un producto vale cero cuando alguno de sus factores vale cero.'), tx('{0} o {1}.', [T(xm(p) + ' = 0'), T(xm(q) + ' = 0')])],
              tx('Los ceros son {0} y {1}; el mayor es {2}.', [T('x = ' + p), T('x = ' + q), q]));
          }]
        ] },
        { id: 'leerlineal', nombre: 'Leer una función lineal', niveles: [
          [function () {
            var m = nz(-5, 5), n = rnd(-9, 9);
            return num(tx('¿En qué altura corta esta recta al eje vertical? (es decir, ¿cuánto vale f(0)?)'), 'f(x) = ' + lin(m, n), n,
              [{ v: m, msg: tx('Ese número es la pendiente: dice cuánto sube por cada paso, no dónde corta.') }],
              [tx('El eje vertical es donde x = 0.'), T('f(0) = ' + m + '\\cdot 0' + (n < 0 ? ' - ' + (-n) : ' + ' + n)) + '.'],
              tx('{0}: la recta corta el eje vertical en {1}.', [T('f(0) = ' + n), n]));
          }],
          [function () {
            var m = nz(-6, 6), n = rnd(-8, 8);
            return opcion(tx('¿Qué hace esta función a medida que x crece?'), 'f(x) = ' + lin(m, n),
              m > 0 ? tx('Sube: cada vez que x aumenta en 1, f aumenta en {0}', [m]) : tx('Baja: cada vez que x aumenta en 1, f disminuye en {0}', [-m]),
              [m > 0 ? tx('Baja: cada vez que x aumenta en 1, f disminuye en {0}', [m]) : tx('Sube: cada vez que x aumenta en 1, f aumenta en {0}', [-m]), tx('Sube y baja: depende del valor de {0}', [n])],
              [tx('Mira el número que acompaña a la x: es la pendiente.'), tx('Pendiente positiva sube; negativa baja.')],
              m > 0 ? tx('La pendiente es {0}: positiva, la recta sube.', [m]) : tx('La pendiente es {0}: negativa, la recta baja.', [m]),
              [tx('Fíjate en el signo de {0}.', [m]), tx('El número suelto solo dice dónde corta el eje; una recta no cambia de dirección.')]);
          }],
          [function () {
            var m = nz(-5, 5), x0 = nz(-6, 6), n = -m * x0;
            return num(tx('¿En qué valor de x corta esta recta al eje horizontal? (donde f(x) = 0)'), 'f(x) = ' + lin(m, n), x0,
              [{ v: -x0, msg: tx('Revisa el signo al despejar.') }, { v: n, msg: tx('Ese es el corte con el eje vertical. Ahora busca dónde f vale 0.') }],
              [tx('Plantea {0}.', [T(lin(m, n) + ' = 0')]), tx('Despeja: {0}.', [T(m + 'x = ' + (-n))])],
              T(m + 'x = ' + (-n)) + ' ⇒ ' + T('x = ' + x0) + '.');
          }]
        ] },
        { id: 'modelar', nombre: 'Modelar con funciones', niveles: [
          [function () {
            var base = pick([5, 8, 10, 12]) * 1000, p = pick([1, 2, 3, 4]) * 1000;
            return opcion(tx('Un plan de celular cobra {0} fijos al mes y {1} por cada GB extra. ¿Qué función da el costo C según los GB extra g?', [pesos(base), pesos(p)]), null,
              T('C(g) = ' + base + ' + ' + p + 'g'), [T('C(g) = ' + p + ' + ' + base + 'g'), T('C(g) = ' + (base + p) + 'g')],
              [tx('Lo fijo se paga una vez; lo que depende de g se multiplica por g.'), tx('Si g = 0, debes pagar solo el cargo fijo.')],
              tx('{0}: el cargo fijo más {1} por cada GB.', [T('C(g) = ' + base + ' + ' + p + 'g'), pesos(p)]),
              [tx('Así se cobraría {0} por cada GB.', [pesos(base)]), tx('Así, si no usas GB extra, pagarías $0: falta el cargo fijo.')]);
          }],
          [function () {
            var base = pick([900, 1200, 1500]), p = pick([140, 150, 160, 180]), k = pick([80, 120, 150, 200, 250]), r = base + p * k;
            return num(tx('La cuenta de luz cobra un cargo fijo de {0} más {1} por kWh. ¿Cuánto pagas (en pesos) si consumes {2} kWh?', [pesos(base), pesos(p), k]), 'C(k) = ' + base + ' + ' + p + 'k', r,
              [{ v: (base + p) * k, msg: tx('El cargo fijo se paga una sola vez, no por cada kWh.') }],
              [tx('Reemplaza k por {0}.', [k]), tx('{0}; súmale el cargo fijo.', [T(p + '\\cdot ' + k + ' = ' + p * k)])],
              tx('{0} pesos.', [T('C(' + k + ') = ' + base + ' + ' + p * k + ' = ' + r)]));
          }],
          [function () {
            var base = pick([1000, 1500, 2000, 2500]), p = pick([120, 150, 180, 200]), X = base + 100 * p, Y = base + 200 * p;
            return num(tx('Si consumes 100 kWh pagas {0} y si consumes 200 kWh pagas {1}. La cuenta es un cargo fijo más un precio por kWh. ¿De cuánto es el cargo fijo (en pesos)?', [pesos(X), pesos(Y)]), null, base,
              [{ v: p, msg: tx('Ese es el precio por kWh. Te falta el cargo fijo.') }, { v: Y - X, msg: tx('Esa diferencia es lo que cuestan 100 kWh, no el cargo fijo.') }],
              [tx('Los 100 kWh de diferencia cuestan {0}: cada kWh vale {1}.', [pesos(Y - X), pesos(p)]), tx('A {0} réstale lo que cuestan 100 kWh.', [pesos(X)])],
              tx('Precio por kWh: {0}. Cargo fijo: {1} pesos.', [T('(' + Y + ' - ' + X + ')\\div 100 = ' + p), T(X + ' - 100\\cdot ' + p + ' = ' + base)]));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 5 · Razón de cambio ═════════════ */
      pendiente: [
        { id: 'pend2p', nombre: 'Pendiente entre dos puntos', niveles: [
          [function () {
            var m = rnd(1, 6), x1 = rnd(0, 3), dx = rnd(1, 4), y1 = rnd(0, 6), x2 = x1 + dx, y2 = y1 + m * dx;
            return num(tx('¿Cuál es la pendiente de la recta que pasa por estos dos puntos?'), '(' + x1 + ',\\ ' + y1 + ')\\quad\\text{y}\\quad(' + x2 + ',\\ ' + y2 + ')', m,
              [{ v: dx / (m * dx), msg: tx('La pendiente es cuánto cambia y dividido por cuánto cambia x, no al revés.') }, { v: m * dx, msg: tx('Eso es cuánto subió en total. Divídelo por cuánto avanzó x.') }],
              [tx('Pendiente = {0}.', [T('\\frac{\\Delta y}{\\Delta x}')]), tx('{0} y {1}.', [T('\\Delta y = ' + y2 + ' - ' + y1 + ' = ' + (y2 - y1)), T('\\Delta x = ' + x2 + ' - ' + x1 + ' = ' + dx)])],
              T('m = \\frac{' + (y2 - y1) + '}{' + dx + '} = ' + m));
          }],
          [function () {
            var m = nz(-6, -1), x1 = rnd(-4, 2), dx = rnd(1, 4), y1 = rnd(-3, 8), x2 = x1 + dx, y2 = y1 + m * dx;
            return num(tx('¿Cuál es la pendiente? (puede ser negativa)'), '(' + x1 + ',\\ ' + y1 + ')\\quad\\text{y}\\quad(' + x2 + ',\\ ' + y2 + ')', m,
              [{ v: -m, msg: tx('Si y baja mientras x avanza, la pendiente es negativa.') }],
              [tx('Resta en el mismo orden arriba y abajo: segundo punto menos primero.'), tx('{0}, {1}.', [T('\\Delta y = ' + y2 + ' - ' + par(y1) + ' = ' + (y2 - y1)), T('\\Delta x = ' + x2 + ' - ' + par(x1) + ' = ' + dx)])],
              T('m = \\frac{' + (y2 - y1) + '}{' + dx + '} = ' + m));
          }],
          [function () {
            var dx, dy;
            do { dx = rnd(2, 6); dy = nz(-7, 7); } while (gcd(dx, dy) === Math.abs(dx) || dy % dx === 0);
            var x1 = rnd(-3, 3), y1 = rnd(-4, 5), x2 = x1 + dx, y2 = y1 + dy;
            return num(tx('¿Cuál es la pendiente?') + FR(), '(' + x1 + ',\\ ' + y1 + ')\\quad\\text{y}\\quad(' + x2 + ',\\ ' + y2 + ')', dy / dx,
              [{ v: dx / dy, msg: tx('La pendiente es {0} sobre {1}, no al revés.', [T('\\Delta y'), T('\\Delta x')]) }],
              [tx('{0} y {1}.', [T('\\Delta y = ' + dy), T('\\Delta x = ' + dx)]), tx('No siempre da entero: déjalo como fracción.')],
              T('m = \\frac{' + y2 + ' - ' + par(y1) + '}{' + x2 + ' - ' + par(x1) + '} = ' + fr(dy, dx)));
          }]
        ] },
        { id: 'velmedia', nombre: 'Velocidad media', niveles: [
          [function () {
            var v = pick([40, 50, 60, 70, 80, 90, 100]), t = rnd(2, 5), d = v * t;
            return num(tx('Un bus recorre {0} km en {1} horas. ¿Cuál fue su velocidad media (en km/h)?', [d, t]), '\\bar v = \\frac{\\Delta s}{\\Delta t}', v,
              [{ v: d * t, msg: tx('La velocidad es distancia dividida por tiempo.') }, { v: t / d, msg: tx('Al revés: distancia sobre tiempo.') }],
              [tx('Velocidad media = distancia ÷ tiempo.'), T(d + '\\div ' + t) + '.'],
              T('\\bar v = \\frac{' + d + '}{' + t + '} = ' + v) + ' km/h.');
          }],
          [function () {
            var v = pick([60, 70, 80, 90, 100, 110]), h0 = pick([8, 9, 10, 14, 16]), media = pick([0.5, 1.5, 2.5]), t = media, d = v * t;
            var ini = h0 + ':00', fin = (h0 + Math.floor(t)) + ':30';
            return num(tx('Saliste a las {0} y llegaste a las {1}, después de recorrer {2} km. ¿A qué velocidad media fuiste (en km/h)?', [ini, fin, fx(d)]), null, v,
              [{ v: d / (Math.floor(t) + 0.3), msg: tx('Media hora no es 0,3 horas: es 0,5 horas.') }],
              [tx('¿Cuántas horas pasaron? Media hora es {0} h.', [T('0{,}5')]), tx('Pasaron {0} h. Ahora divide la distancia por ese tiempo.', [fx(t)])],
              T('\\bar v = \\frac{' + fx(d) + '}{' + fx(t) + '} = ' + v) + ' km/h.');
          }],
          [function () {
            var v1, v2, t1, t2, r;
            do { v1 = pick([40, 50, 60, 80]); v2 = pick([90, 100, 110, 120]); t1 = rnd(1, 3); t2 = rnd(1, 3); r = (v1 * t1 + v2 * t2) / (t1 + t2); }
            while (r !== Math.round(r) || r === (v1 + v2) / 2);
            return num(tx('Manejas {0} h a {1} km/h y después {2} h a {3} km/h. ¿Cuál fue tu velocidad media en todo el viaje (en km/h)?', [t1, v1, t2, v2]), null, r,
              [{ v: (v1 + v2) / 2, msg: tx('No basta con promediar las velocidades: estuviste distinto tiempo a cada una. Usa distancia total ÷ tiempo total.') }],
              [tx('Distancia total: {0} km.', [T(v1 + '\\cdot ' + t1 + ' + ' + v2 + '\\cdot ' + t2 + ' = ' + (v1 * t1 + v2 * t2))]), tx('Tiempo total: {0} h.', [t1 + t2])],
              T('\\bar v = \\frac{' + (v1 * t1 + v2 * t2) + '}{' + (t1 + t2) + '} = ' + r) + ' km/h.');
          }]
        ] },
        { id: 'tasa', nombre: 'Tasa media de cambio', niveles: [
          [function () {
            var a = pick([2010, 2012, 2015]), n = rnd(2, 8), c = pick([150, 200, 250, 300, 400]), p1 = rnd(20, 60) * 100, p2 = p1 + c * n;
            return num(tx('Un pueblo tenía {0} habitantes en {1} y {2} en {3}. ¿En cuántos habitantes creció en promedio cada año?', [p1, a, p2, a + n]), null, c,
              [{ v: p2 - p1, msg: tx('Ese es el crecimiento total. Repártelo entre los {0} años.', [n]) }],
              [tx('Crecimiento total: {0}.', [T(p2 + ' - ' + p1 + ' = ' + (p2 - p1))]), tx('Pasaron {0} años.', [n])],
              tx('{0} habitantes por año.', [T('\\frac{' + (p2 - p1) + '}{' + n + '} = ' + c)]));
          }],
          [function () {
            var a = rnd(-3, 3), b = a + rnd(1, 4), r = a + b;
            return num(tx('¿Cuál es la tasa media de cambio de f entre x = {0} y x = {1}?', [a, b]), 'f(x) = x^2\\\\ \\frac{f(' + b + ') - f(' + a + ')}{' + b + ' - ' + par(a) + '}', r,
              [{ v: b * b - a * a, msg: tx('Eso es cuánto cambió f. Falta dividir por cuánto cambió x.') }],
              [tx('{0} y {1}.', [T('f(' + b + ') = ' + b * b), T('f(' + a + ') = ' + a * a)]), tx('Divide la diferencia por {0}.', [b - a])],
              T('\\frac{' + b * b + ' - ' + a * a + '}{' + (b - a) + '} = \\frac{' + (b * b - a * a) + '}{' + (b - a) + '} = ' + r));
          }],
          [function () {
            var k = pick([2, 3, 4, 5]), a = rnd(0, 3), b = a + rnd(1, 4), r = k * (a + b);
            return num(tx('Un carro de juguete avanza según s(t) metros a los t segundos. ¿Cuál es su velocidad media entre t = {0} y t = {1} (en m/s)?', [a, b]), 's(t) = ' + k + 't^2', r,
              [{ v: k * (b * b - a * a), msg: tx('Eso es la distancia recorrida. Divídela por el tiempo.') }, { v: k * b, msg: tx('Revisa: usa la posición en los dos instantes.') }],
              [tx('{0} y {1}.', [T('s(' + b + ') = ' + k * b * b), T('s(' + a + ') = ' + k * a * a)]), tx('Recorrió {0} m en {1} s.', [k * (b * b - a * a), b - a])],
              T('\\bar v = \\frac{' + k * b * b + ' - ' + k * a * a + '}{' + (b - a) + '} = ' + r) + ' m/s.');
          }]
        ] },
        { id: 'recta', nombre: 'La ecuación de la recta', niveles: [
          [function () {
            var n = rnd(-6, 8), m = nz(-4, 5), x = rnd(1, 6), r = n + m * x;
            return num(tx('Una recta corta el eje vertical en {0} y tiene pendiente {1}. ¿Cuánto vale y cuando x = {2}?', [n, m, x]), 'y = mx + n', r,
              [{ v: m + n + x, msg: tx('La pendiente se multiplica por x.') }],
              [tx('La ecuación es {0}.', [T('y = ' + lin(m, n))]), tx('Reemplaza x por {0}.', [x])],
              T('y = ' + m + '\\cdot ' + x + (n < 0 ? ' - ' + (-n) : ' + ' + n) + ' = ' + r));
          }],
          [function () {
            var m = nz(-5, 5), x0 = nz(-4, 5), y0 = rnd(-8, 10), n = y0 - m * x0;
            return num(tx('Una recta tiene pendiente {0} y pasa por el punto ({1}, {2}). ¿Dónde corta el eje vertical (el valor de n)?', [m, x0, y0]), 'y = ' + m + 'x + n', n,
              [{ v: y0 + m * x0, msg: tx('Revisa el signo al despejar n.') }, { v: y0, msg: tx('Esa es la altura en x = {0}, no en x = 0.', [x0]) }],
              [tx('El punto debe cumplir la ecuación: {0}.', [T(y0 + ' = ' + m + '\\cdot' + par(x0) + ' + n')]), T(y0 + ' = ' + m * x0 + ' + n') + '.'],
              T('n = ' + y0 + ' - ' + par(m * x0) + ' = ' + n) + '.');
          }],
          [function () {
            var m = nz(-4, 4), x1 = rnd(-3, 2), dx = rnd(1, 3), y1 = rnd(-5, 6), x2 = x1 + dx, y2 = y1 + m * dx, x3 = x2 + rnd(1, 4), r = y1 + m * (x3 - x1);
            return num(tx('Una recta pasa por ({0}, {1}) y ({2}, {3}). ¿Cuánto vale y cuando x = {4}?', [x1, y1, x2, y2, x3]), null, r,
              [{ v: y2 + (x3 - x2), msg: tx('La recta no sube de a 1: usa su pendiente.') }],
              [tx('Primero la pendiente: {0}.', [T('m = \\frac{' + (y2 - y1) + '}{' + dx + '} = ' + m)]), tx('De x = {0} a x = {1} avanzas {2} pasos de {3}.', [x2, x3, x3 - x2, m])],
              T('y = ' + y2 + ' + ' + par(m) + '\\cdot ' + (x3 - x2) + ' = ' + r) + '.');
          }]
        ] }
      ],

      /* ═════════════ Capítulo 6 · Límites ═════════════ */
      limites: [
        { id: 'sustituir', nombre: 'Límites por reemplazo', niveles: [
          [function () {
            var b = nz(-5, 6), c = rnd(-9, 9), a = nz(-4, 5), r = b * a + c;
            return num(tx('Cuando la expresión no tiene problemas en el punto, el límite se obtiene reemplazando. ¿Cuánto vale?'), '\\lim_{x\\to ' + a + '} (' + lin(b, c) + ')', r,
              [{ v: b + a + c, msg: tx('{0} es {1} por x.', [T(b + 'x'), b]) }],
              [tx('Reemplaza x por {0}.', [a]), T(b + '\\cdot' + par(a) + ' = ' + b * a) + '.'],
              T(b + '\\cdot' + par(a) + (c < 0 ? ' - ' + (-c) : ' + ' + c) + ' = ' + r));
          }],
          [function () {
            var a = nz(-4, 4), b = nz(-5, 5), c = rnd(-6, 6), r = a * a - b * a + c;
            return num(tx('¿Cuánto vale el límite?'), '\\lim_{x\\to ' + a + '} (' + poly([[1, 'x^2'], [-b, 'x'], [c, '']]) + ')', r,
              [{ v: -(a * a) - b * a + c, msg: tx('{0} es positivo.', [T(par(a) + '^2')]) }],
              [tx('Reemplaza con paréntesis.'), tx('{0} y {1}.', [T(par(a) + '^2 = ' + a * a), T(-b + '\\cdot' + par(a) + ' = ' + (-b * a))])],
              T(a * a + (-b * a < 0 ? ' - ' + (b * a) : ' + ' + (-b * a)) + (c ? (c < 0 ? ' - ' + (-c) : ' + ' + c) : '') + ' = ' + r));
          }],
          [function () {
            var a, c, d, q, b;
            do { a = nz(-3, 4); c = rnd(-3, 4); d = a + c; } while (d === 0);
            q = nz(-4, 5); b = q * d - a * a;
            return num(tx('El denominador no se anula en el punto: basta reemplazar. ¿Cuánto vale?'), '\\lim_{x\\to ' + a + '} \\frac{' + poly([[1, 'x^2'], [b, '']]) + '}{' + xp(c) + '}', q,
              [{ v: (a * a + b), msg: tx('Ese es solo el numerador. Divídelo por el denominador.') }],
              [tx('Numerador en x = {0}: {1}.', [a, T(par(a) + '^2 ' + (b < 0 ? '- ' + (-b) : '+ ' + b) + ' = ' + (a * a + b))]), tx('Denominador: {0}.', [T(a + (c < 0 ? ' - ' + (-c) : ' + ' + c) + ' = ' + d)])],
              T('\\frac{' + (a * a + b) + '}{' + d + '} = ' + q));
          }]
        ] },
        { id: 'factorizar', nombre: 'Cuando aparece 0/0', niveles: [
          [function () {
            var a = rnd(1, 7);
            return opcion(tx('Si reemplazas x = {0} en esta expresión, ¿qué obtienes?', [a]), '\\frac{x^2 - ' + a * a + '}{x - ' + a + '}',
              tx('{0}: no se puede concluir todavía, hay que simplificar', [T('\\frac{0}{0}')]), [tx('{0}: el límite es cero', [T('0')]), tx('Que el límite no existe')],
              [tx('Calcula arriba y abajo por separado con x = {0}.', [a]), tx('{0} y {1}.', [T(a + '^2 - ' + a * a + ' = 0'), T(a + ' - ' + a + ' = 0')])],
              tx('Arriba y abajo dan 0: {0} no es un número. Es una señal para simplificar antes de reemplazar.', [T('\\frac00')]),
              [tx('Arriba da 0, pero abajo también: {0} no es 0.', [T('\\frac00')]), tx('0/0 no dice que no exista: dice que hay que mirar más de cerca.')]);
          }],
          [function () {
            var a = nz(-6, 7);
            return num(tx('Simplifica y después reemplaza. ¿Cuánto vale el límite?'), '\\lim_{x\\to ' + a + '} \\frac{x^2 - ' + a * a + '}{' + xm(a) + '}', 2 * a,
              [{ v: 0, msg: tx('Reemplazar directo da 0/0, que no es 0. Primero simplifica.') }, { v: a, msg: tx('Casi: después de simplificar queda {0}.', [T(xp(a))]) }],
              [tx('Diferencia de cuadrados: {0}.', [T('x^2 - ' + a * a + ' = (' + xm(a) + ')(' + xp(a) + ')')]), tx('Cancela {0} y reemplaza.', [T('(' + xm(a) + ')')])],
              T('\\frac{(' + xm(a) + ')(' + xp(a) + ')}{' + xm(a) + '} = ' + xp(a) + '\\;\\to\\; ' + a + ' + ' + par(a) + ' = ' + 2 * a));
          }],
          [function () {
            var a = nz(-5, 5), b = nz(-6, 6); if (b === -a) b = -a + 1 || 2;
            return num(tx('Factoriza el numerador, simplifica y reemplaza.'), '\\lim_{x\\to ' + a + '} \\frac{' + poly([[1, 'x^2'], [b - a, 'x'], [-a * b, '']]) + '}{' + xm(a) + '}', a + b,
              [{ v: 0, msg: tx('Reemplazar directo da 0/0. Simplifica primero.') }, { v: a - b, msg: tx('Revisa el signo del otro factor.') }],
              [tx('Como abajo hay {0}, ese factor está escondido arriba.', [T(xm(a))]), tx('El numerador es {0}.', [T('(' + xm(a) + ')(' + xp(b) + ')')])],
              T('\\frac{(' + xm(a) + ')(' + xp(b) + ')}{' + xm(a) + '} = ' + xp(b) + '\\;\\to\\; ' + a + ' + ' + par(b) + ' = ' + (a + b)));
          }]
        ] },
        { id: 'infinito', nombre: 'Límites al infinito', niveles: [
          [function () {
            var k = rnd(2, 50);
            return opcion(tx('Cuando x se hace enorme (1.000, 1.000.000, …), ¿a qué se acerca esta expresión?'), '\\lim_{x\\to\\infty} \\frac{' + k + '}{x}',
              T('0'), [T(k), T('\\infty')],
              [tx('Prueba con x = 1.000 y x = 1.000.000.'), tx('{0} ya es diminuto.', [T('\\frac{' + k + '}{1\\,000\\,000}')])],
              tx('Repartir {0} entre cada vez más partes deja partes cada vez más chicas: se acerca a 0.', [k]),
              [tx('El {0} se reparte entre x: crece el denominador.', [k]), tx('El denominador crece, no el resultado.')]);
          }],
          [function () {
            var a = nz(-6, 8), c = nz(1, 6), b = rnd(-9, 9), d = nz(-9, 9); if (b * c === a * d) d++;
            return num(tx('Cuando x es enorme, lo que manda son los términos con x.') + FR(), '\\lim_{x\\to\\infty} \\frac{' + lin(a, b) + '}{' + lin(c, d) + '}', a / c,
              [{ v: b / d, msg: tx('Los números sueltos casi no pesan cuando x es enorme: mira los coeficientes de x.') }],
              [tx('Divide arriba y abajo por x: {0}.', [T('\\frac{' + a + ' + ' + par(b) + '/x}{' + c + ' + ' + par(d) + '/x}')]), tx('Cuando x crece, {0}.', [T('\\frac{\\text{número}}{x}\\to 0')])],
              T('\\frac{' + a + ' + 0}{' + c + ' + 0} = ' + fr(a, c)));
          }],
          [function () {
            var a = nz(-5, 6), c = nz(1, 5), b = rnd(-9, 9), d = nz(1, 9), menor = Math.random() < 0.4;
            if (menor) {
              return num(tx('Compara los grados de arriba y abajo. ¿A qué se acerca?'), '\\lim_{x\\to\\infty} \\frac{' + lin(a, b) + '}{' + poly([[c, 'x^2'], [d, '']]) + '}', 0,
                [{ v: a / c, msg: tx('Abajo hay {0}, que crece mucho más rápido que x.', [T('x^2')]) }],
                [tx('¿Qué crece más rápido: x o {0}?', [T('x^2')]), tx('Divide arriba y abajo por {0}.', [T('x^2')])],
                tx('Abajo crece como {0} y arriba solo como x: el cociente se acerca a 0.', [T('x^2')]));
            }
            return num(tx('Compara los términos de mayor grado.') + FR(), '\\lim_{x\\to\\infty} \\frac{' + poly([[a, 'x^2'], [b, 'x']]) + '}{' + poly([[c, 'x^2'], [d, '']]) + '}', a / c,
              [{ v: b / d, msg: tx('Mandan los términos con {0}.', [T('x^2')]) }],
              [tx('Divide arriba y abajo por {0}.', [T('x^2')]), tx('Todo lo que queda dividido por x se va a 0.')],
              T('\\frac{' + a + '}{' + c + '} = ' + fr(a, c)));
          }]
        ] },
        { id: 'series', nombre: 'Sucesiones y sumas infinitas', niveles: [
          [function () {
            var k = rnd(-5, 9);
            return num(tx('n toma los valores 1, 2, 3, … hasta el infinito. ¿A qué número se acerca la sucesión?'), 'a_n = ' + (k ? k + ' + ' : '') + '\\frac{1}{n}', k,
              [{ v: k + 1, msg: tx('Ese es el primer término. Para n enorme, {0} es casi 0.', [T('\\frac1n')]) }],
              [tx('Calcula {0}, {1} y {2}.', [T('a_{10}'), T('a_{100}'), T('a_{1000}')]), T('\\frac1n \\to 0') + '.'],
              T('\\lim_{n\\to\\infty}\\left(' + (k ? k + ' + ' : '') + '\\frac1n\\right) = ' + k));
          }],
          [function () {
            var a = pick([2, 4, 6, 8, 10, 16, 20]);
            return num(tx('Aquiles corre {0} m, después la mitad, después la mitad de eso, y así para siempre. ¿Cuántos metros recorre en total?', [a]), a + ' + ' + fr(a, 2) + ' + ' + fr(a, 4) + ' + ' + fr(a, 8) + ' + \\cdots', 2 * a,
              [{ v: a, msg: tx('Ese es solo el primer tramo.') }, { v: 1.5 * a, msg: tx('Faltan infinitos tramos más, aunque sean pequeños.') }],
              [tx('Cada vez le falta exactamente lo mismo que acaba de correr para llegar a {0}.', [2 * a]), tx('Suma geométrica: {0} con {1}.', [T('\\frac{a}{1 - r}'), T('r = \\tfrac12')])],
              tx('{0} m. Infinitos tramos, distancia finita: así se resuelve la paradoja de Zenón.', [T('\\frac{' + a + '}{1 - \\frac12} = ' + 2 * a)]));
          }],
          [function () {
            var d = pick([3, 4, 5]), n = d === 3 ? pick([1, 2]) : 1, a = pick([1, 2, 3, 4, 6, 9]), r = a / (1 - n / d);
            return num(tx('Suma infinita: cada término es el anterior multiplicado por {0}/{1}. ¿Cuánto da en total?', [n, d]) + FR(), a + ' + ' + a + '\\cdot\\frac{' + n + '}{' + d + '} + ' + a + '\\cdot\\left(\\frac{' + n + '}{' + d + '}\\right)^2 + \\cdots', r,
              [{ v: a / (n / d), msg: tx('La fórmula es {0}, no {1}.', [T('\\frac{a}{1 - r}'), T('\\frac{a}{r}')]) }, { v: a * (1 + n / d), msg: tx('Faltan infinitos términos.') }],
              [tx('Primer término {0}, razón {1}.', [T('a = ' + a), T('r = \\frac{' + n + '}{' + d + '}')]), T('1 - r = \\frac{' + (d - n) + '}{' + d + '}') + '.'],
              T('\\frac{' + a + '}{1 - \\frac{' + n + '}{' + d + '}} = ' + a + '\\cdot\\frac{' + d + '}{' + (d - n) + '} = ' + fr(a * d, d - n)));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 7 · La derivada ═════════════ */
      derivada: [
        { id: 'secante', nombre: 'De la secante a la tangente', niveles: [
          [function () {
            var a = rnd(-3, 3), b = a + rnd(1, 3);
            return num(tx('Pendiente de la recta secante de f entre x = {0} y x = {1}.', [a, b]), 'f(x) = x^2', a + b,
              [{ v: b * b - a * a, msg: tx('Falta dividir por {0}.', [T('\\Delta x = ' + (b - a))]) }],
              [tx('{0}, {1}.', [T('f(' + b + ') = ' + b * b), T('f(' + a + ') = ' + a * a)]), tx('Pendiente = {0}.', [T('\\frac{\\Delta f}{\\Delta x}')])],
              T('\\frac{' + b * b + ' - ' + a * a + '}{' + (b - a) + '} = ' + (a + b)));
          }],
          [function () {
            var a = rnd(1, 4), h = pick([0.1, 0.01, 0.5]), r = Math.round((2 * a + h) * 1000) / 1000;
            return num(tx('Acerca el segundo punto: ¿cuál es la pendiente de la secante entre x = {0} y x = {1}? (usa coma decimal)', [a, fx(a + h)]), 'f(x) = x^2\\\\ \\frac{f(' + a + '+h) - f(' + a + ')}{h}\\\\ h = ' + fx(h), r,
              [{ v: 2 * a, msg: tx('Casi: esa es la pendiente justo en el punto (con h = 0). Con h = {0} da un poquito más.', [fx(h)]) }],
              [tx('Desarrolla: {0}.', [T('\\frac{(' + a + '+h)^2 - ' + a * a + '}{h} = ' + 2 * a + ' + h')]), tx('Reemplaza h = {0}.', [fx(h)])],
              T(2 * a + ' + ' + fx(h) + ' = ' + fx(r)));
          }],
          [function () {
            var k = pick([1, 2, 3]), a = nz(-4, 4), r = 2 * k * a;
            return num(tx('¿A qué número se acercan las pendientes de las secantes cuando h se hace diminuto?'), 'f(x) = ' + (k === 1 ? '' : k) + 'x^2\\\\ \\lim_{h\\to 0}\\frac{f(' + a + '+h) - f(' + a + ')}{h}', r,
              [{ v: k * a * a, msg: tx('Eso es {0}. Se busca la pendiente, no la altura.', [T('f(' + a + ')')]) }],
              [tx('Desarrolla {0} y divide por h.', [T((k === 1 ? '' : k) + '(' + a + '+h)^2 - ' + (k === 1 ? '' : k) + par(a) + '^2')]), tx('Queda {0}; ahora haz h → 0.', [T(r + ' + ' + (k === 1 ? '' : k) + 'h')])],
              T('\\frac{' + (k === 1 ? '' : k) + '(' + 2 * a + 'h + h^2)}{h} = ' + r + ' + ' + (k === 1 ? '' : k) + 'h \\;\\to\\; ' + r));
          }]
        ] },
        { id: 'enunpunto', nombre: 'La derivada en un punto', niveles: [
          [function () {
            var m = nz(-6, 6), b = rnd(-9, 9), a = nz(-5, 5);
            return num(tx('Una recta tiene la misma pendiente en todos sus puntos. ¿Cuánto vale la derivada en x = {0}?', [a]), 'f(x) = ' + lin(m, b) + '\\\\ f\'(' + a + ') = \\;?', m,
              [{ v: m * a + b, msg: tx('Eso es {0}: la altura. La derivada es la pendiente.', [T('f(' + a + ')')]) }, { v: b, msg: tx('El número suelto no tiene que ver con la inclinación.') }],
              [tx('La derivada es la pendiente de la recta tangente.'), tx('La tangente a una recta es la misma recta.')],
              tx('{0}: la pendiente de la recta.', [T('f\'(' + a + ') = ' + m)]));
          }],
          [function () {
            var k = nz(-4, 5), a = nz(-4, 4), r = 2 * k * a;
            return num(tx('Usa que la derivada de {0} es {1}.', [T('x^2'), T('2x')]), 'f(x) = ' + (k === 1 ? '' : k === -1 ? '-' : k) + 'x^2\\\\ f\'(' + a + ') = \\;?', r,
              [{ v: k * a * a, msg: tx('Eso es {0}, no la pendiente.', [T('f(' + a + ')')]) }, { v: 2 * a, msg: tx('Falta el factor {0} que multiplica.', [k]) }],
              [tx('Si {0}, entonces {1}.', [T('(x^2)\' = 2x'), T('(' + k + 'x^2)\' = ' + 2 * k + 'x')]), tx('Reemplaza x = {0}.', [a])],
              T('f\'(x) = ' + 2 * k + 'x\\\\ f\'(' + a + ') = ' + 2 * k + '\\cdot' + par(a) + ' = ' + r));
          }],
          [function () {
            var b = nz(-6, 6), c = rnd(-5, 5), a = nz(-4, 4), r = 2 * a + b;
            return num(tx('La derivada de una suma es la suma de las derivadas.'), 'f(x) = ' + poly([[1, 'x^2'], [b, 'x'], [c, '']]) + '\\\\ f\'(' + a + ') = \\;?', r,
              [{ v: a * a + b * a + c, msg: tx('Eso es {0}. Primero deriva.', [T('f(' + a + ')')]) }, { v: 2 * a + b + c, msg: tx('La derivada de un número suelto es 0.') }],
              [tx('{0}, {1}, {2}.', [T('(x^2)\' = 2x'), T('(' + b + 'x)\' = ' + b), T('(' + c + ')\' = 0')]), T('f\'(x) = ' + lin(2, b)) + '.'],
              T('f\'(' + a + ') = 2\\cdot' + par(a) + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r));
          }]
        ] },
        { id: 'interpretar', nombre: 'Qué significa la derivada', niveles: [
          [function () {
            var v = nz(-8, 12), s0 = rnd(0, 50);
            return num(tx('La posición de un ciclista es s(t) metros a los t segundos. ¿Qué velocidad marca su velocímetro en t = {0} s (en m/s)?', [rnd(1, 9)]), 's(t) = ' + poly([[v, 't'], [s0, '']]), v,
              [{ v: s0, msg: tx('Esa es la posición de partida, no la velocidad.') }],
              [tx('La velocidad instantánea es la derivada de la posición.'), tx('Una recta tiene la misma pendiente siempre.')],
              tx('{0}: va a {1} m/s en todo momento.', [T('s\'(t) = ' + v), v]));
          }],
          [function () {
            var k = pick([1, 2, 3, 4, 5]), t = rnd(1, 6), r = 2 * k * t;
            return num(tx('Una piedra cae: recorre s(t) metros en t segundos. ¿Qué velocidad lleva exactamente en t = {0} s (en m/s)?', [t]), 's(t) = ' + (k === 1 ? '' : k) + 't^2', r,
              [{ v: k * t, msg: tx('Esa es la velocidad media entre 0 y {0} s. Se pide la del instante.', [t]) }, { v: k * t * t, msg: tx('Eso es la distancia recorrida, no la velocidad.') }],
              [tx('Velocidad instantánea = derivada: {0}.', [T('s\'(t) = ' + 2 * k + 't')]), tx('Reemplaza t = {0}.', [t])],
              T('s\'(' + t + ') = ' + 2 * k + '\\cdot ' + t + ' = ' + r) + ' m/s.');
          }],
          [function () {
            var a = nz(-5, 5), m = nz(-6, 6);
            return opcion(tx('Sabes que {0}. ¿Qué significa?', [T('f\'(' + a + ') = ' + m)]), null,
              m > 0 ? tx('Cerca de x = {0}, si x avanza un poquito, f sube unas {1} veces ese poquito', [a, Math.abs(m)]) : tx('Cerca de x = {0}, si x avanza un poquito, f baja unas {1} veces ese poquito', [a, Math.abs(m)]),
              [tx('Que f({0}) vale {1}', [a, m]), m > 0 ? tx('Que f baja en todas partes') : tx('Que f sube en todas partes')],
              [tx('La derivada habla de cómo cambia f, no de cuánto vale.'), tx('Es la pendiente de la tangente en x = {0}.', [a])],
              tx('La derivada es la pendiente justo en ese punto: dice qué tan rápido cambia f allí, y su signo dice si sube o baja.'),
              [tx('Eso sería {0}, no {1}.', [T('f(' + a + ')'), T('f\'(' + a + ')')]), m > 0 ? tx('La derivada describe lo que pasa cerca de un punto, no en todas partes; y el signo positivo dice que sube.') : tx('La derivada describe lo que pasa cerca de un punto, no en todas partes; y el signo negativo dice que baja.')]);
          }]
        ] },
        { id: 'tangente', nombre: 'La recta tangente', niveles: [
          [function () {
            var a = nz(-5, 5);
            return num(tx('¿Cuál es la pendiente de la recta tangente a la parábola en x = {0}?', [a]), 'f(x) = x^2', 2 * a,
              [{ v: a * a, msg: tx('Esa es la altura del punto. La pendiente es {0}.', [T('f\'(' + a + ')')]) }],
              [T('f\'(x) = 2x') + '.', tx('Reemplaza x = {0}.', [a])],
              T('f\'(' + a + ') = 2\\cdot' + par(a) + ' = ' + 2 * a));
          }],
          [function () {
            var a = nz(-4, 4), r = a * a + 2 * a;
            return num(tx('La recta tangente a la parábola en x = {0} toca el punto ({0}, {1}). ¿Qué altura tiene la tangente en x = {2}?', [a, a * a, a + 1]), 'f(x) = x^2', r,
              [{ v: (a + 1) * (a + 1), msg: tx('Esa es la altura de la parábola, no de la tangente: la recta se separa de la curva.') }],
              [tx('Pendiente de la tangente: {0}.', [T('2\\cdot' + par(a) + ' = ' + 2 * a)]), tx('Desde el punto de contacto avanzas 1 en x: la recta sube {0}.', [2 * a])],
              tx('{0}. La parábola en cambio vale {1}: la tangente solo la toca en un punto.', [T(a * a + ' + ' + par(2 * a) + ' = ' + r), (a + 1) * (a + 1)]));
          }],
          [function () {
            var a = nz(-5, 5), r = -a * a;
            return num(tx('¿Dónde corta el eje vertical la recta tangente a la parábola en x = {0}?', [a]), 'f(x) = x^2', r,
              [{ v: a * a, msg: tx('Revisa el signo: {0}.', [T('n = y_0 - m x_0')]) }, { v: 2 * a, msg: tx('Esa es la pendiente. Falta encontrar n.') }],
              [tx('La tangente es {0} y pasa por {1}.', [T('y = ' + 2 * a + 'x + n'), T('(' + a + ',\\ ' + a * a + ')')]), T(a * a + ' = ' + 2 * a + '\\cdot' + par(a) + ' + n') + '.'],
              tx('{0}. La tangente es {1}.', [T('n = ' + a * a + ' - ' + par(2 * a * a) + ' = ' + r), T('y = ' + 2 * a + 'x ' + (r < 0 ? '- ' + (-r) : '+ ' + r))]));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 8 · Reglas para derivar ═════════════ */
      reglas: [
        { id: 'potencia', nombre: 'Regla de la potencia', niveles: [
          [function () {
            var n = rnd(2, 9);
            return opcion(tx('¿Cuál es la derivada?'), '\\frac{d}{dx}\\,x^{' + n + '}', T(n + 'x^{' + (n - 1) + '}'), [T('x^{' + (n - 1) + '}'), T(n + 'x^{' + n + '}')],
              [tx('El exponente baja como factor…'), tx('…y al exponente se le resta 1.')],
              tx('{0}: el {1} baja y el exponente queda en {2}.', [T('(x^{' + n + '})\' = ' + n + 'x^{' + (n - 1) + '}'), n, n - 1]),
              [tx('Falta bajar el {0} como factor.', [n]), tx('Al exponente se le resta 1.')]);
          }],
          [function () {
            var a = nz(-5, 5), n = rnd(2, 4), k = nz(-2, 2), r = a * n * Math.pow(k, n - 1);
            return num(tx('Deriva y evalúa.'), 'f(x) = ' + (a === 1 ? '' : a === -1 ? '-' : a) + 'x^{' + n + '}\\\\ f\'(' + k + ') = \\;?', r,
              [{ v: a * Math.pow(k, n), msg: tx('Eso es {0}. Primero deriva.', [T('f(' + k + ')')]) }, { v: n * Math.pow(k, n - 1), msg: tx('Falta multiplicar por {0}.', [a]) }],
              [T('f\'(x) = ' + a * n + 'x^{' + (n - 1) + '}') + '.', tx('Reemplaza x = {0}: {1}.', [k, T(par(k) + '^{' + (n - 1) + '} = ' + Math.pow(k, n - 1))])],
              T('f\'(' + k + ') = ' + a * n + '\\cdot' + par(k) + '^{' + (n - 1) + '} = ' + r));
          }],
          [function () {
            if (Math.random() < 0.5) {
              var a = nz(1, 6), k = nz(-3, 3);
              return num(tx('La regla también sirve con exponentes negativos: {0}.', [T('\\frac{1}{x} = x^{-1}')]) + FR(), 'f(x) = \\frac{' + a + '}{x}\\\\ f\'(' + k + ') = \\;?', -a / (k * k),
                [{ v: a / (k * k), msg: tx('Al bajar el exponente −1 aparece un signo menos.') }, { v: -a / k, msg: tx('El exponente queda en −2: {0}.', [T('x^{-2} = \\frac{1}{x^2}')]) }],
                [tx('{0}, entonces {1}.', [T('f(x) = ' + a + 'x^{-1}'), T('f\'(x) = -' + a + 'x^{-2}')]), tx('{0}; reemplaza x = {1}.', [T('f\'(x) = -\\frac{' + a + '}{x^2}'), k])],
                T('f\'(' + k + ') = -\\frac{' + a + '}{' + par(k) + '^2} = ' + fr(-a, k * k)));
            }
            var m = rnd(1, 5);
            return num(tx('La raíz es una potencia: {0}.', [T('\\sqrt{x} = x^{1/2}')]) + FR(), 'f(x) = \\sqrt{x}\\\\ f\'(' + m * m + ') = \\;?', 1 / (2 * m),
              [{ v: m / 2, msg: tx('El exponente queda en {0}: la raíz va abajo.', [T('-\\tfrac12')]) }, { v: 1 / m, msg: tx('No olvides el {0} que baja como factor.', [T('\\tfrac12')]) }],
              [T('f\'(x) = \\tfrac12 x^{-1/2} = \\frac{1}{2\\sqrt{x}}') + '.', T('\\sqrt{' + m * m + '} = ' + m) + '.'],
              T('f\'(' + m * m + ') = \\frac{1}{2\\cdot ' + m + '} = ' + fr(1, 2 * m)));
          }]
        ] },
        { id: 'polinomio', nombre: 'Derivar polinomios', niveles: [
          [function () {
            var a = nz(-4, 5), b = nz(-6, 6), c = rnd(-9, 9), x = nz(-3, 3), r = 2 * a * x + b;
            return num(tx('Deriva término a término y evalúa.'), 'f(x) = ' + poly([[a, 'x^2'], [b, 'x'], [c, '']]) + '\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: a * x * x + b * x + c, msg: tx('Eso es {0}. Primero deriva.', [T('f(' + x + ')')]) }, { v: 2 * a * x + b + c, msg: tx('La derivada del número suelto es 0.') }],
              [T('f\'(x) = ' + lin(2 * a, b)) + '.', tx('Reemplaza x = {0}.', [x])],
              T('f\'(' + x + ') = ' + 2 * a + '\\cdot' + par(x) + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r));
          }],
          [function () {
            var a = nz(-3, 3), b = nz(-4, 4), c = nz(-6, 6), d = rnd(-9, 9), x = nz(-2, 2), r = 3 * a * x * x + 2 * b * x + c;
            return num(tx('Deriva y evalúa.'), 'f(x) = ' + poly([[a, 'x^3'], [b, 'x^2'], [c, 'x'], [d, '']]) + '\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: a * x * x * x + b * x * x + c * x + d, msg: tx('Eso es {0}.', [T('f(' + x + ')')]) }, { v: a * x * x + b * x + c, msg: tx('Al derivar, cada exponente baja como factor: {0}.', [T('(x^3)\' = 3x^2')]) }],
              [T('f\'(x) = ' + poly([[3 * a, 'x^2'], [2 * b, 'x'], [c, '']])) + '.', tx('Reemplaza x = {0} con paréntesis.', [x])],
              T('f\'(' + x + ') = ' + 3 * a + '\\cdot' + par(x) + '^2 ' + (2 * b * x < 0 ? '- ' + (-2 * b * x) : '+ ' + 2 * b * x) + (c < 0 ? ' - ' + (-c) : ' + ' + c) + ' = ' + r));
          }],
          [function () {
            var a = nz(-3, 3), b = nz(-4, 4), c = rnd(-6, 6), x = nz(-3, 3), r = 6 * a * x + 2 * b;
            return num(tx('La segunda derivada es derivar dos veces. Dice si la curva se dobla hacia arriba o hacia abajo.'), 'f(x) = ' + poly([[a, 'x^3'], [b, 'x^2'], [c, 'x']]) + '\\\\ f\'\'(' + x + ') = \\;?', r,
              [{ v: 3 * a * x * x + 2 * b * x + c, msg: tx('Esa es la primera derivada. Deriva una vez más.') }],
              [T('f\'(x) = ' + poly([[3 * a, 'x^2'], [2 * b, 'x'], [c, '']])) + '.', T('f\'\'(x) = ' + lin(6 * a, 2 * b)) + '.'],
              T('f\'\'(' + x + ') = ' + 6 * a + '\\cdot' + par(x) + (2 * b < 0 ? ' - ' + (-2 * b) : ' + ' + 2 * b) + ' = ' + r));
          }]
        ] },
        { id: 'producto', nombre: 'Producto y cociente', niveles: [
          [function () {
            var a = nz(-6, 6), x = nz(-4, 4), r = 2 * x + a;
            return num(tx('Regla del producto: {0}.', [T('(uv)\' = u\'v + uv\'')]), 'f(x) = x\\,(' + xp(a) + ')\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: 1, msg: tx('La derivada de un producto no es el producto de las derivadas.') }],
              [T('u = x,\\ u\' = 1') + '; ' + T('v = ' + xp(a) + ',\\ v\' = 1') + '.', T('f\'(x) = 1\\cdot(' + xp(a) + ') + x\\cdot 1 = ' + lin(2, a)) + '.'],
              T('f\'(' + x + ') = 2\\cdot' + par(x) + (a < 0 ? ' - ' + (-a) : ' + ' + a) + ' = ' + r));
          }],
          [function () {
            var a = nz(-4, 4), b = nz(-5, 5), x = nz(-3, 3), r = (x * x + b) + (x + a) * 2 * x;
            return num(tx('Usa la regla del producto.'), 'f(x) = (' + xp(a) + ')(' + poly([[1, 'x^2'], [b, '']]) + ')\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: 2 * x, msg: tx('No se multiplican las derivadas: {0}.', [T('(uv)\' = u\'v + uv\'')]) }],
              [tx('{0} y {1}.', [T('u\' = 1'), T('v\' = 2x')]), T('f\'(x) = (' + poly([[1, 'x^2'], [b, '']]) + ') + (' + xp(a) + ')\\cdot 2x') + '.'],
              T('f\'(' + x + ') = ' + (x * x + b) + ' + ' + par(x + a) + '\\cdot' + par(2 * x) + ' = ' + r));
          }],
          [function () {
            var a = nz(-5, 5), x; do { x = rnd(-3, 3); } while (x + a === 0);
            return num(tx('Regla del cociente: {0}.', [T('\\left(\\frac{u}{v}\\right)\' = \\frac{u\'v - uv\'}{v^2}')]) + FR(), 'f(x) = \\frac{x}{' + xp(a) + '}\\\\ f\'(' + x + ') = \\;?', a / ((x + a) * (x + a)),
              [{ v: 1, msg: tx('No se dividen las derivadas: usa la regla del cociente.') }, { v: -a / ((x + a) * (x + a)), msg: tx('Revisa el orden: arriba va {0}.', [T('u\'v - uv\'')]) }],
              [T('u\'v - uv\' = 1\\cdot(' + xp(a) + ') - x\\cdot 1 = ' + a) + '.', T('f\'(x) = \\frac{' + a + '}{(' + xp(a) + ')^2}') + '.'],
              T('f\'(' + x + ') = \\frac{' + a + '}{' + par(x + a) + '^2} = ' + fr(a, (x + a) * (x + a))));
          }]
        ] },
        { id: 'cadena', nombre: 'Regla de la cadena', niveles: [
          [function () {
            var a = nz(-5, 5), x = nz(-3, 3), r = 2 * (x + a);
            return num(tx('Una función dentro de otra: deriva la de afuera y multiplica por la derivada de la de adentro.'), 'f(x) = (' + xp(a) + ')^2\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: (x + a) * (x + a), msg: tx('Eso es {0}. Primero deriva.', [T('f(' + x + ')')]) }, { v: 2 * x, msg: tx('Derivaste solo {0}: lo de adentro es {1} completo.', [T('x^2'), T(xp(a))]) }],
              [T('f\'(x) = 2(' + xp(a) + ')\\cdot 1') + '.', tx('Reemplaza x = {0}.', [x])],
              T('f\'(' + x + ') = 2\\cdot' + par(x + a) + ' = ' + r));
          }],
          [function () {
            var a = nz(-3, 3), b = rnd(-4, 4), n = pick([2, 3]), x = nz(-2, 2), u = a * x + b, r = n * a * Math.pow(u, n - 1);
            if (a === 1) { a = 2; u = a * x + b; r = n * a * Math.pow(u, n - 1); }
            return num(tx('Regla de la cadena: no olvides multiplicar por la derivada de lo de adentro.'), 'f(x) = (' + lin(a, b) + ')^{' + n + '}\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: n * Math.pow(u, n - 1), msg: tx('Falta multiplicar por la derivada de lo de adentro, que es {0}.', [a]) }],
              [T('f\'(x) = ' + n + '(' + lin(a, b) + ')^{' + (n - 1) + '}\\cdot ' + par(a)) + '.', tx('En x = {0}, lo de adentro vale {1}.', [x, u])],
              T('f\'(' + x + ') = ' + n + '\\cdot' + par(u) + (n - 1 > 1 ? '^{' + (n - 1) + '}' : '') + '\\cdot' + par(a) + ' = ' + r));
          }],
          [function () {
            var k = rnd(1, 5), a = pick([1, 2, 3, 4, 6]), x = rnd(0, 6), b = k * k - a * x;
            return num(tx('Raíz de una función: cadena con {0}.', [T('(\\sqrt{u})\' = \\frac{1}{2\\sqrt{u}}')]) + FR(), 'f(x) = \\sqrt{' + lin(a, b) + '}\\\\ f\'(' + x + ') = \\;?', a / (2 * k),
              [{ v: 1 / (2 * k), msg: tx('Falta multiplicar por la derivada de lo de adentro, que es {0}.', [a]) }],
              [tx('En x = {0}: {1}, y su raíz es {2}.', [x, T(a + '\\cdot ' + x + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + k * k), k]), T('f\'(x) = \\frac{' + a + '}{2\\sqrt{' + lin(a, b) + '}}') + '.'],
              T('f\'(' + x + ') = \\frac{' + a + '}{2\\cdot ' + k + '} = ' + fr(a, 2 * k)));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 9 · Optimizar ═════════════ */
      optimizar: [
        { id: 'vertice', nombre: 'Mínimos y máximos de una parábola', niveles: [
          [function () {
            var h = nz(-6, 6), k = rnd(-9, 9);
            return num(tx('¿En qué valor de x esta función es mínima?'), 'f(x) = (' + xm(h) + ')^2 ' + (k < 0 ? '- ' + (-k) : '+ ' + k), h,
              [{ v: -h, msg: tx('El cuadrado vale 0 cuando {0}. Revisa el signo.', [T(xm(h) + ' = 0')]) }, { v: k, msg: tx('Ese es el valor mínimo de f, no el x donde ocurre.') }],
              [tx('Un cuadrado nunca es negativo: lo menos que vale es 0.'), tx('¿Cuándo vale 0 {0}?', [T('(' + xm(h) + ')^2')])],
              tx('El mínimo ocurre en {0} y allí {1}.', [T('x = ' + h), T('f = ' + k)]));
          }],
          [function () {
            var h = nz(-6, 6), c = rnd(-9, 9), b = -2 * h;
            return num(tx('¿En qué valor de x es mínima? Usa la derivada: en el mínimo la pendiente es cero.'), 'f(x) = ' + poly([[1, 'x^2'], [b, 'x'], [c, '']]), h,
              [{ v: -h, msg: tx('Revisa el signo al despejar {0}.', [T('2x ' + (b < 0 ? '- ' + (-b) : '+ ' + b) + ' = 0')]) }],
              [T('f\'(x) = ' + lin(2, b)) + '.', tx('Resuelve {0}.', [T(lin(2, b) + ' = 0')])],
              T(lin(2, b) + ' = 0 \\;\\Rightarrow\\; x = ' + h));
          }],
          [function () {
            var a = pick([1, 2, 3]), h = nz(-4, 5), b = 2 * a * h, c = rnd(-5, 10), r = -a * h * h + b * h + c;
            return num(tx('Esta parábola tiene un máximo. ¿Cuál es el valor máximo de f?'), 'f(x) = ' + poly([[-a, 'x^2'], [b, 'x'], [c, '']]), r,
              [{ v: h, msg: tx('Ese es el x donde está el máximo. Ahora calcula f en ese punto.') }],
              [tx('{0} se anula en {1}.', [T('f\'(x) = ' + lin(-2 * a, b)), T('x = ' + h)]), tx('Calcula {0}.', [T('f(' + h + ')')])],
              tx('Máximo en {0}: {1}.', [T('x = ' + h), T('f(' + h + ') = ' + r)]));
          }]
        ] },
        { id: 'criticos', nombre: 'Puntos críticos', niveles: [
          [function () {
            var h = nz(-6, 6), b = -2 * h;
            return num(tx('¿Dónde la pendiente de f es cero?'), 'f(x) = ' + poly([[1, 'x^2'], [b, 'x']]), h,
              [{ v: -h, msg: tx('Revisa el signo al despejar.') }],
              [T('f\'(x) = ' + lin(2, b)) + '.', tx('Iguala a cero.')],
              T('x = ' + h));
          }],
          [function () {
            var k = rnd(1, 5);
            return num(tx('Esta función tiene dos puntos donde la pendiente es cero. Escribe el positivo.'), 'f(x) = x^3 - ' + 3 * k * k + 'x', k,
              [{ v: k * k, msg: tx('Ese es {0}. Falta sacar la raíz.', [T('x^2')]) }, { v: 3 * k * k, msg: tx('Iguala la derivada a 0 y despeja x.') }],
              [T('f\'(x) = 3x^2 - ' + 3 * k * k) + '.', T('3x^2 = ' + 3 * k * k + ' \\Rightarrow x^2 = ' + k * k) + '.'],
              tx('{0}; el positivo es {1}.', [T('x = \\pm ' + k), k]));
          }],
          [function () {
            var k = rnd(1, 4), cual = Math.random() < 0.5 ? k : -k;
            return opcion(tx('En x = {0} la pendiente de f es cero. ¿Qué hay allí? Mira el signo de la segunda derivada.', [cual]), 'f(x) = x^3 - ' + 3 * k * k + 'x\\\\ f\'\'(x) = 6x',
              cual > 0 ? tx('Un mínimo local') : tx('Un máximo local'), [cual > 0 ? tx('Un máximo local') : tx('Un mínimo local'), tx('Ni máximo ni mínimo')],
              [T('f\'\'(' + cual + ') = ' + 6 * cual) + '.', tx('Segunda derivada positiva: la curva se dobla hacia arriba (como un valle).')],
              cual > 0 ? tx('{0} > 0: forma de valle, mínimo local.', [T('f\'\'(' + cual + ') = ' + 6 * cual)]) : tx('{0} < 0: forma de cima, máximo local.', [T('f\'\'(' + cual + ') = ' + 6 * cual)]),
              [tx('Revisa el signo de {0}.', [T('f\'\'(' + cual + ')')]), tx('Con segunda derivada distinta de 0 sí es máximo o mínimo.')]);
          }]
        ] },
        { id: 'problemas', nombre: 'Problemas de optimización', niveles: [
          [function () {
            var lado = rnd(3, 15), P = 4 * lado;
            return num(tx('Con {0} m de reja quieres cercar un terreno rectangular con la mayor área posible. ¿Cuál es esa área (en m²)?', [P]), 'A(x) = x\\,(' + P / 2 + ' - x)', lado * lado,
              [{ v: P * P / 2, msg: tx('Revisa: si un lado mide x, el otro mide {0} − x.', [P / 2]) }, { v: lado, msg: tx('Ese es el lado. Se pide el área.') }],
              [tx('{0} se anula en {1}.', [T('A\'(x) = ' + P / 2 + ' - 2x'), T('x = ' + lado)]), tx('El mejor rectángulo es un cuadrado de lado {0}.', [lado])],
              T('A(' + lado + ') = ' + lado + '\\cdot ' + lado + ' = ' + lado * lado) + ' m².');
          }],
          [function () {
            var q = rnd(2, 12), L = 4 * q, x = q, area = x * (L - 2 * x);
            return num(tx('Cercas un corral junto a un río: el lado del río no necesita reja. Tienes {0} m de reja. ¿Cuál es el área máxima (en m²)?', [L]), 'A(x) = x\\,(' + L + ' - 2x)', area,
              [{ v: (L / 4) * (L / 4), msg: tx('Ese sería un cuadrado cercado por los cuatro lados; aquí uno no se cerca.') }, { v: x, msg: tx('Ese es el ancho óptimo; falta el área.') }],
              [tx('{0} se anula en {1}.', [T('A\'(x) = ' + L + ' - 4x'), T('x = ' + x)]), tx('El lado paralelo al río mide {0}.', [T(L + ' - 2\\cdot ' + x + ' = ' + (L - 2 * x))])],
              T('A(' + x + ') = ' + x + '\\cdot ' + (L - 2 * x) + ' = ' + area) + ' m².');
          }],
          [function () {
            var s = 6 * rnd(1, 5), x = s / 6;
            return num(tx('Con una lámina cuadrada de {0} cm de lado haces una caja sin tapa: cortas un cuadrado de lado x en cada esquina y doblas. ¿Qué corte x da el mayor volumen (en cm)?', [s]), 'V(x) = x\\,(' + s + ' - 2x)^2', x,
              [{ v: s / 4, msg: tx('Revisa la derivada: {0}.', [T('V\'(x) = (' + s + ' - 2x)(' + s + ' - 6x)')]) }, { v: s / 2, msg: tx('Con ese corte la base mide 0: la caja no guarda nada.') }],
              [T('V\'(x) = (' + s + ' - 2x)^2 - 4x(' + s + ' - 2x) = (' + s + ' - 2x)(' + s + ' - 6x)') + '.', tx('Los ceros son {0} (sin caja) y otro.', [T('x = ' + s / 2)])],
              tx('{0} cm. Volumen: {1} cm³.', [T(s + ' - 6x = 0 \\;\\Rightarrow\\; x = ' + x), T(x + '\\cdot ' + (s - 2 * x) + '^2 = ' + x * (s - 2 * x) * (s - 2 * x))]));
          }]
        ] },
        { id: 'ganancia', nombre: 'Precios e ingresos', niveles: [
          [function () {
            var A = pick([200, 300, 400, 600]), B = pick([2, 4, 5, 10]), p = rnd(5, Math.floor(A / B) - 5), q = A - B * p, r = p * q;
            return num(tx('Si vendes empanadas a $p, vendes {0} al día. ¿Cuánto ingresas (en pesos) si las vendes a ${1}?', [T(A + ' - ' + B + 'p'), p]), 'I(p) = p\\,(' + A + ' - ' + B + 'p)', r,
              [{ v: q, msg: tx('Esas son las empanadas vendidas. Multiplica por el precio.') }],
              [tx('A ese precio vendes {0} empanadas.', [T(A + ' - ' + B + '\\cdot ' + p + ' = ' + q)]), tx('Ingreso = precio × cantidad.')],
              tx('{0} pesos.', [T(p + '\\cdot ' + q + ' = ' + r)]));
          }],
          [function () {
            var B = pick([2, 4, 5, 10]), pm = rnd(10, 60), A = 2 * B * pm;
            return num(tx('Con la misma idea: si vendes a $p, vendes {0} unidades. ¿Qué precio da el mayor ingreso (en pesos)?', [T(A + ' - ' + B + 'p')]), 'I(p) = p\\,(' + A + ' - ' + B + 'p) = ' + A + 'p - ' + B + 'p^2', pm,
              [{ v: A / B, msg: tx('A ese precio no vendes nada.') }, { v: A / (4 * B), msg: tx('Revisa la derivada: {0}.', [T('I\'(p) = ' + A + ' - ' + 2 * B + 'p')]) }],
              [T('I\'(p) = ' + A + ' - ' + 2 * B + 'p') + '.', tx('Iguala a cero y despeja p.')],
              tx('{0} pesos.', [T(A + ' - ' + 2 * B + 'p = 0 \\;\\Rightarrow\\; p = ' + pm)]));
          }],
          [function () {
            var B = pick([1, 2, 5]), c = pick([10, 20, 30, 40]), pm, A;
            do { pm = rnd(c + 5, c + 60); A = B * (2 * pm - c); } while (A <= 0);
            return num(tx('Ahora cada unidad te cuesta ${0} hacerla. Si vendes a $p, vendes {1}. ¿Qué precio da la mayor ganancia (en pesos)?', [c, T(A + ' - ' + (B === 1 ? '' : B) + 'p')]), 'G(p) = (p - ' + c + ')(' + A + ' - ' + (B === 1 ? '' : B) + 'p)', pm,
              [{ v: A / (2 * B), msg: tx('Ese precio maximiza el ingreso, pero olvida el costo de {0} por unidad.', [c]) }],
              [tx('Desarrolla: {0}.', [T('G(p) = -' + (B === 1 ? '' : B) + 'p^2 + ' + (A + B * c) + 'p - ' + A * c)]), T('G\'(p) = ' + (A + B * c) + ' - ' + 2 * B + 'p') + '.'],
              tx('{0} pesos.', [T(2 * B + 'p = ' + (A + B * c) + ' \\;\\Rightarrow\\; p = ' + pm)]));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 10 · La integral ═════════════ */
      integral: [
        { id: 'rectangulos', nombre: 'Sumas de rectángulos', niveles: [
          [function () {
            var k = rnd(2, 9), a = rnd(0, 4), b = a + rnd(1, 6), r = k * (b - a);
            return num(tx('Área bajo una función constante: es un rectángulo.'), '\\int_{' + a + '}^{' + b + '} ' + k + '\\,dx', r,
              [{ v: k * b, msg: tx('El ancho del rectángulo es {0}, no {1}.', [T(b + ' - ' + a), b]) }],
              [tx('Altura {0}, ancho {1}.', [k, T(b + ' - ' + a + ' = ' + (b - a))]), tx('Área = altura × ancho.')],
              T(k + '\\cdot ' + (b - a) + ' = ' + r));
          }],
          [function () {
            var b = rnd(3, 8), r = b * (b + 1) / 2;
            return num(tx('Aproxima el área bajo f(x) = x entre 0 y {0} con {0} rectángulos de ancho 1, usando la altura del borde derecho de cada uno. ¿Cuánto suma?', [b]), '1 + 2 + \\cdots + ' + b, r,
              [{ v: b * b / 2, msg: tx('Esa es el área exacta (un triángulo). Los rectángulos se pasan un poco.') }],
              [tx('Las alturas son 1, 2, …, {0} y cada ancho es 1.', [b]), tx('Suma esas alturas.')],
              tx('{0}. El área exacta es {1}: con más rectángulos la suma se acerca a ella.', [T('1 + 2 + \\cdots + ' + b + ' = ' + r), T(fr(b * b, 2))]));
          }],
          [function () {
            var b = rnd(2, 5), r = b * (b + 1) * (2 * b + 1) / 6;
            return num(tx('Aproxima el área bajo {0} entre 0 y {1} con {1} rectángulos de ancho 1 (altura del borde derecho). ¿Cuánto suma?', [T('f(x) = x^2'), b]), '1^2 + 2^2 + \\cdots + ' + b + '^2', r,
              [{ v: b * b * b / 3, msg: tx('Esa es el área exacta. Se pide la suma de los rectángulos.') }, { v: b * (b + 1) / 2, msg: tx('Las alturas son los cuadrados: 1, 4, 9, …') }],
              [tx('Las alturas son {0}.', [T('1^2, 2^2, \\ldots, ' + b + '^2')]), tx('Calcula cada cuadrado y súmalos.')],
              tx('{0}. El área exacta es {1}.', [T(Array.apply(null, Array(b)).map(function (_, i) { return (i + 1) * (i + 1); }).join(' + ') + ' = ' + r), T(fr(b * b * b, 3))]));
          }]
        ] },
        { id: 'areasgeo', nombre: 'Áreas bajo rectas', niveles: [
          [function () {
            var m = pick([1, 2, 3, 4]), b = 2 * rnd(1, 5), r = m * b * b / 2;
            return num(tx('El área bajo la recta forma un triángulo.'), '\\int_0^{' + b + '} ' + (m === 1 ? '' : m) + 'x\\,dx', r,
              [{ v: m * b * b, msg: tx('El área de un triángulo es base por altura dividido por 2.') }],
              [tx('Base {0}, altura {1}.', [b, T('f(' + b + ') = ' + m * b)]), T('\\frac{\\text{base}\\cdot\\text{altura}}{2}') + '.'],
              T('\\frac{' + b + '\\cdot ' + m * b + '}{2} = ' + r));
          }],
          [function () {
            var m = pick([1, 2, 3]), c = rnd(0, 5), a = rnd(0, 3), b = a + 2 * rnd(1, 3), fa = m * a + c, fb = m * b + c, r = (b - a) * (fa + fb) / 2;
            return num(tx('El área forma un trapecio.'), '\\int_{' + a + '}^{' + b + '} (' + lin(m, c) + ')\\,dx', r,
              [{ v: (b - a) * fb, msg: tx('Eso es un rectángulo con la altura mayor: el trapecio es más chico.') }],
              [tx('Las alturas en los extremos son {0} y {1}.', [T('f(' + a + ') = ' + fa), T('f(' + b + ') = ' + fb)]), tx('Trapecio: ancho por el promedio de las alturas.')],
              T(fr(b - a, 1) + '\\cdot\\frac{' + fa + ' + ' + fb + '}{2} = ' + r));
          }],
          [function () {
            var m = pick([1, 2]), a = rnd(1, 4), b = rnd(1, 5); if (a === b) b++;
            var r = m * (b * b - a * a) / 2;
            return num(tx('Bajo el eje horizontal el área cuenta con signo negativo.') + FR(), '\\int_{-' + a + '}^{' + b + '} ' + (m === 1 ? '' : m) + 'x\\,dx', r,
              [{ v: m * (a * a + b * b) / 2, msg: tx('La parte entre {0} y 0 está bajo el eje: se resta.', [-a]) }],
              [tx('Triángulo bajo el eje: {0} (negativo). Sobre el eje: {1}.', [T(fr(m * a * a, 2)), T(fr(m * b * b, 2))]), tx('Resta el de abajo al de arriba.')],
              T(fr(m * b * b, 2) + ' - ' + fr(m * a * a, 2) + ' = ' + fr(m * (b * b - a * a), 2)));
          }]
        ] },
        { id: 'acumular', nombre: 'Acumular un caudal', niveles: [
          [function () {
            var c = rnd(2, 15), t = rnd(3, 20), r = c * t;
            return num(tx('Un grifo entrega {0} litros por minuto. ¿Cuántos litros salen en {1} minutos?', [c, t]), '\\int_0^{' + t + '} ' + c + '\\,dt', r,
              [{ v: c + t, msg: tx('Se acumulan {0} litros por cada uno de los {1} minutos.', [c, t]) }],
              [tx('Caudal constante: el área es un rectángulo.'), T(c + '\\cdot ' + t) + '.'],
              tx('{0} litros.', [T(c + '\\cdot ' + t + ' = ' + r)]));
          }],
          [function () {
            var c1 = rnd(2, 10), t1 = rnd(2, 10), c2 = rnd(2, 10), t2 = rnd(2, 10); if (c1 === c2) c2++;
            var r = c1 * t1 + c2 * t2;
            return num(tx('El grifo entrega {0} L/min durante {1} minutos y después {2} L/min durante {3} minutos. ¿Cuántos litros salen en total?', [c1, t1, c2, t2]), null, r,
              [{ v: (c1 + c2) / 2 * (t1 + t2), msg: tx('No basta promediar los caudales: duraron distinto tiempo. Suma lo de cada tramo.') }],
              [tx('Primer tramo: {0} L.', [T(c1 + '\\cdot ' + t1 + ' = ' + c1 * t1)]), tx('Segundo tramo: {0} L.', [T(c2 + '\\cdot ' + t2 + ' = ' + c2 * t2)])],
              tx('{0} litros.', [T(c1 * t1 + ' + ' + c2 * t2 + ' = ' + r)]));
          }],
          [function () {
            var a = pick([2, 4, 6]), T0 = rnd(2, 10), r = a * T0 * T0 / 2;
            return num(tx('Al abrir de a poco una llave, el caudal crece: c(t) = {0}t litros por minuto. ¿Cuántos litros salen en los primeros {1} minutos?', [a, T0]), '\\int_0^{' + T0 + '} ' + a + 't\\,dt', r,
              [{ v: a * T0 * T0, msg: tx('Así sería si saliera siempre el caudal final. El área bajo la recta es un triángulo.') }, { v: a * T0, msg: tx('Ese es el caudal al final, no lo acumulado.') }],
              [tx('El gráfico del caudal es una recta desde 0: el área es un triángulo.'), tx('Base {0}, altura {1}.', [T0, T('c(' + T0 + ') = ' + a * T0)])],
              tx('{0} litros.', [T('\\frac{' + T0 + '\\cdot ' + a * T0 + '}{2} = ' + r)]));
          }]
        ] },
        { id: 'propiedades', nombre: 'Propiedades de la integral', niveles: [
          [function () {
            var a = rnd(0, 3), b = a + rnd(1, 4), c = b + rnd(1, 4), P = nz(-9, 15), Q = nz(-9, 15);
            return num(tx('Si {0} y {1}, ¿cuánto vale la integral completa?', [T('\\int_{' + a + '}^{' + b + '} f = ' + P), T('\\int_{' + b + '}^{' + c + '} f = ' + Q)]), '\\int_{' + a + '}^{' + c + '} f(x)\\,dx', P + Q,
              [{ v: P - Q, msg: tx('Los tramos seguidos se suman.') }],
              [tx('El tramo de {0} a {1} es el de {0} a {2} más el de {2} a {1}.', [a, c, b]), T(P + ' + ' + par(Q)) + '.'],
              T(P + ' + ' + par(Q) + ' = ' + (P + Q)));
          }],
          [function () {
            var P = nz(-8, 12), k = nz(-4, 5), b = rnd(1, 6); if (k === 1) k = 2;
            return num(tx('Si {0}, ¿cuánto vale esta?', [T('\\int_0^{' + b + '} f = ' + P)]), '\\int_0^{' + b + '} ' + (k === 1 ? '' : k === -1 ? '-' : k) + 'f(x)\\,dx', k * P,
              [{ v: P + k, msg: tx('Multiplicar la función por {0} multiplica el área por {0}.', [k]) }],
              [tx('Si todas las alturas se multiplican por {0}, el área también.', [k]), T(k + '\\cdot ' + par(P)) + '.'],
              T(k + '\\cdot ' + par(P) + ' = ' + k * P));
          }],
          [function () {
            var a = rnd(0, 3), b = a + rnd(1, 5), P = nz(-9, 12), Q = nz(-6, 8);
            return num(tx('Si {0} y {1}, ¿cuánto vale esta? (ojo con el orden de los límites)', [T('\\int_{' + a + '}^{' + b + '} f = ' + P), T('\\int_{' + a + '}^{' + b + '} g = ' + Q)]), '\\int_{' + b + '}^{' + a + '} \\big(f(x) + g(x)\\big)\\,dx', -(P + Q),
              [{ v: P + Q, msg: tx('Al invertir los límites de integración, la integral cambia de signo.') }],
              [tx('Primero: {0}.', [T('\\int_{' + a + '}^{' + b + '}(f + g) = ' + (P + Q))]), tx('Recorrer al revés cambia el signo.')],
              T('\\int_{' + b + '}^{' + a + '} (f + g) = -' + par(P + Q) + ' = ' + (-(P + Q))));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 11 · El teorema fundamental ═════════════ */
      fundamental: [
        { id: 'primitivas', nombre: 'Primitivas', niveles: [
          [function () {
            var n = rnd(2, 6);
            return opcion(tx('¿Qué función tiene como derivada a esta? (una primitiva)'), 'f(x) = x^{' + n + '}', T('\\frac{x^{' + (n + 1) + '}}{' + (n + 1) + '}'), [T(n + 'x^{' + (n - 1) + '}'), T('x^{' + (n + 1) + '}')],
              [tx('Buscar una primitiva es derivar al revés.'), tx('Sube el exponente en 1 y divide por el nuevo exponente.')],
              tx('Comprueba derivando: {0}.', [T('\\left(\\frac{x^{' + (n + 1) + '}}{' + (n + 1) + '}\\right)\' = x^{' + n + '}')]),
              [tx('Esa es la derivada, no la primitiva.'), tx('Su derivada es {0}: sobra el {1}.', [T((n + 1) + 'x^{' + n + '}'), n + 1])]);
          }],
          [function () {
            var n = rnd(1, 4), a = (n + 1) * nz(-3, 4), c = a / (n + 1);
            return num(tx('La primitiva es {0}. ¿Cuánto vale c?', [T('F(x) = c\\,x^{' + (n + 1) + '}')]), 'f(x) = ' + a + 'x^{' + n + '}', c,
              [{ v: a * n, msg: tx('Eso es derivar. Para la primitiva se divide por el nuevo exponente.') }, { v: a, msg: tx('Falta dividir por {0}.', [n + 1]) }],
              [tx('Sube el exponente: {0}.', [n + 1]), tx('Divide {0} por {1}.', [a, n + 1])],
              tx('{0}. Comprobación: {1}.', [T('F(x) = \\frac{' + a + '}{' + (n + 1) + '}x^{' + (n + 1) + '} = ' + c + 'x^{' + (n + 1) + '}'), T('(' + c + 'x^{' + (n + 1) + '})\' = ' + a + 'x^{' + n + '}')]));
          }],
          [function () {
            var a = 3 * nz(-2, 3), b = nz(-5, 6), k = nz(-3, 3), r = a / 3 * k * k * k + b * k;
            return num(tx('F es la primitiva de f que vale 0 en x = 0. ¿Cuánto vale F({0})?', [k]), 'f(x) = ' + poly([[a, 'x^2'], [b, '']]), r,
              [{ v: a * k * k + b, msg: tx('Eso es {0}. Primero busca la primitiva.', [T('f(' + k + ')')]) }],
              [T('F(x) = ' + poly([[a / 3, 'x^3'], [b, 'x']])) + '.', tx('Reemplaza x = {0}.', [k])],
              T('F(' + k + ') = ' + a / 3 + '\\cdot' + par(k) + '^3 ' + (b * k < 0 ? '- ' + (-b * k) : '+ ' + b * k) + ' = ' + r));
          }]
        ] },
        { id: 'barrow', nombre: 'Calcular integrales con F(b) − F(a)', niveles: [
          [function () {
            var b = rnd(1, 9);
            return num(tx('Usa el teorema fundamental: si {0}, la integral es {1}.', [T('F\' = f'), T('F(b) - F(a)')]), '\\int_0^{' + b + '} 2x\\,dx', b * b,
              [{ v: 2 * b, msg: tx('Eso es {0}. Se necesita la primitiva {1}.', [T('f(' + b + ')'), T('F(x) = x^2')]) }],
              [tx('Una primitiva de {0} es {1}.', [T('2x'), T('x^2')]), T('F(' + b + ') - F(0)') + '.'],
              T(b + '^2 - 0^2 = ' + b * b));
          }],
          [function () {
            var a = rnd(-2, 2), b = a + rnd(1, 3), r = b * b * b - a * a * a;
            return num(tx('¿Cuánto vale la integral?'), '\\int_{' + a + '}^{' + b + '} 3x^2\\,dx', r,
              [{ v: 3 * b * b - 3 * a * a, msg: tx('Eso es {0}. Se usa la primitiva {1}.', [T('f(b) - f(a)'), T('F(x) = x^3')]) }],
              [tx('Primitiva: {0}.', [T('F(x) = x^3')]), T(b + '^3 - ' + par(a) + '^3') + '.'],
              T(b * b * b + ' - ' + par(a * a * a) + ' = ' + r));
          }],
          [function () {
            var c = 2 * nz(-2, 3), d = nz(-5, 6), a = rnd(0, 2), b = a + rnd(1, 4), r = c / 2 * (b * b - a * a) + d * (b - a);
            return num(tx('Busca la primitiva y aplica {0}.', [T('F(b) - F(a)')]), '\\int_{' + a + '}^{' + b + '} (' + lin(c, d) + ')\\,dx', r,
              [{ v: (c * b + d) - (c * a + d), msg: tx('Eso es {0}. Usa la primitiva.', [T('f(b) - f(a)')]) }],
              [T('F(x) = ' + poly([[c / 2, 'x^2'], [d, 'x']])) + '.', tx('{0} y {1}.', [T('F(' + b + ') = ' + (c / 2 * b * b + d * b)), T('F(' + a + ') = ' + (c / 2 * a * a + d * a))])],
              T((c / 2 * b * b + d * b) + ' - ' + par(c / 2 * a * a + d * a) + ' = ' + r));
          }]
        ] },
        { id: 'aplicar', nombre: 'Distancia desde la velocidad', niveles: [
          [function () {
            var a = pick([2, 4, 6, 8, 10]), T0 = rnd(2, 10), r = a * T0 * T0 / 2;
            return num(tx('Un auto parte del reposo y su velocidad es v(t) m/s. ¿Cuántos metros recorre en los primeros {0} segundos?', [T0]), 'v(t) = ' + a + 't', r,
              [{ v: a * T0, msg: tx('Esa es la velocidad final. La distancia es la integral de la velocidad.') }, { v: a * T0 * T0, msg: tx('Falta dividir por 2: la primitiva de {0} es {1}.', [T(a + 't'), T(fr(a, 2) + 't^2')]) }],
              [tx('Distancia = {0}.', [T('\\int_0^{' + T0 + '} ' + a + 't\\,dt')]), tx('Primitiva: {0}.', [T(a / 2 + 't^2')])],
              T(a / 2 + '\\cdot ' + T0 + '^2 = ' + r) + ' m.');
          }],
          [function () {
            var a = pick([2, 4, 6]), b = rnd(1, 10), T0 = rnd(2, 8), r = a / 2 * T0 * T0 + b * T0;
            return num(tx('Un ciclista acelera: su velocidad es v(t) m/s. ¿Cuántos metros recorre entre t = 0 y t = {0}?', [T0]), 'v(t) = ' + a + 't + ' + b, r,
              [{ v: a * T0 + b, msg: tx('Esa es la velocidad en t = {0}, no la distancia.', [T0]) }],
              [tx('Primitiva: {0}.', [T('s(t) = ' + poly([[a / 2, 't^2'], [b, 't']]))]), tx('Calcula {0}.', [T('s(' + T0 + ') - s(0)')])],
              T(a / 2 + '\\cdot ' + T0 * T0 + ' + ' + b + '\\cdot ' + T0 + ' = ' + r) + ' m.');
          }],
          [function () {
            var k = pick([3, 6]), a = rnd(0, 2), b = a + rnd(1, 3), r = k / 3 * (b * b * b - a * a * a);
            return num(tx('Un cohete de juguete sube con velocidad v(t) m/s. ¿Cuántos metros sube entre t = {0} y t = {1}?', [a, b]), 'v(t) = ' + k + 't^2', r,
              [{ v: k * (b * b - a * a), msg: tx('Eso es la diferencia de velocidades. Integra.') }],
              [tx('Primitiva: {0}.', [T((k / 3 === 1 ? '' : k / 3) + 't^3')]), T((k / 3 === 1 ? '' : k / 3 + '\\cdot') + '(' + b + '^3 - ' + a + '^3)') + '.'],
              T((k / 3 === 1 ? '' : k / 3 + '\\cdot') + '(' + b * b * b + ' - ' + a * a * a + ') = ' + r) + ' m.');
          }]
        ] },
        { id: 'derivararea', nombre: 'Derivar lo acumulado', niveles: [
          [function () {
            var m = nz(-4, 5), c = rnd(-6, 6), t = rnd(1, 6), r = m * t + c;
            return num(tx('A(t) es el área acumulada bajo f entre 0 y t. El teorema fundamental dice que A crece al ritmo de f.'), 'A(t) = \\int_0^{t} (' + lin(m, c) + ')\\,dx\\\\ A\'(' + t + ') = \\;?', r,
              [{ v: m * t * t / 2 + c * t, msg: tx('Eso es {0}: lo acumulado. Se pide a qué ritmo crece.', [T('A(' + t + ')')]) }],
              [T('A\'(t) = f(t)') + '.', tx('Calcula {0}.', [T('f(' + t + ')')])],
              T('A\'(' + t + ') = f(' + t + ') = ' + m + '\\cdot ' + t + (c < 0 ? ' - ' + (-c) : ' + ' + c) + ' = ' + r));
          }],
          [function () {
            var c = rnd(-5, 8), t = nz(-3, 4), r = t * t + c;
            return num(tx('Sin calcular ninguna integral: ¿cuánto vale la derivada?'), '\\frac{d}{dt}\\int_0^{t} (' + poly([[1, 'x^2'], [c, '']]) + ')\\,dx\\ \\Big|_{t = ' + t + '}', r,
              [{ v: t * t * t / 3 + c * t, msg: tx('Eso es la integral. Derivar e integrar se cancelan: queda la función.') }],
              [tx('Derivar lo acumulado devuelve la función original.'), tx('Evalúa {0} en {1}.', [T('x^2 ' + (c < 0 ? '- ' + (-c) : '+ ' + c)), t])],
              T(par(t) + '^2 ' + (c < 0 ? '- ' + (-c) : '+ ' + c) + ' = ' + r));
          }],
          [function () {
            return opcion(tx('¿Cuál de estas afirmaciones es el teorema fundamental del cálculo?'), null,
              T('\\frac{d}{dt}\\int_0^t f(x)\\,dx = f(t)'), [T('\\int_0^t f\'(x)\\,dx = f\'(t)'), T('\\frac{d}{dt}\\int_0^t f(x)\\,dx = 0')],
              [tx('Acumular y después medir el ritmo de lo acumulado…'), tx('…te devuelve lo que estabas acumulando.')],
              tx('Derivar lo acumulado devuelve la función original: cambiar y acumular son operaciones inversas.'),
              [tx('Integrar {0} da {1}, no {2}.', [T('f\''), T('f(t) - f(0)'), T('f\'(t)')]), tx('Lo acumulado sí cambia: crece al ritmo de f.')]);
          }]
        ] }
      ]
    };
  });
})();
