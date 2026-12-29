/* Actualiza la copia de los mayores proveedores del Estado (Presupuesto Abierto, Dirección de Presupuestos).
     node tools/clio/proveedores.js
   Sirve para reconocer el nombre de una empresa. Guarda RUT, nombre y total del año, sin personas naturales. Conviene repetirlo cada dos o tres meses. */
'use strict';
const fs = require('fs'), path = require('path'), D = require('../../logodemocracy-api/src/services/clio/dinero');
const DESTINO = path.join(__dirname, '../../logodemocracy-api/src/services/clio/data/proveedores.json');
(async () => {
  const hoy = new Date(), anio = hoy.getUTCMonth() < 3 ? hoy.getUTCFullYear() - 1 : hoy.getUTCFullYear(), u = D._direccion({ por: ['beneficiario'], donde: { periodo: anio, proveedor: true, intraestado: false }, n: D.TOPE });
  for (let k = 1; k <= 3; k++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(150000) }); if (!r.ok) throw new Error('HTTP ' + r.status); const l = D._resumir(await r.json()); if (l.length < 1000) throw new Error('llegaron solo ' + l.length);
      fs.writeFileSync(DESTINO, JSON.stringify({ anio, copiado: hoy.toISOString().slice(0, 10), fuente: 'Dirección de Presupuestos, Presupuesto Abierto (CC BY-SA 4.0), https://presupuestoabierto.gob.cl', l }) + '\n'); console.log(l.length + ' proveedores del Estado, año ' + anio); return;
    } catch (e) { if (k === 3) { console.error('No se pudo: ' + e.message); process.exit(1); } await new Promise(r => setTimeout(r, 4000)); }
  }
})();
