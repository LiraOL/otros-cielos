// La carta estelar: el cielo entero en una hoja, en SVG, para descargar o imprimir.
// Es un planisferio visto desde dentro: el polo en el centro y el horizonte sur en el borde.
(function (OC) {
  "use strict";
  const A = OC.astro, { TAU, G } = A;
  const W = 1000, H = 1320, CX = 500, CY = 668, R = 424;
  const n1 = x => Math.round(x * 10) / 10;
  const limpia = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /** De una dirección del cielo a un punto de la carta. */
  const lugar = lat => v => {
    const r = R * (Math.PI / 2 - A.dec(v)) / (Math.PI - lat), a = A.ra(v);
    return [CX + r * Math.sin(a), CY - r * Math.cos(a), r];
  };
  OC.lugarEnCarta = lugar;

  const choca = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  function cruza(p, q, c) {        // ¿pasa la línea p-q por la caja c?
    for (let t = 0; t <= 1; t += 0.1) { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; if (x > c[0] && x < c[2] && y > c[1] && y < c[3]) return true; }
    return false;
  }

  OC.carta = function carta(cielo, { oscura = false } = {}) {
    const p = OC.PALETAS[cielo.paleta], tinta = oscura ? p.tinta : p.lejos, papel = oscura ? p.alto : "#ffffff", vivo = oscura ? p.acento : p.lejos;
    const lat = cielo.latitud, en = lugar(lat), s = [], borde = lat - Math.PI / 2;
    const pon = (...t) => s.push(...t);

    pon(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${limpia(OC.LETRA_CARTA)}" fill="${tinta}">`);
    const ajeno = cielo.propio ? "" : cielo.nombreMundo, entero = cielo.nombre + (ajeno ? `, ${ajeno}` : "");
    pon(`<title>El cielo de ${limpia(entero)}</title>`, `<rect width="${W}" height="${H}" fill="${papel}"/>`);
    pon(`<clipPath id="disco"><circle cx="${CX}" cy="${CY}" r="${R}"/></clipPath>`);

    // Título
    const largo = cielo.nombre.length, cuerpo = largo > 26 ? 40 : largo > 18 ? 50 : 62;
    pon(`<text x="${CX}" y="62" text-anchor="middle" font-size="22" opacity=".75">${ajeno ? `En el mundo de ${limpia(ajeno)}, el cielo de` : "El cielo de"}</text>`);
    pon(`<text x="${CX}" y="${66 + cuerpo}" text-anchor="middle" font-size="${cuerpo}" font-style="italic" fill="${vivo}">${limpia(cielo.nombre)}</text>`);

    // Franja blanca: dos anillos, el de dentro más denso
    pon(`<g clip-path="url(#disco)">`);
    for (const [k, o] of [[1.15, 0.055], [0.7, 0.06], [0.35, 0.05]]) {
      const lado = x => Array.from({ length: 240 }, (_, i) => { const l = i / 240 * TAU, q = en(cielo.franja.punto(l, x * k * cielo.franja.medio(l))); return `${n1(q[0])} ${n1(q[1])}`; }).join("L");
      pon(`<path d="M${lado(1)}ZM${lado(-1)}Z" fill-rule="evenodd" opacity="${o * (oscura ? 1.7 : 1)}"/>`);
    }
    pon(`</g>`);

    // Marco, estaciones y círculos que ayudan a leer la carta
    pon(`<g fill="none" stroke="${tinta}"><circle cx="${CX}" cy="${CY}" r="${R}" stroke-width="1.6"/><circle cx="${CX}" cy="${CY}" r="${R + 34}" stroke-width=".8"/>`);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, x = Math.sin(a), y = -Math.cos(a), l = i % 3 ? 7 : 34;
      pon(`<path d="M${n1(CX + R * x)} ${n1(CY + R * y)}L${n1(CX + (R + l) * x)} ${n1(CY + (R + l) * y)}" stroke-width=".8"/>`);
    }
    const siempre = R * lat / (Math.PI - lat), encima = R * (Math.PI / 2 - lat) / (Math.PI - lat);
    pon(`<circle cx="${CX}" cy="${CY}" r="${n1(siempre)}" stroke-width=".9" stroke-dasharray="2 5" opacity=".7"/>`);
    if (Math.abs(encima - siempre) > 14) pon(`<circle cx="${CX}" cy="${CY}" r="${n1(encima)}" stroke-width=".9" stroke-dasharray="9 5" opacity=".45"/>`);
    pon(`</g><path d="M${CX - 5} ${CY}h10M${CX} ${CY - 5}v10" stroke="${tinta}" stroke-width=".9"/>`);

    // Cada estación ocupa el cuarto de carta que está en lo más alto a medianoche.
    ["otoño", "invierno", "primavera", "verano"].forEach((e, i) => {
      const abajo = i === 1 || i === 2, r = R + (abajo ? 23 : 11), a0 = i / 4 * TAU, a1 = a0 + TAU / 4, [d, h] = abajo ? [a1, a0] : [a0, a1];
      const q = a => `${n1(CX + r * Math.sin(a))} ${n1(CY - r * Math.cos(a))}`;
      pon(`<path id="e${i}" fill="none" d="M${q(d)}A${r} ${r} 0 0 ${abajo ? 0 : 1} ${q(h)}"/><text font-size="17" letter-spacing="1"><textPath href="#e${i}" startOffset="50%" text-anchor="middle">${e}</textPath></text>`);
    });

    // Líneas y estrellas
    const figs = cielo.figuras.map(f => ({ f, q: f.estrellas.map(e => en(e.v)) }));
    pon(`<g stroke="${tinta}" stroke-width="1.15" opacity=".62">`);
    const lineas = [];
    for (const { f, q } of figs) for (const [a, b] of f.aristas) { lineas.push([q[a], q[b], f]); pon(`<path d="M${n1(q[a][0])} ${n1(q[a][1])}L${n1(q[b][0])} ${n1(q[b][1])}"/>`); }
    pon(`</g><g stroke="${papel}" stroke-width="1.1">`);
    const vistas = cielo.estrellas.filter(e => e.m < 5 && A.dec(e.v) > borde + 1.2 * G).map(e => ({ e, q: en(e.v), r: 0.85 + 0.98 * Math.max(0, 5 - e.m) ** 1.02 }));
    for (const { e, q, r } of vistas) pon(`<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="${n1(r)}"${oscura && e.m < 3 ? ` fill="${OC.COLORES[e.color]}"` : ""}${r < 1.4 ? ' stroke="none"' : ""}/>`);
    pon(`</g>`);

    // Rótulos: cada uno prueba varios sitios alrededor de su figura y se queda con el más despejado.
    const puestos = [], gordas = vistas.filter(v => v.r > 2);
    const coste = (c, suyo) => puestos.reduce((t, o) => t + choca(c, o) * 4, 0)
      + gordas.reduce((t, v) => t + (choca(c, [v.q[0] - v.r - 1, v.q[1] - v.r - 1, v.q[0] + v.r + 1, v.q[1] + v.r + 1]) > 0 ? 26 : 0), 0)
      + lineas.reduce((t, [a, b, f]) => t + (cruza(a, b, c) ? (f === suyo ? 30 : 44) : 0), 0)
      + [[c[0], c[1]], [c[2], c[1]], [c[0], c[3]], [c[2], c[3]]].reduce((t, [x, y]) => t + (Math.hypot(x - CX, y - CY) > R - 4 ? 900 : 0), 0);
    const busca = (sitios, ancho, alto, suyo) => {
      let mejor = null;
      sitios.forEach(([x, y], i) => { const c = [x - ancho / 2, y - alto / 2, x + ancho / 2, y + alto / 2], k = coste(c, suyo) + i * 0.8; if (!mejor || k < mejor.k) mejor = { k, x, y, c }; });
      puestos.push(mejor.c);
      return mejor;
    };
    pon(`<g font-size="15.5" font-style="italic" text-anchor="middle" stroke="${papel}" stroke-width="4" stroke-linejoin="round" paint-order="stroke">`);
    for (const { f, q } of [...figs].sort((a, b) => b.f.tamaño - a.f.tamaño)) {
      const t = f.nombre.nombre, ancho = t.length * 7.3 + 4, alto = 16, xs = q.map(a => a[0]), ys = q.map(a => a[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, sitios = [];
      for (const sep of [13, 22, 34]) for (const [x, y] of [[mx, y1 + sep], [mx, y0 - sep], [x1 + sep + ancho / 2 - 6, my], [x0 - sep - ancho / 2 + 6, my], [x1, y1 + sep], [x0, y1 + sep], [x1, y0 - sep], [x0, y0 - sep], [mx, my]]) sitios.push([x, y]);
      const m = busca(sitios, ancho, alto, f);
      pon(`<text x="${n1(m.x)}" y="${n1(m.y + 5)}">${limpia(t)}</text>`);
    }
    pon(`</g><g font-size="11" text-anchor="middle" opacity=".85" stroke="${papel}" stroke-width="3" stroke-linejoin="round" paint-order="stroke">`);
    for (const { e, q, r } of vistas) if (e.nombre && (e.m < 1.9 || e.polar)) {
      const ancho = e.nombre.length * 5.6 + 2, d = r + 4 + ancho / 2, m = busca([[q[0] + d, q[1] - 3], [q[0] - d, q[1] - 3], [q[0], q[1] - r - 8], [q[0], q[1] + r + 9], [q[0] + d, q[1] + 6], [q[0] - d, q[1] + 6]], ancho, 11, null);
      if (m.k < 60) pon(`<text x="${n1(m.x)}" y="${n1(m.y + 3.5)}">${limpia(e.nombre)}</text>`); else puestos.pop();
    }
    pon(`</g>`);

    // Pie
    const linea = (t, y, extra = "") => pon(`<text x="${CX}" y="${y}" text-anchor="middle" font-size="17" ${extra}>${limpia(t)}</text>`);
    linea(OC.resumen(cielo), 1176);
    linea(`La franja blanca es ${cielo.franja.el}. ${cielo.franja.porque}`, 1202);
    linea("Mira al sur y gira la hoja hasta que la estación quede abajo: así está el cielo a medianoche.", 1244, 'opacity=".75"');
    linea(Math.abs(encima - siempre) > 14
      ? "Lo que cae dentro del círculo de puntos no se pone nunca. Lo que toca el de rayas pasa justo por encima."
      : "Lo que cae dentro del círculo de puntos no se pone nunca. Lo que lo toca pasa justo por encima.", 1268, 'opacity=".75"');
    pon(`</svg>`);
    return s.join("\n");
  };
  OC.LETRA_CARTA = "'Palatino Linotype', Palatino, 'Iowan Old Style', 'Book Antiqua', 'URW Palladio L', Georgia, serif";

  /** El dibujo pequeño de una figura, para el cuaderno. */
  OC.dibujito = function dibujito(f, lado = 72) {
    const xs = f.puntos.map(p => p[0]), ys = f.puntos.map(p => -p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), an = Math.max(...xs) - x0, al = Math.max(...ys) - y0;
    const k = (lado - 16) / Math.max(an, al), dx = (lado - an * k) / 2, dy = (lado - al * k) / 2, q = f.puntos.map((_, i) => [n1(dx + (xs[i] - x0) * k), n1(dy + (ys[i] - y0) * k)]);
    return `<svg viewBox="0 0 ${lado} ${lado}" width="${lado}" height="${lado}" aria-hidden="true"><path d="${f.aristas.map(([a, b]) => `M${q[a].join(" ")}L${q[b].join(" ")}`).join("")}" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/>`
      + f.estrellas.map((e, i) => `<circle cx="${q[i][0]}" cy="${q[i][1]}" r="${n1(1.2 + 0.62 * Math.max(0, 4.7 - e.m))}" fill="currentColor"/>`).join("") + `</svg>`;
  };
})(globalThis.OC ??= {});
