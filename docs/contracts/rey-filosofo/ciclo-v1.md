# El ciclo de aprendizaje · v1

Un solo sistema entre todas las prótesis cognitivas. Lo que importa no es usar un módulo, sino lo que la persona hace con el resultado.

La columna es la **zona de desarrollo próximo** (Vygotsky): la distancia entre lo que logra sola y lo que logra con ayuda. La ayuda se retira cuando ya no hace falta (andamiaje: Wood, Bruner y Ross, 1976).

| Paso | Qué pasa | Evidencia (`kind`) |
|---|---|---|
| Anticipa | Mientras la IA trabaja, dice qué piensa. Opcional | `ciclo_anticipa` |
| Recibe | Llega el resultado del módulo | (nada) |
| Contrasta | Lo conversa con el Rey Filósofo | `ciclo_cotejo`, `ciclo_gesto` |
| Retoma | Desde unos días después, sin mirar y sin ayuda | `ciclo_retoma` |

## Gestos

`comprende` (lo explica), `evalua` (dice si le convence y por qué), `problematiza` (ve lo que falta o se da por hecho), `transforma` (cambia su idea o la lleva a otro caso). Estar en desacuerdo no vale más que estar de acuerdo: vale la razón.

## Ayuda (`help_level`)

0: ante una pregunta abierta. 1: después de una pregunta del tutor. 2: después de pedir una pista o un ejemplo.

## Quién decide

- La IA solo clasifica el mensaje y copia la frase que lo demuestra. Va en la misma respuesta: no hay una llamada extra.
- `ciclo.js` comprueba que la frase exista tal cual en el mensaje y tenga al menos cuatro palabras. Si no, no se registra nada.
- `cicloHypothesis.js` concluye con reglas fijas. Un gesto cuenta una vez por ciclo. La zona «se movió» solo si lo hizo por su cuenta otro día y en otro ciclo.

## Qué se guarda

La frase corta de la persona (máximo 240 caracteres), el gesto, la ayuda y el módulo. La persona la ve en «Todo lo que sé de ti» y la puede borrar. El resultado del módulo no se guarda aquí. De Clío no se guarda el tema. De Céfiro no se guarda el tema ni la frase: solo el gesto, y si la idea se apoyó en lo que trae la guerra y en lo que la ha frenado (`cefiro_lados`, `POST /aprendizaje/cefiro`), cuando había piezas de los dos lados para elegir. De Ágora solo se guarda si la otra persona confirmó que la entendió, sin texto, y nunca entre adolescentes.

## Mensajes

- `POST /api/reyfilosofo/message` con `metadata.rf.ciclo = { id, modulo, tema, anticipo, turno, ayuda, paso }` y el resultado en `asset.resultado`. Responde `rf: { mode: 'ciclo' | 'clio', gesto, ayuda }`.
- `POST /api/reyfilosofo/aprendizaje/ciclo` con `{ id, modulo, tema, texto }`.
- `GET /api/reyfilosofo/aprendizaje/ejemplo?persona=ana|martin|elena`: personas ficticias (`ejemplos.js`), con el mismo cálculo que el perfil real. No toca la base de datos.

## Sumar un módulo

Agrégalo en `MODULOS` (`services/rf/ciclo.js`) y en `M` (`assets/js/platform/ciclo.js`): qué respuesta mirar, qué preguntar antes y qué preguntar después.

## Lo que falta comprobar

- Cuánto acierta la IA al reconocer los gestos. Conviene que dos personas clasifiquen unas 100 intervenciones y comparar.
- Si lo aprendido aquí se usa en otras situaciones.
