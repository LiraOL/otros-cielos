// Carga los scripts del cielo en Node, sin navegador.
"use strict";
for (const f of ["azar", "astro", "lengua", "ajustes", "formas", "leyendas", "errantes", "tierra", "mundo", "cielo", "horizonte", "carta", "mapa", "almanaque", "libro", "encuaderna", "sonido", "noche"]) require(`../src/${f}.js`);
module.exports = globalThis.OC;
