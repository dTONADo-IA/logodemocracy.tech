// Gemini se puede apagar sin borrar su clave: IA_SIN_GEMINI=1. Atienden los demás proveedores.
'use strict';
module.exports = () => !!process.env.GEMINI_API_KEY && process.env.IA_SIN_GEMINI !== '1';
