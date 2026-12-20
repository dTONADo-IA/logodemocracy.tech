# Auditoría independiente de Clío con Gemini

Fecha: 2026-12-20 · Modelo: gemini-3.8-flash · Sitio: https://logodemocracy.tech

El protocolo se copió tal cual de la auditoría con ChatGPT (`protocolo.md`). En la pasada A, Gemini no conoció las conclusiones de ChatGPT. Los documentos oficiales los trajo Tavily con consultas fijas en dominios oficiales (`fuentes-*.json`); Gemini no tuvo otra evidencia. Cada cita se comprobó sin IA contra el texto del documento: «cita verificada» significa que está literalmente ahí; lo demás debe revisarlo una persona.

## Pasada A: expedientes contrastados con documentos oficiales

| Boletín | Ley según fuentes | Exactitud | Trazabilidad | Cronologia | Integridad | Honestidad | Comprension | Discrepancias | Críticas |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 9895-11 | 21.030 (2017-09-23) | 3 | 4 | 3 | 3 | 5 | 4 | 3 | 0 |
| 10315-18 | error: Gemini respondió 503: This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later. |  |  |  |  |  |  | | |
| 11882-06 | 21180 (2019-11-11) | 4 | 4 | 4 | 3 | 5 | 4 | 0 | 0 |
| 11256-12 | 21.202 (2020-01-23) | 3 | 4 | 4 | 3 | 5 | 4 | 3 | 2 |
| 3773-06 | 20.285 (2008-08-20) | 3 | 4 | 4 | 3 | 5 | 4 | 4 | 4 |
| 9245-07 | 21.057 (2018-01-20) | 4 | 4 | 4 | 2 | 5 | 4 | 0 | 0 |
| 7543-12 | 21435 (2022-04-06) | 4 | 5 | 4 | 3 | 5 | 5 | 1 | 1 |

No se calcula un promedio general: los errores críticos se informan aparte.

### Errores críticos

- **11256-12 · hito H-84b1ea3**: Clío muestra «camara: "Cámara", titulo: "Oficio · Oficio de ley a Cámara revisora", etapa: "Primer trámite constitucional"»; la fuente dice «El oficio es remitido por la Cámara de Origen (Senado) a la Cámara Revisora en el marco del Primer Trámite Constitucional.». [D1](https://obtienearchivo.bcn.cl/obtienearchivo?id=recursoslegales%2F10221.3%2F71330%2F1%2Fdocumento_4092_1694087096098.pdf) · cita verificada · Una inferencia presentada como hecho
- **11256-12 · hito H-f751200**: Clío muestra «camara: "Senado", titulo: "Oficio · Oficio aprobación con modificaciones", etapa: "Segundo trámite constitucional"»; la fuente dice «El oficio de aprobación con modificaciones es despachado por la Cámara Revisora (Cámara de Diputados) hacia el Senado.». [D1](https://obtienearchivo.bcn.cl/obtienearchivo?id=recursoslegales%2F10221.3%2F71330%2F1%2Fdocumento_4092_1694087096098.pdf) · cita verificada · Una inferencia presentada como hecho
- **3773-06 · hito H-34f32ef**: Clío muestra «camara: "Cámara" para «Oficio · Oficio de ley a Cámara revisora» en Primer trámite constitucional (2005-10-07)»; la fuente dice «El Oficio de Ley Nº 25.968 fue emitido por el Senado (Cámara de Origen) comunicando el texto aprobado a la Cámara de Diputados.». [D5](https://www.bcn.cl/historiadelaley/nc/historia-de-la-ley/6357) · cita verificada · Una inferencia presentada como hecho
- **3773-06 · hito H-bc9c82c**: Clío muestra «camara: "Senado" para «Oficio · Oficio aprobación con modificaciones» en Segundo trámite constitucional (2007-06-13)»; la fuente dice «El Oficio Nº 6846 fue despachado por la Cámara de Diputados (Cámara Revisora) al Presidente del Senado comunicando la aprobación con enmiendas.». [D5](https://www.bcn.cl/historiadelaley/nc/historia-de-la-ley/6357) · cita verificada · Una inferencia presentada como hecho
- **3773-06 · hito H-37c5151**: Clío muestra «camara: "Cámara" para «Oficio · Oficio rechazo de modificaciones» en Tercer trámite constitucional (2007-07-18)»; la fuente dice «El oficio comunicando el rechazo de modificaciones fue remitido por el Senado (Cámara de Origen) a la Cámara de Diputados.». [D5](https://www.bcn.cl/historiadelaley/nc/historia-de-la-ley/6357) · cita verificada · Una inferencia presentada como hecho
- **3773-06 · hito H-723d40a**: Clío muestra «camara: "Cámara" para «Oficio · Oficio aprobación informe comisión Mixta» (2008-01-16)»; la fuente dice «El Oficio Nº 62/SEC/08 corresponde a la comunicación del Senado a la Cámara de Diputados aprobando el informe de Comisión Mixta.». [D5](https://www.bcn.cl/historiadelaley/nc/historia-de-la-ley/6357) · cita verificada · Una inferencia presentada como hecho
- **7543-12 · hito H-05ea472**: Clío muestra «Oficio · Oficio de ley a Cámara revisora con fecha 2016-11-22 atribuido a la cámara 'Senado'»; la fuente dice «Es un oficio despachado por la Cámara de Origen (Cámara de Diputados) al Senado.». [D4](https://www.bcn.cl/historiadelaley/nc/historia-de-la-ley/7988) · cita verificada · Una inferencia presentada como hecho

### Otras discrepancias

- **9895-11 · ficha ficha**: ley: null, fecha_publicacion: null, link_ley: null → El proyecto concluyó con la Ley N° 21.030, publicada en el Diario Oficial el 23 de septiembre de 2017.. [D7](https://www.bcn.cl/obtienearchivo?id=recursoslegales%2F10221.3%2F64675%2F1%2FHL_21030.pdf) · cita verificada · Un dato incompleto
- **9895-11 · ficha ficha**: autores: [] → Proyecto originado por Mensaje de la Presidenta Michelle Bachelet Jeria.. [D2](https://www.bcn.cl/historiapolitica/mujeres_en_el_congreso/historias_de_leyes?per=2006-&id=Historia_L21030) · cita aproximada: revisar · Un dato incompleto
- **9895-11 · patron P-DURACION**: 954 días (2.6 años) desde 2015-01-31 a 2017-09-11 → La tramitación culminó formalmente con la publicación de la ley el 23 de septiembre de 2017.. [D7](https://www.bcn.cl/obtienearchivo?id=recursoslegales%2F10221.3%2F64675%2F1%2FHL_21030.pdf) · cita verificada · Un dato incompleto
- **11256-12 · patron P-DURACION**: detalle: "No hay un hecho de publicación de la ley en las fuentes consultadas." → La ley fue formalmente publicada en el Diario Oficial el 23 de enero de 2020.. [D3](https://www.bcn.cl/obtienearchivo?id=repositorio%2F10221%2F37741%2F1%2FBCNSeleccionPL_BordeCostero.pdf) · cita verificada · Un dato incompleto

### Lo que Gemini no pudo verificar

- 9895-11: No se pudo verificar el desglose de votos nominales individuales debido a que no fue provisto en el extracto del expediente ni constan en los documentos entregados las nóminas de votación de Sala.
- 11882-06: Hitos legislativos, fechas específicas de tramitación y cámara correspondiente para el boletín 11882-06, debido a que D1, D2, D3 y D7 solo acreditan la ley publicada y D4 y D5 pertenecen a otros boletines (14847-06 y 9476-13/12322-13).
- 11882-06: Existencia y cómputo de las votaciones en Sala y votos individuales, por no constar en los documentos oficiales acompañados.
- 11882-06: Origen de la iniciativa (Mensaje) y Cámara de origen (Senado), al no figurar expresamente en los documentos provistos para este boletín.
- 11256-12: No se pudo verificar el desglose numérico de votos de las votaciones individuales en Sala de la Cámara de Diputados (VC36036 a VC28828), al no estar transcrito el detalle en los extractos documentales proporcionados.
- 3773-06: No se pudo verificar el contenido íntegro y votaciones de los informes de comisiones y debates en Sala del Senado no incluidos en los extractos documentales entregados.
- 9245-07: No se pudo contrastar el contenido ni la fecha exacta de los 39 hitos legislativos por carecer de los diarios de sesión e informes de comisión respectivos en el corpus documental entregado.
- 9245-07: No se pudieron comprobar las tres votaciones de la Cámara de Diputados del 2017-08-09 ni el voto individual de los parlamentarios por ausencia de las actas de votación en los documentos.
- 7543-12: No se pudo verificar el conteo numérico individual de votos a favor, en contra y abstenciones de las votaciones de Sala de 2016, 2021 y 2022, ya que los documentos oficiales entregados no incluyen las actas completas de resultados de votación.
- 7543-12: No se pudieron verificar exhaustivamente los hitos correspondientes al trámite en Comisión Mixta, Tribunal Constitucional y finalización, al encontrarse el documento D4 truncado.
