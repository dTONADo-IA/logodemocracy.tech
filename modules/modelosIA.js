// Qué modelos de IA respondieron en un análisis. El informe lo declara en
// metadata.modelos_ia, porque puede haber atendido el respaldo.
"use strict";
const { AsyncLocalStorage } = require("async_hooks");
const enUso = new AsyncLocalStorage();

function anotarModelo(nombre) {
  const usados = enUso.getStore();
  if (usados) usados.add(nombre);
}

async function conModelos(tarea) {
  const usados = new Set();
  const informe = await enUso.run(usados, tarea);
  if (informe && informe.metadata) informe.metadata.modelos_ia = [...usados];
  return informe;
}

module.exports = { anotarModelo, conModelos };
