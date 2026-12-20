# Auditor independiente de Clío con Gemini

- `protocolo.md`: protocolo copiado tal cual de la auditoría con ChatGPT. Es lo único que guía la pasada A.
- `hallazgos-chatgpt.json`: afirmaciones de esa auditoría, que la pasada B somete a comprobación.
- `auditor.mjs`: hace las llamadas. No juzga nada por sí mismo: pide los expedientes a Clío, se los entrega a Gemini con el protocolo y guarda lo que Gemini responde y lo que consultó.
- `resultados/`: expedientes tal como Clío los entregó e informes (`.json` completo y `.md` legible).

Los documentos oficiales los trae Tavily con consultas fijas, solo de dominios oficiales (BCN, LeyChile, Cámara, Senado, Diario Oficial), y quedan guardados en `resultados/fuentes-*.json`. Gemini trabaja sin acceso a internet: solo con esos documentos, el código público de Clío y su API. Cada cita de Gemini se comprueba sin IA contra el texto del documento. Gemini puede equivocarse: sus hallazgos son una segunda opinión que una persona revisa contra la fuente citada.

Uso: `GEMINI_API_KEY=… TAVILY_API_KEY=… node auditoria/clio/gemini/auditor.mjs` (opcionales: `FASES=a|b`, `BOLETINES=9245-07,3773-06`, `GEMINI_MODEL`).
