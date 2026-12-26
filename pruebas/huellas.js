// Escribe huellas.json y huellas-mundo.json con lo que hay ahora. Solo se usa si se quiere cambiar a propósito.
"use strict";
const OC = require("./carga.js"), { createHash } = require("node:crypto");
const corta = datos => createHash("sha256").update(JSON.stringify(datos)).digest("hex").slice(0, 12);
exports.NOMBRES = ["Vadohondo", "Puerto Ciego", "Monte Gris"];
/** Un cielo: estrellas, figuras y lunas. */
exports.huella = nombre => {
  const c = OC.genera(nombre), v = c.estrellas.slice(0, 60).map(e => [...e.v.map(x => Math.round(x * 1e5)), Math.round(e.m * 100)]);
  return corta([v, c.figuras.map(f => [f.nombre.El, f.estrellas.map(e => e.i), f.aristas]), c.lunas.map(l => l.nombre)]);
};
/** Un mundo: sitios, gentes, lo que ve cada una y lo que se mueve por encima. */
exports.huellaMundo = nombre => {
  const m = OC.mundo(nombre), c = m.casa;
  return corta([
    m.lugares.map(l => [l.nombre, l.x, l.y, l.tipo, l.gente]), m.gentes.map(g => [g.nombre, g.capital, OC.deGente(m, g).figuras.map(f => [f.nombre.El, f.estrellas.map(e => e.i)])]),
    c.añoCero, c.errantes.map(e => [e.nombre, Math.round(e.periodo * 1e4)]), [c.cometa.nombre, Math.round(c.cometa.periodo * 1e3)]
  ]);
};
if (require.main === module) {
  const guarda = (archivo, f) => require("node:fs").writeFileSync(`${__dirname}/${archivo}`, JSON.stringify(Object.fromEntries(exports.NOMBRES.map(n => [n, f(n)])), null, 2) + "\n");
  guarda("huellas.json", exports.huella); guarda("huellas-mundo.json", exports.huellaMundo);
}
