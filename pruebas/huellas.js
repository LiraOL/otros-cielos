// Escribe huellas.json, huellas-mundo.json y huellas-ajustes.json con lo que hay ahora. Solo se usa si se quiere cambiar a propósito.
"use strict";
const OC = require("./carga.js"), { createHash } = require("node:crypto");
const corta = datos => createHash("sha256").update(JSON.stringify(datos)).digest("hex").slice(0, 12);
exports.NOMBRES = ["Vadohondo", "Puerto Ciego", "Monte Gris"];
/** Un cielo: estrellas, figuras y lunas. */
exports.huella = (nombre, ajustes) => {
  const c = OC.genera(nombre, ajustes), v = c.estrellas.slice(0, 60).map(e => [...e.v.map(x => Math.round(x * 1e5)), Math.round(e.m * 100)]);
  return corta([v, c.figuras.map(f => [f.nombre.El, f.estrellas.map(e => e.i), f.aristas]), c.lunas.map(l => l.nombre)]);
};
/** Un mundo: sitios, gentes, lo que ve cada una y lo que se mueve por encima. */
exports.huellaMundo = (nombre, ajustes) => {
  const m = OC.mundo(nombre, ajustes), c = m.casa;
  return corta([
    m.lugares.map(l => [l.nombre, l.x, l.y, l.tipo, l.gente]), m.gentes.map(g => [g.nombre, g.capital, OC.deGente(m, g).figuras.map(f => [f.nombre.El, f.estrellas.map(e => e.i)])]),
    c.añoCero, c.errantes.map(e => [e.nombre, Math.round(e.periodo * 1e4)]), c.cometa && [c.cometa.nombre, Math.round(c.cometa.periodo * 1e3)]
  ]);
};
/** Un mundo con sus ajustes, tal como lo guarda la dirección de la página. */
exports.AJUSTADOS = [
  "Toril&semilla=sorani-414", "Vadohondo&lunas=3&noches=365",
  "Toril&semilla=sorani-414&casa=Vela%20Alta&clima=mar&latitud=45&tierra=60&pueblos=50&nombres=Puerta%20del%20León,Nevera%407&gentes=elfos,,enanos&lunas=2&luna=Selene:30.438:1:grande:cfd9e6,:12&planetas=5&planeta=Ánima&cometa=0&lluvias=4&figuras=36&polar=1&era=1492&empieza=invierno&meses=Martel:90,Ches:90,Kytor:90,Marpeno:95"
];
exports.huellaAjustada = enlace => {
  const { texto, ajustes } = OC.descifra(enlace), m = OC.mundo(texto, ajustes), c = m.casa;
  return [exports.huella(texto, ajustes), exports.huellaMundo(texto, ajustes), corta([c.latitud, c.noches, c.desde].map(x => Math.round(x * 1e6)).concat(c.lunas.map(l => [l.periodo, l.fase, l.radio].map(x => Math.round(x * 1e6)))))].join(" ");
};
if (require.main === module) {
  const guarda = (archivo, f, de = exports.NOMBRES) => require("node:fs").writeFileSync(`${__dirname}/${archivo}`, JSON.stringify(Object.fromEntries(de.map(n => [n, f(n)])), null, 2) + "\n");
  guarda("huellas.json", exports.huella); guarda("huellas-mundo.json", exports.huellaMundo); guarda("huellas-ajustes.json", exports.huellaAjustada, exports.AJUSTADOS);
}
