// El cielo en pantalla: un lienzo que se mueve con el dedo, el ratón o las flechas.
(function (OC) {
  "use strict";
  const A = OC.astro, { TAU, G } = A;

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const alfa = (h, a) => `rgba(${rgb(h).join(",")},${a})`;
  const suave = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const tope = (x, a, b) => Math.max(a, Math.min(b, x));

  function lienzo(w, h = w) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  /** Un punto de luz con halo, del color que se pida. */
  function destello(color, nucleo) {
    const c = lienzo(64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (nucleo) { g.addColorStop(0, "#fff"); g.addColorStop(0.11, "#fff"); g.addColorStop(0.2, alfa(color, 0.8)); g.addColorStop(0.38, alfa(color, 0.17)); }
    else { g.addColorStop(0, alfa(color, 1)); g.addColorStop(0.4, alfa(color, 0.45)); g.addColorStop(0.7, alfa(color, 0.12)); }
    g.addColorStop(1, alfa(color, 0));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return c;
  }
  /** Grano muy fino: sin él, los degradados oscuros se ven a franjas. */
  function grano() {
    const c = lienzo(160), x = c.getContext("2d"), d = x.createImageData(160, 160);
    for (let i = 0; i < d.data.length; i += 4) { const n = Math.random() < 0.5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = Math.random() * 9; }
    x.putImageData(d, 0, 0);
    return c;
  }

  /* ---- El horizonte ---- */

  const PASOS = 2880;            // uno cada octavo de grado
  /** Una sierra: puntos al azar que se parten por la mitad una y otra vez, cada vez con menos desvío. */
  function sierra(dado, picos) {
    let h = Array.from({ length: picos }, (_, i) => (i % 2 ? dado.entre(0.45, 1) : dado.entre(0, 0.5)));
    for (let desvio = 0.17; h.length < PASOS; desvio *= 0.56) h = h.flatMap((a, i) => [a, (a + h[(i + 1) % h.length]) / 2 + dado.entre(-desvio, desvio)]);
    return a => { const t = a / TAU * h.length, i = Math.floor(t); return h[i % h.length] + (h[(i + 1) % h.length] - h[i % h.length]) * (t - i); };
  }

  /** Siluetas del horizonte, de la más lejana a la más cercana, y la luz que queda encendida. */
  function tierra(cielo) {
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
  }

  /* ---- La vista ---- */

  OC.Vista = class Vista {
    constructor(lienzoReal, avisa) {
      this.c = lienzoReal; this.x = lienzoReal.getContext("2d"); this.avisa = avisa;
      this.az = Math.PI; this.alt = 30 * G; this.fov = 70 * G;
      this.año = 0.55; this.hora = 23; this.elegida = null; this.encima = null; this.dibujos = true;
      this.calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.paso = { t: 1 }; this.trazo = 1; this.sucio = true;
      this.grano = grano(); this.nube = lienzo(2);
      this.halos = OC.COLORES.map(c => destello(c, true)); this.mancha = destello("#ffffff", false); this.brasa = destello("#ffb45e", true);
      this.titila = Float32Array.from({ length: OC.ESTRELLAS }, () => Math.random() * TAU);
      this.#gestos();
      new ResizeObserver(() => this.mide()).observe(lienzoReal);
      this.mide();
      requestAnimationFrame(t => this.#marcha(t));
    }

    mide() {
      const d = Math.min(2, devicePixelRatio || 1), w = this.c.clientWidth || 1, h = this.c.clientHeight || 1;
      this.W = w; this.H = h; this.d = d;
      this.c.width = Math.round(w * d); this.c.height = Math.round(h * d);
      this.nube.width = Math.ceil(w / 5); this.nube.height = Math.ceil(h / 5);
      this.sucio = true;
    }
    get escala() { return Math.sqrt(this.W * this.H) / 4 / Math.tan(this.fov / 4); }
    /** Altura a la que mirar para que el horizonte quede en esa parte de la pantalla. */
    altPara(parte) { return 2 * Math.atan((parte - 0.5) * this.H / 2 / this.escala); }

    pon(cielo, animado) {
      const n = cielo.estrellas.length, antes = this.cielo && { pos: this.pos.slice(), mag: this.mag.slice(), man: this.man.slice(), pol: this.pol.slice() };
      this.hacia = { pos: new Float32Array(n * 3), mag: new Float32Array(n), man: new Float32Array(cielo.franja.manchas.length * 3), pol: new Float32Array(cielo.franja.polvo.flat()) };
      cielo.estrellas.forEach((e, i) => { this.hacia.pos.set(e.v, i * 3); this.hacia.mag[i] = e.m; });
      cielo.franja.manchas.forEach((m, i) => this.hacia.man.set(m.v, i * 3));
      this.viejo = antes && animado && !this.calma ? { ...antes, tierra: this.tierra, p: this.p } : null;
      this.pos = this.hacia.pos.slice(); this.mag = this.hacia.mag.slice(); this.man = this.hacia.man.slice(); this.pol = this.hacia.pol.slice();
      this.cielo = cielo; this.p = OC.PALETAS[cielo.paleta]; this.tierra = tierra(cielo); this.elegida = this.encima = null; this.fugaz = null;
      this.paso = { t: this.viejo ? 0 : 1 }; this.trazo = this.calma ? 1 : 0; this.sucio = true;
      const dado = OC.azar(cielo.clave, "aurora");
      this.aurora = cielo.pueblo === "hielo" ? { az: dado.entre(-0.7, 0.7), ancho: dado.entre(0.8, 1.4), onda: OC.ruido(dado, 2, 9, 0.6), luz: OC.ruido(dado, 5, 40, 0.5) } : null;
    }

    /* Dónde está cada cosa ahora */
    prepara() {
      this.ts = A.tiempoSideral(this.año, this.hora);
      this.mh = A.aHorizonte(this.ts, this.cielo.latitud);
      this.mm = A.mirada(this.az, this.alt);
      this.m = A.porMatriz(this.mm, this.mh);
    }
    aPantalla(w) { const [x, y] = A.proyecta(w), e = this.escala; return [this.W / 2 + x * e, this.H / 2 - y * e, w[2]]; }
    estrella(v) { return this.aPantalla(A.aplica(this.m, v)); }
    punto(az, alt) { return this.aPantalla(A.aplica(this.mm, [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt)])); }
    suelo(az) { const h = this.tierra.capas.at(-1).h, i = Math.round(az / TAU * PASOS) % PASOS; return Math.max(0, h[i]); }
    horizontales(v, año = this.año, hora = this.hora) { const h = A.aplica(A.aHorizonte(A.tiempoSideral(año, hora), this.cielo.latitud), v); return { az: A.acimut(h), alt: A.altura(h) }; }

    /* ---- Moverse ---- */

    /** Va hasta esa mirada y ese momento. Lo que no se diga se queda como está. */
    ve(a, ms = 1500) {
      const de = { az: this.az, alt: this.alt, fov: this.fov, año: this.año, hora: this.hora }, fin = { ...de, ...a };
      fin.az = de.az + A.giro(fin.az - de.az);
      fin.alt = tope(fin.alt, 12 * G, 80 * G);
      // Por el lado más corto del año: del invierno a la primavera no se pasa por el verano.
      fin.año = de.año + (((fin.año - de.año + 0.5) % 1 + 1) % 1 - 0.5);
      if (this.calma) ms = 0;
      this.viaje = { de, fin, ms, t0: null };
      this.sucio = true;
    }
    mira(az, alt) { this.viaje = null; this.az = (az + TAU) % TAU; this.alt = tope(alt, 12 * G, 80 * G); this.sucio = true; }
    acerca(k) { this.viaje = null; this.fov = tope(this.fov * k, 26 * G, 118 * G); this.sucio = true; }

    /** Hacia dónde y cuándo mirar para llevarse la mejor impresión de este cielo. */
    mejorVista() {
      const { cielo } = this, alt = this.altPara(0.8), hora = 23, ancho = Math.min(1.1, this.fov * 0.62 * Math.sqrt(this.W / this.H));
      let mejor = null;
      for (let n = 0; n < 24; n++) {
        const año = n / 24, mh = A.aHorizonte(A.tiempoSideral(año, hora), cielo.latitud);
        const figs = cielo.figuras.map(f => ({ h: A.aplica(mh, f.centro), v: f.hechos.brilla ? 2.4 : f.clara.m < 2 ? 1.4 : 1 }));
        const lunas = cielo.lunas.map(l => { const u = OC.luna(cielo, l, año, hora); return { h: A.aplica(mh, u.v), u, l }; });
        const claro = lunas.reduce((s, { h, u, l }) => s + (h[2] > 0 ? u.llena * l.radio / G : 0), 0);
        const franja = Array.from({ length: 40 }, (_, i) => cielo.franja.punto(i / 40 * TAU, 0)).map(v => [A.aplica(mh, v), cielo.franja.luz(v)]);
        for (let j = 0; j < 24; j++) {
          const az = j / 24 * TAU, lejos = h => Math.abs(A.giro(A.acimut(h) - az)) / ancho;
          let v = -3 * claro;
          for (const f of figs) { const a = A.altura(f.h) / G; if (a > 12 && a < 62) v += f.v * Math.max(0, 1 - lejos(f.h) ** 2); }
          for (const [h, luz] of franja) if (h[2] > 0.15) v += 0.42 * luz * Math.max(0, 1 - lejos(h) ** 2);
          for (const { h, u } of lunas) { const a = A.altura(h) / G; if (a > 12 && a < 50 && u.llena < 0.6 && u.llena > 0.05 && lejos(h) < 0.7) v += 2.6; }
          if (Math.abs(A.giro(this.tierra.luz.a - az)) < ancho * 0.8) v += 0.8;
          if (!mejor || v > mejor.v) mejor = { v, az, año };
        }
      }
      return { az: mejor.az, alt, año: mejor.año, hora };
    }

    /** Enseña una figura; si ahora no se ve, viaja a una noche en que sí. */
    enseña(i) {
      this.elegida = i; this.sucio = true;
      const f = this.cielo.figuras[i], otra = f.otra != null && f.hecho !== "nunca" ? this.cielo.figuras[f.otra] : null;
      const centro = otra ? A.centro([f.centro, otra.centro]) : f.centro, donde = {};
      const alta = v => this.horizontales(v).alt > 14 * G;
      if (!alta(f.centro) || (otra && !alta(otra.centro))) {
        donde.hora = 24;
        donde.año = OC.mejorNoche({ ra: A.ra(centro) });
      }
      const h = this.horizontales(centro, donde.año ?? this.año, donde.hora ?? this.hora);
      // Se mira un poco por debajo para que quede en la parte libre de la pantalla.
      this.ve({ ...donde, az: h.az, alt: h.alt - (this.W < 720 ? 14 : 4) * G });
    }

    #gestos() {
      const dedos = new Map(); let movido = 0, pinza = 0;
      const lugar = e => { const r = this.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      this.c.addEventListener("pointerdown", e => { this.c.setPointerCapture(e.pointerId); dedos.set(e.pointerId, lugar(e)); movido = 0; pinza = 0; this.viaje = null; });
      this.c.addEventListener("pointermove", e => {
        const p = lugar(e), q = dedos.get(e.pointerId);
        if (!q) { this.#sobre(p); return; }
        dedos.set(e.pointerId, p);
        if (dedos.size === 2) {
          const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinza) this.acerca(pinza / d);
          pinza = d; movido = 99; return;
        }
        const dx = p[0] - q[0], dy = p[1] - q[1];
        movido += Math.hypot(dx, dy);
        if (movido < 5) return;
        this.c.classList.add("agarrado");
        this.mira(this.az - dx / this.escala / Math.max(0.35, Math.cos(this.alt)), this.alt + dy / this.escala);
      });
      const suelta = e => {
        if (!dedos.delete(e.pointerId)) return;
        pinza = 0; this.c.classList.remove("agarrado");
        if (e.type === "pointerup" && movido < 5) this.avisa.toca(this.#cual(lugar(e), e.pointerType === "mouse" ? 16 : 30), this.#luzEn(lugar(e)));
      };
      this.c.addEventListener("pointerup", suelta);
      this.c.addEventListener("pointercancel", suelta);
      this.c.addEventListener("pointerleave", () => this.#sobre(null));
      this.c.addEventListener("wheel", e => { e.preventDefault(); this.acerca(Math.exp(e.deltaY * 0.0011)); }, { passive: false });
      this.c.addEventListener("keydown", e => {
        const paso = this.fov / 12, m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (m) this.mira(this.az + m[0] * paso, this.alt + m[1] * paso);
        else if (e.key === "+") this.acerca(0.85); else if (e.key === "-") this.acerca(1.18);
        else return;
        e.preventDefault();
      });
    }
    #sobre(p) {
      const i = p ? this.#cual(p, 14) : null;
      if (i === this.encima) return;
      this.encima = i; this.c.style.cursor = i == null ? "" : "pointer"; this.sucio = true;
    }
    #luzEn(p) {
      const l = this.tierra.luz, q = this.punto(l.a, l.h * G);
      return q[2] > 0 && Math.hypot(q[0] - p[0], q[1] - p[1]) < 22;
    }
    /** La figura que hay bajo un punto: cuenta la distancia a sus líneas. */
    #cual(p, cerca) {
      if (!this.dibujos || this.paso.t < 1) return null;
      this.prepara();
      let mejor = null, d = cerca;
      for (const f of this.cielo.figuras) {
        if (this.horizontales(f.centro).alt < 0) continue;
        const q = f.estrellas.map(e => this.estrella(e.v));
        for (const [a, b] of f.aristas) {
          if (q[a][2] < 0 || q[b][2] < 0) continue;
          const dx = q[b][0] - q[a][0], dy = q[b][1] - q[a][1], t = tope(((p[0] - q[a][0]) * dx + (p[1] - q[a][1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
          const e = Math.hypot(p[0] - q[a][0] - t * dx, p[1] - q[a][1] - t * dy);
          if (e < d) { d = e; mejor = f.i; }
        }
      }
      return mejor;
    }

    /* ---- Dibujar ---- */

    #marcha(ahora) {
      requestAnimationFrame(t => this.#marcha(t));
      if (!this.cielo) return;
      const dt = Math.min(0.1, (ahora - (this.ultimo ?? ahora)) / 1000);
      let mueve = this.sucio;
      if (this.paso.t < 1) {
        this.paso.t = Math.min(1, this.paso.t + dt / 1.3);
        const t = suave(this.paso.t), mezcla = (a, b, o) => { for (let i = 0; i < o.length; i++) o[i] = a[i] + (b[i] - a[i]) * t; };
        mezcla(this.viejo.pos, this.hacia.pos, this.pos); mezcla(this.viejo.mag, this.hacia.mag, this.mag); mezcla(this.viejo.man, this.hacia.man, this.man); mezcla(this.viejo.pol, this.hacia.pol, this.pol);
        if (this.paso.t >= 1) this.viejo = null;
        mueve = true;
      } else if (this.trazo < 1) { this.trazo = Math.min(1, this.trazo + dt / 1.1); mueve = true; }
      if (this.viaje) {
        const v = this.viaje; v.t0 ??= ahora;
        const t = v.ms ? Math.min(1, (ahora - v.t0) / v.ms) : 1, s = suave(t);
        for (const k of ["az", "alt", "fov", "año", "hora"]) this[k] = v.de[k] + (v.fin[k] - v.de[k]) * s;
        this.az = (this.az + TAU) % TAU; this.año = ((this.año % 1) + 1) % 1;
        if (t >= 1) this.viaje = null;
        this.avisa.tiempo(); mueve = true;
      }
      if (this.corre) {
        this.hora += dt / 5;
        if (this.hora >= 29) { this.hora = 29; this.corre = false; }
        this.avisa.tiempo(); mueve = true;
      }
      // En reposo solo titilan las estrellas, y con menos fotogramas basta.
      if (!mueve && (this.calma || ahora - (this.pintado ?? 0) < 45)) { this.ultimo = ahora; return; }
      this.ultimo = ahora; this.pintado = ahora; this.sucio = false;
      this.pinta(ahora / 1000);
    }

    pinta(s) {
      const { x, W, H, p } = this;
      this.prepara();
      x.setTransform(this.d, 0, 0, this.d, 0, 0);
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      this.#fondo(p);
      this.#franja(p, s);
      x.fillStyle = this.dibujoGrano ??= x.createPattern(this.grano, "repeat");
      x.fillRect(0, 0, W, H);
      this.#estrellas(s);
      if (this.dibujos) this.#figuras(p);
      this.#lunas(p);
      this.#fugaz(s);
      this.#tierra(p, s);
    }

    #fondo(p) {
      const { x, W, H } = this, y = alt => H / 2 - 2 * Math.tan((alt * G - this.alt) / 2) * this.escala, y0 = y(0), y90 = y(90);
      const g = x.createLinearGradient(0, y90, 0, y0), en = alt => (y(alt) - y90) / (y0 - y90);
      g.addColorStop(0, p.alto); g.addColorStop(en(48), p.alto); g.addColorStop(en(17), p.medio); g.addColorStop(en(1.5), p.bajo); g.addColorStop(1, p.bajo);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      // Lo que queda de sol, por el oeste al empezar la noche y por el este al acabar.
      const tarde = Math.max(0, 1 - (this.hora - 19) / 1.6), alba = Math.max(0, 1 - (29 - this.hora) / 1.6), cuanto = Math.max(tarde, alba);
      if (cuanto > 0) {
        const c = this.punto(tarde > alba ? 1.5 * Math.PI : Math.PI / 2, -3 * G), r = this.escala * 1.15;
        if (c[2] > -0.3) {
          const s = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
          s.addColorStop(0, `rgba(255,176,120,${0.62 * cuanto})`); s.addColorStop(0.35, `rgba(226,138,120,${0.24 * cuanto})`); s.addColorStop(1, "rgba(120,110,160,0)");
          x.fillStyle = s; x.fillRect(0, 0, W, H);
        }
      }
    }

    #franja(p, s) {
      const n = this.nube, c = n.getContext("2d"), k = 1 / 5, e = this.escala * k, { m, mh } = this, ms = this.cielo.franja.manchas;
      c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, n.width, n.height); c.globalCompositeOperation = "lighter";
      for (let i = 0; i < ms.length; i++) {
        const a = this.man[3 * i], b = this.man[3 * i + 1], d = this.man[3 * i + 2], z = m[6] * a + m[7] * b + m[8] * d;
        if (z < -0.35) continue;
        const f = 2 / (1 + z), px = n.width / 2 + (m[0] * a + m[1] * b + m[2] * d) * f * e, py = n.height / 2 - (m[3] * a + m[4] * b + m[5] * d) * f * e, r = ms[i].radio * f * e;
        if (px < -r || py < -r || px > n.width + r || py > n.height + r) continue;
        c.globalAlpha = 0.075 * ms[i].luz * this.#aire(mh[6] * a + mh[7] * b + mh[8] * d);
        c.drawImage(this.mancha, px - r, py - r, 2 * r, 2 * r);
      }
      c.globalAlpha = 1;
      if (this.aurora) this.#aurora(c, k, this.calma ? 0 : s);
      const { x } = this;
      x.globalCompositeOperation = "lighter"; x.imageSmoothingQuality = "high";
      x.drawImage(n, 0, 0, this.W, this.H);
      x.globalCompositeOperation = "source-over";
    }

    /** Cerca del horizonte hay más aire y se ve peor. Recibe el seno de la altura. */
    #aire(seno) { return 1 - 0.85 * Math.exp(-Math.max(0, seno) * 7); }

    #aurora(c, k, s) {
      const a = this.aurora, N = 190;
      for (let i = 0; i < N; i++) {
        const t = i / N * 2 - 1, az = a.az + t * a.ancho + 0.1 * Math.sin(3 * t + s * 0.11), base = (11 + 5 * a.onda(t * 1.6 + s * 0.02)) * G;
        const alto = (9 + 9 * Math.abs(a.luz(t * 2 + s * 0.035))) * G, luz = (1 - t * t) * (0.35 + 0.65 * Math.abs(a.luz(t * 1.3 - s * 0.03)));
        const p = this.punto(az, base), q = this.punto(az, base + alto), o = this.punto(az + a.ancho * 6 / N, base);
        if (p[2] < 0.05) continue;
        const g = c.createLinearGradient(p[0] * k, p[1] * k, q[0] * k, q[1] * k);
        g.addColorStop(0, "rgba(120,255,190,0)"); g.addColorStop(0.12, `rgba(120,255,190,${0.12 * luz})`); g.addColorStop(0.5, `rgba(90,210,190,${0.055 * luz})`); g.addColorStop(1, "rgba(150,110,220,0)");
        c.strokeStyle = g; c.lineWidth = Math.max(1, Math.abs(o[0] - p[0]) * k);
        c.beginPath(); c.moveTo(p[0] * k, p[1] * k); c.lineTo(q[0] * k, q[1] * k); c.stroke();
      }
    }

    #estrellas(s) {
      const { x, W, H, m, mh, pos, mag } = this, e = this.escala, est = this.cielo.estrellas, crece = tope(Math.sqrt(e / 800), 0.85, 1.5);
      const lunar = this.cielo.lunas.reduce((l, u) => { const q = OC.luna(this.cielo, u, this.año, this.hora); return Math.max(l, this.horizontales(q.v).alt > 0 ? q.llena * u.radio / G : 0); }, 0);
      const limite = 6.9 - 1.1 * Math.min(1, lunar);     // con luna llena se ven menos
      x.fillStyle = OC.COLORES[3];
      for (let i = 0; i < this.pol.length; i += 3) {
        const a = this.pol[i], b = this.pol[i + 1], c = this.pol[i + 2], z = m[6] * a + m[7] * b + m[8] * c;
        if (z < 0) continue;
        const f = 2 / (1 + z), px = W / 2 + (m[0] * a + m[1] * b + m[2] * c) * f * e, py = H / 2 - (m[3] * a + m[4] * b + m[5] * c) * f * e;
        if (px < 0 || py < 0 || px > W || py > H) continue;
        x.globalAlpha = (0.1 + 0.2 * ((i * 0.137) % 1)) * this.#aire(mh[6] * a + mh[7] * b + mh[8] * c) * (1 - 0.6 * Math.min(1, lunar));
        x.fillRect(px, py, 1.1, 1.1);
      }
      for (let i = 0; i < est.length; i++) {
        const a = pos[3 * i], b = pos[3 * i + 1], c = pos[3 * i + 2], z = m[6] * a + m[7] * b + m[8] * c;
        if (z < -0.35 || mag[i] > limite + 0.4) continue;
        const f = 2 / (1 + z), px = W / 2 + (m[0] * a + m[1] * b + m[2] * c) * f * e, py = H / 2 - (m[3] * a + m[4] * b + m[5] * c) * f * e;
        if (px < -20 || py < -20 || px > W + 20 || py > H + 20) continue;
        const alt = mh[6] * a + mh[7] * b + mh[8] * c;     // seno de la altura
        if (alt < -0.02) continue;
        const g = mag[i] + 0.9 * Math.exp(-Math.max(0, alt) * 9), brillo = tope((limite + 0.3 - g) / 7.8, 0, 1);
        if (brillo <= 0) continue;
        const pulso = this.calma ? 1 : 1 - (0.1 + 0.3 * Math.exp(-Math.max(0, alt) * 5)) * (0.5 + 0.5 * Math.sin(s * (2.2 + (i % 7) * 0.45) + this.titila[i]));
        const r = (0.62 + 3.9 * brillo ** 2) * crece;
        x.globalAlpha = Math.min(1, 0.26 + 1.75 * brillo) * pulso;
        if (r < 1.05) { x.fillStyle = OC.COLORES[est[i].color]; x.fillRect(px - r * 0.75, py - r * 0.75, r * 1.5, r * 1.5); }
        else { const t = r * 5.6; x.drawImage(this.halos[est[i].color], px - t, py - t, 2 * t, 2 * t); }
      }
      x.globalAlpha = 1;
    }

    #figuras(p) {
      const { x, W, H } = this, sel = this.elegida, otra = sel != null ? this.cielo.figuras[sel].otra : null;
      const ver = this.paso.t < 1 ? 0 : this.trazo;
      if (!ver) return;
      this.rotulos = [];
      x.lineCap = "round"; x.textAlign = "center"; x.textBaseline = "top";
      for (const f of this.cielo.figuras) {
        const q = f.estrellas.map(e => this.estrella(e.v));
        if (q.every(([a, b, z]) => z < 0 || a < 0 || b < 0 || a > W || b > H)) continue;
        const clara = f.i === sel, segunda = f.i === otra, sobre = f.i === this.encima;
        x.strokeStyle = clara ? p.acento : p.tinta;
        x.globalAlpha = ver * (clara ? 0.95 : segunda ? 0.7 : sobre ? 0.75 : sel != null ? 0.16 : 0.3);
        x.lineWidth = clara ? 1.6 : 1.1;
        x.beginPath();
        f.aristas.forEach(([a, b], n) => {
          if (q[a][2] < 0 || q[b][2] < 0) return;
          const dx = q[b][0] - q[a][0], dy = q[b][1] - q[a][1], l = Math.hypot(dx, dy) || 1, hueco = Math.min(6, l / 4) / l;
          const t = tope(ver * f.aristas.length - n, 0, 1);       // las líneas se trazan una a una
          if (t <= 0) return;
          x.moveTo(q[a][0] + dx * hueco, q[a][1] + dy * hueco);
          x.lineTo(q[a][0] + dx * (hueco + (1 - 2 * hueco) * t), q[a][1] + dy * (hueco + (1 - 2 * hueco) * t));
        });
        x.stroke();
        const xs = q.map(a => a[0]), px = (Math.min(...xs) + Math.max(...xs)) / 2, py = Math.max(...q.map(a => a[1])) + 9;
        if (this.horizontales(f.centro).alt < 0 || (!clara && this.tapado?.(px, py))) continue;
        x.globalAlpha = ver * (clara ? 1 : segunda || sobre ? 0.95 : sel != null ? 0.32 : 0.6);
        x.fillStyle = clara ? p.acento : p.tinta;
        x.font = `italic ${clara ? 19 : 15}px ${OC.LETRA}`;
        x.fillText(f.nombre.nombre, px, py);
        if (clara || sobre) {
          x.font = `12px ${OC.LETRA}`; x.textAlign = "left"; x.textBaseline = "middle"; x.globalAlpha = 0.8 * ver; x.fillStyle = p.tinta;
          f.estrellas.forEach((e, i) => { if (e.nombre) x.fillText(e.nombre, q[i][0] + 9, q[i][1] - 8); });
          x.textAlign = "center"; x.textBaseline = "top";
        }
      }
      x.globalAlpha = 1;
    }

    #lunas(p) {
      const { x } = this;
      for (const l of this.cielo.lunas) {
        const u = OC.luna(this.cielo, l, this.año, this.hora), c = this.estrella(u.v);
        if (c[2] < 0) continue;
        const r = Math.max(7, l.radio * 2 / (1 + c[2]) * this.escala * 1.7);
        if (c[0] < -9 * r || c[1] < -9 * r || c[0] > this.W + 9 * r || c[1] > this.H + 9 * r) continue;
        const hacia = this.estrella(A.unidad(u.v.map((a, i) => a + 0.02 * (u.sol[i] - A.punto(u.v, u.sol) * a)))), giro = Math.atan2(hacia[1] - c[1], hacia[0] - c[0]);
        x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.34 * u.llena;
        x.drawImage(this.mancha, c[0] - 8 * r, c[1] - 8 * r, 16 * r, 16 * r);
        x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
        x.save(); x.translate(c[0], c[1]); x.rotate(giro);
        x.fillStyle = p.medio; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
        x.fillStyle = l.tono; x.globalAlpha = 0.07; x.fill(); x.globalAlpha = 1;
        // La parte con luz: media circunferencia del lado del sol y una elipse que la completa o la muerde.
        x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
        const e = 2 * u.llena - 1;
        x.ellipse(0, 0, Math.abs(e) * r, r, 0, Math.PI / 2, -Math.PI / 2, e < 0);
        x.fill(); x.clip();
        x.rotate(-giro); x.fillStyle = p.medio; x.globalAlpha = 0.13;
        for (const [a, b, t] of l.mares) { x.beginPath(); x.arc(a * r, b * r, t * r, 0, TAU); x.fill(); }
        x.restore();
        x.font = `italic 14px ${OC.LETRA}`; x.textAlign = "center"; x.textBaseline = "top"; x.fillStyle = p.tinta; x.globalAlpha = 0.7;
        x.fillText(l.nombre, c[0], c[1] + r + 7); x.globalAlpha = 1;
      }
    }

    /** De vez en cuando cae una. */
    #fugaz(s) {
      if (this.calma) return;
      this.proxima ??= s + 9 + Math.random() * 20;
      if (!this.fugaz && s > this.proxima) {
        const a = Math.random() * TAU;
        this.fugaz = { s, az: this.az + (Math.random() - 0.5) * this.fov, alt: this.alt + (0.1 + 0.25 * Math.random()) * this.fov, da: Math.cos(a) * 0.3, dh: -0.12 - 0.12 * Math.random() };
        this.proxima = s + 18 + Math.random() * 45;
      }
      const f = this.fugaz; if (!f) return;
      const t = (s - f.s) / 0.7;
      if (t > 1.35) { this.fugaz = null; return; }
      const q = this.punto(f.az + f.da * Math.min(1, t), f.alt + f.dh * Math.min(1, t)), r = this.punto(f.az + f.da * Math.max(0, t - 0.4), f.alt + f.dh * Math.max(0, t - 0.4));
      const { x } = this, g = x.createLinearGradient(r[0], r[1], q[0], q[1]);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, `rgba(255,255,255,${0.85 * (1 - Math.max(0, t - 1) / 0.35)})`);
      x.strokeStyle = g; x.lineWidth = 1.5; x.beginPath(); x.moveTo(r[0], r[1]); x.lineTo(q[0], q[1]); x.stroke();
    }

    #tierra(p, s) {
      const { x, W, H } = this;
      const mezcla = t => { const a = rgb(p.lejos), b = rgb(t < 0 ? p.bajo : p.suelo); t = Math.abs(t); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`; };
      const perfil = h => {
        // El suelo es todo lo que queda fuera de la línea del horizonte, que rodea el cielo entero.
        x.beginPath(); x.rect(-10, -10, W + 20, H + 20);
        const aqui = Math.round(this.az / TAU * PASOS);
        for (let j = -PASOS / 2; j < PASOS / 2;) {
          const i = ((aqui + j) % PASOS + PASOS) % PASOS, q = this.punto(i / PASOS * TAU, h[i]);
          if (j === -PASOS / 2) x.moveTo(q[0], q[1]); else x.lineTo(q[0], q[1]);
          j += Math.abs(j) > 800 ? 16 : 1;
        }
        x.closePath(); x.fill("evenodd");
      };
      const capas = this.tierra.capas;
      capas.forEach((c, n) => {
        if (this.cielo.agua && n === capas.length - 1) { this.#agua(p, s, mezcla(0.62), perfil); this.#cabo(c.h, mezcla(1)); return; }
        x.fillStyle = mezcla(c.tono); perfil(c.h);
      });
      this.#luz(p, s, mezcla(1));
    }

    /** El cabo del faro: una lengua de tierra que entra en el agua. */
    #cabo(h, color) {
      const { x } = this, { desde, hasta } = this.tierra.cabo, N = 260, a = i => desde + (hasta - desde) * i / N;
      if (this.punto((desde + hasta) / 2, 0)[2] < 0) return;
      x.fillStyle = color; x.beginPath();
      for (let i = 0; i <= N; i++) { const q = this.punto(a(i), h[((Math.round(a(i) / TAU * PASOS) % PASOS) + PASOS) % PASOS]); x.lineTo(q[0], q[1]); }
      for (let i = N; i >= 0; i--) { const t = 1 - Math.abs(2 * i / N - 1), q = this.punto(a(i), -2.4 * Math.sqrt(t) * G); x.lineTo(q[0], q[1]); }
      x.closePath(); x.fill();
    }

    #agua(p, s, color, perfil) {
      const { x } = this;
      x.fillStyle = color; perfil(this.llano ??= new Float32Array(PASOS));
      x.strokeStyle = p.tinta; x.lineWidth = 1;
      this.olas ??= Array.from({ length: 260 }, () => [Math.random() * TAU, Math.random() ** 2, Math.random() * TAU, 0.5 + Math.random()]);
      for (const [a, h, f, l] of this.olas) {
        const q = this.punto(a, (-0.4 - 26 * h) * G);
        if (q[2] < 0 || q[0] < -40 || q[0] > this.W + 40 || q[1] > this.H + 5) continue;
        const largo = (4 + 34 * h) * l;
        x.globalAlpha = 0.16 * (0.5 + 0.5 * Math.sin((this.calma ? 0 : s * 0.7) + f));
        x.beginPath(); x.moveTo(q[0] - largo, q[1]); x.lineTo(q[0] + largo, q[1]); x.stroke();
      }
      // El camino de luz que dejan las lunas en el agua.
      for (const l of this.cielo.lunas) {
        const u = OC.luna(this.cielo, l, this.año, this.hora), h = this.horizontales(u.v);
        if (h.alt < 0) continue;
        x.strokeStyle = l.tono;
        for (let i = 0; i < 46; i++) {
          const t = (i / 46) ** 1.6, q = this.punto(h.az, (-0.3 - 24 * t) * G), ancho = (3 + 46 * t) * (0.4 + 0.6 * Math.abs(Math.sin(i * 7.3 + (this.calma ? 0 : s * 0.9)))) * l.radio / G;
          if (q[2] < 0) break;
          const dx = Math.sin(i * 12.9) * ancho * 0.5;
          x.globalAlpha = 0.34 * u.llena * (1 - t * 0.7); x.beginPath(); x.moveTo(q[0] + dx - ancho, q[1]); x.lineTo(q[0] + dx + ancho, q[1]); x.stroke();
        }
      }
      x.globalAlpha = 1;
    }

    /** Hay siempre una luz encendida en alguna parte del horizonte: una hoguera, una ventana o un faro. */
    #luz(p, s, color) {
      const l = this.tierra.luz, q = this.punto(l.a, l.h * G), { x } = this;
      if (q[2] < 0) return;
      let brillo = this.calma ? 0.9 : 0.8 + 0.12 * Math.sin(s * 7.3) + 0.08 * Math.sin(s * 12.7), t = 9;
      if (l.faro) {
        const b = this.punto(l.a, l.base - 0.3 * G), e = this.escala * G;
        x.fillStyle = color; x.beginPath(); x.moveTo(b[0] - 0.42 * e, b[1]); x.lineTo(q[0] - 0.22 * e, q[1]); x.lineTo(q[0] + 0.22 * e, q[1]); x.lineTo(b[0] + 0.42 * e, b[1]); x.fill();
        const giro = this.calma ? 0.6 : Math.max(0, Math.cos(s * 1.15)) ** 14;
        brillo = 0.35 + 0.65 * giro; t = 9 + 26 * giro;
      }
      x.globalCompositeOperation = "lighter"; x.globalAlpha = brillo;
      x.drawImage(this.brasa, q[0] - t, q[1] - t, 2 * t, 2 * t);
      x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
    }
  };

  OC.LETRA = '"Palatino Linotype", Palatino, "Iowan Old Style", "Book Antiqua", "URW Palladio L", Georgia, serif';
})(globalThis.OC ??= {});
