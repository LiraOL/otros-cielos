// Los mundos: la tierra, las gentes, los errantes, el almanaque, la noche contada y el libro.
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const OC = require("./carga.js"), { leyenda, frase } = require("./verdades.js"), A = OC.astro, T = OC.tierra, { G, TAU } = A;

let n = 11;
const r = () => { n = Math.imul(n, 48271) % 2147483647; return Math.abs(n) / 2147483647; };
const NOMBRES = [...new Set(["Vadohondo", "Puerto Ciego", "Monte Gris", "Ávila", "東京", "42", "Valdearena", "Valdehielo", ...Array.from({ length: 24 }, () => OC.sitio(r))])];
const mundos = NOMBRES.map(x => OC.mundo(x)), de = (m, l) => (l.i === 0 ? m.casa : OC.genera(`${l.nombre}, ${m.nombre}`));
const alto = (c, v, t, h) => A.altura(A.aplica(A.aHorizonte(A.tiempoSideral(t - Math.floor(t), h), c.latitud), v)) / G;

test("«sitio, mundo» se entiende como se escribe", () => {
  assert.deepEqual(OC.parte("Puerto Ciego, Vadohondo"), { sitio: "Puerto Ciego", mundo: "Vadohondo", propio: false });
  assert.deepEqual(OC.parte("  Vadohondo "), { sitio: "Vadohondo", mundo: "Vadohondo", propio: true });
  assert.equal(OC.parte("vadohondo, Vadohondo").propio, true);
  assert.equal(OC.parte("Villa, la de abajo, Vadohondo").sitio, "Villa, la de abajo");
  assert.equal(OC.parte(", Vadohondo").sitio, "Vadohondo");
  assert.equal(OC.parte("Vadohondo,").propio, true);
});

test("en el mapa cada sitio está en tierra, en su clima y con su gente", () => {
  for (const m of mundos) {
    const [casa] = m.lugares;
    assert.equal(casa.nombre, m.nombre); assert.equal(casa.tipo, m.casa.pueblo, m.nombre);
    assert.ok(Math.abs(T.latDe(casa.y) - m.casa.latitud / G) <= 2 * T.PASO, `${m.nombre}: la casa está a otra latitud`);
    assert.ok(m.lugares.length >= 16, `${m.nombre}: ${m.lugares.length} sitios`); assert.ok(m.gentes.length >= 4, `${m.nombre}: ${m.gentes.length} gentes`);
    assert.equal(new Set(m.lugares.map(l => l.clave)).size, m.lugares.length, `${m.nombre}: sitios repetidos`);
    for (const l of m.lugares) {
      assert.ok(m.tierra.h[l.celda] > 0 && !m.tierra.lago[l.celda], `${m.nombre}: ${l.nombre} está en el agua`);
      assert.ok(l.i === 0 || T.es(m.tierra, l.celda, l.tipo), `${m.nombre}: ${l.nombre} no está en su clima`);
      assert.ok(m.gentes[l.gente], l.nombre);
    }
    for (const g of m.gentes) assert.equal(m.lugares[g.capital].gente, g.i, `${m.nombre}: la capital de los ${g.nombre} es de otra gente`);
  }
});

test("se puede llegar a todas partes, y las cuentas del viaje cuadran", () => {
  for (const m of mundos.slice(0, 14)) for (const l of m.lugares.slice(1)) {
    const ruta = m.ruta(0, l.i);
    assert.ok(ruta?.length, `${m.nombre}: no se llega a ${l.nombre}`);
    assert.equal(ruta[0].de, 0); assert.equal(ruta.at(-1).a, l.i);
    ruta.forEach((p, i) => { assert.ok(p.s.dias >= 1); if (i) assert.equal(p.de, ruta[i - 1].a); });
  }
});

test("en un mundo las estrellas son las mismas para todos y las figuras, de cada gente", () => {
  for (const m of mundos.slice(0, 14)) {
    const figuras = c => c.figuras.map(f => `${f.nombre.El}: ${f.estrellas.map(e => e.i)}`), porGente = m.gentes.map(g => figuras(OC.deGente(m, g)));
    for (const l of m.lugares.slice(1, 12)) {
      const c = de(m, l);
      assert.deepEqual(c.estrellas.map(e => [...e.v, e.m]), m.casa.estrellas.map(e => [...e.v, e.m]), `${m.nombre}: en ${l.nombre} hay otras estrellas`);
      assert.deepEqual(c.lunas.map(x => x.periodo), m.casa.lunas.map(x => x.periodo));
      assert.equal(c.noches, m.casa.noches); assert.equal(c.añoCero, m.casa.añoCero);
      // Más al norte o más al sur puede faltar alguna figura, pero no hay ninguna distinta.
      const suyas = figuras(c); assert.ok(suyas.length >= 15, `${l.nombre}, ${m.nombre}: ${suyas.length} figuras`);
      for (const f of suyas) assert.ok(porGente[l.gente].includes(f), `${m.nombre}: la misma gente ve otra cosa en ${l.nombre}`);
    }
    const todas = porGente.flat(); assert.ok(new Set(todas).size > 0.97 * todas.length, `${m.nombre}: dos gentes ven lo mismo`);
  }
});

test("las leyendas son verdad también lejos de casa", () => {
  let cuantas = 0;
  for (const m of mundos) for (const l of m.lugares.filter(x => x.capital || x.i % 7 === 3)) {
    if (!l.i) continue;
    const c = de(m, l);
    for (const f of c.figuras) {
      const donde = `${c.nombre}, ${m.nombre}: ${f.nombre.El}`;
      leyenda(f, c, donde); cuantas++;
      for (const t of [f.leyenda, f.aviso, f.explica].filter(Boolean)) frase(t, donde);
    }
  }
  assert.ok(cuantas > 3000, `solo ${cuantas}`);
});

test("lo que anuncia el almanaque pasa esa noche y se ve desde allí", () => {
  const vistos = {};
  for (const m of mundos) for (const c of [m.casa, de(m, m.lugares[m.gentes.at(-1).capital])]) for (const ciclo of [-3, 0, 1, 2]) for (const s of OC.sucesos(c, ciclo)) {
    const donde = `${c.nombre}, año ${ciclo}, noche ${s.noche}: ${s.tipo}`, luna = (l, h = s.hora, t = s.t) => OC.luna(c, l, t, h, true);
    vistos[s.tipo] = (vistos[s.tipo] ?? 0) + 1;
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
  }
  for (const t of ["estacion", "eclipse", "sol", "juntas", "llenas", "oscura", "lluvia", "cometa", "encuentro", "vuelve"]) assert.ok(vistos[t] > 0, `no ha salido ningún «${t}»`);
});

test("los meses llenan el año y las fiestas están bien escritas", () => {
  for (const m of mundos) for (const l of [m.lugares[0], m.lugares[m.gentes[1].capital]]) {
    const c = de(m, l), meses = OC.meses(c), donde = `${l.nombre}, ${m.nombre}`;
    assert.equal(meses[0].desde, 0); assert.equal(meses.at(-1).hasta, c.noches);
    meses.forEach((x, i) => { if (i) assert.equal(x.desde, meses[i - 1].hasta, donde); });
    assert.equal(new Set(meses.map(x => x.nombre)).size, meses.length, donde);
    const { dias } = OC.semana(c); assert.equal(new Set(dias).size, dias.length, donde);
    // La semana no se corta al cambiar de año.
    assert.equal((OC.diaSemana(c, 0, c.noches - 1) + 1) % dias.length, OC.diaSemana(c, 1, 0), donde);
    const fiestas = OC.fiestas(c, 0);
    assert.ok(fiestas.filter(f => f.grande).length >= 5, donde);
    for (const f of fiestas) { frase(f.texto, donde); assert.match(f.nombre, /^[A-ZÁÉÍÓÚÑ]/, donde); assert.doesNotMatch(f.nombre, /undefined| de el /, donde); }
    const { notas, vuelve } = OC.cronica(c, 0);
    for (const x of notas) { frase(x.texto, donde); assert.ok(x.año < c.añoCero, donde); }
    if (vuelve) assert.ok(vuelve.año >= c.añoCero, donde);
    for (const x of meses) assert.doesNotMatch(OC.mesEnSvg(c, 0, x), /NaN|undefined/, donde);
  }
});

test("la noche se cuenta en orden y señala cosas que se ven", () => {
  for (const m of mundos) for (const noche of [0, 41, 133, m.casa.noches - 1]) {
    const c = m.casa, pasos = OC.noche(c, 1, noche), donde = `${m.nombre}, noche ${noche}`;
    assert.ok(pasos.length >= 6, `${donde}: ${pasos.length} pasos`);
    pasos.forEach((p, i) => {
      frase(p.texto, donde); assert.ok(p.hora >= 19 && p.hora <= 29, donde); if (i) assert.ok(p.hora >= pasos[i - 1].hora, donde);
      assert.ok(p.alt > 0 && Number.isFinite(p.az), `${donde}: ${p.texto}`);
      if (p.figura != null) assert.ok(alto(c, c.figuras[p.figura].centro, noche / c.noches, p.hora) > 15, `${donde}: ${p.texto}`);
    });
  }
});

test("el libro cuenta un viaje que se puede hacer, y acaba en la gente de la figura", () => {
  for (const m of mundos) {
    const l = OC.libro(m), donde = `el libro de ${m.nombre}`;
    assert.ok(l.capitulos.length >= 4, donde);
    for (const c of l.capitulos) for (const t of c.texto) if (typeof t === "string") frase(t, donde);
    assert.equal(l.capitulos[0].titulo, m.nombre, donde);
    assert.equal(l.final.gente, l.gente.i, donde);
    // Las estrellas cosidas en el abrigo son las de una figura de esa gente, y en casa no la ve nadie.
    const suya = OC.deGente(m, l.gente).figuras.find(f => f.nombre.El === l.figura.nombre.El);
    assert.deepEqual(suya.estrellas.map(e => e.i), l.figura.estrellas.map(e => e.i), donde);
    assert.ok(!m.casa.figuras.some(f => f.estrellas.length === suya.estrellas.length && f.estrellas.every(e => suya.estrellas.some(o => o.i === e.i))), donde);
    assert.ok(l.hasta >= l.desde, donde);
    const html = OC.encuaderna(l); assert.doesNotMatch(html, /undefined|NaN|\[object/, donde);
  }
});

test("un nombre con etiquetas no se cuela en el mapa, el almanaque ni el libro", () => {
  const nombre = '<img src=x onerror="alert(1)">', m = OC.mundo(nombre), c = m.casa, puesto = m.lugar("<b>Villa</b>");
  const todo = [OC.mapa(m), OC.mapa(m, { oscura: true }), OC.carta(c), OC.libroSuelto(OC.libro(m)), OC.carta(OC.genera(`${puesto.nombre}, ${nombre}`)), ...OC.meses(c).map(x => OC.mesEnSvg(c, 0, x))].join("");
  assert.ok(!/<img|<b>/.test(todo)); assert.ok(todo.includes("&lt;img"));
});

test("el sonido no satura y se repite sin costura", () => {
  for (const sitio of ["mar", "montaña", "desierto", "bosque", "hielo", "llano"]) {
    const a = OC.ambiente("Vadohondo", sitio);
    for (const canal of Array.isArray(a) ? a : a.canales) {
      let pico = 0, salto = 0; for (let i = 1; i < canal.length; i++) { pico = Math.max(pico, Math.abs(canal[i])); salto = Math.max(salto, Math.abs(canal[i] - canal[i - 1])); }
      assert.ok(pico > 0.02 && pico < 0.95, `${sitio}: ${pico}`); assert.ok(Math.abs(canal[0] - canal.at(-1)) <= salto * 1.01, sitio);
    }
  }
});

// Quien ha guardado un sitio de un mundo espera encontrarlo en el mismo punto del mapa y con la misma gente.
test("los mundos de siempre no han cambiado", () => {
  const { NOMBRES: suyos, huellaMundo } = require("./huellas.js");
  assert.deepEqual(Object.fromEntries(suyos.map(x => [x, huellaMundo(x)])), require("./huellas-mundo.json"));
});
