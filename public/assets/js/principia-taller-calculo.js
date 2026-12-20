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
    var FR = ' Puedes responder con fracción (ej.: 8/3).';
    function pesos(x) { return '$' + String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

    return {
      /* ═════════════ Capítulo 4 · Funciones ═════════════ */
      funciones: [
        { id: 'evaluar', nombre: 'Evaluar una función', niveles: [
          [function () {
            var a = nz(-6, 6), b = rnd(-9, 9), x = rnd(1, 6), r = a * x + b;
            return num('La máquina f recibe x y entrega f(x). ¿Cuánto entrega si le das ' + x + '?', 'f(x) = ' + lin(a, b) + '\\\\ f(' + x + ') = \\;?', r,
              [{ v: a + x + b, msg: T(a + 'x') + ' significa ' + a + ' por x, no ' + a + ' más x.' }],
              ['Escribe ' + x + ' en cada lugar donde dice x.', T(a + '\\cdot ' + x + ' = ' + a * x) + '; ahora ' + (b < 0 ? 'réstale ' + (-b) : 'súmale ' + b) + '.'],
              T('f(' + x + ') = ' + a + '\\cdot ' + x + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r));
          }],
          [function () {
            var b = nz(-5, 5), c = rnd(-9, 9), x = nz(-4, -1), r = x * x + b * x + c;
            return num('Evalúa con cuidado: el número es negativo. Usa paréntesis al reemplazar.', 'f(x) = ' + poly([[1, 'x^2'], [b, 'x'], [c, '']]) + '\\\\ f(' + x + ') = \\;?', r,
              [{ v: -(x * x) + b * x + c, msg: T(par(x) + '^2') + ' es positivo: menos por menos da más.' }],
              ['Reemplaza con paréntesis: ' + T(par(x) + '^2 ' + (b < 0 ? '-' : '+') + ' ' + Math.abs(b) + '\\cdot' + par(x) + (c ? (c < 0 ? ' - ' + (-c) : ' + ' + c) : '')) + '.', T(par(x) + '^2 = ' + x * x) + ' y ' + T(b + '\\cdot' + par(x) + ' = ' + b * x) + '.'],
              T('f(' + x + ') = ' + x * x + ' ' + (b * x < 0 ? '- ' + (-b * x) : '+ ' + b * x) + (c ? (c < 0 ? ' - ' + (-c) : ' + ' + c) : '') + ' = ' + r));
          }],
          [function () {
            var a = nz(-4, 5), b = rnd(-6, 6), k = nz(-3, 3), gk = k * k, r = a * gk + b, mal = Math.pow(a * k + b, 2);
            if (mal === r) { b += 1; r = a * gk + b; mal = Math.pow(a * k + b, 2); }
            return num('Dos máquinas en cadena: primero g, después f. ¿Cuánto sale?', 'f(x) = ' + lin(a, b) + '\\\\ g(x) = x^2\\\\ f(g(' + k + ')) = \\;?', r,
              [{ v: mal, msg: 'Aplicaste primero f y después g. En ' + T('f(g(x))') + ' se empieza por dentro: primero g.' }],
              ['Se resuelve de adentro hacia afuera: primero ' + T('g(' + k + ')') + '.', T('g(' + k + ') = ' + par(k) + '^2 = ' + gk) + '. Ahora calcula ' + T('f(' + gk + ')') + '.'],
              T('g(' + k + ') = ' + gk) + ', entonces ' + T('f(' + gk + ') = ' + a + '\\cdot ' + gk + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r) + '.');
          }]
        ] },
        { id: 'ecuaciones', nombre: 'Al revés: ¿qué x da ese resultado?', niveles: [
          [function () {
            var b = nz(-9, 12), x = rnd(-5, 12), c = x + b;
            return num('¿Qué número x hay que darle a la máquina para que entregue ' + c + '?', 'f(x) = ' + xp(b) + '\\\\ f(x) = ' + c, x,
              [{ v: c + b, msg: 'Para deshacer la máquina se hace la operación contraria.' }],
              ['Plantea la ecuación ' + T(xp(b) + ' = ' + c) + '.', b > 0 ? 'Resta ' + b + ' a ambos lados.' : 'Suma ' + (-b) + ' a ambos lados.'],
              T(xp(b) + ' = ' + c) + ' ⇒ ' + T('x = ' + x) + '.');
          }],
          [function () {
            var a = nz(-5, 6), x = nz(-6, 8), b = rnd(-10, 10), c = a * x + b;
            return num('¿Qué número x hace que la máquina entregue ' + c + '?', 'f(x) = ' + lin(a, b) + '\\\\ f(x) = ' + c, x,
              [{ v: (c + b) / a, msg: 'Para deshacer ' + (b < 0 ? '«−' + (-b) + '»' : '«+' + b + '»') + ' se hace lo contrario.' }, { v: c - b, msg: 'Vas bien: falta dividir por ' + par(a) + '.' }],
              ['Plantea ' + T(lin(a, b) + ' = ' + c) + '.', 'Deja sola la x: primero ' + (b < 0 ? 'suma ' + (-b) : 'resta ' + b) + ' y después divide por ' + par(a) + '.'],
              T(a + 'x = ' + (c - b)) + ' ⇒ ' + T('x = ' + (c - b) + '\\div' + par(a) + ' = ' + x) + '.');
          }],
          [function () {
            var p = rnd(-6, 5), q = rnd(p + 1, 8);
            return num('La función se anula (entrega 0) en dos valores de x. Escribe el mayor.', 'f(x) = (' + xm(p) + ')(' + xm(q) + ')', q,
              [{ v: -q, msg: 'Revisa el signo: ' + T(xm(q)) + ' vale cero cuando x = ' + q + '.' }, { v: p, msg: 'Ese es el menor de los dos.' }],
              ['Un producto vale cero cuando alguno de sus factores vale cero.', T(xm(p) + ' = 0') + ' o ' + T(xm(q) + ' = 0') + '.'],
              'Los ceros son ' + T('x = ' + p) + ' y ' + T('x = ' + q) + '; el mayor es ' + q + '.');
          }]
        ] },
        { id: 'leerlineal', nombre: 'Leer una función lineal', niveles: [
          [function () {
            var m = nz(-5, 5), n = rnd(-9, 9);
            return num('¿En qué altura corta esta recta al eje vertical? (es decir, ¿cuánto vale f(0)?)', 'f(x) = ' + lin(m, n), n,
              [{ v: m, msg: 'Ese número es la pendiente: dice cuánto sube por cada paso, no dónde corta.' }],
              ['El eje vertical es donde x = 0.', T('f(0) = ' + m + '\\cdot 0' + (n < 0 ? ' - ' + (-n) : ' + ' + n)) + '.'],
              T('f(0) = ' + n) + ': la recta corta el eje vertical en ' + n + '.');
          }],
          [function () {
            var m = nz(-6, 6), n = rnd(-8, 8);
            return opcion('¿Qué hace esta función a medida que x crece?', 'f(x) = ' + lin(m, n),
              m > 0 ? 'Sube: cada vez que x aumenta en 1, f aumenta en ' + m : 'Baja: cada vez que x aumenta en 1, f disminuye en ' + (-m),
              [m > 0 ? 'Baja: cada vez que x aumenta en 1, f disminuye en ' + m : 'Sube: cada vez que x aumenta en 1, f aumenta en ' + (-m), 'Sube y baja: depende del valor de ' + n],
              ['Mira el número que acompaña a la x: es la pendiente.', 'Pendiente positiva sube; negativa baja.'],
              'La pendiente es ' + m + ': ' + (m > 0 ? 'positiva, la recta sube.' : 'negativa, la recta baja.'),
              ['Fíjate en el signo de ' + m + '.', 'El número suelto solo dice dónde corta el eje; una recta no cambia de dirección.']);
          }],
          [function () {
            var m = nz(-5, 5), x0 = nz(-6, 6), n = -m * x0;
            return num('¿En qué valor de x corta esta recta al eje horizontal? (donde f(x) = 0)', 'f(x) = ' + lin(m, n), x0,
              [{ v: -x0, msg: 'Revisa el signo al despejar.' }, { v: n, msg: 'Ese es el corte con el eje vertical. Ahora busca dónde f vale 0.' }],
              ['Plantea ' + T(lin(m, n) + ' = 0') + '.', 'Despeja: ' + T(m + 'x = ' + (-n)) + '.'],
              T(m + 'x = ' + (-n)) + ' ⇒ ' + T('x = ' + x0) + '.');
          }]
        ] },
        { id: 'modelar', nombre: 'Modelar con funciones', niveles: [
          [function () {
            var base = pick([5, 8, 10, 12]) * 1000, p = pick([1, 2, 3, 4]) * 1000;
            return opcion('Un plan de celular cobra ' + pesos(base) + ' fijos al mes y ' + pesos(p) + ' por cada GB extra. ¿Qué función da el costo C según los GB extra g?', null,
              T('C(g) = ' + base + ' + ' + p + 'g'), [T('C(g) = ' + p + ' + ' + base + 'g'), T('C(g) = ' + (base + p) + 'g')],
              ['Lo fijo se paga una vez; lo que depende de g se multiplica por g.', 'Si g = 0, debes pagar solo el cargo fijo.'],
              T('C(g) = ' + base + ' + ' + p + 'g') + ': el cargo fijo más ' + pesos(p) + ' por cada GB.',
              ['Así se cobraría ' + pesos(base) + ' por cada GB.', 'Así, si no usas GB extra, pagarías $0: falta el cargo fijo.']);
          }],
          [function () {
            var base = pick([900, 1200, 1500]), p = pick([140, 150, 160, 180]), k = pick([80, 120, 150, 200, 250]), r = base + p * k;
            return num('La cuenta de luz cobra un cargo fijo de ' + pesos(base) + ' más ' + pesos(p) + ' por kWh. ¿Cuánto pagas (en pesos) si consumes ' + k + ' kWh?', 'C(k) = ' + base + ' + ' + p + 'k', r,
              [{ v: (base + p) * k, msg: 'El cargo fijo se paga una sola vez, no por cada kWh.' }],
              ['Reemplaza k por ' + k + '.', T(p + '\\cdot ' + k + ' = ' + p * k) + '; súmale el cargo fijo.'],
              T('C(' + k + ') = ' + base + ' + ' + p * k + ' = ' + r) + ' pesos.');
          }],
          [function () {
            var base = pick([1000, 1500, 2000, 2500]), p = pick([120, 150, 180, 200]), X = base + 100 * p, Y = base + 200 * p;
            return num('Si consumes 100 kWh pagas ' + pesos(X) + ' y si consumes 200 kWh pagas ' + pesos(Y) + '. La cuenta es un cargo fijo más un precio por kWh. ¿De cuánto es el cargo fijo (en pesos)?', null, base,
              [{ v: p, msg: 'Ese es el precio por kWh. Te falta el cargo fijo.' }, { v: Y - X, msg: 'Esa diferencia es lo que cuestan 100 kWh, no el cargo fijo.' }],
              ['Los 100 kWh de diferencia cuestan ' + pesos(Y - X) + ': cada kWh vale ' + pesos(p) + '.', 'A ' + pesos(X) + ' réstale lo que cuestan 100 kWh.'],
              'Precio por kWh: ' + T('(' + Y + ' - ' + X + ')\\div 100 = ' + p) + '. Cargo fijo: ' + T(X + ' - 100\\cdot ' + p + ' = ' + base) + ' pesos.');
          }]
        ] }
      ],

      /* ═════════════ Capítulo 5 · Razón de cambio ═════════════ */
      pendiente: [
        { id: 'pend2p', nombre: 'Pendiente entre dos puntos', niveles: [
          [function () {
            var m = rnd(1, 6), x1 = rnd(0, 3), dx = rnd(1, 4), y1 = rnd(0, 6), x2 = x1 + dx, y2 = y1 + m * dx;
            return num('¿Cuál es la pendiente de la recta que pasa por estos dos puntos?', '(' + x1 + ',\\ ' + y1 + ')\\quad\\text{y}\\quad(' + x2 + ',\\ ' + y2 + ')', m,
              [{ v: dx / (m * dx), msg: 'La pendiente es cuánto cambia y dividido por cuánto cambia x, no al revés.' }, { v: m * dx, msg: 'Eso es cuánto subió en total. Divídelo por cuánto avanzó x.' }],
              ['Pendiente = ' + T('\\frac{\\Delta y}{\\Delta x}') + '.', T('\\Delta y = ' + y2 + ' - ' + y1 + ' = ' + (y2 - y1)) + ' y ' + T('\\Delta x = ' + x2 + ' - ' + x1 + ' = ' + dx) + '.'],
              T('m = \\frac{' + (y2 - y1) + '}{' + dx + '} = ' + m));
          }],
          [function () {
            var m = nz(-6, -1), x1 = rnd(-4, 2), dx = rnd(1, 4), y1 = rnd(-3, 8), x2 = x1 + dx, y2 = y1 + m * dx;
            return num('¿Cuál es la pendiente? (puede ser negativa)', '(' + x1 + ',\\ ' + y1 + ')\\quad\\text{y}\\quad(' + x2 + ',\\ ' + y2 + ')', m,
              [{ v: -m, msg: 'Si y baja mientras x avanza, la pendiente es negativa.' }],
              ['Resta en el mismo orden arriba y abajo: segundo punto menos primero.', T('\\Delta y = ' + y2 + ' - ' + par(y1) + ' = ' + (y2 - y1)) + ', ' + T('\\Delta x = ' + x2 + ' - ' + par(x1) + ' = ' + dx) + '.'],
              T('m = \\frac{' + (y2 - y1) + '}{' + dx + '} = ' + m));
          }],
          [function () {
            var dx, dy;
            do { dx = rnd(2, 6); dy = nz(-7, 7); } while (gcd(dx, dy) === Math.abs(dx) || dy % dx === 0);
            var x1 = rnd(-3, 3), y1 = rnd(-4, 5), x2 = x1 + dx, y2 = y1 + dy;
            return num('¿Cuál es la pendiente?' + FR, '(' + x1 + ',\\ ' + y1 + ')\\quad\\text{y}\\quad(' + x2 + ',\\ ' + y2 + ')', dy / dx,
              [{ v: dx / dy, msg: 'La pendiente es ' + T('\\Delta y') + ' sobre ' + T('\\Delta x') + ', no al revés.' }],
              [T('\\Delta y = ' + dy) + ' y ' + T('\\Delta x = ' + dx) + '.', 'No siempre da entero: déjalo como fracción.'],
              T('m = \\frac{' + y2 + ' - ' + par(y1) + '}{' + x2 + ' - ' + par(x1) + '} = ' + fr(dy, dx)));
          }]
        ] },
        { id: 'velmedia', nombre: 'Velocidad media', niveles: [
          [function () {
            var v = pick([40, 50, 60, 70, 80, 90, 100]), t = rnd(2, 5), d = v * t;
            return num('Un bus recorre ' + d + ' km en ' + t + ' horas. ¿Cuál fue su velocidad media (en km/h)?', '\\bar v = \\frac{\\Delta s}{\\Delta t}', v,
              [{ v: d * t, msg: 'La velocidad es distancia dividida por tiempo.' }, { v: t / d, msg: 'Al revés: distancia sobre tiempo.' }],
              ['Velocidad media = distancia ÷ tiempo.', T(d + '\\div ' + t) + '.'],
              T('\\bar v = \\frac{' + d + '}{' + t + '} = ' + v) + ' km/h.');
          }],
          [function () {
            var v = pick([60, 70, 80, 90, 100, 110]), h0 = pick([8, 9, 10, 14, 16]), media = pick([0.5, 1.5, 2.5]), t = media, d = v * t;
            var ini = h0 + ':00', fin = (h0 + Math.floor(t)) + ':30';
            return num('Saliste a las ' + ini + ' y llegaste a las ' + fin + ', después de recorrer ' + fx(d) + ' km. ¿A qué velocidad media fuiste (en km/h)?', null, v,
              [{ v: d / (Math.floor(t) + 0.3), msg: 'Media hora no es 0,3 horas: es 0,5 horas.' }],
              ['¿Cuántas horas pasaron? Media hora es ' + T('0{,}5') + ' h.', 'Pasaron ' + fx(t) + ' h. Ahora divide la distancia por ese tiempo.'],
              T('\\bar v = \\frac{' + fx(d) + '}{' + fx(t) + '} = ' + v) + ' km/h.');
          }],
          [function () {
            var v1, v2, t1, t2, r;
            do { v1 = pick([40, 50, 60, 80]); v2 = pick([90, 100, 110, 120]); t1 = rnd(1, 3); t2 = rnd(1, 3); r = (v1 * t1 + v2 * t2) / (t1 + t2); }
            while (r !== Math.round(r) || r === (v1 + v2) / 2);
            return num('Manejas ' + t1 + ' h a ' + v1 + ' km/h y después ' + t2 + ' h a ' + v2 + ' km/h. ¿Cuál fue tu velocidad media en todo el viaje (en km/h)?', null, r,
              [{ v: (v1 + v2) / 2, msg: 'No basta con promediar las velocidades: estuviste distinto tiempo a cada una. Usa distancia total ÷ tiempo total.' }],
              ['Distancia total: ' + T(v1 + '\\cdot ' + t1 + ' + ' + v2 + '\\cdot ' + t2 + ' = ' + (v1 * t1 + v2 * t2)) + ' km.', 'Tiempo total: ' + (t1 + t2) + ' h.'],
              T('\\bar v = \\frac{' + (v1 * t1 + v2 * t2) + '}{' + (t1 + t2) + '} = ' + r) + ' km/h.');
          }]
        ] },
        { id: 'tasa', nombre: 'Tasa media de cambio', niveles: [
          [function () {
            var a = pick([2010, 2012, 2015]), n = rnd(2, 8), c = pick([150, 200, 250, 300, 400]), p1 = rnd(20, 60) * 100, p2 = p1 + c * n;
            return num('Un pueblo tenía ' + p1 + ' habitantes en ' + a + ' y ' + p2 + ' en ' + (a + n) + '. ¿En cuántos habitantes creció en promedio cada año?', null, c,
              [{ v: p2 - p1, msg: 'Ese es el crecimiento total. Repártelo entre los ' + n + ' años.' }],
              ['Crecimiento total: ' + T(p2 + ' - ' + p1 + ' = ' + (p2 - p1)) + '.', 'Pasaron ' + n + ' años.'],
              T('\\frac{' + (p2 - p1) + '}{' + n + '} = ' + c) + ' habitantes por año.');
          }],
          [function () {
            var a = rnd(-3, 3), b = a + rnd(1, 4), r = a + b;
            return num('¿Cuál es la tasa media de cambio de f entre x = ' + a + ' y x = ' + b + '?', 'f(x) = x^2\\\\ \\frac{f(' + b + ') - f(' + a + ')}{' + b + ' - ' + par(a) + '}', r,
              [{ v: b * b - a * a, msg: 'Eso es cuánto cambió f. Falta dividir por cuánto cambió x.' }],
              [T('f(' + b + ') = ' + b * b) + ' y ' + T('f(' + a + ') = ' + a * a) + '.', 'Divide la diferencia por ' + (b - a) + '.'],
              T('\\frac{' + b * b + ' - ' + a * a + '}{' + (b - a) + '} = \\frac{' + (b * b - a * a) + '}{' + (b - a) + '} = ' + r));
          }],
          [function () {
            var k = pick([2, 3, 4, 5]), a = rnd(0, 3), b = a + rnd(1, 4), r = k * (a + b);
            return num('Un carro de juguete avanza según s(t) metros a los t segundos. ¿Cuál es su velocidad media entre t = ' + a + ' y t = ' + b + ' (en m/s)?', 's(t) = ' + k + 't^2', r,
              [{ v: k * (b * b - a * a), msg: 'Eso es la distancia recorrida. Divídela por el tiempo.' }, { v: k * b, msg: 'Revisa: usa la posición en los dos instantes.' }],
              [T('s(' + b + ') = ' + k * b * b) + ' y ' + T('s(' + a + ') = ' + k * a * a) + '.', 'Recorrió ' + k * (b * b - a * a) + ' m en ' + (b - a) + ' s.'],
              T('\\bar v = \\frac{' + k * b * b + ' - ' + k * a * a + '}{' + (b - a) + '} = ' + r) + ' m/s.');
          }]
        ] },
        { id: 'recta', nombre: 'La ecuación de la recta', niveles: [
          [function () {
            var n = rnd(-6, 8), m = nz(-4, 5), x = rnd(1, 6), r = n + m * x;
            return num('Una recta corta el eje vertical en ' + n + ' y tiene pendiente ' + m + '. ¿Cuánto vale y cuando x = ' + x + '?', 'y = mx + n', r,
              [{ v: m + n + x, msg: 'La pendiente se multiplica por x.' }],
              ['La ecuación es ' + T('y = ' + lin(m, n)) + '.', 'Reemplaza x por ' + x + '.'],
              T('y = ' + m + '\\cdot ' + x + (n < 0 ? ' - ' + (-n) : ' + ' + n) + ' = ' + r));
          }],
          [function () {
            var m = nz(-5, 5), x0 = nz(-4, 5), y0 = rnd(-8, 10), n = y0 - m * x0;
            return num('Una recta tiene pendiente ' + m + ' y pasa por el punto (' + x0 + ', ' + y0 + '). ¿Dónde corta el eje vertical (el valor de n)?', 'y = ' + m + 'x + n', n,
              [{ v: y0 + m * x0, msg: 'Revisa el signo al despejar n.' }, { v: y0, msg: 'Esa es la altura en x = ' + x0 + ', no en x = 0.' }],
              ['El punto debe cumplir la ecuación: ' + T(y0 + ' = ' + m + '\\cdot' + par(x0) + ' + n') + '.', T(y0 + ' = ' + m * x0 + ' + n') + '.'],
              T('n = ' + y0 + ' - ' + par(m * x0) + ' = ' + n) + '.');
          }],
          [function () {
            var m = nz(-4, 4), x1 = rnd(-3, 2), dx = rnd(1, 3), y1 = rnd(-5, 6), x2 = x1 + dx, y2 = y1 + m * dx, x3 = x2 + rnd(1, 4), r = y1 + m * (x3 - x1);
            return num('Una recta pasa por (' + x1 + ', ' + y1 + ') y (' + x2 + ', ' + y2 + '). ¿Cuánto vale y cuando x = ' + x3 + '?', null, r,
              [{ v: y2 + (x3 - x2), msg: 'La recta no sube de a 1: usa su pendiente.' }],
              ['Primero la pendiente: ' + T('m = \\frac{' + (y2 - y1) + '}{' + dx + '} = ' + m) + '.', 'De x = ' + x2 + ' a x = ' + x3 + ' avanzas ' + (x3 - x2) + ' pasos de ' + m + '.'],
              T('y = ' + y2 + ' + ' + par(m) + '\\cdot ' + (x3 - x2) + ' = ' + r) + '.');
          }]
        ] }
      ],

      /* ═════════════ Capítulo 6 · Límites ═════════════ */
      limites: [
        { id: 'sustituir', nombre: 'Límites por reemplazo', niveles: [
          [function () {
            var b = nz(-5, 6), c = rnd(-9, 9), a = nz(-4, 5), r = b * a + c;
            return num('Cuando la expresión no tiene problemas en el punto, el límite se obtiene reemplazando. ¿Cuánto vale?', '\\lim_{x\\to ' + a + '} (' + lin(b, c) + ')', r,
              [{ v: b + a + c, msg: T(b + 'x') + ' es ' + b + ' por x.' }],
              ['Reemplaza x por ' + a + '.', T(b + '\\cdot' + par(a) + ' = ' + b * a) + '.'],
              T(b + '\\cdot' + par(a) + (c < 0 ? ' - ' + (-c) : ' + ' + c) + ' = ' + r));
          }],
          [function () {
            var a = nz(-4, 4), b = nz(-5, 5), c = rnd(-6, 6), r = a * a - b * a + c;
            return num('¿Cuánto vale el límite?', '\\lim_{x\\to ' + a + '} (' + poly([[1, 'x^2'], [-b, 'x'], [c, '']]) + ')', r,
              [{ v: -(a * a) - b * a + c, msg: T(par(a) + '^2') + ' es positivo.' }],
              ['Reemplaza con paréntesis.', T(par(a) + '^2 = ' + a * a) + ' y ' + T(-b + '\\cdot' + par(a) + ' = ' + (-b * a)) + '.'],
              T(a * a + (-b * a < 0 ? ' - ' + (b * a) : ' + ' + (-b * a)) + (c ? (c < 0 ? ' - ' + (-c) : ' + ' + c) : '') + ' = ' + r));
          }],
          [function () {
            var a, c, d, q, b;
            do { a = nz(-3, 4); c = rnd(-3, 4); d = a + c; } while (d === 0);
            q = nz(-4, 5); b = q * d - a * a;
            return num('El denominador no se anula en el punto: basta reemplazar. ¿Cuánto vale?', '\\lim_{x\\to ' + a + '} \\frac{' + poly([[1, 'x^2'], [b, '']]) + '}{' + xp(c) + '}', q,
              [{ v: (a * a + b), msg: 'Ese es solo el numerador. Divídelo por el denominador.' }],
              ['Numerador en x = ' + a + ': ' + T(par(a) + '^2 ' + (b < 0 ? '- ' + (-b) : '+ ' + b) + ' = ' + (a * a + b)) + '.', 'Denominador: ' + T(a + (c < 0 ? ' - ' + (-c) : ' + ' + c) + ' = ' + d) + '.'],
              T('\\frac{' + (a * a + b) + '}{' + d + '} = ' + q));
          }]
        ] },
        { id: 'factorizar', nombre: 'Cuando aparece 0/0', niveles: [
          [function () {
            var a = rnd(1, 7);
            return opcion('Si reemplazas x = ' + a + ' en esta expresión, ¿qué obtienes?', '\\frac{x^2 - ' + a * a + '}{x - ' + a + '}',
              T('\\frac{0}{0}') + ': no se puede concluir todavía, hay que simplificar', [T('0') + ': el límite es cero', 'Que el límite no existe'],
              ['Calcula arriba y abajo por separado con x = ' + a + '.', T(a + '^2 - ' + a * a + ' = 0') + ' y ' + T(a + ' - ' + a + ' = 0') + '.'],
              'Arriba y abajo dan 0: ' + T('\\frac00') + ' no es un número. Es una señal para simplificar antes de reemplazar.',
              ['Arriba da 0, pero abajo también: ' + T('\\frac00') + ' no es 0.', '0/0 no dice que no exista: dice que hay que mirar más de cerca.']);
          }],
          [function () {
            var a = nz(-6, 7);
            return num('Simplifica y después reemplaza. ¿Cuánto vale el límite?', '\\lim_{x\\to ' + a + '} \\frac{x^2 - ' + a * a + '}{' + xm(a) + '}', 2 * a,
              [{ v: 0, msg: 'Reemplazar directo da 0/0, que no es 0. Primero simplifica.' }, { v: a, msg: 'Casi: después de simplificar queda ' + T(xp(a)) + '.' }],
              ['Diferencia de cuadrados: ' + T('x^2 - ' + a * a + ' = (' + xm(a) + ')(' + xp(a) + ')') + '.', 'Cancela ' + T('(' + xm(a) + ')') + ' y reemplaza.'],
              T('\\frac{(' + xm(a) + ')(' + xp(a) + ')}{' + xm(a) + '} = ' + xp(a) + '\\;\\to\\; ' + a + ' + ' + par(a) + ' = ' + 2 * a));
          }],
          [function () {
            var a = nz(-5, 5), b = nz(-6, 6); if (b === -a) b = -a + 1 || 2;
            return num('Factoriza el numerador, simplifica y reemplaza.', '\\lim_{x\\to ' + a + '} \\frac{' + poly([[1, 'x^2'], [b - a, 'x'], [-a * b, '']]) + '}{' + xm(a) + '}', a + b,
              [{ v: 0, msg: 'Reemplazar directo da 0/0. Simplifica primero.' }, { v: a - b, msg: 'Revisa el signo del otro factor.' }],
              ['Como abajo hay ' + T(xm(a)) + ', ese factor está escondido arriba.', 'El numerador es ' + T('(' + xm(a) + ')(' + xp(b) + ')') + '.'],
              T('\\frac{(' + xm(a) + ')(' + xp(b) + ')}{' + xm(a) + '} = ' + xp(b) + '\\;\\to\\; ' + a + ' + ' + par(b) + ' = ' + (a + b)));
          }]
        ] },
        { id: 'infinito', nombre: 'Límites al infinito', niveles: [
          [function () {
            var k = rnd(2, 50);
            return opcion('Cuando x se hace enorme (1.000, 1.000.000, …), ¿a qué se acerca esta expresión?', '\\lim_{x\\to\\infty} \\frac{' + k + '}{x}',
              T('0'), [T(k), T('\\infty')],
              ['Prueba con x = 1.000 y x = 1.000.000.', T('\\frac{' + k + '}{1\\,000\\,000}') + ' ya es diminuto.'],
              'Repartir ' + k + ' entre cada vez más partes deja partes cada vez más chicas: se acerca a 0.',
              ['El ' + k + ' se reparte entre x: crece el denominador.', 'El denominador crece, no el resultado.']);
          }],
          [function () {
            var a = nz(-6, 8), c = nz(1, 6), b = rnd(-9, 9), d = nz(-9, 9); if (b * c === a * d) d++;
            return num('Cuando x es enorme, lo que manda son los términos con x.' + FR, '\\lim_{x\\to\\infty} \\frac{' + lin(a, b) + '}{' + lin(c, d) + '}', a / c,
              [{ v: b / d, msg: 'Los números sueltos casi no pesan cuando x es enorme: mira los coeficientes de x.' }],
              ['Divide arriba y abajo por x: ' + T('\\frac{' + a + ' + ' + par(b) + '/x}{' + c + ' + ' + par(d) + '/x}') + '.', 'Cuando x crece, ' + T('\\frac{\\text{número}}{x}\\to 0') + '.'],
              T('\\frac{' + a + ' + 0}{' + c + ' + 0} = ' + fr(a, c)));
          }],
          [function () {
            var a = nz(-5, 6), c = nz(1, 5), b = rnd(-9, 9), d = nz(1, 9), menor = Math.random() < 0.4;
            if (menor) {
              return num('Compara los grados de arriba y abajo. ¿A qué se acerca?', '\\lim_{x\\to\\infty} \\frac{' + lin(a, b) + '}{' + poly([[c, 'x^2'], [d, '']]) + '}', 0,
                [{ v: a / c, msg: 'Abajo hay ' + T('x^2') + ', que crece mucho más rápido que x.' }],
                ['¿Qué crece más rápido: x o ' + T('x^2') + '?', 'Divide arriba y abajo por ' + T('x^2') + '.'],
                'Abajo crece como ' + T('x^2') + ' y arriba solo como x: el cociente se acerca a 0.');
            }
            return num('Compara los términos de mayor grado.' + FR, '\\lim_{x\\to\\infty} \\frac{' + poly([[a, 'x^2'], [b, 'x']]) + '}{' + poly([[c, 'x^2'], [d, '']]) + '}', a / c,
              [{ v: b / d, msg: 'Mandan los términos con ' + T('x^2') + '.' }],
              ['Divide arriba y abajo por ' + T('x^2') + '.', 'Todo lo que queda dividido por x se va a 0.'],
              T('\\frac{' + a + '}{' + c + '} = ' + fr(a, c)));
          }]
        ] },
        { id: 'series', nombre: 'Sucesiones y sumas infinitas', niveles: [
          [function () {
            var k = rnd(-5, 9);
            return num('n toma los valores 1, 2, 3, … hasta el infinito. ¿A qué número se acerca la sucesión?', 'a_n = ' + (k ? k + ' + ' : '') + '\\frac{1}{n}', k,
              [{ v: k + 1, msg: 'Ese es el primer término. Para n enorme, ' + T('\\frac1n') + ' es casi 0.' }],
              ['Calcula ' + T('a_{10}') + ', ' + T('a_{100}') + ' y ' + T('a_{1000}') + '.', T('\\frac1n \\to 0') + '.'],
              T('\\lim_{n\\to\\infty}\\left(' + (k ? k + ' + ' : '') + '\\frac1n\\right) = ' + k));
          }],
          [function () {
            var a = pick([2, 4, 6, 8, 10, 16, 20]);
            return num('Aquiles corre ' + a + ' m, después la mitad, después la mitad de eso, y así para siempre. ¿Cuántos metros recorre en total?', a + ' + ' + fr(a, 2) + ' + ' + fr(a, 4) + ' + ' + fr(a, 8) + ' + \\cdots', 2 * a,
              [{ v: a, msg: 'Ese es solo el primer tramo.' }, { v: 1.5 * a, msg: 'Faltan infinitos tramos más, aunque sean pequeños.' }],
              ['Cada vez le falta exactamente lo mismo que acaba de correr para llegar a ' + 2 * a + '.', 'Suma geométrica: ' + T('\\frac{a}{1 - r}') + ' con ' + T('r = \\tfrac12') + '.'],
              T('\\frac{' + a + '}{1 - \\frac12} = ' + 2 * a) + ' m. Infinitos tramos, distancia finita: así se resuelve la paradoja de Zenón.');
          }],
          [function () {
            var d = pick([3, 4, 5]), n = d === 3 ? pick([1, 2]) : 1, a = pick([1, 2, 3, 4, 6, 9]), r = a / (1 - n / d);
            return num('Suma infinita: cada término es el anterior multiplicado por ' + n + '/' + d + '. ¿Cuánto da en total?' + FR, a + ' + ' + a + '\\cdot\\frac{' + n + '}{' + d + '} + ' + a + '\\cdot\\left(\\frac{' + n + '}{' + d + '}\\right)^2 + \\cdots', r,
              [{ v: a / (n / d), msg: 'La fórmula es ' + T('\\frac{a}{1 - r}') + ', no ' + T('\\frac{a}{r}') + '.' }, { v: a * (1 + n / d), msg: 'Faltan infinitos términos.' }],
              ['Primer término ' + T('a = ' + a) + ', razón ' + T('r = \\frac{' + n + '}{' + d + '}') + '.', T('1 - r = \\frac{' + (d - n) + '}{' + d + '}') + '.'],
              T('\\frac{' + a + '}{1 - \\frac{' + n + '}{' + d + '}} = ' + a + '\\cdot\\frac{' + d + '}{' + (d - n) + '} = ' + fr(a * d, d - n)));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 7 · La derivada ═════════════ */
      derivada: [
        { id: 'secante', nombre: 'De la secante a la tangente', niveles: [
          [function () {
            var a = rnd(-3, 3), b = a + rnd(1, 3);
            return num('Pendiente de la recta secante de f entre x = ' + a + ' y x = ' + b + '.', 'f(x) = x^2', a + b,
              [{ v: b * b - a * a, msg: 'Falta dividir por ' + T('\\Delta x = ' + (b - a)) + '.' }],
              [T('f(' + b + ') = ' + b * b) + ', ' + T('f(' + a + ') = ' + a * a) + '.', 'Pendiente = ' + T('\\frac{\\Delta f}{\\Delta x}') + '.'],
              T('\\frac{' + b * b + ' - ' + a * a + '}{' + (b - a) + '} = ' + (a + b)));
          }],
          [function () {
            var a = rnd(1, 4), h = pick([0.1, 0.01, 0.5]), r = Math.round((2 * a + h) * 1000) / 1000;
            return num('Acerca el segundo punto: ¿cuál es la pendiente de la secante entre x = ' + a + ' y x = ' + fx(a + h) + '? (usa coma decimal)', 'f(x) = x^2\\\\ \\frac{f(' + a + '+h) - f(' + a + ')}{h}\\\\ h = ' + fx(h), r,
              [{ v: 2 * a, msg: 'Casi: esa es la pendiente justo en el punto (con h = 0). Con h = ' + fx(h) + ' da un poquito más.' }],
              ['Desarrolla: ' + T('\\frac{(' + a + '+h)^2 - ' + a * a + '}{h} = ' + 2 * a + ' + h') + '.', 'Reemplaza h = ' + fx(h) + '.'],
              T(2 * a + ' + ' + fx(h) + ' = ' + fx(r)));
          }],
          [function () {
            var k = pick([1, 2, 3]), a = nz(-4, 4), r = 2 * k * a;
            return num('¿A qué número se acercan las pendientes de las secantes cuando h se hace diminuto?', 'f(x) = ' + (k === 1 ? '' : k) + 'x^2\\\\ \\lim_{h\\to 0}\\frac{f(' + a + '+h) - f(' + a + ')}{h}', r,
              [{ v: k * a * a, msg: 'Eso es ' + T('f(' + a + ')') + '. Se busca la pendiente, no la altura.' }],
              ['Desarrolla ' + T((k === 1 ? '' : k) + '(' + a + '+h)^2 - ' + (k === 1 ? '' : k) + par(a) + '^2') + ' y divide por h.', 'Queda ' + T(r + ' + ' + (k === 1 ? '' : k) + 'h') + '; ahora haz h → 0.'],
              T('\\frac{' + (k === 1 ? '' : k) + '(' + 2 * a + 'h + h^2)}{h} = ' + r + ' + ' + (k === 1 ? '' : k) + 'h \\;\\to\\; ' + r));
          }]
        ] },
        { id: 'enunpunto', nombre: 'La derivada en un punto', niveles: [
          [function () {
            var m = nz(-6, 6), b = rnd(-9, 9), a = nz(-5, 5);
            return num('Una recta tiene la misma pendiente en todos sus puntos. ¿Cuánto vale la derivada en x = ' + a + '?', 'f(x) = ' + lin(m, b) + '\\\\ f\'(' + a + ') = \\;?', m,
              [{ v: m * a + b, msg: 'Eso es ' + T('f(' + a + ')') + ': la altura. La derivada es la pendiente.' }, { v: b, msg: 'El número suelto no tiene que ver con la inclinación.' }],
              ['La derivada es la pendiente de la recta tangente.', 'La tangente a una recta es la misma recta.'],
              T('f\'(' + a + ') = ' + m) + ': la pendiente de la recta.');
          }],
          [function () {
            var k = nz(-4, 5), a = nz(-4, 4), r = 2 * k * a;
            return num('Usa que la derivada de ' + T('x^2') + ' es ' + T('2x') + '.', 'f(x) = ' + (k === 1 ? '' : k === -1 ? '-' : k) + 'x^2\\\\ f\'(' + a + ') = \\;?', r,
              [{ v: k * a * a, msg: 'Eso es ' + T('f(' + a + ')') + ', no la pendiente.' }, { v: 2 * a, msg: 'Falta el factor ' + k + ' que multiplica.' }],
              ['Si ' + T('(x^2)\' = 2x') + ', entonces ' + T('(' + k + 'x^2)\' = ' + 2 * k + 'x') + '.', 'Reemplaza x = ' + a + '.'],
              T('f\'(x) = ' + 2 * k + 'x\\\\ f\'(' + a + ') = ' + 2 * k + '\\cdot' + par(a) + ' = ' + r));
          }],
          [function () {
            var b = nz(-6, 6), c = rnd(-5, 5), a = nz(-4, 4), r = 2 * a + b;
            return num('La derivada de una suma es la suma de las derivadas.', 'f(x) = ' + poly([[1, 'x^2'], [b, 'x'], [c, '']]) + '\\\\ f\'(' + a + ') = \\;?', r,
              [{ v: a * a + b * a + c, msg: 'Eso es ' + T('f(' + a + ')') + '. Primero deriva.' }, { v: 2 * a + b + c, msg: 'La derivada de un número suelto es 0.' }],
              [T('(x^2)\' = 2x') + ', ' + T('(' + b + 'x)\' = ' + b) + ', ' + T('(' + c + ')\' = 0') + '.', T('f\'(x) = ' + lin(2, b)) + '.'],
              T('f\'(' + a + ') = 2\\cdot' + par(a) + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r));
          }]
        ] },
        { id: 'interpretar', nombre: 'Qué significa la derivada', niveles: [
          [function () {
            var v = nz(-8, 12), s0 = rnd(0, 50);
            return num('La posición de un ciclista es s(t) metros a los t segundos. ¿Qué velocidad marca su velocímetro en t = ' + rnd(1, 9) + ' s (en m/s)?', 's(t) = ' + poly([[v, 't'], [s0, '']]), v,
              [{ v: s0, msg: 'Esa es la posición de partida, no la velocidad.' }],
              ['La velocidad instantánea es la derivada de la posición.', 'Una recta tiene la misma pendiente siempre.'],
              T('s\'(t) = ' + v) + ': va a ' + v + ' m/s en todo momento.');
          }],
          [function () {
            var k = pick([1, 2, 3, 4, 5]), t = rnd(1, 6), r = 2 * k * t;
            return num('Una piedra cae: recorre s(t) metros en t segundos. ¿Qué velocidad lleva exactamente en t = ' + t + ' s (en m/s)?', 's(t) = ' + (k === 1 ? '' : k) + 't^2', r,
              [{ v: k * t, msg: 'Esa es la velocidad media entre 0 y ' + t + ' s. Se pide la del instante.' }, { v: k * t * t, msg: 'Eso es la distancia recorrida, no la velocidad.' }],
              ['Velocidad instantánea = derivada: ' + T('s\'(t) = ' + 2 * k + 't') + '.', 'Reemplaza t = ' + t + '.'],
              T('s\'(' + t + ') = ' + 2 * k + '\\cdot ' + t + ' = ' + r) + ' m/s.');
          }],
          [function () {
            var a = nz(-5, 5), m = nz(-6, 6);
            return opcion('Sabes que ' + T('f\'(' + a + ') = ' + m) + '. ¿Qué significa?', null,
              'Cerca de x = ' + a + ', si x avanza un poquito, f ' + (m > 0 ? 'sube' : 'baja') + ' unas ' + Math.abs(m) + ' veces ese poquito',
              ['Que f(' + a + ') vale ' + m, 'Que f ' + (m > 0 ? 'baja' : 'sube') + ' en todas partes'],
              ['La derivada habla de cómo cambia f, no de cuánto vale.', 'Es la pendiente de la tangente en x = ' + a + '.'],
              'La derivada es la pendiente justo en ese punto: dice qué tan rápido cambia f allí, y su signo dice si sube o baja.',
              ['Eso sería ' + T('f(' + a + ')') + ', no ' + T('f\'(' + a + ')') + '.', 'La derivada describe lo que pasa cerca de un punto, no en todas partes; y el signo ' + (m > 0 ? 'positivo dice que sube' : 'negativo dice que baja') + '.']);
          }]
        ] },
        { id: 'tangente', nombre: 'La recta tangente', niveles: [
          [function () {
            var a = nz(-5, 5);
            return num('¿Cuál es la pendiente de la recta tangente a la parábola en x = ' + a + '?', 'f(x) = x^2', 2 * a,
              [{ v: a * a, msg: 'Esa es la altura del punto. La pendiente es ' + T('f\'(' + a + ')') + '.' }],
              [T('f\'(x) = 2x') + '.', 'Reemplaza x = ' + a + '.'],
              T('f\'(' + a + ') = 2\\cdot' + par(a) + ' = ' + 2 * a));
          }],
          [function () {
            var a = nz(-4, 4), r = a * a + 2 * a;
            return num('La recta tangente a la parábola en x = ' + a + ' toca el punto (' + a + ', ' + a * a + '). ¿Qué altura tiene la tangente en x = ' + (a + 1) + '?', 'f(x) = x^2', r,
              [{ v: (a + 1) * (a + 1), msg: 'Esa es la altura de la parábola, no de la tangente: la recta se separa de la curva.' }],
              ['Pendiente de la tangente: ' + T('2\\cdot' + par(a) + ' = ' + 2 * a) + '.', 'Desde el punto de contacto avanzas 1 en x: la recta sube ' + 2 * a + '.'],
              T(a * a + ' + ' + par(2 * a) + ' = ' + r) + '. La parábola en cambio vale ' + (a + 1) * (a + 1) + ': la tangente solo la toca en un punto.');
          }],
          [function () {
            var a = nz(-5, 5), r = -a * a;
            return num('¿Dónde corta el eje vertical la recta tangente a la parábola en x = ' + a + '?', 'f(x) = x^2', r,
              [{ v: a * a, msg: 'Revisa el signo: ' + T('n = y_0 - m x_0') + '.' }, { v: 2 * a, msg: 'Esa es la pendiente. Falta encontrar n.' }],
              ['La tangente es ' + T('y = ' + 2 * a + 'x + n') + ' y pasa por ' + T('(' + a + ',\\ ' + a * a + ')') + '.', T(a * a + ' = ' + 2 * a + '\\cdot' + par(a) + ' + n') + '.'],
              T('n = ' + a * a + ' - ' + par(2 * a * a) + ' = ' + r) + '. La tangente es ' + T('y = ' + 2 * a + 'x ' + (r < 0 ? '- ' + (-r) : '+ ' + r)) + '.');
          }]
        ] }
      ],

      /* ═════════════ Capítulo 8 · Reglas para derivar ═════════════ */
      reglas: [
        { id: 'potencia', nombre: 'Regla de la potencia', niveles: [
          [function () {
            var n = rnd(2, 9);
            return opcion('¿Cuál es la derivada?', '\\frac{d}{dx}\\,x^{' + n + '}', T(n + 'x^{' + (n - 1) + '}'), [T('x^{' + (n - 1) + '}'), T(n + 'x^{' + n + '}')],
              ['El exponente baja como factor…', '…y al exponente se le resta 1.'],
              T('(x^{' + n + '})\' = ' + n + 'x^{' + (n - 1) + '}') + ': el ' + n + ' baja y el exponente queda en ' + (n - 1) + '.',
              ['Falta bajar el ' + n + ' como factor.', 'Al exponente se le resta 1.']);
          }],
          [function () {
            var a = nz(-5, 5), n = rnd(2, 4), k = nz(-2, 2), r = a * n * Math.pow(k, n - 1);
            return num('Deriva y evalúa.', 'f(x) = ' + (a === 1 ? '' : a === -1 ? '-' : a) + 'x^{' + n + '}\\\\ f\'(' + k + ') = \\;?', r,
              [{ v: a * Math.pow(k, n), msg: 'Eso es ' + T('f(' + k + ')') + '. Primero deriva.' }, { v: n * Math.pow(k, n - 1), msg: 'Falta multiplicar por ' + a + '.' }],
              [T('f\'(x) = ' + a * n + 'x^{' + (n - 1) + '}') + '.', 'Reemplaza x = ' + k + ': ' + T(par(k) + '^{' + (n - 1) + '} = ' + Math.pow(k, n - 1)) + '.'],
              T('f\'(' + k + ') = ' + a * n + '\\cdot' + par(k) + '^{' + (n - 1) + '} = ' + r));
          }],
          [function () {
            if (Math.random() < 0.5) {
              var a = nz(1, 6), k = nz(-3, 3);
              return num('La regla también sirve con exponentes negativos: ' + T('\\frac{1}{x} = x^{-1}') + '.' + FR, 'f(x) = \\frac{' + a + '}{x}\\\\ f\'(' + k + ') = \\;?', -a / (k * k),
                [{ v: a / (k * k), msg: 'Al bajar el exponente −1 aparece un signo menos.' }, { v: -a / k, msg: 'El exponente queda en −2: ' + T('x^{-2} = \\frac{1}{x^2}') + '.' }],
                [T('f(x) = ' + a + 'x^{-1}') + ', entonces ' + T('f\'(x) = -' + a + 'x^{-2}') + '.', T('f\'(x) = -\\frac{' + a + '}{x^2}') + '; reemplaza x = ' + k + '.'],
                T('f\'(' + k + ') = -\\frac{' + a + '}{' + par(k) + '^2} = ' + fr(-a, k * k)));
            }
            var m = rnd(1, 5);
            return num('La raíz es una potencia: ' + T('\\sqrt{x} = x^{1/2}') + '.' + FR, 'f(x) = \\sqrt{x}\\\\ f\'(' + m * m + ') = \\;?', 1 / (2 * m),
              [{ v: m / 2, msg: 'El exponente queda en ' + T('-\\tfrac12') + ': la raíz va abajo.' }, { v: 1 / m, msg: 'No olvides el ' + T('\\tfrac12') + ' que baja como factor.' }],
              [T('f\'(x) = \\tfrac12 x^{-1/2} = \\frac{1}{2\\sqrt{x}}') + '.', T('\\sqrt{' + m * m + '} = ' + m) + '.'],
              T('f\'(' + m * m + ') = \\frac{1}{2\\cdot ' + m + '} = ' + fr(1, 2 * m)));
          }]
        ] },
        { id: 'polinomio', nombre: 'Derivar polinomios', niveles: [
          [function () {
            var a = nz(-4, 5), b = nz(-6, 6), c = rnd(-9, 9), x = nz(-3, 3), r = 2 * a * x + b;
            return num('Deriva término a término y evalúa.', 'f(x) = ' + poly([[a, 'x^2'], [b, 'x'], [c, '']]) + '\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: a * x * x + b * x + c, msg: 'Eso es ' + T('f(' + x + ')') + '. Primero deriva.' }, { v: 2 * a * x + b + c, msg: 'La derivada del número suelto es 0.' }],
              [T('f\'(x) = ' + lin(2 * a, b)) + '.', 'Reemplaza x = ' + x + '.'],
              T('f\'(' + x + ') = ' + 2 * a + '\\cdot' + par(x) + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r));
          }],
          [function () {
            var a = nz(-3, 3), b = nz(-4, 4), c = nz(-6, 6), d = rnd(-9, 9), x = nz(-2, 2), r = 3 * a * x * x + 2 * b * x + c;
            return num('Deriva y evalúa.', 'f(x) = ' + poly([[a, 'x^3'], [b, 'x^2'], [c, 'x'], [d, '']]) + '\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: a * x * x * x + b * x * x + c * x + d, msg: 'Eso es ' + T('f(' + x + ')') + '.' }, { v: a * x * x + b * x + c, msg: 'Al derivar, cada exponente baja como factor: ' + T('(x^3)\' = 3x^2') + '.' }],
              [T('f\'(x) = ' + poly([[3 * a, 'x^2'], [2 * b, 'x'], [c, '']])) + '.', 'Reemplaza x = ' + x + ' con paréntesis.'],
              T('f\'(' + x + ') = ' + 3 * a + '\\cdot' + par(x) + '^2 ' + (2 * b * x < 0 ? '- ' + (-2 * b * x) : '+ ' + 2 * b * x) + (c < 0 ? ' - ' + (-c) : ' + ' + c) + ' = ' + r));
          }],
          [function () {
            var a = nz(-3, 3), b = nz(-4, 4), c = rnd(-6, 6), x = nz(-3, 3), r = 6 * a * x + 2 * b;
            return num('La segunda derivada es derivar dos veces. Dice si la curva se dobla hacia arriba o hacia abajo.', 'f(x) = ' + poly([[a, 'x^3'], [b, 'x^2'], [c, 'x']]) + '\\\\ f\'\'(' + x + ') = \\;?', r,
              [{ v: 3 * a * x * x + 2 * b * x + c, msg: 'Esa es la primera derivada. Deriva una vez más.' }],
              [T('f\'(x) = ' + poly([[3 * a, 'x^2'], [2 * b, 'x'], [c, '']])) + '.', T('f\'\'(x) = ' + lin(6 * a, 2 * b)) + '.'],
              T('f\'\'(' + x + ') = ' + 6 * a + '\\cdot' + par(x) + (2 * b < 0 ? ' - ' + (-2 * b) : ' + ' + 2 * b) + ' = ' + r));
          }]
        ] },
        { id: 'producto', nombre: 'Producto y cociente', niveles: [
          [function () {
            var a = nz(-6, 6), x = nz(-4, 4), r = 2 * x + a;
            return num('Regla del producto: ' + T('(uv)\' = u\'v + uv\'') + '.', 'f(x) = x\\,(' + xp(a) + ')\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: 1, msg: 'La derivada de un producto no es el producto de las derivadas.' }],
              [T('u = x,\\ u\' = 1') + '; ' + T('v = ' + xp(a) + ',\\ v\' = 1') + '.', T('f\'(x) = 1\\cdot(' + xp(a) + ') + x\\cdot 1 = ' + lin(2, a)) + '.'],
              T('f\'(' + x + ') = 2\\cdot' + par(x) + (a < 0 ? ' - ' + (-a) : ' + ' + a) + ' = ' + r));
          }],
          [function () {
            var a = nz(-4, 4), b = nz(-5, 5), x = nz(-3, 3), r = (x * x + b) + (x + a) * 2 * x;
            return num('Usa la regla del producto.', 'f(x) = (' + xp(a) + ')(' + poly([[1, 'x^2'], [b, '']]) + ')\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: 2 * x, msg: 'No se multiplican las derivadas: ' + T('(uv)\' = u\'v + uv\'') + '.' }],
              [T('u\' = 1') + ' y ' + T('v\' = 2x') + '.', T('f\'(x) = (' + poly([[1, 'x^2'], [b, '']]) + ') + (' + xp(a) + ')\\cdot 2x') + '.'],
              T('f\'(' + x + ') = ' + (x * x + b) + ' + ' + par(x + a) + '\\cdot' + par(2 * x) + ' = ' + r));
          }],
          [function () {
            var a = nz(-5, 5), x; do { x = rnd(-3, 3); } while (x + a === 0);
            return num('Regla del cociente: ' + T('\\left(\\frac{u}{v}\\right)\' = \\frac{u\'v - uv\'}{v^2}') + '.' + FR, 'f(x) = \\frac{x}{' + xp(a) + '}\\\\ f\'(' + x + ') = \\;?', a / ((x + a) * (x + a)),
              [{ v: 1, msg: 'No se dividen las derivadas: usa la regla del cociente.' }, { v: -a / ((x + a) * (x + a)), msg: 'Revisa el orden: arriba va ' + T('u\'v - uv\'') + '.' }],
              [T('u\'v - uv\' = 1\\cdot(' + xp(a) + ') - x\\cdot 1 = ' + a) + '.', T('f\'(x) = \\frac{' + a + '}{(' + xp(a) + ')^2}') + '.'],
              T('f\'(' + x + ') = \\frac{' + a + '}{' + par(x + a) + '^2} = ' + fr(a, (x + a) * (x + a))));
          }]
        ] },
        { id: 'cadena', nombre: 'Regla de la cadena', niveles: [
          [function () {
            var a = nz(-5, 5), x = nz(-3, 3), r = 2 * (x + a);
            return num('Una función dentro de otra: deriva la de afuera y multiplica por la derivada de la de adentro.', 'f(x) = (' + xp(a) + ')^2\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: (x + a) * (x + a), msg: 'Eso es ' + T('f(' + x + ')') + '. Primero deriva.' }, { v: 2 * x, msg: 'Derivaste solo ' + T('x^2') + ': lo de adentro es ' + T(xp(a)) + ' completo.' }],
              [T('f\'(x) = 2(' + xp(a) + ')\\cdot 1') + '.', 'Reemplaza x = ' + x + '.'],
              T('f\'(' + x + ') = 2\\cdot' + par(x + a) + ' = ' + r));
          }],
          [function () {
            var a = nz(-3, 3), b = rnd(-4, 4), n = pick([2, 3]), x = nz(-2, 2), u = a * x + b, r = n * a * Math.pow(u, n - 1);
            if (a === 1) { a = 2; u = a * x + b; r = n * a * Math.pow(u, n - 1); }
            return num('Regla de la cadena: no olvides multiplicar por la derivada de lo de adentro.', 'f(x) = (' + lin(a, b) + ')^{' + n + '}\\\\ f\'(' + x + ') = \\;?', r,
              [{ v: n * Math.pow(u, n - 1), msg: 'Falta multiplicar por la derivada de lo de adentro, que es ' + a + '.' }],
              [T('f\'(x) = ' + n + '(' + lin(a, b) + ')^{' + (n - 1) + '}\\cdot ' + par(a)) + '.', 'En x = ' + x + ', lo de adentro vale ' + u + '.'],
              T('f\'(' + x + ') = ' + n + '\\cdot' + par(u) + (n - 1 > 1 ? '^{' + (n - 1) + '}' : '') + '\\cdot' + par(a) + ' = ' + r));
          }],
          [function () {
            var k = rnd(1, 5), a = pick([1, 2, 3, 4, 6]), x = rnd(0, 6), b = k * k - a * x;
            return num('Raíz de una función: cadena con ' + T('(\\sqrt{u})\' = \\frac{1}{2\\sqrt{u}}') + '.' + FR, 'f(x) = \\sqrt{' + lin(a, b) + '}\\\\ f\'(' + x + ') = \\;?', a / (2 * k),
              [{ v: 1 / (2 * k), msg: 'Falta multiplicar por la derivada de lo de adentro, que es ' + a + '.' }],
              ['En x = ' + x + ': ' + T(a + '\\cdot ' + x + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + k * k) + ', y su raíz es ' + k + '.', T('f\'(x) = \\frac{' + a + '}{2\\sqrt{' + lin(a, b) + '}}') + '.'],
              T('f\'(' + x + ') = \\frac{' + a + '}{2\\cdot ' + k + '} = ' + fr(a, 2 * k)));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 9 · Optimizar ═════════════ */
      optimizar: [
        { id: 'vertice', nombre: 'Mínimos y máximos de una parábola', niveles: [
          [function () {
            var h = nz(-6, 6), k = rnd(-9, 9);
            return num('¿En qué valor de x esta función es mínima?', 'f(x) = (' + xm(h) + ')^2 ' + (k < 0 ? '- ' + (-k) : '+ ' + k), h,
              [{ v: -h, msg: 'El cuadrado vale 0 cuando ' + T(xm(h) + ' = 0') + '. Revisa el signo.' }, { v: k, msg: 'Ese es el valor mínimo de f, no el x donde ocurre.' }],
              ['Un cuadrado nunca es negativo: lo menos que vale es 0.', '¿Cuándo vale 0 ' + T('(' + xm(h) + ')^2') + '?'],
              'El mínimo ocurre en ' + T('x = ' + h) + ' y allí ' + T('f = ' + k) + '.');
          }],
          [function () {
            var h = nz(-6, 6), c = rnd(-9, 9), b = -2 * h;
            return num('¿En qué valor de x es mínima? Usa la derivada: en el mínimo la pendiente es cero.', 'f(x) = ' + poly([[1, 'x^2'], [b, 'x'], [c, '']]), h,
              [{ v: -h, msg: 'Revisa el signo al despejar ' + T('2x ' + (b < 0 ? '- ' + (-b) : '+ ' + b) + ' = 0') + '.' }],
              [T('f\'(x) = ' + lin(2, b)) + '.', 'Resuelve ' + T(lin(2, b) + ' = 0') + '.'],
              T(lin(2, b) + ' = 0 \\;\\Rightarrow\\; x = ' + h));
          }],
          [function () {
            var a = pick([1, 2, 3]), h = nz(-4, 5), b = 2 * a * h, c = rnd(-5, 10), r = -a * h * h + b * h + c;
            return num('Esta parábola tiene un máximo. ¿Cuál es el valor máximo de f?', 'f(x) = ' + poly([[-a, 'x^2'], [b, 'x'], [c, '']]), r,
              [{ v: h, msg: 'Ese es el x donde está el máximo. Ahora calcula f en ese punto.' }],
              [T('f\'(x) = ' + lin(-2 * a, b)) + ' se anula en ' + T('x = ' + h) + '.', 'Calcula ' + T('f(' + h + ')') + '.'],
              'Máximo en ' + T('x = ' + h) + ': ' + T('f(' + h + ') = ' + r) + '.');
          }]
        ] },
        { id: 'criticos', nombre: 'Puntos críticos', niveles: [
          [function () {
            var h = nz(-6, 6), b = -2 * h;
            return num('¿Dónde la pendiente de f es cero?', 'f(x) = ' + poly([[1, 'x^2'], [b, 'x']]), h,
              [{ v: -h, msg: 'Revisa el signo al despejar.' }],
              [T('f\'(x) = ' + lin(2, b)) + '.', 'Iguala a cero.'],
              T('x = ' + h));
          }],
          [function () {
            var k = rnd(1, 5);
            return num('Esta función tiene dos puntos donde la pendiente es cero. Escribe el positivo.', 'f(x) = x^3 - ' + 3 * k * k + 'x', k,
              [{ v: k * k, msg: 'Ese es ' + T('x^2') + '. Falta sacar la raíz.' }, { v: 3 * k * k, msg: 'Iguala la derivada a 0 y despeja x.' }],
              [T('f\'(x) = 3x^2 - ' + 3 * k * k) + '.', T('3x^2 = ' + 3 * k * k + ' \\Rightarrow x^2 = ' + k * k) + '.'],
              T('x = \\pm ' + k) + '; el positivo es ' + k + '.');
          }],
          [function () {
            var k = rnd(1, 4), cual = Math.random() < 0.5 ? k : -k;
            return opcion('En x = ' + cual + ' la pendiente de f es cero. ¿Qué hay allí? Mira el signo de la segunda derivada.', 'f(x) = x^3 - ' + 3 * k * k + 'x\\\\ f\'\'(x) = 6x',
              cual > 0 ? 'Un mínimo local' : 'Un máximo local', [cual > 0 ? 'Un máximo local' : 'Un mínimo local', 'Ni máximo ni mínimo'],
              [T('f\'\'(' + cual + ') = ' + 6 * cual) + '.', 'Segunda derivada positiva: la curva se dobla hacia arriba (como un valle).'],
              T('f\'\'(' + cual + ') = ' + 6 * cual) + (cual > 0 ? ' > 0: forma de valle, mínimo local.' : ' < 0: forma de cima, máximo local.'),
              ['Revisa el signo de ' + T('f\'\'(' + cual + ')') + '.', 'Con segunda derivada distinta de 0 sí es máximo o mínimo.']);
          }]
        ] },
        { id: 'problemas', nombre: 'Problemas de optimización', niveles: [
          [function () {
            var lado = rnd(3, 15), P = 4 * lado;
            return num('Con ' + P + ' m de reja quieres cercar un terreno rectangular con la mayor área posible. ¿Cuál es esa área (en m²)?', 'A(x) = x\\,(' + P / 2 + ' - x)', lado * lado,
              [{ v: P * P / 2, msg: 'Revisa: si un lado mide x, el otro mide ' + P / 2 + ' − x.' }, { v: lado, msg: 'Ese es el lado. Se pide el área.' }],
              [T('A\'(x) = ' + P / 2 + ' - 2x') + ' se anula en ' + T('x = ' + lado) + '.', 'El mejor rectángulo es un cuadrado de lado ' + lado + '.'],
              T('A(' + lado + ') = ' + lado + '\\cdot ' + lado + ' = ' + lado * lado) + ' m².');
          }],
          [function () {
            var q = rnd(2, 12), L = 4 * q, x = q, area = x * (L - 2 * x);
            return num('Cercas un corral junto a un río: el lado del río no necesita reja. Tienes ' + L + ' m de reja. ¿Cuál es el área máxima (en m²)?', 'A(x) = x\\,(' + L + ' - 2x)', area,
              [{ v: (L / 4) * (L / 4), msg: 'Ese sería un cuadrado cercado por los cuatro lados; aquí uno no se cerca.' }, { v: x, msg: 'Ese es el ancho óptimo; falta el área.' }],
              [T('A\'(x) = ' + L + ' - 4x') + ' se anula en ' + T('x = ' + x) + '.', 'El lado paralelo al río mide ' + T(L + ' - 2\\cdot ' + x + ' = ' + (L - 2 * x)) + '.'],
              T('A(' + x + ') = ' + x + '\\cdot ' + (L - 2 * x) + ' = ' + area) + ' m².');
          }],
          [function () {
            var s = 6 * rnd(1, 5), x = s / 6;
            return num('Con una lámina cuadrada de ' + s + ' cm de lado haces una caja sin tapa: cortas un cuadrado de lado x en cada esquina y doblas. ¿Qué corte x da el mayor volumen (en cm)?', 'V(x) = x\\,(' + s + ' - 2x)^2', x,
              [{ v: s / 4, msg: 'Revisa la derivada: ' + T('V\'(x) = (' + s + ' - 2x)(' + s + ' - 6x)') + '.' }, { v: s / 2, msg: 'Con ese corte la base mide 0: la caja no guarda nada.' }],
              [T('V\'(x) = (' + s + ' - 2x)^2 - 4x(' + s + ' - 2x) = (' + s + ' - 2x)(' + s + ' - 6x)') + '.', 'Los ceros son ' + T('x = ' + s / 2) + ' (sin caja) y otro.'],
              T(s + ' - 6x = 0 \\;\\Rightarrow\\; x = ' + x) + ' cm. Volumen: ' + T(x + '\\cdot ' + (s - 2 * x) + '^2 = ' + x * (s - 2 * x) * (s - 2 * x)) + ' cm³.');
          }]
        ] },
        { id: 'ganancia', nombre: 'Precios e ingresos', niveles: [
          [function () {
            var A = pick([200, 300, 400, 600]), B = pick([2, 4, 5, 10]), p = rnd(5, Math.floor(A / B) - 5), q = A - B * p, r = p * q;
            return num('Si vendes empanadas a $p, vendes ' + T(A + ' - ' + B + 'p') + ' al día. ¿Cuánto ingresas (en pesos) si las vendes a $' + p + '?', 'I(p) = p\\,(' + A + ' - ' + B + 'p)', r,
              [{ v: q, msg: 'Esas son las empanadas vendidas. Multiplica por el precio.' }],
              ['A ese precio vendes ' + T(A + ' - ' + B + '\\cdot ' + p + ' = ' + q) + ' empanadas.', 'Ingreso = precio × cantidad.'],
              T(p + '\\cdot ' + q + ' = ' + r) + ' pesos.');
          }],
          [function () {
            var B = pick([2, 4, 5, 10]), pm = rnd(10, 60), A = 2 * B * pm;
            return num('Con la misma idea: si vendes a $p, vendes ' + T(A + ' - ' + B + 'p') + ' unidades. ¿Qué precio da el mayor ingreso (en pesos)?', 'I(p) = p\\,(' + A + ' - ' + B + 'p) = ' + A + 'p - ' + B + 'p^2', pm,
              [{ v: A / B, msg: 'A ese precio no vendes nada.' }, { v: A / (4 * B), msg: 'Revisa la derivada: ' + T('I\'(p) = ' + A + ' - ' + 2 * B + 'p') + '.' }],
              [T('I\'(p) = ' + A + ' - ' + 2 * B + 'p') + '.', 'Iguala a cero y despeja p.'],
              T(A + ' - ' + 2 * B + 'p = 0 \\;\\Rightarrow\\; p = ' + pm) + ' pesos.');
          }],
          [function () {
            var B = pick([1, 2, 5]), c = pick([10, 20, 30, 40]), pm, A;
            do { pm = rnd(c + 5, c + 60); A = B * (2 * pm - c); } while (A <= 0);
            return num('Ahora cada unidad te cuesta $' + c + ' hacerla. Si vendes a $p, vendes ' + T(A + ' - ' + (B === 1 ? '' : B) + 'p') + '. ¿Qué precio da la mayor ganancia (en pesos)?', 'G(p) = (p - ' + c + ')(' + A + ' - ' + (B === 1 ? '' : B) + 'p)', pm,
              [{ v: A / (2 * B), msg: 'Ese precio maximiza el ingreso, pero olvida el costo de ' + c + ' por unidad.' }],
              ['Desarrolla: ' + T('G(p) = -' + (B === 1 ? '' : B) + 'p^2 + ' + (A + B * c) + 'p - ' + A * c) + '.', T('G\'(p) = ' + (A + B * c) + ' - ' + 2 * B + 'p') + '.'],
              T(2 * B + 'p = ' + (A + B * c) + ' \\;\\Rightarrow\\; p = ' + pm) + ' pesos.');
          }]
        ] }
      ],

      /* ═════════════ Capítulo 10 · La integral ═════════════ */
      integral: [
        { id: 'rectangulos', nombre: 'Sumas de rectángulos', niveles: [
          [function () {
            var k = rnd(2, 9), a = rnd(0, 4), b = a + rnd(1, 6), r = k * (b - a);
            return num('Área bajo una función constante: es un rectángulo.', '\\int_{' + a + '}^{' + b + '} ' + k + '\\,dx', r,
              [{ v: k * b, msg: 'El ancho del rectángulo es ' + T(b + ' - ' + a) + ', no ' + b + '.' }],
              ['Altura ' + k + ', ancho ' + T(b + ' - ' + a + ' = ' + (b - a)) + '.', 'Área = altura × ancho.'],
              T(k + '\\cdot ' + (b - a) + ' = ' + r));
          }],
          [function () {
            var b = rnd(3, 8), r = b * (b + 1) / 2;
            return num('Aproxima el área bajo f(x) = x entre 0 y ' + b + ' con ' + b + ' rectángulos de ancho 1, usando la altura del borde derecho de cada uno. ¿Cuánto suma?', '1 + 2 + \\cdots + ' + b, r,
              [{ v: b * b / 2, msg: 'Esa es el área exacta (un triángulo). Los rectángulos se pasan un poco.' }],
              ['Las alturas son 1, 2, …, ' + b + ' y cada ancho es 1.', 'Suma esas alturas.'],
              T('1 + 2 + \\cdots + ' + b + ' = ' + r) + '. El área exacta es ' + T(fr(b * b, 2)) + ': con más rectángulos la suma se acerca a ella.');
          }],
          [function () {
            var b = rnd(2, 5), r = b * (b + 1) * (2 * b + 1) / 6;
            return num('Aproxima el área bajo ' + T('f(x) = x^2') + ' entre 0 y ' + b + ' con ' + b + ' rectángulos de ancho 1 (altura del borde derecho). ¿Cuánto suma?', '1^2 + 2^2 + \\cdots + ' + b + '^2', r,
              [{ v: b * b * b / 3, msg: 'Esa es el área exacta. Se pide la suma de los rectángulos.' }, { v: b * (b + 1) / 2, msg: 'Las alturas son los cuadrados: 1, 4, 9, …' }],
              ['Las alturas son ' + T('1^2, 2^2, \\ldots, ' + b + '^2') + '.', 'Calcula cada cuadrado y súmalos.'],
              T(Array.apply(null, Array(b)).map(function (_, i) { return (i + 1) * (i + 1); }).join(' + ') + ' = ' + r) + '. El área exacta es ' + T(fr(b * b * b, 3)) + '.');
          }]
        ] },
        { id: 'areasgeo', nombre: 'Áreas bajo rectas', niveles: [
          [function () {
            var m = pick([1, 2, 3, 4]), b = 2 * rnd(1, 5), r = m * b * b / 2;
            return num('El área bajo la recta forma un triángulo.', '\\int_0^{' + b + '} ' + (m === 1 ? '' : m) + 'x\\,dx', r,
              [{ v: m * b * b, msg: 'El área de un triángulo es base por altura dividido por 2.' }],
              ['Base ' + b + ', altura ' + T('f(' + b + ') = ' + m * b) + '.', T('\\frac{\\text{base}\\cdot\\text{altura}}{2}') + '.'],
              T('\\frac{' + b + '\\cdot ' + m * b + '}{2} = ' + r));
          }],
          [function () {
            var m = pick([1, 2, 3]), c = rnd(0, 5), a = rnd(0, 3), b = a + 2 * rnd(1, 3), fa = m * a + c, fb = m * b + c, r = (b - a) * (fa + fb) / 2;
            return num('El área forma un trapecio.', '\\int_{' + a + '}^{' + b + '} (' + lin(m, c) + ')\\,dx', r,
              [{ v: (b - a) * fb, msg: 'Eso es un rectángulo con la altura mayor: el trapecio es más chico.' }],
              ['Las alturas en los extremos son ' + T('f(' + a + ') = ' + fa) + ' y ' + T('f(' + b + ') = ' + fb) + '.', 'Trapecio: ancho por el promedio de las alturas.'],
              T(fr(b - a, 1) + '\\cdot\\frac{' + fa + ' + ' + fb + '}{2} = ' + r));
          }],
          [function () {
            var m = pick([1, 2]), a = rnd(1, 4), b = rnd(1, 5); if (a === b) b++;
            var r = m * (b * b - a * a) / 2;
            return num('Bajo el eje horizontal el área cuenta con signo negativo.' + FR, '\\int_{-' + a + '}^{' + b + '} ' + (m === 1 ? '' : m) + 'x\\,dx', r,
              [{ v: m * (a * a + b * b) / 2, msg: 'La parte entre ' + (-a) + ' y 0 está bajo el eje: se resta.' }],
              ['Triángulo bajo el eje: ' + T(fr(m * a * a, 2)) + ' (negativo). Sobre el eje: ' + T(fr(m * b * b, 2)) + '.', 'Resta el de abajo al de arriba.'],
              T(fr(m * b * b, 2) + ' - ' + fr(m * a * a, 2) + ' = ' + fr(m * (b * b - a * a), 2)));
          }]
        ] },
        { id: 'acumular', nombre: 'Acumular un caudal', niveles: [
          [function () {
            var c = rnd(2, 15), t = rnd(3, 20), r = c * t;
            return num('Un grifo entrega ' + c + ' litros por minuto. ¿Cuántos litros salen en ' + t + ' minutos?', '\\int_0^{' + t + '} ' + c + '\\,dt', r,
              [{ v: c + t, msg: 'Se acumulan ' + c + ' litros por cada uno de los ' + t + ' minutos.' }],
              ['Caudal constante: el área es un rectángulo.', T(c + '\\cdot ' + t) + '.'],
              T(c + '\\cdot ' + t + ' = ' + r) + ' litros.');
          }],
          [function () {
            var c1 = rnd(2, 10), t1 = rnd(2, 10), c2 = rnd(2, 10), t2 = rnd(2, 10); if (c1 === c2) c2++;
            var r = c1 * t1 + c2 * t2;
            return num('El grifo entrega ' + c1 + ' L/min durante ' + t1 + ' minutos y después ' + c2 + ' L/min durante ' + t2 + ' minutos. ¿Cuántos litros salen en total?', null, r,
              [{ v: (c1 + c2) / 2 * (t1 + t2), msg: 'No basta promediar los caudales: duraron distinto tiempo. Suma lo de cada tramo.' }],
              ['Primer tramo: ' + T(c1 + '\\cdot ' + t1 + ' = ' + c1 * t1) + ' L.', 'Segundo tramo: ' + T(c2 + '\\cdot ' + t2 + ' = ' + c2 * t2) + ' L.'],
              T(c1 * t1 + ' + ' + c2 * t2 + ' = ' + r) + ' litros.');
          }],
          [function () {
            var a = pick([2, 4, 6]), T0 = rnd(2, 10), r = a * T0 * T0 / 2;
            return num('Al abrir de a poco una llave, el caudal crece: c(t) = ' + a + 't litros por minuto. ¿Cuántos litros salen en los primeros ' + T0 + ' minutos?', '\\int_0^{' + T0 + '} ' + a + 't\\,dt', r,
              [{ v: a * T0 * T0, msg: 'Así sería si saliera siempre el caudal final. El área bajo la recta es un triángulo.' }, { v: a * T0, msg: 'Ese es el caudal al final, no lo acumulado.' }],
              ['El gráfico del caudal es una recta desde 0: el área es un triángulo.', 'Base ' + T0 + ', altura ' + T('c(' + T0 + ') = ' + a * T0) + '.'],
              T('\\frac{' + T0 + '\\cdot ' + a * T0 + '}{2} = ' + r) + ' litros.');
          }]
        ] },
        { id: 'propiedades', nombre: 'Propiedades de la integral', niveles: [
          [function () {
            var a = rnd(0, 3), b = a + rnd(1, 4), c = b + rnd(1, 4), P = nz(-9, 15), Q = nz(-9, 15);
            return num('Si ' + T('\\int_{' + a + '}^{' + b + '} f = ' + P) + ' y ' + T('\\int_{' + b + '}^{' + c + '} f = ' + Q) + ', ¿cuánto vale la integral completa?', '\\int_{' + a + '}^{' + c + '} f(x)\\,dx', P + Q,
              [{ v: P - Q, msg: 'Los tramos seguidos se suman.' }],
              ['El tramo de ' + a + ' a ' + c + ' es el de ' + a + ' a ' + b + ' más el de ' + b + ' a ' + c + '.', T(P + ' + ' + par(Q)) + '.'],
              T(P + ' + ' + par(Q) + ' = ' + (P + Q)));
          }],
          [function () {
            var P = nz(-8, 12), k = nz(-4, 5), b = rnd(1, 6); if (k === 1) k = 2;
            return num('Si ' + T('\\int_0^{' + b + '} f = ' + P) + ', ¿cuánto vale esta?', '\\int_0^{' + b + '} ' + (k === 1 ? '' : k === -1 ? '-' : k) + 'f(x)\\,dx', k * P,
              [{ v: P + k, msg: 'Multiplicar la función por ' + k + ' multiplica el área por ' + k + '.' }],
              ['Si todas las alturas se multiplican por ' + k + ', el área también.', T(k + '\\cdot ' + par(P)) + '.'],
              T(k + '\\cdot ' + par(P) + ' = ' + k * P));
          }],
          [function () {
            var a = rnd(0, 3), b = a + rnd(1, 5), P = nz(-9, 12), Q = nz(-6, 8);
            return num('Si ' + T('\\int_{' + a + '}^{' + b + '} f = ' + P) + ' y ' + T('\\int_{' + a + '}^{' + b + '} g = ' + Q) + ', ¿cuánto vale esta? (ojo con el orden de los límites)', '\\int_{' + b + '}^{' + a + '} \\big(f(x) + g(x)\\big)\\,dx', -(P + Q),
              [{ v: P + Q, msg: 'Al invertir los límites de integración, la integral cambia de signo.' }],
              ['Primero: ' + T('\\int_{' + a + '}^{' + b + '}(f + g) = ' + (P + Q)) + '.', 'Recorrer al revés cambia el signo.'],
              T('\\int_{' + b + '}^{' + a + '} (f + g) = -' + par(P + Q) + ' = ' + (-(P + Q))));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 11 · El teorema fundamental ═════════════ */
      fundamental: [
        { id: 'primitivas', nombre: 'Primitivas', niveles: [
          [function () {
            var n = rnd(2, 6);
            return opcion('¿Qué función tiene como derivada a esta? (una primitiva)', 'f(x) = x^{' + n + '}', T('\\frac{x^{' + (n + 1) + '}}{' + (n + 1) + '}'), [T(n + 'x^{' + (n - 1) + '}'), T('x^{' + (n + 1) + '}')],
              ['Buscar una primitiva es derivar al revés.', 'Sube el exponente en 1 y divide por el nuevo exponente.'],
              'Comprueba derivando: ' + T('\\left(\\frac{x^{' + (n + 1) + '}}{' + (n + 1) + '}\\right)\' = x^{' + n + '}') + '.',
              ['Esa es la derivada, no la primitiva.', 'Su derivada es ' + T((n + 1) + 'x^{' + n + '}') + ': sobra el ' + (n + 1) + '.']);
          }],
          [function () {
            var n = rnd(1, 4), a = (n + 1) * nz(-3, 4), c = a / (n + 1);
            return num('La primitiva es ' + T('F(x) = c\\,x^{' + (n + 1) + '}') + '. ¿Cuánto vale c?', 'f(x) = ' + a + 'x^{' + n + '}', c,
              [{ v: a * n, msg: 'Eso es derivar. Para la primitiva se divide por el nuevo exponente.' }, { v: a, msg: 'Falta dividir por ' + (n + 1) + '.' }],
              ['Sube el exponente: ' + (n + 1) + '.', 'Divide ' + a + ' por ' + (n + 1) + '.'],
              T('F(x) = \\frac{' + a + '}{' + (n + 1) + '}x^{' + (n + 1) + '} = ' + c + 'x^{' + (n + 1) + '}') + '. Comprobación: ' + T('(' + c + 'x^{' + (n + 1) + '})\' = ' + a + 'x^{' + n + '}') + '.');
          }],
          [function () {
            var a = 3 * nz(-2, 3), b = nz(-5, 6), k = nz(-3, 3), r = a / 3 * k * k * k + b * k;
            return num('F es la primitiva de f que vale 0 en x = 0. ¿Cuánto vale F(' + k + ')?', 'f(x) = ' + poly([[a, 'x^2'], [b, '']]), r,
              [{ v: a * k * k + b, msg: 'Eso es ' + T('f(' + k + ')') + '. Primero busca la primitiva.' }],
              [T('F(x) = ' + poly([[a / 3, 'x^3'], [b, 'x']])) + '.', 'Reemplaza x = ' + k + '.'],
              T('F(' + k + ') = ' + a / 3 + '\\cdot' + par(k) + '^3 ' + (b * k < 0 ? '- ' + (-b * k) : '+ ' + b * k) + ' = ' + r));
          }]
        ] },
        { id: 'barrow', nombre: 'Calcular integrales con F(b) − F(a)', niveles: [
          [function () {
            var b = rnd(1, 9);
            return num('Usa el teorema fundamental: si ' + T('F\' = f') + ', la integral es ' + T('F(b) - F(a)') + '.', '\\int_0^{' + b + '} 2x\\,dx', b * b,
              [{ v: 2 * b, msg: 'Eso es ' + T('f(' + b + ')') + '. Se necesita la primitiva ' + T('F(x) = x^2') + '.' }],
              ['Una primitiva de ' + T('2x') + ' es ' + T('x^2') + '.', T('F(' + b + ') - F(0)') + '.'],
              T(b + '^2 - 0^2 = ' + b * b));
          }],
          [function () {
            var a = rnd(-2, 2), b = a + rnd(1, 3), r = b * b * b - a * a * a;
            return num('¿Cuánto vale la integral?', '\\int_{' + a + '}^{' + b + '} 3x^2\\,dx', r,
              [{ v: 3 * b * b - 3 * a * a, msg: 'Eso es ' + T('f(b) - f(a)') + '. Se usa la primitiva ' + T('F(x) = x^3') + '.' }],
              ['Primitiva: ' + T('F(x) = x^3') + '.', T(b + '^3 - ' + par(a) + '^3') + '.'],
              T(b * b * b + ' - ' + par(a * a * a) + ' = ' + r));
          }],
          [function () {
            var c = 2 * nz(-2, 3), d = nz(-5, 6), a = rnd(0, 2), b = a + rnd(1, 4), r = c / 2 * (b * b - a * a) + d * (b - a);
            return num('Busca la primitiva y aplica ' + T('F(b) - F(a)') + '.', '\\int_{' + a + '}^{' + b + '} (' + lin(c, d) + ')\\,dx', r,
              [{ v: (c * b + d) - (c * a + d), msg: 'Eso es ' + T('f(b) - f(a)') + '. Usa la primitiva.' }],
              [T('F(x) = ' + poly([[c / 2, 'x^2'], [d, 'x']])) + '.', T('F(' + b + ') = ' + (c / 2 * b * b + d * b)) + ' y ' + T('F(' + a + ') = ' + (c / 2 * a * a + d * a)) + '.'],
              T((c / 2 * b * b + d * b) + ' - ' + par(c / 2 * a * a + d * a) + ' = ' + r));
          }]
        ] },
        { id: 'aplicar', nombre: 'Distancia desde la velocidad', niveles: [
          [function () {
            var a = pick([2, 4, 6, 8, 10]), T0 = rnd(2, 10), r = a * T0 * T0 / 2;
            return num('Un auto parte del reposo y su velocidad es v(t) m/s. ¿Cuántos metros recorre en los primeros ' + T0 + ' segundos?', 'v(t) = ' + a + 't', r,
              [{ v: a * T0, msg: 'Esa es la velocidad final. La distancia es la integral de la velocidad.' }, { v: a * T0 * T0, msg: 'Falta dividir por 2: la primitiva de ' + T(a + 't') + ' es ' + T(fr(a, 2) + 't^2') + '.' }],
              ['Distancia = ' + T('\\int_0^{' + T0 + '} ' + a + 't\\,dt') + '.', 'Primitiva: ' + T(a / 2 + 't^2') + '.'],
              T(a / 2 + '\\cdot ' + T0 + '^2 = ' + r) + ' m.');
          }],
          [function () {
            var a = pick([2, 4, 6]), b = rnd(1, 10), T0 = rnd(2, 8), r = a / 2 * T0 * T0 + b * T0;
            return num('Un ciclista acelera: su velocidad es v(t) m/s. ¿Cuántos metros recorre entre t = 0 y t = ' + T0 + '?', 'v(t) = ' + a + 't + ' + b, r,
              [{ v: a * T0 + b, msg: 'Esa es la velocidad en t = ' + T0 + ', no la distancia.' }],
              ['Primitiva: ' + T('s(t) = ' + poly([[a / 2, 't^2'], [b, 't']])) + '.', 'Calcula ' + T('s(' + T0 + ') - s(0)') + '.'],
              T(a / 2 + '\\cdot ' + T0 * T0 + ' + ' + b + '\\cdot ' + T0 + ' = ' + r) + ' m.');
          }],
          [function () {
            var k = pick([3, 6]), a = rnd(0, 2), b = a + rnd(1, 3), r = k / 3 * (b * b * b - a * a * a);
            return num('Un cohete de juguete sube con velocidad v(t) m/s. ¿Cuántos metros sube entre t = ' + a + ' y t = ' + b + '?', 'v(t) = ' + k + 't^2', r,
              [{ v: k * (b * b - a * a), msg: 'Eso es la diferencia de velocidades. Integra.' }],
              ['Primitiva: ' + T((k / 3 === 1 ? '' : k / 3) + 't^3') + '.', T((k / 3 === 1 ? '' : k / 3 + '\\cdot') + '(' + b + '^3 - ' + a + '^3)') + '.'],
              T((k / 3 === 1 ? '' : k / 3 + '\\cdot') + '(' + b * b * b + ' - ' + a * a * a + ') = ' + r) + ' m.');
          }]
        ] },
        { id: 'derivararea', nombre: 'Derivar lo acumulado', niveles: [
          [function () {
            var m = nz(-4, 5), c = rnd(-6, 6), t = rnd(1, 6), r = m * t + c;
            return num('A(t) es el área acumulada bajo f entre 0 y t. El teorema fundamental dice que A crece al ritmo de f.', 'A(t) = \\int_0^{t} (' + lin(m, c) + ')\\,dx\\\\ A\'(' + t + ') = \\;?', r,
              [{ v: m * t * t / 2 + c * t, msg: 'Eso es ' + T('A(' + t + ')') + ': lo acumulado. Se pide a qué ritmo crece.' }],
              [T('A\'(t) = f(t)') + '.', 'Calcula ' + T('f(' + t + ')') + '.'],
              T('A\'(' + t + ') = f(' + t + ') = ' + m + '\\cdot ' + t + (c < 0 ? ' - ' + (-c) : ' + ' + c) + ' = ' + r));
          }],
          [function () {
            var c = rnd(-5, 8), t = nz(-3, 4), r = t * t + c;
            return num('Sin calcular ninguna integral: ¿cuánto vale la derivada?', '\\frac{d}{dt}\\int_0^{t} (' + poly([[1, 'x^2'], [c, '']]) + ')\\,dx\\ \\Big|_{t = ' + t + '}', r,
              [{ v: t * t * t / 3 + c * t, msg: 'Eso es la integral. Derivar e integrar se cancelan: queda la función.' }],
              ['Derivar lo acumulado devuelve la función original.', 'Evalúa ' + T('x^2 ' + (c < 0 ? '- ' + (-c) : '+ ' + c)) + ' en ' + t + '.'],
              T(par(t) + '^2 ' + (c < 0 ? '- ' + (-c) : '+ ' + c) + ' = ' + r));
          }],
          [function () {
            return opcion('¿Cuál de estas afirmaciones es el teorema fundamental del cálculo?', null,
              T('\\frac{d}{dt}\\int_0^t f(x)\\,dx = f(t)'), [T('\\int_0^t f\'(x)\\,dx = f\'(t)'), T('\\frac{d}{dt}\\int_0^t f(x)\\,dx = 0')],
              ['Acumular y después medir el ritmo de lo acumulado…', '…te devuelve lo que estabas acumulando.'],
              'Derivar lo acumulado devuelve la función original: cambiar y acumular son operaciones inversas.',
              ['Integrar ' + T('f\'') + ' da ' + T('f(t) - f(0)') + ', no ' + T('f\'(t)') + '.', 'Lo acumulado sí cambia: crece al ritmo de f.']);
          }]
        ] }
      ]
    };
  });
})();
