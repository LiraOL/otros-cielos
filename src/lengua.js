// Nombres propios: cada cielo tiene su lengua, y con ella se llaman sus estrellas y sus lunas.
(function (OC) {
  "use strict";

  // Principios y finales de sílaba, y vocales. «» quiere decir que no hay nada.
  const HABLAS = [
    { p: ["l", "m", "n", "r", "s", "v", "y", "d"], v: ["a", "e", "i", "o"], f: ["", "", "n", "l", "r", "s"] },
    { p: ["k", "t", "g", "r", "d", "b", "kr", "tr", "br", "gr"], v: ["a", "o", "u", "e"], f: ["", "k", "r", "n", "rk", "t"] },
    { p: ["z", "h", "sh", "q", "r", "m", "n", "d", "b", "f", "l"], v: ["a", "a", "i", "u"], f: ["", "", "r", "m", "n", "l", "d"] },
    { p: ["h", "v", "s", "sk", "st", "t", "r", "l", "n", "f"], v: ["a", "e", "i", "o", "ei"], f: ["", "r", "n", "l", "d", "rn", "ld"] },
    { p: ["p", "t", "k", "m", "n", "l", "h", "w"], v: ["a", "e", "i", "o", "u", "ai", "ao"], f: [""] },
    { p: ["p", "t", "c", "f", "l", "m", "n", "s", "v", "pl", "fl"], v: ["a", "e", "i", "o", "ia", "eo"], f: ["", "", "s", "n", "r"] },
    { p: ["x", "ch", "tl", "s", "z", "t", "m", "n", "p"], v: ["a", "e", "i", "o"], f: ["", "", "l", "n", "c"] }
  ];

  // Lo que no debe salir por casualidad en el nombre de una estrella.
  const MAL = /put|cul|cac|pene|mierd|poll|tet|tont|naz|negr|moro|sida|jod|foll|verg|zorr|maric|gay|pich|pij|choch|cag|mea|kkk|tits|cunt|fuck|shit|anal|^ano|ano$|^pis$|^pis|hitl|sudac/;

  /** Una lengua por clave. Con `canal`, otras palabras de la misma lengua. */
  OC.lengua = function lengua(clave, canal) {
    let dado = OC.azar(clave, "lengua");
    const habla = dado.elige(HABLAS);
    const principios = dado.baraja(habla.p).slice(0, Math.max(5, Math.ceil(habla.p.length * 0.7)));
    const vocales = dado.baraja(habla.v).slice(0, Math.max(3, habla.v.length - 1));
    const dichos = new Set();
    if (canal) dado = OC.azar(`${clave}|${canal}`, "lengua");

    return function nombre() {
      for (;;) {
        const silabas = dado.si(0.68) ? 2 : 3;
        let s = dado.si(0.22) ? "" : dado.elige(principios);
        for (let i = 0; i < silabas; i++) {
          if (i) s += dado.elige(principios);
          s += dado.elige(vocales);
          if (i === silabas - 1 || dado.si(0.25)) s += dado.elige(habla.f);
        }
        if (s.length < 4 || s.length > 9 || dichos.has(s) || MAL.test(s)) continue;
        if (/[^aeiou]{4}|[aeiou]{3}|(.)\1/.test(s)) continue;
        dichos.add(s);
        return s[0].toUpperCase() + s.slice(1);
      }
    };
  };

  /** Cómo se llama a sí misma una gente. Vale igual para una persona que para todas: los vehad. */
  OC.gentilicio = function gentilicio(clave) {
    const nombre = OC.lengua(clave, "gente");
    for (;;) { const n = nombre(); if (n.length <= 7 && !/s$/.test(n)) return n.toLowerCase(); }
  };

  /* ---- Sitios ---- */

  // Lo que el nombre deja adivinar del lugar: Puerto Ciego tiene mar y Valdehielo, nieve.
  const PISTAS = [
    ["hielo", /hielo|niev|nevad|glaciar|escarch|helad|invern|winter|frost|snow/],
    ["desierto", /desierto|duna|arena|oasis|\bsal\b|salar|\bsand/],
    ["bosque", /bosque|selva|pinar|robled|hayedo|encinar|arboleda|\bsoto|forest|wood/],
    ["mar", /\bmar(es|ina)?\b|\bmara|puerto|playa|\bcalas?\b|costa|\bislas?\b|faro|bahia|\bcabo|\bria\b|oceano|arrecife|harbou?r/],
    ["montaña", /monte|montañ|sierra|\bpeñ|\bpico|cumbre|\broca|risco|cerro|mount/],
    ["llano", /campo|\bllan[ou]|vega\b|prader|estepa|dehesa|\beras?\b|field/]
  ];
  OC.PUEBLOS = PISTAS.map(p => p[0]);
  OC.pista = clave => PISTAS.find(p => p[1].test(clave))?.[0] ?? null;
  OC.pueblo = clave => OC.pista(clave) ?? OC.azar(clave, "pueblo").elige(OC.PUEBLOS);

  const SITIOS = [["Vado", 0], ["Puerto", 0], ["Valle", 0], ["Monte", 0], ["Pozo", 0], ["Molino", 0], ["Cerro", 0], ["Páramo", 0], ["Faro", 0],
    ["Bosque", 0], ["Campo", 0], ["Torre", 1], ["Fuente", 1], ["Peña", 1], ["Ribera", 1], ["Villa", 1], ["Cala", 1], ["Laguna", 1], ["Isla", 1],
    ["Sierra", 1], ["Piedra", 1], ["Aldea", 1], ["Posada", 1]];
  const COMO = [["Hondo", "Honda"], ["Seco", "Seca"], ["Ciego", "Ciega"], ["Frío", "Fría"], ["Alto", "Alta"], ["Perdido", "Perdida"], ["Salado", "Salada"],
    ["Quebrado", "Quebrada"], ["Dormido", "Dormida"], ["Bermejo", "Bermeja"], ["Sordo", "Sorda"], ["Torcido", "Torcida"], ["Verde", "Verde"], ["Gris", "Gris"]];
  const DEQUE = ["de las Grullas", "del Herrero", "de la Sal", "del Eco", "de los Vientos", "de la Viuda", "del Último Farol", "sin Nombre", "de Enmedio",
    "de los Tres Hermanos", "de Nadie", "del Lobo", "de las Cenizas", "del Invierno", "de la Media Legua"];
  const JUNTOS = ["Aguasnegras", "Valdehielo", "Fuentesola", "Vadohondo", "Montelargo", "Rocasal", "Campolobo", "Bosquemudo", "Valdearena", "Altoviento",
    "Malpaso", "Casalejos", "Riosordo", "Peñaluna", "Cienpozos", "Tardenoche", "Pocaluz", "Trasmonte", "Marabajo", "Nuncallega"];

  /** Un sitio cualquiera, para quien no sabe adónde ir. */
  OC.sitio = function sitio(r = Math.random) {
    const elige = l => l[Math.floor(r() * l.length)];
    const x = r();
    if (x < 0.3) return elige(JUNTOS);
    const [n, g] = elige(SITIOS);
    return `${n} ${x < 0.65 ? elige(COMO)[g] : elige(DEQUE)}`;
  };
})(globalThis.OC ??= {});
