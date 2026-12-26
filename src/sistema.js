// El sistema: cuántos soles hay, cómo es cada planeta de cerca, qué lunas tiene y por dónde
// andan los asteroides.
//
// Las órbitas están en errantes.js. Aquí todo sale de tiradas aparte, así que ponerle un anillo
// a un planeta no mueve ni una estrella, ni a los demás planetas.
(function (OC) {
  "use strict";
  const A = OC.astro, { TAU, G } = A;

  /* ---- De qué puede ser un mundo ---- */

  // `dice` sigue a «Es un mundo…». `tono` es el color con que se ve brillar de lejos.
  OC.ASPECTOS = {
    boscoso: { nombre: "Boscoso", dice: "cubierto de bosque", tono: "#c4e3b5" },
    maritimo: { nombre: "Marítimo", dice: "casi todo agua", tono: "#b8d8ff" },
    continental: { nombre: "Continental", dice: "con mares y continentes", tono: "#cfe3f2" },
    desertico: { nombre: "Desértico", dice: "de arena y piedra", tono: "#ffd49a" },
    congelado: { nombre: "Congelado", dice: "helado de parte a parte", tono: "#e6f3ff" },
    magma: { nombre: "De magma", dice: "de roca fundida", tono: "#ff9a72" },
    rocoso: { nombre: "Rocoso", dice: "de roca pelada", tono: "#ddd0c2" },
    gaseoso: { nombre: "Gaseoso", dice: "de gas, sin suelo donde pisar", tono: "#ffe3bd" },
    venenoso: { nombre: "Venenoso", dice: "tapado por nubes que no se pueden respirar", tono: "#f1f0a0" }
  };
  /** Una luna puede ser de todo menos de gas. */
  OC.DE_LUNA = Object.keys(OC.ASPECTOS).filter(k => k !== "gaseoso");
  /** El cinturón de asteroides: ninguno, alrededor del planeta o dando vueltas al sol detrás de él. */
  OC.CINTURONES = { no: "No", anillo: "Sí, alrededor", asteroides: "Sí, tras su órbita" };

  // `ocaso` es el color que deja en el cielo al ponerse.
  OC.ESTRELLA = {
    roja: { nombre: "Roja", sol: "rojo", tono: "#ff7a52", ocaso: [255, 96, 66] },
    naranja: { nombre: "Naranja", sol: "naranja", tono: "#ffa95e", ocaso: [255, 138, 84] },
    amarilla: { nombre: "Amarilla", sol: "amarillo", tono: "#ffe08a", ocaso: [255, 176, 120] },
    blanca: { nombre: "Blanca", sol: "blanco", tono: "#fff8ee", ocaso: [255, 216, 190] },
    azul: { nombre: "Azul", sol: "azul", tono: "#a9c8ff", ocaso: [164, 186, 255] }
  };
  /** Lo que mide un sol, en grados de radio. Los tamaños se llaman como los de las lunas. */
  const DE_SOL = { chica: 0.45, mediana: 0.75, grande: 1.25, enorme: 2 };
  const TALLA = { chica: " pequeño", mediana: "", grande: " grande", enorme: " enorme" };

  /* ---- Lo que sale de la semilla ---- */

  // El aspecto va con el color que el planeta ya tenía en el cielo.
  const POR_TONO = {
    "#ffe7c2": { desertico: 3, gaseoso: 2, rocoso: 2 }, "#ffb096": { magma: 3, desertico: 2, rocoso: 2 }, "#dce6ff": { congelado: 3, maritimo: 2, gaseoso: 1 },
    "#fff1ad": { venenoso: 3, gaseoso: 2, desertico: 2 }, "#cdebd9": { boscoso: 2, continental: 2, maritimo: 1, gaseoso: 1 }, "#f3d6ff": { gaseoso: 3, congelado: 1, rocoso: 1, venenoso: 1 }
  };
  function aspectoDe(dado, e, tamaño) {
    const r = e.radio, templado = r > 0.6 && r < 1.9 ? 1.4 : 0.35;
    const k = { magma: r < 0.8 ? 2 : 0.4, congelado: r > 1.3 ? 1.6 : 0.15, gaseoso: tamaño > 6 ? 4 : tamaño > 4 ? 0.7 : 0, rocoso: tamaño < 5 ? 1.6 : 0.5, maritimo: templado, boscoso: templado, continental: templado };
    const pesos = POR_TONO[e.tono] ?? { rocoso: 1 };
    return dado.pesa(Object.keys(pesos), x => pesos[x] * (k[x] ?? 1));
  }
  /** Lo que hace distinto a un astro de otro del mismo aspecto: su dibujo y lo ladeado que está. Va con su semilla, así que se lo lleva si cambia de órbita. */
  const porte = semilla => { const dado = OC.azar(`dibujo ${semilla}`, "porte"); return { semilla, inclina: dado.entre(-0.55, 0.55), abre: dado.entre(0.16, 0.4) }; };

  function luna(semilla, j, lejos, anillo, pide = {}) {
    const dado = OC.azar(`dibujo ${semilla}`, `luna ${j}`), pesos = { rocoso: 5, congelado: lejos ? 4 : 0.6, desertico: 1.2, magma: 0.7, maritimo: 0.4, boscoso: 0.3, venenoso: 0.4 };
    const aspecto = dado.pesa(Object.keys(pesos), x => pesos[x]), tamaño = dado.pesa(["chica", "mediana", "grande"], x => ({ chica: 5, mediana: 3, grande: 1 })[x]), radio = (anillo ? 2.75 : 1.8) + j * 0.72 + dado.entre(0, 0.4);
    return { aspecto: pide?.aspecto ?? aspecto, tamaño: pide?.tamaño ?? tamaño, radio, periodo: 1.3 * Math.pow(radio, 1.5), fase: dado.r(), semilla: dado.ent(1e9), suyo: pide?.nombre ?? null };
  }

  /**
   * Cómo es de cerca un planeta. `crudo` es lo que brilla por sí mismo, sin contar la distancia:
   * los que brillan más son los más grandes. `puesto` dice cuál es, contando desde el nuestro.
   */
  OC.viste = function viste(cielo, e, puesto, crudo, pide) {
    const clave = `${cielo.claveMundo}|${puesto}`, dado = OC.azar(clave, "orbe"), p = pide ?? {};
    const sale = Math.max(1, Math.min(10, 1 + Math.round((0.4 - crudo) / 3.6 * 9))), tamaño = p.tamaño ?? sale, suyo = aspectoDe(dado, e, tamaño), aspecto = p.aspecto ?? suyo;
    const a = dado.r(), b = dado.r(), c = dado.r(), cinturon = p.cinturon ?? (a < (aspecto === "gaseoso" ? 0.45 : 0.07) ? "anillo" : b < 0.12 ? "asteroides" : "no");
    const cuantas = p.lunas ?? (tamaño > 6 ? 2 + Math.floor(c * 4) : tamaño > 3 ? Math.floor(c * 2.6) : Math.floor(c * 1.5));
    const semilla = p.dibujo ?? OC.azar(clave, "porte").ent(1e9), lunas = Array.from({ length: cuantas }, (_, j) => luna(semilla, j, e.radio > 1, cinturon === "anillo", p.luna?.[j]));
    return {
      ...e, ...porte(semilla), aspecto, tamaño, cinturon, lunas, suyo: p.nombre ?? null, tono: p.aspecto ? OC.ASPECTOS[aspecto].tono : e.tono,
      brillo: e.brillo - (p.tamaño ? 5 * Math.log10(tamaño / sale) : 0)       // más grande, más brilla
    };
  };

  /** Los soles, nuestro propio mundo, los asteroides y los nombres de las lunas de los demás. */
  OC.ponSistema = function ponSistema(cielo) {
    const { ajustes: aj, claveMundo: clave } = cielo, dado = OC.azar(clave, "soles");
    const sol = i => { const { tipo = "amarilla", tamaño = "mediana" } = aj.sol?.[i] ?? {}; return { i, tipo, tamaño, radio: DE_SOL[tamaño] * G, tono: OC.ESTRELLA[tipo].tono, ocaso: OC.ESTRELLA[tipo].ocaso }; };
    cielo.soles = Array.from({ length: aj.soles ?? 1 }, (_, i) => sol(i));
    // Las parejas dan vueltas deprisa; las parejas de parejas, despacio. En años.
    cielo.vals = [dado.entre(9, 17), dado.entre(11, 21), dado.entre(52, 95)].map(n => ({ periodo: n / cielo.noches, fase: dado.r() }));

    const nuestro = OC.azar(clave, "orbe");
    cielo.nuestro = { puesto: cielo.errantes.filter(e => e.dentro).length + 1, radio: 1, tamaño: aj.talla ?? 4 + nuestro.ent(3), cinturon: aj.cinturon ?? "no", ...porte(OC.azar(clave, "porte").ent(1e9)) };

    // Los nombres van con el planeta: si se quita otro, sus lunas se siguen llamando igual.
    for (const e of cielo.errantes) { const nombre = OC.lengua(`${clave}|${e.semilla}`, "lunas de otros"), ya = new Set(); for (const l of e.lunas) { let n; do n = nombre(); while (ya.has(n)); ya.add(n); l.nombre = l.suyo ?? n; } }

    const todos = OC.planetas(cielo);
    cielo.rocas = todos.flatMap((p, i) => {
      if (p.cinturon !== "asteroides") return [];
      const sigue = todos[i + 1]?.radio, radio = sigue ? Math.sqrt(p.radio * sigue) : p.radio * 1.55, ancho = sigue ? 0.26 * (sigue - p.radio) / radio : 0.12, d = OC.azar(clave, `rocas ${i}`);
      return [{ tras: i, radio, piedras: Array.from({ length: 190 }, () => { const r = radio * (1 + ancho * Math.max(-1, Math.min(1, 0.45 * d.normal()))); return { radio: r, periodo: Math.pow(r, 1.5), fase: d.r(), ladeo: 3.4 * G * d.normal(), nodo: d.entre(0, TAU), luz: d.entre(0.35, 1) }; }) }];
    });
  };

  /** Todos los planetas en orden desde el sol, con el nuestro en su sitio. */
  OC.planetas = cielo => { const l = [...cielo.errantes]; l.splice(cielo.nuestro.puesto - 1, 0, cielo.nuestro); return l; };

  /* ---- Los soles ---- */

  const SEPARA = 1.4;          // cuánto más lejos están de lo que haría falta para tocarse
  /** Dónde está cada uno respecto al centro de todos: a lo largo del camino del sol, a lo ancho y hacia el fondo. */
  OC.bailan = function bailan(cielo, t) {
    const S = cielo.soles, sitio = S.map(() => [0, 0, 0]);
    // Dos grupos giran uno alrededor del otro. El que más pesa se mueve menos.
    const gira = (a, b, { periodo, fase }) => {
      const pesa = g => g.reduce((s, i) => s + S[i].radio ** 1.5, 0), ocupa = g => Math.max(...g.map(i => Math.hypot(...sitio[i]) + S[i].radio)), sep = SEPARA * (ocupa(a) + ocupa(b)), A_ = TAU * (t / periodo + fase), total = pesa(a) + pesa(b);
      for (const [g, k] of [[a, pesa(b) / total], [b, -pesa(a) / total]]) for (const i of g) { sitio[i][0] += k * sep * Math.cos(A_); sitio[i][1] += k * sep * 0.35 * Math.sin(A_); sitio[i][2] += k * sep * Math.sin(A_); }
    };
    const [v0, v1, v2] = cielo.vals;
    if (S.length > 1) gira([0], [1], v0);
    if (S.length > 3) gira([2], [3], v1);
    if (S.length > 2) gira([0, 1], S.length > 3 ? [2, 3] : [2], v2);
    return S.map((s, i) => ({ ...s, x: sitio[i][0], y: sitio[i][1], z: sitio[i][2] }));
  };
  /** Los soles en el cielo, del más lejano al más cercano. */
  OC.dondeSoles = function dondeSoles(cielo, t) {
    const lon = A.sol(t + cielo.desde), ce = Math.cos(A.INCLINACION), se = Math.sin(A.INCLINACION);
    return OC.bailan(cielo, t).map(s => { const l = lon + s.x, c = Math.cos(s.y), x = Math.cos(l) * c, y = Math.sin(l) * c, z = Math.sin(s.y); return { ...s, v: [x, y * ce - z * se, y * se + z * ce] }; }).sort((a, b) => b.z - a.z);
  };

  /** «Dos soles, rojo grande y azul pequeño.» Del sol de siempre no se dice nada. */
  OC.deSoles = function deSoles(cielo) {
    const { soles: s, ajustes: aj } = cielo, uno = x => `${OC.ESTRELLA[x.tipo].sol}${TALLA[x.tamaño]}`;
    if (s.length === 1) return aj.sol?.[0] ? `Un sol ${uno(s[0])}.` : "";
    const cuantos = `${["Dos", "Tres", "Cuatro"][s.length - 2]} soles`, todos = s.map(uno);
    if (new Set(todos).size === 1) return `${cuantos} ${todos[0].split(" ").map(p => p + (/l$/.test(p) ? "es" : "s")).join(" ")}.`;
    return `${cuantos}: ${OC.lista(todos)}.`;
  };

  /* ---- Decirlo con palabras ---- */

  /** «Es un mundo de roca fundida, de tamaño 7, con anillo y tres lunas.» */
  OC.deCerca = function deCerca(p) {
    const n = p.lunas.length, trae = [p.cinturon === "anillo" ? "un anillo de asteroides" : "", n ? (n === 1 ? "una luna" : `${OC.enLetra(n)} lunas`) : ""].filter(Boolean);
    return `Es un mundo ${OC.ASPECTOS[p.aspecto].dice}, de tamaño ${p.tamaño}${trae.length ? `, con ${OC.lista(trae)}` : ""}.${p.cinturon === "asteroides" ? " Más allá de su órbita hay asteroides." : ""}`;
  };

  /**
   * De qué es el mundo donde se vive. No es un ajuste suyo: sale de cuánta tierra firme hay y de
   * dónde está el pueblo principal, que es lo que se ve en el mapa.
   */
  OC.DE_AQUI = { continental: { clima: "llano", tierra: 45 }, maritimo: { clima: "mar", tierra: 16 }, boscoso: { clima: "bosque", tierra: 50 }, desertico: { clima: "desierto", tierra: 68 }, congelado: { clima: "hielo", tierra: 45 } };
  OC.aspectoDeAqui = mundo => (mundo.tierra.parte < 0.24 ? "maritimo" : { desierto: "desertico", hielo: "congelado", bosque: "boscoso" }[mundo.casa.pueblo] ?? "continental");
})(globalThis.OC ??= {});
