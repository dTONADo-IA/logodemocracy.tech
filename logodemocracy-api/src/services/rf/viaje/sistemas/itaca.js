// Gobernar Ítaca: primer sistema vivo. Valores iniciales, sin calibrar y sin pantalla todavía.
// Por debajo es una alegoría de gobernarse a uno mismo. El juego no lo dice nunca.
'use strict';
module.exports = {
  id: 'itaca', titulo: 'Gobernar Ítaca', turnos: 12,
  cosas: [
    { id: 'agua', t: 'Agua', inicio: 55, gasta: 6 }, { id: 'alimento', t: 'Alimento', inicio: 55, gasta: 6 }, { id: 'energia', t: 'Energía', inicio: 55, gasta: 5 },
    { id: 'confianza', t: 'Confianza', inicio: 50, gasta: 3 }, { id: 'trabajo', t: 'Trabajo', inicio: 50, gasta: 2 }],
  // Lo que pasa sin que nadie lo decida.
  lazos: [
    { de: 'energia', bajo: 30, a: 'agua', suma: -8, demora: 1 }, { de: 'agua', bajo: 30, a: 'alimento', suma: -8, demora: 1 }, { de: 'alimento', bajo: 30, a: 'confianza', suma: -10 },
    { de: 'confianza', bajo: 30, a: 'trabajo', suma: -10 }, { de: 'trabajo', bajo: 25, a: 'energia', suma: -8, demora: 1 },
    { de: 'confianza', sobre: 55, a: 'trabajo', suma: 6 }, { de: 'trabajo', sobre: 55, a: 'energia', suma: 5 }, { de: 'trabajo', sobre: 75, a: 'confianza', suma: -8, demora: 1 }],
  decisiones: [
    { id: 'pozo', t: 'Abrir otro pozo', busca: 'agua', efectos: [{ a: 'agua', suma: 32 }, { a: 'energia', suma: -8 }] },
    { id: 'siembra', t: 'Sembrar más', busca: 'alimento', efectos: [{ a: 'alimento', suma: 34, demora: 1 }, { a: 'agua', suma: -10 }] },
    { id: 'telar', t: 'Reforzar el telar', busca: 'energia', efectos: [{ a: 'energia', suma: 32 }, { a: 'trabajo', suma: -6 }] },
    { id: 'plaza', t: 'Abrir la plaza una tarde', busca: 'confianza', efectos: [{ a: 'confianza', suma: 24 }, { a: 'alimento', suma: -6 }] },
    { id: 'turnos', t: 'Doblar los turnos', busca: 'trabajo', efectos: [{ a: 'trabajo', suma: 26 }, { a: 'confianza', suma: -14, demora: 1 }] }]
};
