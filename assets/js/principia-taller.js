/* Principia Matemática · Taller de ejercicios
 * La matemática se aprende practicando. Cada capítulo se divide en subtemas;
 * cada subtema tiene tres niveles (Básico, Intermedio, Desafío) y sube o baja
 * según cómo te va: 3 aciertos seguidos sin pistas → subes; 2 fallos seguidos → bajas.
 * Antes de practicar puedes ver un ejercicio resuelto paso a paso. Las series no
 * tienen tope y lo dominado vuelve de vez en cuando (repaso espaciado).
 * Usa las herramientas de principia.js (window.Principia._kit).
 */
(function () {
  'use strict';

  var NIVEL = ['Básico', 'Intermedio', 'Desafío'];
  /* Traducción (assets/js/i18n.js): el texto en español es la clave; sin catálogo queda en español. */
  function tx(s, vals) {
    var L = window.LDI18N, r = (L && typeof L.t === 'function') ? L.t(s, s) : s;
    return vals ? String(r).replace(/\{(\d+)\}/g, function (m, n) { return n in vals ? String(vals[n]) : m; }) : r;
  }
  var POR_SERIE = 10;

  function definir(K) {
    var rnd = K.rnd, pick = K.pick, T = K.T, par = K.par, gcd = K.gcd, opcion = K.opcion, PALABRAS = K.PALABRAS;
    function nz(a, b) { var v; do { v = rnd(a, b); } while (v === 0); return v; }
    function num(enunciado, formula, respuesta, errores, pistas, solucion) {
      return { enunciado: enunciado, formula: formula, tipo: 'num', respuesta: respuesta, errores: errores || [], pistas: pistas, solucion: solucion };
    }
    function frac(n, d) { var g = gcd(n, d); n /= g; d /= g; if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : '\\frac{' + n + '}{' + d + '}'; }
    function signo(a, b) { return (a < 0) === (b < 0) ? tx('signos iguales dan positivo') : tx('signos distintos dan negativo'); }

    return {
      /* ═════════════ Capítulo 1 · Números con signo y fracciones ═════════════ */
      numeros: [
        { id: 'signos', nombre: 'Sumar y restar con signo', niveles: [
          [function () {
            var a = nz(-9, 9), b = nz(-9, -1), r = a + b;
            return num(tx('Calcula. Piensa en la recta numérica: sumar un negativo es caminar hacia la izquierda.'), a + ' + ' + par(b), r,
              [{ v: a - b, msg: tx('Sumar un número negativo es retroceder, no avanzar.') }, { v: -r, msg: tx('Revisa el signo del resultado.') }],
              [tx('Parte en {0} y camina {1} pasos hacia la izquierda.', [a, Math.abs(b)]), tx('{0} es lo mismo que {1}.', [T(a + ' + ' + par(b)), T(a + ' - ' + Math.abs(b))])],
              T(a + ' + ' + par(b) + ' = ' + a + ' - ' + Math.abs(b) + ' = ' + r));
          }],
          [function () {
            var a = nz(-9, 9), b = nz(-9, -1), r = a - b;
            return num(tx('Calcula. Ojo: restar un negativo.'), a + ' - ' + par(b), r,
              [{ v: a + b, msg: tx('Restar un negativo es como quitar una deuda: el resultado sube.') }],
              [tx('Menos por menos: {0} se convierte en {1}.', [T('-' + par(b)), T('+' + Math.abs(b))]), T(a + ' - ' + par(b) + ' = ' + a + ' + ' + Math.abs(b)) + '.'],
              T(a + ' - ' + par(b) + ' = ' + a + ' + ' + Math.abs(b) + ' = ' + r));
          }, function () {
            var a = nz(-9, 9), b = nz(-9, 9), c = nz(-9, 9), r = a + b - c;
            return num(tx('Calcula de izquierda a derecha.'), a + ' + ' + par(b) + ' - ' + par(c), r,
              [{ v: a + b + c, msg: tx('El último término se resta: si {0} es negativo, restarlo suma.', [c]) }],
              [tx('Primero {0}.', [T(a + ' + ' + par(b) + ' = ' + (a + b))]), tx('Ahora {0}.', [T((a + b) + ' - ' + par(c))])],
              T(a + ' + ' + par(b) + ' - ' + par(c) + ' = ' + (a + b) + ' - ' + par(c) + ' = ' + r));
          }],
          [function () {
            var t0 = rnd(-8, 3), sube = rnd(4, 12), baja = rnd(3, 14), r = t0 + sube - baja;
            return num(tx('A las 6 de la mañana en Punta Arenas hacía {0} °C. Al mediodía la temperatura subió {1} grados y en la noche bajó {2}. ¿Qué temperatura había en la noche (en °C)?', [t0, sube, baja]), null, r,
              [{ v: t0 + sube + baja, msg: tx('Al bajar, la temperatura se resta.') }, { v: -t0 + sube - baja, msg: tx('Revisa el signo de la temperatura inicial.') }],
              [tx('Plantea la cuenta: temperatura inicial, más lo que sube, menos lo que baja.'), T(par(t0) + ' + ' + sube + ' - ' + baja) + '.'],
              T(par(t0) + ' + ' + sube + ' - ' + baja + ' = ' + (t0 + sube) + ' - ' + baja + ' = ' + r) + ' °C.');
          }, function () {
            var saldo = rnd(-40, 20) * 1000, gasto = rnd(5, 30) * 1000, abono = rnd(10, 60) * 1000, r = saldo - gasto + abono;
            var m = function (x) { return (x < 0 ? '−$' : '$') + String(Math.abs(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
            return num(tx('Tu cuenta tenía un saldo de {0}. Pagas una cuenta de {1} y luego te depositan {2}. ¿Cuál es tu saldo final? (escribe el número, con signo menos si es deuda)', [m(saldo), m(gasto), m(abono)]), null, r,
              [{ v: saldo + gasto + abono, msg: tx('Pagar una cuenta resta dinero.') }],
              [tx('Saldo inicial, menos lo que pagas, más lo que te depositan.'), T(par(saldo) + ' - ' + gasto + ' + ' + abono) + '.'],
              T(par(saldo) + ' - ' + gasto + ' + ' + abono + ' = ' + r) + '.');
          }]
        ] },
        { id: 'multsignos', nombre: 'Multiplicar y dividir con signo', niveles: [
          [function () {
            var a = nz(-9, 9), b = nz(-9, 9), r = a * b;
            return num(tx('Multiplica.'), par(a) + '\\cdot' + par(b), r,
              [{ v: -r, msg: tx('Revisa la regla de los signos: {0}.', [signo(a, b)]) }],
              [tx('Multiplica los números sin signo: {0}.', [T(Math.abs(a) + '\\cdot' + Math.abs(b) + ' = ' + Math.abs(r))]), tx('Ahora el signo: {0}.', [signo(a, b)])],
              T(par(a) + '\\cdot' + par(b) + ' = ' + r) + ' (' + signo(a, b) + ').');
          }],
          [function () {
            var b = nz(-9, 9), q = nz(-9, 9), a = b * q;
            return num(tx('Divide.'), par(a) + '\\div' + par(b), q,
              [{ v: -q, msg: tx('En la división vale la misma regla de signos: {0}.', [signo(a, b)]) }],
              [tx('¿Qué número multiplicado por {0} da {1}?', [par(b), par(a)]), tx('Sin signos: {0}. Luego el signo: {1}.', [T(Math.abs(a) + '\\div' + Math.abs(b) + ' = ' + Math.abs(q)), signo(a, b)])],
              T(par(a) + '\\div' + par(b) + ' = ' + q) + '.');
          }],
          [function () {
            var a = nz(-6, 6), b = nz(-6, 6), c = nz(-5, 5), r = a * b * c, neg = [a, b, c].filter(function (x) { return x < 0; }).length;
            return num(tx('Multiplica los tres factores. Cuenta cuántos negativos hay.'), par(a) + '\\cdot' + par(b) + '\\cdot' + par(c), r,
              [{ v: -r, msg: neg === 1 ? tx('Con 1 factor negativo el resultado es negativo: un número par de negativos da positivo.')
                : neg % 2 ? tx('Con {0} factores negativos el resultado es negativo: un número par de negativos da positivo.', [neg])
                  : tx('Con {0} factores negativos el resultado es positivo: un número par de negativos da positivo.', [neg]) }],
              [tx('Multiplica de a dos: {0}.', [T(par(a) + '\\cdot' + par(b) + ' = ' + a * b)]), tx('Ahora {0}.', [T(par(a * b) + '\\cdot' + par(c))])],
              T(par(a) + '\\cdot' + par(b) + '\\cdot' + par(c) + ' = ' + par(a * b) + '\\cdot' + par(c) + ' = ' + r) + '.');
          }]
        ] },
        { id: 'orden', nombre: 'Orden de las operaciones', niveles: [
          [function () {
            var a = rnd(1, 12), b = rnd(2, 9), c = rnd(2, 9), r = a + b * c;
            return num(tx('Calcula respetando el orden de las operaciones.'), a + ' + ' + b + '\\cdot ' + c, r,
              [{ v: (a + b) * c, msg: tx('Sumaste primero. La multiplicación va antes que la suma.') }],
              [tx('Primero la multiplicación: {0}.', [T(b + '\\cdot ' + c)]), tx('{0}. Ahora súmale {1}.', [T(b + '\\cdot ' + c + ' = ' + b * c), a])],
              T(a + ' + ' + b + '\\cdot ' + c + ' = ' + a + ' + ' + b * c + ' = ' + r));
          }],
          [function () {
            var a = rnd(-9, 9) || 4, b = rnd(2, 5), c = pick([-6, -5, -4, -3, -2, 2, 3, 4]), r = a - b * c;
            return num(tx('Calcula respetando el orden de las operaciones.'), a + ' - ' + b + '\\cdot' + par(c), r,
              [{ v: (a - b) * c, msg: tx('Restaste primero. La multiplicación va antes.') }, { v: a + b * c, msg: tx('Revisa el signo al restar el producto.') }],
              [tx('Primero {0}.', [T(b + '\\cdot' + par(c) + ' = ' + b * c)]), tx('Ahora {0}.', [T(a + ' - ' + par(b * c))])],
              T(a + ' - ' + b + '\\cdot' + par(c) + ' = ' + a + ' - ' + par(b * c) + ' = ' + r));
          }],
          [function () {
            var a = rnd(3, 12), b = rnd(1, 9), c = nz(-4, 5), e = rnd(2, 6), d = e * rnd(1, 6), r = (a - b) * c + d / e;
            return num(tx('Paréntesis primero, después multiplicaciones y divisiones, al final sumas.'), '(' + a + ' - ' + b + ')\\cdot' + par(c) + ' + ' + d + '\\div ' + e, r,
              [{ v: a - b * c + d / e, msg: tx('El paréntesis se resuelve antes que nada.') }, { v: ((a - b) * c + d) / e, msg: tx('La división afecta solo a {0}, no a todo lo anterior.', [d]) }],
              [tx('Paréntesis: {0}.', [T(a + ' - ' + b + ' = ' + (a - b))]), tx('Luego {0} y {1}.', [T((a - b) + '\\cdot' + par(c) + ' = ' + (a - b) * c), T(d + '\\div ' + e + ' = ' + d / e)])],
              T('(' + a + ' - ' + b + ')\\cdot' + par(c) + ' + ' + d + '\\div ' + e + ' = ' + par((a - b) * c) + ' + ' + d / e + ' = ' + r));
          }]
        ] },
        { id: 'fracciones', nombre: 'Fracciones', niveles: [
          [function () {
            var q = pick([3, 4, 5, 6, 7, 8, 10]), p = rnd(1, q - 2), s = rnd(1, q - p - 1 || 1), n = p + s;
            return num(tx('Suma. Las dos fracciones tienen el mismo denominador. Puedes responder con fracción (ej.: 5/6) o decimal.'), '\\frac{' + p + '}{' + q + '} + \\frac{' + s + '}{' + q + '}', n / q,
              [{ v: n / (2 * q), msg: tx('Los denominadores no se suman: si ambos trozos son «sextos», el resultado sigue siendo en sextos.') }],
              [tx('Cuando el denominador es el mismo, los trozos son del mismo tamaño: solo sumas cuántos tienes.'), tx('{0} trozos de {1}.', [T(p + ' + ' + s + ' = ' + n), T('\\frac{1}{' + q + '}')])],
              T('\\frac{' + p + '}{' + q + '} + \\frac{' + s + '}{' + q + '} = \\frac{' + n + '}{' + q + '}' + (gcd(n, q) > 1 ? ' = ' + frac(n, q) : '')));
          }],
          [function () {
            var q = pick([2, 3, 4, 5, 6]), s = pick([2, 3, 4, 6]), p = rnd(1, q - 1), r2 = rnd(1, s - 1);
            if (q === s) s = q === 6 ? 4 : q + 1;
            var den = q * s / gcd(q, s), n = p * den / q + r2 * den / s;
            return num(tx('Suma las fracciones. Responde con fracción (ej.: 5/6) o decimal.'), '\\frac{' + p + '}{' + q + '} + \\frac{' + r2 + '}{' + s + '}', n / den,
              [{ v: (p + r2) / (q + s), msg: tx('Sumaste numeradores y denominadores por separado. Primero busca un denominador común.') }],
              [tx('Busca un denominador común: {0} sirve para los dos.', [den]), tx('{0} y {1}.', [T('\\frac{' + p + '}{' + q + '} = \\frac{' + p * den / q + '}{' + den + '}'), T('\\frac{' + r2 + '}{' + s + '} = \\frac{' + r2 * den / s + '}{' + den + '}')])],
              T('\\frac{' + p * den / q + '}{' + den + '} + \\frac{' + r2 * den / s + '}{' + den + '} = \\frac{' + n + '}{' + den + '}' + (gcd(n, den) > 1 ? ' = ' + frac(n, den) : '')));
          }, function () {
            var q = pick([3, 4, 5, 6, 8]), s = pick([2, 3, 4]), p = rnd(2, q + 2), r2 = rnd(1, s - 1);
            var den = q * s / gcd(q, s), n = p * den / q - r2 * den / s;
            return num(tx('Resta las fracciones. Responde con fracción o decimal (puede ser negativo).'), '\\frac{' + p + '}{' + q + '} - \\frac{' + r2 + '}{' + s + '}', n / den,
              [{ v: (p - r2) / (q - s || 1), msg: tx('No se restan los denominadores: primero lleva ambas fracciones al mismo denominador.') }],
              [tx('Denominador común: {0}.', [den]), T('\\frac{' + p * den / q + '}{' + den + '} - \\frac{' + r2 * den / s + '}{' + den + '}') + '.'],
              T('\\frac{' + p * den / q + '}{' + den + '} - \\frac{' + r2 * den / s + '}{' + den + '} = ' + frac(n, den)));
          }],
          [function () {
            var a = rnd(1, 5), b = rnd(a + 1, 9), c = rnd(1, 5), d = rnd(c + 1, 9), n = a * c, m = b * d;
            return num(tx('Multiplica las fracciones y simplifica si puedes. Responde con fracción o decimal.'), '\\frac{' + a + '}{' + b + '}\\cdot\\frac{' + c + '}{' + d + '}', n / m,
              [{ v: (a * d + c * b) / (b * d), msg: tx('Eso sería una suma. Para multiplicar: numerador por numerador y denominador por denominador.') }],
              [tx('Multiplicar fracciones es más fácil que sumarlas: arriba por arriba, abajo por abajo.'), T('\\frac{' + a + '\\cdot' + c + '}{' + b + '\\cdot' + d + '} = \\frac{' + n + '}{' + m + '}') + '.'],
              T('\\frac{' + a + '}{' + b + '}\\cdot\\frac{' + c + '}{' + d + '} = \\frac{' + n + '}{' + m + '}' + (gcd(n, m) > 1 ? ' = ' + frac(n, m) : '')));
          }, function () {
            var d = pick([3, 4, 5, 8, 10]), n = rnd(1, d - 1), total = d * rnd(2, 25) * 1000, r = total / d * n;
            var m = function (x) { return '$' + String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
            return num(tx('Una persona gana {0} al mes y destina {1}/{2} a pagar el arriendo. ¿Cuántos pesos paga de arriendo?', [m(total), n, d]), '\\frac{' + n + '}{' + d + '}\\ \\text{de}\\ ' + total, r,
              [{ v: total * d / n, msg: tx('«{0}/{1} de» significa dividir en {1} partes y tomar {0}.', [n, d]) }, { v: total / d, msg: tx('Eso es una sola parte de {0}. Te faltan {1} más.', [d, n - 1]) }],
              [tx('Divide {0} en {1} partes iguales.', [m(total), d]), tx('Cada parte es {0}. Toma {1} de esas partes.', [m(total / d), n])],
              tx('{0}, y {1}.', [T(total + '\\div ' + d + ' = ' + total / d), T(total / d + '\\cdot ' + n + ' = ' + r)]));
          }]
        ] }
      ],

      /* ═════════════ Capítulo 2 · Potencias y orden ═════════════ */
      potencias: [
        { id: 'calcular', nombre: 'Calcular potencias', niveles: [
          [function () {
            var a = rnd(2, 9), n = a <= 5 ? pick([2, 3]) : 2, r = Math.pow(a, n);
            return num(tx('¿Cuánto vale esta potencia?'), a + '^{' + n + '}', r,
              [{ v: a * n, msg: tx('Multiplicaste la base por el exponente. El exponente dice cuántas veces se multiplica {0} por sí mismo.', [a]) }],
              [tx('{0} significa multiplicar {1} por sí mismo {2} veces.', [T(a + '^{' + n + '}'), a, n]), T(Array(n + 1).join(a + '\\cdot').slice(0, -5)) + '.'],
              T(Array(n + 1).join(a + '\\cdot').slice(0, -5) + ' = ' + r));
          }],
          [function () {
            var v = pick([[2, rnd(4, 10)], [10, rnd(2, 6)], [3, 4], [5, 3], [4, 3]]), a = v[0], n = v[1], r = Math.pow(a, n);
            return num(a === 10 ? tx('¿Cuánto vale esta potencia?') + ' ' + tx('Truco: cuenta los ceros.') : tx('¿Cuánto vale esta potencia?'), a + '^{' + n + '}', r,
              [{ v: a * n, msg: tx('El exponente no multiplica a la base: cuenta cuántas veces se repite como factor.') }],
              [a === 10 ? tx('{0} es un 1 seguido de {1} ceros.', [T('10^{' + n + '}'), n]) : tx('Ve duplicando o multiplicando paso a paso.'), a === 10 ? '' + r : tx('{0}; multiplícalo una vez más por {1}.', [T(a + '^{' + (n - 1) + '} = ' + Math.pow(a, n - 1)), a])],
              T(a + '^{' + n + '} = ' + r));
          }],
          [function () {
            var k = rnd(2, 6), conPar = Math.random() < 0.5, n = conPar ? pick([2, 3]) : 2, r = conPar ? Math.pow(-k, n) : -Math.pow(k, n);
            return num(tx('Ojo con el paréntesis y el signo: ¿cuánto vale?'), conPar ? '(-' + k + ')^{' + n + '}' : '-' + k + '^{' + n + '}', r,
              [{ v: conPar ? -r : Math.pow(-k, n), msg: conPar ? (n % 2 ? tx('Con paréntesis se eleva el {0} completo: un número impar de negativos da negativo.', [T('-' + k)]) : tx('Con paréntesis se eleva el {0} completo: menos por menos da más.', [T('-' + k)])) : tx('Sin paréntesis, el exponente afecta solo al {0}; el signo menos se aplica al final.', [k]) }],
              [tx('El exponente afecta solo a lo que tiene justo a su izquierda.'), conPar ? T(Array(n + 1).join('(-' + k + ')\\cdot').slice(0, -5)) : T('-(' + Array(n + 1).join(k + '\\cdot').slice(0, -5) + ')')],
              T((conPar ? '(-' + k + ')^{' + n + '}' : '-' + k + '^{' + n + '}') + ' = ' + r));
          }]
        ] },
        { id: 'propiedades', nombre: 'Propiedades de las potencias', niveles: [
          [function () {
            var a = pick([2, 3, 5, 7, 'x']), m = rnd(2, 6), n = rnd(2, 6);
            return num(tx('Escribe el resultado como una sola potencia de {0}. ¿Cuál es el exponente?', [a]), a + '^{' + m + '}\\cdot ' + a + '^{' + n + '}', m + n,
              [{ v: m * n, msg: tx('Al multiplicar potencias de igual base los exponentes se suman, no se multiplican.') }],
              [tx('Escribe cuántas veces aparece {0} como factor en total.', [a]), tx('{0} veces más {1} veces.', [m, n])],
              T(a + '^{' + m + '}\\cdot ' + a + '^{' + n + '} = ' + a + '^{' + m + '+' + n + '} = ' + a + '^{' + (m + n) + '}'));
          }],
          [function () {
            var a = pick([2, 3, 10, 'x']), tipo = Math.random() < 0.5, m = rnd(5, 9), n = rnd(2, 4);
            return tipo
              ? num(tx('Escribe el resultado como una sola potencia. ¿Cuál es el exponente?'), a + '^{' + m + '}\\div ' + a + '^{' + n + '}', m - n,
                [{ v: m / n, msg: tx('Al dividir potencias de igual base los exponentes se restan.') }],
                [tx('Arriba hay {0} factores {1} y abajo {2}: se cancelan de a pares.', [m, a, n]), tx('Quedan {0} − {1} factores.', [m, n])],
                T(a + '^{' + m + '}\\div ' + a + '^{' + n + '} = ' + a + '^{' + m + '-' + n + '} = ' + a + '^{' + (m - n) + '}'))
              : num(tx('Escribe el resultado como una sola potencia. ¿Cuál es el exponente?'), '(' + a + '^{' + n + '})^{' + (m - 3) + '}', n * (m - 3),
                [{ v: n + m - 3, msg: tx('Una potencia de una potencia multiplica los exponentes.') }],
                [tx('{0} es {1} repetido {2} veces.', [T('(' + a + '^{' + n + '})^{' + (m - 3) + '}'), T(a + '^{' + n + '}'), m - 3]), tx('Son {0} grupos de {1} factores.', [m - 3, n])],
                T('(' + a + '^{' + n + '})^{' + (m - 3) + '} = ' + a + '^{' + n + '\\cdot' + (m - 3) + '} = ' + a + '^{' + n * (m - 3) + '}'));
          }],
          [function () {
            var m = rnd(3, 7), n = rnd(2, 6), p = rnd(m + n - 4, m + n - 1), e = m + n - p, r = Math.pow(2, e);
            return num(tx('Simplifica usando las propiedades y calcula el número final.'), '\\frac{2^{' + m + '}\\cdot 2^{' + n + '}}{2^{' + p + '}}', r,
              [{ v: e, msg: tx('Ese es el exponente. Ahora calcula cuánto vale {0}.', [T('2^{' + e + '}')]) }, { v: Math.pow(2, m * n - p), msg: tx('Arriba los exponentes se suman, no se multiplican.') }],
              [tx('Arriba: {0}.', [T('2^{' + m + '+' + n + '} = 2^{' + (m + n) + '}')]), tx('Dividir resta exponentes: {0}.', [T('2^{' + (m + n) + '-' + p + '} = 2^{' + e + '}')])],
              T('\\frac{2^{' + (m + n) + '}}{2^{' + p + '}} = 2^{' + e + '} = ' + r));
          }]
        ] },
        { id: 'ordenpot', nombre: 'Potencias dentro de una operación', niveles: [
          [function () {
            var a = rnd(1, 20), b = rnd(2, 9), r = a + b * b;
            return num(tx('Calcula. La potencia va primero.'), a + ' + ' + b + '^2', r,
              [{ v: Math.pow(a + b, 2), msg: tx('El cuadrado afecta solo al {0}, no a la suma.', [b]) }, { v: a + 2 * b, msg: tx('{0} es {1}, no {2}.', [T(b + '^2'), T(b + '\\cdot ' + b), T(b + '\\cdot 2')]) }],
              [tx('Primero {0}.', [T(b + '^2 = ' + b * b)]), tx('Ahora {0}.', [T(a + ' + ' + b * b)])],
              T(a + ' + ' + b + '^2 = ' + a + ' + ' + b * b + ' = ' + r));
          }],
          [function () {
            var a = rnd(1, 9), b = rnd(2, 5), c = rnd(2, 4), r = a + b * c * c;
            return num(tx('Calcula respetando el orden: potencias, multiplicaciones, sumas.'), a + ' + ' + b + '\\cdot ' + c + '^2', r,
              [{ v: (a + b) * c * c, msg: tx('Sumaste antes de multiplicar.') }, { v: a + (b * c) * (b * c), msg: tx('El cuadrado afecta solo al {0}.', [c]) }],
              [tx('Primero {0}.', [T(c + '^2 = ' + c * c)]), tx('Luego {0} y al final suma {1}.', [T(b + '\\cdot ' + c * c + ' = ' + b * c * c), a])],
              T(a + ' + ' + b + '\\cdot ' + c * c + ' = ' + a + ' + ' + b * c * c + ' = ' + r));
          }],
          [function () {
            var a = rnd(2, 9), b = rnd(1, 9), c = rnd(2, 5), d = rnd(2, 6), r = Math.pow(a - b, 2) - c * d;
            return num(tx('Calcula: paréntesis, potencia, multiplicación y al final la resta.'), '(' + a + ' - ' + b + ')^2 - ' + c + '\\cdot ' + d, r,
              [{ v: a * a - b * b - c * d, msg: tx('{0} no es {1}: primero resuelve el paréntesis.', [T('(a-b)^2'), T('a^2 - b^2')]) }, { v: (Math.pow(a - b, 2) - c) * d, msg: tx('La multiplicación va antes que la resta.') }],
              [tx('Paréntesis: {0}; al cuadrado: {1}.', [T(a + ' - ' + b + ' = ' + (a - b)), T(par(a - b) + '^2 = ' + Math.pow(a - b, 2))]), tx('Luego {0}.', [T(c + '\\cdot ' + d + ' = ' + c * d)])],
              T(par(a - b) + '^2 - ' + c * d + ' = ' + Math.pow(a - b, 2) + ' - ' + c * d + ' = ' + r));
          }]
        ] },
        { id: 'raices', nombre: 'Raíz cuadrada', niveles: [
          [function () {
            var k = rnd(2, 15), n = k * k;
            return num(tx('¿Qué número positivo, multiplicado por sí mismo, da {0}?', [n]), '\\sqrt{' + n + '}', k,
              [{ v: n / 2, msg: tx('La raíz cuadrada no es la mitad: busca un número que multiplicado por sí mismo dé {0}.', [n]) }],
              [tx('La raíz «deshace» el cuadrado.'), tx('Prueba con números cercanos: {0}.', [T((k - 1) + '^2 = ' + (k - 1) * (k - 1))])],
              tx('{0} porque {1}.', [T('\\sqrt{' + n + '} = ' + k), T(k + '^2 = ' + n)]));
          }],
          [function () {
            var t = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]);
            return num(tx('Un rectángulo mide {0} cm por {1} cm. ¿Cuánto mide su diagonal (en cm)?', [t[0], t[1]]), 'd = \\sqrt{' + t[0] + '^2 + ' + t[1] + '^2}', t[2],
              [{ v: t[0] + t[1], msg: tx('La diagonal es más corta que ir por los dos lados: usa la fórmula de Pitágoras.') }],
              [tx('Calcula los cuadrados: {0} y {1}.', [T(t[0] + '^2 = ' + t[0] * t[0]), T(t[1] + '^2 = ' + t[1] * t[1])]), tx('Súmalos y saca la raíz de {0}.', [t[2] * t[2]])],
              T('\\sqrt{' + t[0] * t[0] + ' + ' + t[1] * t[1] + '} = \\sqrt{' + t[2] * t[2] + '} = ' + t[2]) + ' cm.');
          }],
          [function () {
            var k = rnd(3, 11), n = k * k + rnd(1, 2 * k);
            return opcion(tx('Sin calculadora: ¿entre qué dos números enteros está esta raíz?'), '\\sqrt{' + n + '}',
              tx('Entre {0} y {1}', [k, k + 1]), [tx('Entre {0} y {1}', [k - 1, k]), tx('Entre {0} y {1}', [k + 1, k + 2])],
              [tx('Busca los cuadrados perfectos más cercanos a {0}.', [n]), tx('{0} y {1}.', [T(k + '^2 = ' + k * k), T((k + 1) + '^2 = ' + (k + 1) * (k + 1))])],
              tx('Como {0}, la raíz está entre {1} y {2}.', [T(k * k + ' < ' + n + ' < ' + (k + 1) * (k + 1)), k, k + 1]),
              [tx('{0} y {1} quedan por debajo de {2}.', [T((k - 1) + '^2 = ' + (k - 1) * (k - 1)), T(k + '^2 = ' + k * k), n]), tx('{0} ya es mayor que {1}.', [T((k + 1) + '^2 = ' + (k + 1) * (k + 1)), n])]);
          }]
        ] }
      ],

      /* ═════════════ Capítulo 3 · El lenguaje ═════════════ */
      lenguaje: [
        { id: 'traducir', nombre: 'De palabras a fórmula', niveles: [
          [function () {
            var b = rnd(2, 9), v = pick([
              { frase: tx('un número aumentado en {0}', [b]), ok: 'x + ' + b, mal: [b + 'x', 'x^{' + b + '}'], ms: [tx('{0} es {1} veces el número, no el número más {1}.', [T(b + 'x'), b]), tx('Un exponente no suma: multiplica x por sí mismo.')] },
              { frase: tx('un número disminuido en {0}', [b]), ok: 'x - ' + b, mal: [b + ' - x', '\\frac{x}{' + b + '}'], ms: [tx('El orden importa: «un número disminuido en {0}» empieza por el número.', [b]), tx('Dividir no es disminuir.')] },
              { k: pick([2, 3]), ok: null }
            ]);
            /* El factor se guarda como número: antes se deducía buscando «doble» en la frase, que ahora puede estar traducida. */
            if (!v.ok) { var k = v.k; v.frase = tx('{0} de un número', [tx(PALABRAS[k].toLowerCase())]); v.ok = k + 'x'; v.mal = ['x + ' + k, 'x^{' + k + '}']; v.ms = [tx('Sumar {0} no es lo mismo que multiplicar por {0}.', [k]), tx('{0} multiplica x por sí mismo; {1} es {2}.', [T('x^{' + k + '}'), v.frase, T(k + '\\cdot x')])]; }
            return opcion(tx('¿Qué expresión dice exactamente «{0}»?', [v.frase]), null, T(v.ok), v.mal.map(function (m) { return T(m); }),
              [tx('Llama x al número desconocido.'), tx('Lee la frase en orden y traduce cada palabra a una operación.')],
              tx('«{0}» se escribe {1}.', [v.frase, T(v.ok)]), v.ms);
          }],
          [function () {
            var k = rnd(2, 5), x = rnd(3, 9), b = rnd(1, Math.min(9, k * x - 1)), c = k * x - b;
            return opcion(tx('«{0} de un número, menos {1}, es {2}». ¿Qué ecuación dice exactamente eso?', [tx(PALABRAS[k]), b, c]), null,
              T(k + 'x - ' + b + ' = ' + c), [T(k + '(x - ' + b + ') = ' + c), T('x^{' + k + '} - ' + b + ' = ' + c)],
              [tx('«{0} de un número» es {1} veces x.', [tx(PALABRAS[k]), k]), tx('Primero se multiplica x y después se resta.')],
              tx('{0}: la frase multiplica primero y después resta.', [T(k + 'x - ' + b + ' = ' + c)]),
              [tx('Los paréntesis harían que restaras antes de multiplicar.'), tx('Un exponente dice «x por sí mismo», no «por {0}».', [k])]);
          }],
          [function () {
            var k = rnd(2, 4), b = rnd(2, 9);
            return opcion(tx('«{0} de la suma de un número y {1}». ¿Qué expresión es?', [tx(PALABRAS[k]), b]), null,
              T(k + '(x + ' + b + ')'), [T(k + 'x + ' + b), T('x + ' + k * b)],
              [tx('«La suma de un número y {0}» va junta: eso es lo que se multiplica.', [b]), tx('Necesitas paréntesis para que la multiplicación afecte a toda la suma.')],
              tx('{0}: primero se suma y después se multiplica todo por {1}.', [T(k + '(x + ' + b + ')'), k]),
              [tx('Sin paréntesis solo se multiplica la x.'), tx('Eso solo multiplica el {0}, no el número.', [b])]);
          }]
        ] },
        { id: 'ecu1', nombre: 'Ecuaciones de un paso', niveles: [
          [function () {
            var x = rnd(-9, 15), b = rnd(2, 20), c = x + b;
            return num(tx('¿Qué número es x?'), 'x + ' + b + ' = ' + c, x,
              [{ v: c + b, msg: tx('Para deshacer «+{0}» se resta {0} a ambos lados.', [b]) }],
              [tx('¿Qué número, sumado con {0}, da {1}?', [b, c]), tx('Resta {0} a ambos lados.', [b])],
              T('x = ' + c + ' - ' + b + ' = ' + x));
          }],
          [function () {
            var a = rnd(2, 9) * pick([1, -1]), x = nz(-9, 9), c = a * x;
            return num(tx('¿Qué número es x?'), a + 'x = ' + c, x,
              [{ v: c - a, msg: tx('{0} significa «{1} por x»: se deshace dividiendo, no restando.', [T(a + 'x'), a]) }, { v: -x, msg: tx('Revisa el signo al dividir.') }],
              [tx('Divide ambos lados por {0}.', [par(a)]), T(c + '\\div' + par(a)) + '.'],
              T('x = ' + c + '\\div' + par(a) + ' = ' + x));
          }],
          [function () {
            var a = rnd(2, 8), x = nz(-9, 12) * a, c = x / a;
            return num(tx('¿Qué número es x?'), '\\frac{x}{' + a + '} = ' + c, x,
              [{ v: c / a, msg: tx('Para deshacer una división se multiplica.') }],
              [tx('x dividido por {0} da {1}. ¿Cuánto era x?', [a, c]), tx('Multiplica ambos lados por {0}.', [a])],
              T('x = ' + par(c) + '\\cdot ' + a + ' = ' + x));
          }]
        ] },
        { id: 'ecu2', nombre: 'Ecuaciones de dos pasos', niveles: [
          [function () {
            var a = rnd(2, 6), x = rnd(1, 9), b = rnd(1, 9), c = a * x + b;
            return num(tx('Resuelve: ¿qué número es x?'), a + 'x + ' + b + ' = ' + c, x,
              [{ v: (c + b) / a, msg: tx('Para deshacer «+{0}» se resta.', [b]) }, { v: c - b, msg: tx('Vas bien: falta dividir por {0}.', [a]) }],
              [tx('Una ecuación es una balanza: lo que hagas a un lado, hazlo al otro.'), tx('Resta {0} a ambos lados y luego divide por {1}.', [b, a])],
              tx('{0}, entonces {1}.', [T(a + 'x = ' + c + ' - ' + b + ' = ' + (c - b)), T('x = ' + (c - b) + '\\div ' + a + ' = ' + x)]));
          }],
          [function () {
            var a = rnd(2, 7), x = nz(-8, 8), b = rnd(1, 12), c = a * x - b;
            return num(tx('Resuelve: ¿qué número es x? (puede ser negativo)'), a + 'x - ' + b + ' = ' + c, x,
              [{ v: (c - b) / a, msg: tx('Para deshacer «−{0}» se suma {0}.', [b]) }, { v: c + b, msg: tx('Vas bien: falta dividir por {0}.', [a]) }],
              [tx('Primero suma {0} a ambos lados.', [b]), tx('{0}; ahora divide por {1}.', [T(a + 'x = ' + (c + b)), a])],
              tx('{0}, entonces {1}.', [T(a + 'x = ' + c + ' + ' + b + ' = ' + (c + b)), T('x = ' + (c + b) + '\\div ' + a + ' = ' + x)]));
          }],
          [function () {
            if (Math.random() < 0.5) {
              var a = rnd(2, 5), b = rnd(1, 6), x = nz(-6, 8), c = a * (x + b);
              return num(tx('Resuelve: ¿qué número es x?'), a + '(x + ' + b + ') = ' + c, x,
                [{ v: c / a, msg: tx('Eso es x + {0}. Falta restar {0}.', [b]) }, { v: (c - b) / a, msg: tx('El {0} multiplica a todo el paréntesis: divide primero.', [a]) }],
                [tx('Divide ambos lados por {0}: {1}.', [a, T('x + ' + b + ' = ' + c / a)]), tx('Ahora resta {0}.', [b])],
                tx('{0}, entonces {1}.', [T('x + ' + b + ' = ' + c + '\\div ' + a + ' = ' + c / a), T('x = ' + c / a + ' - ' + b + ' = ' + x)]));
            }
            var p = rnd(3, 7), q = rnd(1, p - 1), x2 = nz(-6, 9), b2 = rnd(1, 12), d = (p - q) * x2 + b2;
            return num(tx('Hay x en ambos lados. ¿Qué número es x?'), p + 'x + ' + b2 + ' = ' + q + 'x ' + (d < 0 ? '- ' + (-d) : '+ ' + d), x2,
              [{ v: (d - b2) / (p + q), msg: tx('Al pasar {0} al otro lado se resta, no se suma.', [T(q + 'x')]) }],
              [tx('Junta las x en un lado: resta {0} a ambos lados.', [T(q + 'x')]), tx('{0}. Ahora es una ecuación de dos pasos.', [T((p - q) + 'x + ' + b2 + ' = ' + d)])],
              tx('{0}, entonces {1}.', [T((p - q) + 'x = ' + d + ' - ' + b2 + ' = ' + (d - b2)), T('x = ' + x2)]));
          }]
        ] },
        { id: 'evaluar', nombre: 'Evaluar una fórmula', niveles: [
          [function () {
            var a = rnd(2, 9), b = rnd(-9, 9), x = rnd(1, 9), r = a * x + b;
            return num(tx('Reemplaza x por {0} y calcula.', [x]), a + 'x ' + (b < 0 ? '- ' + (-b) : '+ ' + b), r,
              [{ v: a + x + b, msg: tx('{0} significa {1} por x, no {1} más x.', [T(a + 'x'), a]) }],
              [tx('Escribe {0} donde dice x: {1}.', [x, T(a + '\\cdot ' + x + (b < 0 ? ' - ' + (-b) : ' + ' + b))]), tx('Primero la multiplicación.')],
              T(a + '\\cdot ' + x + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + a * x + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r));
          }],
          [function () {
            var x = nz(-5, 5), a = rnd(1, 5), r = x * x - a * x;
            return num(tx('Reemplaza x por {0} y calcula. Usa paréntesis al reemplazar.', [x]), 'x^2 - ' + a + 'x', r,
              [{ v: -(x * x) - a * x, msg: tx('Al reemplazar, {0} es {1}: un número al cuadrado nunca es negativo.', [T('x^2'), T(par(x) + '^2')]) }, { v: x * x + a * x, msg: tx('Revisa el signo de {0}.', [T(a + '\\cdot' + par(x))]) }],
              [tx('Reemplaza con paréntesis: {0}.', [T(par(x) + '^2 - ' + a + '\\cdot' + par(x))]), tx('{0} y {1}.', [T(par(x) + '^2 = ' + x * x), T(a + '\\cdot' + par(x) + ' = ' + a * x)])],
              T(par(x) + '^2 - ' + a + '\\cdot' + par(x) + ' = ' + x * x + ' - ' + par(a * x) + ' = ' + r));
          }],
          [function () {
            if (Math.random() < 0.5) {
              var C = pick([-20, -10, -5, 0, 10, 15, 20, 25, 30, 35, 40]), F = C * 9 / 5 + 32;
              return num(tx('Para pasar de grados Celsius a Fahrenheit se usa esta fórmula. ¿Cuántos °F son {0} °C?', [C]), 'F = \\frac{9}{5}C + 32', F,
                [{ v: C * 9 / 5, msg: tx('Te faltó sumar 32.') }, { v: (C + 32) * 9 / 5, msg: tx('Primero se multiplica por 9/5 y después se suma 32.') }],
                [tx('Reemplaza C por {0}: {1}.', [C, T('\\frac{9}{5}\\cdot' + par(C) + ' + 32')]), T('\\frac{9}{5}\\cdot' + par(C) + ' = ' + C * 9 / 5) + '.'],
                T('\\frac{9}{5}\\cdot' + par(C) + ' + 32 = ' + C * 9 / 5 + ' + 32 = ' + F) + ' °F.');
            }
            var base = pick([400, 500, 600]), pk = pick([250, 300, 350]), km = rnd(3, 15), total = base + pk * km;
            return num(tx('Un taxi cobra ${0} de bajada de bandera y ${1} por kilómetro. ¿Cuánto cuesta (en pesos) un viaje de {2} km?', [base, pk, km]), 'P = ' + base + ' + ' + pk + 'k', total,
              [{ v: (base + pk) * km, msg: tx('La bajada de bandera se paga una sola vez, no por cada kilómetro.') }],
              [tx('Reemplaza k por {0}.', [km]), tx('{0}; súmale la bajada de bandera.', [T(pk + '\\cdot ' + km + ' = ' + pk * km)])],
              tx('{0} pesos.', [T(base + ' + ' + pk + '\\cdot ' + km + ' = ' + base + ' + ' + pk * km + ' = ' + total)]));
          }]
        ] }
      ]
    };
  }

  // ───────────────────────── estado del taller ─────────────────────────
  function estadoSub(S, cap, sub) {
    S.taller = S.taller || {};
    S.taller[cap] = S.taller[cap] || {};
    var s = S.taller[cap][sub];
    if (!s) s = S.taller[cap][sub] = { nivel: 0, racha: 0, fallos: 0, hechos: 0, aciertos: 0, maxNivel: 0, dominado: false, ultimo: null };
    return s;
  }
  function dominio(s) {
    if (s.dominado) return 100;
    return Math.min(95, Math.round((s.nivel * 3 + Math.min(s.racha, 3)) / 9 * 100));
  }
  function diasDesde(fecha) {
    if (!fecha) return 999;
    return Math.floor((Date.now() - new Date(fecha).getTime()) / 86400000);
  }

  // ───────────────────────── interfaz ─────────────────────────
  var BANCO = null, EXTRA = [];

  function banco(K) {
    if (!BANCO) {
      BANCO = definir(K);
      EXTRA.forEach(function (fn) { var o = fn(K); for (var c in o) if (Object.prototype.hasOwnProperty.call(o, c)) BANCO[c] = o[c]; });
    }
    return BANCO;
  }

  function tiene(capId) { return !!(window.Principia && window.Principia._kit && banco(window.Principia._kit)[capId]); }

  function portada(host, k, K, aviso) {
    var subs = banco(K)[k.id], S = K.S;
    var total = subs.reduce(function (n, sub) { return n + dominio(estadoSub(S, k.id, sub.id)); }, 0) / subs.length;
    host.innerHTML =
      '<section class="pm-card pm-taller-intro"><p class="pm-kicker">' + tx('Taller de ejercicios') + '</p>' +
      '<p style="margin:0">' + tx('La matemática se aprende practicando. Cada tema tiene tres niveles: <b>Básico</b>, <b>Intermedio</b> y <b>Desafío</b>. Subes al acertar 3 seguidos sin pistas; si fallas 2 seguidos, vuelves a un nivel más cómodo. Practica cuanto quieras: los ejercicios cambian cada vez.') + '</p>' +
      '<div class="pm-taller-total"><span>' + tx('Dominio del capítulo') + '</span><span class="pm-tbar"><span style="width:' + Math.round(total) + '%"></span></span><b>' + Math.round(total) + '%</b></div></section>' +
      (aviso ? '<div class="pm-fb ok">' + aviso + '</div>' : '') +
      '<div class="pm-taller-subs">' + subs.map(function (sub) {
        var s = estadoSub(S, k.id, sub.id), d = dominio(s);
        return '<article class="pm-card pm-taller-sub">' +
          '<div class="pm-taller-head"><h3>' + K.esc(tx(sub.nombre)) + '</h3><span class="pm-nivel">' + (s.dominado ? tx('Dominado') : tx(NIVEL[s.nivel])) + '</span></div>' +
          '<div class="pm-taller-total"><span class="pm-tbar"><span style="width:' + d + '%"></span></span><b>' + d + '%</b></div>' +
          '<p class="pm-muted" style="margin:6px 0 10px">' + (s.hechos ? tx('{0} de {1} resueltos', [s.aciertos, s.hechos]) + (s.ultimo ? ' · ' + (diasDesde(s.ultimo) === 0 ? tx('última vez hace hoy') : tx('última vez hace {0} día(s)', [diasDesde(s.ultimo)])) : '') : tx('Aún no practicas este tema.')) + '</p>' +
          '<div class="pm-row" style="margin:0"><button type="button" class="pm-btn" data-practicar="' + sub.id + '">' + tx('Practicar {0}', [POR_SERIE]) + '</button>' +
          '<button type="button" class="pm-btn sec" data-ejemplo="' + sub.id + '">' + tx('Ver uno resuelto') + '</button></div></article>';
      }).join('') + '</div>' +
      '<div class="pm-row"><button type="button" class="pm-btn" data-mezcla>' + tx('Serie mezclada del capítulo') + '</button>' +
      '<button type="button" class="pm-btn sec" data-ronda>' + tx('Volver a la práctica corta') + '</button></div>' +
      '<p class="pm-muted">' + tx('La serie mezclada combina los temas y prioriza lo que más te cuesta y lo que no practicas hace días: mezclar y espaciar es lo que más fija lo aprendido.') + '</p>';

    host.querySelectorAll('[data-practicar]').forEach(function (b) {
      b.addEventListener('click', function () { serie(host, k, K, [b.getAttribute('data-practicar')]); });
    });
    host.querySelectorAll('[data-ejemplo]').forEach(function (b) {
      b.addEventListener('click', function () { ejemplo(host, k, K, b.getAttribute('data-ejemplo')); });
    });
    host.querySelector('[data-mezcla]').addEventListener('click', function () { serie(host, k, K, subs.map(function (s) { return s.id; }), true); });
    host.querySelector('[data-ronda]').addEventListener('click', function () { K.irA(function (cc) { K.capitulo(cc, k, 'practica'); }); });
    window.scrollTo(0, 0);
  }

  function generador(sub, nivel) {
    var lista = sub.niveles[Math.min(nivel, sub.niveles.length - 1)];
    var g = lista[Math.floor(Math.random() * lista.length)];
    return function () {
      var e = g();
      // Un «error típico» que coincide con la respuesta correcta no debe mostrarse como error.
      if (e.tipo === 'num') e.errores = (e.errores || []).filter(function (er) { return Math.abs(er.v - e.respuesta) > 1e-9 * Math.max(1, Math.abs(e.respuesta)); });
      return e;
    };
  }

  function ejemplo(host, k, K, subId) {
    var sub = banco(K)[k.id].filter(function (s) { return s.id === subId; })[0];
    var s = estadoSub(K.S, k.id, subId), e = generador(sub, s.nivel)();
    var respuesta = e.tipo === 'opcion' ? e.opciones[e.respuesta] : K.T(K.fmtTex(e.respuesta, 4));
    host.innerHTML = '<section class="pm-card pm-taller-ej"><p class="pm-kicker">' + tx('Ejercicio resuelto') + ' · ' + K.esc(tx(sub.nombre)) + ' · ' + tx(NIVEL[s.nivel]) + '</p>' +
      '<p>' + e.enunciado + '</p>' + (e.formula ? '<div class="pm-ex-formula">' + K.T(e.formula, true) + '</div>' : '') +
      '<h3>' + tx('Cómo pensarlo') + '</h3><ol class="pm-taller-pasos">' + (e.pistas || []).map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ol>' +
      '<h3>' + tx('Solución') + '</h3><div class="pm-sol">' + e.solucion + '</div>' +
      '<p><b>' + tx('Respuesta:') + '</b> ' + respuesta + '</p></section>' +
      '<div class="pm-row"><button type="button" class="pm-btn" data-ahora>' + tx('Ahora tú: practicar {0} →', [POR_SERIE]) + '</button>' +
      '<button type="button" class="pm-btn sec" data-otro>' + tx('Ver otro resuelto') + '</button><button type="button" class="pm-btn sec" data-volver-t>' + tx('← Taller') + '</button></div>';
    host.querySelector('[data-ahora]').addEventListener('click', function () { serie(host, k, K, [subId]); });
    host.querySelector('[data-otro]').addEventListener('click', function () { ejemplo(host, k, K, subId); });
    host.querySelector('[data-volver-t]').addEventListener('click', function () { portada(host, k, K); });
    window.scrollTo(0, 0);
  }

  function serie(host, k, K, subIds, mezclada) {
    var subs = banco(K)[k.id].filter(function (s) { return subIds.indexOf(s.id) >= 0; });
    var antes = {};
    subs.forEach(function (sub) { var s = estadoSub(K.S, k.id, sub.id); antes[sub.id] = { nivel: s.nivel, dominado: s.dominado }; });
    function elegirSub() {
      if (subs.length === 1) return subs[0];
      // Prioriza lo que menos dominas y lo que no practicas hace días (repaso espaciado).
      var pesos = subs.map(function (sub) {
        var s = estadoSub(K.S, k.id, sub.id);
        return Math.max(5, 100 - dominio(s)) + (dominio(s) >= 66 && diasDesde(s.ultimo) >= 3 ? 40 : 0);
      });
      var t = pesos.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * t;
      for (var i = 0; i < subs.length; i++) { r -= pesos[i]; if (r <= 0) return subs[i]; }
      return subs[subs.length - 1];
    }
    var items = [];
    for (var i = 0; i < POR_SERIE; i++) {
      (function (item) {
        item.cap = k.id;
        item.gen = function () {
          var sub = elegirSub(), s = estadoSub(K.S, k.id, sub.id);
          item.sub = sub.id;
          item.rotulo = tx(sub.nombre) + ' · ' + (s.dominado ? tx('Dominado') : tx(NIVEL[s.nivel]));
          return generador(sub, s.nivel)();
        };
        item.alResolver = function (ok, intentos, pistas) {
          var s = estadoSub(K.S, k.id, item.sub);
          s.hechos++; s.ultimo = new Date().toISOString().slice(0, 10);
          if (ok) {
            s.aciertos++; s.fallos = 0;
            if (intentos === 1 && !pistas) {
              s.racha++;
              if (s.racha >= 3) {
                if (s.nivel < 2) { s.nivel++; s.racha = 0; }
                else s.dominado = true;
              }
            }
          } else {
            s.racha = 0; s.fallos++;
            if (s.fallos >= 2 && s.nivel > 0) { s.nivel--; s.fallos = 0; s.dominado = false; }
          }
          s.maxNivel = Math.max(s.maxNivel, s.nivel);
          K.guardar();
        };
        items.push(item);
      })({});
    }
    host.innerHTML = '';
    K.ronda(host, items, function (res) {
      var ok = res.filter(function (r) { return r.ok; }).length;
      var cambios = [];
      subs.forEach(function (sub) {
        var s = estadoSub(K.S, k.id, sub.id), a = antes[sub.id];
        if (s.dominado && !a.dominado) cambios.push(tx('Dominaste <b>{0}</b>.', [K.esc(tx(sub.nombre))]));
        else if (s.nivel > a.nivel) cambios.push(tx('Subiste a <b>{0}</b> en {1}.', [tx(NIVEL[s.nivel]), K.esc(tx(sub.nombre))]));
        else if (s.nivel < a.nivel) cambios.push(tx('Volviste a <b>{0}</b> en {1}: es para afirmar la base, no un retroceso.', [tx(NIVEL[s.nivel]), K.esc(tx(sub.nombre))]));
      });
      var todos = banco(K)[k.id], prom = todos.reduce(function (n, sub) { return n + dominio(estadoSub(K.S, k.id, sub.id)); }, 0) / todos.length;
      if (prom >= 66 && K.subirNivel) K.subirNivel(k.id, 'competente');
      if (todos.every(function (sub) { return estadoSub(K.S, k.id, sub.id).dominado; }) && !K.S.sellos[k.id]) {
        K.S.sellos[k.id] = true;
        if (window.LDInsignias) LDInsignias.otorgar('principia-cap-' + k.id);
        cambios.push(tx('✦ Dominaste todo el taller: ganaste la <b>{0}</b>.', [K.esc(tx(k.sello))]));
      }
      K.marcarRacha(); K.guardar();
      portada(host, k, K, tx('<b>Serie terminada: {0} de {1} resueltos.</b>', [ok, res.length]) + (cambios.length ? '<br>' + cambios.join('<br>') : '') + (mezclada ? '' : ''));
    });
  }

  window.PrincipiaTaller = { tiene: tiene, registrar: function (fn) { EXTRA.push(fn); BANCO = null; }, abrir: function (host, k) { portada(host, k, window.Principia._kit); }, _banco: function () { return banco(window.Principia._kit); } };
})();
