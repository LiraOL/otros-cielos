// Lo que no se queda quieto: planetas, un cometa, lluvias de estrellas y eclipses.
//
// El tiempo va en años: 3.25 es la noche que está a un cuarto del cuarto año. El año 0 es «este».
// Los planetas giran de verdad alrededor del sol del mundo, así que a veces parece que vuelven atrás.
(function (OC) {
  "use strict";
  const A = OC.astro, { TAU, G } = A;
  const SOMBRA = OC.SOMBRA = 1.9 * G;            // lo que mide la sombra del mundo a la altura de las lunas
  const ce = Math.cos(A.INCLINACION), se = Math.sin(A.INCLINACION);
  const aEcuador = ([x, y, z]) => [x, y * ce - z * se, y * se + z * ce];
  /** El mundo, visto desde su sol. */
  const mundoEn = t => { const s = A.sol(t); return [-Math.cos(s), -Math.sin(s), 0]; };
  const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norma = v => Math.hypot(v[0], v[1], v[2]);

  /** Lo que es igual para todo el mundo, sin nombres. */
  OC.ponErrantes = function ponErrantes(cielo) {
    const { ajustes: aj, desde } = cielo, dado = OC.azar(cielo.claveMundo, "errantes"), dicho = aj.aqui != null;
    let dentro = dado.pesa([0, 1, 2], n => [1, 5, 2][n]), fuera = dado.pesa([1, 2, 3], n => [0, 3, 5, 2][n]);
    if (aj.planetas != null && !dicho) { dentro = aj.planetas > 5 ? 2 : Math.min(dentro, Math.max(0, aj.planetas - 1)); fuera = aj.planetas - dentro; }
    const tonos = dado.baraja(["#ffe7c2", "#ffb096", "#dce6ff", "#fff1ad", "#cdebd9", "#f3d6ff"]), orbitas = [];
    let a = 1; for (let i = 0; i < dentro; i++) { a *= dado.entre(0.52, 0.76); orbitas.push(a); }
    a = 1; for (let i = 0; i < fuera; i++) { a *= i > 2 ? dado.entre(1.3, 1.8) : i ? dado.entre(1.7, 2.9) : dado.entre(1.45, 2.3); orbitas.push(a); }
    const nace = (r, tono, dado) => {
      const e = { radio: r, periodo: Math.pow(r, 1.5), fase: dado.r(), ladeo: dado.entre(-3, 3) * G, nodo: dado.entre(0, TAU), tono }, crudo = dado.entre(-3.2, 0.4);
      return { ...e, crudo, brillo: crudo - 5 * Math.log10(r > 1 ? r * (r - 1) : r * 0.9), dentro: r < 1, desde };
    };
    let todos = orbitas.sort((x, y) => x - y).map((r, i) => nace(r, tonos[i % tonos.length], dado));
    if (dicho) {
      // Se ha dicho cuál es el nuestro. Los que ya había siguen en su órbita; por los lados se quitan o se añaden los que hagan falta.
      cielo.errantesSalen = todos.length;
      const total = aj.planetas ?? todos.length, antes = Math.min(total, aj.aqui - 1);
      const lado = (hay, n, signo) => {
        const l = hay.slice(0, n);
        while (l.length < n) { const d = OC.azar(cielo.claveMundo, `planeta ${signo}${l.length}`), k = signo < 0 ? d.entre(0.62, 0.82) : l.length > 3 ? d.entre(1.3, 1.7) : d.entre(1.5, 2.3); l.push(nace((l.at(-1)?.radio ?? 1) * k, d.elige(tonos), d)); }
        return l;
      };
      todos = [...lado(todos.filter(e => e.dentro).reverse(), antes, -1).reverse(), ...lado(todos.filter(e => !e.dentro), total - antes, 1)];
    }
    dentro = todos.filter(e => e.dentro).length;
    cielo.errantes = todos.map(({ crudo, ...e }, i) => OC.viste(cielo, { i, ...e }, i < dentro ? i - dentro : i - dentro + 1, crudo, aj.planeta?.[i]));

    // Un cometa. Tarda en volver lo que una vida, y se ve un par de meses.
    const c = OC.azar(cielo.claveMundo, "cometa"), suele = c.entre(38, 92), periodo = aj.cometa || suele, eje = Math.pow(periodo, 2 / 3), q = c.entre(0.42, 0.86);
    const i = Math.acos(c.entre(-0.85, 0.95)), nodo = c.entre(0, TAU), w = c.entre(0, TAU), cn = Math.cos(nodo), sn = Math.sin(nodo), ci = Math.cos(i), si = Math.sin(i), cw = Math.cos(w), sw = Math.sin(w);
    cielo.cometa = aj.cometa === 0 ? null : {
      desde, suyo: aj.cola ?? null, periodo, eje, e: 1 - q / eje, paso: c.entre(-0.8, 0.2) * periodo, brillo: c.entre(1.6, 3.4), tono: c.elige(["#d9ecff", "#e4ffe9", "#fff0d6"]),
      p: [cn * cw - sn * sw * ci, sn * cw + cn * sw * ci, sw * si], q: [-cn * sw - sn * cw * ci, -sn * sw + cn * cw * ci, cw * si]
    };

    // Lluvias de estrellas: cada una en sus noches, saliendo siempre del mismo punto.
    const l = OC.azar(cielo.claveMundo, "lluvias"), caen = 2 + l.ent(3), n = aj.lluvias ?? caen, corrido = l.r();
    cielo.lluvias = Array.from({ length: n }, (_, k) => {
      const año = (corrido + (k + l.entre(0.15, 0.85)) / n) % 1, ts = A.tiempoSideral(año, l.entre(23.5, 27.5), desde);
      return { año, noches: l.entre(1.4, 3.6), fuerza: l.entre(0.35, 1), origen: A.vector(ts + l.entre(-0.4, 0.4), l.entre(-4, 62) * G), rapida: l.entre(0.7, 1.5) };
    }).sort((x, y) => x.año - y.año);
    cielo.añoCero = aj.era ?? 180 + OC.azar(cielo.claveMundo, "era").ent(1500);
  };

  /** Cada gente les pone nombre en su lengua, salvo a los que ya se les ha puesto a propósito. */
  OC.nombraErrantes = function nombraErrantes(cielo, clave) {
    const nombre = OC.lengua(clave, "errantes"), ya = new Set([...cielo.estrellas.map(e => e.nombre), ...cielo.lunas.map(l => l.nombre)]);
    const nuevo = () => { for (;;) { const n = nombre(); if (!ya.has(n)) { ya.add(n); return n; } } };
    // El del cometa sale detrás de los planetas. Si se ha dicho cuál es el nuestro, detrás de los que había: así no se lo cambia añadir uno.
    const n = cielo.errantes.length, detras = cielo.errantesSalen ?? n, salen = Array.from({ length: Math.max(n, detras) + 1 }, nuevo), [cola] = salen.splice(detras, 1);
    cielo.errantes = cielo.errantes.map((e, i) => ({ ...e, nombre: e.suyo ?? salen[i] }));
    if (cielo.cometa) cielo.cometa = { ...cielo.cometa, nombre: cielo.cometa.suyo ?? cola };
  };

  OC.errante = function errante(e, t) {
    const L = TAU * (t / e.periodo + e.fase), b = e.ladeo * Math.sin(L - e.nodo), p = [e.radio * Math.cos(L) * Math.cos(b), e.radio * Math.sin(L) * Math.cos(b), e.radio * Math.sin(b)];
    const año = t + e.desde, g = resta(p, mundoEn(año)), d = norma(g);
    return { v: A.unidad(aEcuador(g)), lon: (Math.atan2(g[1], g[0]) + TAU) % TAU, m: Math.max(-3.8, e.brillo + 5 * Math.log10(e.radio * d)), d, llena: Math.max(0, Math.min(1, ((e.radio + d) ** 2 - 1) / (4 * e.radio * d))), lejos: Math.abs(A.giro(Math.atan2(g[1], g[0]) - A.sol(año))) };
  };

  /** Dónde está el cometa y hacia dónde le vuela la cola, o null si está demasiado lejos. */
  OC.cometa = function cometa(c, t) {
    if (!c) return null;
    const M = A.giro(TAU * (t - c.paso) / c.periodo);
    if (Math.abs(M) * c.periodo / TAU > 1.2) return null;
    let E = c.e > 0.8 ? Math.PI * Math.sign(M || 1) : M;
    for (let i = 0; i < 40; i++) { const f = (E - c.e * Math.sin(E) - M) / (1 - c.e * Math.cos(E)); E -= f; if (Math.abs(f) < 1e-9) break; }
    const x = c.eje * (Math.cos(E) - c.e), y = c.eje * Math.sqrt(1 - c.e * c.e) * Math.sin(E), p = [0, 1, 2].map(i => x * c.p[i] + y * c.q[i]), r = norma(p);
    const suelo = mundoEn(t + c.desde), g = resta(p, suelo), d = norma(g), m = c.brillo + 5 * Math.log10(d) + 9 * Math.log10(r);
    if (m > 5.2) return null;
    const cola = 0.34 * Math.pow(r, -0.7) * Math.max(0, 1 - Math.max(0, m) / 5.2), punta = resta([0, 1, 2].map(i => p[i] * (1 + cola / r)), suelo);
    return { v: A.unidad(aEcuador(g)), punta: A.unidad(aEcuador(punta)), m, r, lejos: A.angulo(A.unidad(g), A.unidad([-suelo[0], -suelo[1], 0])) };
  };
  /** Un cinturón de asteroides que da vueltas al sol: hacia dónde queda cada piedra. */
  OC.dondeRocas = (rocas, t, desde) => { const suelo = mundoEn(t + desde); return rocas.piedras.map(e => { const L = TAU * (t / e.periodo + e.fase); return A.unidad(aEcuador(resta([e.radio * Math.cos(L), e.radio * Math.sin(L), e.radio * Math.sin(e.ladeo) * Math.sin(L - e.nodo)], suelo))); }); };

  /** Los años en que pasa cerca del sol, entre dos dados. */
  OC.vueltas = (c, desde, hasta) => { const r = []; if (!c) return r; for (let k = Math.ceil((desde - c.paso) / c.periodo); c.paso + k * c.periodo < hasta; k++) r.push(c.paso + k * c.periodo); return r; };

  /** Cuánto cae esa noche de cada lluvia, de 0 a 1. */
  OC.cae = (l, noches, t) => { const d = A.giro((t - l.año) * TAU) / TAU * noches; return l.fuerza * Math.exp(-((d / l.noches) ** 2)); };

  /** Lo metida que está una luna en la sombra del mundo: 0 fuera, 1 entera. Y hacia dónde le queda el centro de la sombra. */
  OC.sombra = function sombra(luna, u) {
    const c = [-u.sol[0], -u.sol[1], -u.sol[2]], d = A.angulo(u.v, c);
    return { cuanto: Math.max(0, Math.min(1, (SOMBRA + luna.radio - d) / (2 * luna.radio))), centro: c, d };
  };

  /* ---- Lo que va a pasar ---- */

  /**
   * Los sucesos de un año, en orden. `noche` cuenta desde 0; `hora`, como en todas partes, va de 19 a 29.
   * tipo: estacion, eclipse, sol, juntas, llenas, oscura, lluvia, cometa, encuentro, vuelve.
   */
  OC.sucesos = function sucesos(cielo, ciclo = 0) {
    const cache = cielo.misSucesos ??= new Map();
    if (cache.has(ciclo)) return cache.get(ciclo);
    const N = cielo.noches, s = [], { lunas, errantes, desde } = cielo, en = (noche, hora = 24) => ciclo + (noche + (hora - 24) / 24) / N;
    const pon = (tipo, noche, hora, mas = {}) => { if (noche >= 0 && noche < N) s.push({ tipo, noche, hora, t: en(noche, hora), ...mas }); };
    // Solo cuenta lo que se ve desde aquí: a qué altura está algo, y a qué hora de la noche está mejor.
    const alto = (v, noche, hora) => A.altura(A.aplica(A.aHorizonte(A.tiempoSideral(noche / N, hora, desde), cielo.latitud), v)) / G;
    const mejorHora = (v, noche) => { let m = null; for (let h = 20.5; h <= 28; h += 0.5) { const a = alto(v, noche, h), k = Math.min(a, 40) - Math.abs(h - 24); if (a > 7 && (!m || k > m.k)) m = { k, h }; } return m?.h; };
    for (let i = 0; i < 4; i++) pon("estacion", Math.round(((i / 4 - desde + 1) % 1) * N), 24, { i });

    // Eclipses: la luna llena que pasa por la sombra, y la luna nueva que tapa el sol.
    const { soles } = cielo, solo = soles.length === 1, medido = cielo.ajustes.sol?.[0]?.tamaño ? soles[0].radio : 0;
    for (const luna of lunas) {
      const vuelta = [(ciclo * N) / luna.periodo + luna.fase, ((ciclo + 1) * N) / luna.periodo + luna.fase];
      for (let k = Math.floor(vuelta[0] * 2) / 2; k <= vuelta[1] + 0.5; k += 0.5) {
        const dias = (k - luna.fase) * luna.periodo - ciclo * N, noche = Math.round(dias), hora = 24 + 24 * (dias - noche), t = en(noche, hora);
        const lat = Math.abs(Math.sin(A.sol(t + desde) + TAU * k - luna.nodo) * luna.ladeo);
        if (k % 1) { if (hora > 19.5 && hora < 28.6 && lat < SOMBRA + 0.4 * luna.radio && alto(OC.luna(cielo, luna, en(noche, hora), hora, true).v, noche, hora) > 3) pon("eclipse", noche, hora, { luna, entero: lat < SOMBRA - luna.radio }); }
        else if (lat < luna.radio && alto(A.ecliptica(A.sol(t + desde)), noche, hora) > 4) pon("sol", hora > 24 ? noche + 1 : noche, 24, { luna, cuando: hora % 24, entero: solo && luna.radio > (medido || 0.5 * G) && lat < luna.radio - (medido * 0.8 || 0.4 * G) });
      }
    }
    // La noche con más luz y la más oscura; y cuando dos lunas se tocan.
    if (lunas.length) {
      let clara = null, oscura = null, cerca = null;
      for (let n = 0; n < N; n++) {
        const us = lunas.map(l => OC.luna(cielo, l, en(n), 24)), luz = Math.min(...us.map(u => u.llena)), suma = us.reduce((a, u) => a + u.llena, 0);
        if (!clara || luz > clara.luz) clara = { n, luz };
        if (!oscura || suma < oscura.suma) oscura = { n, suma };
        for (let h = 20; h <= 28 && lunas.length > 1; h += 2) { const estan = lunas.map(l => OC.luna(cielo, l, en(n, h), h, true)); for (let a = 0; a < lunas.length; a++) for (let b = a + 1; b < lunas.length; b++) {
          const p = estan[a], q = estan[b], d = A.angulo(p.v, q.v);
          if ((!cerca || d < cerca.d) && Math.max(...[p, q].map(x => x.llena)) > 0.12 && A.altura(A.aplica(A.aHorizonte(A.tiempoSideral(n / N, h, desde), cielo.latitud), p.v)) > 12 * G) cerca = { n, h, d, a: lunas[a], b: lunas[b] };
        } }
      }
      if (lunas.length > 1 && clara.luz > 0.9) pon("llenas", clara.n, 24, { luz: clara.luz });
      if (lunas.length > 1 && oscura.suma < 0.09 * lunas.length) pon("oscura", oscura.n, 24);
      if (cerca && cerca.d < 3.4 * G) pon("juntas", cerca.n, cerca.h, { a: cerca.a, b: cerca.b, d: cerca.d });
    }
    cielo.lluvias.forEach((l, i) => { const n = Math.round(l.año * N) % N, h = mejorHora(l.origen, n); if (h) pon("lluvia", n, h, { lluvia: l, i }); });
    // Dos errantes que se cruzan lejos del sol, y los que dan la vuelta.
    for (let a = 0; a < errantes.length; a++) {
      let antes = null, sentido = 0;
      for (let n = -2; n < N; n += 1) {
        const p = OC.errante(errantes[a], en(n)), dir = antes == null ? 0 : Math.sign(A.giro(p.lon - antes));
        if (sentido > 0 && dir < 0 && p.lejos > 0.5) { const h = mejorHora(p.v, n); if (h) pon("vuelve", n, h, { a: errantes[a] }); }
        sentido = dir || sentido; antes = p.lon;
      }
      for (let b = a + 1; b < errantes.length; b++) {
        let d0 = 9, d1 = 9;
        for (let n = -2; n <= N; n++) {
          const p = OC.errante(errantes[a], en(n)), d = A.angulo(p.v, OC.errante(errantes[b], en(n)).v);
          if (d1 < d0 && d1 <= d && d1 < 2.6 * G && p.lejos > 0.35) { const h = mejorHora(p.v, n - 1); if (h) pon("encuentro", n - 1, h, { a: errantes[a], b: errantes[b], d: d1 }); }
          d0 = d1; d1 = d;
        }
      }
    }
    // El cometa: la primera noche que se ve y la mejor.
    let mejor = null, primera = null;
    for (let n = 0; n < N; n++) { const c = OC.cometa(cielo.cometa, en(n)); if (!c || c.lejos < 0.42 || c.m > 4.2) continue; const h = mejorHora(c.v, n); if (!h) continue; primera ??= n; if (!mejor || c.m < mejor.m) mejor = { n, h, m: c.m }; }
    if (mejor) pon("cometa", mejor.n, mejor.h, { primera, m: mejor.m });
    s.sort((a, b) => a.noche - b.noche || a.hora - b.hora);
    cache.set(ciclo, s);
    if (cache.size > 90) cache.delete(cache.keys().next().value);
    return s;
  };
})(globalThis.OC ??= {});
