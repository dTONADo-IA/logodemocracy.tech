// Edad en el espacio de adolescentes (función pura).
// Se pide el mes y año de nacimiento, no el día, y ese dato no se guarda: solo quedan
// la fecha en que vence el acceso y la fecha desde la que puede usar el espacio de adultos.
// Ante la duda del día exacto se elige siempre lo más protector.
'use strict';

const inicioMes = (anio, mes) => new Date(Date.UTC(anio, mes - 1, 1)); // mes 1 a 12 (13 = enero siguiente)

/**
 * @param nacimiento 'AAAA-MM'
 * @returns null si no es válido, o { menorDe14, mayorDe17, menorDe16, salida, mayorDesde }
 *   salida: primer día del mes en que cumple 18 (sale del espacio de adolescentes)
 *   mayorDesde: primer día del mes siguiente (con certeza ya tiene 18)
 */
function analizar(nacimiento, ahora = new Date()) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(nacimiento || ''));
  if (!m) return null;
  const anio = Number(m[1]), mes = Number(m[2]);
  if (mes < 1 || mes > 12 || anio < 1900 || inicioMes(anio, mes) > ahora) return null;
  const salida = inicioMes(anio + 18, mes);
  return {
    menorDe14: ahora < inicioMes(anio + 14, mes + 1),
    menorDe16: ahora < inicioMes(anio + 16, mes + 1),
    mayorDe17: ahora >= salida,
    salida,
    mayorDesde: inicioMes(anio + 18, mes + 1)
  };
}

module.exports = { analizar };
