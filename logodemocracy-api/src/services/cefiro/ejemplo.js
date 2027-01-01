/* Céfiro · Un ejemplo terminado, para ver cómo queda una investigación antes de hacer la propia. No tiene privilegios: es una más.
   Cada pieza resume con palabras propias lo que dice su fuente, revisada el 1 de enero de 2027. Lo escribió el equipo, no una persona usuaria. */
'use strict';
const p = (sentido, clase, titulo, medio, fecha, url, paises = ['CL', 'AR'], anio = false) => ({ id: 'ej-' + url.length + sentido, sentido, clase, titulo, medio, fecha, anio, url, cita: '', porque: clase === 'prensa' ? 'Es una noticia: cuenta lo que pasó según ese medio.' : 'Es un estudio de una universidad.', paises });
module.exports = {
  paises: ['CL', 'AR'], causa: 'territorio', titulo: 'La guerra que Chile y Argentina no tuvieron',
  piezas: [
    p('trae', 'estudio', 'En 1977 un fallo dejó en el lado chileno las islas Picton, Nueva y Lennox, y abrió un nuevo debate', 'Revista de Ciencia Política, Universidad Católica de Chile', '1985-01-01', 'https://ojs.uc.cl/index.php/rcp/article/download/6670/6222/12068', ['CL', 'AR'], true),
    p('trae', 'prensa', 'Un mediador contó que Argentina veía como motivo de guerra que Chile fuera a la Corte Internacional', 'Infobae', '2014-11-21', 'https://www.infobae.com/2014/11/21/1610260-un-mediador-revelo-el-factor-que-impidio-una-guerra-chile-y-argentina-el-canal-beagle/'),
    p('frena', 'prensa', 'La mediación del Papa, lanzada el 22 de diciembre de 1978, frenó una invasión', 'Los Andes', '2014-11-30', 'https://www.losandes.com.ar/a-30-anos-de-un-acuerdo-que-sepulto-los-tambores-de-la-guerra/'),
    p('frena', 'prensa', 'En 1984 la mayoría de los argentinos apoyó el tratado en una consulta popular', 'La Nación', '2024-11-29', 'https://www.lanacion.com.ar/opinion/la-importancia-de-un-abrazo-nid29112024/', ['AR', 'CL']),
    p('frena', 'estudio', 'Una investigación concluye que la mediación previno la guerra en 1978 y permitió el acuerdo de 1984', 'Universidad Torcuato Di Tella', '2021-02-01', 'https://repositorio.utdt.edu/bitstreams/319cebb0-1bfd-4162-ac79-d114633e7428/download')
  ],
  respuestas: { trae: 'Un reclamo por tres islas y el mar que las rodea, y dos gobiernos que no aceptaban el mismo juez.', costo: 'Todavía no lo sé. Las piezas no lo dicen.', frena: 'Que alguien en quien los dos confiaban ofreciera mediar, y que después la gente pudiera opinar.', paz: 'Tener acordado, antes de la próxima disputa, a quién se le va a pedir que medie.' },
  idea: 'Hubo un reclamo de verdad y estuvo a punto de costar una guerra. No la evitó que uno ganara, sino que los dos aceptaran a un tercero y se dieran tiempo. ¿A quién le pediríamos hoy que medie, antes de necesitarlo?'
};
