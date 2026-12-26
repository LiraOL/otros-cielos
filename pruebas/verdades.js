// Comprueba que lo que cuenta una leyenda pasa de verdad en su cielo, mirándolo cada dos minutos.
"use strict";
const assert = require("node:assert/strict"), OC = require("./carga.js"), A = OC.astro, { G, TAU } = A;

const alturas = (c, v) => Array.from({ length: 720 }, (_, i) => A.altura(A.aplica(A.aHorizonte(i / 720 * TAU, c.latitud), v)) / G);
exports.alturas = alturas;

exports.leyenda = (f, c, donde) => {
  const h = alturas(c, f.centro), o = f.otra == null ? null : alturas(c, c.figuras[f.otra].centro), max = Math.max(...h);
  const salida = x => x.findIndex((a, i) => a <= 0 && x[(i + 1) % 720] > 0);
  switch (f.hecho) {
    case "nunca": assert.ok(!h.some((a, i) => a > 0 && o[i] > 0), donde); break;
    case "siempre": for (const e of f.estrellas) assert.ok(Math.min(...alturas(c, e.v)) > 0, donde); break;
    case "sigue": { const t = ((salida(h) - salida(o) + 720) % 720) / 30; assert.ok(t > 0.6 && t < 3.2, `${donde}: ${t} h`); break; }
    case "baja": assert.ok(max > 0 && max < 28, donde); break;
    case "cenit": assert.ok(max > 82, donde); break;
    case "polar": assert.ok(f.estrellas.some(e => A.dec(e.v) > 89 * G), donde); break;
    case "brilla": assert.ok(c.estrellas.every(e => e.m >= f.clara.m || Math.max(...alturas(c, e.v)) < 8), donde); break;
    case "debil": assert.ok(f.estrellas.every(e => e.m > 3), donde); break;
    case "vecina": assert.ok(A.angulo(f.centro, c.figuras[f.otra].centro) < 25 * G, donde); break;
    case "sola": assert.ok(c.figuras.every(x => x === f || A.angulo(f.centro, x.centro) > 30 * G), donde); break;
  }
  // La mejor noche la pone en lo más alto a medianoche.
  if (!f.hechos.siempre) assert.ok(Math.abs(A.altura(A.aplica(A.aHorizonte(A.tiempoSideral(OC.mejorNoche(f), 24), c.latitud), f.centro)) / G - max) < 0.5, donde);
};

/** Una frase entera: empieza y acaba como toca y no se le ven las costuras. */
exports.frase = (t, donde) => {
  assert.match(t, /^[A-ZÁÉÍÓÚÑ«—¿¡].*[.»?!…:]$/, `${donde}: ${t}`);
  assert.doesNotMatch(t, /undefined|null|NaN|\[object|  | de el (?!Pueblo)|(?<![A-Za-zÁ-ú])a el |\.\.| ,|\{|\}/, `${donde}: ${t}`);
};
