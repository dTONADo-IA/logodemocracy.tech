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
  var POR_SERIE = 10;

  function definir(K) {
    var rnd = K.rnd, pick = K.pick, T = K.T, par = K.par, gcd = K.gcd, opcion = K.opcion, PALABRAS = K.PALABRAS;
    function nz(a, b) { var v; do { v = rnd(a, b); } while (v === 0); return v; }
    function num(enunciado, formula, respuesta, errores, pistas, solucion) {
      return { enunciado: enunciado, formula: formula, tipo: 'num', respuesta: respuesta, errores: errores || [], pistas: pistas, solucion: solucion };
    }
    function frac(n, d) { var g = gcd(n, d); n /= g; d /= g; if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : '\\frac{' + n + '}{' + d + '}'; }
    function signo(a, b) { return (a < 0) === (b < 0) ? 'signos iguales dan positivo' : 'signos distintos dan negativo'; }

    return {
      /* ═════════════ Capítulo 1 · Números con signo y fracciones ═════════════ */
      numeros: [
        { id: 'signos', nombre: 'Sumar y restar con signo', niveles: [
          [function () {
            var a = nz(-9, 9), b = nz(-9, -1), r = a + b;
            return num('Calcula. Piensa en la recta numérica: sumar un negativo es caminar hacia la izquierda.', a + ' + ' + par(b), r,
              [{ v: a - b, msg: 'Sumar un número negativo es retroceder, no avanzar.' }, { v: -r, msg: 'Revisa el signo del resultado.' }],
              ['Parte en ' + a + ' y camina ' + Math.abs(b) + ' pasos hacia la izquierda.', T(a + ' + ' + par(b)) + ' es lo mismo que ' + T(a + ' - ' + Math.abs(b)) + '.'],
              T(a + ' + ' + par(b) + ' = ' + a + ' - ' + Math.abs(b) + ' = ' + r));
          }],
          [function () {
            var a = nz(-9, 9), b = nz(-9, -1), r = a - b;
            return num('Calcula. Ojo: restar un negativo.', a + ' - ' + par(b), r,
              [{ v: a + b, msg: 'Restar un negativo es como quitar una deuda: el resultado sube.' }],
              ['Menos por menos: ' + T('-' + par(b)) + ' se convierte en ' + T('+' + Math.abs(b)) + '.', T(a + ' - ' + par(b) + ' = ' + a + ' + ' + Math.abs(b)) + '.'],
              T(a + ' - ' + par(b) + ' = ' + a + ' + ' + Math.abs(b) + ' = ' + r));
          }, function () {
            var a = nz(-9, 9), b = nz(-9, 9), c = nz(-9, 9), r = a + b - c;
            return num('Calcula de izquierda a derecha.', a + ' + ' + par(b) + ' - ' + par(c), r,
              [{ v: a + b + c, msg: 'El último término se resta: si ' + c + ' es negativo, restarlo suma.' }],
              ['Primero ' + T(a + ' + ' + par(b) + ' = ' + (a + b)) + '.', 'Ahora ' + T((a + b) + ' - ' + par(c)) + '.'],
              T(a + ' + ' + par(b) + ' - ' + par(c) + ' = ' + (a + b) + ' - ' + par(c) + ' = ' + r));
          }],
          [function () {
            var t0 = rnd(-8, 3), sube = rnd(4, 12), baja = rnd(3, 14), r = t0 + sube - baja;
            return num('A las 6 de la mañana en Punta Arenas hacía ' + t0 + ' °C. Al mediodía la temperatura subió ' + sube + ' grados y en la noche bajó ' + baja + '. ¿Qué temperatura había en la noche (en °C)?', null, r,
              [{ v: t0 + sube + baja, msg: 'Al bajar, la temperatura se resta.' }, { v: -t0 + sube - baja, msg: 'Revisa el signo de la temperatura inicial.' }],
              ['Plantea la cuenta: temperatura inicial, más lo que sube, menos lo que baja.', T(par(t0) + ' + ' + sube + ' - ' + baja) + '.'],
              T(par(t0) + ' + ' + sube + ' - ' + baja + ' = ' + (t0 + sube) + ' - ' + baja + ' = ' + r) + ' °C.');
          }, function () {
            var saldo = rnd(-40, 20) * 1000, gasto = rnd(5, 30) * 1000, abono = rnd(10, 60) * 1000, r = saldo - gasto + abono;
            var m = function (x) { return (x < 0 ? '−$' : '$') + String(Math.abs(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
            return num('Tu cuenta tenía un saldo de ' + m(saldo) + '. Pagas una cuenta de ' + m(gasto) + ' y luego te depositan ' + m(abono) + '. ¿Cuál es tu saldo final? (escribe el número, con signo menos si es deuda)', null, r,
              [{ v: saldo + gasto + abono, msg: 'Pagar una cuenta resta dinero.' }],
              ['Saldo inicial, menos lo que pagas, más lo que te depositan.', T(par(saldo) + ' - ' + gasto + ' + ' + abono) + '.'],
              T(par(saldo) + ' - ' + gasto + ' + ' + abono + ' = ' + r) + '.');
          }]
        ] },
        { id: 'multsignos', nombre: 'Multiplicar y dividir con signo', niveles: [
          [function () {
            var a = nz(-9, 9), b = nz(-9, 9), r = a * b;
            return num('Multiplica.', par(a) + '\\cdot' + par(b), r,
              [{ v: -r, msg: 'Revisa la regla de los signos: ' + signo(a, b) + '.' }],
              ['Multiplica los números sin signo: ' + T(Math.abs(a) + '\\cdot' + Math.abs(b) + ' = ' + Math.abs(r)) + '.', 'Ahora el signo: ' + signo(a, b) + '.'],
              T(par(a) + '\\cdot' + par(b) + ' = ' + r) + ' (' + signo(a, b) + ').');
          }],
          [function () {
            var b = nz(-9, 9), q = nz(-9, 9), a = b * q;
            return num('Divide.', par(a) + '\\div' + par(b), q,
              [{ v: -q, msg: 'En la división vale la misma regla de signos: ' + signo(a, b) + '.' }],
              ['¿Qué número multiplicado por ' + par(b) + ' da ' + par(a) + '?', 'Sin signos: ' + T(Math.abs(a) + '\\div' + Math.abs(b) + ' = ' + Math.abs(q)) + '. Luego el signo: ' + signo(a, b) + '.'],
              T(par(a) + '\\div' + par(b) + ' = ' + q) + '.');
          }],
          [function () {
            var a = nz(-6, 6), b = nz(-6, 6), c = nz(-5, 5), r = a * b * c, neg = [a, b, c].filter(function (x) { return x < 0; }).length;
            return num('Multiplica los tres factores. Cuenta cuántos negativos hay.', par(a) + '\\cdot' + par(b) + '\\cdot' + par(c), r,
              [{ v: -r, msg: 'Con ' + neg + ' factor' + (neg === 1 ? '' : 'es') + ' negativo' + (neg === 1 ? '' : 's') + ' el resultado es ' + (neg % 2 ? 'negativo' : 'positivo') + ': un número par de negativos da positivo.' }],
              ['Multiplica de a dos: ' + T(par(a) + '\\cdot' + par(b) + ' = ' + a * b) + '.', 'Ahora ' + T(par(a * b) + '\\cdot' + par(c)) + '.'],
              T(par(a) + '\\cdot' + par(b) + '\\cdot' + par(c) + ' = ' + par(a * b) + '\\cdot' + par(c) + ' = ' + r) + '.');
          }]
        ] },
        { id: 'orden', nombre: 'Orden de las operaciones', niveles: [
          [function () {
            var a = rnd(1, 12), b = rnd(2, 9), c = rnd(2, 9), r = a + b * c;
            return num('Calcula respetando el orden de las operaciones.', a + ' + ' + b + '\\cdot ' + c, r,
              [{ v: (a + b) * c, msg: 'Sumaste primero. La multiplicación va antes que la suma.' }],
              ['Primero la multiplicación: ' + T(b + '\\cdot ' + c) + '.', T(b + '\\cdot ' + c + ' = ' + b * c) + '. Ahora súmale ' + a + '.'],
              T(a + ' + ' + b + '\\cdot ' + c + ' = ' + a + ' + ' + b * c + ' = ' + r));
          }],
          [function () {
            var a = rnd(-9, 9) || 4, b = rnd(2, 5), c = pick([-6, -5, -4, -3, -2, 2, 3, 4]), r = a - b * c;
            return num('Calcula respetando el orden de las operaciones.', a + ' - ' + b + '\\cdot' + par(c), r,
              [{ v: (a - b) * c, msg: 'Restaste primero. La multiplicación va antes.' }, { v: a + b * c, msg: 'Revisa el signo al restar el producto.' }],
              ['Primero ' + T(b + '\\cdot' + par(c) + ' = ' + b * c) + '.', 'Ahora ' + T(a + ' - ' + par(b * c)) + '.'],
              T(a + ' - ' + b + '\\cdot' + par(c) + ' = ' + a + ' - ' + par(b * c) + ' = ' + r));
          }],
          [function () {
            var a = rnd(3, 12), b = rnd(1, 9), c = nz(-4, 5), e = rnd(2, 6), d = e * rnd(1, 6), r = (a - b) * c + d / e;
            return num('Paréntesis primero, después multiplicaciones y divisiones, al final sumas.', '(' + a + ' - ' + b + ')\\cdot' + par(c) + ' + ' + d + '\\div ' + e, r,
              [{ v: a - b * c + d / e, msg: 'El paréntesis se resuelve antes que nada.' }, { v: ((a - b) * c + d) / e, msg: 'La división afecta solo a ' + d + ', no a todo lo anterior.' }],
              ['Paréntesis: ' + T(a + ' - ' + b + ' = ' + (a - b)) + '.', 'Luego ' + T((a - b) + '\\cdot' + par(c) + ' = ' + (a - b) * c) + ' y ' + T(d + '\\div ' + e + ' = ' + d / e) + '.'],
              T('(' + a + ' - ' + b + ')\\cdot' + par(c) + ' + ' + d + '\\div ' + e + ' = ' + par((a - b) * c) + ' + ' + d / e + ' = ' + r));
          }]
        ] },
        { id: 'fracciones', nombre: 'Fracciones', niveles: [
          [function () {
            var q = pick([3, 4, 5, 6, 7, 8, 10]), p = rnd(1, q - 2), s = rnd(1, q - p - 1 || 1), n = p + s;
            return num('Suma. Las dos fracciones tienen el mismo denominador. Puedes responder con fracción (ej.: 5/6) o decimal.', '\\frac{' + p + '}{' + q + '} + \\frac{' + s + '}{' + q + '}', n / q,
              [{ v: n / (2 * q), msg: 'Los denominadores no se suman: si ambos trozos son «sextos», el resultado sigue siendo en sextos.' }],
              ['Cuando el denominador es el mismo, los trozos son del mismo tamaño: solo sumas cuántos tienes.', T(p + ' + ' + s + ' = ' + n) + ' trozos de ' + T('\\frac{1}{' + q + '}') + '.'],
              T('\\frac{' + p + '}{' + q + '} + \\frac{' + s + '}{' + q + '} = \\frac{' + n + '}{' + q + '}' + (gcd(n, q) > 1 ? ' = ' + frac(n, q) : '')));
          }],
          [function () {
            var q = pick([2, 3, 4, 5, 6]), s = pick([2, 3, 4, 6]), p = rnd(1, q - 1), r2 = rnd(1, s - 1);
            if (q === s) s = q === 6 ? 4 : q + 1;
            var den = q * s / gcd(q, s), n = p * den / q + r2 * den / s;
            return num('Suma las fracciones. Responde con fracción (ej.: 5/6) o decimal.', '\\frac{' + p + '}{' + q + '} + \\frac{' + r2 + '}{' + s + '}', n / den,
              [{ v: (p + r2) / (q + s), msg: 'Sumaste numeradores y denominadores por separado. Primero busca un denominador común.' }],
              ['Busca un denominador común: ' + den + ' sirve para los dos.', T('\\frac{' + p + '}{' + q + '} = \\frac{' + p * den / q + '}{' + den + '}') + ' y ' + T('\\frac{' + r2 + '}{' + s + '} = \\frac{' + r2 * den / s + '}{' + den + '}') + '.'],
              T('\\frac{' + p * den / q + '}{' + den + '} + \\frac{' + r2 * den / s + '}{' + den + '} = \\frac{' + n + '}{' + den + '}' + (gcd(n, den) > 1 ? ' = ' + frac(n, den) : '')));
          }, function () {
            var q = pick([3, 4, 5, 6, 8]), s = pick([2, 3, 4]), p = rnd(2, q + 2), r2 = rnd(1, s - 1);
            var den = q * s / gcd(q, s), n = p * den / q - r2 * den / s;
            return num('Resta las fracciones. Responde con fracción o decimal (puede ser negativo).', '\\frac{' + p + '}{' + q + '} - \\frac{' + r2 + '}{' + s + '}', n / den,
              [{ v: (p - r2) / (q - s || 1), msg: 'No se restan los denominadores: primero lleva ambas fracciones al mismo denominador.' }],
              ['Denominador común: ' + den + '.', T('\\frac{' + p * den / q + '}{' + den + '} - \\frac{' + r2 * den / s + '}{' + den + '}') + '.'],
              T('\\frac{' + p * den / q + '}{' + den + '} - \\frac{' + r2 * den / s + '}{' + den + '} = ' + frac(n, den)));
          }],
          [function () {
            var a = rnd(1, 5), b = rnd(a + 1, 9), c = rnd(1, 5), d = rnd(c + 1, 9), n = a * c, m = b * d;
            return num('Multiplica las fracciones y simplifica si puedes. Responde con fracción o decimal.', '\\frac{' + a + '}{' + b + '}\\cdot\\frac{' + c + '}{' + d + '}', n / m,
              [{ v: (a * d + c * b) / (b * d), msg: 'Eso sería una suma. Para multiplicar: numerador por numerador y denominador por denominador.' }],
              ['Multiplicar fracciones es más fácil que sumarlas: arriba por arriba, abajo por abajo.', T('\\frac{' + a + '\\cdot' + c + '}{' + b + '\\cdot' + d + '} = \\frac{' + n + '}{' + m + '}') + '.'],
              T('\\frac{' + a + '}{' + b + '}\\cdot\\frac{' + c + '}{' + d + '} = \\frac{' + n + '}{' + m + '}' + (gcd(n, m) > 1 ? ' = ' + frac(n, m) : '')));
          }, function () {
            var d = pick([3, 4, 5, 8, 10]), n = rnd(1, d - 1), total = d * rnd(2, 25) * 1000, r = total / d * n;
            var m = function (x) { return '$' + String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
            return num('Una persona gana ' + m(total) + ' al mes y destina ' + n + '/' + d + ' a pagar el arriendo. ¿Cuántos pesos paga de arriendo?', '\\frac{' + n + '}{' + d + '}\\ \\text{de}\\ ' + total, r,
              [{ v: total * d / n, msg: '«' + n + '/' + d + ' de» significa dividir en ' + d + ' partes y tomar ' + n + '.' }, { v: total / d, msg: 'Eso es una sola parte de ' + d + '. Te faltan ' + (n - 1) + ' más.' }],
              ['Divide ' + m(total) + ' en ' + d + ' partes iguales.', 'Cada parte es ' + m(total / d) + '. Toma ' + n + ' de esas partes.'],
              T(total + '\\div ' + d + ' = ' + total / d) + ', y ' + T(total / d + '\\cdot ' + n + ' = ' + r) + '.');
          }]
        ] }
      ],

      /* ═════════════ Capítulo 2 · Potencias y orden ═════════════ */
      potencias: [
        { id: 'calcular', nombre: 'Calcular potencias', niveles: [
          [function () {
            var a = rnd(2, 9), n = a <= 5 ? pick([2, 3]) : 2, r = Math.pow(a, n);
            return num('¿Cuánto vale esta potencia?', a + '^{' + n + '}', r,
              [{ v: a * n, msg: 'Multiplicaste la base por el exponente. El exponente dice cuántas veces se multiplica ' + a + ' por sí mismo.' }],
              [T(a + '^{' + n + '}') + ' significa multiplicar ' + a + ' por sí mismo ' + n + ' veces.', T(Array(n + 1).join(a + '\\cdot').slice(0, -5)) + '.'],
              T(Array(n + 1).join(a + '\\cdot').slice(0, -5) + ' = ' + r));
          }],
          [function () {
            var v = pick([[2, rnd(4, 10)], [10, rnd(2, 6)], [3, 4], [5, 3], [4, 3]]), a = v[0], n = v[1], r = Math.pow(a, n);
            return num('¿Cuánto vale esta potencia?' + (a === 10 ? ' Truco: cuenta los ceros.' : ''), a + '^{' + n + '}', r,
              [{ v: a * n, msg: 'El exponente no multiplica a la base: cuenta cuántas veces se repite como factor.' }],
              [a === 10 ? T('10^{' + n + '}') + ' es un 1 seguido de ' + n + ' ceros.' : 'Ve duplicando o multiplicando paso a paso.', a === 10 ? '' + r : T(a + '^{' + (n - 1) + '} = ' + Math.pow(a, n - 1)) + '; multiplícalo una vez más por ' + a + '.'],
              T(a + '^{' + n + '} = ' + r));
          }],
          [function () {
            var k = rnd(2, 6), conPar = Math.random() < 0.5, n = conPar ? pick([2, 3]) : 2, r = conPar ? Math.pow(-k, n) : -Math.pow(k, n);
            return num('Ojo con el paréntesis y el signo: ¿cuánto vale?', conPar ? '(-' + k + ')^{' + n + '}' : '-' + k + '^{' + n + '}', r,
              [{ v: conPar ? -r : Math.pow(-k, n), msg: conPar ? 'Con paréntesis se eleva el ' + T('-' + k) + ' completo: ' + (n % 2 ? 'un número impar de negativos da negativo.' : 'menos por menos da más.') : 'Sin paréntesis, el exponente afecta solo al ' + k + '; el signo menos se aplica al final.' }],
              ['El exponente afecta solo a lo que tiene justo a su izquierda.', conPar ? T(Array(n + 1).join('(-' + k + ')\\cdot').slice(0, -5)) : T('-(' + Array(n + 1).join(k + '\\cdot').slice(0, -5) + ')')],
              T((conPar ? '(-' + k + ')^{' + n + '}' : '-' + k + '^{' + n + '}') + ' = ' + r));
          }]
        ] },
        { id: 'propiedades', nombre: 'Propiedades de las potencias', niveles: [
          [function () {
            var a = pick([2, 3, 5, 7, 'x']), m = rnd(2, 6), n = rnd(2, 6);
            return num('Escribe el resultado como una sola potencia de ' + a + '. ¿Cuál es el exponente?', a + '^{' + m + '}\\cdot ' + a + '^{' + n + '}', m + n,
              [{ v: m * n, msg: 'Al multiplicar potencias de igual base los exponentes se suman, no se multiplican.' }],
              ['Escribe cuántas veces aparece ' + a + ' como factor en total.', m + ' veces más ' + n + ' veces.'],
              T(a + '^{' + m + '}\\cdot ' + a + '^{' + n + '} = ' + a + '^{' + m + '+' + n + '} = ' + a + '^{' + (m + n) + '}'));
          }],
          [function () {
            var a = pick([2, 3, 10, 'x']), tipo = Math.random() < 0.5, m = rnd(5, 9), n = rnd(2, 4);
            return tipo
              ? num('Escribe el resultado como una sola potencia. ¿Cuál es el exponente?', a + '^{' + m + '}\\div ' + a + '^{' + n + '}', m - n,
                [{ v: m / n, msg: 'Al dividir potencias de igual base los exponentes se restan.' }],
                ['Arriba hay ' + m + ' factores ' + a + ' y abajo ' + n + ': se cancelan de a pares.', 'Quedan ' + m + ' − ' + n + ' factores.'],
                T(a + '^{' + m + '}\\div ' + a + '^{' + n + '} = ' + a + '^{' + m + '-' + n + '} = ' + a + '^{' + (m - n) + '}'))
              : num('Escribe el resultado como una sola potencia. ¿Cuál es el exponente?', '(' + a + '^{' + n + '})^{' + (m - 3) + '}', n * (m - 3),
                [{ v: n + m - 3, msg: 'Una potencia de una potencia multiplica los exponentes.' }],
                [T('(' + a + '^{' + n + '})^{' + (m - 3) + '}') + ' es ' + T(a + '^{' + n + '}') + ' repetido ' + (m - 3) + ' veces.', 'Son ' + (m - 3) + ' grupos de ' + n + ' factores.'],
                T('(' + a + '^{' + n + '})^{' + (m - 3) + '} = ' + a + '^{' + n + '\\cdot' + (m - 3) + '} = ' + a + '^{' + n * (m - 3) + '}'));
          }],
          [function () {
            var m = rnd(3, 7), n = rnd(2, 6), p = rnd(m + n - 4, m + n - 1), e = m + n - p, r = Math.pow(2, e);
            return num('Simplifica usando las propiedades y calcula el número final.', '\\frac{2^{' + m + '}\\cdot 2^{' + n + '}}{2^{' + p + '}}', r,
              [{ v: e, msg: 'Ese es el exponente. Ahora calcula cuánto vale ' + T('2^{' + e + '}') + '.' }, { v: Math.pow(2, m * n - p), msg: 'Arriba los exponentes se suman, no se multiplican.' }],
              ['Arriba: ' + T('2^{' + m + '+' + n + '} = 2^{' + (m + n) + '}') + '.', 'Dividir resta exponentes: ' + T('2^{' + (m + n) + '-' + p + '} = 2^{' + e + '}') + '.'],
              T('\\frac{2^{' + (m + n) + '}}{2^{' + p + '}} = 2^{' + e + '} = ' + r));
          }]
        ] },
        { id: 'ordenpot', nombre: 'Potencias dentro de una operación', niveles: [
          [function () {
            var a = rnd(1, 20), b = rnd(2, 9), r = a + b * b;
            return num('Calcula. La potencia va primero.', a + ' + ' + b + '^2', r,
              [{ v: Math.pow(a + b, 2), msg: 'El cuadrado afecta solo al ' + b + ', no a la suma.' }, { v: a + 2 * b, msg: T(b + '^2') + ' es ' + T(b + '\\cdot ' + b) + ', no ' + T(b + '\\cdot 2') + '.' }],
              ['Primero ' + T(b + '^2 = ' + b * b) + '.', 'Ahora ' + T(a + ' + ' + b * b) + '.'],
              T(a + ' + ' + b + '^2 = ' + a + ' + ' + b * b + ' = ' + r));
          }],
          [function () {
            var a = rnd(1, 9), b = rnd(2, 5), c = rnd(2, 4), r = a + b * c * c;
            return num('Calcula respetando el orden: potencias, multiplicaciones, sumas.', a + ' + ' + b + '\\cdot ' + c + '^2', r,
              [{ v: (a + b) * c * c, msg: 'Sumaste antes de multiplicar.' }, { v: a + (b * c) * (b * c), msg: 'El cuadrado afecta solo al ' + c + '.' }],
              ['Primero ' + T(c + '^2 = ' + c * c) + '.', 'Luego ' + T(b + '\\cdot ' + c * c + ' = ' + b * c * c) + ' y al final suma ' + a + '.'],
              T(a + ' + ' + b + '\\cdot ' + c * c + ' = ' + a + ' + ' + b * c * c + ' = ' + r));
          }],
          [function () {
            var a = rnd(2, 9), b = rnd(1, 9), c = rnd(2, 5), d = rnd(2, 6), r = Math.pow(a - b, 2) - c * d;
            return num('Calcula: paréntesis, potencia, multiplicación y al final la resta.', '(' + a + ' - ' + b + ')^2 - ' + c + '\\cdot ' + d, r,
              [{ v: a * a - b * b - c * d, msg: T('(a-b)^2') + ' no es ' + T('a^2 - b^2') + ': primero resuelve el paréntesis.' }, { v: (Math.pow(a - b, 2) - c) * d, msg: 'La multiplicación va antes que la resta.' }],
              ['Paréntesis: ' + T(a + ' - ' + b + ' = ' + (a - b)) + '; al cuadrado: ' + T(par(a - b) + '^2 = ' + Math.pow(a - b, 2)) + '.', 'Luego ' + T(c + '\\cdot ' + d + ' = ' + c * d) + '.'],
              T(par(a - b) + '^2 - ' + c * d + ' = ' + Math.pow(a - b, 2) + ' - ' + c * d + ' = ' + r));
          }]
        ] },
        { id: 'raices', nombre: 'Raíz cuadrada', niveles: [
          [function () {
            var k = rnd(2, 15), n = k * k;
            return num('¿Qué número positivo, multiplicado por sí mismo, da ' + n + '?', '\\sqrt{' + n + '}', k,
              [{ v: n / 2, msg: 'La raíz cuadrada no es la mitad: busca un número que multiplicado por sí mismo dé ' + n + '.' }],
              ['La raíz «deshace» el cuadrado.', 'Prueba con números cercanos: ' + T((k - 1) + '^2 = ' + (k - 1) * (k - 1)) + '.'],
              T('\\sqrt{' + n + '} = ' + k) + ' porque ' + T(k + '^2 = ' + n) + '.');
          }],
          [function () {
            var t = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]);
            return num('Un rectángulo mide ' + t[0] + ' cm por ' + t[1] + ' cm. ¿Cuánto mide su diagonal (en cm)?', 'd = \\sqrt{' + t[0] + '^2 + ' + t[1] + '^2}', t[2],
              [{ v: t[0] + t[1], msg: 'La diagonal es más corta que ir por los dos lados: usa la fórmula de Pitágoras.' }],
              ['Calcula los cuadrados: ' + T(t[0] + '^2 = ' + t[0] * t[0]) + ' y ' + T(t[1] + '^2 = ' + t[1] * t[1]) + '.', 'Súmalos y saca la raíz de ' + (t[2] * t[2]) + '.'],
              T('\\sqrt{' + t[0] * t[0] + ' + ' + t[1] * t[1] + '} = \\sqrt{' + t[2] * t[2] + '} = ' + t[2]) + ' cm.');
          }],
          [function () {
            var k = rnd(3, 11), n = k * k + rnd(1, 2 * k);
            return opcion('Sin calculadora: ¿entre qué dos números enteros está esta raíz?', '\\sqrt{' + n + '}',
              'Entre ' + k + ' y ' + (k + 1), ['Entre ' + (k - 1) + ' y ' + k, 'Entre ' + (k + 1) + ' y ' + (k + 2)],
              ['Busca los cuadrados perfectos más cercanos a ' + n + '.', T(k + '^2 = ' + k * k) + ' y ' + T((k + 1) + '^2 = ' + (k + 1) * (k + 1)) + '.'],
              'Como ' + T(k * k + ' < ' + n + ' < ' + (k + 1) * (k + 1)) + ', la raíz está entre ' + k + ' y ' + (k + 1) + '.',
              [T((k - 1) + '^2 = ' + (k - 1) * (k - 1)) + ' y ' + T(k + '^2 = ' + k * k) + ' quedan por debajo de ' + n + '.', T((k + 1) + '^2 = ' + (k + 1) * (k + 1)) + ' ya es mayor que ' + n + '.']);
          }]
        ] }
      ],

      /* ═════════════ Capítulo 3 · El lenguaje ═════════════ */
      lenguaje: [
        { id: 'traducir', nombre: 'De palabras a fórmula', niveles: [
          [function () {
            var b = rnd(2, 9), v = pick([
              { frase: 'un número aumentado en ' + b, ok: 'x + ' + b, mal: [b + 'x', 'x^{' + b + '}'], ms: [T(b + 'x') + ' es ' + b + ' veces el número, no el número más ' + b + '.', 'Un exponente no suma: multiplica x por sí mismo.'] },
              { frase: 'un número disminuido en ' + b, ok: 'x - ' + b, mal: [b + ' - x', '\\frac{x}{' + b + '}'], ms: ['El orden importa: «un número disminuido en ' + b + '» empieza por el número.', 'Dividir no es disminuir.'] },
              { frase: PALABRAS[pick([2, 3])].toLowerCase() + ' de un número', ok: null }
            ]);
            if (!v.ok) { var k = v.frase.indexOf('doble') >= 0 ? 2 : 3; v.ok = k + 'x'; v.mal = ['x + ' + k, 'x^{' + k + '}']; v.ms = ['Sumar ' + k + ' no es lo mismo que multiplicar por ' + k + '.', T('x^{' + k + '}') + ' multiplica x por sí mismo; ' + v.frase + ' es ' + T(k + '\\cdot x') + '.']; }
            return opcion('¿Qué expresión dice exactamente «' + v.frase + '»?', null, T(v.ok), v.mal.map(function (m) { return T(m); }),
              ['Llama x al número desconocido.', 'Lee la frase en orden y traduce cada palabra a una operación.'],
              '«' + v.frase + '» se escribe ' + T(v.ok) + '.', v.ms);
          }],
          [function () {
            var k = rnd(2, 5), x = rnd(3, 9), b = rnd(1, Math.min(9, k * x - 1)), c = k * x - b;
            return opcion('«' + PALABRAS[k] + ' de un número, menos ' + b + ', es ' + c + '». ¿Qué ecuación dice exactamente eso?', null,
              T(k + 'x - ' + b + ' = ' + c), [T(k + '(x - ' + b + ') = ' + c), T('x^{' + k + '} - ' + b + ' = ' + c)],
              ['«' + PALABRAS[k] + ' de un número» es ' + k + ' veces x.', 'Primero se multiplica x y después se resta.'],
              T(k + 'x - ' + b + ' = ' + c) + ': la frase multiplica primero y después resta.',
              ['Los paréntesis harían que restaras antes de multiplicar.', 'Un exponente dice «x por sí mismo», no «por ' + k + '».']);
          }],
          [function () {
            var k = rnd(2, 4), b = rnd(2, 9);
            return opcion('«' + PALABRAS[k] + ' de la suma de un número y ' + b + '». ¿Qué expresión es?', null,
              T(k + '(x + ' + b + ')'), [T(k + 'x + ' + b), T('x + ' + k * b)],
              ['«La suma de un número y ' + b + '» va junta: eso es lo que se multiplica.', 'Necesitas paréntesis para que la multiplicación afecte a toda la suma.'],
              T(k + '(x + ' + b + ')') + ': primero se suma y después se multiplica todo por ' + k + '.',
              ['Sin paréntesis solo se multiplica la x.', 'Eso solo multiplica el ' + b + ', no el número.']);
          }]
        ] },
        { id: 'ecu1', nombre: 'Ecuaciones de un paso', niveles: [
          [function () {
            var x = rnd(-9, 15), b = rnd(2, 20), c = x + b;
            return num('¿Qué número es x?', 'x + ' + b + ' = ' + c, x,
              [{ v: c + b, msg: 'Para deshacer «+' + b + '» se resta ' + b + ' a ambos lados.' }],
              ['¿Qué número, sumado con ' + b + ', da ' + c + '?', 'Resta ' + b + ' a ambos lados.'],
              T('x = ' + c + ' - ' + b + ' = ' + x));
          }],
          [function () {
            var a = rnd(2, 9) * pick([1, -1]), x = nz(-9, 9), c = a * x;
            return num('¿Qué número es x?', a + 'x = ' + c, x,
              [{ v: c - a, msg: T(a + 'x') + ' significa «' + a + ' por x»: se deshace dividiendo, no restando.' }, { v: -x, msg: 'Revisa el signo al dividir.' }],
              ['Divide ambos lados por ' + par(a) + '.', T(c + '\\div' + par(a)) + '.'],
              T('x = ' + c + '\\div' + par(a) + ' = ' + x));
          }],
          [function () {
            var a = rnd(2, 8), x = nz(-9, 12) * a, c = x / a;
            return num('¿Qué número es x?', '\\frac{x}{' + a + '} = ' + c, x,
              [{ v: c / a, msg: 'Para deshacer una división se multiplica.' }],
              ['x dividido por ' + a + ' da ' + c + '. ¿Cuánto era x?', 'Multiplica ambos lados por ' + a + '.'],
              T('x = ' + par(c) + '\\cdot ' + a + ' = ' + x));
          }]
        ] },
        { id: 'ecu2', nombre: 'Ecuaciones de dos pasos', niveles: [
          [function () {
            var a = rnd(2, 6), x = rnd(1, 9), b = rnd(1, 9), c = a * x + b;
            return num('Resuelve: ¿qué número es x?', a + 'x + ' + b + ' = ' + c, x,
              [{ v: (c + b) / a, msg: 'Para deshacer «+' + b + '» se resta.' }, { v: c - b, msg: 'Vas bien: falta dividir por ' + a + '.' }],
              ['Una ecuación es una balanza: lo que hagas a un lado, hazlo al otro.', 'Resta ' + b + ' a ambos lados y luego divide por ' + a + '.'],
              T(a + 'x = ' + c + ' - ' + b + ' = ' + (c - b)) + ', entonces ' + T('x = ' + (c - b) + '\\div ' + a + ' = ' + x) + '.');
          }],
          [function () {
            var a = rnd(2, 7), x = nz(-8, 8), b = rnd(1, 12), c = a * x - b;
            return num('Resuelve: ¿qué número es x? (puede ser negativo)', a + 'x - ' + b + ' = ' + c, x,
              [{ v: (c - b) / a, msg: 'Para deshacer «−' + b + '» se suma ' + b + '.' }, { v: c + b, msg: 'Vas bien: falta dividir por ' + a + '.' }],
              ['Primero suma ' + b + ' a ambos lados.', T(a + 'x = ' + (c + b)) + '; ahora divide por ' + a + '.'],
              T(a + 'x = ' + c + ' + ' + b + ' = ' + (c + b)) + ', entonces ' + T('x = ' + (c + b) + '\\div ' + a + ' = ' + x) + '.');
          }],
          [function () {
            if (Math.random() < 0.5) {
              var a = rnd(2, 5), b = rnd(1, 6), x = nz(-6, 8), c = a * (x + b);
              return num('Resuelve: ¿qué número es x?', a + '(x + ' + b + ') = ' + c, x,
                [{ v: c / a, msg: 'Eso es x + ' + b + '. Falta restar ' + b + '.' }, { v: (c - b) / a, msg: 'El ' + a + ' multiplica a todo el paréntesis: divide primero.' }],
                ['Divide ambos lados por ' + a + ': ' + T('x + ' + b + ' = ' + c / a) + '.', 'Ahora resta ' + b + '.'],
                T('x + ' + b + ' = ' + c + '\\div ' + a + ' = ' + c / a) + ', entonces ' + T('x = ' + c / a + ' - ' + b + ' = ' + x) + '.');
            }
            var p = rnd(3, 7), q = rnd(1, p - 1), x2 = nz(-6, 9), b2 = rnd(1, 12), d = (p - q) * x2 + b2;
            return num('Hay x en ambos lados. ¿Qué número es x?', p + 'x + ' + b2 + ' = ' + q + 'x ' + (d < 0 ? '- ' + (-d) : '+ ' + d), x2,
              [{ v: (d - b2) / (p + q), msg: 'Al pasar ' + T(q + 'x') + ' al otro lado se resta, no se suma.' }],
              ['Junta las x en un lado: resta ' + T(q + 'x') + ' a ambos lados.', T((p - q) + 'x + ' + b2 + ' = ' + d) + '. Ahora es una ecuación de dos pasos.'],
              T((p - q) + 'x = ' + d + ' - ' + b2 + ' = ' + (d - b2)) + ', entonces ' + T('x = ' + x2) + '.');
          }]
        ] },
        { id: 'evaluar', nombre: 'Evaluar una fórmula', niveles: [
          [function () {
            var a = rnd(2, 9), b = rnd(-9, 9), x = rnd(1, 9), r = a * x + b;
            return num('Reemplaza x por ' + x + ' y calcula.', a + 'x ' + (b < 0 ? '- ' + (-b) : '+ ' + b), r,
              [{ v: a + x + b, msg: T(a + 'x') + ' significa ' + a + ' por x, no ' + a + ' más x.' }],
              ['Escribe ' + x + ' donde dice x: ' + T(a + '\\cdot ' + x + (b < 0 ? ' - ' + (-b) : ' + ' + b)) + '.', 'Primero la multiplicación.'],
              T(a + '\\cdot ' + x + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + a * x + (b < 0 ? ' - ' + (-b) : ' + ' + b) + ' = ' + r));
          }],
          [function () {
            var x = nz(-5, 5), a = rnd(1, 5), r = x * x - a * x;
            return num('Reemplaza x por ' + x + ' y calcula. Usa paréntesis al reemplazar.', 'x^2 - ' + a + 'x', r,
              [{ v: -(x * x) - a * x, msg: 'Al reemplazar, ' + T('x^2') + ' es ' + T(par(x) + '^2') + ': un número al cuadrado nunca es negativo.' }, { v: x * x + a * x, msg: 'Revisa el signo de ' + T(a + '\\cdot' + par(x)) + '.' }],
              ['Reemplaza con paréntesis: ' + T(par(x) + '^2 - ' + a + '\\cdot' + par(x)) + '.', T(par(x) + '^2 = ' + x * x) + ' y ' + T(a + '\\cdot' + par(x) + ' = ' + a * x) + '.'],
              T(par(x) + '^2 - ' + a + '\\cdot' + par(x) + ' = ' + x * x + ' - ' + par(a * x) + ' = ' + r));
          }],
          [function () {
            if (Math.random() < 0.5) {
              var C = pick([-20, -10, -5, 0, 10, 15, 20, 25, 30, 35, 40]), F = C * 9 / 5 + 32;
              return num('Para pasar de grados Celsius a Fahrenheit se usa esta fórmula. ¿Cuántos °F son ' + C + ' °C?', 'F = \\frac{9}{5}C + 32', F,
                [{ v: C * 9 / 5, msg: 'Te faltó sumar 32.' }, { v: (C + 32) * 9 / 5, msg: 'Primero se multiplica por 9/5 y después se suma 32.' }],
                ['Reemplaza C por ' + C + ': ' + T('\\frac{9}{5}\\cdot' + par(C) + ' + 32') + '.', T('\\frac{9}{5}\\cdot' + par(C) + ' = ' + C * 9 / 5) + '.'],
                T('\\frac{9}{5}\\cdot' + par(C) + ' + 32 = ' + C * 9 / 5 + ' + 32 = ' + F) + ' °F.');
            }
            var base = pick([400, 500, 600]), pk = pick([250, 300, 350]), km = rnd(3, 15), total = base + pk * km;
            return num('Un taxi cobra $' + base + ' de bajada de bandera y $' + pk + ' por kilómetro. ¿Cuánto cuesta (en pesos) un viaje de ' + km + ' km?', 'P = ' + base + ' + ' + pk + 'k', total,
              [{ v: (base + pk) * km, msg: 'La bajada de bandera se paga una sola vez, no por cada kilómetro.' }],
              ['Reemplaza k por ' + km + '.', T(pk + '\\cdot ' + km + ' = ' + pk * km) + '; súmale la bajada de bandera.'],
              T(base + ' + ' + pk + '\\cdot ' + km + ' = ' + base + ' + ' + pk * km + ' = ' + total) + ' pesos.');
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
      '<section class="pm-card pm-taller-intro"><p class="pm-kicker">Taller de ejercicios</p>' +
      '<p style="margin:0">La matemática se aprende practicando. Cada tema tiene tres niveles: <b>Básico</b>, <b>Intermedio</b> y <b>Desafío</b>. Subes al acertar 3 seguidos sin pistas; si fallas 2 seguidos, vuelves a un nivel más cómodo. Practica cuanto quieras: los ejercicios cambian cada vez.</p>' +
      '<div class="pm-taller-total"><span>Dominio del capítulo</span><span class="pm-tbar"><span style="width:' + Math.round(total) + '%"></span></span><b>' + Math.round(total) + '%</b></div></section>' +
      (aviso ? '<div class="pm-fb ok">' + aviso + '</div>' : '') +
      '<div class="pm-taller-subs">' + subs.map(function (sub) {
        var s = estadoSub(S, k.id, sub.id), d = dominio(s);
        return '<article class="pm-card pm-taller-sub">' +
          '<div class="pm-taller-head"><h3>' + K.esc(sub.nombre) + '</h3><span class="pm-nivel">' + (s.dominado ? 'Dominado' : NIVEL[s.nivel]) + '</span></div>' +
          '<div class="pm-taller-total"><span class="pm-tbar"><span style="width:' + d + '%"></span></span><b>' + d + '%</b></div>' +
          '<p class="pm-muted" style="margin:6px 0 10px">' + (s.hechos ? s.aciertos + ' de ' + s.hechos + ' resueltos' + (s.ultimo ? ' · última vez hace ' + (diasDesde(s.ultimo) === 0 ? 'hoy' : diasDesde(s.ultimo) + ' día(s)') : '') : 'Aún no practicas este tema.') + '</p>' +
          '<div class="pm-row" style="margin:0"><button type="button" class="pm-btn" data-practicar="' + sub.id + '">Practicar ' + POR_SERIE + '</button>' +
          '<button type="button" class="pm-btn sec" data-ejemplo="' + sub.id + '">Ver uno resuelto</button></div></article>';
      }).join('') + '</div>' +
      '<div class="pm-row"><button type="button" class="pm-btn" data-mezcla>Serie mezclada del capítulo</button>' +
      '<button type="button" class="pm-btn sec" data-ronda>Volver a la práctica corta</button></div>' +
      '<p class="pm-muted">La serie mezclada combina los temas y prioriza lo que más te cuesta y lo que no practicas hace días: mezclar y espaciar es lo que más fija lo aprendido.</p>';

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
    host.innerHTML = '<section class="pm-card pm-taller-ej"><p class="pm-kicker">Ejercicio resuelto · ' + K.esc(sub.nombre) + ' · ' + NIVEL[s.nivel] + '</p>' +
      '<p>' + e.enunciado + '</p>' + (e.formula ? '<div class="pm-ex-formula">' + K.T(e.formula, true) + '</div>' : '') +
      '<h3>Cómo pensarlo</h3><ol class="pm-taller-pasos">' + (e.pistas || []).map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ol>' +
      '<h3>Solución</h3><div class="pm-sol">' + e.solucion + '</div>' +
      '<p><b>Respuesta:</b> ' + respuesta + '</p></section>' +
      '<div class="pm-row"><button type="button" class="pm-btn" data-ahora>Ahora tú: practicar ' + POR_SERIE + ' →</button>' +
      '<button type="button" class="pm-btn sec" data-otro>Ver otro resuelto</button><button type="button" class="pm-btn sec" data-volver-t>← Taller</button></div>';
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
          item.rotulo = sub.nombre + ' · ' + (s.dominado ? 'Dominado' : NIVEL[s.nivel]);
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
        if (s.dominado && !a.dominado) cambios.push('Dominaste <b>' + K.esc(sub.nombre) + '</b>.');
        else if (s.nivel > a.nivel) cambios.push('Subiste a <b>' + NIVEL[s.nivel] + '</b> en ' + K.esc(sub.nombre) + '.');
        else if (s.nivel < a.nivel) cambios.push('Volviste a <b>' + NIVEL[s.nivel] + '</b> en ' + K.esc(sub.nombre) + ': es para afirmar la base, no un retroceso.');
      });
      var todos = banco(K)[k.id], prom = todos.reduce(function (n, sub) { return n + dominio(estadoSub(K.S, k.id, sub.id)); }, 0) / todos.length;
      if (prom >= 66 && K.subirNivel) K.subirNivel(k.id, 'competente');
      if (todos.every(function (sub) { return estadoSub(K.S, k.id, sub.id).dominado; }) && !K.S.sellos[k.id]) {
        K.S.sellos[k.id] = true;
        if (window.LDInsignias) LDInsignias.otorgar('principia-cap-' + k.id);
        cambios.push('✦ Dominaste todo el taller: ganaste la <b>' + K.esc(k.sello) + '</b>.');
      }
      K.marcarRacha(); K.guardar();
      portada(host, k, K, '<b>Serie terminada: ' + ok + ' de ' + res.length + ' resueltos.</b>' + (cambios.length ? '<br>' + cambios.join('<br>') : '') + (mezclada ? '' : ''));
    });
  }

  window.PrincipiaTaller = { tiene: tiene, registrar: function (fn) { EXTRA.push(fn); BANCO = null; }, abrir: function (host, k) { portada(host, k, window.Principia._kit); }, _banco: function () { return banco(window.Principia._kit); } };
})();
