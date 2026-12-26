// El cielo en pantalla: un lienzo que se mueve con el dedo, el ratón o las flechas.
//
// Hay dos maneras de verlo. En la realista los planetas son discos traslúcidos: cuanto más lejos,
// con menos luz o con más aire delante, menos se ven. En la completa no hay aire ni suelo que los
// tape. `k` va de 0 a 1 entre una y otra.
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

  const { PASOS } = OC;

  /* ---- La vista ---- */

  OC.Vista = class Vista {
    constructor(lienzoReal, avisa) {
      this.c = lienzoReal; this.x = lienzoReal.getContext("2d"); this.avisa = avisa;
      this.az = Math.PI; this.alt = 30 * G; this.fov = 70 * G;
      this.ciclo = 0; this.año = 0.55; this.hora = 23; this.lat = 45 * G; this.elegida = null; this.encima = null; this.dibujos = true;
      this.calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.paso = { t: 1 }; this.trazo = 1; this.sucio = true; this.eterna = null; this.giro = 0; this.completa = false; this.k = 0; this.vistos = []; this.lunar = 0;
      this.grano = grano(); this.nube = lienzo(2);
      this.halos = OC.COLORES.map(c => destello(c, true)); this.mancha = destello("#ffffff", false); this.brasa = destello("#ffb45e", true); this.luces = new Map(); this.fugaces = []; this.sonando = [];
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
    /** El tiempo entero, en años, como lo piden las lunas y los errantes. */
    get t() { return this.ciclo + this.año; }
    get escala() { return Math.sqrt(this.W * this.H) / 4 / Math.tan(this.fov / 4); }
    /** Altura a la que mirar para que el horizonte quede en esa parte de la pantalla. */
    altPara(parte) { return 2 * Math.atan((parte - 0.5) * this.H / 2 / this.escala); }

    pon(cielo, animado) {
      const n = cielo.estrellas.length, eran = this.cielo?.figuras, antes = this.cielo && { pos: this.pos.slice(), mag: this.mag.slice(), man: this.man.slice(), pol: this.pol.slice() };
      this.hacia = { pos: new Float32Array(n * 3), mag: new Float32Array(n), man: new Float32Array(cielo.franja.manchas.length * 3), pol: new Float32Array(cielo.franja.polvo.flat()) };
      cielo.estrellas.forEach((e, i) => { this.hacia.pos.set(e.v, i * 3); this.hacia.mag[i] = e.m; });
      cielo.franja.manchas.forEach((m, i) => this.hacia.man.set(m.v, i * 3));
      const viaja = antes && this.cielo.claveMundo === cielo.claveMundo && this.cielo.ajustes.polar === cielo.ajustes.polar;     // mismas estrellas, otra latitud
      this.viejo = antes && animado && !this.calma ? { ...antes, tierra: this.tierra, agua: this.cielo.agua, p: this.p, lat: this.lat, viaja } : null;
      this.pos = this.hacia.pos.slice(); this.mag = this.hacia.mag.slice(); this.man = this.hacia.man.slice(); this.pol = this.hacia.pol.slice();
      this.cielo = cielo; this.p = OC.PALETAS[cielo.paleta]; this.tierra = OC.horizonte(cielo); this.elegida = this.encima = null; this.fugaces = []; this.vistos = [];
      if (!this.viejo) this.lat = cielo.latitud;
      this.paso = { t: this.viejo ? 0 : 1 }; this.sucio = true;
      const iguales = viaja && eran.length === cielo.figuras.length && eran.every((f, i) => f.centro.join() === cielo.figuras[i].centro.join());
      this.trazo = this.calma || iguales ? 1 : 0;           // si son las mismas figuras, no hay que volver a dibujarlas
      const dado = OC.azar(cielo.clave, "aurora");
      this.aurora = cielo.pueblo === "hielo" ? { az: dado.entre(-0.7, 0.7), ancho: dado.entre(0.8, 1.4), onda: OC.ruido(dado, 2, 9, 0.6), luz: OC.ruido(dado, 5, 40, 0.5) } : null;
    }

    /* Dónde está cada cosa ahora */
    prepara() {
      this.ts = A.tiempoSideral(this.año, this.hora, this.cielo.desde) + this.giro;
      this.mh = A.aHorizonte(this.ts, this.lat);
      this.mm = A.mirada(this.az, this.alt);
      this.m = A.porMatriz(this.mm, this.mh);
    }
    /** El momento justo, en años, con la hora incluida. */
    get ahora() { return this.t + (this.hora - 24) / 24 / this.cielo.noches; }
    /** Lo transparente que está el suelo. En la noche eterna se queda: si no, se vería el sol. */
    get cristal() { return this.eterna ? 0 : this.k; }
    aPantalla(w) { const [x, y] = A.proyecta(w), e = this.escala; return [this.W / 2 + x * e, this.H / 2 - y * e, w[2]]; }
    estrella(v) { return this.aPantalla(A.aplica(this.m, v)); }
    punto(az, alt) { return this.aPantalla(A.aplica(this.mm, [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt)])); }
    suelo(az) { const h = this.tierra.capas.at(-1).h, i = Math.round(az / TAU * PASOS) % PASOS; return Math.max(0, h[i]); }
    horizontales(v, año = this.año, hora = this.hora) { const h = A.aplica(A.aHorizonte(A.tiempoSideral(año, hora, this.cielo.desde) + this.giro, this.cielo.latitud), v); return { az: A.acimut(h), alt: A.altura(h) }; }

    /* ---- Moverse ---- */

    /** Va hasta esa mirada y ese momento. Lo que no se diga se queda como está. */
    ve(a, ms = 1500) {
      if (a.ciclo != null) { this.ciclo = a.ciclo; delete a.ciclo; }
      const de = { az: this.az, alt: this.alt, fov: this.fov, año: this.año, hora: this.hora }, fin = { ...de, ...a };
      fin.az = de.az + A.giro(fin.az - de.az);
      fin.alt = this.#altura(fin.alt);
      // Por el lado más corto del año: del invierno a la primavera no se pasa por el verano.
      fin.año = de.año + (((fin.año - de.año + 0.5) % 1 + 1) % 1 - 0.5);
      if (this.calma) ms = 0;
      this.viaje = { de, fin, ms, t0: null };
      this.sucio = true;
    }
    mira(az, alt) { this.viaje = null; this.az = (az + TAU) % TAU; this.alt = this.#altura(alt); this.sucio = true; }
    /** Ni el suelo ni la coronilla. Proyectado en el techo, en cambio, siempre se mira justo hacia arriba; y con el suelo de cristal, también hacia abajo. */
    #altura(alt) { const libre = this.completa && !this.eterna; return this.eterna?.techo ? 90 * G : tope(alt, (libre ? -82 : 12) * G, (libre ? 82 : 80) * G); }
    acerca(k) { this.viaje = null; this.fov = tope(this.fov * k, (this.completa ? 5 : 26) * G, 118 * G); this.sucio = true; }

    /** Con aire y suelo, o sin nada delante. */
    ponCompleta(si) {
      this.completa = si; if (this.calma) this.k = +si;
      this.ve({ fov: Math.max(this.fov, (si ? 5 : 26) * G) }, 900);
    }
    /** Va hasta un planeta, una luna o un sol y se acerca hasta verlo bien. */
    acercate(o, momento = {}) {
      const era = { ciclo: this.ciclo, año: this.año, hora: this.hora }; Object.assign(this, momento); this.prepara();
      const { v, grados } = this.#donde(o), h = this.horizontales(v), quiere = Math.min(this.W, this.H) * (o.a.cinturon === "anillo" ? 0.13 : 0.2) / grados;
      Object.assign(this, era); this.prepara();
      this.completa = true; if (this.calma) this.k = 1;
      this.ve({ ...momento, az: h.az, alt: h.alt, fov: tope(4 * Math.atan(Math.sqrt(this.W * this.H) / 4 / quiere), 5 * G, 80 * G) }, 2200);
    }
    /** Mira hacia algo con los aires puestos, tan de cerca como se pueda. */
    apunta(o, momento) {
      const era = { ciclo: this.ciclo, año: this.año, hora: this.hora }; Object.assign(this, momento); this.prepara();
      const h = this.horizontales(this.#donde(o).v); Object.assign(this, era); this.prepara();
      this.ve({ ...momento, az: h.az, alt: h.alt, fov: 42 * G }, 2200);
    }
    #donde({ tipo, a }) {
      if (tipo === "errante") { const q = OC.errante(a, this.ahora); return { v: q.v, grados: this.#mide(a, q.d)[1] }; }
      if (tipo === "luna") return { v: OC.luna(this.cielo, a, this.t, this.hora).v, grados: a.radio * 1.7 };
      return { v: OC.dondeSoles(this.cielo, this.ahora).find(s => s.i === a.i).v, grados: a.radio * 1.7 };
    }
    /** Lo que ocupa un planeta, en radianes de radio: en la vista realista y en la completa. De verdad serían puntos. */
    #mide(e, d) { return [0.62 * G * (e.tamaño / 5) ** 0.8 * d ** -0.55, 1.55 * G * (e.tamaño / 5) ** 0.85 * d ** -0.3]; }

    /* ---- La noche eterna ---- */

    /**
     * El tiempo sigue y no amanece: el cielo da una vuelta entera cada `vuelta` segundos, sin final.
     * Con `techo` se mira hacia arriba, sin horizonte. `dibujos`: todas, una (de una en una) o ninguna.
     */
    eterniza({ vuelta, techo, dibujos, completa = false }) {
      const N = this.cielo.noches;
      if (!this.eterna) {
        this.antes = { ciclo: this.ciclo, año: this.año, hora: this.hora, az: this.az, alt: this.alt, fov: this.fov, dibujos: this.dibujos, completa: this.completa };
        this.dias = this.ciclo * N + Math.round(this.año * N) + (this.hora - 24) / 24;
        this.elegida = this.encima = this.viaje = this.vez = null; this.corre = false; this.vistas = [];
      }
      const eraTecho = !!this.eterna?.techo;
      this.eterna = { vuelta, techo, dibujos }; this.dibujos = dibujos !== "ninguna"; this.completa = completa; this.fov = Math.max(this.fov, 26 * G);
      if (techo && !eraTecho) this.fov = Math.max(this.fov, 84 * G);
      if (!techo && eraTecho) { this.alt = this.antes.alt; this.fov = this.antes.fov; }
      // Sin botones encima de la tierra sobra tierra: se mira algo más arriba.
      this.alt = this.#altura(Math.max(this.alt, this.altPara(0.9))); this.sucio = true;
    }
    /** Se vuelve al momento y a la mirada de antes. */
    amanece() { if (!this.eterna) return; this.eterna = null; this.giro = 0; this.viaje = null; Object.assign(this, this.antes); this.sucio = true; }
    /** Si se escriben los nombres de lunas y errantes. */
    get rotula() { return !this.eterna || this.eterna.dibujos === "todas"; }

    /** De una en una: una figura se traza, se queda un rato y se borra. Luego, otra. */
    #turno(s) {
      const TRAZA = 6, BORRA = 30, FIN = 36, OTRA = 50;
      if (!this.vez || s > this.vez.s + OTRA) {
        // Vale la que tenga casi todas sus estrellas a la vista y sitio para el nombre.
        const { W, H } = this, cabe = f => {
          const q = f.estrellas.map(e => this.estrella(e.v)), xs = q.map(a => a[0]), px = (Math.min(...xs) + Math.max(...xs)) / 2, py = Math.max(...q.map(a => a[1]));
          return q.every(a => a[2] > 0) && px > W * 0.07 && px < W * 0.93 && py < H * 0.94 && this.horizontales(f.centro).alt > 6 * G
            && q.filter((a, i) => a[0] > 0 && a[0] < W && a[1] > 0 && this.horizontales(f.estrellas[i].v).alt > 2 * G).length >= 0.75 * q.length;
        };
        const dentro = this.cielo.figuras.filter(f => !this.vistas.includes(f.i) && cabe(f)), f = dentro[Math.floor(Math.random() * dentro.length)];
        // Si no cabe ninguna, se vuelve a mirar dentro de un rato.
        this.vez = f ? { s, i: f.i } : { s: s - OTRA + 8, i: null };
        if (f) this.vistas = [...this.vistas, f.i].slice(-4); else this.vistas = [];
      }
      const u = s - this.vez.s;
      return { i: u < FIN ? this.vez.i : null, trazo: tope(u / TRAZA, 0, 1), luz: tope((FIN - u) / (FIN - BORRA), 0, 1) };
    }

    /** Hacia dónde y cuándo mirar para llevarse la mejor impresión de este cielo. */
    mejorVista() {
      const { cielo } = this, alt = this.altPara(0.8), hora = 23, ancho = Math.min(1.1, this.fov * 0.62 * Math.sqrt(this.W / this.H));
      let mejor = null;
      for (let n = 0; n < 24; n++) {
        const año = n / 24, mh = A.aHorizonte(A.tiempoSideral(año, hora, cielo.desde), cielo.latitud);
        const figs = cielo.figuras.map(f => ({ h: A.aplica(mh, f.centro), v: f.hechos.brilla ? 2.4 : f.clara.m < 2 ? 1.4 : 1 }));
        const lunas = cielo.lunas.map(l => { const u = OC.luna(cielo, l, this.ciclo + año, hora); return { h: A.aplica(mh, u.v), u, l }; });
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
        donde.año = OC.mejorNoche({ ra: A.ra(centro) }, this.cielo);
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
        if (e.type === "pointerup" && movido < 5) { const p = lugar(e), raton = e.pointerType === "mouse"; this.avisa.toca(this.#cual(p, raton ? 16 : 30), this.#luzEn(p), this.#astroEn(p, raton ? 16 : 26)); }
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
      const i = p ? this.#cual(p, 14) : null; this.c.style.cursor = i != null || (p && !this.eterna && this.#astroEn(p, 6)) ? "pointer" : "";
      if (i !== this.encima) { this.encima = i; this.sucio = true; }
    }
    /** La luna, el errante, el sol o el cometa que haya bajo un punto. De los que se tapan, el de delante. */
    #astroEn(p, cerca) {
      let mejor = null;
      for (const o of this.vistos) { const d = Math.max(0, Math.hypot(o.x - p[0], o.y - p[1]) - o.r); if (d < cerca && (!mejor || d <= mejor.d)) mejor = { ...o, d }; }
      return mejor;
    }
    #luzEn(p) {
      const l = this.tierra.luz, q = this.punto(l.a, l.h * G);
      return q[2] > 0 && Math.hypot(q[0] - p[0], q[1] - p[1]) < 22;
    }
    /** La figura que hay bajo un punto: cuenta la distancia a sus líneas. */
    #cual(p, cerca) {
      if (!this.dibujos || this.eterna || this.paso.t < 1) return null;
      this.prepara();
      let mejor = null, d = cerca;
      for (const f of this.cielo.figuras) {
        if (this.horizontales(f.centro).alt < 0 && !this.cristal) continue;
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
        this.paso.t = Math.min(1, this.paso.t + dt / (this.viejo.viaja ? 2.8 : 1.3));
        const t = suave(this.paso.t), mezcla = (a, b, o) => { for (let i = 0; i < o.length; i++) o[i] = a[i] + (b[i] - a[i]) * t; };
        this.lat = this.viejo.lat + (this.cielo.latitud - this.viejo.lat) * t;
        if (!this.viejo.viaja) mezcla(this.viejo.pos, this.hacia.pos, this.pos); mezcla(this.viejo.mag, this.hacia.mag, this.mag); mezcla(this.viejo.man, this.hacia.man, this.man); mezcla(this.viejo.pol, this.hacia.pol, this.pol);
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
      if (this.k !== +this.completa) { const s = Math.sign(+this.completa - this.k); this.k = tope(this.k + s * dt / 0.9, 0, 1); mueve = true; }
      if (this.eterna) { this.dias += Math.min(1, (ahora - (this.ultimo ?? ahora)) / 1000) / this.eterna.vuelta; Object.assign(this, A.sinAlba(this.dias, this.cielo.noches)); }
      // En reposo solo titilan las estrellas, y con menos fotogramas basta. A la noche eterna, que va despacio, también.
      if (!mueve && ((this.calma && !this.eterna) || ahora - (this.pintado ?? 0) < 45)) { this.ultimo = ahora; return; }
      this.ultimo = ahora; this.pintado = ahora; this.sucio = false;
      this.pinta(ahora / 1000);
    }

    pinta(s) {
      const { x, W, H } = this, p = this.#paleta(), lento = this.eterna ? 0.45 : 1;       // para dormir, todo parpadea más despacio
      this.prepara(); this.vistos = [];
      x.setTransform(this.d, 0, 0, this.d, 0, 0);
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      this.soles = OC.dondeSoles(this.cielo, this.ahora);
      this.#fondo(p);
      this.#franja(p, s);
      x.fillStyle = this.dibujoGrano ??= x.createPattern(this.grano, "repeat");
      x.fillRect(0, 0, W, H);
      this.#estrellas(s * lento);
      if (this.dibujos) this.#figuras(p, s);
      this.#cometa(p);
      const astros = () => { this.#soles(); this.#rocas(); this.#errantes(p); this.#lunas(p); };
      // Con el suelo de cristal, los astros van encima de todo: ni él ni el anillo propio los apagan.
      const encima = this.cristal > 0.5; if (!encima) astros();
      this.#arco();
      if (this.sonando.length) this.#sonando(p);
      this.#fugaz(s);
      if (!this.eterna?.techo) this.#tierra(p, s * lento);
      if (encima) astros();
    }

    /** Los colores de ahora: mientras se pasa de un cielo a otro, los de en medio. */
    #paleta() {
      if (!this.viejo?.p || this.viejo.p === this.p) return this.p;
      const t = suave(this.paso.t), q = {};
      for (const k of Object.keys(this.p)) q[k] = OC.mezclaColor(this.viejo.p[k], this.p[k], t);
      return q;
    }

    #fondo(p) {
      const { x, W, H } = this, y = alt => H / 2 - 2 * Math.tan((alt * G - this.alt) / 2) * this.escala, y0 = y(0), y90 = y(90);
      const techo = this.eterna?.techo, g = techo ? x.createRadialGradient(W / 2, y90, 0, W / 2, y90, y0 - y90) : x.createLinearGradient(0, y90, 0, y0), en = alt => (y(alt) - y90) / (y0 - y90);
      g.addColorStop(0, p.alto); g.addColorStop(en(48), p.alto); g.addColorStop(en(17), p.medio); g.addColorStop(en(1.5), p.bajo); g.addColorStop(1, p.bajo);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      // Lo que queda de sol, por el oeste al empezar la noche y por el este al acabar.
      const tarde = Math.max(0, 1 - (this.hora - 19) / 1.6), alba = Math.max(0, 1 - (29 - this.hora) / 1.6), cuanto = Math.max(tarde, alba);
      this.ocaso = cuanto;
      if (cuanto > 0) for (const sol of this.soles) {
        const c = this.punto((tarde > alba ? 1.5 * Math.PI : Math.PI / 2) - sol.x, -3 * G), r = this.escala * 1.15 * (sol.radio / G / 0.75) ** 0.3, [a, b, d] = sol.ocaso, luz = cuanto / this.soles.length ** 0.6;
        if (c[2] > -0.3) {
          const s = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], r);
          s.addColorStop(0, `rgba(${a},${b},${d},${0.62 * luz})`); s.addColorStop(0.35, `rgba(${Math.round(a * 0.886)},${Math.round(b * 0.784)},${d},${0.24 * luz})`); s.addColorStop(1, "rgba(120,110,160,0)");
          x.fillStyle = s; x.fillRect(0, 0, W, H);
        }
      }
      // Sin aire, el cielo es negro.
      if (this.k) { x.globalAlpha = this.k * 0.96; x.fillStyle = "#020308"; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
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
      if (this.aurora && this.k < 0.5) this.#aurora(c, k, this.calma ? 0 : s);
      const { x } = this;
      x.globalCompositeOperation = "lighter"; x.imageSmoothingQuality = "high";
      x.drawImage(n, 0, 0, this.W, this.H);
      x.globalCompositeOperation = "source-over";
    }

    /** Cerca del horizonte hay más aire y se ve peor. Recibe el seno de la altura. */
    #aire(seno) { return 1 - 0.85 * (1 - this.k) * Math.exp(-Math.max(0, seno) * 7); }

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
      const { x, W, H, m, mh, pos, mag } = this, e = this.escala, est = this.cielo.estrellas, aire = 1 - this.k, { cristal } = this, crece = tope(Math.sqrt(e / 800), 0.85, 1.5);
      const lunar = this.cielo.lunas.reduce((l, u) => { const q = OC.luna(this.cielo, u, this.t, this.hora); return Math.max(l, this.horizontales(q.v).alt > 0 ? q.llena * (1 - 0.85 * OC.sombra(u, q).cuanto) * u.radio / G : 0); }, 0) * aire;
      this.lunar = lunar;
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
        if (alt < -0.02 && !cristal) continue;
        const g = mag[i] + 0.9 * aire * Math.exp(-Math.max(0, alt) * 9), brillo = tope((limite + 0.3 - g) / 7.8, 0, 1);
        if (brillo <= 0) continue;
        const pulso = this.calma ? 1 : 1 - aire * (0.1 + 0.3 * Math.exp(-Math.max(0, alt) * 5)) * (0.5 + 0.5 * Math.sin(s * (2.2 + (i % 7) * 0.45) + this.titila[i]));
        const r = (0.62 + 3.9 * brillo ** 2) * crece;
        x.globalAlpha = Math.min(1, 0.26 + 1.75 * brillo) * pulso * (alt < 0 && cristal ? cristal : 1);
        if (r < 1.05) { x.fillStyle = OC.COLORES[est[i].color]; x.fillRect(px - r * 0.75, py - r * 0.75, r * 1.5, r * 1.5); }
        else { const t = r * 5.6; x.drawImage(this.halos[est[i].color], px - t, py - t, 2 * t, 2 * t); }
      }
      x.globalAlpha = 1;
    }

    #figuras(p, s) {
      const { x, W, H } = this, turno = this.eterna?.dibujos === "una" ? this.#turno(s) : null, sel = this.elegida, otra = sel != null ? this.cielo.figuras[sel].otra : null;
      const ver = this.paso.t < 1 ? 0 : turno ? turno.trazo : this.trazo;
      if (!ver) return;
      this.rotulos = [];
      x.lineCap = "round"; x.textAlign = "center"; x.textBaseline = "top";
      for (const f of this.cielo.figuras) {
        if (turno && turno.i !== f.i) continue;
        const q = f.estrellas.map(e => this.estrella(e.v));
        if (q.every(([a, b, z]) => z < 0 || a < 0 || b < 0 || a > W || b > H)) continue;
        const clara = f.i === sel, segunda = f.i === otra, sobre = f.i === this.encima;
        x.strokeStyle = clara ? p.acento : p.tinta;
        x.globalAlpha = turno ? 0.5 * turno.luz : ver * (clara ? 0.95 : segunda ? 0.7 : sobre ? 0.75 : sel != null ? 0.16 : 0.3);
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
        if ((this.horizontales(f.centro).alt < 0 && !this.cristal) || (!clara && this.tapado?.(px, py))) continue;
        x.globalAlpha = turno ? 0.75 * turno.luz * ver ** 3 : ver * (clara ? 1 : segunda || sobre ? 0.95 : sel != null ? 0.32 : 0.6);
        x.fillStyle = clara ? p.acento : p.tinta;
        x.font = `italic ${clara ? 19 : 15}px ${OC.LETRA}`;
        x.fillText(f.nombre.nombre, px, py);
        if (clara || sobre) {
          x.font = `12px ${OC.LETRA}`; x.textAlign = "left"; x.textBaseline = "middle"; x.globalAlpha = 0.8 * ver; x.fillStyle = p.tinta;
          const puestos = [];
          // Las más brillantes eligen sitio primero; la que no quepa se queda sin rótulo.
          f.estrellas.map((e, i) => [e, q[i]]).filter(([e]) => e.nombre).sort((a, b) => a[0].m - b[0].m).forEach(([e, c]) => {
            const an = x.measureText(e.nombre).width;
            for (const [dx, dy] of [[9, -8], [-9 - an, -8], [9, 9], [-9 - an, 9]]) {
              const r = [c[0] + dx - 3, c[1] + dy - 8, c[0] + dx + an + 3, c[1] + dy + 8];
              if (puestos.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) continue;
              puestos.push(r); x.fillText(e.nombre, c[0] + dx, c[1] + dy); break;
            }
          });
          x.textAlign = "center"; x.textBaseline = "top";
        }
      }
      x.globalAlpha = 1;
    }

    /** Hacia dónde queda el sol en la pantalla, visto desde un punto del cielo. */
    #haciaSol(v, sol, c) { const q = this.estrella(A.unidad(v.map((a, i) => a + 0.02 * (sol[i] - A.punto(v, sol) * a)))); return Math.atan2(q[1] - c[1], q[0] - c[0]); }

    /** Los soles solo se ven sin suelo: de noche están debajo. */
    #soles() {
      const { cristal, x } = this; if (!cristal) return;
      for (const s of this.soles) {
        const c = this.estrella(s.v), r = s.radio * 2 / (1 + c[2]) * this.escala * 1.7; if (c[2] < -0.2 || c[0] < -6 * r || c[1] < -6 * r || c[0] > this.W + 6 * r || c[1] > this.H + 6 * r) continue;
        OC.pintaSol(x, s, c[0], c[1], r, cristal); this.vistos.push({ tipo: "sol", a: s, x: c[0], y: c[1], r });
      }
    }

    /** Los asteroides que dan vueltas al sol: con aire, un polvillo que apenas se nota. */
    #rocas() {
      const { x, W, H, k, cristal } = this, t = 1 + 0.9 * k;
      x.fillStyle = "#e2d3bb";
      for (const r of this.cielo.rocas) OC.dondeRocas(r, this.ahora, this.cielo.desde).forEach((v, i) => {
        const c = this.estrella(v); if (c[2] < 0 || c[0] < 0 || c[1] < 0 || c[0] > W || c[1] > H) return;
        const alt = A.aplica(this.mh, v)[2]; if (alt < 0 && !cristal) return;
        const l = r.piedras[i].luz, w = t * (0.7 + 0.8 * l); x.globalAlpha = (0.2 + 0.65 * k) * l * this.#aire(alt) * (alt < 0 ? cristal : 1); x.fillRect(c[0] - w / 2, c[1] - w / 2, w, w);
      });
      x.globalAlpha = 1;
    }

    /**
     * El anillo de nuestro propio mundo, visto desde el suelo: un arco quieto de este a oeste. A
     * medianoche la sombra del mundo lo parte por la mitad. Cerca del polo no se ve.
     */
    #arco() {
      const { cielo, k, x } = this, { nuestro } = cielo; if (nuestro.cinturon !== "anillo") return;
      const lat = this.lat, m = A.porMatriz(this.mm, A.aHorizonte(0, lat)), o = [Math.cos(lat), 0, Math.sin(lat)], ct = Math.cos(this.ts), st = Math.sin(this.ts);
      const e = A.ecliptica(A.sol(this.ahora + cielo.desde)), sol = [e[0] * ct + e[1] * st, e[1] * ct - e[0] * st, e[2]];
      const en = (R, a) => this.aPantalla(A.aplica(m, A.unidad([R * Math.cos(a) - o[0], R * Math.sin(a), -o[2]])));
      const luz = (R, a) => { const d = R * (Math.cos(a) * sol[0] + Math.sin(a) * sol[1]); return d > 0 ? 1 : tope((Math.sqrt(R * R - d * d) - 0.94) / 0.12, 0, 1); };
      const cerca = this.fov < 60 * G, BANDAS = 14, TONOS = cerca ? 60 : 14, giro = this.cristal ? Math.PI : 1.75, N = Math.round((cerca ? 410 : 104) * 2 * giro), dado = this.dadoArco?.de === cielo.claveMundo ? this.dadoArco : (this.dadoArco = (d => ({ de: cielo.claveMundo, bandas: Array.from({ length: BANDAS }, () => d.entre(0.15, 1)), piedras: Array.from({ length: 1200 }, () => [1.42 + 0.95 * d.r(), d.entre(-Math.PI, Math.PI), d.r()]) }))(OC.azar(cielo.claveMundo, "arco")));
      const alfa = 0.34 + 0.4 * k; x.fillStyle = "#dccdb2";
      for (let j = 0; j < BANDAS; j++) {
        const R = 1.42 + 0.95 * j / BANDAS, S = R + 0.95 / BANDAS, a = i => giro * (2 * i / N - 1); let desde = 0;
        // Cada banda va en trozos de la misma luz, para que no se vean las juntas.
        const paso = i => Math.round(TONOS * luz((R + S) / 2, a(i + 0.5)));
        while (desde < N) {
          let hasta = desde + 1; const l = paso(desde); while (hasta < N && paso(hasta) === l) hasta++;
          const arriba = [], abajo = []; for (let i = desde; i <= hasta; i = i < hasta ? Math.min(hasta, i + 5) : i + 1) { const p = en(R, a(i)), q = en(S, a(i)); if (p[2] > -0.25 && q[2] > -0.25) { arriba.push(p); abajo.push(q); } }
          if (arriba.length > 1) { x.globalAlpha = alfa * dado.bandas[j] * (0.07 + 0.93 * l / TONOS); x.beginPath(); for (const p of arriba) x.lineTo(p[0], p[1]); for (const q of abajo.reverse()) x.lineTo(q[0], q[1]); x.fill(); }
          desde = hasta;
        }
      }
      x.fillStyle = "#fff6e2";
      for (const [R, a, l] of dado.piedras) { if (Math.abs(a) > giro) continue; const q = en(R, a), w = 0.8 + 1.3 * l * l; if (q[2] < 0 || q[0] < 0 || q[1] < 0 || q[0] > this.W || q[1] > this.H) continue; x.globalAlpha = (0.2 + 0.7 * l) * (0.6 + 0.4 * k) * (0.06 + 0.94 * luz(R, a)); x.fillRect(q[0], q[1], w, w); }
      x.globalAlpha = 1;
    }

    #lunas(p) {
      const { x, k, cristal } = this;
      for (const l of this.cielo.lunas) {
        const u = OC.luna(this.cielo, l, this.t, this.hora), c = this.estrella(u.v), roja = u.llena > 0.9 ? OC.sombra(l, u) : null;
        if (c[2] < 0) continue;
        const r = Math.max(7, l.radio * 2 / (1 + c[2]) * this.escala * 1.7), sale = this.horizontales(u.v).alt > -2 * r / this.escala;
        if (c[0] < -9 * r || c[1] < -9 * r || c[0] > this.W + 9 * r || c[1] > this.H + 9 * r) continue;
        if (sale || cristal) this.vistos.push({ tipo: "luna", a: l, x: c[0], y: c[1], r });
        const giro = this.#haciaSol(u.v, u.sol, c);
        x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.34 * u.llena * (1 - 0.75 * (roja?.cuanto ?? 0)) * (1 - 0.8 * k);
        x.drawImage(this.mancha, c[0] - 8 * r, c[1] - 8 * r, 16 * r, 16 * r);
        x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
        x.save(); x.translate(c[0], c[1]); x.rotate(giro);
        x.fillStyle = p.medio; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
        x.fillStyle = l.tono; x.globalAlpha = 0.07; x.fill(); x.globalAlpha = 1;
        // Con aspecto propio, o sin aire, se le ve la cara de verdad.
        if (l.aspecto || k) { x.save(); x.rotate(-giro); OC.pintaOrbe(x, OC.bola({ aspecto: l.aspecto ?? "rocoso", semilla: l.semilla }, l.aspecto ? null : l.tono), 0, 0, r, { giro, llena: u.llena, alfa: l.aspecto ? 1 : k, fondo: k, d: this.d }); x.restore(); }
        x.globalAlpha = l.aspecto ? 0 : 1 - k; x.fillStyle = l.tono;
        // La parte con luz: media circunferencia del lado del sol y una elipse que la completa o la muerde.
        x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
        const e = 2 * u.llena - 1;
        x.ellipse(0, 0, Math.abs(e) * r, r, 0, Math.PI / 2, -Math.PI / 2, e < 0);
        x.fill(); x.clip();
        x.rotate(-giro); x.fillStyle = p.medio; x.globalAlpha = l.aspecto ? 0 : 0.13 * (1 - k);
        for (const [a, b, t] of l.mares) { x.beginPath(); x.arc(a * r, b * r, t * r, 0, TAU); x.fill(); }
        if (roja?.cuanto) {          // la sombra del mundo: por dentro no es negra, es del color de todos los atardeceres a la vez
          const q = this.estrella(roja.centro), a = Math.atan2(q[1] - c[1], q[0] - c[0]), d = roja.d / l.radio * r, R = OC.SOMBRA / l.radio * r;
          const g = x.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, R * 0.3, Math.cos(a) * d, Math.sin(a) * d, R * 1.04);
          g.addColorStop(0, "rgba(96,26,16,.88)"); g.addColorStop(0.9, "rgba(150,52,28,.84)"); g.addColorStop(1, "rgba(150,52,28,0)");
          x.globalAlpha = 1; x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r);
        }
        x.restore();
        if (!this.rotula) continue;
        x.font = `italic 14px ${OC.LETRA}`; x.textAlign = "center"; x.textBaseline = "top"; x.fillStyle = p.tinta; x.globalAlpha = 0.7;
        x.fillText(l.nombre, c[0], c[1] + r + 7); x.globalAlpha = 1;
      }
    }

    #brillo(tono, nucleo) { const n = tono + nucleo; return this.luces.get(n) ?? this.luces.set(n, destello(tono, nucleo)).get(n); }
    /** Los errantes no titilan: así se los distingue. */
    #errantes(p) {
      const { x, W, H, k, cristal } = this, t = this.ahora, sol = A.ecliptica(A.sol(t + this.cielo.desde)), va = (a, b) => a + (b - a) * k;
      for (const { e, q } of this.cielo.errantes.map(e => ({ e, q: OC.errante(e, t) })).sort((a, b) => b.q.d - a.q.d)) {
        const c = this.estrella(q.v), alt = A.aplica(this.mh, q.v)[2], [lejos, cerca] = this.#mide(e, q.d), zoom = this.escala * 2 / (1 + c[2]), r = va(Math.max(2, lejos * zoom), Math.max(6.5, cerca * zoom)), m = r * 5 + 30;
        if (c[2] < 0 || (alt < -0.01 && !cristal) || c[0] < -m || c[1] < -m || c[0] > W + m || c[1] > H + m) continue;
        // Cuanto más lejos, con más aire o con más luz alrededor, más se transparenta.
        const aire = this.#aire(alt), ve = tope(0.9 - 0.36 * Math.log10(q.d), 0.32, 0.95) * aire * (1 - 0.35 * Math.min(1, this.lunar)) * (1 - 0.5 * this.ocaso), bajo = alt < 0 ? cristal : 1;
        // De lejos es una luz con halo; al crecer el disco, el halo se queda detrás y pierde el centro.
        const punta = tope((4.4 - r) / 1.8, 0, 1) * (1 - k), h = tope(4.6 - 0.62 * q.m, 2.6, 6.4) * tope(Math.sqrt(this.escala / 800), 0.85, 1.4), g = Math.max(h * 5.2, r * 2.6);
        if (punta) { x.globalAlpha = aire * punta; x.drawImage(this.#brillo(e.tono, true), c[0] - h * 5.2, c[1] - h * 5.2, h * 10.4, h * 10.4); }
        x.globalAlpha = aire * (1 - punta) * va(0.3, 0.12) * bajo; x.drawImage(this.#brillo(e.tono, false), c[0] - g, c[1] - g, 2 * g, 2 * g); x.globalAlpha = 1;
        if (k < 0.5) x.globalCompositeOperation = "lighter";
        const lunas = OC.pintaPlaneta(x, e, c[0], c[1], r, { dias: t * this.cielo.noches, alfa: va(ve, 1) * bajo, fondo: k, giro: this.#haciaSol(q.v, sol, c), llena: q.llena, d: this.d, minima: va(0.7, 1.1) });
        x.globalCompositeOperation = "source-over";
        this.vistos.push({ tipo: "errante", a: e, x: c[0], y: c[1], r }); if (k > 0.5) for (const [l, lx, ly, lr] of lunas) this.vistos.push({ tipo: "lunita", a: l, de: e, x: lx, y: ly, r: lr });
        if (!this.dibujos || !this.rotula || this.tapado?.(c[0], c[1])) continue;
        const abajo = e.cinturon === "anillo" ? r * Math.max(1, 2.34 * Math.hypot(Math.sin(e.inclina), e.abre)) : r;
        x.textAlign = "center"; x.textBaseline = "top"; x.font = `italic ${r > 40 ? 18 : 14}px ${OC.LETRA}`; x.fillStyle = p.tinta; x.globalAlpha = 0.7 * bajo; x.fillText(e.nombre, c[0], c[1] + abajo + 6);
        if (r > 34 && k > 0.5) { x.font = `italic 13px ${OC.LETRA}`; for (const [l, lx, ly, lr] of lunas) x.fillText(l.nombre, lx, ly + lr + 4); }
      }
      x.globalAlpha = 1;
    }

    /** Un aro que se abre alrededor de la estrella que está sonando. */
    suena(e) { if (!this.calma) this.sonando.push({ e, s: performance.now() / 1000 }); this.sucio = true; }
    #sonando(p) {
      const ahora = performance.now() / 1000, { x } = this;
      this.sonando = this.sonando.filter(o => {
        const t = (ahora - o.s) / 1.7, q = this.estrella(o.e.v); if (t >= 1) return false;
        if (q[2] < 0) return true;
        x.globalAlpha = 0.6 * (1 - t) ** 2; x.strokeStyle = p.tinta; x.lineWidth = 1; x.beginPath(); x.arc(q[0], q[1], 5 + 24 * Math.sqrt(t), 0, TAU); x.stroke();
        return true;
      });
      x.globalAlpha = 1;
    }

    #cometa(p) {
      const q = OC.cometa(this.cielo.cometa, this.t + (this.hora - 24) / 24 / this.cielo.noches);
      if (!q) return;
      const c = this.estrella(q.v), f = this.estrella(q.punta), alt = A.aplica(this.mh, q.v)[2], { x } = this;
      if (c[2] < 0.05 || f[2] < 0.05 || (alt < -0.06 && !this.cristal)) return;
      this.vistos.push({ tipo: "cometa", a: this.cielo.cometa, x: c[0], y: c[1], r: 6 });
      const luz = tope((5.4 - q.m) / 5, 0.1, 1) * this.#aire(alt), dx = f[0] - c[0], dy = f[1] - c[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      x.globalCompositeOperation = "lighter";
      const color = rgb(this.cielo.cometa.tono).join(",");
      // Muchos hilos finos: el gas va recto y el polvo, que pesa más, se queda atrás y se abre.
      const HILOS = 44;
      for (let i = 0; i < HILOS; i++) {
        const u = i / (HILOS - 1), polvo = tope((u - 0.18) / 0.82, 0, 1), abre = (u - 0.18) * 0.12 + polvo ** 1.5 * 0.42, largo = 1 - 0.34 * polvo, w = u < 0.36 ? Math.exp(-(((u - 0.18) / 0.075) ** 2)) * 0.2 + 0.05 : 0.062 * (1 - polvo) ** 0.8;
        const px = c[0] + dx * largo + nx * l * abre, py = c[1] + dy * largo + ny * l * abre, g = x.createLinearGradient(c[0], c[1], px, py), an = l * (0.012 + 0.02 * polvo);
        g.addColorStop(0, `rgba(${color},${w * luz})`); g.addColorStop(0.3, `rgba(${color},${w * luz * 0.5})`); g.addColorStop(1, `rgba(${color},0)`);
        const mx = c[0] + dx * largo * 0.55 + nx * l * abre * 0.36, my = c[1] + dy * largo * 0.55 + ny * l * abre * 0.36;
        x.fillStyle = g; x.beginPath(); x.moveTo(c[0] - nx * 2, c[1] - ny * 2);
        x.quadraticCurveTo(mx - nx * an, my - ny * an, px - nx * an * 2, py - ny * an * 2); x.lineTo(px + nx * an * 2, py + ny * an * 2);
        x.quadraticCurveTo(mx + nx * an, my + ny * an, c[0] + nx * 2, c[1] + ny * 2); x.fill();
      }
      const r = 12 + 16 * luz;
      x.globalAlpha = luz; x.drawImage(this.mancha, c[0] - r, c[1] - r, 2 * r, 2 * r); x.drawImage(this.halos[3], c[0] - r * 0.8, c[1] - r * 0.8, 1.6 * r, 1.6 * r);
      x.globalCompositeOperation = "source-over"; x.globalAlpha = 0.75;
      if (this.dibujos && this.rotula && !this.tapado?.(c[0], c[1])) { x.font = `italic 14px ${OC.LETRA}`; x.textAlign = "center"; x.textBaseline = "top"; x.fillStyle = p.tinta; x.fillText(this.cielo.cometa.nombre, c[0], c[1] + 14); }
      x.globalAlpha = 1;
    }

    /** De vez en cuando cae una. En las noches de lluvia caen muchas, y todas vienen del mismo sitio. */
    #fugaz(s) {
      // Las estrellas fugaces se encienden en el aire: sin aire, no hay.
      if (this.calma || this.k > 0.5) { this.fugaces = []; return; }
      const { cielo, x } = this, t0 = this.t;
      let lluvia = null, fuerza = 0;
      for (const l of cielo.lluvias) { const f = OC.cae(l, cielo.noches, t0); if (f > fuerza && this.horizontales(l.origen).alt > 0.05) { fuerza = f; lluvia = l; } }
      if (fuerza < 0.06) lluvia = null;
      this.proxima ??= s + 9 + Math.random() * 20;
      if (lluvia && this.proxima > s + 4) this.proxima = s + Math.random() * 2;
      if (s > this.proxima && this.fugaces.length < 9) {
        const { mm, m, W, H } = this, e = this.escala;
        // Un punto cualquiera de la pantalla, llevado al cielo.
        const px = (Math.random() - 0.5) * W * 0.95 / e, py = (Math.random() - 0.35) * H * 0.8 / e, k = 4 / (4 + px * px + py * py), w = [px * k, py * k, 2 * k - 1];
        const v = [0, 1, 2].map(i => m[i] * w[0] + m[3 + i] * w[1] + m[6 + i] * w[2]), c = lluvia ? A.punto(v, lluvia.origen) : 0;
        const rumbo = lluvia ? A.unidad(v.map((a, i) => a * c - lluvia.origen[i])) : A.unidad(A.cruz(v, [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]));
        const largo = lluvia ? 0.06 + 0.3 * Math.sqrt(Math.max(0, 1 - c * c)) * (0.5 + Math.random()) : 0.16 + 0.14 * Math.random();
        if (A.aplica(this.mh, v)[2] > 0.05 && mm) this.fugaces.push({ s, v, rumbo, largo, luz: 0.45 + 0.55 * Math.random(), dura: (lluvia ? 0.55 / lluvia.rapida : 0.7) * (0.7 + 0.6 * Math.random()) });
        this.proxima = s + (lluvia ? 0.1 + Math.random() * 0.9 / fuerza : 18 + Math.random() * 45);
      }
      x.lineWidth = 1.5;
      this.fugaces = this.fugaces.filter(f => {
        const t = (s - f.s) / f.dura; if (t > 1.35) return false;
        const en = k => this.estrella([0, 1, 2].map(i => f.v[i] * Math.cos(k * f.largo) + f.rumbo[i] * Math.sin(k * f.largo))), q = en(Math.min(1, t)), r = en(Math.max(0, t - 0.4));
        if (q[2] < 0 || r[2] < 0) return true;
        const g = x.createLinearGradient(r[0], r[1], q[0], q[1]);
        g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, `rgba(255,255,255,${0.9 * f.luz * (1 - Math.max(0, t - 1) / 0.35)})`);
        x.strokeStyle = g; x.beginPath(); x.moveTo(r[0], r[1]); x.lineTo(q[0], q[1]); x.stroke();
        return true;
      });
    }

    #tierra(p, s) {
      const { cristal, x, W, H, d } = this; if (!cristal) { this.#suelos(p, s); return; }
      // De cristal: se pinta aparte y se echa por encima, casi transparente.
      const v = this.vidrio ??= lienzo(2); if (v.width !== this.c.width || v.height !== this.c.height) { v.width = this.c.width; v.height = this.c.height; }
      const y = v.getContext("2d"); y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, v.width, v.height); y.setTransform(d, 0, 0, d, 0, 0);
      this.x = y; this.#suelos(p, s); this.x = x;
      x.globalAlpha = 1 - 0.72 * cristal; x.drawImage(v, 0, 0, W, H);
      x.strokeStyle = p.tinta; x.lineWidth = 1; x.globalAlpha = 0.28 * cristal; x.beginPath();
      for (let i = 0, sigue = false; i <= 240; i++) { const q = this.punto(i / 240 * TAU, 0); if (q[2] < -0.2) { sigue = false; continue; } if (sigue) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); sigue = true; }
      x.stroke(); x.globalAlpha = 1;
    }
    #suelos(p, s) {
      // De viaje, la tierra que se deja se hunde y la que viene se levanta.
      const v = this.viejo, a = v ? this.paso.t : 1, antes = v && a < 0.5, hunde = (v ? (antes ? a : 1 - a) * 2 : 0) ** 2 * 24 * G;
      const actual = this.tierra;
      if (antes) this.tierra = v.tierra;
      this.#suelo(p, s, hunde, antes ? v.agua : this.cielo.agua);
      this.tierra = actual;
    }
    #suelo(p, s, hunde, agua) {
      const { x, W, H } = this;
      const mezcla = t => { const a = rgb(p.lejos), b = rgb(t < 0 ? p.bajo : p.suelo); t = Math.abs(t); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`; };
      const perfil = h => {
        // El suelo es todo lo que queda fuera de la línea del horizonte, que rodea el cielo entero. Mirando hacia abajo es al revés: queda dentro.
        const aqui = Math.round(this.az / TAU * PASOS), detras = h[((aqui + PASOS / 2) % PASOS + PASOS) % PASOS] - hunde;
        x.beginPath(); if (this.alt > -detras) x.rect(-10, -10, W + 20, H + 20);
        for (let j = -PASOS / 2; j < PASOS / 2;) {
          const i = ((aqui + j) % PASOS + PASOS) % PASOS, q = this.punto(i / PASOS * TAU, h[i] - hunde);
          if (j === -PASOS / 2) x.moveTo(q[0], q[1]); else x.lineTo(q[0], q[1]);
          j += Math.abs(j) > 800 ? 16 : 1;
        }
        x.closePath(); x.fill("evenodd");
      };
      const capas = this.tierra.capas;
      capas.forEach((c, n) => {
        if (agua && n === capas.length - 1) { this.#agua(p, s, mezcla(0.62), perfil, hunde); this.#cabo(c.h, mezcla(1), hunde); return; }
        x.fillStyle = mezcla(c.tono); perfil(c.h);
      });
      if (!hunde) this.#luz(p, s, mezcla(1));
    }

    /** El cabo del faro: una lengua de tierra que entra en el agua. */
    #cabo(h, color, hunde) {
      const { x } = this, { desde, hasta } = this.tierra.cabo, N = 260, a = i => desde + (hasta - desde) * i / N;
      if (this.punto((desde + hasta) / 2, 0)[2] < 0) return;
      x.fillStyle = color; x.beginPath();
      for (let i = 0; i <= N; i++) { const q = this.punto(a(i), h[((Math.round(a(i) / TAU * PASOS) % PASOS) + PASOS) % PASOS] - hunde); x.lineTo(q[0], q[1]); }
      for (let i = N; i >= 0; i--) { const t = 1 - Math.abs(2 * i / N - 1), q = this.punto(a(i), -2.4 * Math.sqrt(t) * G - hunde); x.lineTo(q[0], q[1]); }
      x.closePath(); x.fill();
    }

    #agua(p, s, color, perfil, hunde) {
      const { x } = this;
      x.fillStyle = color; perfil(this.llano ??= new Float32Array(PASOS));
      if (hunde) return;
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
        const u = OC.luna(this.cielo, l, this.t, this.hora), h = this.horizontales(u.v);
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
