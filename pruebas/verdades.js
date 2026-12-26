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
  if (!f.hechos.siempre) assert.ok(Math.abs(A.altura(A.aplica(A.aHorizonte(A.tiempoSideral(OC.mejorNoche(f, c), 24, c.desde), c.latitud), f.centro)) / G - max) < 0.5, donde);
};

/** Una frase entera: empieza y acaba como toca y no se le ven las costuras. */
exports.frase = (t, donde) => {
  assert.match(t, /^[A-ZÁÉÍÓÚÑ«—¿¡].*[.»?!…:]$/, `${donde}: ${t}`);
  assert.doesNotMatch(t, /undefined|null|NaN|\[object|  | de el (?!Pueblo)|(?<![A-Za-zÁ-ú])a el |\.\.| ,|\{|\}/, `${donde}: ${t}`);
};

/** A qué altura está algo en ese momento, en grados. */
const alto = exports.alto = (c, v, t, h) => A.altura(A.aplica(A.aHorizonte(A.tiempoSideral(t - Math.floor(t), h, c.desde), c.latitud), v)) / G;

/** Que un suceso del almanaque pasa esa noche, a esa hora, y se ve desde allí. */
exports.suceso = (s, c, ciclo, donde) => {
  const luna = (l, h = s.hora, t = s.t) => OC.luna(c, l, t, h, true);
  assert.ok(s.noche >= 0 && s.noche < c.noches && s.hora >= 19 && s.hora <= 29, donde);
  switch (s.tipo) {
    case "eclipse": { const u = luna(s.luna), q = OC.sombra(s.luna, u); assert.ok(u.llena > 0.97, donde); assert.ok(s.entero ? q.cuanto > 0.85 : q.cuanto > 0, `${donde}: ${q.cuanto}`); assert.ok(alto(c, u.v, s.t, s.hora) > 0, donde); break; }
    case "sol": { const t = ciclo + (s.noche + (s.cuando - 24) / 24) / c.noches, u = luna(s.luna, s.cuando, t); assert.ok(A.angulo(u.v, u.sol) < s.luna.radio + 0.3 * G, `${donde}: ${A.angulo(u.v, u.sol) / G}°`); assert.ok(alto(c, u.sol, s.t, s.cuando) > 0, `${donde}: de noche`); break; }
    case "juntas": { const p = luna(s.a), q = luna(s.b); assert.ok(Math.abs(A.angulo(p.v, q.v) - s.d) < 0.3 * G, donde); assert.ok(alto(c, p.v, s.t, s.hora) > 5, donde); break; }
    case "llenas": for (const l of c.lunas) assert.ok(luna(l).llena > 0.85, donde); break;
    case "oscura": for (const l of c.lunas) assert.ok(luna(l).llena < 0.35, donde); break;
    case "lluvia": assert.ok(alto(c, s.lluvia.origen, s.t, s.hora) > 5, donde); assert.ok(OC.cae(s.lluvia, c.noches, s.t - ciclo) > 0.8 * s.lluvia.fuerza, donde); break;
    case "cometa": { const q = OC.cometa(c.cometa, s.t); assert.ok(q && q.m < 4.5, donde); assert.ok(alto(c, q.v, s.t, s.hora) > 5, donde); break; }
    case "encuentro": { const p = OC.errante(s.a, s.t), q = OC.errante(s.b, s.t); assert.ok(A.angulo(p.v, q.v) < 3.4 * G, donde); assert.ok(alto(c, p.v, s.t, s.hora) > 5, donde); break; }
    case "vuelve": { const va = d => A.giro(OC.errante(s.a, s.t + (d + 1) / c.noches).lon - OC.errante(s.a, s.t + d / c.noches).lon); assert.ok(va(-5) > 0 && va(4) < 0, donde); break; }
  }
};
