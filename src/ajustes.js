// Los ajustes de un mundo: lo que se quiere decidir en vez de dejarlo salir de la semilla.
//
// Un mundo es su nombre, su semilla y sus ajustes. La semilla es un texto cualquiera; si no se
// pone ninguna, es el propio nombre. Un ajuste que no está quiere decir «lo que salga», así que
// un mundo sin ajustes es el de siempre. Todo cabe en la dirección de la página:
//
//   #Vado Alto, Toril&semilla=sorani-414&lunas=1&luna=Selene:30.4:12&noches=365
(function (OC) {
  "use strict";

  const LIMITES = OC.LIMITES = {
    latitud: [15, 70], tierra: [10, 75], pueblos: [8, 72], lunas: [0, 6], planetas: [0, 8], cometa: [0, 500], lluvias: [0, 6],
    figuras: [12, 40], polar: [0, 1], noches: [60, 800], era: [-99999, 99999], periodo: [3, 400]
  };
  const NOMBRES = { nombres: 72, gentes: 7, planeta: 8, semana: 14 };       // listas de nombres y cuántos caben
  const TEXTOS = ["semilla", "casa", "cola"];                               // cola: cómo se llama el cometa
  OC.EMPIEZA = ["primavera", "verano", "otoño", "invierno"];
  /** Lo que mide una luna, en grados de radio. */
  OC.TAMAÑOS = { chica: 0.45, mediana: 0.75, grande: 1.1, enorme: 1.7 };
  const ORDEN = ["semilla", "casa", "clima", "latitud", "tierra", "pueblos", "nombres", "gentes", "lunas", "luna", "planetas", "planeta", "cometa", "cola", "lluvias", "figuras", "polar", "noches", "era", "empieza", "meses", "semana"];

  /* ---- Dejar solo lo que vale ---- */

  const texto = (x, largo = 40) => String(x ?? "").replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, largo).trim();
  const vacio = x => x == null || x === "" || (typeof x === "number" && !Number.isFinite(x));
  const cifra = (x, [a, b], decimales = 0) => {
    if (vacio(x)) return null;
    const n = Number(typeof x === "string" ? x.replace(",", ".") : x), k = 10 ** decimales;
    return Number.isFinite(n) ? Math.max(a, Math.min(b, Math.round(n * k) / k)) : null;
  };
  /** Una lista sin huecos al final. Los de en medio cuentan: el segundo nombre es el del segundo. */
  const lista = (x, cuantos, saca) => { const l = (Array.isArray(x) ? x : []).slice(0, cuantos).map(saca); while (l.length && !l[l.length - 1]) l.pop(); return l.length ? l : null; };

  function luna(x) {
    if (!x || typeof x !== "object") return null;
    const l = { nombre: texto(x.nombre, 24), periodo: cifra(x.periodo, LIMITES.periodo, 3), llena: cifra(x.llena, [1, LIMITES.noches[1]], 2), tamaño: Object.hasOwn(OC.TAMAÑOS, x.tamaño ?? "") ? x.tamaño : null, tono: /^#[0-9a-f]{6}$/i.test(x.tono ?? "") ? x.tono.toLowerCase() : null };
    for (const k of Object.keys(l)) if (vacio(l[k])) delete l[k];
    return Object.keys(l).length ? l : null;
  }

  /** Unos ajustes limpios: solo lo que se conoce, dentro de sus límites y sin nada vacío. */
  OC.ajusta = function ajusta(pide) {
    const a = {}, x = pide ?? {}, pon = (k, v) => { if (!vacio(v)) a[k] = v; };
    for (const k of TEXTOS) pon(k, texto(x[k]).replace(/,/g, " ").replace(/\s+/g, " ").trim());
    if (OC.PUEBLOS.includes(x.clima)) a.clima = x.clima;
    for (const k of ["latitud", "tierra", "pueblos", "lunas", "planetas", "cometa", "lluvias", "figuras", "polar", "noches", "era"]) pon(k, cifra(x[k], LIMITES[k]));
    for (const [k, n] of Object.entries(NOMBRES)) pon(k, lista(x[k], n, y => texto(y, k === "nombres" ? 46 : 24).replace(/,/g, " ")));
    for (const k of ["nombres", "semana"]) if (a[k]) { const sin = a[k].filter(Boolean); if (sin.length) a[k] = sin; else delete a[k]; }
    if (a.semana?.length < 2) delete a.semana;
    pon("luna", lista(x.luna, LIMITES.lunas[1], luna));
    if (OC.EMPIEZA.includes(x.empieza) && x.empieza !== OC.EMPIEZA[0]) a.empieza = x.empieza;
    const meses = (lista(x.meses, 40, m => { const nombre = texto(m?.nombre, 30), dias = cifra(m?.dias, [1, 200]); return nombre && dias ? { nombre, dias } : null; }) ?? []).filter(Boolean);
    const suma = meses.reduce((s, m) => s + m.dias, 0);
    // Con meses propios, el año dura lo que sumen.
    if (suma >= LIMITES.noches[0] && suma <= LIMITES.noches[1]) { a.meses = meses; delete a.noches; }
    return a;
  };

  /* ---- Escribirlos en la dirección, y leerlos ---- */

  const cifrado = t => encodeURIComponent(t), claro = t => { try { return decodeURIComponent(t); } catch { return t; } };
  const sinCola = l => { while (l.length && l[l.length - 1] === "") l.pop(); return l; };

  /** Siempre en el mismo orden: dos mundos son el mismo si su código es el mismo. */
  OC.codigo = function codigo(ajustes) {
    const a = OC.ajusta(ajustes), s = [];
    for (const k of ORDEN) {
      if (!(k in a)) continue;
      const v = a[k], uno = k === "luna" ? l => (l ? sinCola([l.nombre ?? "", l.periodo ?? "", l.llena ?? "", l.tamaño ?? "", l.tono?.slice(1) ?? ""]).map(cifrado).join(":") : "") : k === "meses" ? m => `${cifrado(m.nombre)}:${m.dias}` : n => cifrado(n ?? "");
      s.push(`&${k}=${Array.isArray(v) ? v.map(uno).join(",") : cifrado(v)}`);
    }
    return s.join("");
  };

  const CLAVES = new RegExp(`&(?:${ORDEN.join("|")})=`), PAREJA = new RegExp(`&(${ORDEN.join("|")})=([^&]*)`, "g");
  /** Al revés: «Sitio, Mundo&lunas=2» → el nombre y sus ajustes. Acepta la dirección entera o lo que va detrás de la #. */
  OC.descifra = function descifra(enlace) {
    let t = String(enlace ?? "").trim();
    if (/^\S*:\/\/\S*#/.test(t)) t = t.slice(t.indexOf("#") + 1); else if (t[0] === "#") t = t.slice(1);
    const i = t.search(CLAVES), pide = {};
    if (i >= 0) for (const [, k, v] of t.slice(i).matchAll(PAREJA)) {
      pide[k] = k === "luna" ? v.split(",").map(l => { const [nombre, periodo, llena, tamaño, tono] = l.split(":").map(claro); return { nombre, periodo, llena, tamaño, tono: tono && `#${tono}` }; })
        : k === "meses" ? v.split(",").map(m => { const [nombre, dias] = m.split(":").map(claro); return { nombre, dias }; })
          : k in NOMBRES ? v.split(",").map(claro) : claro(v);
    }
    return { texto: claro(i < 0 ? t : t.slice(0, i)), ajustes: OC.ajusta(pide) };
  };
  /** Lo que va detrás de la # para volver a ese sitio de ese mundo. */
  OC.enlace = (texto, ajustes) => encodeURIComponent(texto).replace(/%2C/g, ",") + OC.codigo(ajustes);

  /* ---- Semillas ---- */

  /**
   * Una semilla nueva, que se pueda leer en voz alta: «sorani-414». Si el nombre del mundo ya
   * dice cómo es (Puerto Ciego tiene mar), se busca una que le vaya bien.
   */
  OC.semillaNueva = function semillaNueva(nombre = "", r = Math.random) {
    const pista = OC.pista(OC.normaliza(nombre));
    for (let n = 0; ; n++) {
      const s = `${OC.lengua(String(r()))().toLowerCase()}-${100 + Math.floor(r() * 900)}`;
      if (n > 200 || !pista || OC.pueblo(s) === pista) return s;
    }
  };
})(globalThis.OC ??= {});
