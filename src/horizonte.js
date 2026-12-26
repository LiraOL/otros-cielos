// La tierra que se ve desde un sitio: las siluetas del horizonte y la luz que queda encendida.
(function (OC) {
  "use strict";
  const A = OC.astro, { TAU, G } = A;

  const PASOS = OC.PASOS = 2880;            // uno cada octavo de grado
  /** Una sierra: puntos al azar que se parten por la mitad una y otra vez, cada vez con menos desvío. */
  function sierra(dado, picos) {
    let h = Array.from({ length: picos }, (_, i) => (i % 2 ? dado.entre(0.45, 1) : dado.entre(0, 0.5)));
    for (let desvio = 0.17; h.length < PASOS; desvio *= 0.56) h = h.flatMap((a, i) => [a, (a + h[(i + 1) % h.length]) / 2 + dado.entre(-desvio, desvio)]);
    return a => { const t = a / TAU * h.length, i = Math.floor(t); return h[i % h.length] + (h[(i + 1) % h.length] - h[i % h.length]) * (t - i); };
  }

  /** Siluetas del horizonte, de la más lejana a la más cercana, y la luz que queda encendida. */
  OC.horizonte = function horizonte(cielo) {
    const dado = OC.azar(cielo.clave, "horizonte"), capas = [], x = i => i / PASOS * TAU;
    const capa = (tono, f) => { const h = new Float32Array(PASOS); for (let i = 0; i < PASOS; i++) h[i] = f(x(i), i) * G; capas.push({ tono, h }); return h; };
    const r = (a, b, s) => OC.ruido(dado, a, b, s);
    let cercana;
    switch (cielo.pueblo) {
      case "mar": {
        const islas = r(3, 40, 0.9), roca = r(20, 160, 0.8), cabo = dado.entre(0, TAU), largo = dado.entre(0.35, 0.6);
        capa(0.35, a => Math.max(-0.2, islas(a) * 4.2 - 1.9));
        cielo.agua = true;
        const alto = a => { const t = 1 - Math.abs(A.giro(a - cabo)) / largo; return t > 0 ? t ** 0.7 * 4.4 + Math.min(1, t * 6) * roca(a) * 0.4 : 0; };
        capa(1, alto);
        return { capas, cabo: { desde: cabo - largo, hasta: cabo + largo }, luz: { a: cabo, h: alto(cabo) + 1.8, faro: true, base: alto(cabo) * G } };
      }
      case "montaña": {
        const s1 = sierra(dado, 26), s2 = sierra(dado, 34), s3 = sierra(dado, 22), m = r(1, 3, 0.6);
        capa(-0.35, a => 3 + 11 * s1(a) * (0.75 + 0.25 * m(a)));
        capa(0.45, a => 1.5 + 7 * s2(a) * (0.8 - 0.2 * m(a)));
        cercana = capa(1, a => 0.8 + 2.6 * s3(a));
        break;
      }
      case "desierto": {
        const n1 = r(3, 9, 0.8), n2 = r(4, 11, 0.9), d = (n, a) => Math.abs(n(a)) ** 1.3;
        capa(0.25, a => 1 + 5.5 * d(n1, a));
        cercana = capa(1, a => 0.4 + 4 * d(n2, a));
        break;
      }
      case "bosque": {
        const n1 = r(3, 24, 0.8), n2 = r(3, 16, 0.7);
        capa(0.2, a => 5 + 3 * n1(a));
        const copas = (paso, alto) => { const pinos = []; for (let i = 0; i < PASOS; i += paso * dado.entre(0.5, 1.5)) pinos.push([i, dado.entre(0.5, 1) * alto]); return pinos; };
        const pinar = (tono, base, onda, paso, alto) => {
          const h = capa(tono, a => base + onda * n2(a + tono));
          const dibujo = Float32Array.from(h);
          for (const [i, al] of copas(paso, alto)) for (let j = -Math.ceil(al * 3); j <= al * 3; j++) {
            const k = (Math.round(i) + j + PASOS) % PASOS, t = 1 - Math.abs(j) / (al * 3);
            dibujo[k] = Math.max(dibujo[k], h[k] + al * G * (t + (t > 0.05 && t < 0.95 && Math.abs(j) % 3 === 0 ? 0.07 : 0)));
          }
          h.set(dibujo);
          return h;
        };
        pinar(0.55, 2.6, 1, 9, 2.6);
        cercana = pinar(1, 0.5, 0.8, 13, 3.8);
        break;
      }
      case "hielo": {
        const bloques = (n, alto, base) => { const b = Array.from({ length: n }, () => [dado.entre(0, TAU), dado.entre(0.03, 0.14), dado.entre(0.3, 1) * alto, dado.entre(-0.7, 0.7)]);
          return a => b.reduce((h, [c, w, al, l]) => { const t = A.giro(a - c) / w; return Math.abs(t) < 1 ? Math.max(h, al * Math.min(1, (1 - Math.abs(t)) * 2.6) * (1 + l * t * 0.5)) : h; }, base); };
        capa(-0.55, bloques(22, 6, 0.9)); capa(-0.15, bloques(20, 3, 0.45));
        cercana = capa(1, bloques(12, 1.6, 0.15));
        break;
      }
      default: {
        const n1 = r(2, 12, 0.9), n2 = r(2, 9, 0.9), hierba = r(500, 640, 0.1);
        capa(0.25, a => 1.6 + 1.4 * n1(a));
        const h = capa(1, a => 0.6 + 0.9 * n2(a) + 0.12 * hierba(a));
        for (let n = 0; n < 16; n++) {          // árboles sueltos
          const c = dado.ent(PASOS), w = dado.entre(5, 13), al = dado.entre(1, 2.6);
          for (let j = -Math.ceil(w); j <= w; j++) { const k = (c + j + PASOS) % PASOS, copa = Math.sqrt(Math.max(0, 1 - (j / w) ** 2)); h[k] = Math.max(h[k], (0.6 + 0.9 * n2(x(c)) + al * (0.45 + 0.55 * copa)) * G * (Math.abs(j) < w ? 1 : 0)); }
        }
        cercana = h;
      }
    }
    const i = dado.ent(PASOS);
    return { capas, luz: { a: x(i), h: cercana[i] / G - 0.25 } };
  };

  /* ---- Una estampa: un trozo de cielo con su horizonte, en SVG ---- */

  const n1 = x => Math.round(x * 10) / 10;
  /**
   * El cielo de un sitio, una noche y a una hora, mirando hacia `az`. Es lo mismo que enseña la
   * página, pero quieto: para el libro.
   */
  OC.estampa = function estampa(cielo, { ciclo = 0, noche = 0, hora = 23, az = Math.PI, suelo = 0.86, ancho = 900, alto = 470, fov = 98 * G, oscura = true, marca = null, lineas = true, rotulos = true, apagada = false, limite = 5.5 } = {}) {
    const p = OC.PALETAS[cielo.paleta], cielo0 = oscura ? p.alto : "#fdfcf8", tinta = oscura ? p.tinta : "#22282c", vivo = oscura ? p.acento : "#a8432f", s = [], pon = x => s.push(x);
    const t = ciclo + noche / cielo.noches, mh = A.aHorizonte(A.tiempoSideral(noche / cielo.noches, hora, cielo.desde), cielo.latitud), e = ancho / 4 / Math.tan(fov / 4), alt = 2 * Math.atan((suelo - 0.5) * alto / 2 / e), mm = A.mirada(az, alt), m = A.porMatriz(mm, mh);
    const pantalla = w => { const [x, y] = A.proyecta(w); return [ancho / 2 + x * e, alto / 2 - y * e, w[2]]; }, de = v => pantalla(A.aplica(m, v)), punto = (a, h) => pantalla(A.aplica(mm, [Math.sin(a) * Math.cos(h), Math.cos(a) * Math.cos(h), Math.sin(h)]));
    const dentro = (q, k = 0) => q[2] > 0 && q[0] > -k && q[1] > -k && q[0] < ancho + k && q[1] < alto + k, id = `s${OC.azar(cielo.clave + noche + az, "id").ent(1e9).toString(36)}`;
    pon(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="El cielo de ${OC.limpia(cielo.nombre)}" font-family="${OC.limpia(OC.LETRA_CARTA)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cielo0}"/><stop offset=".55" stop-color="${oscura ? p.medio : cielo0}"/><stop offset="1" stop-color="${oscura ? p.bajo : "#ece9df"}"/></linearGradient><radialGradient id="${id}m"><stop offset="0" stop-color="${oscura ? "#fff" : "#6b7280"}" stop-opacity=".075"/><stop offset="1" stop-color="${oscura ? "#fff" : "#6b7280"}" stop-opacity="0"/></radialGradient><clipPath id="${id}c"><rect width="${ancho}" height="${alto}"/></clipPath></defs>`);
    pon(`<g clip-path="url(#${id}c)"><rect width="${ancho}" height="${alto}" fill="url(#${id})"/>`);
    for (const b of cielo.franja.manchas.slice(0, 700)) {
      const q = de(b.v), r = b.radio * 2 / (1 + q[2]) * e * 1.25; if (!dentro(q, r) || A.aplica(mh, b.v)[2] < -0.05) continue;
      pon(`<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="${n1(r)}" fill="url(#${id}m)" opacity="${n1(Math.min(1, b.luz * 1.3))}"/>`);
    }
    if (lineas) {
      for (const f of cielo.figuras) {
        const q = f.estrellas.map(x => de(x.v)); if (!q.some(a => dentro(a))) continue;
        const suya = f === marca;
        pon(`<path d="${f.aristas.filter(([a, b]) => q[a][2] > 0 && q[b][2] > 0).map(([a, b]) => `M${n1(q[a][0])} ${n1(q[a][1])}L${n1(q[b][0])} ${n1(q[b][1])}`).join("")}" fill="none" stroke="${suya ? vivo : tinta}" stroke-width="${suya ? 1.8 : 1}" opacity="${suya ? 1 : 0.42}"/>`);
      }
    }
    for (const x of cielo.estrellas) {
      if (x.m > limite) break;
      const q = de(x.v); if (!dentro(q, 4)) continue;
      const h = A.aplica(mh, x.v)[2]; if (h < 0) continue;
      const r = 0.5 + 0.66 * Math.max(0, limite - x.m) ** 1.02 * (oscura ? 0.95 : 0.84);
      pon(`<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="${n1(r)}" fill="${oscura ? OC.COLORES[x.color] : tinta}"${oscura && r < 1.3 ? ' opacity=".75"' : ""}/>`);
    }
    for (const l of cielo.lunas) {
      const u = OC.luna(cielo, l, t, hora), q = de(u.v); if (!dentro(q, 30) || A.aplica(mh, u.v)[2] < 0) continue;
      const r = Math.max(9, l.radio / G * 15), hacia = de(A.unidad(u.v.map((a, i) => a + 0.02 * (u.sol[i] - A.punto(u.v, u.sol) * a)))), giro = Math.atan2(hacia[1] - q[1], hacia[0] - q[0]) * 180 / Math.PI, x = 2 * u.llena - 1;
      pon(`<g transform="translate(${n1(q[0])} ${n1(q[1])}) rotate(${n1(giro)})"><circle r="${n1(r)}" fill="${oscura ? p.medio : "#fff"}" stroke="${tinta}" stroke-width=".7"/><path d="M0 ${n1(-r)}A${n1(r)} ${n1(r)} 0 0 1 0 ${n1(r)}A${n1(Math.abs(x) * r)} ${n1(r)} 0 0 ${x > 0 ? 1 : 0} 0 ${n1(-r)}" fill="${oscura ? l.tono : "#d9d4c4"}"/></g>`);
      if (rotulos) pon(`<text x="${n1(q[0])}" y="${n1(q[1] + r + 15)}" text-anchor="middle" font-size="14" font-style="italic" fill="${tinta}" opacity=".85">${OC.limpia(l.nombre)}</text>`);
    }
    if (rotulos && lineas) for (const f of cielo.figuras) {
      const q = f.estrellas.map(x => de(x.v)), x = (Math.min(...q.map(a => a[0])) + Math.max(...q.map(a => a[0]))) / 2, y = Math.max(...q.map(a => a[1])) + 17, w = f.nombre.nombre.length * 3.8;
      if (q.some(a => a[2] < 0) || x - w < 6 || x + w > ancho - 6 || y < 20 || y > alto - 70 || A.aplica(mh, f.centro)[2] < 0.1) continue;
      pon(`<text x="${n1(x)}" y="${n1(y)}" text-anchor="middle" font-size="${f === marca ? 19 : 15}" font-style="italic" fill="${f === marca ? vivo : tinta}" opacity="${f === marca ? 1 : 0.8}">${OC.limpia(f.nombre.nombre)}</text>`);
    }
    // La tierra
    const h = OC.horizonte(cielo), tono = k => (oscura ? OC.mezclaColor(p.lejos, k < 0 ? p.bajo : p.suelo, Math.abs(k)) : OC.mezclaColor("#c9c5b8", k < 0 ? "#e6e2d6" : "#3a4044", Math.abs(k)));
    const paso = 2, lado = 1.25 * fov, silueta = (f, color, abajo) => {
      const puntos = []; for (let i = -lado * PASOS / TAU; i <= lado * PASOS / TAU; i += paso) { const k = ((Math.round(az / TAU * PASOS + i) % PASOS) + PASOS) % PASOS, q = punto(k / PASOS * TAU, f(k)); if (q[2] > 0.05) puntos.push(`${n1(q[0])} ${n1(q[1])}`); }
      pon(`<path d="M-50 ${alto + 50}L${puntos.join("L")}L${ancho + 50} ${alto + 50}Z" fill="${color}"${abajo ?? ""}/>`);
    };
    h.capas.forEach((c, i) => {
      if (h.cabo && i === h.capas.length - 1) {
        silueta(() => 0, tono(0.62));
        const { desde, hasta } = h.cabo, N = 200, a = k => desde + (hasta - desde) * k / N, borde = [];
        for (let k = 0; k <= N; k++) { const q = punto(a(k), c.h[((Math.round(a(k) / TAU * PASOS) % PASOS) + PASOS) % PASOS]); if (q[2] > 0.05) borde.push(`${n1(q[0])} ${n1(q[1])}`); }
        for (let k = N; k >= 0; k--) { const u = 1 - Math.abs(2 * k / N - 1), q = punto(a(k), -2.4 * Math.sqrt(u) * G); if (q[2] > 0.05) borde.push(`${n1(q[0])} ${n1(q[1])}`); }
        if (borde.length > 20) pon(`<path d="M${borde.join("L")}Z" fill="${tono(1)}"/>`);
      } else silueta(k => c.h[k], tono(c.tono));
    });
    const luz = punto(h.luz.a, h.luz.h * G);
    if (dentro(luz)) {
      if (h.luz.faro) { const b = punto(h.luz.a, h.luz.base - 0.3 * G), g = e * G; pon(`<path d="M${n1(b[0] - 0.42 * g)} ${n1(b[1])}L${n1(luz[0] - 0.22 * g)} ${n1(luz[1])}h${n1(0.44 * g)}L${n1(b[0] + 0.42 * g)} ${n1(b[1])}Z" fill="${tono(1)}"/>`); }
      if (!apagada) pon(`<circle cx="${n1(luz[0])}" cy="${n1(luz[1])}" r="9" fill="${oscura ? "#ffb45e" : vivo}" opacity=".28"/><circle cx="${n1(luz[0])}" cy="${n1(luz[1])}" r="3" fill="${oscura ? "#ffd9a0" : vivo}"/>`);
    }
    pon(`</g></svg>`);
    return s.join("");
  };
})(globalThis.OC ??= {});
