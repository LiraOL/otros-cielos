// Escribe huellas.json con los cielos de ahora. Solo se usa si se quieren cambiar a propósito.
"use strict";
const OC = require("./carga.js"), { createHash } = require("node:crypto");
exports.NOMBRES = ["Vadohondo", "Puerto Ciego", "Monte Gris"];
exports.huella = nombre => {
  const c = OC.genera(nombre), v = c.estrellas.slice(0, 60).map(e => [...e.v.map(x => Math.round(x * 1e5)), Math.round(e.m * 100)]);
  const datos = [v, c.figuras.map(f => [f.nombre.El, f.estrellas.map(e => e.i), f.aristas]), c.lunas.map(l => l.nombre)];
  return createHash("sha256").update(JSON.stringify(datos)).digest("hex").slice(0, 12);
};
if (require.main === module) require("node:fs").writeFileSync(`${__dirname}/huellas.json`, JSON.stringify(Object.fromEntries(exports.NOMBRES.map(n => [n, exports.huella(n)])), null, 2) + "\n");
