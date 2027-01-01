// Comprueba los viajes del Rey Filósofo y los copia al navegador.   node scripts/viajes.js
// El original está en logodemocracy-api/src/services/rf/viaje; assets/ y public/ son copias idénticas.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), O = path.join(R, 'logodemocracy-api/src/services/rf/viaje');
const C = require(path.join(O, 'todo'));
const faltas = C.lista().flatMap(C.validar);
const fotos = C.lista().flatMap(v => v.capitulos.map(c => c.img[0])).filter(f => !fs.existsSync(path.join(R, 'assets/images/viaje', f + '.webp')));
if (fotos.length) faltas.push('faltan imágenes en assets/images/viaje: ' + [...new Set(fotos)].join(', '));
if (faltas.length) { console.log('✗ ' + faltas.join('\n✗ ')); process.exit(1); }
const archivos = ['contenido.js', 'motor.js', 'lectura.js'].concat(...['habilidades', 'viajes'].map(d => fs.readdirSync(path.join(O, d)).map(f => d + '/' + f)));
archivos.forEach(f => ['assets', 'public/assets'].forEach(d => { const a = path.join(R, d, 'js/viaje', f); fs.mkdirSync(path.dirname(a), { recursive: true }); fs.copyFileSync(path.join(O, f), a); }));
C.lista().forEach(v => console.log(`✓ «${v.titulo}»: ${v.P.length} problemas${v.vuelven.length ? ' y ' + v.vuelven.length + ' trampas que pueden volver' : ''}`));
