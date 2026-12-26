// Los ajustes: que cada uno haga lo que dice, que no mueva lo demás y que la dirección los guarde.
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const OC = require("./carga.js"), { leyenda, frase, suceso } = require("./verdades.js"), A = OC.astro, T = OC.tierra, { G } = A;

let n = 23;
const r = () => { n = Math.imul(n, 48271) % 2147483647; return Math.abs(n) / 2147483647; };
const NOMBRES = ["Vadohondo", "Toril", "Puerto Ciego", "Monte Gris", "42"];
const cielo = c => JSON.stringify([c.estrellas.map(e => [e.v, e.m, e.nombre]), c.figuras.map(f => [f.nombre.El, f.estrellas.map(e => e.i)])]);
const tierra = m => JSON.stringify(m.lugares.map(l => [l.nombre, l.x, l.y, l.gente]));
const TOPE = { semilla: "sorani-414", casa: "Vela Alta", clima: "mar", latitud: 45, tierra: 60, pueblos: 60, nombres: ["Puerta del León", "Aguas Hondas", "Nevera@7"], gentes: ["elfos", "", "enanos"], lunas: 6,
  luna: [{ nombre: "Selene", periodo: 30.4375, llena: 1, tamaño: "enorme", tono: "#cfd9e6" }, null, { nombre: "Ñu" }], planetas: 8, planeta: ["Ánima", "", "Coral"], cometa: 12, cola: "Rey", lluvias: 6, figuras: 40, polar: 1, era: 1492, empieza: "invierno",
  meses: [["Martel", 30], ["Pleno Invierno", 1], ["Alturia", 30], ["Ches", 30], ["Tarsa", 30], ["Hierba Verde", 1], ["Mirtul", 30], ["Kytor", 30], ["Flama", 30], ["Solsticio", 1], ["Eleasia", 30], ["Eleinta", 30], ["La Cosecha", 1], ["Marpeno", 30], ["Uctar", 30], ["Fiesta de la Luna", 1], ["Nocal", 30]].map(([nombre, dias]) => ({ nombre, dias })),
  semana: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] };
const NADA = { lunas: 0, planetas: 0, cometa: 0, lluvias: 0, polar: 0, figuras: 12, noches: 60, pueblos: 8, tierra: 10, era: 3, empieza: "otoño" };
const VARIOS = [TOPE, NADA, { lunas: 5, noches: 800, empieza: "verano" }, { clima: "hielo", latitud: 20 }, { clima: "desierto", latitud: 70, tierra: 75, pueblos: 72 }, { lunas: 1, luna: [{ periodo: 3, tamaño: "chica" }], cometa: 500, planetas: 1 }, { lunas: 4, figuras: 40, latitud: 15, empieza: "invierno" },
  { soles: 4, sol: [{ tipo: "roja", tamaño: "enorme" }, null, { tamaño: "chica" }, { tipo: "azul" }], aqui: 6, talla: 10, cinturon: "asteroides", planetas: 8, planeta: [{ nombre: "Coral", aspecto: "magma", tamaño: 7, cinturon: "anillo", lunas: 3, luna: [null, { nombre: "Una: o/dos; tres", aspecto: "congelado", tamaño: "enorme" }], dibujo: 12345 }, null, { cinturon: "asteroides" }], lunas: 1, luna: [{ aspecto: "boscoso" }] },
  { soles: 2, aqui: 1, planetas: 0, cinturon: "anillo", lunas: 0 }];

test("sin ajustes sale el mundo de siempre", () => {
  for (const x of NOMBRES) for (const nada of [undefined, null, {}, { lunas: "", noches: null, nombres: [], luna: [{}], meses: [{ nombre: "Uno", dias: 3 }] }]) {
    assert.deepEqual(OC.ajusta(nada), {}); assert.equal(OC.codigo(nada), ""); assert.equal(OC.mundo(x, nada), OC.mundo(x));
  }
});

test("la dirección guarda todos los ajustes", () => {
  for (const a of [...VARIOS, {}]) for (const texto of ["Toril", "Puerto Ciego, Toril", "Peña & Hijos=2, 100% real", "東京"]) {
    const enlace = OC.enlace(texto, a), vuelta = OC.descifra(`#${enlace}`);
    assert.equal(vuelta.texto, texto); assert.deepEqual(vuelta.ajustes, OC.ajusta(a));
    assert.equal(OC.enlace(vuelta.texto, vuelta.ajustes), enlace);
    assert.deepEqual(OC.descifra(`https://liraol.github.io/otros-cielos/#${enlace}`), vuelta);
    assert.doesNotMatch(enlace, /[\s"<>]/);
  }
  // Las direcciones de antes de que hubiera ajustes siguen valiendo, también con símbolos.
  assert.deepEqual(OC.descifra("#Puerto%20Ciego,%20Toril"), { texto: "Puerto Ciego, Toril", ajustes: {} });
  assert.deepEqual(OC.descifra("#Uno&Dos"), { texto: "Uno&Dos", ajustes: {} });
  assert.deepEqual(OC.descifra("#100%"), { texto: "100%", ajustes: {} });
  assert.deepEqual(OC.descifra("#Toril&lunas=2&otra=9"), { texto: "Toril", ajustes: { lunas: 2 } });
});

test("lo que no vale se corrige o se ignora", () => {
  assert.deepEqual(OC.ajusta({ lunas: 99, noches: "365,4", latitud: -3, clima: "marte", polar: "x", planetas: "dos", inventado: 1, semana: ["Uno"] }), { lunas: 6, noches: 365, latitud: 15 });
  assert.deepEqual(OC.ajusta({ semilla: "  a,  b ", casa: " " }), { semilla: "a b" });
  assert.deepEqual(OC.ajusta({ luna: [{ periodo: "30,4375", tono: "rojo", tamaño: "constructor" }] }), { luna: [{ periodo: 30.438 }] });
  assert.equal(OC.ajusta({ noches: 100, meses: [{ nombre: "Largo", dias: 90 }] }).noches, undefined);
});

test("con otra semilla sale otro mundo, y con la misma, el mismo aunque se llame de otra manera", () => {
  const a = OC.mundo("Toril", { semilla: "sorani-414" }), b = OC.mundo("Faerún", { semilla: "sorani-414" }), c = OC.mundo("Toril"), d = OC.mundo("Toril", { semilla: "sorani-415" });
  assert.equal(cielo(a.casa), cielo(b.casa)); assert.notEqual(cielo(a.casa), cielo(c.casa)); assert.notEqual(cielo(a.casa), cielo(d.casa));
  assert.equal(JSON.stringify(a.lugares.slice(1).map(l => [l.nombre, l.x, l.y])), JSON.stringify(b.lugares.slice(1).map(l => [l.nombre, l.x, l.y])));
  // Un nombre, fijado como semilla, no se mueve al cambiar de nombre.
  for (const x of NOMBRES) { const antes = OC.mundo(x), otro = OC.mundo("Otro Nombre", { semilla: x }); assert.equal(cielo(antes.casa), cielo(otro.casa)); assert.equal(tierra(antes).replace(JSON.stringify(x), ""), tierra(otro).replace('"Otro Nombre"', "")); }
  assert.equal(OC.normaliza(OC.genera("Toril", { semilla: "sorani-414" }).nombre), "toril");
});

test("las semillas nuevas son distintas y respetan lo que dice el nombre", () => {
  const todas = Array.from({ length: 300 }, () => OC.semillaNueva("", r));
  assert.ok(new Set(todas).size > 295); for (const s of todas) assert.match(s, /^[a-z]{4,9}-\d{3}$/);
  for (const [x, tipo] of [["Puerto Ciego", "mar"], ["Valdehielo", "hielo"], ["Bosquemudo", "bosque"]]) for (let i = 0; i < 20; i++) assert.equal(OC.genera(x, { semilla: OC.semillaNueva(x, r) }).pueblo, tipo);
});

test("cambiar las lunas, los planetas o el calendario no mueve ni una estrella", () => {
  for (const x of NOMBRES) {
    const antes = OC.mundo(x);
    for (const a of [{ lunas: 0 }, { lunas: 1 }, { lunas: 6 }, { planetas: 0 }, { planetas: 8 }, { cometa: 0 }, { lluvias: 6 }, { noches: 365 }, { era: 1492 }, { empieza: "invierno" }, { meses: TOPE.meses, semana: TOPE.semana }, { luna: [{ nombre: "Selene", periodo: 28 }], lunas: 1 }, { nombres: ["Vela Alta"], gentes: ["elfos"] }]) {
      const m = OC.mundo(x, a), donde = `${x} ${OC.codigo(a)}`;
      assert.equal(cielo(m.casa), cielo(antes.casa), donde);
      for (const g of m.gentes) assert.equal(cielo(OC.deGente(m, g)), cielo(OC.deGente(antes, antes.gentes[g.i])), `${donde}: gente ${g.i}`);
      assert.deepEqual(m.lugares.map(l => [l.x, l.y, l.gente]), antes.lugares.map(l => [l.x, l.y, l.gente]), donde);
    }
    // Con más lunas, las que ya había siguen siendo las mismas.
    const [mas, menos] = [antes.casa.lunas, OC.genera(x, { lunas: 6 }).lunas]; mas.forEach((l, i) => assert.deepEqual(menos[i], l));
  }
});

test("cada ajuste hace lo que dice", () => {
  const m = OC.mundo("Toril", TOPE), c = m.casa;
  assert.equal(c.nombre, "Vela Alta"); assert.equal(c.nombreMundo, "Toril"); assert.equal(c.propio, false); assert.equal(m.nombre, "Toril");
  assert.equal(OC.genera("Vela Alta, Toril", TOPE), c, "la casa, por su nombre, es la misma");
  assert.equal(c.pueblo, "mar"); assert.ok(Math.abs(c.latitud / G - 45) < 1e-9); assert.equal(c.añoCero, 1492); assert.equal(c.noches, 365);
  assert.equal(c.lunas.length, 6); assert.equal(c.lunas[0].nombre, "Selene"); assert.equal(c.lunas[2].nombre, "Ñu"); assert.equal(c.lunas[0].periodo, 30.438); assert.equal(new Set(c.lunas.map(l => l.nombre)).size, 6);
  assert.ok(OC.luna(c, c.lunas[0], 0, 24, true).llena > 0.999, "la primera noche del año no está llena"); assert.equal(c.lunas[0].tono, "#cfd9e6");
  assert.equal(c.errantes.length, 8); assert.equal(c.errantes[0].nombre, "Ánima"); assert.equal(c.errantes[2].nombre, "Coral"); assert.equal(c.cometa.nombre, "Rey"); assert.equal(c.cometa.periodo, 12); assert.equal(c.lluvias.length, 6);
  assert.ok(c.estrellas.some(e => e.polar)); assert.ok(c.figuras.length > 36, `${c.figuras.length} figuras`);
  assert.ok(m.lugares.length > 48, `${m.lugares.length} pueblos`); for (const x of ["Vela Alta", "Puerta del León", "Aguas Hondas", "Nevera"]) assert.ok(m.lugares.some(l => l.nombre === x), x);
  assert.equal(m.lugares[7].nombre, "Nevera"); assert.equal(m.gentes[0].nombre, "elfos"); assert.equal(m.gentes[2].nombre, "enanos"); assert.equal(c.gente.nombre, "elfos");
  const seco = m.tierra.h.reduce((s, h) => s + (h > 0), 0) / m.tierra.h.length; assert.ok(Math.abs(seco - 0.6) < 0.03, `${seco}`);
  // Los nombres puestos a propósito los usa todo el mundo.
  for (const g of m.gentes) { const d = OC.deGente(m, g); assert.equal(d.lunas[0].nombre, "Selene"); assert.equal(d.errantes[2].nombre, "Coral"); assert.equal(d.cometa.nombre, "Rey"); }
  assert.equal(OC.fecha(c, 0), "1 de Martel"); assert.equal(OC.fecha(c, 30), "día de Pleno Invierno"); assert.equal(OC.fecha(c, 31), "1 de Alturia"); assert.equal(OC.fecha(c, 364), "30 de Nocal"); assert.match(OC.meses(c).map(x => OC.fecha(c, x.desde)).join(), /día de la Cosecha/);
  assert.equal(OC.diaDe(c, OC.semana(c).dias[OC.diaSemana(c, 0, 0)]), "Lunes");
  // El calendario empieza en invierno: la primavera llega cuando ha pasado un cuarto del año.
  const fiestas = OC.fiestas(c, 0).filter(f => f.tipo === "estacion"); assert.deepEqual(fiestas.map(f => f.s.i), [3, 0, 1, 2]); assert.match(fiestas[0].texto, /^Empieza el año\. /); assert.ok(fiestas.slice(1).every(f => !f.texto.includes("Empieza el año")));
  const pobre = OC.mundo("Toril", NADA); assert.deepEqual([pobre.casa.lunas.length, pobre.casa.errantes.length, pobre.casa.cometa, pobre.casa.lluvias.length, pobre.casa.estrellas.some(e => e.polar), pobre.casa.figuras.length], [0, 0, null, 0, false, 12]);
});

test("los pueblos puestos no se mueven al añadir otros", () => {
  const donde = (nombres, x) => { const l = OC.mundo("Toril", { nombres }).lugares.find(y => y.nombre === x); return l && [l.i, l.x, l.y, l.tipo]; }, tres = ["Puerto Blanco", "Mirabar", "Triboar"];
  for (const x of tres) assert.deepEqual(donde(tres, x), donde([...tres, "Yartar", "Luskan"], x), x);
  assert.equal(donde(tres, "Puerto Blanco")[3], "mar"); assert.equal(donde(["Mirabar@4"], "Mirabar")[0], 4);
  // Ponerle a uno el nombre de otro: se cambian los papeles y no se repite ninguno.
  const antes = OC.mundo("Toril").lugares, m = OC.mundo("Toril", { nombres: [`${antes[3].nombre}@5`] });
  assert.equal(m.lugares[5].nombre, antes[3].nombre); assert.equal(m.lugares[3].nombre, antes[5].nombre); assert.equal(new Set(m.lugares.map(l => l.clave)).size, m.lugares.length);
  // Cambiarle el nombre a un pueblo no le cambia el horizonte ni lo que se cuenta de las figuras.
  const [a, b] = [OC.genera(`${antes[5].nombre}, Toril`), OC.genera("Luskan, Toril", { nombres: ["Luskan@5"] })]; assert.equal(a.paleta, b.paleta); assert.deepEqual(OC.horizonte(a), OC.horizonte(b)); assert.deepEqual(a.figuras.map(f => f.explica), b.figuras.map(f => f.explica));
});

test("con cualquier ajuste, el mundo se sostiene y lo que cuenta es verdad", () => {
  for (const [i, a] of VARIOS.entries()) for (const x of NOMBRES.slice(0, i < 2 ? 5 : 2)) {
    const m = OC.mundo(x, a), sitio = m.lugares.at(-1), donde = `${x} ${i}`;
    assert.ok(m.lugares.length >= 5, `${donde}: ${m.lugares.length} pueblos`); assert.equal(new Set(m.lugares.map(l => l.clave)).size, m.lugares.length, donde);
    for (const l of m.lugares.slice(1)) { assert.ok(m.tierra.h[l.celda] > 0, `${donde}: ${l.nombre} en el agua`); assert.ok(m.ruta(0, l.i), `${donde}: no se llega a ${l.nombre}`); }
    for (const c of [m.casa, OC.genera(`${sitio.nombre}, ${x}`, a)]) {
      for (const f of c.figuras) { leyenda(f, c, `${donde}: ${f.nombre.El}`); for (const t of [f.leyenda, f.aviso, f.explica].filter(Boolean)) frase(t, donde); }
      for (const ciclo of [0, 1]) { for (const s of OC.sucesos(c, ciclo)) suceso(s, c, ciclo, `${donde}, ${c.nombre}, año ${ciclo}, noche ${s.noche}: ${s.tipo}`); for (const f of OC.fiestas(c, ciclo)) frase(f.texto, donde); }
      const meses = OC.meses(c); assert.equal(meses[0].desde, 0); assert.equal(meses.at(-1).hasta, c.noches); for (const mes of meses) assert.doesNotMatch(OC.mesEnSvg(c, 0, mes), /NaN|undefined/, donde);
      for (const x of OC.cronica(c, 0).notas) frase(x.texto, donde);
      for (const noche of [0, 33, c.noches - 1]) { const pasos = OC.noche(c, 0, noche); assert.ok(pasos.length >= 4, `${donde}: ${pasos.length}`); for (const p of pasos) { frase(p.texto, donde); assert.ok(Number.isFinite(p.az) && p.alt > 0, `${donde}: ${p.texto}`); } }
      assert.doesNotMatch(OC.carta(c), /NaN|undefined/, donde); assert.match(OC.resumen(c), /^\d+ constelaciones, nombradas por .+\. .+\. .+\.$/);
    }
    assert.doesNotMatch(OC.mapa(m), /NaN|undefined/, donde);
    const l = OC.libro(m); if (l) { for (const c of l.capitulos) for (const t of c.texto) if (typeof t === "string") frase(t, `el libro de ${donde}`); assert.doesNotMatch(OC.encuaderna(l), /undefined|NaN|\[object/, donde); }
  }
});

test("las etiquetas de los ajustes no se cuelan en ninguna hoja", () => {
  const malo = "<img src=x>", a = { casa: malo, nombres: [malo + 2, malo + 3], gentes: Array(7).fill(malo), lunas: 2, luna: [{ nombre: malo }, { nombre: malo + 1 }], planetas: 2, planeta: [malo, { nombre: malo + 1, lunas: 1, luna: [{ nombre: malo + 2 }] }], cola: malo, meses: Array(4).fill({ nombre: malo, dias: 60 }), semana: [malo, malo, malo] };
  const m = OC.mundo("Toril", a), c = m.casa; assert.equal(c.lunas[0].nombre, malo);
  assert.doesNotMatch([OC.mapa(m), OC.carta(c), OC.libroSuelto(OC.libro(m)), ...OC.meses(c).map(x => OC.mesEnSvg(c, 0, x))].join(""), /<img/);
});

// Quien ha guardado un mundo con sus ajustes espera volver a él.
test("los mundos ajustados de siempre no han cambiado", () => {
  const { AJUSTADOS, huellaAjustada } = require("./huellas.js");
  assert.deepEqual(Object.fromEntries(AJUSTADOS.map(x => [x, huellaAjustada(x)])), require("./huellas-ajustes.json"));
});
