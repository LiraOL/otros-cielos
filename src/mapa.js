// El mapa de un mundo, en SVG. Las líneas que lo cruzan no son grados: son estrellas. Cada
// latitud tiene la suya, la que pasa justo por encima, y así se sabe cuándo se ha llegado.
(function (OC) {
  "use strict";
  const A = OC.astro, { G } = A, T = OC.tierra, { W, H } = T;
  const E = 5, MX = 66, MY = 40, DER = 196, AN = W * E + MX + DER, AL = H * E + 2 * MY;       // píxeles por celda y márgenes
  const n1 = x => Math.round(x * 10) / 10, X = x => MX + (x + 0.5) * E, Y = y => MY + (y + 0.5) * E;
  const limpia = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  OC.limpia = limpia;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mezcla = (a, b, t) => { const p = rgb(a), q = rgb(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join("")}`; };
  OC.mezclaColor = mezcla;

  /* ---- Contornos ---- */

  /** Las líneas que separan lo que vale más de cero de lo que no, ya encadenadas y cerradas. */
  function contornos(valor) {
    const v = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -0.02 : valor[y * W + x]), sigue = new Map(), ancho = W + 2;
    const punto = id => {
      const n = id >> 1, x = n % ancho - 1, y = Math.floor(n / ancho) - 1, a = v(x, y), b = id & 1 ? v(x, y + 1) : v(x + 1, y), t = a / (a - b || 1e-9);
      return id & 1 ? [x, y + t] : [x + t, y];
    };
    const une = (a, b) => sigue.set(a, b);
    for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
      const k = (v(x, y) > 0) | (v(x + 1, y) > 0) << 1 | (v(x + 1, y + 1) > 0) << 2 | (v(x, y + 1) > 0) << 3;
      if (!k || k === 15) continue;
      const id = ((y + 1) * ancho + x + 1) * 2, ar = id, iz = id + 1, de = id + 3, ab = id + 2 * ancho;
      switch (k) {
        case 1: une(ar, iz); break; case 2: une(de, ar); break; case 3: une(de, iz); break; case 4: une(ab, de); break;
        case 5: une(ar, iz); une(ab, de); break; case 6: une(ab, ar); break; case 7: une(ab, iz); break; case 8: une(iz, ab); break;
        case 9: une(ar, ab); break; case 10: une(de, ar); une(iz, ab); break; case 11: une(de, ab); break; case 12: une(iz, de); break;
        case 13: une(ar, de); break; case 14: une(iz, ar); break;
      }
    }
    const lineas = [];
    while (sigue.size) {
      const [ini] = sigue.keys(), l = [];
      for (let c = ini; sigue.has(c);) { l.push(punto(c)); const s = sigue.get(c); sigue.delete(c); c = s; }
      if (l.length > 5) lineas.push(l);
    }
    return lineas;
  }
  /** Una línea por puntos, redondeando las esquinas. */
  function trazo(l, cerrada) {
    const p = l.map(([x, y]) => [n1(X(x)), n1(Y(y))]), medio = (a, b) => `${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2)}`;
    if (p.length < 3) return `M${p.map(q => q.join(" ")).join("L")}`;
    let s = cerrada ? `M${medio(p[p.length - 1], p[0])}` : `M${p[0].join(" ")}`;
    for (let i = cerrada ? 0 : 1; i < p.length - (cerrada ? 0 : 1); i++) s += `Q${p[i].join(" ")} ${medio(p[i], p[(i + 1) % p.length])}`;
    return s + (cerrada ? "Z" : `L${p[p.length - 1].join(" ")}`);
  }
  /** Distancia suave a la tierra, para las ondas que la rodean. */
  function distancia(vale) {
    const d = new Float32Array(W * H), D = 1.414;
    for (let i = 0; i < W * H; i++) d[i] = vale(i) ? 0 : 999;
    const baja = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (x) baja(i, i - 1, 1); if (y) { baja(i, i - W, 1); if (x) baja(i, i - W - 1, D); if (x < W - 1) baja(i, i - W + 1, D); } }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (x < W - 1) baja(i, i + 1, 1); if (y < H - 1) { baja(i, i + W, 1); if (x < W - 1) baja(i, i + W + 1, D); if (x) baja(i, i + W - 1, D); } }
    return d;
  }

  /* ---- El mapa ---- */

  /** Lo que no depende de quién mira: se calcula una vez por mundo. */
  function esqueleto(mundo) {
    if (mundo.dibujo) return mundo.dibujo;
    const { tierra: t } = mundo, dado = OC.azar(mundo.clave, "mapa"), d = distancia(i => t.h[i] > 0);
    const costa = contornos(t.h).map(l => trazo(l, true)).join("");
    const ondas = [1.3, 2.9, 5].map(k => contornos(d.map(x => k - x)).map(l => trazo(l, true)).join(""));
    const lagos = contornos(t.hondura).map(l => trazo(l, true)).join("");
    const hielo = contornos(t.frio).map(l => trazo(l, true)).join("");
    const rios = t.rios.map(r => {
      const p = r.curso.filter((_, i) => i % 2 === 0 || i === r.curso.length - 1).filter(c => !t.lago[c]).map(c => [c % W, Math.floor(c / W)]);
      return p.length < 3 ? "" : `<path d="${trazo(p)}" stroke-width="${n1(Math.min(3.2, 0.7 + Math.sqrt(r.caudal) / 22))}"/>`;
    }).join("");
    // Montes, árboles y dunas, repartidos sin que se note la cuadrícula.
    const signos = [], reparte = (clima, paso, pon) => {
      for (let y = 2, f = 0; y < H - 1; y += paso, f++) for (let x = 2 + (f % 2) * paso * 0.62; x < W - 1; x += paso * 1.25) {
        const a = x + dado.entre(-0.55, 0.55) * paso, b = y + dado.entre(-0.45, 0.45) * paso, i = Math.round(b) * W + Math.round(a);
        const u = dado.r(), z = dado.r();
        if (a < 1 || b < 1 || a >= W - 1 || b >= H - 1 || t.clima[i] !== clima || t.lago[i] || t.rio[i] || t.orilla[i] < 2) continue;
        signos.push({ x: a, y: b, clima, ...pon(i, u, z) });
      }
    };
    reparte(2, 4.4, (i, u) => ({ al: 3 + 4.2 * Math.min(1, (t.h[i] - t.cumbre) / (0.6 * t.cumbre)) + u, an: 3 + 1.6 * u, u }));
    reparte(4, 2.7, (i, u, z) => ({ al: 1.6 + 0.8 * u, pino: T.latDe(Math.floor(i / W)) > 51 + 6 * (z - 0.5) }));
    reparte(3, 5, (i, u) => ({ an: 2.4 + 2 * u, u }));
    reparte(5, 8.5, (i, u) => ({ u }));
    reparte(1, 7, (i, u) => ({ u }));
    signos.sort((a, b) => a.y - b.y);
    return mundo.dibujo = { costa, ondas, lagos, rios, hielo, signos };
  }

  function signo(s, papel) {
    const x = X(s.x), y = Y(s.y);
    if (s.clima === 2) {
      const an = s.an * E, al = s.al * E, px = x + (s.u - 0.5) * an * 0.5, m = (a, b) => `${n1(a)} ${n1(b)}`;
      const izq = `${m(x - an, y)}L${m(x - an * 0.55 + (s.u - 0.5) * 4, y - al * 0.5)}L${m(px, y - al)}`, der = `L${m(x + an * 0.42, y - al * 0.55)}L${m(x + an, y)}`;
      const raya = k => `M${m(px + (x + an - px) * k * 0.9, y - al * (1 - k) * 0.96)}L${m(px + (x + an - px) * k * 0.9 - an * 0.1 - 1, y - al * (1 - k) * 0.96 + al * (0.2 + 0.18 * (1 - k)))}`;
      return `<path d="M${izq}${der}" fill="${papel}"/><path d="${raya(0.12)}${raya(0.34)}${raya(0.56)}${raya(0.78)}" opacity=".7"/>`;
    }
    if (s.clima === 4) {
      const al = s.al * E;
      return s.pino ? `<path d="M${n1(x - al * 0.32)} ${n1(y)}L${n1(x)} ${n1(y - al)}L${n1(x + al * 0.32)} ${n1(y)}Z" fill="${papel}"/><path d="M${n1(x)} ${n1(y)}v2.4"/>`
        : `<path d="M${n1(x)} ${n1(y + 2)}v${n1(-al * 0.4)}"/><circle cx="${n1(x)}" cy="${n1(y - al * 0.55)}" r="${n1(al * 0.38)}" fill="${papel}"/>`;
    }
    if (s.clima === 3) { const an = s.an * E; return `<path d="M${n1(x - an)} ${n1(y)}Q${n1(x - an * 0.1)} ${n1(y - an * 0.62)} ${n1(x + an * 0.35)} ${n1(y - 1)}Q${n1(x + an * 0.7)} ${n1(y - an * 0.3)} ${n1(x + an)} ${n1(y)}"/>${s.u > 0.4 ? `<path d="M${n1(x)} ${n1(y + 5)}h.1M${n1(x + 7)} ${n1(y + 6)}h.1M${n1(x - 7)} ${n1(y + 7)}h.1" stroke-width="1.6"/>` : ""}`; }
    if (s.clima === 5) return s.u < 0.55 ? "" : `<path d="M${n1(x - 4)} ${n1(y)}l1.4-5M${n1(x)} ${n1(y)}v-6M${n1(x + 4)} ${n1(y)}l-1.4-5" opacity=".6"/>`;
    return s.u < 0.35 ? "" : `<path d="M${n1(x - 9)} ${n1(y)}l5-3 6 2 7-4" opacity=".55"/>`;
  }

  const choca = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

  /** Estrellas que cruzan por la vertical y figuras que dejan de ponerse o de salir: las líneas del mapa. */
  OC.paralelos = function paralelos(cielo) {
    const lista = [], cabe = lat => lat > T.SUR + 2 && lat < T.NORTE - 2 && lista.every(p => Math.abs(p.lat - lat) > 5.2);
    const pon = (lat, texto, tipo, dato) => { if (cabe(lat)) lista.push({ lat, texto, tipo, dato }); };
    for (const e of cielo.estrellas) if (e.nombre && !e.polar && lista.length < 6) pon(A.dec(e.v) / G, `bajo ${e.nombre}`, "encima", e);
    const siempre = cielo.figuras.map(f => ({ f, lat: 90 - Math.min(...f.estrellas.map(e => A.dec(e.v))) / G })).filter(x => x.lat > 24).sort((a, b) => a.f.clara.m - b.f.clara.m);
    for (const { f, lat } of siempre.slice(0, 9)) if (lista.filter(p => p.tipo === "siempre").length < 2) pon(lat, `${f.nombre.el} no se pone`, "siempre", f);
    for (const e of cielo.estrellas) if (e.nombre && lista.filter(p => p.tipo === "deja").length < 2) { const d = A.dec(e.v) / G; if (d < -14) pon(90 + d, `se deja de ver ${e.nombre}`, "deja", e); }
    return lista.sort((a, b) => b.lat - a.lat);
  };

  OC.mapa = function mapa(mundo, { oscura = false, cielo = mundo.casa, viaje = null } = {}) {
    const p = OC.PALETAS[cielo.paleta], tinta = oscura ? p.tinta : p.lejos, vivo = oscura ? p.acento : "#a8432f";
    const papel = oscura ? mezcla(p.medio, p.bajo, 0.35) : "#fbf8f0", mar = oscura ? p.suelo : mezcla("#fbf8f0", p.bajo, 0.16), nieve = oscura ? mezcla(papel, p.tinta, 0.14) : "#ffffff";
    const d = esqueleto(mundo), { tierra: t, lugares } = mundo, aqui = mundo.lugar(cielo.nombre), s = [], pon = (...x) => s.push(...x);
    const todos = aqui.i < 0 ? [...lugares, aqui] : lugares;

    pon(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${AN} ${AL}" width="${AN}" height="${AL}" font-family="${limpia(OC.LETRA_CARTA)}" fill="${tinta}">`);
    pon(`<title>El mundo de ${limpia(mundo.nombre)}</title><rect width="${AN}" height="${AL}" fill="${oscura ? p.suelo : "#fbf8f0"}"/>`);
    pon(`<clipPath id="marco"><rect x="${MX}" y="${MY}" width="${W * E}" height="${H * E}"/></clipPath><g clip-path="url(#marco)"><rect x="${MX}" y="${MY}" width="${W * E}" height="${H * E}" fill="${mar}"/>`);
    pon(`<g fill="none" stroke="${tinta}">${d.ondas.map((o, i) => `<path d="${o}" stroke-width=".9" opacity="${[0.42, 0.26, 0.14][i]}"/>`).join("")}</g>`);

    // Las estrellas de cada latitud
    const paralelos = OC.paralelos(cielo);
    for (const q of paralelos) pon(`<path d="M${MX} ${n1(Y(T.filaDe(q.lat)))}h${W * E}" stroke="${q.tipo === "encima" ? vivo : tinta}" stroke-width=".9" stroke-dasharray="${q.tipo === "encima" ? "1 7" : "8 6"}" stroke-linecap="round" opacity=".55"/>`);

    pon(`<path d="${d.costa}" fill="${papel}" fill-rule="evenodd" stroke="${tinta}" stroke-width="1.5" stroke-linejoin="round"/>`);
    pon(`<path d="${d.hielo}" fill="${nieve}" fill-rule="evenodd" opacity=".8"/><path d="${d.costa}" fill="none" stroke="${tinta}" stroke-width="1.5"/>`);
    for (const q of paralelos) if (q.tipo === "encima") pon(`<path d="M${MX} ${n1(Y(T.filaDe(q.lat)))}h${W * E}" stroke="${vivo}" stroke-width=".9" stroke-dasharray="1 7" stroke-linecap="round" opacity=".35"/>`);
    pon(`<g fill="none" stroke="${tinta}" stroke-linecap="round" opacity=".75">${d.rios}</g><path d="${d.lagos}" fill="${mar}" fill-rule="evenodd" stroke="${tinta}" stroke-width="1"/>`);

    /* Rótulos: primero se colocan, y lo que estorbe debajo no se dibuja */
    const cajas = [], marca = l => (l.capital ? 7 : 4.5);
    for (const l of todos) cajas.push([X(l.x) - 9, Y(l.y) - 9, X(l.x) + 9, Y(l.y) + 9]);
    const coste = c => cajas.reduce((n, o) => n + (choca(c, o) ? 100 : 0), 0) + (c[0] < MX + 4 || c[2] > MX + W * E - 4 || c[1] < MY + 4 || c[3] > MY + H * E - 4 ? 900 : 0);
    const costaDebajo = c => { let n = 0, antes = null; for (let x = c[0]; x < c[2]; x += E) { const i = Math.round((((c[1] + c[3]) / 2) - MY) / E - 0.5) * W + Math.round((x - MX) / E - 0.5), h = t.h[i] > 0; if (antes != null && h !== antes) n++; antes = h; } return n; };
    const textos = [];
    for (const l of [...todos].sort((a, b) => (b === aqui) - (a === aqui) || !!b.capital - !!a.capital || a.y - b.y)) {
      const alto = l === aqui ? 24 : l.capital ? 21 : 17, an = l.nombre.length * alto * 0.47 + 4, al = l.capital ? alto + 15 : alto, x = X(l.x), y = Y(l.y), m = marca(l) + 5;
      const op = [[x + m, y - al / 2], [x - m - an, y - al / 2], [x - an / 2, y + m], [x - an / 2, y - m - al], [x + m - 2, y + 4], [x + m - 2, y - al - 2], [x - m - an + 2, y + 4], [x - m - an + 2, y - al - 2]];
      let mejor = null;
      op.forEach(([a, b], i) => { const c = [a, b, a + an, b + al], k = coste(c) + costaDebajo(c) * 6 + i * 2; if (!mejor || k < mejor.k) mejor = { k, c }; });
      cajas.push(mejor.c); textos.push({ l, c: mejor.c, alto });
    }
    const grandes = [];
    for (const r of mundo.regiones) {
      const alto = r.tipo === "mar" ? 27 : 21, esp = r.tipo === "mar" ? 3 : 2.4, an = r.nombre.length * (alto * 0.47 + esp), x = X(r.x), y = Y(r.y);
      let mejor = null;
      for (const dy of [0, -22, 22, -44, 44, -66, 66]) for (const dx of [0, -40, 40, -80, 80]) { const c = [x + dx - an / 2, y + dy - alto * 0.6, x + dx + an / 2, y + dy + alto * 0.6], k = coste(c) + costaDebajo(c) * (r.tipo === "mar" ? 90 : 40) + Math.hypot(dx, dy) * 0.3; if (!mejor || k < mejor.k) mejor = { k, c }; }
      if (mejor.k < 90) { cajas.push(mejor.c); grandes.push({ r, c: mejor.c, alto, esp }); }
    }
    const [tx, ty] = titulo(mundo, cajas, t), largo = mundo.nombre.length, cuerpo = largo > 22 ? 34 : largo > 14 ? 42 : 52, anT = Math.max(210, largo * cuerpo * 0.48 + 10);
    cajas.push([tx - 10, ty - 8, tx + anT, ty + 98]);

    const libre = (x, y, m = 3) => cajas.every(c => x < c[0] - m || x > c[2] + m || y < c[1] - m || y > c[3] + m + 6);
    pon(`<g fill="none" stroke="${tinta}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" opacity=".82">`);
    for (const g of d.signos) if (libre(X(g.x), Y(g.y), g.clima === 2 ? 12 : 4) && libre(X(g.x), Y(g.y) - (g.al ?? 1) * E, 1)) pon(signo(g, papel));
    pon(`</g>`);

    // Caminos
    const { tramos } = mundo.sendas, dentro = new Set((viaje ?? []).map(v => v.s));
    for (const c of tramos) {
      let trozo = [], mar1 = null;
      const suelta = () => { if (trozo.length > 1) pon(`<path d="${trazo(trozo)}" fill="none" stroke="${dentro.has(c) ? vivo : tinta}" stroke-width="${dentro.has(c) ? 2.6 : 1.5}" stroke-linecap="round" stroke-dasharray="${mar1 ? "1 7" : "6 5"}" opacity="${dentro.has(c) ? 1 : 0.62}"/>`); };
      for (const [x, y, m] of c.puntos) { if (mar1 != null && m !== mar1) { trozo.push([x, y]); suelta(); trozo = []; } trozo.push([x, y]); mar1 = m; }
      suelta();
    }

    const halo = `stroke="${papel}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"`;
    for (const { r, c, alto, esp } of grandes) pon(`<text x="${n1((c[0] + c[2]) / 2)}" y="${n1((c[1] + c[3]) / 2 + alto * 0.32)}" text-anchor="middle" font-size="${alto}" font-style="italic" letter-spacing="${esp}" opacity=".78" ${r.tipo === "mar" ? "" : halo}>${limpia(r.nombre)}</text>`);
    pon(`<g transform="translate(${n1(tx)} ${n1(ty)})"><text y="18" font-size="20" opacity=".8">El mundo de</text><text y="${22 + cuerpo}" font-size="${cuerpo}" font-style="italic" fill="${vivo}">${limpia(mundo.nombre)}</text></g>`);

    // Sitios
    for (const { l, c, alto } of textos) {
      const x = n1(X(l.x)), y = n1(Y(l.y)), es = l === aqui, color = es ? vivo : tinta, i = todos.indexOf(l);
      pon(`<g class="sitio" data-sitio="${i}" tabindex="0" role="button" aria-label="${limpia(l.nombre)}"><rect x="${n1(Math.min(c[0], x - 12))}" y="${n1(Math.min(c[1], y - 12))}" width="${n1(Math.max(c[2], x + 12) - Math.min(c[0], x - 12))}" height="${n1(Math.max(c[3], y + 12) - Math.min(c[1], y - 12))}" fill="transparent"/>`);
      pon(`<circle cx="${x}" cy="${y}" r="${marca(l)}" fill="${es ? vivo : papel}" stroke="${color}" stroke-width="1.8"/>${l.capital ? `<circle cx="${x}" cy="${y}" r="2.6" fill="${es ? papel : tinta}"/>` : ""}${es ? `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${vivo}" stroke-width="1.4"/>` : ""}`);
      const mar2 = t.h[l.celda] > 0 ? papel : mar;
      pon(`<text x="${n1(c[0] + 2)}" y="${n1(c[1] + alto * 0.8)}" font-size="${alto}" fill="${color}" stroke="${mar2}" stroke-width="3.6" stroke-linejoin="round" paint-order="stroke"${l.capital || es ? "" : ' font-style="italic"'}>${limpia(l.nombre)}</text>`);
      if (l.capital) pon(`<text x="${n1(c[0] + 2)}" y="${n1(c[1] + alto + 11)}" font-size="14" font-style="italic" opacity=".8" stroke="${mar2}" stroke-width="3" paint-order="stroke">los ${limpia(mundo.gentes[l.gente].nombre)}</text>`);
      pon(`</g>`);
    }
    pon(`</g>`);

    // Marco: a la izquierda, lo que sube el polo; a la derecha, las estrellas
    pon(`<rect x="${MX}" y="${MY}" width="${W * E}" height="${H * E}" fill="none" stroke="${tinta}" stroke-width="1.6"/><rect x="${MX - 6}" y="${MY - 6}" width="${W * E + 12}" height="${H * E + 12}" fill="none" stroke="${tinta}" stroke-width=".7"/>`);
    for (let g = 10; g <= 70; g += 10) pon(`<path d="M${MX - 6} ${n1(Y(T.filaDe(g)))}h-8" stroke="${tinta}"/><text x="${MX - 18}" y="${n1(Y(T.filaDe(g)) + 5)}" text-anchor="end" font-size="15">${g}°</text>`);
    for (const q of paralelos) { const y = Y(T.filaDe(q.lat)); pon(`<path d="M${MX + W * E + 6} ${n1(y)}h8" stroke="${tinta}"/><text x="${MX + W * E + 19}" y="${n1(y + 5)}" font-size="15.5" font-style="italic"${q.tipo === "encima" ? ` fill="${vivo}"` : ""}>${limpia(q.texto.length > 25 ? q.texto.replace(/ no se pone$/, ", siempre") : q.texto)}</text>`); }
    pon(`</svg>`);
    return s.join("\n");
  };

  /** El título va en la esquina con más mar y menos rótulos. */
  function titulo(mundo, cajas, t) {
    let mejor = null;
    const an = Math.max(210, mundo.nombre.length * 25);
    for (let x = MX + 28; x < MX + W * E - an - 20; x += 40) for (let y = MY + 24; y < MY + H * E - 110; y += 40) {
      let k = Math.min(x - MX, MX + W * E - an - x) * 0.03 + Math.min(y - MY, MY + H * E - 110 - y) * 0.05;
      const c = [x - 14, y - 12, x + an, y + 104];
      for (const o of cajas) if (choca(c, o)) k += 60;
      for (let a = c[0]; a < c[2]; a += 12) for (let b = c[1]; b < c[3]; b += 12) if (t.h[Math.round((b - MY) / E) * W + Math.round((a - MX) / E)] > 0) k += 4;
      if (!mejor || k < mejor.k) mejor = { k, x, y };
    }
    return [mejor.x, mejor.y];
  }
})(globalThis.OC ??= {});
