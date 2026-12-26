// Un cielo entero a partir de un nombre: estrellas, franja blanca, lunas, figuras y leyendas.
(function (OC) {
  "use strict";
  const A = OC.astro, { TAU, G } = A;

  const ESTRELLAS = OC.ESTRELLAS = 5200;        // las mismas en todos los cielos, para poder pasar de uno a otro
  const LIMITE = 6.95;           // la magnitud más débil; cuanto más baja, más brilla
  OC.COLORES = ["#ffb08a", "#ffd9ae", "#fff4e2", "#f3f6ff", "#c4d6ff"];   // de roja a azul

  // alto, medio y bajo: el cielo de arriba al horizonte. lejos y suelo: la tierra.
  OC.PALETAS = [
    { alto: "#050914", medio: "#0c1830", bajo: "#223a56", lejos: "#12203a", suelo: "#070c16", tinta: "#dde6f3", acento: "#f4c877" },
    { alto: "#030d0d", medio: "#082322", bajo: "#234a43", lejos: "#0d2a28", suelo: "#050f0f", tinta: "#dcede6", acento: "#f3b58a" },
    { alto: "#0d090c", medio: "#251419", bajo: "#54302a", lejos: "#2e1a1c", suelo: "#110a0c", tinta: "#f3e5da", acento: "#9ad6cf" },
    { alto: "#070a0d", medio: "#17212b", bajo: "#3a4953", lejos: "#1d2932", suelo: "#0a0f13", tinta: "#e4eaee", acento: "#ffcf5c" },
    { alto: "#02101a", medio: "#062d40", bajo: "#215968", lejos: "#0a3344", suelo: "#04121a", tinta: "#d9eff2", acento: "#ffb29b" },
    { alto: "#0a0b08", medio: "#1d1f13", bajo: "#48452a", lejos: "#282819", suelo: "#0d0e09", tinta: "#efecd8", acento: "#a6cbf5" },
    { alto: "#0a0713", medio: "#1b1631", bajo: "#453750", lejos: "#241c38", suelo: "#0b0815", tinta: "#ebe4f0", acento: "#e9d66b" }
  ];

  /**
   * El cielo de un sitio. «Sitio» a secas es la casa de su propio mundo; «Sitio, Mundo», un sitio en el mundo de otro.
   * Los ajustes son del mundo: valen para todos sus sitios.
   */
  OC.genera = function genera(texto, ajustes) {
    const { sitio, mundo, propio } = OC.parte(texto);
    return propio ? casa(sitio, OC.ajusta(ajustes)) : enMundo(sitio, OC.mundo(mundo, ajustes));
  };

  // Con un ajuste se tira igual el dado y luego no se le hace caso. Así, poner dos lunas no mueve ni una estrella.
  function casa(mundo, aj) {
    const nombre = aj.casa || mundo, clave = OC.normaliza(aj.semilla ?? mundo), cielo = { nombre, clave, propio: OC.normaliza(nombre) === OC.normaliza(mundo), nombreMundo: mundo, claveMundo: clave, ajustes: aj, cual: OC.cual(mundo, aj) };
    const dado = OC.azar(clave, "lugar");
    cielo.pueblo = aj.clima ?? OC.pueblo(clave);
    const [bajo, alto] = { mar: [28, 54], montaña: [34, 52], desierto: [18, 36], bosque: [42, 58], hielo: [58, 68], llano: [36, 52] }[cielo.pueblo];
    cielo.latitud = dado.entre(bajo, alto) * G; if (aj.latitud != null) cielo.latitud = aj.latitud * G;
    cielo.noches = 280 + dado.ent(190); if (aj.noches || aj.meses) cielo.noches = aj.noches ?? aj.meses.reduce((s, m) => s + m.dias, 0);
    cielo.desde = Math.max(0, OC.EMPIEZA.indexOf(aj.empieza)) / 4;       // lo que va de año solar cuando empieza el del calendario
    cielo.paleta = dado.elige({ mar: [0, 1, 3, 4, 6], montaña: [0, 3, 4, 6], desierto: [2, 5, 0], bosque: [1, 3, 5, 6], hielo: [0, 1, 4, 6], llano: [5, 2, 0, 3] }[cielo.pueblo]);
    cielo.nombrar = OC.lengua(clave);
    cielo.gente = { i: 0, tipo: cielo.pueblo, nombre: aj.gentes?.[0] || OC.gentilicio(clave) };

    cielo.franja = franja(clave, cielo);
    cielo.estrellas = estrellas(clave, cielo);
    cielo.lunas = lunas(clave, cielo);
    cielo.figuras = figuras(clave, cielo);
    bautiza(clave, cielo);
    cuenta(clave, cielo);
    OC.ponErrantes(cielo); OC.ponSistema(cielo); OC.nombraErrantes(cielo, clave);
    return cielo;
  }

  /* ---- El mismo cielo desde otra parte ---- */

  const PALETA_DE = { mar: [0, 1, 3, 4, 6], montaña: [0, 3, 4, 6], desierto: [2, 5, 0], bosque: [1, 3, 5, 6], hielo: [0, 1, 4, 6], llano: [5, 2, 0, 3] };
  function base(mundo, lugar, gente) {
    const { casa: c } = mundo, raiz = lugar.raiz ?? lugar.clave, dado = OC.azar(`${mundo.clave}|${raiz}`, "lugar");
    return {
      nombre: lugar.nombre, clave: `${raiz}, ${mundo.clave}`, propio: false, nombreMundo: mundo.nombre, claveMundo: mundo.clave, ajustes: c.ajustes, cual: c.cual, desde: c.desde, lugar,
      pueblo: lugar.tipo, latitud: lugar.lat * G, noches: c.noches, añoCero: c.añoCero, errantes: c.errantes, soles: c.soles, vals: c.vals, nuestro: c.nuestro, rocas: c.rocas, cometa: c.cometa, lluvias: c.lluvias, paleta: dado.elige(PALETA_DE[lugar.tipo]), gente
    };
  }

  /** El cielo tal como lo cuenta una gente en su capital: de ahí salen los nombres que usan todos los suyos. */
  OC.deGente = function deGente(mundo, gente) {
    if (!gente.i) return mundo.casa;
    if (gente.cielo) return gente.cielo;
    const { casa: c } = mundo, { clave } = gente, cielo = base(mundo, mundo.lugares[gente.capital], gente), dado = OC.azar(clave, "franja");
    const [art, nombre, porque] = dado.elige(OC.GENTES[gente.tipo].franja), el = `${art} ${nombre}`;
    cielo.nombrar = OC.lengua(clave);
    cielo.franja = { ...c.franja, nombre, el, del: art === "el" ? `del ${nombre}` : `de la ${nombre}`, porque };
    cielo.estrellas = c.estrellas.map(e => ({ v: e.v, m: e.m, color: e.color, i: e.i, ...(e.polar && { polar: true }) }));
    cielo.lunas = nombraLunas(c.lunas, cielo, clave, c.lunasSalen);
    cielo.figuras = figuras(clave, cielo, OC.azar(clave, "gusto"));
    bautiza(clave, cielo);
    cuenta(clave, cielo);
    OC.nombraErrantes(cielo, clave);
    return gente.cielo = cielo;
  };

  function enMundo(sitio, mundo) {
    const lugar = mundo.lugar(sitio), gente = mundo.gentes[lugar.gente], suyo = OC.deGente(mundo, gente);
    if (lugar.capital) return suyo;
    // Un pueblo cualquiera: las figuras de su gente, vistas desde aquí. Las que no salen, aquí no se cuentan.
    const raiz = lugar.raiz ?? lugar.clave, cielo = base(mundo, lugar, gente), clave = `${gente.clave}|${raiz}`;
    Object.assign(cielo, { franja: suyo.franja, estrellas: suyo.estrellas, lunas: suyo.lunas, errantes: suyo.errantes, cometa: suyo.cometa });
    cielo.nombrar = OC.lengua(gente.clave, raiz);
    cielo.figuras = suyo.figuras.filter(f => A.culminacion(f.dec, cielo.latitud) > 9 * G)
      .map((f, i) => ({ estrellas: f.estrellas, aristas: f.aristas, centro: f.centro, puntos: f.puntos, forma: f.forma, nombre: f.nombre, corto: f.corto, i, de: f }));
    mira(cielo);
    ponNombres(cielo, e => OC.lengua(gente.clave, `estrella ${e.i}`)());
    cuenta(clave, cielo);
    return cielo;
  }

  /* ---- La franja blanca ---- */

  function franja(clave, cielo) {
    const dado = OC.azar(clave, "franja");
    const [art, nombre, porque] = dado.elige(OC.GENTES[cielo.pueblo].franja), el = `${art} ${nombre}`;
    // El plano de la franja: siempre lo bastante inclinado para que se vea cruzar el cielo.
    const eje = A.vector(dado.entre(0, TAU), dado.entre(8, 48) * G);
    const x = A.unidad(A.cruz(eje, [0, 0, 1])), y = A.cruz(eje, x);
    const ancho = dado.entre(6, 11) * G, grumos = OC.ruido(dado, 2, 14, 0.7), hueco = OC.ruido(dado, 1, 6, 0.8), corazon = dado.entre(0, TAU);
    const f = { nombre, el, del: art === "el" ? `del ${nombre}` : `de la ${nombre}`, porque, eje, ancho };
    /** Punto de la franja: longitud a lo largo y distancia a su centro. */
    f.punto = (l, b) => {
      const c = Math.cos(b), s = Math.sin(b), cl = Math.cos(l), sl = Math.sin(l);
      return [0, 1, 2].map(i => c * (cl * x[i] + sl * y[i]) + s * eje[i]);
    };
    f.medio = l => ancho * (1 + 0.35 * grumos(l) + 0.5 * Math.exp(-((A.giro(l - corazon) / 0.6) ** 2)));
    /** Cuánta luz hay en un punto, de 0 a algo más de 1. Una grieta oscura la parte en algunos tramos. */
    f.luz = v => {
      const b = Math.asin(Math.max(-1, Math.min(1, A.punto(v, eje)))), l = Math.atan2(A.punto(v, y), A.punto(v, x));
      const t = b / f.medio(l), brillo = 0.72 + 0.28 * grumos(2 * l + 1) + 0.5 * Math.exp(-((A.giro(l - corazon) / 0.7) ** 2));
      const grieta = Math.max(0, hueco(l)) * Math.exp(-(((b - 0.2 * ancho * grumos(l + 2)) / (0.28 * ancho)) ** 2));
      return Math.max(0, brillo * Math.exp(-t * t) * (1 - 0.95 * grieta));
    };
    f.dentro = v => f.luz(v) > 0.45;
    // Manchas suaves con las que se pinta.
    f.manchas = [];
    while (f.manchas.length < 1500) {
      const v = f.punto(dado.entre(0, TAU), dado.normal() * ancho * 0.9), luz = f.luz(v), velo = f.manchas.length < 420;
      if (dado.r() < luz) f.manchas.push({ v, luz: Math.min(1, luz) * (velo ? 0.75 : dado.entre(0.3, 1)), radio: (velo ? dado.entre(6, 10) : dado.entre(1, 2.8)) * G });
    }
    // Y el polvo de estrellas que no llegan a distinguirse.
    f.polvo = [];
    while (f.polvo.length < 3600) {
      const v = f.punto(dado.entre(0, TAU), dado.normal() * ancho * 0.85);
      if (dado.r() < f.luz(v)) f.polvo.push(v);
    }
    return f;
  }

  /* ---- Las estrellas ---- */

  function estrellas(clave, cielo) {
    const dado = OC.azar(clave, "estrellas"), lista = [];
    const sitioLibre = () => {
      for (;;) {
        const v = A.vector(dado.entre(0, TAU), Math.asin(dado.entre(-1, 1)));
        if (dado.r() < 0.4 + 0.6 * Math.min(1, cielo.franja.luz(v))) return v;
      }
    };
    for (let i = 0; i < ESTRELLAS; i++) {
      const m = Math.max(-1.2, LIMITE + Math.log10(1 - dado.r()) / 0.52);
      const t = dado.r();      // las rojas son pocas, pero suelen ser de las que brillan
      const color = t < (m < 3 ? 0.13 : 0.05) ? 0 : t < 0.3 ? 1 : t < 0.55 ? 2 : t < 0.82 ? 3 : 4;
      lista.push({ v: sitioLibre(), m, color });
    }
    // Un cielo de cada dos tiene estrella polar.
    const polar = OC.azar(clave, "polar"), sale = polar.si(0.55);
    if (cielo.ajustes.polar ?? sale) {
      const e = { v: A.vector(polar.entre(0, TAU), Math.PI / 2 - polar.entre(0.2, 0.9) * G), m: polar.entre(1.7, 2.7), color: 2, polar: true };
      lista[ESTRELLAS - 1] = e;
    }
    // Redondear quita las diferencias de última cifra entre navegadores.
    for (const e of lista) { e.v = A.unidad(e.v).map(x => Math.round(x * 1e7) / 1e7); e.m = Math.round(e.m * 1e4) / 1e4; }
    lista.sort((a, b) => a.m - b.m || a.v[0] - b.v[0]);
    lista.forEach((e, i) => { e.i = i; });
    return lista;
  }

  /* ---- Las lunas ---- */

  function lunas(clave, cielo) {
    const aj = cielo.ajustes, dado = OC.azar(clave, "lunas"), salen = dado.pesa([0, 1, 2, 3], n => [1, 6, 3, 0.8][n]), cuantas = aj.lunas ?? salen;
    const tonos = dado.baraja(["#f2eee2", "#e9d2b0", "#cfd9e6", "#e6b9a0", "#cfe0cf"]);
    let periodo = dado.entre(9, 26);
    cielo.lunasSalen = salen;
    const todas = Array.from({ length: cuantas }, (_, i) => {
      const luna = {
        periodo, fase: dado.r(), tono: tonos[i % tonos.length], ladeo: dado.entre(-6, 6) * G, nodo: dado.entre(0, TAU),
        radio: (i ? dado.entre(0.45, 0.8) : dado.entre(0.8, 1.3)) * G, mares: Array.from({ length: 7 }, () => [dado.entre(-0.7, 0.7), dado.entre(-0.7, 0.7), dado.entre(0.12, 0.38)])
      };
      periodo *= i < 2 ? dado.entre(1.4, 2.6) : dado.entre(1.15, 1.6);
      return luna;
    });
    todas.forEach((l, i) => {
      const pide = aj.luna?.[i] ?? {};
      l.semilla = OC.azar(clave, `dibujo de la luna ${i}`).ent(1e9);
      if (pide.aspecto) { l.aspecto = pide.aspecto; l.tono = OC.ASPECTOS[pide.aspecto].tono; }
      if (pide.nombre) l.suyo = pide.nombre;
      if (pide.periodo) l.periodo = pide.periodo;
      if (pide.llena) l.fase = ((0.5 - (pide.llena - 1) / l.periodo) % 1 + 1) % 1;
      if (pide.tamaño) l.radio = OC.TAMAÑOS[pide.tamaño] * G;
      if (pide.tono) l.tono = pide.tono;
    });
    return nombraLunas(todas, cielo, clave, salen);
  }

  /**
   * Cada gente las llama a su manera, salvo si el nombre se ha puesto a propósito. Se gastan siempre
   * los nombres que tocaban, para que cambiar el número de lunas no se los cambie a las estrellas.
   */
  function nombraLunas(lunas, cielo, clave, salen) {
    const suyos = Array.from({ length: salen }, () => cielo.nombrar()), mas = OC.lengua(clave, "lunas de más");
    while (suyos.length < lunas.length) { const n = mas(); if (!suyos.includes(n)) suyos.push(n); }
    return lunas.map((l, i) => ({ ...l, nombre: l.suyo ?? suyos[i] }));
  }

  /** Dónde está una luna y cuánto se ve de ella, en una noche del año (0 a 1) y a una hora. Con `exacto`, el año ya lleva la hora. */
  OC.luna = function (cielo, luna, año, hora, exacto) {
    const dias = año * cielo.noches + (exacto ? 0 : (hora - 24) / 24), separacion = TAU * ((dias / luna.periodo + luna.fase) % 1);
    const sol = A.sol(año + cielo.desde), lon = sol + separacion, e = A.ecliptica(lon);
    const v = A.unidad([e[0], e[1], e[2] + Math.sin(lon - luna.nodo) * luna.ladeo]);
    return { v, sol: A.ecliptica(sol), llena: (1 - Math.cos(separacion)) / 2, crece: Math.sin(separacion) > 0 };
  };

  /* ---- Las figuras ---- */

  /** Une estrellas cercanas y brillantes, como haría alguien con el dedo. */
  function figuras(clave, cielo, gusto) {
    const dado = OC.azar(clave, "figuras"), lat = cielo.latitud, hechas = [], cogida = new Map();
    const posibles = cielo.estrellas.filter(e => e.m < 4.75 && A.culminacion(A.dec(e.v), lat) > 7 * G);
    // Cada gente empieza a mirar por un sitio y une a su manera; si no, todas verían lo mismo.
    const sal = gusto ? 1 + gusto.ent(1e6) : 0, [pesaLejos, pesaDebil, capricho] = gusto ? [gusto.entre(0.45, 1.05), gusto.entre(0.9, 1.9), gusto.entre(2.5, 5)] : [0.75, 1.4, 1.6];
    if (gusto) { const orden = new Map(posibles.map(e => [e, e.m + gusto.entre(-0.55, 0.55)])); posibles.sort((a, b) => orden.get(a) - orden.get(b)); }
    const cerca = Math.cos(4.6 * G), suele = 28 + dado.ent(9), tope = cielo.ajustes.figuras ?? suele;

    for (const semilla of posibles) {
      if (hechas.length >= tope) break;
      if (semilla.m > (tope > 36 ? 4.2 : 3.7)) { if (gusto) continue; break; }
      if (cogida.has(semilla.i)) continue;
      if (hechas.some(f => f.estrellas.some(e => A.punto(e.v, semilla.v) > Math.cos(6.5 * G)))) continue;

      const plano = A.plano(semilla.v), dentro = [semilla], xy = [[0, 0]], aristas = [];
      const quiero = 4 + dado.ent(5) + (dado.si(0.2) ? 2 : 0), ramas = dado.r();
      const alrededor = posibles.filter(e => e !== semilla && !cogida.has(e.i) && A.punto(e.v, semilla.v) > Math.cos(23 * G)
        && !hechas.some(f => f.estrellas.some(o => A.punto(o.v, e.v) > cerca)));
      const puntos = new Map(alrededor.map(e => [e, plano(e.v)]));

      while (dentro.length < quiero) {
        let mejor = null;
        for (const [e, p] of puntos) {
          if (dentro.includes(e)) continue;
          if (xy.some(q => dist(p, q) < 2.1 * G)) continue;
          for (let i = 0; i < dentro.length; i++) {
            const d = dist(p, xy[i]) / G, g = grado(aristas, i);
            if (d > 13 || g >= 4) continue;
            const coste = d * pesaLejos + e.m * pesaDebil + (g >= 2 ? (1 - ramas) * 7 + 1 : 0) + ruidoFijo(e.i + sal, i) * capricho;
            if (mejor && coste >= mejor.coste) continue;
            if (!cabe(xy, aristas, i, p, 38 * G)) continue;
            mejor = { coste, e, p, i };
          }
        }
        if (!mejor) break;
        aristas.push([mejor.i, dentro.length]);
        dentro.push(mejor.e); xy.push(mejor.p);
      }
      if (dentro.length < 4) continue;

      // A veces la fila se cierra sobre sí misma.
      if (dado.si(0.55)) {
        let lazo = null;
        for (let i = 0; i < xy.length; i++) for (let j = i + 1; j < xy.length; j++) {
          const d = dist(xy[i], xy[j]) / G;
          if (d > 15 || (lazo && d >= lazo.d) || aristas.some(([a, b]) => (a === i && b === j) || (a === j && b === i))) continue;
          if (grado(aristas, i) >= 4 || grado(aristas, j) >= 4 || !cabe(xy, aristas, i, xy[j], 30 * G, j) || !cabe(xy, aristas, j, xy[i], 30 * G, i)) continue;
          lazo = { d, i, j };
        }
        if (lazo) aristas.push([lazo.i, lazo.j]);
      }

      const centro = A.centro(dentro.map(e => e.v)), suyo = A.plano(centro);
      const figura = { estrellas: dentro, aristas, centro, puntos: dentro.map(e => suyo(e.v)) };
      figura.forma = OC.forma(figura.puntos, aristas);
      hechas.push(figura);
      for (const e of dentro) cogida.set(e.i, figura);
    }
    hechas.sort((a, b) => A.ra(a.centro) - A.ra(b.centro));
    hechas.forEach((f, i) => { f.i = i; });
    return hechas;
  }

  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const grado = (aristas, i) => aristas.reduce((n, [a, b]) => n + (a === i || b === i), 0);
  const ruidoFijo = (a, b) => { const x = Math.imul(a + 1, 2654435761) ^ Math.imul(b + 1, 1597334677); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
  const lado = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const cruzan = (a, b, c, d) => lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0;
  function alSegmento(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  /** ¿Se puede trazar de `i` a `p` sin cruzar nada, sin rozar otra estrella y sin un ángulo muy cerrado? */
  function cabe(xy, aristas, i, p, minimo, j = -1) {
    const o = xy[i], rumbo = Math.atan2(p[1] - o[1], p[0] - o[0]);
    for (const [a, b] of aristas) {
      if (a === i || b === i) {
        const q = xy[a === i ? b : a];
        if (Math.abs(A.giro(Math.atan2(q[1] - o[1], q[0] - o[0]) - rumbo)) < minimo) return false;
      } else if (a !== j && b !== j && cruzan(o, p, xy[a], xy[b])) return false;
      if (j < 0 && a !== i && b !== i && alSegmento(p, xy[a], xy[b]) < 1.6 * G) return false;
    }
    return xy.every((q, n) => n === i || n === j || alSegmento(q, o, p) > 1.4 * G);
  }

  /* ---- Lo que se ve de cada figura ---- */

  function mira(cielo) {
    const lat = cielo.latitud, fs = cielo.figuras, brillante = cielo.estrellas.find(e => A.culminacion(A.dec(e.v), lat) > 7 * G);
    for (const f of fs) {
      const decs = f.estrellas.map(e => A.dec(e.v));
      f.ra = A.ra(f.centro); f.dec = A.dec(f.centro);
      f.altura = A.culminacion(f.dec, lat) / G;
      f.semiarco = A.semiarco(f.dec, lat);
      f.clara = f.estrellas.reduce((a, b) => (b.m < a.m ? b : a));
      f.tamaño = Math.max(...f.estrellas.map(e => A.angulo(e.v, f.centro))) / G;
      const h = f.hechos = {};
      if (f.estrellas.some(e => e.polar)) h.polar = true;
      if (f.estrellas.includes(brillante)) h.brilla = true;
      if (Math.min(...decs) > Math.PI / 2 - lat + 0.5 * G) h.siempre = true;
      const roja = f.estrellas.find(e => e.color === 0 && e.m < 3);
      if (roja) h.roja = roja;
      if (f.altura < 27 && f.dec < lat) h.baja = true;
      if (f.altura > 83) h.cenit = true;
      if (f.clara.m > 3.05) h.debil = true;
      if (f.estrellas.filter(e => cielo.franja.dentro(e.v)).length >= f.estrellas.length * 0.6) h.franja = true;
    }
    for (const f of fs) {
      const h = f.hechos, otras = fs.filter(o => o !== f);
      const vecina = otras.reduce((a, o) => (A.angulo(o.centro, f.centro) < A.angulo(a.centro, f.centro) ? o : a), otras[0]);
      if (!vecina) continue;
      const d = A.angulo(vecina.centro, f.centro) / G;
      if (d > 30) h.sola = d; else if (d < 25) h.vecina = [vecina];
      // Para salir detrás de otra hay que ponerse: las que rodean el polo no cuentan.
      if (!sale(f)) continue;
      // Nunca a la vez: están tan separadas que una se pone antes de que la otra salga.
      const nunca = otras.filter(o => sale(o) && Math.abs(A.giro(o.ra - f.ra)) > f.semiarco + o.semiarco + 4 * G);
      if (nunca.length) h.nunca = nunca;
      // Detrás: sale por un sitio parecido entre tres cuartos de hora y tres horas después.
      const sigue = otras.filter(o => {
        const t = horasDetras(f, o);
        return sale(o) && Math.abs(o.dec - f.dec) < 13 * G && t > 0.7 && t < 3.1 && A.giro(f.ra + f.semiarco - o.ra - o.semiarco) > 0;
      });
      if (sigue.length) h.sigue = sigue;
    }
  }
  const sale = f => f.semiarco < 0.93 * Math.PI;
  /** Horas que tarda en salir `f` después de `o`. */
  const horasDetras = (f, o) => A.giro((f.ra - f.semiarco) - (o.ra - o.semiarco)) * 24 / TAU;
  OC.horasDetras = horasDetras;

  /* ---- Nombres ---- */

  function bautiza(clave, cielo) {
    mira(cielo);
    const dado = OC.azar(clave, "nombres"), usadas = new Set();
    for (const f of dado.baraja(cielo.figuras)) {
      const libres = OC.PALABRAS.filter(p => !usadas.has(p.nombre));
      const peso = p => {
        if (!p.formas.includes(f.forma)) return 0;
        const local = p.pueblos.includes(cielo.pueblo), general = !p.pueblos.length;
        return (local ? 5 : general ? 1.6 : 0.12) / (p.formas[0] === f.forma ? 1 : 1.8);
      };
      const palabra = libres.some(p => peso(p) > 0) ? dado.pesa(libres, peso) : dado.elige(libres);
      usadas.add(palabra.nombre);
      f.nombre = OC.nombrar(palabra, dado.si(0.36) ? apellido(dado, f, palabra) : null);
      f.corto = OC.nombrar(palabra);     // en su propia leyenda no hace falta el apellido
    }
    ponNombres(cielo, () => cielo.nombrar());
  }

  function ponNombres(cielo, nombrar) {
    // Las que más brillan tienen nombre propio, y siempre la mejor de cada figura contada por ella.
    for (const e of cielo.estrellas) if (e.polar || (e.i < 45 && A.culminacion(A.dec(e.v), cielo.latitud) > 7 * G && e.m < 2.35)) e.nombre ??= nombrar(e);
    for (const f of cielo.figuras) {
      if (f.hechos.roja) f.hechos.roja.nombre ??= nombrar(f.hechos.roja);
      if (f.hechos.brilla) f.clara.nombre ??= nombrar(f.clara);
    }
  }

  function apellido(dado, f, palabra) {
    const h = f.hechos, tipos = ["siempre", "baja", "debil", "brilla", "roja", "franja", "sola"].filter(t => h[t]);
    if (f.tamaño > 15) tipos.push("grande");
    if (f.tamaño < 7) tipos.push("chica");
    const grupo = OC.APELLIDOS[tipos.length && dado.si(0.75) ? dado.elige(tipos) : "cualquiera"];
    const valen = grupo[palabra.clase === "A" || palabra.clase === "P" ? "AP" : "CL"].filter(([m, fe]) => m !== palabra.nombre && fe !== palabra.nombre);
    return dado.elige(valen);
  }

  /* ---- Leyendas ---- */

  // Lo que más llama la atención se cuenta antes. `tope`: cuántas veces por cielo.
  const INTERES = { polar: [100, 1], brilla: [100, 1], nunca: [10, 6], sigue: [7, 6], siempre: [7, 5], baja: [7, 4], roja: [8, 4], cenit: [5, 3], franja: [5, 3], debil: [6, 3], sola: [9, 3], vecina: [3, 6], estacion: [0.4, 9] };

  function cuenta(clave, cielo) {
    const dado = OC.azar(clave, "leyendas"), veces = {}, dichas = new Map(), parejas = new Set();
    const pareja = (a, b) => `${Math.min(a.i, b.i)}-${Math.max(a.i, b.i)}`;
    const primero = f => (f.hechos.polar ? 2 : 0) + (f.hechos.brilla ? 1 : 0);

    const datos = (f, hecho, o) => {
      const k = {
        sitio: cielo.nombre, pueblo: cielo.pueblo, lunas: cielo.lunas.length, franja: cielo.franja, altura: f.altura, estacion: OC.epoca(f),
        estrella: (hecho === "polar" ? f.estrellas.find(e => e.polar) : hecho === "roja" ? f.hechos.roja : f.clara).nombre
      };
      if (o) { k.distancia = A.angulo(o.centro, f.centro) / G; k.punos = Math.round(k.distancia / 10); k.horas = horasDetras(f, o); }
      if (hecho === "sola") k.distancia = f.hechos.sola;
      return k;
    };
    const escribe = (f, { hecho, o, k, l }) => {
      dichas.set(l, (dichas.get(l) ?? 0) + 1);
      veces[hecho] = (veces[hecho] ?? 0) + 1;
      if (o) parejas.add(pareja(f, o));
      f.hecho = hecho; f.otra = o?.i ?? null; f.plantilla = l;
      f.leyenda = l[3](f.corto, o?.nombre, k);
      f.explica = OC.EXPLICA[hecho](f.corto, o?.nombre, k);
      f.epoca = f.hechos.siempre ? null : OC.epoca(f);
    };

    // En los pueblos de una misma gente se cuenta lo mismo, mientras desde allí siga siendo verdad.
    for (const f of cielo.figuras) {
      if (!f.de) continue;
      const { hecho, otra, plantilla } = f.de, o = otra == null ? null : cielo.figuras.find(x => x.de.i === otra), dato = f.hechos[hecho];
      if (hecho !== "estacion" && !(otra == null ? dato : Array.isArray(dato) && dato.includes(o))) continue;
      const k = datos(f, hecho, o);
      if (!plantilla[4] || plantilla[4](k)) escribe(f, { hecho, o, k, l: plantilla });
    }

    for (const f of dado.baraja(cielo.figuras).sort((a, b) => primero(b) - primero(a))) {
      if (f.leyenda) continue;
      const opciones = [];
      const prueba = (hecho, o) => {
        const k = datos(f, hecho, o);
        const [interes, tope] = INTERES[hecho];
        if ((veces[hecho] ?? 0) >= tope || (o && parejas.has(pareja(f, o)))) return;
        for (const l of OC.leyendasPara(hecho, f.corto, o?.nombre, k)) opciones.push({ hecho, o, k, l, interes });
      };
      for (const [hecho, dato] of Object.entries(f.hechos)) {
        if (Array.isArray(dato)) for (const o of dato) prueba(hecho, o); else prueba(hecho);
      }
      prueba("estacion");
      if (!opciones.length) { veces.estacion = 0; prueba("estacion"); }

      // Primero, las que aún no se han contado en este cielo.
      const usos = Math.min(...opciones.map(x => dichas.get(x.l) ?? 0));
      const nuevas = opciones.filter(x => (dichas.get(x.l) ?? 0) === usos), porHecho = {};
      for (const x of nuevas) porHecho[x.hecho] = (porHecho[x.hecho] ?? 0) + 1;
      escribe(f, dado.pesa(nuevas, y => y.interes / porHecho[y.hecho]));
    }
    avisos(dado, cielo);
  }

  /** Algunas figuras avisan de algo cuando salen al anochecer. Cada aviso, una sola vez. */
  function avisos(dado, cielo) {
    const quedan = OC.GENTES[cielo.pueblo].avisos.map(l => dado.baraja(l));
    for (const f of dado.baraja(cielo.figuras)) {
      if (f.hechos.siempre || f.altura < 22 || f.hecho === "estacion") continue;
      const aviso = quedan[OC.estacion(A.nochePara(f.ra - f.semiarco, 18)).i].pop();
      if (aviso) f.aviso = `Cuando ${f.corto.el} asoma al anochecer, ${aviso}.`;
    }
  }

  /* ---- Resumen ---- */

  OC.resumen = function resumen(cielo) {
    const n = cielo.figuras.length, lunas = cielo.lunas.map(l => l.nombre);
    const polar = cielo.estrellas.find(e => e.polar);
    return [
      `${n} constelaciones, nombradas por los ${cielo.gente.nombre}, ${OC.GENTES[cielo.gente.tipo].gente}.`,
      !lunas.length ? "No tiene luna." : lunas.length === 1 ? `Una luna, ${lunas[0]}.` : `${["Dos", "Tres", "Cuatro", "Cinco", "Seis"][lunas.length - 2]} lunas: ${OC.lista(lunas)}.`,
      polar ? `${polar.nombre} señala el norte.` : "Ninguna estrella señala el norte."
    ].join(" ");
  };

  /** La mejor noche del año (0 a 1) para verla: la que la pone en lo más alto a medianoche. */
  OC.mejorNoche = (f, cielo) => A.nochePara(f.ra, 24, cielo.desde);
  /** Y la estación en que cae, empiece cuando empiece el año. */
  OC.epoca = f => OC.estacion(A.nochePara(f.ra, 24));
})(globalThis.OC ??= {});
