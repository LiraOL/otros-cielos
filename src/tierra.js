// La tierra de un mundo: relieve, costas, climas, ríos y lagos. Es una cuadrícula de 300 × 200
// que va de los 8° a los 74° de latitud norte: lo que se conoce del mundo.
(function (OC) {
  "use strict";

  const W = 300, H = 200, SUR = 8, NORTE = 74, PASO = (NORTE - SUR) / H;      // grados de latitud por celda
  const T = OC.tierra = { W, H, SUR, NORTE, PASO, KM: PASO * 111 };
  T.latDe = y => NORTE - (y + 0.5) * PASO;
  T.filaDe = lat => (NORTE - lat) / PASO - 0.5;
  T.CLIMAS = ["agua", "hielo", "montaña", "desierto", "bosque", "llano"];
  const [AGUA, HIELO, MONTAÑA, DESIERTO, BOSQUE, LLANO] = [0, 1, 2, 3, 4, 5];

  /* ---- Ruido en el plano: solo sumas y productos, para que salga igual en todos los navegadores ---- */

  const RUMBOS = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]];
  function plano(dado) {
    const p = dado.baraja(Array.from({ length: 256 }, (_, i) => i)), q = Uint8Array.from({ length: 512 }, (_, i) => p[i & 255]);
    const s = t => t * t * t * (t * (t * 6 - 15) + 10);
    const uno = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = q[i & 255] + (j & 255), b = q[(i + 1) & 255] + (j & 255), su = s(u);
      const g = (n, dx, dy) => { const r = RUMBOS[q[n & 511] & 7]; return r[0] * dx + r[1] * dy; };
      const n0 = g(a, u, v), n1 = g(b, u - 1, v), n2 = g(a + 1, u, v - 1), n3 = g(b + 1, u - 1, v - 1);
      const c = n0 + su * (n1 - n0), d = n2 + su * (n3 - n2);
      return (c + s(v) * (d - c)) * 1.5;
    };
    return (x, y, octavas = 1) => { let t = 0, a = 1, f = 1, n = 0; for (let i = 0; i < octavas; i++) { t += a * uno(x * f + 17.3 * i, y * f - 9.1 * i); n += a; a *= 0.5; f *= 2.03; } return t / n; };
  }

  /* ---- Relieve y climas ---- */

  function levanta(clave, cuanta) {
    const dado = OC.azar(clave, "tierra"), n = plano(dado), doblez = plano(dado), cresta = plano(dado), lluvia = plano(dado);
    const t = { h: new Float32Array(W * H), clima: new Uint8Array(W * H), humedad: new Float32Array(W * H), frio: new Float32Array(W * H), W, H };
    const grano = dado.entre(1.9, 2.7) / 100, suele = dado.entre(0.36, 0.47), tierra = cuanta ?? suele, abierta = dado.si(0.5);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, dx = 13 * doblez(x * 0.021, y * 0.021, 3), dy = 13 * doblez(x * 0.021 + 40, y * 0.021 + 40, 3);
      const base = n((x + dx) * grano, (y + dy) * grano, 6), c = 1 - Math.abs(cresta((x + dx) * 0.017, (y + dy) * 0.017, 4)) * 2.6;
      // En los bordes hay mar, salvo en el norte cuando el hielo sigue hasta donde no ha ido nadie.
      const u = Math.abs(x / (W - 1) * 2 - 1), v = y / (H - 1), borde = Math.max(0, (u - 0.72) / 0.28, (v - 0.78) / 0.22, abierta ? 0 : (0.14 - v) / 0.14);
      t.h[i] = base + 0.22 * Math.max(0, c) ** 2 - 0.85 * borde * borde;
      t.humedad[i] = lluvia(x * 0.019, y * 0.024, 4);
    }
    // El nivel del mar se pone donde haga falta para que haya la tierra que se quiere.
    const orden = Float32Array.from(t.h).sort(), nivel = orden[Math.floor(W * H * (1 - tierra))];
    const alturas = orden.subarray(Math.floor(W * H * (1 - tierra))), cumbre = alturas[Math.floor(alturas.length * 0.83)];
    for (let i = 0; i < W * H; i++) t.h[i] -= nivel;
    t.cumbre = cumbre - nivel; t.parte = tierra;
    isletas(t);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, lat = T.latDe(y), hum = t.humedad[i];
      t.frio[i] = t.h[i] > 0 ? lat + 9 * hum - 60.5 : -1;
      t.clima[i] = t.h[i] <= 0 ? AGUA : lat + 9 * hum > 60.5 ? HIELO : t.h[i] > t.cumbre ? MONTAÑA
        : lat - 14 * hum < 33 && hum < 0.16 ? DESIERTO : hum > (lat > 47 ? -0.1 : 0.1) ? BOSQUE : LLANO;
    }
    return t;
  }

  /** Las islas de tres celdas y los charcos ensucian el mapa. */
  function isletas(t) {
    const vista = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) {
      if (vista[i]) continue;
      const seco = t.h[i] > 0, grupo = [i]; vista[i] = 1;
      let borde = false;
      for (let n = 0; n < grupo.length; n++) {
        const c = grupo[n], x = c % W, y = (c - x) / W;
        if (!x || !y || x === W - 1 || y === H - 1) borde = true;
        for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          const j = b * W + a;
          if (a < 0 || b < 0 || a >= W || b >= H || vista[j] || (t.h[j] > 0) !== seco) continue;
          vista[j] = 1; grupo.push(j);
        }
      }
      if (seco ? grupo.length < 9 : !borde && grupo.length < 40) for (const c of grupo) t.h[c] = seco ? -0.01 : 0.01;
    }
  }

  /** Pasos hasta la celda más cercana que cumpla algo. */
  T.lejania = function lejania(vale) {
    const d = new Int16Array(W * H).fill(-1), cola = [];
    for (let i = 0; i < W * H; i++) if (vale(i)) { d[i] = 0; cola.push(i); }
    for (let n = 0; n < cola.length; n++) {
      const c = cola[n], x = c % W;
      for (const j of [x < W - 1 ? c + 1 : -1, x ? c - 1 : -1, c + W, c - W]) if (j >= 0 && j < W * H && d[j] < 0) { d[j] = d[c] + 1; cola.push(j); }
    }
    return d;
  };

  /* ---- Agua que corre ---- */

  /** Montón: siempre sale primero lo de menor valor. */
  T.monton = function monton() {
    const v = [], c = [];
    return {
      n: 0,
      mete(valor, cosa) {
        let i = this.n++;
        for (let p; i && v[p = (i - 1) >> 1] > valor; i = p) { v[i] = v[p]; c[i] = c[p]; }
        v[i] = valor; c[i] = cosa;
      },
      saca() {
        const r = c[0], u = --this.n, valor = v[u], cosa = c[u];
        let i = 0;
        for (let m; (m = 2 * i + 1) < u; i = m) { if (m + 1 < u && v[m + 1] < v[m]) m++; if (valor <= v[m]) break; v[i] = v[m]; c[i] = c[m]; }
        v[i] = valor; c[i] = cosa;
        return r;
      }
    };
  };

  function moja(t) {
    // Se inunda el mundo desde el mar hacia arriba: cada celda sabe por dónde desagua.
    const m = T.monton(), nivel = new Float32Array(W * H), baja = new Int32Array(W * H).fill(-1), hecha = new Uint8Array(W * H), orden = [];
    for (let i = 0; i < W * H; i++) if (t.h[i] <= 0) { hecha[i] = 1; const x = i % W; for (const j of [x < W - 1 ? i + 1 : -1, x ? i - 1 : -1, i + W, i - W]) if (j >= 0 && j < W * H && t.h[j] > 0) { m.mete(t.h[i], i); break; } }
    while (m.n) {
      const c = m.saca(), x = c % W, y = (c - x) / W;
      if (t.h[c] > 0) orden.push(c);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const X = x + a, Y = y + b, j = Y * W + X;
        if ((!a && !b) || X < 0 || Y < 0 || X >= W || Y >= H || hecha[j]) continue;
        hecha[j] = 1; baja[j] = c; nivel[j] = Math.max(t.h[j], nivel[c] + 1e-5);
        m.mete(nivel[j], j);
      }
    }
    // Lo que quedó por debajo del nivel del agua es un lago, si es grande.
    const hondo = i => t.h[i] > 0 && nivel[i] - t.h[i] > 0.012, visto = new Uint8Array(W * H);
    t.lago = new Uint8Array(W * H); t.hondura = new Float32Array(W * H).fill(-0.006);
    for (let i = 0; i < W * H; i++) {
      if (visto[i] || !hondo(i)) continue;
      const g = [i]; visto[i] = 1;
      for (let n = 0; n < g.length; n++) { const x = g[n] % W; for (const j of [x < W - 1 ? g[n] + 1 : -1, x ? g[n] - 1 : -1, g[n] + W, g[n] - W]) if (j >= 0 && j < W * H && !visto[j] && hondo(j)) { visto[j] = 1; g.push(j); } }
      if (g.length > 14 && t.clima[i] !== DESIERTO) for (const c of g) { t.lago[c] = 1; t.hondura[c] = nivel[c] - t.h[c] - 0.012; }
    }
    const caudal = new Float32Array(W * H);
    for (let n = orden.length - 1; n >= 0; n--) {
      const c = orden[n];
      caudal[c] += t.clima[c] === DESIERTO ? 0.08 : t.clima[c] === HIELO ? 0.35 : 1 + 1.2 * t.humedad[c];
      if (baja[c] >= 0) caudal[baja[c]] += caudal[c];
    }
    // Un río empieza donde se ha juntado bastante agua y sigue hasta el mar.
    const usada = new Uint8Array(W * H), rios = [];
    const fuentes = orden.filter(c => caudal[c] > 62 && t.clima[c] !== HIELO).sort((a, b) => t.h[b] - t.h[a]);
    for (const f of fuentes) {
      if (usada[f]) continue;
      const curso = [];
      for (let c = f; c >= 0; c = baja[c]) { curso.push(c); if (t.h[c] <= 0 || usada[c]) break; usada[c] = 1; }
      if (curso.length > 9) rios.push({ curso, caudal: caudal[curso[curso.length - 2]] });
    }
    t.rio = new Uint8Array(W * H);
    for (const r of rios) for (const c of r.curso) if (t.h[c] > 0) t.rio[c] = 1;
    t.rios = rios;
  }

  /* ---- Una tierra donde quepa la casa ---- */

  const CODIGO = { hielo: HIELO, montaña: MONTAÑA, desierto: DESIERTO, bosque: BOSQUE, llano: LLANO };
  /** ¿Es ese sitio de los que dice su nombre? El mar es la costa. */
  T.es = (t, i, tipo) => t.h[i] > 0 && !t.lago[i] && (tipo === "mar" ? t.orilla[i] <= 2 && t.clima[i] !== HIELO && t.anchura[i] > 0 : t.clima[i] === CODIGO[tipo] && (tipo === "hielo" || t.orilla[i] > 3));
  T.tipo = (t, i) => (t.clima[i] !== HIELO && t.orilla[i] <= 2 ? "mar" : T.CLIMAS[t.clima[i]]);

  /**
   * Busca una tierra que tenga, en la latitud de la casa, un sitio como el que su nombre pide.
   * Las estrellas ya dicen a qué latitud está; la tierra se acomoda.
   */
  T.haz = function haz(clave, casa) {
    let mejor = null;
    for (let intento = 0; intento < 14; intento++) {
      const t = levanta(`${clave}|${intento}`, casa.cuanta), fila = Math.round(T.filaDe(casa.lat));
      t.orilla = T.lejania(i => t.h[i] <= 0); t.lago = new Uint8Array(W * H); t.anchura = new Uint8Array(W * H).fill(1);
      const sitios = [];
      for (let y = fila - 1; y <= fila + 1; y++) for (let x = 24; x < W - 24; x++) if (T.es(t, y * W + x, casa.tipo)) sitios.push(y * W + x);
      const climas = T.CLIMAS.slice(1).filter((_, c) => t.clima.reduce((n, k) => n + (k === c + 1), 0) > 350).length;
      const nota = Math.min(1, sitios.length / 6) * 10 + climas;
      if (!mejor || nota > mejor.nota) mejor = { t, sitios, nota };
      if (nota >= 15) break;
    }
    const { t, sitios } = mejor, dado = OC.azar(clave, "casa");
    moja(t);
    const secos = sitios.filter(i => !t.lago[i]);
    if (secos.length) t.casa = dado.elige(secos);
    else {
      // No ha salido ninguna que valga: se le hace el sitio en la tierra más cercana.
      let i = 0, d = Infinity;
      const fila = Math.round(T.filaDe(casa.lat));
      for (let y = Math.max(2, fila - 1); y <= Math.min(H - 3, fila + 1); y++) for (let x = 24; x < W - 24; x++) { const c = y * W + x, e = Math.abs(x - W / 2) + (t.h[c] > 0 ? 0 : 500); if (e < d) { d = e; i = c; } }
      t.casa = i;
      if (t.h[i] <= 0) t.h[i] = 0.01;
      if (casa.tipo !== "mar") t.clima[i] = CODIGO[casa.tipo];
    }
    return t;
  };
})(globalThis.OC ??= {});
