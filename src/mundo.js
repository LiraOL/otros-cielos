// Un mundo: la tierra, los sitios donde vive alguien, las gentes que los habitan y los caminos.
//
// Las estrellas son del mundo; las constelaciones, de cada gente. «Puerto Ciego, Vadohondo» es
// Puerto Ciego en el mundo de Vadohondo: las mismas estrellas que se ven desde Vadohondo, pero
// desde otra latitud y con los nombres que les pone la gente de allí. Un nombre solo es la casa
// de su propio mundo.
(function (OC) {
  "use strict";
  const A = OC.astro, { G } = A, T = OC.tierra, { W, H } = T;

  /** «Puerto Ciego, Vadohondo» → sitio y mundo. Sin coma, el sitio es también el mundo. */
  OC.parte = function parte(texto) {
    const limpio = String(texto).replace(/\s+/g, " ").trim(), i = limpio.lastIndexOf(",");
    const sitio = (i < 0 ? limpio : limpio.slice(0, i)).trim(), mundo = (i < 0 ? "" : limpio.slice(i + 1)).trim();
    if (!sitio) return { sitio: mundo, mundo, propio: true };
    return { sitio, mundo: mundo || sitio, propio: !mundo || OC.normaliza(mundo) === OC.normaliza(sitio) };
  };

  /** Lo que distingue a un mundo de los demás: su nombre y sus ajustes, con la semilla entre ellos. */
  OC.cual = (nombre, ajustes) => OC.normaliza(nombre) + OC.codigo(ajustes);

  const hechos = new Map();
  /** El mundo de un nombre, con sus ajustes. Se guardan los últimos: hacerlo cuesta más que mirarlo. */
  OC.mundo = function mundo(nombre, ajustes) {
    const cual = OC.cual(nombre, ajustes);
    if (hechos.has(cual)) return hechos.get(cual);
    const m = new Mundo(nombre, ajustes);
    hechos.set(cual, m);
    if (hechos.size > 6) hechos.delete(hechos.keys().next().value);
    return m;
  };

  class Mundo {
    constructor(nombre, ajustes) {
      this.nombre = String(nombre).replace(/\s+/g, " ").trim();
      this.casa = OC.genera(this.nombre, ajustes);
      this.clave = this.casa.clave; this.ajustes = this.casa.ajustes; this.cual = this.casa.cual;     // la clave sale de la semilla
      this.tierra = T.haz(this.clave, { tipo: this.casa.pueblo, lat: this.casa.latitud / G, cuanta: this.ajustes.tierra && this.ajustes.tierra / 100 });
      this.#puebla();
      this.añadidos = new Map();
    }

    /* ---- Dónde vive la gente ---- */

    #puebla() {
      const { tierra: t, casa, clave, ajustes: aj } = this, dado = OC.azar(clave, "sitios");
      const lugares = this.lugares = [], nombres = new Set([clave, OC.normaliza(casa.nombre)]), usadas = new Set(clave.split(" ").slice(1));       // sin mayúsculas ni tildes: «monte gris» es Monte Gris
      const pon = (celda, tipo, nombre) => {
        const x = celda % W, y = (celda - x) / W;
        const l = { i: lugares.length, celda, x, y, tipo, lat: T.latDe(y), rio: this.#junto(celda, t.rio, 1), lago: this.#junto(celda, t.lago, 2) };
        l.nombre = nombre ?? bautiza(dado, l, nombres, usadas); l.clave = OC.normaliza(l.nombre); nombres.add(l.clave);
        lugares.push(l);
        return l;
      };
      pon(t.casa, casa.pueblo, casa.nombre).lat = casa.latitud / G;

      // De cada clima, unos cuantos sitios separados. Mejor junto al agua, como en todas partes.
      const cuantos = { mar: 10, montaña: 5, llano: 6, bosque: 6, desierto: 5, hielo: 4 }, veces = (aj.pueblos ?? 36) / 36, junta = Math.min(1, 1 / Math.sqrt(veces)), lejos = (c, d) => lugares.every(l => Math.hypot(c % W - l.x, Math.floor(c / W) - l.y) > d);
      for (const [tipo, n] of Object.entries(cuantos)) {
        const vale = [];
        for (let i = 0; i < W * H; i++) { const x = i % W, y = Math.floor(i / W); if (x > 9 && x < W - 10 && y > 6 && y < H - 9 && T.es(t, i, tipo)) vale.push(i); }
        for (let k = tipo === casa.pueblo ? 1 : 0, vueltas = 0; k < Math.max(1, Math.round(n * veces)) && vueltas < 500 * Math.max(1, veces) && vale.length; vueltas++) {
          const c = dado.elige(vale);
          if (!lejos(c, (vueltas < 300 ? 17 : 12) * junta)) continue;
          if (tipo !== "mar" && vueltas < 90 && !this.#junto(c, t.rio, 1) && !this.#junto(c, t.lago, 2)) continue;
          pon(c, tipo); k++;
        }
      }

      // Las gentes: la de casa y una por cada otro clima, con la capital lo más lejos posible de las demás.
      const gentes = this.gentes = [], capital = l => { l.capital = true; gentes.push({ i: gentes.length, tipo: l.tipo, capital: l.i, clave: gentes.length ? `${clave}|gente ${gentes.length}` : clave }); };
      const separa = l => Math.min(...gentes.map(g => Math.hypot(l.x - lugares[g.capital].x, l.y - lugares[g.capital].y)));
      capital(lugares[0]);
      for (const tipo of dado.baraja(OC.PUEBLOS)) {
        const suyos = lugares.filter(l => l.tipo === tipo && !l.capital);
        if (tipo !== casa.pueblo && suyos.length) capital(suyos.reduce((a, b) => (separa(b) > separa(a) ? b : a)));
      }
      const costa = lugares.filter(l => l.tipo === "mar" && !l.capital);     // y otra gente de mar, en la otra punta
      if (costa.length > 3) { const l = costa.reduce((a, b) => (separa(b) > separa(a) ? b : a)); if (separa(l) > 40) capital(l); }
      for (const g of gentes) g.nombre = aj.gentes?.[g.i] || OC.gentilicio(g.clave);
      for (const l of lugares) l.gente = this.#suya(l);
      if (aj.nombres) this.#renombra(aj.nombres);
    }

    /**
     * Los nombres que ya se traían. «Vado Alto@12» es para el sitio 12; si no se dice, se le busca
     * uno que le vaya: siempre el mismo, y sin mover a los que estaban antes en la lista.
     */
    #renombra(pide) {
      const libres = new Set(this.lugares.slice(1)), pon = (l, nombre) => { l.raiz = l.clave; l.antes = l.nombre; l.nombre = nombre; l.clave = OC.normaliza(nombre); l.puesto = true; libres.delete(l); };
      const quiere = pide.map(t => { const m = /^(.*?)(?:@(\d+))?$/.exec(t); return { nombre: m[1].trim(), en: m[2] && +m[2] }; }).filter((q, i, l) => {
        const clave = OC.normaliza(q.nombre); return clave && clave !== this.lugares[0].clave && l.findIndex(o => OC.normaliza(o.nombre) === clave) === i;
      });
      for (const q of quiere) if (libres.has(this.lugares[q.en])) { pon(this.lugares[q.en], q.nombre); q.hecho = true; }
      for (const q of quiere) {
        if (q.hecho || !libres.size) continue;
        const clave = OC.normaliza(q.nombre), pista = OC.pista(clave), dado = OC.azar(`${this.clave}|${clave}`, "nombre puesto"), turno = this.lugares.map(() => dado.r());
        const nota = l => (l.clave === clave ? 9 : 0) + (pista ? l.tipo === pista ? 2 : 0 : 2) + turno[l.i];
        pon([...libres].reduce((a, b) => (nota(b) > nota(a) ? b : a)), q.nombre);
      }
      // Si un nombre puesto ya lo tenía otro sitio, ese otro se queda con el que ha sobrado.
      const puestos = new Map(this.lugares.filter(l => l.puesto).map(l => [l.clave, l]));
      for (const l of libres) for (let ya; (ya = puestos.get(l.clave));) { l.raiz ??= l.clave; l.nombre = ya.antes; l.clave = ya.raiz; }
    }

    #junto(celda, capa, d) {
      const x = celda % W, y = (celda - x) / W;
      for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b++) if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H && capa[(y + b) * W + x + a]) return true;
      return false;
    }
    /** De qué gente es un sitio: la más cercana, mejor si vive en la misma clase de tierra. */
    #suya(l) {
      const coste = g => { const c = this.lugares[g.capital]; return c === l ? -1 : Math.hypot(c.x - l.x, (c.y - l.y) * 1.25) * (g.tipo === l.tipo ? 0.5 : 1); };
      return this.gentes.reduce((a, b) => (coste(b) < coste(a) ? b : a)).i;
    }

    /** Los nombres puestos, cada uno con el sitio que le ha tocado: así ya no se mueven. */
    get puestos() {
      const suelto = n => OC.normaliza(n.replace(/@\d+$/, "")), hay = this.lugares.filter(l => l.puesto);
      return [...hay.map(l => `${l.nombre}@${l.i}`), ...(this.ajustes.nombres ?? []).filter(n => !hay.some(l => l.clave === suelto(n)))];
    }

    /** Un sitio por su nombre. Si no está en el mapa, se le busca un hueco: siempre el mismo. */
    lugar(nombre) {
      const clave = OC.normaliza(nombre), ya = this.lugares.find(l => l.clave === clave) ?? this.añadidos.get(clave);
      if (ya) return ya;
      const { tierra: t } = this, dado = OC.azar(`${this.clave}|${clave}`, "sitio"), pista = OC.pista(clave);
      let celda = null;
      for (let n = 0; n < 60000 && celda == null; n++) {
        const x = 9 + dado.ent(W - 18), y = 6 + dado.ent(H - 15), i = y * W + x;
        if (t.h[i] <= 0 || t.lago[i] || (pista && n < 50000 && !T.es(t, i, pista))) continue;
        if (this.lugares.some(l => Math.hypot(l.x - x, l.y - y) < 8)) continue;
        celda = i;
      }
      celda ??= t.casa;
      const x = celda % W, y = (celda - x) / W;
      const l = { i: -1, celda, x, y, tipo: pista && T.es(t, celda, pista) ? pista : T.tipo(t, celda), lat: T.latDe(y), nombre: String(nombre).trim(), clave, añadido: true, rio: this.#junto(celda, t.rio, 1), lago: this.#junto(celda, t.lago, 2) };
      l.gente = this.#suya(l);
      this.añadidos.set(clave, l);
      return l;
    }

    /* ---- Los caminos ---- */

    /** Lo que cuesta ir de cada sitio a los demás, por tierra y por mar, y por dónde se va. */
    get sendas() {
      if (this.misSendas) return this.misSendas;
      const { tierra: t, lugares } = this, w = W / 2, h = H / 2, N = w * h;
      const clima = new Uint8Array(N), celda = l => (l.y >> 1) * w + (l.x >> 1);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) clima[y * w + x] = t.clima[2 * y * W + 2 * x];
      const PISA = [0.34, 1.8, 2.7, 1.5, 1.3, 1], puerto = new Uint8Array(N);
      for (const l of lugares) { clima[celda(l)] ||= 5; if (t.orilla[l.celda] <= 3) puerto[celda(l)] = 1; }
      const desde = lugares.map(l => {
        const coste = new Float32Array(N).fill(Infinity), padre = new Int32Array(N).fill(-1), m = T.monton(), hecha = new Uint8Array(N), o = celda(l);
        coste[o] = 0; m.mete(0, o);
        while (m.n) {
          const c = m.saca();
          if (hecha[c]) continue;
          hecha[c] = 1;
          const x = c % w, y = (c - x) / w, k = coste[c];
          if (k > 150) break;
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
            const X = x + a, Y = y + b, j = Y * w + X;
            if (X < 0 || Y < 0 || X >= w || Y >= h || hecha[j]) continue;
            // Embarcarse y desembarcar cuesta, y donde no hay puerto cuesta mucho más.
            const cambio = !clima[c] !== !clima[j] ? (puerto[c] || puerto[j] ? 3 : 26) : 0;
            const n = k + (a && b ? 1.414 : 1) * (PISA[clima[c]] + PISA[clima[j]]) / 2 + cambio;
            if (n < coste[j] - 1e-6) { coste[j] = n; padre[j] = c; m.mete(n, j); }
          }
        }
        return { coste, padre };
      });
      const coste = (a, b) => desde[a].coste[celda(lugares[b])];
      // Los caminos que se usan: los justos para llegar a todas partes y los atajos que valen la pena.
      const tramos = [], dentro = new Set([0]), hay = (a, b) => tramos.some(t => (t.a === a && t.b === b) || (t.a === b && t.b === a));
      while (dentro.size < lugares.length) {
        let mejor = null;
        for (const a of dentro) for (const l of lugares) if (!dentro.has(l.i) && (!mejor || coste(a, l.i) < mejor.c)) mejor = { a, b: l.i, c: coste(a, l.i) };
        if (!mejor || mejor.c === Infinity) break;
        tramos.push(mejor); dentro.add(mejor.b);
      }
      const red = () => { const d = lugares.map((_, a) => lugares.map((_, b) => (a === b ? 0 : Infinity))); for (const { a, b, c } of tramos) d[a][b] = d[b][a] = c; for (let k = 0; k < d.length; k++) for (let i = 0; i < d.length; i++) for (let j = 0; j < d.length; j++) if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j]; return d; };
      const d = red(), pares = [];
      for (let a = 0; a < lugares.length; a++) for (let b = a + 1; b < lugares.length; b++) if (!hay(a, b) && coste(a, b) < 46 && d[a][b] > 2.1 * coste(a, b)) pares.push({ a, b, c: coste(a, b) });
      const grado = lugares.map(() => 0);
      for (const p of pares.sort((x, y) => x.c - y.c)) if (grado[p.a] < 2 && grado[p.b] < 2) { tramos.push(p); grado[p.a]++; grado[p.b]++; }
      const traza = (a, b) => { const r = []; for (let c = celda(lugares[b]); c >= 0; c = desde[a].padre[c]) r.push(c); return r.reverse(); };
      const mide = r => { let tierra = 0, mar = 0; for (let i = 1; i < r.length; i++) { const l = (r[i] - r[i - 1]) % w && Math.abs(r[i] - r[i - 1]) > 1 ? 1.414 : 1; if (clima[r[i]] && clima[r[i - 1]]) tierra += l * PISA[clima[r[i]]]; else mar += l; } return { tierra, mar }; };
      for (const s of tramos) {
        s.ruta = traza(s.a, s.b); Object.assign(s, mide(s.ruta));
        s.puntos = s.ruta.map(c => [2 * (c % w) + 0.5, 2 * Math.floor(c / w) + 0.5, !clima[c]]);
        s.puntos[0] = [lugares[s.a].x, lugares[s.a].y, false]; s.puntos[s.puntos.length - 1] = [lugares[s.b].x, lugares[s.b].y, false];
        // A pie, unas seis leguas al día; en barco, veinticinco.
        s.dias = Math.max(1, Math.round(2 * T.KM * (s.tierra / 34 + s.mar / 140)));
        s.embarca = s.mar * 0.34 > s.tierra;
      }
      return this.misSendas = { tramos, coste };
    }
    /** El camino más corto entre dos sitios: la lista de tramos que hay que andar. */
    ruta(a, b) {
      const { tramos } = this.sendas, d = this.lugares.map(() => Infinity), por = [], m = T.monton();
      d[a] = 0; m.mete(0, a);
      while (m.n) {
        const c = m.saca(); if (c === b) break;
        for (const s of tramos) { const j = s.a === c ? s.b : s.b === c ? s.a : -1; if (j >= 0 && d[c] + s.dias < d[j]) { d[j] = d[c] + s.dias; por[j] = { s, de: c, a: j }; m.mete(d[j], j); } }
      }
      if (d[b] === Infinity) return null;
      const r = []; for (let c = b; c !== a; c = por[c].de) r.push(por[c]);
      return r.reverse();
    }

    /* ---- Nombres para lo grande ---- */

    get regiones() {
      if (this.misRegiones) return this.misRegiones;
      const { tierra: t } = this, dado = OC.azar(this.clave, "regiones"), listas = Object.fromEntries(Object.entries(REGIONES).map(([k, l]) => [k, dado.baraja(l)])), lista = [];
      const lejosDeSitio = (x, y) => Math.min(...this.lugares.map(l => Math.hypot(l.x - x, (l.y - y) * 1.6)));
      const pon = (tipo, vale, cuantas, minimo, aparte) => {
        const d = T.lejania(i => !vale(i) || i % W < 3 || i % W > W - 4 || i < 3 * W || i > (H - 3) * W), orden = Array.from(d.keys()).filter(i => d[i] >= minimo).sort((a, b) => d[b] - d[a] || a - b);
        let n = 0;
        for (const i of orden) {
          if (n >= cuantas) break;
          const x = i % W, y = Math.floor(i / W);
          if (lista.some(r => Math.hypot(r.x - x, (r.y - y) * 2) < aparte) || lejosDeSitio(x, y) < 7 || x < 26 || x > W - 27) continue;
          lista.push({ tipo, nombre: listas[tipo].pop(), x, y, d: d[i] }); n++;
        }
      };
      pon("mar", i => t.h[i] <= 0, 4, 9, 62);
      pon("montaña", i => t.clima[i] === 2, 3, 3, 40);
      pon("bosque", i => t.clima[i] === 4, 3, 5, 40);
      pon("desierto", i => t.clima[i] === 3, 2, 5, 40);
      pon("hielo", i => t.clima[i] === 1, 2, 5, 60);
      pon("llano", i => t.clima[i] === 5, 2, 5, 44);
      return this.misRegiones = lista;
    }

    /** Lo que ve en esas estrellas cada una de las otras gentes. */
    otrasMiradas(cielo, f) {
      const suyas = new Set(f.estrellas.map(e => e.i));
      return this.gentes.filter(g => g.i !== cielo.gente.i).map(g => {
        const figuras = OC.deGente(this, g).figuras.map(o => ({ f: o, comunes: o.estrellas.filter(e => suyas.has(e.i)).length })).filter(x => x.comunes).sort((a, b) => b.comunes - a.comunes);
        return { gente: g, figuras };
      });
    }
  }

  /* ---- Nombres de sitios ---- */

  const PRIMERO = {
    mar: "Puerto m, Cala f, Cabo m, Faro m, Playa f, Bahía f, Costa f, Puerto m",
    montaña: "Monte m, Peña f, Cerro m, Sierra f, Pico m, Risco m, Collado m, Cumbre f",
    llano: "Campo m, Vega f, Era f, Llano m, Dehesa f, Molino m, Granero m, Campo m",
    bosque: "Soto m, Robledal m, Hayedo m, Pinar m, Arboleda f, Bosque m, Claro m, Leñera f",
    desierto: "Duna f, Oasis m, Salar m, Pozo m, Pozo m, Tapia f, Caravasar m",
    hielo: "Invernada f, Nevero m, Glaciar m, Refugio m, Ahumadero m, Campamento m",
    todos: "Torre f, Fuente f, Villa f, Aldea f, Posada f, Piedra f, Páramo m, Valle m, Casa f, Puerta f, Barrio m",
    rio: "Vado m, Puente m, Ribera f, Barca f, Batán m, Orilla f", lago: "Laguna f, Lago m, Espejo m"
  };
  for (const k of Object.keys(PRIMERO)) PRIMERO[k] = PRIMERO[k].split(", ").map(t => t.split(" "));
  const COMO = "Hondo Honda,Seco Seca,Ciego Ciega,Frío Fría,Alto Alta,Perdido Perdida,Salado Salada,Quebrado Quebrada,Dormido Dormida,Bermejo Bermeja,Sordo Sorda,Torcido Torcida,Verde Verde,Gris Gris,Viejo Vieja,Nuevo Nueva,Hueco Hueca,Amargo Amarga,Manso Mansa,Oscuro Oscura,Blanco Blanca,Callado Callada,Chico Chica,Mayor Mayor,Menor Menor,Lejano Lejana,Partido Partida,Vacío Vacía,Tuerto Tuerta,Descalzo Descalza,Largo Larga,Quieto Quieta".split(",").map(t => t.split(" "));
  const DEQUE = ("de las Grullas,del Herrero,de la Sal,del Eco,de los Vientos,de la Viuda,del Último Farol,sin Nombre,de Enmedio,de los Tres Hermanos,de Nadie,del Lobo,de las Cenizas,del Invierno,de la Media Legua,"
    + "del Ciervo,de la Lumbre,del Cuervo,de los Zapatos,de la Campana,del Barquero,de los Hornos,de la Bruma,del Trigo,de la Espera,del Regreso,de las Cabras,del Silencio,de Arriba,de Abajo,del Cartero,de las Dos Puertas,"
    + "del Buen Dormir,de las Palomas,de los Perros,del Pan,de la Llave,de los Cojos,del Relojero,de las Hermanas,de la Paja,de los Ausentes,del Primer Día,de las Ortigas,del Aceite,de la Deuda").split(",");
  const JUNTOS = {
    mar: ["Marabajo", "Rompeolas", "Dosmares", "Bajamar", "Salitre", "Marsorda", "Velarrota"], montaña: ["Montelargo", "Peñaluna", "Trasmonte", "Altoviento", "Peñatuerta", "Riscoviejo", "Cabrales"],
    llano: ["Campolobo", "Vegasola", "Trigoviejo", "Campohondo", "Espigas", "Llanolargo"], bosque: ["Bosquemudo", "Hayasola", "Sotoscuro", "Ramaseca", "Leñafría", "Musgoso"],
    desierto: ["Valdearena", "Cienpozos", "Dunaquieta", "Malasombra", "Pozoamargo", "Sedal"], hielo: ["Valdehielo", "Blancanoche", "Nevaquieta", "Escarchal", "Manosfrías", "Dormideros"],
    todos: ["Aguasnegras", "Fuentesola", "Malpaso", "Riosordo", "Pocaluz", "Nuncallega", "Hornoviejo", "Tresfuentes", "Tardenoche", "Casalejos", "Medianil", "Buenastardes", "Sinpuertas", "Dosvelas"]
  };
  function bautiza(dado, l, nombres, usadas) {
    for (let n = 0; ; n++) {
      let nombre, resto = "";
      const x = dado.r();
      if (x < 0.24) nombre = dado.elige(dado.si(0.6) ? JUNTOS[l.tipo] : JUNTOS.todos);
      else {
        const agua = l.lago && dado.si(0.5) ? PRIMERO.lago : l.rio && l.tipo !== "desierto" && dado.si(0.45) ? PRIMERO.rio : null;
        const [p, g] = dado.elige(agua ?? (dado.si(0.68) ? PRIMERO[l.tipo] : PRIMERO.todos));
        resto = x < 0.6 ? dado.elige(COMO)[g === "f" ? 1 : 0] : dado.elige(DEQUE); nombre = `${p} ${resto}`;
      }
      const clave = OC.normaliza(nombre), pista = OC.pista(clave);
      if (nombres.has(clave) || (pista && pista !== l.tipo) || (n < 60 && usadas.has(OC.normaliza(resto)))) continue;
      if (resto) usadas.add(OC.normaliza(resto));
      return nombre;
    }
  }
  const REGIONES = {
    mar: ["Mar del Regreso", "Mar Quieto", "Mar de las Campanas", "Golfo de la Niebla", "Mar de Poniente", "Mar sin Orilla", "Mar de las Cartas", "Mar Viejo", "Mar de la Paciencia", "Mar de los Bostezos", "Mar de los Nombres"],
    montaña: ["Montes del Eco", "Sierra Dormida", "Montes de la Espera", "La Espalda", "Los Dientes", "Sierra de las Cabras", "Montes Callados", "Las Escaleras", "Los Abuelos"],
    bosque: ["Bosque de Nadie", "El Robledal Hondo", "La Espesura", "Selva Quieta", "Bosque de las Lechuzas", "El Pinar Largo", "Bosque Sordo", "Los Mil Troncos"],
    desierto: ["Las Arenas", "El Reloj", "Arenas de la Sed", "El Horno", "Arenas Cantoras", "La Gran Siesta", "El Vacío"],
    llano: ["Tierra de Trigo", "La Meseta", "Campos del Viento", "Las Eras", "Llanos de la Luna", "Tierra Ancha", "El Mantel"],
    hielo: ["El Blanco", "Los Hielos", "Tierra Quieta", "Hielos del Silencio", "El Fin", "La Sábana"]
  };
})(globalThis.OC ??= {});
