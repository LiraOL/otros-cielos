// Geometría del cielo. Ángulos en radianes.
//
// Las estrellas se guardan como vectores en coordenadas ecuatoriales: el eje z apunta al polo
// norte del cielo. Todos los lugares están en el hemisferio norte, así que el polo se ve siempre.
(function (OC) {
  "use strict";
  const TAU = 2 * Math.PI, G = Math.PI / 180;

  const A = OC.astro = { TAU, G };

  A.vector = (ra, dec) => [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
  A.ra = v => (Math.atan2(v[1], v[0]) + TAU) % TAU;
  A.dec = v => Math.asin(Math.max(-1, Math.min(1, v[2])));
  A.punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  A.cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  A.unidad = v => { const n = Math.hypot(...v) || 1; return [v[0] / n, v[1] / n, v[2] / n]; };
  A.angulo = (a, b) => Math.acos(Math.max(-1, Math.min(1, A.punto(a, b))));
  A.centro = vs => A.unidad(vs.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]));
  /** Diferencia de ángulos entre -π y π. */
  A.giro = x => ((x + Math.PI) % TAU + TAU) % TAU - Math.PI;

  /** Lo más alto que llega una declinación vista desde una latitud. */
  A.culminacion = (dec, lat) => Math.PI / 2 - Math.abs(lat - dec);
  /** Media vuelta que pasa sobre el horizonte: 0 si no sale, π si no se pone. */
  A.semiarco = (dec, lat) => Math.acos(Math.max(-1, Math.min(1, -Math.tan(lat) * Math.tan(dec))));

  /**
   * Plano tangente en `c`, tal como se ve desde dentro del cielo con el norte arriba:
   * el este queda a la izquierda. Devuelve v → [x, y] en radianes.
   */
  A.plano = function plano(c) {
    const ra = A.ra(c), este = [-Math.sin(ra), Math.cos(ra), 0], norte = A.cruz(c, este);
    return v => { const z = A.punto(v, c); return [-A.punto(v, este) / z, A.punto(v, norte) / z]; };
  };

  /** Sol: la parte del año que ha pasado desde el equinoccio de primavera (0 a 1) dice dónde está. */
  A.INCLINACION = 23 * G;
  A.ecliptica = lon => {
    const y = Math.sin(lon), e = A.INCLINACION;
    return [Math.cos(lon), y * Math.cos(e), y * Math.sin(e)];
  };
  A.sol = año => TAU * año;

  // Un calendario puede empezar en otra estación. `desde` es la parte del año solar que ya ha pasado la primera noche.
  /** Ascensión recta que pasa por el sur a esa hora (24 = medianoche; de 19 a 29 es de noche). */
  A.tiempoSideral = (año, hora, desde = 0) => A.sol(año + desde) + Math.PI + TAU * (hora - 24) / 24;
  /** Al revés: qué noche del año hace falta para tener ese tiempo sideral a esa hora. */
  A.nochePara = (ts, hora, desde = 0) => { const n = ((ts - Math.PI - TAU * (hora - 24) / 24) / TAU % 1 + 1) % 1; return desde ? (n + 1 - desde) % 1 : n; };

  /**
   * La noche eterna: pasan los días y no amanece. Recibe los días que van, con decimales, y dice
   * en qué momento está el cielo. La luz se queda en medianoche y el giro va aparte.
   */
  A.sinAlba = (dias, noches) => { const t = dias / noches, ciclo = Math.floor(t); return { ciclo, año: t - ciclo, hora: 24, giro: TAU * (dias - Math.floor(dias)) }; };

  /** Matriz de ecuatoriales a [este, norte, arriba]. */
  A.aHorizonte = (ts, lat) => {
    const c = Math.cos(ts), s = Math.sin(ts), sf = Math.sin(lat), cf = Math.cos(lat);
    return [-s, c, 0, -c * sf, -s * sf, cf, c * cf, s * cf, sf];
  };
  A.aplica = (m, v) => [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  A.altura = h => Math.asin(Math.max(-1, Math.min(1, h[2])));
  A.acimut = h => (Math.atan2(h[0], h[1]) + TAU) % TAU;    // 0 norte, π/2 este

  /** Matriz de [este, norte, arriba] a la mirada: x derecha, y arriba, z adelante. */
  A.mirada = (az, alt) => {
    const sa = Math.sin(az), ca = Math.cos(az), sh = Math.sin(alt), ch = Math.cos(alt);
    return [ca, -sa, 0, -sa * sh, -ca * sh, ch, sa * ch, ca * ch, sh];
  };
  A.porMatriz = (p, q) => {
    const r = new Array(9);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[3 * i + j] = p[3 * i] * q[j] + p[3 * i + 1] * q[3 + j] + p[3 * i + 2] * q[6 + j];
    return r;
  };
  /** Proyección estereográfica: las figuras no se deforman al acercarse a los bordes. */
  A.proyecta = w => { const k = 2 / (1 + w[2]); return [w[0] * k, w[1] * k]; };
})(globalThis.OC ??= {});
