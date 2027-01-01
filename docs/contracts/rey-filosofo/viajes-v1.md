# Viajes del Rey Filósofo, v1

La consola y los cartuchos. El motor tiene las reglas; cada viaje trae la historia, los desafíos y las imágenes. Un viaje nuevo no toca código.

## Lo que nunca cambia

- **Cinco niveles:** ver, separar, dudar, conectar, crear. Un problema de cada nivel por capítulo.
- **Peldaños de ayuda:** una señal, una pista en la forma que la persona elija, un paso juntos, la salida. El peldaño que necesita muestra su zona de desarrollo próximo.
- **Apuesta** antes de decidir.
- **Consecuencias:** un error cambia la historia (`mal`, `finMal`, `huella`), nunca la dificultad. Así todos los viajes se pueden comparar.
- **Trampas que vuelven:** desde el segundo viaje regresan dos del anterior, en el borde de la persona y sin aviso.
- **La hipótesis se cuenta solo al final.** Ningún adelanto, para no alterar lo que falta por medir.
- Sin IA mientras se juega. El servidor corrige por su cuenta.

## Dónde está cada cosa

Todo en `logodemocracy-api/src/services/rf/viaje/`. Las copias de `assets/` y `public/` las hace `node scripts/viajes.js`.

| Archivo | Qué es |
|---|---|
| `contenido.js` | La consola: tipos de problema, orden y revisión |
| `motor.js` | La medición (niveles, apuestas, zona) |
| `lectura.js` | De un viaje a una hipótesis, para cualquier habilidad |
| `habilidades/*.js` | Qué pide cada nivel, las pistas en cuatro formas y lo propio de su lectura |
| `viajes/*.js` | Solo historia y desafíos |
| `viajes/indice.js` | La lista de viajes y habilidades |
| `sistema.js`, `sistemas/itaca.js` | Segundo tipo de desafío, sin una respuesta correcta: «Gobernar Ítaca». Listo por dentro, todavía sin pantalla |

## Cómo sumar un viaje

1. Copia `viajes/telar.js` con otro nombre. Cambia `id`, `num` (el que sigue), la historia y los problemas.
2. Deja las imágenes en `assets/images/viaje/` y `public/assets/images/viaje/` (webp, fondo transparente).
3. Agrega su nombre en `viajes/indice.js`.
4. Corre `node scripts/viajes.js`. Si algo falta, lo dice. Si pasa, queda listo para jugar.
5. Sube el `?v=` de los archivos en `pages/viaje.html`.

La revisión exige una sola salida por problema (las prueba todas), una explicación para cada error, qué revela cada error en los niveles 3 y 4, dos ayudas, y la consecuencia de fallar.

## Cada problema

`id`, `c` (capítulo), `n` (nivel), `tipo`, `t` (título), `e` (situación), `q` (pregunta), `o` (opciones), `h` (señal y paso juntos), `w` (lo que queda), `mal` (qué pasa en la historia si la primera decisión no era).

| Tipo | Respuesta | Usa |
|---|---|---|
| `uno` | Una opción | `ok`, `f` (por qué no, para cada error), `err` (qué revela) |
| `separa` | Dos columnas | `ok` (1 = primera columna), `dos` (sus nombres) |
| `elige` | `k` opciones | `r` (condiciones) |
| `grupos` | Una de cada grupo | `g`, `r` |
| `ordena` | Un orden | `r`, sobre la posición de cada opción |

Las opciones y los errores no se reescriben una vez publicado el viaje: la evidencia guardada se vuelve a leer con ellos.

## Un dato real por capítulo (opcional)

`dato: { t, p: [párrafos] }` aparece al terminar el capítulo, bajo «Esto pasó de verdad». Tiene que ser cierto y estar comprobado: es lo único del viaje que no es ficción. No se evalúa.

## Para ver un viaje antes de tiempo

Con una cuenta administradora: `/pages/viaje.html?viaje=telar`. Las demás personas esperan dos semanas desde que terminan el anterior.

## Límites

- Dos problemas con la misma ficha no tienen por qué costar lo mismo. Los niveles son supuestos iniciales: se ajustan con viajes reales. Hasta entonces, no se debe afirmar que alguien «subió» comparando dos viajes distintos; sí se puede decir que una misma trampa dejó de necesitar ayuda.
- Un viaje corto (menos de 20 problemas) solo entrega primeras señales, y el tutor no las usa todavía.
- No es una prueba psicológica ni mide inteligencia.
