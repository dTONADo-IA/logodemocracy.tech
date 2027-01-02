# Céfiro: ¿qué hay detrás de la guerra?

**Objetivo:** que quienes buscan la paz tengan una herramienta para crear contenido de paz, a partir de las causas de la guerra, con datos y fuentes. Sirve para cualquier país. Abierto para todo el mundo desde el 1 de enero de 2027; se pausa en el panel de control. Está en `/pages/cefiro.html`.

- **Recorrido:** la persona explica un conflicto o lo elige de la lista, lo confirma, elige cómo mirarlo, arma el rompecabezas (una pregunta por espacio), une sus piezas, dice qué ve, escribe su mensaje, pide la mirada final y comparte una imagen o un texto.
- **Maneras de mirar** (`services/cefiro/maneras.js`): «¿Qué hay detrás de esta guerra?», «Sigue las armas y el dinero» y «¿Cómo se llegó a la paz?». Como los puzzles de Clío: cambian las preguntas y las búsquedas, no el tema. La última pregunta siempre es por quienes la sufren.
- **Conflictos** (`conflictos.js`): los recientes van por muertes en combate de 2024 (UCDP); los históricos los propuso el equipo. Uno que no esté se reconoce con IA (`entender.js`) y lo confirma la persona. No hay límite de países.
- **Quién hace qué:** la IA reparte los textos entre las preguntas y el motor comprueba que la frase exista. Qué pieza importa, cómo se une y qué significa lo decide la persona.
- **Sin aprobación:** investigar es libre. Nada se publica dentro de la plataforma; esa parte no existe todavía.
- **Cuidado al hablar:** se dice «pudo influir», nunca «esta es la causa». «Por eso» se avisa: necesita una fuente que lo diga.
- **Motor:** usa `periodista.buscar`, `topeBusquedas` y `iaClio.pedirJSON` de Clío, sin modificarlos. Las fuentes están en `logodemocracy-api/src/services/cefiro/config.js`.
- **Gasto:** de 7 a 9 búsquedas por investigación (un conflicto con una manera de mirarlo), con tope de 12. Lo encontrado se guarda 7 días en `ClioCache` (clave `cefiro4:`), sin datos de quien preguntó. Límites: 2 al día sin cuenta, 5 con cuenta, 30 para administradoras y 50 nuevas cada 30 días (`CEFIRO_DIA_INVITADO`, `CEFIRO_DIA_CUENTA`, `CEFIRO_INVESTIGACIONES_MES`).
- **Cifras sin clave:** muertes en combate (UCDP, vía Banco Mundial), pronóstico (VIEWS), gasto militar (SIPRI, vía Banco Mundial) y recursos naturales (Banco Mundial).
- **Cuidado:** Venezuela, Rusia, China y Cuba no se investigan desde adentro. Ninguna base pendiente de permiso se consulta.
- **Privacidad:** las piezas y el mensaje quedan en el navegador (`ld-cefiro`) y viajan solo al pedir la mirada final. El texto con que se explica un conflicto va a la IA si no está en la lista, y no se guarda.
- **Rey Filósofo:** Céfiro es parte del ciclo de aprendizaje (`docs/contracts/rey-filosofo/ciclo-v1.md`). Mientras busca, la persona puede decir qué cree que pesa más; después puede discutir lo encontrado, o la opinión de la IA, con el Rey Filósofo. Si conversa, el tutor recibe sus piezas y su idea para responder. En la hipótesis solo queda qué hizo la persona (por ejemplo, ver lo que falta) y si se apoyó en los dos lados: nunca los países, la causa ni lo que escribió. El enganche está en `assets/js/platform/ciclo.js`: lee `paises`, `causa` y el `sentido` de cada pieza, que Céfiro sigue enviando.
- **Pruebas:** `node --test tests/auditoria/cefiro.test.js`.

- **Idioma:** la IA responde en el idioma elegido en la plataforma (13). Lo encontrado se guarda una vez en el idioma de cada fuente y cada traducción aparte (`cefiro4:…:<idioma>`), sin gastar búsquedas. Fuera del español, una segunda lectura de la IA revisa la opinión: datos nuevos, profecías y desprecio por un pueblo. Las reglas automáticas de la mirada leen español, inglés, portugués y francés.
- **Textos de la página:** siguen en español. La lista para traducir está en `tools/i18n/fuentes/cefiro.json`; cada idioma va en `assets/i18n/<idioma>/cefiro.json` y su copia en `public/`. Si existe el inglés, las pruebas exigen los otros once.
- **Menú y portada:** está en `scripts/sincronizar_menu_pc.py` y en `index.html` (`data-modulo="cefiro"`). Mientras el módulo esté apagado, solo los ven las cuentas administradoras.

Falta: bases históricas (disputas entre Estados, crisis, tratados), prensa local de más países y publicar en la plataforma.
