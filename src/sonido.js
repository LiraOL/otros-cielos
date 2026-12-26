// El sonido, hecho aquí mismo: no hay ni una grabación.
//
// Debajo suena el sitio (olas, viento, grillos, hielo) y encima, de vez en cuando, una
// estrella. La altura en el cielo es la nota, el color es el timbre, el brillo es el volumen y
// el lado de la pantalla es el oído. Cada gente tiene su escala.
(function (OC) {
  "use strict";
  const { TAU, G } = OC.astro;
  const HZ = 22050, DURA = 24;

  /* ---- El ambiente: se calcula una vez, muestra a muestra ---- */

  /** Filtro de estado variable, para que el viento pueda cambiar de vocal. */
  function filtro() { let b = 0, p = 0; return (x, hz, q) => { const f = 2 * Math.sin(Math.PI * Math.min(hz, HZ / 6) / HZ); b += f * p; const a = x - b - p / q; p += f * a; return { bajo: b, banda: p, alto: a }; }; }
  /** Curva lenta que acaba donde empieza, para que el bucle no se note. */
  const lenta = (dado, n) => { const f = Array.from({ length: n }, (_, i) => [i + 1, dado.r() * TAU, 1 / Math.sqrt(i + 1)]), m = f.reduce((t, x) => t + x[2], 0); return t => f.reduce((s, [k, a, w]) => s + w * Math.sin(TAU * k * t / DURA + a), 0) / m; };

  const SITIOS = {
    mar(dado, lado) {
      // Tres trenes de olas que no llegan a la vez. Cada una sube despacio, rompe y se retira.
      const olas = [8, 6, 4.8].map((T, i) => ({ T, d: dado.r() * T + lado * 0.5, w: [1, 0.6, 0.42][i], f: filtro() })), fondo = filtro();
      return (t, r) => {
        let s = fondo(r, 260, 0.7).bajo * 0.35;
        for (const o of olas) {
          const u = (((t + o.d) % o.T) + o.T) % o.T / o.T, sube = u < 0.38 ? (u / 0.38) ** 2.4 : Math.exp(-(u - 0.38) * 5.2) * (1 - ((u - 0.38) / 0.62) ** 4);
          s += o.f(r, 280 + 1900 * sube, 0.6).bajo * o.w * sube * 0.8;
        }
        return s;
      };
    },
    montaña(dado) { const f = filtro(), g = filtro(), a = lenta(dado, 7), b = lenta(dado, 5); return (t, r) => { const v = 0.5 + 0.5 * a(t); return f(r, 240 + 420 * v, 5).banda * (0.12 + 0.5 * v * v) + g(r, 700 + 500 * b(t), 9).banda * 0.13 * v ** 3; }; },
    desierto(dado) { const f = filtro(), g = filtro(), a = lenta(dado, 6), b = lenta(dado, 9); return (t, r) => { const v = 0.5 + 0.5 * a(t), w = Math.max(0, b(t)); return f(r, 170 + 160 * v, 2).banda * (0.16 + 0.42 * v * v) + g(r, 3300, 0.8).banda * 0.05 * w * w; }; },
    bosque(dado) { const f = filtro(), g = filtro(), a = lenta(dado, 8); return (t, r) => { const v = 0.5 + 0.5 * a(t); return g(r, 1500 + 1300 * v, 0.7).banda * (0.04 + 0.22 * v ** 3) + f(r, 220, 1).bajo * 0.16 * v; }; },
    hielo(dado) { const f = filtro(), g = filtro(), a = lenta(dado, 5), b = lenta(dado, 7); return (t, r) => { const v = 0.5 + 0.5 * a(t); return f(r, 130 + 170 * v, 4).banda * (0.2 + 0.4 * v) + g(r, 1050 + 350 * b(t), 16).banda * 0.1 * v ** 4; }; },
    llano(dado) { const f = filtro(), a = lenta(dado, 6); return (t, r) => { const v = 0.5 + 0.5 * a(t); return f(r, 420 + 300 * v, 0.8).banda * (0.07 + 0.2 * v * v); }; }
  };
  // Los grillos: [cuántos, cada cuántos segundos canta cada uno]
  const GRILLOS = { bosque: [3, 1.5], llano: [5, 1.1], mar: [1, 2.4], desierto: [1, 2] };

  /** Dos canales de ambiente, en bucle. Sin tarjeta de sonido de por medio, para poder probarlo. */
  OC.ambiente = function ambiente(clave, sitio) { const g = aTrozos(clave, sitio); for (;;) { const { done, value } = g.next(); if (done) return value; } };
  // Es medio segundo de cuentas: en la página se hace a ratos, entre fotograma y fotograma.
  function* aTrozos(clave, sitio) {
    const n = HZ * DURA, cruce = HZ * 2, canales = [new Float32Array(n), new Float32Array(n)];
    for (const [lado, c] of canales.entries()) {
      const dado = OC.azar(clave, "ambiente"), ruido = OC.azar(clave, `soplo ${lado}`), hace = SITIOS[sitio](dado, lado);
      const todo = new Float32Array(n + cruce); let pardo = 0;
      for (let i = 0; i < n + cruce; i++) { const b = ruido.r() * 2 - 1; pardo = pardo * 0.97 + b * 0.24; todo[i] = hace(i / HZ, pardo * 0.7 + b * 0.3); if (i % 3000 === 0) yield; }
      for (let i = 0; i < n; i++) { const k = i < cruce ? i / cruce : 1; c[i] = todo[i] * Math.sqrt(k) + (i < cruce ? todo[n + i] * Math.sqrt(1 - k) : 0); }
      yield;
    }
    const [cuantos, cada] = GRILLOS[sitio] ?? [0, 1], dado = OC.azar(clave, "grillos");
    for (let g = 0; g < cuantos; g++) {
      const hz = dado.entre(3700, 4700), pan = dado.r(), luz = dado.entre(0.006, 0.02), T = DURA / Math.round(DURA / (cada * dado.entre(0.8, 1.3))), fase = dado.r() * T, silabas = 3 + dado.ent(3);
      for (let t0 = fase; t0 < DURA - 0.3; t0 += T) {
        if (dado.r() < 0.22) continue;
        for (let k = 0; k < silabas; k++) { const i0 = Math.floor((t0 + k * 0.047) * HZ), L = Math.floor(0.03 * HZ); for (let i = 0; i < L; i++) { const v = Math.sin(TAU * hz * i / HZ) * Math.sin(Math.PI * i / L) ** 2 * luz; canales[0][(i0 + i) % n] += v * (1 - pan); canales[1][(i0 + i) % n] += v * pan; } }
      }
    }
    // Todos los sitios acaban sonando igual de fuerte.
    let e = 0; for (const c of canales) for (const v of c) e += v * v;
    const k = 0.08 / Math.sqrt(e / (2 * n) || 1);
    for (const c of canales) for (let i = 0; i < n; i++) c[i] = Math.max(-0.9, Math.min(0.9, c[i] * k));
    return { hz: HZ, canales };
  }

  /* ---- Las estrellas ---- */

  const ESCALAS = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 5, 7, 9], [0, 2, 3, 7, 8], [0, 1, 5, 7, 8], [0, 2, 4, 6, 9], [0, 3, 5, 8, 10], [0, 2, 3, 7, 9]];
  /** La escala de una gente: una raíz y cinco notas. */
  OC.escala = function escala(cielo) { const dado = OC.azar(cielo.clave.split("|")[0], "escala"); return { raiz: 110 * 2 ** ((cielo.gente ? OC.azar(`${cielo.claveMundo}|${cielo.gente.i}`, "raíz").ent(8) : dado.ent(8)) / 12), notas: ESCALAS[(cielo.gente ? OC.azar(`${cielo.claveMundo}|${cielo.gente.i}`, "modo") : dado).ent(ESCALAS.length)] }; };
  /** Tres octavas entre el horizonte y lo más alto. */
  OC.notaDe = (escala, alt) => { const g = Math.max(0, Math.min(14, Math.floor(alt / (Math.PI / 2) * 15))); return escala.raiz * 2 ** (Math.floor(g / 5) + 1 + escala.notas[g % 5] / 12); };

  OC.Sonido = class {
    constructor(vista) { this.vista = vista; this.vivo = false; this.turno = 0; this.quedo = false; }     // quedo: solo el ambiente, para dormir

    get puede() { return "AudioContext" in window; }
    async enciende() {
      if (!this.puede) return;
      if (!this.ctx) {
        const c = this.ctx = new AudioContext(), t = c.createDynamicsCompressor();
        t.threshold.value = -14; t.ratio.value = 6;
        this.todo = c.createGain(); this.todo.gain.value = 0; this.todo.connect(t).connect(c.destination);
        // Un valle: el eco es ruido que se apaga.
        const eco = c.createConvolver(), L = Math.floor(c.sampleRate * 3.6), b = c.createBuffer(2, L, c.sampleRate), r = OC.azar("valle", "eco");
        for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { const u = i / L; y += (r.r() * 2 - 1 - y) * (0.7 - 0.62 * u); d[i] = y * Math.exp(-5.2 * u) * Math.min(1, i / 900); } }
        eco.buffer = b; this.eco = c.createGain(); this.eco.gain.value = 0.9; this.eco.connect(eco).connect(this.todo);
      }
      this.vivo = true; this.proxima = this.raro = Infinity; await this.ctx.resume();
      this.todo.gain.setTargetAtTime(0.9, this.ctx.currentTime, 0.7);
      if (this.vista.cielo) { if (this.sitio === this.vista.cielo.clave) { this.proxima = this.ctx.currentTime + 1; this.raro = this.proxima + 12; } else this.pon(this.vista.cielo); }
      clearInterval(this.reloj); this.reloj = setInterval(() => this.#late(), 250);
    }
    apaga() {
      if (!this.ctx || !this.vivo) return;
      this.vivo = false; clearInterval(this.reloj);
      this.todo.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      setTimeout(() => { if (!this.vivo) this.ctx.suspend(); }, 1400);
    }

    /** Cambia de sitio: un ambiente se va mientras llega el otro. */
    async pon(cielo) {
      this.escala = OC.escala(cielo); this.cielo = cielo;
      if (!this.vivo || this.sitio === cielo.clave) return;
      this.sitio = cielo.clave;
      const cuentas = aTrozos(cielo.clave, cielo.pueblo); let a = null;
      while (!a) {
        const hasta = performance.now() + 7;
        while (performance.now() < hasta) { const { done, value } = cuentas.next(); if (done) { a = value; break; } }
        if (!a) await new Promise(r => setTimeout(r, 4));
        if (this.sitio !== cielo.clave) return;          // mientras tanto se ha ido a otra parte
      }
      const c = this.ctx, b = c.createBuffer(2, a.canales[0].length, a.hz), f = c.createBufferSource(), g = c.createGain(), t = c.currentTime;
      a.canales.forEach((d, i) => b.copyToChannel(d, i)); f.buffer = b; f.loop = true;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 2.6); f.connect(g).connect(this.todo); f.start();
      if (this.fondo) { const v = this.fondo; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.8); v.f.stop(t + 5); }
      this.fondo = { f, g }; this.proxima = t + 1.5; this.raro = t + 9 + Math.random() * 14;
    }

    /** Una nota. */
    nota(hz, { cuando = this.ctx.currentTime, fuerza = 0.5, pan = 0, color = 3 } = {}) {
      const c = this.ctx, g = c.createGain(), p = c.createStereoPanner(), largo = 2.6 + 2.4 * fuerza, ataque = 0.012 + 0.03 * Math.max(0, color - 2);
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan)); g.connect(p); p.connect(this.todo); p.connect(this.eco);
      const pico = 0.05 + 0.11 * fuerza;
      g.gain.setValueAtTime(0, cuando); g.gain.linearRampToValueAtTime(pico, cuando + ataque); g.gain.exponentialRampToValueAtTime(0.0004, cuando + largo);
      // Azules: cristal. Blancas: campana. Amarillas y rojas: caña y madera.
      const partes = color <= 1 ? [[1, 1], [2.01, 0.34], [5.4, 0.09]] : color <= 3 ? [[1, 1], [2, 0.22], [3.01, 0.12]] : [[1, 1], [0.5, 0.42], [3, 0.1]];
      for (const [k, w] of partes) {
        const o = c.createOscillator(), q = c.createGain(); o.frequency.value = hz * k; o.detune.value = (Math.random() - 0.5) * 5;
        q.gain.setValueAtTime(w, cuando); if (k > 1) q.gain.exponentialRampToValueAtTime(w * 0.02, cuando + largo * 0.45);
        o.connect(q).connect(g); o.start(cuando); o.stop(cuando + largo + 0.05);
      }
    }
    /** Suena una estrella, y se la ve sonar. */
    estrella(e, retraso = 0, fuerza) {
      const v = this.vista, h = v.horizontales(e.v), q = v.estrella(e.v);
      if (h.alt < 0) return;
      this.nota(OC.notaDe(this.escala, h.alt), { cuando: this.ctx.currentTime + retraso, fuerza: fuerza ?? Math.max(0.08, Math.min(1, (5 - e.m) / 5)), pan: q[2] > 0 ? (q[0] / v.W - 0.5) * 1.6 : 0, color: e.color });
      setTimeout(() => v.suena(e), retraso * 1000);
    }
    /** Cada figura tiene su melodía: sus estrellas, siguiendo las líneas. */
    figura(f) {
      if (!this.vivo) return;
      const orden = [], vistas = new Set();
      for (const [a, b] of f.aristas) for (const i of [a, b]) if (!vistas.has(i)) { vistas.add(i); orden.push(f.estrellas[i]); }
      orden.forEach((e, i) => this.estrella(e, 0.25 + i * 0.27));
      this.proxima = this.ctx.currentTime + orden.length * 0.27 + 3;
    }

    #late() {
      const t = this.ctx.currentTime, v = this.vista;
      if (!v.cielo || document.hidden || this.quedo) return;
      if (t > this.proxima) {
        const listas = v.cielo.estrellas.slice(0, 260).filter(e => { const q = v.estrella(e.v); return q[2] > 0 && q[0] > 0 && q[0] < v.W && q[1] > 0 && q[1] < v.H && v.horizontales(e.v).alt > 3 * G; });
        if (listas.length) {
          const a = listas[Math.floor(Math.random() ** 1.7 * listas.length)]; this.estrella(a);
          if (Math.random() < 0.35) { const b = listas[Math.floor(Math.random() * listas.length)]; if (b !== a) this.estrella(b, 0.35 + Math.random() * 0.5); }
        }
        this.proxima = t + 1.6 + Math.random() * 4.4;
      }
      if (t > this.raro) { this.#rareza(); this.raro = t + 18 + Math.random() * 34; }
    }

    /** Cosas que pasan pocas veces y lejos. */
    #rareza() {
      const c = this.ctx, t = c.currentTime + 0.05, pan = Math.random() * 1.6 - 0.8, p = c.createStereoPanner(); p.pan.value = pan; p.connect(this.eco);
      const tono = (hz0, hz1, cuando, dura, vol, tipo = "sine") => { const o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(hz0, cuando); o.frequency.exponentialRampToValueAtTime(hz1, cuando + dura); g.gain.setValueAtTime(0, cuando); g.gain.linearRampToValueAtTime(vol, cuando + Math.min(0.08, dura * 0.3)); g.gain.exponentialRampToValueAtTime(0.0003, cuando + dura); o.connect(g).connect(p); o.start(cuando); o.stop(cuando + dura + 0.05); };
      switch (this.cielo.pueblo) {
        case "bosque": for (const [d, l] of [[0, 0.35], [0.75, 0.16], [0.95, 0.7]]) tono(372, 340, t + d, l, 0.06); break;                  // un búho
        case "montaña": { const hz = 1050 + Math.random() * 500; for (let i = 0; i < 3 + Math.random() * 4; i++) tono(hz, hz * 0.995, t + i * (0.4 + Math.random() * 0.3), 0.6, 0.014, "triangle"); break; }   // una esquila
        case "hielo": tono(900, 90, t, 0.32, 0.05); tono(520, 60, t + 0.14, 0.8, 0.05); break;                                              // el hielo se acomoda
        case "mar": tono(392, 390, t, 2.6, 0.025, "triangle"); tono(1046, 1040, t, 1.4, 0.008); break;                                       // la campana de una boya
        case "llano": for (const d of [0, 0.42]) tono(300, 210, t + d, 0.16, 0.03, "triangle"); break;                                       // un perro, muy lejos
        case "desierto": tono(640, 980, t, 0.5, 0.012); tono(980, 560, t + 0.5, 0.9, 0.014); break;                                          // alguien silba a un camello
      }
    }
  };
})(globalThis.OC ??= {});
