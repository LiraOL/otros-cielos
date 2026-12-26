// Carga los scripts del cielo en Node, sin navegador.
"use strict";
for (const f of ["azar", "astro", "lengua", "formas", "leyendas", "cielo", "carta"]) require(`../src/${f}.js`);
module.exports = globalThis.OC;
