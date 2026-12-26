// Los mundos vistos de cerca: una bola pintada punto a punto según de qué sea, con su noche, su
// anillo y sus lunas. No hay ninguna imagen: cada una sale de su semilla.
(function (OC) {
  "use strict";
  const { TAU } = OC.astro;

  /* ---- Ruido en una esfera ---- */

  const suelto = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ s; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const curva = t => t * t * (3 - 2 * t), entre = (a, b, t) => a + (b - a) * t, tope = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const rampa = (x, a, b) => curva(tope((x - a) / (b - a)));
  function ruido(x, y, z, s) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = curva(x - i), v = curva(y - j), w = curva(z - k), q = (a, b, c) => suelto(i + a, j + b, k + c, s);
    return 2 * entre(entre(entre(q(0, 0, 0), q(1, 0, 0), u), entre(q(0, 1, 0), q(1, 1, 0), u), v), entre(entre(q(0, 0, 1), q(1, 0, 1), u), entre(q(0, 1, 1), q(1, 1, 1), u), v), w) - 1;
  }
  /** Ruido con detalle, más o menos entre -1 y 1. */
  function fino(x, y, z, s, n = 5) { let a = 0, f = 1, k = 0.5; for (let i = 0; i < n; i++) { a += k * ruido(x * f + 7.3 * i, y * f, z * f, s + i); f *= 2.07; k *= 0.52; } return a * 1.5; }
  /** Crestas: líneas finas que se cruzan, como grietas. De 0 a 1. */
  function grieta(x, y, z, s, n = 4) { let a = 0, f = 1, k = 0.55, suma = 0; for (let i = 0; i < n; i++) { const r = 1 - Math.abs(ruido(x * f, y * f + 3.1 * i, z * f, s + i)); a += k * r * r; suma += k; f *= 2.1; k *= 0.5; } return a / suma; }

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const color = Object.fromEntries(Object.entries({
    hondo: "#12365f", mar: "#1f5f92", orilla: "#4fa3b5", hierba: "#5c8a45", selva: "#2f6134", claro: "#7fa65a", tierra: "#a98d5c", monte: "#7d705f", nieve: "#f1f5f8", nube: "#ffffff",
    arena: "#d8a868", duna: "#efcf95", piedra: "#8f5f3f", hielo: "#dcebf3", azulado: "#9cc3da", brecha: "#5d86a3", costra: "#2a1a18", ceniza: "#4d3431", lava: "#ff6a1f", blanca: "#ffd57a",
    gris: "#9c948a", grisclaro: "#c4bcb0", grisoscuro: "#645d57", bilis: "#c9b455", humo: "#e8dc94", musgo: "#8d8f3f"
  }).map(([k, v]) => [k, rgb(v)]));
  const GASES = [["#c99a6b", "#f0dcb8", "#a8694a", "#fbeed6"], ["#6f8fc0", "#c5d8ee", "#4a639c", "#e8f0f8"], ["#a98bc0", "#e2d3ea", "#7a5b98", "#f4eaf4"], ["#7fae9c", "#d5e8d6", "#4f8379", "#eef6e6"], ["#c9b27a", "#f3e7c0", "#9a7f4b", "#fff7dd"]].map(l => l.map(rgb));

  /** Agua, tierra y nubes: lo que cambia es cuánta hay de cada cosa y de qué color. */
  function conMares(x, y, z, s, { nivel, verde, nubes }) {
    const alto = fino(x * 1.55, y * 1.55, z * 1.55, s, 6), h = alto - nivel, polo = Math.abs(y) + 0.09 * fino(x * 4, y * 4, z * 4, s + 40, 3);
    let c;
    if (h < 0) c = mezcla(color.orilla, mezcla(color.mar, color.hondo, tope(-h * 2.4 - 0.25)), tope(-h * 9));
    else {
      const seco = tope(0.5 + 1.3 * fino(x * 2.2, y * 2.2, z * 2.2, s + 20, 4) - verde + 0.7 * Math.exp(-(((Math.abs(y) - 0.4) / 0.17) ** 2)) * (1 - verde));
      c = mezcla(mezcla(color.selva, h > 0.12 ? color.claro : color.hierba, tope(0.5 + fino(x * 6, y * 6, z * 6, s + 30, 3))), color.tierra, seco);
      c = mezcla(c, color.monte, 0.85 * rampa(alto, 0.36, 0.6)); c = mezcla(c, color.nieve, rampa(alto, 0.62, 0.74));
    }
    c = mezcla(c, color.nieve, rampa(polo, 0.83, 0.9));
    const n = fino(x * 2.1 + 0.6 * ruido(x * 3, y * 3, z * 3, s + 60), y * 3.6, z * 2.1, s + 50, 5);
    return mezcla(c, color.nube, 0.85 * rampa(n, 0.32 - nubes, 0.75 - nubes));
  }

  // Cada uno recibe un punto de la esfera y devuelve [r, v, a] y, si brilla por sí mismo, cuánto.
  const PINTA = {
    continental: (x, y, z, s) => conMares(x, y, z, s, { nivel: 0.06, verde: 0.35, nubes: 0.12 }),
    maritimo: (x, y, z, s) => conMares(x, y, z, s, { nivel: 0.47, verde: 0.6, nubes: 0.22 }),
    boscoso: (x, y, z, s) => conMares(x, y, z, s, { nivel: -0.32, verde: 1.25, nubes: 0.02 }),
    desertico(x, y, z, s) {
      const h = fino(x * 1.8, y * 1.8, z * 1.8, s, 5), d = Math.sin(26 * (y + 0.25 * fino(x * 2, y * 2, z * 2, s + 9, 3)) + 5 * h), r = rampa(fino(x * 2.6, y * 2.6, z * 2.6, s + 5, 5), 0.05, 0.45);
      return mezcla(mezcla(color.arena, color.duna, tope(0.5 + h * 0.8 + 0.16 * d)), color.piedra, 0.85 * r);
    },
    congelado(x, y, z, s) {
      const h = fino(x * 1.7, y * 1.7, z * 1.7, s, 5), g = grieta(x * 2.3, y * 2.3, z * 2.3, s + 5, 4);
      return mezcla(mezcla(color.azulado, color.hielo, tope(0.62 + h)), color.brecha, 0.75 * rampa(g, 0.66, 0.86));
    },
    magma(x, y, z, s) {
      const h = fino(x * 2.2, y * 2.2, z * 2.2, s, 5), g = grieta(x * 1.9 + 0.3 * h, y * 1.9, z * 1.9 + 0.3 * h, s + 5, 5), v = rampa(g, 0.66, 0.9) + 0.75 * rampa(-h, 0.32, 0.6), c = mezcla(color.costra, color.ceniza, tope(0.5 + h));
      return [...mezcla(c, mezcla(color.lava, color.blanca, rampa(v, 0.7, 1.4)), tope(v)), tope(v)];
    },
    rocoso(x, y, z, s, hoyos) {
      let luz = 0.5 + 0.55 * fino(x * 1.5, y * 1.5, z * 1.5, s, 5) - 0.5 * rampa(fino(x * 1.1, y * 1.1, z * 1.1, s + 77, 3), 0.1, 0.4);
      for (const [a, b, c, r] of hoyos) { const d = Math.hypot(x - a, y - b, z - c) / r; if (d < 1.35) luz += d < 0.82 ? -0.2 + 0.12 * d : d < 1 ? 0.34 * ((d - 0.82) / 0.18) - 0.1 : 0.24 * (1.35 - d) / 0.35; }
      return luz < 0.5 ? mezcla(color.grisoscuro, color.gris, tope(luz * 2)) : mezcla(color.gris, color.grisclaro, tope(luz * 2 - 1));
    },
    gaseoso(x, y, z, s) {
      const p = GASES[s % GASES.length], q = y + 0.05 * fino(x * 2.5, y * 7, z * 2.5, s, 4), b = Math.sin(q * 17 + 2.2 * ruido(0, q * 5, 0, s + 1)), f = fino(x * 2.4 + 3 * q, y * 15, z * 2.4, s + 2, 4);
      let c = mezcla(mezcla(p[0], p[1], tope(0.5 + 0.55 * b + 0.3 * f)), mezcla(p[2], p[3], rampa(b + f, -0.7, 0.7)), tope(0.12 + Math.abs(0.5 * f + 0.35 * ruido(0, q * 11, 0, s + 3))));
      // Una tormenta que no se acaba nunca.
      const a = Math.atan2(x, z) - (((s >> 4) % 100) / 100 - 0.5) * 1.3, l = y + 0.32, d = Math.hypot(a / 0.27, l / 0.1) + 0.12 * f; if (d < 1.4) c = mezcla(c, mezcla(p[2], p[3], rampa(d, 0.5, 1.15) * 0.8 + 0.1 * Math.sin(d * 11 + 3 * Math.atan2(l * 2.7, a))), 0.85 * rampa(1.4 - d, 0, 0.45));
      return c;
    },
    venenoso(x, y, z, s) {
      const a = fino(x * 1.4, y * 2.2, z * 1.4, s, 4), n = fino(x * 1.6 + 1.3 * a, y * 3.4 + a, z * 1.6, s + 8, 5);
      return mezcla(mezcla(color.musgo, color.bilis, tope(0.62 + n)), color.humo, rampa(n + 0.5 * a, 0, 0.6));
    }
  };
  // Los que tienen aire llevan un borde de luz.
  const AIRE = { continental: [150, 205, 255], maritimo: [140, 205, 255], boscoso: [175, 225, 215], venenoso: [240, 230, 150], gaseoso: [255, 240, 220] };

  /** Los puntos de una bola vista de frente, con luz por todas partes. Devuelve los suyos y los que brillan a oscuras. */
  OC.pintaBola = function pintaBola({ aspecto, semilla, inclina = 0 }, lado, desde = 0, hasta = lado, dia = new Uint8ClampedArray(lado * lado * 4), noche = aspecto === "magma" ? new Uint8ClampedArray(lado * lado * 4) : null) {
    const f = PINTA[aspecto], R = lado / 2 - 1, s = semilla | 0, cs = Math.cos(inclina), sn = Math.sin(inclina), hoyos = [];
    if (aspecto === "rocoso") for (let i = 0; i < 46; i++) { const u = 2 * suelto(i, 1, 0, s) - 1, a = TAU * suelto(i, 2, 0, s), c = Math.sqrt(1 - u * u); hoyos.push([c * Math.cos(a), u, c * Math.sin(a), 0.05 + 0.3 * suelto(i, 3, 0, s) ** 3]); }
    for (let j = desde; j < hasta; j++) for (let i = 0; i < lado; i++) {
      const u = (i + 0.5 - lado / 2) / R, v = (lado / 2 - j - 0.5) / R, d = Math.hypot(u, v), k = (j * lado + i) * 4; if (d > 1 + 1 / R) continue;
      const z = Math.sqrt(Math.max(0, 1 - d * d)), x = u * cs + v * sn, y = v * cs - u * sn, c = f(x, y, z, s, hoyos), borde = tope((1 - d) * R + 0.5), sombra = 0.72 + 0.28 * Math.sqrt(z);
      dia[k] = c[0] * sombra; dia[k + 1] = c[1] * sombra; dia[k + 2] = c[2] * sombra; dia[k + 3] = 255 * borde;
      if (noche) { noche[k] = c[0]; noche[k + 1] = c[1]; noche[k + 2] = c[2]; noche[k + 3] = 255 * borde * c[3]; }
    }
    return { dia, noche };
  };

  /* ---- Guardar las que ya están pintadas ---- */

  const lienzo = (w, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const LADOS = [40, 120, 420], hechas = new Map();
  class Bola {
    constructor(como, tinte) { this.como = como; this.tinte = tinte; this.capas = []; }
    #cierra(n, { dia, noche }) {
      const lado = LADOS[n], pon = d => { const c = lienzo(lado); c.getContext("2d").putImageData(new ImageData(d, lado, lado), 0, 0); return c; }, c = { dia: pon(dia), noche: noche && pon(noche) };
      if (this.tinte) { const x = c.dia.getContext("2d"); x.globalCompositeOperation = "multiply"; x.fillStyle = this.tinte; x.fillRect(0, 0, lado, lado); x.globalCompositeOperation = "screen"; x.globalAlpha = 0.34; x.fillRect(0, 0, lado, lado); x.globalAlpha = 1; x.globalCompositeOperation = "destination-in"; x.drawImage(pon(dia), 0, 0); }
      this.capas[n] = c;
    }
    /** La que vaya bien para ese radio, en puntos de pantalla. La grande se pinta a ratos, para no parar la imagen. */
    para(r) {
      const n = r < 18 ? 0 : r < 62 ? 1 : 2;
      if (n < 2) { if (!this.capas[n]) this.#cierra(n, OC.pintaBola(this.como, LADOS[n])); return this.capas[n]; }
      if (this.capas[2]) return this.capas[2];
      const o = this.obra ??= { fila: 0 }, lado = LADOS[2], hasta = performance.now() + 9;
      while (o.fila < lado && performance.now() < hasta) { Object.assign(o, OC.pintaBola(this.como, lado, o.fila, Math.min(lado, o.fila + 6), o.dia, o.noche ?? undefined)); o.fila += 6; }
      if (o.fila >= lado) { this.#cierra(2, o); this.obra = null; return this.capas[2]; }
      return this.para(40);
    }
    /** Si todavía se está pintando con detalle. */
    get aMedias() { return !!this.obra; }
  }
  /** `tinte`: un color que se le echa por encima, para las lunas que ya tenían el suyo. */
  OC.bola = function bola({ aspecto, semilla, inclina }, tinte = null) {
    const k = `${aspecto}|${semilla}|${tinte}`; let b = hechas.get(k);
    if (!b) { hechas.set(k, b = new Bola({ aspecto, semilla, inclina }, tinte)); if (hechas.size > 90) hechas.delete(hechas.keys().next().value); }
    return b;
  };

  /** La parte que tiene luz, con el sol a la derecha. Hay una por cada fase, de nueva a llena. */
  const PASOS = 60, fases = [];
  function conLuz(llena) {
    const n = Math.round(Math.acos(tope(2 * llena - 1, -1, 1)) / Math.PI * PASOS);
    return fases[n] ??= (() => {
      const lado = 128, c = lienzo(lado), x = c.getContext("2d"), d = x.createImageData(lado, lado), a = n / PASOS * Math.PI, sa = Math.sin(a), ca = Math.cos(a);
      for (let j = 0; j < lado; j++) for (let i = 0; i < lado; i++) {
        // Un poco más grande que la bola: el borde ya lo recorta ella.
        const u = (i + 0.5) / lado * 2 - 1, v = (j + 0.5) / lado * 2 - 1, r = Math.hypot(u, v), k = r > 1 ? 1 / r : 1, z = Math.sqrt(Math.max(0, 1 - (k * r) ** 2)), l = u * k * sa + z * ca;
        d.data[(j * lado + i) * 4 + 3] = 255 * rampa(l, -0.07, 0.2) * (0.42 + 0.58 * tope(l * 1.25) ** 0.6);
      }
      x.putImageData(d, 0, 0); return c;
    })();
  }

  /* ---- Dibujar ---- */

  let taller = null;
  /**
   * Un astro redondo en un lienzo. `giro` es hacia dónde le queda el sol y `llena`, cuánto se le ve
   * con luz. `fondo` (0 a 1) tapa lo que haya detrás también por la parte oscura; `d`, puntos por píxel.
   */
  OC.pintaOrbe = function pintaOrbe(x, bola, cx, cy, r, { giro = 0, llena = 1, alfa = 1, fondo = 0, d = 1 } = {}) {
    const capa = bola.para(r * d), lado = Math.min(1000, Math.max(4, Math.ceil(2 * r * d)));
    taller ??= lienzo(64); if (taller.width < lado) taller.width = taller.height = lado;
    const t = taller.getContext("2d"), antes = x.globalAlpha; t.globalCompositeOperation = "source-over"; t.clearRect(0, 0, lado, lado); t.imageSmoothingQuality = "high"; t.drawImage(capa.dia, 0, 0, lado, lado);
    t.globalCompositeOperation = "destination-in"; t.save(); t.translate(lado / 2, lado / 2); t.rotate(giro); t.drawImage(conLuz(llena), -lado * 0.51, -lado * 0.51, lado * 1.02, lado * 1.02); t.restore();
    if (fondo > 0) { x.globalAlpha = antes * alfa * fondo; x.fillStyle = "#04060a"; x.beginPath(); x.arc(cx, cy, Math.max(0.5, r - 0.4), 0, TAU); x.fill(); x.globalAlpha = antes * alfa * fondo * 0.09; x.drawImage(capa.dia, cx - r, cy - r, 2 * r, 2 * r); }
    x.globalAlpha = antes * alfa; x.drawImage(taller, 0, 0, lado, lado, cx - r, cy - r, 2 * r, 2 * r);
    if (capa.noche) { x.globalAlpha = antes * alfa * 0.8; x.drawImage(capa.noche, cx - r, cy - r, 2 * r, 2 * r); }
    const aire = AIRE[bola.como.aspecto];
    if (aire && fondo > 0 && r > 5) {
      const g = x.createRadialGradient(cx, cy, r * 0.86, cx, cy, r * 1.1), c = aire.join(","), lx = cx + Math.cos(giro) * r * 0.55 * (1 - llena), ly = cy + Math.sin(giro) * r * 0.55 * (1 - llena);
      g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(0.56, `rgba(${c},.34)`); g.addColorStop(1, `rgba(${c},0)`);
      x.save(); x.beginPath(); x.arc(lx, ly, r * 1.1, 0, TAU); x.clip(); x.globalAlpha = antes * alfa * fondo * (0.3 + 0.7 * llena); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r * 1.1, 0, TAU); x.fill(); x.restore();
    }
    x.globalAlpha = antes;
  };

  /** Medio anillo: el de detrás o el de delante. Piedras y polvo en bandas. */
  function medioAnillo(x, p, cx, cy, r, delante, alfa) {
    const N = 15, s = p.semilla | 0, antes = x.globalAlpha;
    x.save(); x.translate(cx, cy); x.rotate(-p.inclina); x.beginPath(); x.rect(-3 * r, delante ? 0 : -3 * r, 6 * r, 3 * r); x.clip(); x.scale(1, p.abre);
    x.lineWidth = r * 0.98 / N; x.strokeStyle = "#d9c9ae";
    for (let i = 0; i < N; i++) { const k = 1.38 + 0.94 * i / N, w = suelto(i, 5, 0, s); x.globalAlpha = antes * alfa * (i === 9 ? 0.04 : 0.14 + 0.46 * w); x.beginPath(); x.arc(0, 0, r * k, 0, TAU); x.stroke(); }
    if (r > 9) { x.fillStyle = "#fff3dc"; for (let i = 0; i < Math.min(420, r * 9); i++) { const a = TAU * suelto(i, 6, 0, s), k = r * (1.36 + 0.98 * suelto(i, 7, 0, s)), t = Math.max(0.5, r * 0.011 * (0.5 + 1.4 * suelto(i, 8, 0, s))); x.globalAlpha = antes * alfa * (0.25 + 0.6 * suelto(i, 9, 0, s)); x.fillRect(k * Math.cos(a) - t / 2, k * Math.sin(a) - t / 2 / p.abre, t, t / p.abre); } }
    x.restore(); x.globalAlpha = antes;
  }

  /** Lo que mide una luna al lado de su planeta. Las lunas no crecen con él: al lado de uno enorme se ven más pequeñas. */
  const DE_LUNA = { chica: 0.1, mediana: 0.16, grande: 0.25, enorme: 0.4 };
  /** Dónde están las lunas de un planeta, en radios suyos, vistas de lado: x, y, y si pasan por delante. */
  OC.lunasDe = (p, dias) => p.lunas.map((l, i) => { const a = TAU * (dias / l.periodo + l.fase), px = l.radio * Math.cos(a), py = l.radio * Math.sin(a) * p.abre, c = Math.cos(-p.inclina), s = Math.sin(-p.inclina); return { l, i, x: px * c - py * s, y: px * s + py * c, delante: Math.sin(a) > 0, r: DE_LUNA[l.tamaño] * Math.pow(5 / p.tamaño, 0.7) }; });

  /** Un planeta entero: con su anillo y, si se dan los días que van, con sus lunas. Devuelve dónde ha quedado cada una. */
  OC.pintaPlaneta = function pintaPlaneta(x, p, cx, cy, r, { dias = null, alfa = 1, fondo = 0, minima = 0.7, ...luz } = {}) {
    const bola = OC.bola(p), lunas = dias == null || r < 3.4 ? [] : OC.lunasDe(p, dias), puestas = [];
    const pon = delante => { for (const m of lunas) if (m.delante === delante) { const q = [cx + m.x * r, cy + m.y * r, Math.max(minima, m.r * r)]; puestas.push([m.l, ...q]); if (q[2] < 1.7) { x.globalAlpha = alfa * 0.9; x.fillStyle = OC.ASPECTOS[m.l.aspecto].tono; x.beginPath(); x.arc(q[0], q[1], q[2], 0, TAU); x.fill(); x.globalAlpha = 1; } else OC.pintaOrbe(x, OC.bola(m.l, m.l.tinte), ...q, { ...luz, alfa, fondo }); } };
    pon(false); if (p.cinturon === "anillo") medioAnillo(x, p, cx, cy, r, false, alfa * 0.8);
    OC.pintaOrbe(x, bola, cx, cy, r, { ...luz, alfa, fondo });
    if (p.cinturon === "anillo") medioAnillo(x, p, cx, cy, r, true, alfa); pon(true);
    return puestas;
  };

  /** Un sol: el disco, los bordes más oscuros y la corona. */
  OC.pintaSol = function pintaSol(x, s, cx, cy, r, alfa = 1) {
    const c = rgb(s.tono), t = c.join(","), claro = mezcla(c, [255, 255, 255], 0.72).map(Math.round).join(","), antes = x.globalAlpha;
    x.globalAlpha = antes * alfa;
    const h = x.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 4.6); h.addColorStop(0, `rgba(${t},.5)`); h.addColorStop(0.18, `rgba(${t},.19)`); h.addColorStop(0.5, `rgba(${t},.05)`); h.addColorStop(1, `rgba(${t},0)`);
    x.globalCompositeOperation = "lighter"; x.fillStyle = h; x.beginPath(); x.arc(cx, cy, r * 4.6, 0, TAU); x.fill(); x.globalCompositeOperation = "source-over";
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgb(${claro})`); g.addColorStop(0.6, `rgb(${mezcla(c, [255, 255, 255], 0.4).map(Math.round).join(",")})`); g.addColorStop(1, `rgb(${t})`);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.globalAlpha = antes;
  };
})(globalThis.OC ??= {});
