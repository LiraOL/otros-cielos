// Azar repetible: el mismo nombre da siempre los mismos números.
//
// Los scripts son clásicos, sin módulos, para que index.html funcione con doble clic,
// sin servidor. Todo cuelga de un único objeto global, OC.
(function (OC) {
  "use strict";

  /** «  Ávila » y «avila» son el mismo sitio. La ñ se respeta: Peña no es Pena. */
  OC.normaliza = nombre => String(nombre).toLowerCase().normalize("NFD")
    .replace(/n\u0303/g, "ñ").replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ").trim();

  /** Cuatro enteros de 32 bits a partir de un texto. */
  function mezcla(texto) {
    let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
    for (let i = 0; i < texto.length; i++) {
      const k = texto.charCodeAt(i);
      a = b ^ Math.imul(a ^ k, 597399067);
      b = c ^ Math.imul(b ^ k, 2869860233);
      c = d ^ Math.imul(c ^ k, 951274213);
      d = a ^ Math.imul(d ^ k, 2716044179);
    }
    a = Math.imul(c ^ (a >>> 18), 597399067);
    b = Math.imul(d ^ (b >>> 22), 2869860233);
    c = Math.imul(a ^ (c >>> 17), 951274213);
    d = Math.imul(b ^ (d >>> 19), 2716044179);
    return [a ^ b ^ c ^ d, b ^ a, c ^ a, d ^ a].map(n => n >>> 0);
  }

  /**
   * Un generador por canal. Cada parte del cielo usa el suyo, así que cambiar cómo se
   * eligen, por ejemplo, las lunas no mueve ni una estrella.
   */
  OC.azar = function azar(clave, canal) {
    let [a, b, c, d] = mezcla(`${canal}|${clave}`);
    const r = () => {                       // sfc32
      const t = (((a + b) | 0) + d) | 0;
      d = (d + 1) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = ((c << 21) | (c >>> 11)) + t | 0;
      return (t >>> 0) / 4294967296;
    };
    for (let i = 0; i < 12; i++) r();

    const dado = {
      r,
      ent: n => Math.floor(r() * n),
      entre: (x, y) => x + (y - x) * r(),
      si: p => r() < p,
      elige: lista => lista[Math.floor(r() * lista.length)],
      normal: () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()),
      /** Elige según el peso que da `peso(x)`; los de peso 0 no salen. */
      pesa(lista, peso) {
        const pesos = lista.map(peso);
        let t = r() * pesos.reduce((s, p) => s + p, 0);
        for (let i = 0; i < lista.length; i++) if ((t -= pesos[i]) < 0) return lista[i];
        return lista[lista.length - 1];
      },
      baraja(lista) {
        const l = [...lista];
        for (let i = l.length - 1; i > 0; i--) { const j = dado.ent(i + 1); [l[i], l[j]] = [l[j], l[i]]; }
        return l;
      }
    };
    return dado;
  };

  /**
   * Curva cerrada y suave con valores entre -1 y 1: ruido(0) = ruido(2π).
   * Sirve para el horizonte y para los grumos de la franja blanca.
   */
  OC.ruido = function ruido(dado, desde, hasta, aspereza = 1) {
    const ondas = [];
    let total = 0;
    for (let f = desde; f <= hasta; f++) {
      const amp = dado.entre(0.4, 1) / Math.pow(f / desde, aspereza);
      ondas.push([f, amp, dado.entre(0, 2 * Math.PI)]);
      total += amp * amp;
    }
    const escala = 1 / (1.6 * Math.sqrt(total / 2));
    return x => {
      let s = 0;
      for (const [f, amp, fase] of ondas) s += amp * Math.sin(f * x + fase);
      return Math.tanh(1.15 * s * escala);
    };
  };
})(globalThis.OC ??= {});
