// El sistema solar: que lo que se decide se cumpla, que no mueva lo demás y que los dibujos salgan.
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const OC = require("./carga.js"), A = OC.astro, { G } = A;

const NOMBRES = ["Vadohondo", "Toril", "Puerto Ciego", "Monte Gris", "42", "Hondonada"];
const fijo = c => JSON.stringify([c.estrellas.map(e => [e.v, e.m, e.nombre]), c.figuras.map(f => [f.nombre.El, f.leyenda]), c.cometa, c.lluvias, c.noches, c.añoCero]);
const planeta = e => [e.nombre, e.aspecto, e.tamaño, e.cinturon, e.semilla, e.radio, e.fase, e.lunas.map(l => [l.nombre, l.aspecto, l.tamaño, l.semilla])];

test("un mundo sin ajustes tiene un sol amarillo y ningún cinturón propio", () => {
  for (const x of NOMBRES) {
    const c = OC.genera(x); assert.equal(c.soles.length, 1); assert.equal(c.soles[0].tipo, "amarilla"); assert.equal(c.nuestro.cinturon, "no"); assert.equal(OC.deSoles(c), "");
    assert.equal(c.nuestro.puesto, c.errantes.filter(e => e.radio < 1).length + 1);
    for (const e of c.errantes) { assert.ok(OC.ASPECTOS[e.aspecto], e.aspecto); assert.ok(e.tamaño >= 1 && e.tamaño <= 10); assert.ok(e.lunas.length <= 6); assert.equal(new Set(e.lunas.map(l => l.nombre)).size, e.lunas.length); for (const l of e.lunas) assert.ok(OC.DE_LUNA.includes(l.aspecto)); assert.match(OC.deCerca(e), /^Es un mundo .+, de tamaño \d+(, con .+)?\.( Más allá .+\.)?$/); }
  }
});

test("los soles no se chocan nunca", () => {
  const tallas = ["chica", "mediana", "grande", "enorme"];
  for (const [i, x] of NOMBRES.entries()) for (let n = 2; n <= 4; n++) for (let v = 0; v < 4; v++) {
    const c = OC.genera(x, { soles: n, sol: Array.from({ length: n }, (_, k) => ({ tamaño: tallas[(k * (v + 1) + i) % 4], tipo: Object.keys(OC.ESTRELLA)[(k + v) % 5] })) }); assert.equal(c.soles.length, n);
    for (let t = 0; t < 400; t++) {
      const s = OC.bailan(c, t * 0.0137); for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const d = Math.hypot(s[a].x - s[b].x, s[a].y - s[b].y, s[a].z - s[b].z); assert.ok(d > s[a].radio + s[b].radio, `${x}: ${n} soles, ${d / G}°`); }
      if (!(t % 40)) for (const o of OC.dondeSoles(c, t * 0.0137)) assert.ok(A.angulo(o.v, A.ecliptica(A.sol(t * 0.0137 + c.desde))) < 22 * G, "un sol se ha ido demasiado lejos");
    }
  }
});

test("diseñar el sistema no mueve ni una estrella", () => {
  for (const x of NOMBRES) {
    const antes = OC.genera(x), n = antes.errantes.length;
    for (const a of [{ soles: 3, sol: [{ tipo: "roja" }] }, { cinturon: "anillo", talla: 9 }, { aqui: 1 }, { aqui: 5 }, { planetas: 7, aqui: 4 }, { planeta: [{ aspecto: "magma", tamaño: 3, cinturon: "asteroides", lunas: 6 }] }]) assert.ok(fijo(OC.genera(x, a)) === fijo(antes), `${x} ${OC.codigo(a)}`);
    // Lo que se dice de un planeta solo le cambia a él.
    const c = OC.genera(x, { planeta: [{ aspecto: "magma", lunas: 2, cinturon: "anillo" }] }); c.errantes.slice(1).forEach((e, i) => assert.deepEqual(planeta(e), planeta(antes.errantes[i + 1])));
    // Uno más por fuera deja a los demás como estaban.
    const mas = OC.genera(x, { planetas: n + 1, aqui: antes.nuestro.puesto }); assert.equal(mas.errantes.length, n + 1); antes.errantes.forEach((e, i) => assert.deepEqual(planeta(mas.errantes[i]), planeta(e)));
  }
});

test("el nuestro queda en el puesto que se diga, y los planetas en orden", () => {
  for (const [n, x] of NOMBRES.entries()) for (let total = n % 3; total <= 8; total += 3) for (let aqui = 1; aqui <= 9; aqui += 2) {
    const c = OC.genera(x, { planetas: total, aqui }), puesto = Math.min(aqui, total + 1), l = OC.planetas(c);
    assert.equal(c.errantes.length, total); assert.equal(c.nuestro.puesto, puesto); assert.equal(l.indexOf(c.nuestro), puesto - 1);
    for (let i = 1; i < l.length; i++) assert.ok(l[i].radio > l[i - 1].radio * 1.05, `${x}, ${total} planetas, el ${aqui}: ${l.map(p => p.radio.toFixed(2))}`);
    for (const e of c.errantes) { const q = OC.errante(e, 0.3); assert.ok(Number.isFinite(q.m) && q.d > 0 && q.llena >= 0 && q.llena <= 1); }
  }
});

test("lo que se pide de cada planeta y de cada luna, se cumple", () => {
  const pide = { soles: 2, sol: [{ tipo: "roja", tamaño: "grande" }, { tipo: "azul", tamaño: "chica" }], aqui: 2, planetas: 3, talla: 8, cinturon: "anillo", lunas: 1, luna: [{ aspecto: "maritimo" }], planeta: [{ nombre: "Coral", aspecto: "magma", tamaño: 7, cinturon: "asteroides", lunas: 2, luna: [{ nombre: "Una", aspecto: "congelado", tamaño: "enorme" }, { aspecto: "boscoso" }], dibujo: 77 }, null, { tamaño: 1, lunas: 0 }] };
  const c = OC.descifra(OC.enlace("Toril", pide)), m = OC.mundo("Toril", c.ajustes), [uno, , tres] = m.casa.errantes;
  assert.deepEqual([uno.nombre, uno.aspecto, uno.tamaño, uno.cinturon, uno.semilla, uno.lunas.length], ["Coral", "magma", 7, "asteroides", 77, 2]); assert.deepEqual(uno.lunas.map(l => l.aspecto), ["congelado", "boscoso"]); assert.equal(uno.lunas[0].nombre, "Una"); assert.equal(uno.lunas[0].tamaño, "enorme");
  assert.equal(tres.tamaño, 1); assert.equal(tres.lunas.length, 0); assert.equal(m.casa.nuestro.tamaño, 8); assert.equal(m.casa.nuestro.cinturon, "anillo"); assert.equal(m.casa.lunas[0].aspecto, "maritimo"); assert.ok(m.casa.rocas.some(r => r.tras === 0));
  assert.equal(OC.deSoles(m.casa), "Dos soles: rojo grande y azul pequeño."); assert.equal(OC.deSoles(OC.genera("Toril", { sol: [{ tipo: "naranja" }] })), "Un sol naranja."); assert.equal(OC.deSoles(OC.genera("Toril", { soles: 2, sol: Array(2).fill({ tipo: "azul", tamaño: "grande" }) })), "Dos soles azules grandes.");
  // Con más de un sol se dice en plural, y ninguna luna los tapa a todos.
  const pasos = OC.noche(m.casa, 0, 10); assert.match(pasos[0].texto, /Los soles se han puesto/); assert.match(pasos.at(-1).texto, /los soles saldrán/);
  for (let a = 0; a < 6; a++) for (const f of OC.fiestas(m.casa, a)) assert.doesNotMatch(`${f.nombre} ${f.texto}`, /mediodía|\bel sol\b/, f.texto);
});

test("los aspectos del mundo donde se vive se ven en el mapa", () => {
  for (const [k, a] of Object.entries(OC.DE_AQUI)) for (const x of NOMBRES.slice(0, 3)) assert.equal(OC.aspectoDeAqui(OC.mundo(x, a)), k, x);
});

test("las direcciones de antes, con los planetas por su nombre, siguen valiendo", () => {
  const { ajustes: a } = OC.descifra("#Toril&semilla=sorani-414&planetas=4&planeta=Anima,,Coral&lunas=1&luna=Selene:30.4:12:enorme:cfd9e6"), c = OC.genera("Toril", a);
  assert.deepEqual(c.errantes.map(e => e.nombre).filter((_, i) => i !== 1 && i < 3), ["Anima", "Coral"]); assert.equal(c.lunas[0].tono, "#cfd9e6"); assert.equal(c.lunas[0].aspecto, undefined);
  assert.equal(OC.codigo(a), "&semilla=sorani-414&lunas=1&luna=Selene:30.4:12:enorme:cfd9e6&planetas=4&planeta=Anima,,Coral");
  assert.deepEqual(OC.ajusta({ planeta: [{ aspecto: "queso", tamaño: 99, cinturon: "sí", lunas: -3 }], sol: [{ tipo: "verde" }], soles: 40, cinturon: "no" }), { soles: 4, planeta: [{ tamaño: 10, lunas: 0 }] });
});

test("cada aspecto se dibuja, distinto y sin agujeros", () => {
  const L = 48, vistos = new Set();
  for (const aspecto of Object.keys(OC.ASPECTOS)) for (const semilla of [1, 999999999]) {
    const { dia, noche } = OC.pintaBola({ aspecto, semilla, inclina: 0.3 }, L), medio = (L * L / 2 + L / 2) * 4;
    assert.equal(dia[medio + 3], 255); assert.equal(dia[3], 0, "la esquina tiene que ser transparente"); assert.equal(!!noche, aspecto === "magma");
    let luz = 0; for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) if (Math.hypot(i + 0.5 - L / 2, j + 0.5 - L / 2) < L / 2 - 2) { const k = (j * L + i) * 4; assert.equal(dia[k + 3], 255); luz += dia[k] + dia[k + 1] + dia[k + 2]; }
    assert.ok(luz / (L * L) > 40, `${aspecto} sale negro`); vistos.add(dia.join());
  }
  assert.equal(vistos.size, 18);
});
