// node --test pruebas/
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const OC = require("./carga.js"), A = OC.astro, { G, TAU } = A;

let n = 7;
const r = () => { n = Math.imul(n, 48271) % 2147483647; return Math.abs(n) / 2147483647; };
const NOMBRES = [...new Set(["Vadohondo", "Puerto Ciego", "Ávila", "mi casa", "Peñaluna", "東京", "42", ...Array.from({ length: 220 }, () => OC.sitio(r))])];
const cielos = NOMBRES.map(OC.genera);
const cada = f => { for (const c of cielos) for (const x of c.figuras) f(x, c, `${c.nombre}: ${x.nombre.El}`); };

test("el mismo nombre da el mismo cielo", () => {
  const huella = c => JSON.stringify([c.estrellas.slice(0, 200), c.figuras.map(f => [f.nombre.El, f.leyenda, f.aviso]), c.lunas, c.pueblo]);
  assert.equal(huella(OC.genera("Vadohondo")), huella(OC.genera("Vadohondo")));
  assert.equal(OC.normaliza("  ÁVILA "), "avila");
  assert.notEqual(OC.normaliza("Peña"), OC.normaliza("Pena"));
  assert.notEqual(huella(OC.genera("Vadohondo")), huella(OC.genera("Vadohonda")));
});

// Quien ha guardado un nombre espera encontrar su cielo. Si esta prueba falla, el cambio
// mueve los cielos de todo el mundo: hay que quererlo de verdad y contarlo en el README.
test("los cielos de siempre no han cambiado", () => {
  const { NOMBRES, huella } = require("./huellas.js");
  assert.deepEqual(Object.fromEntries(NOMBRES.map(x => [x, huella(x)])), require("./huellas.json"));
});

test("las figuras se dibujan sin cruces y sin compartir estrellas", () => {
  const lado = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (const c of cielos) {
    assert.ok(c.figuras.length >= 20 && c.figuras.length <= 36, `${c.nombre}: ${c.figuras.length} figuras`);
    const todas = c.figuras.flatMap(f => f.estrellas);
    assert.equal(new Set(todas).size, todas.length, c.nombre);
  }
  cada((f, c, donde) => {
    for (const [a, b] of f.aristas) for (const [p, q] of f.aristas) {
      if (new Set([a, b, p, q]).size < 4) continue;
      const P = f.puntos, cruza = lado(P[a], P[b], P[p]) * lado(P[a], P[b], P[q]) < 0 && lado(P[p], P[q], P[a]) * lado(P[p], P[q], P[b]) < 0;
      assert.ok(!cruza, donde);
    }
  });
});

/** Alturas del centro de una figura, o de una estrella, a lo largo de una vuelta entera del cielo. */
const alturas = (c, v) => Array.from({ length: 720 }, (_, i) => A.altura(A.aplica(A.aHorizonte(i / 720 * TAU, c.latitud), v)) / G);

test("lo que cuentan las leyendas pasa de verdad", () => {
  const vistos = {};
  cada((f, c, donde) => {
    vistos[f.hecho] = (vistos[f.hecho] ?? 0) + 1;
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
  });
  for (const hecho of Object.keys(OC.EXPLICA)) assert.ok(vistos[hecho] > 0, `no ha salido ninguna de «${hecho}»`);
});

test("las frases están bien construidas", () => {
  cada((f, c, donde) => {
    for (const t of [f.leyenda, f.aviso, f.explica].filter(Boolean)) {
      assert.match(t, /^[A-ZÁÉÍÓÚÑ«].*[.»]$/, `${donde}: ${t}`);
      assert.doesNotMatch(t, /undefined|null|NaN|\[object|  | de el (?!Pueblo)| a el |\.\.| ,|\{|\}/, `${donde}: ${t}`);
    }
  });
  for (const c of cielos) {
    assert.equal(new Set(c.figuras.map(f => f.corto.nombre)).size, c.figuras.length, `${c.nombre}: nombres repetidos`);
    const nombres = c.estrellas.filter(e => e.nombre).map(e => e.nombre);
    assert.equal(new Set(nombres).size, nombres.length, c.nombre);
    assert.match(OC.resumen(c), /^\d+ constelaciones, nombradas por .+\. .+\. .+\.$/);
  }
});

test("la carta y la pantalla enseñan el mismo cielo, no su reflejo", () => {
  const c = cielos[0], en = OC.lugarEnCarta(c.latitud), giro = (a, b, d) => Math.sign((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]));
  for (const f of c.figuras) {
    const [a, b, d] = f.estrellas.map(e => e.v), h = A.aHorizonte(A.ra(f.centro), c.latitud), w = A.aplica(h, f.centro);
    const m = A.porMatriz(A.mirada(A.acimut(w), A.altura(w)), h), pantalla = v => { const [x, y] = A.proyecta(A.aplica(m, v)); return [x, -y]; };
    const enPantalla = giro(pantalla(a), pantalla(b), pantalla(d)), P = f.puntos.map(([x, y]) => [x, -y]);
    assert.equal(giro(en(a), en(b), en(d)), enPantalla, f.nombre.El);
    assert.equal(giro(P[0], P[1], P[2]), enPantalla, f.nombre.El);
  }
});

test("un nombre con etiquetas no se cuela en la carta", () => {
  const svg = OC.carta(OC.genera('<img src=x onerror="alert(1)">'));
  assert.ok(!svg.includes("<img"));
  assert.ok(svg.includes("&lt;img"));
});

test("el nombre deja adivinar el lugar", () => {
  for (const [nombre, pueblo] of [["Puerto Ciego", "mar"], ["Valdehielo", "hielo"], ["Bosquemudo", "bosque"], ["Montelargo", "montaña"], ["Valdearena", "desierto"], ["Campolobo", "llano"]]) assert.equal(OC.pueblo(OC.normaliza(nombre)), pueblo);
});
