// El almanaque: meses, días, fiestas y lo que se recuerda de otros años.
//
// Nada está puesto a ojo. Los meses llevan el nombre de la figura que manda a medianoche, la
// semana tiene un día por cada luz que se mueve en el cielo y las fiestas caen donde cae lo
// que celebran. Moviendo la noche hasta ese día se ve. Quien ya tenga un calendario puede poner
// en los ajustes los nombres de sus meses y de sus días; las fiestas siguen cayendo donde caen.
(function (OC) {
  "use strict";
  const A = OC.astro, { TAU, G } = A;

  /* ---- Meses y semanas ---- */

  OC.meses = function meses(cielo) {
    if (cielo.misMeses) return cielo.misMeses;
    if (cielo.ajustes.meses) { let d = 0; return cielo.misMeses = cielo.ajustes.meses.map((m, i) => ({ i, desde: d, hasta: d += m.dias, nombre: m.nombre, puesto: true })); }
    const N = cielo.noches, luna = cielo.lunas[0]?.periodo;
    const largo = luna ? [1, 2, 3].map(k => k * luna).reduce((a, b) => (Math.abs(b - 30) < Math.abs(a - 30) ? b : a)) : 30;
    const n = Math.min(cielo.figuras.length, Math.max(8, Math.min(16, Math.round(N / largo)))), usadas = new Set(), lista = [];
    for (let i = 0; i < n; i++) {
      const desde = Math.round(i * N / n), hasta = Math.round((i + 1) * N / n), medio = (desde + hasta) / 2 / N;
      const lejos = f => Math.abs(A.giro((OC.mejorNoche(f, cielo) - medio) * TAU)) / TAU * N;
      const nota = f => (lejos(f) <= (hasta - desde) / 2 ? 0 : 6 + lejos(f)) + f.clara.m + (f.altura < 25 ? 2 : 0) + (f.hechos.siempre ? 1.5 : 0);
      const f = cielo.figuras.filter(x => !usadas.has(x)).reduce((a, b) => (nota(b) < nota(a) ? b : a));
      usadas.add(f);
      lista.push({ i, desde, hasta, f, nombre: `mes ${f.corto.del}` });
    }
    return cielo.misMeses = lista;
  };
  OC.mesDe = (cielo, noche) => OC.meses(cielo).find(m => noche >= m.desde && noche < m.hasta);
  /** «12 del mes del Oso», «12 de Eleint». Un mes de un solo día es una fiesta: «día de la Luna Alta». */
  OC.fecha = (cielo, noche) => {
    const m = OC.mesDe(cielo, noche), d = noche - m.desde + 1;
    return !m.puesto ? `${d} del ${m.nombre}` : m.hasta - m.desde > 1 ? `${d} de ${m.nombre}` : `día de ${m.nombre}`.replace(/ de El /, " del ").replace(/ de (La|Las|Los) /, (_, a) => ` de ${a.toLowerCase()} `);
  };

  /** Un día por cada luz que se mueve: el sol, las lunas y los errantes. */
  OC.semana = function semana(cielo) {
    if (cielo.ajustes.semana) return { dias: cielo.ajustes.semana, luces: 0, puesta: true };
    const dias = ["Sol", ...cielo.lunas.map(l => l.nombre), ...cielo.errantes.map(e => e.nombre)], luces = dias.length;
    for (const x of [cielo.franja.nombre, "Nadie", "Norte"]) if (dias.length < 5) dias.push(x);
    return { dias, luces };
  };
  /** «día del Sol», «día de Fefe», «día de la Estela» */
  OC.diaDe = (cielo, dia) => (cielo.ajustes.semana ? dia : dia === "Sol" ? "día del Sol" : dia === "Norte" ? "día del Norte" : dia === "Nadie" ? "día de nadie" : `día de ${dia === cielo.franja.nombre ? cielo.franja.el : dia}`).replace(" de el ", " del ");
  OC.diaSemana = (cielo, ciclo, noche) => { const n = OC.semana(cielo).dias.length; return (((ciclo * cielo.noches + noche) % n) + n) % n; };

  const hora = h => { const m = Math.round(h * 12) * 5; return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, "0")}`; };
  OC.hora = hora;

  /* ---- Fiestas ---- */

  const ESTACION = {
    mar: [["La Botadura", "Empieza el año. Se echa al agua una barca nueva, aunque sea de papel."],
      ["La Noche Corta", "Es la noche más corta. Se cena en la playa y se vuelve a casa ya de día."],
      ["Las Redes", "El día y la noche duran lo mismo. Se remiendan las redes en la calle y se perdonan las deudas pequeñas."],
      ["Las Ventanas", "Es la noche más larga. Se deja una luz en cada ventana que mire al agua."]],
    montaña: [["El Deshielo", "Empieza el año. Se rompe a martillazos el último hielo de la fuente, y quien llega tarde friega."],
      ["Las Hogueras", "Es la noche más corta. Se enciende un fuego en cada cumbre y se cuentan desde abajo. Siempre hay uno de más."],
      ["La Bajada", "El día y la noche duran lo mismo. Baja el ganado con flores en los cuernos y conviene apartarse."],
      ["La Vela", "Es la noche más larga. Una sola vela tiene que durar hasta el alba. Por eso las venden tan gordas."]],
    desierto: [["El Primer Cántaro", "Empieza el año. Se bebe un cántaro entre todos, sin guardar nada para luego."],
      ["La Fresca", "Es la noche más corta y la que menos refresca. No va a dormir nadie, así que se le da un motivo."],
      ["Los Dátiles", "El día y la noche duran lo mismo. Se reparten los dátiles a partes iguales y se discute un rato, por costumbre."],
      ["El Relato", "Es la noche más larga. Se empieza un cuento cuando se pone el sol y no se puede acabar hasta que salga."]],
    bosque: [["La Savia", "Empieza el año. Se le hace un agujero pequeño a un abedul y se brinda con lo que sale."],
      ["El Claro", "Es la noche más corta. Se baila en el claro hasta que se ve dónde se pisa."],
      ["Las Setas", "El día y la noche duran lo mismo. Cada casa guisa las setas que ha encontrado, y come primero quien las trajo."],
      ["El Tronco", "Es la noche más larga. Se quema un tronco entero y se guarda un trozo para encender el del año que viene."]],
    hielo: [["Las Mantas", "Empieza el año. El día ya dura lo que la noche, y se sacan las mantas a que les dé el sol."],
      ["La Mesa Fuera", "Es la noche más corta. Se pone la mesa fuera y se recoge sin haber encendido una luz."],
      ["El Último Barco", "El día y la noche duran lo mismo. Zarpa el último barco y en el muelle se despide también a quien se queda."],
      ["La Mitad", "Es la noche más larga. Desde mañana queda menos, y se celebra como si ya estuviera hecho."]],
    llano: [["El Puñado", "Empieza el año. Cada cual tira un puñado de semillas en el campo de otra persona."],
      ["La Siega", "Es la noche más corta. Se siega con la fresca y al acabar se tira el sombrero."],
      ["La Vendimia", "El día y la noche duran lo mismo. Se pisa la uva, y en tres días nadie lleva los pies limpios."],
      ["Las Migas", "Es la noche más larga. Se hacen migas para toda la calle y se cuentan mentiras hasta que amanece."]]
  };
  /** La fiesta de cada estación, con el año nuevo donde lo ponga el calendario. */
  function deEstacion(cielo, i) {
    const [nombre, texto] = ESTACION[cielo.pueblo][i], sin = texto.replace(/^Empieza el año\. /, "");
    if (cielo.soles.length > 1) return [nombre, enPlural(i / 4 === cielo.desde ? `Empieza el año. ${sin}` : i ? sin : `Se acaba el invierno. ${sin}`)];
    return [nombre, i / 4 === cielo.desde ? `Empieza el año. ${sin}` : i ? sin : `Se acaba el invierno. ${sin}`];
  }
  /** Lo poco que se dice del sol en las fiestas, cuando hay más de uno. */
  const enPlural = t => t.replace("cuando se pone el sol y no se puede acabar hasta que salga", "cuando se ponen los soles y no se puede acabar hasta que salgan").replace("a que les dé el sol", "a que les den los soles");
  const ROJA = {
    mar: "Nadie sale a pescar. Dicen que esa noche es el mar quien mira.", montaña: "Se encierra a las cabras, que se ponen tontas.",
    desierto: "Las caravanas paran donde estén y esperan a que se le pase.", bosque: "Se tapan los pozos para que no se tiña el agua.",
    hielo: "Se le habla en voz baja hasta que vuelve a su color.", llano: "Se hace ruido con las cazuelas. Hasta ahora ha funcionado siempre."
  };
  const TEXTOS = {
    eclipse: [k => `${k.luna} se pone roja a las ${k.hora}. ${k.roja}`, k => `${k.luna} entra en la sombra a las ${k.hora} y sale colorada, como quien viene de correr.`,
      k => `${k.luna}, roja a las ${k.hora}. Quien nació en una noche así no soporta que se lo recuerden.`, k => `A las ${k.hora}, ${k.luna} se pone del color de una teja. Se despierta a los niños, que al día siguiente no se acuerdan.`],
    otraVez: [k => `Otra vez roja ${k.luna}, a las ${k.hora}. Ya no se asoma casi nadie.`, k => `${k.luna} vuelve a ponerse roja, a las ${k.hora}. Se saca una silla a la puerta, más por la silla que por la luna.`,
      k => `Roja ${k.luna} de nuevo, a las ${k.hora}. Quien se la perdió la otra vez dice que aquella fue mejor.`, k => `${k.luna} se tiñe a las ${k.hora}. Se comenta el tiempo.`],
    mordida: [k => `A ${k.luna} le falta un trozo a las ${k.hora}. Al rato aparece.`, k => `La sombra le da un bocado a ${k.luna} a las ${k.hora} y luego se arrepiente.`,
      k => `${k.luna} asoma con una esquina oscura a las ${k.hora}. No hay que preocuparse, pero se puede.`, k => `Alguien apoya el pulgar en ${k.luna} a las ${k.hora}. Se le quita solo.`],
    sol: [k => `A las ${k.hora}, ${k.luna} tapa el sol entero. Las gallinas se acuestan y luego hay que explicarles lo que ha pasado.`, k => `${k.luna} tapa el sol a las ${k.hora}. Quien estaba fregando dice que no lo ha visto.`,
      k => `Se hace de noche a las ${k.hora} porque ${k.luna} se ha puesto delante. Dura lo justo para encender una vela y sentirse ridículo.`,
      k => `${k.luna} se come el sol a las ${k.hora} y lo devuelve entero. Los pájaros se callan todos a la vez, que es lo que más impresiona.`, k => `El sol se apaga a las ${k.hora}. Es ${k.luna}, que pasaba por ahí. Hay quien aprovecha para echarse la siesta.`],
    solMordido: [k => `${k.luna} le muerde un borde al sol a las ${k.hora}. Se mira en un cubo de agua, nunca de frente.`, k => `A las ${k.hora} el sol parece una hogaza empezada. Es ${k.luna}.`, k => `Al sol le sale una sombra en un lado a las ${k.hora}, y la culpa es de ${k.luna}. No llega a hacer frío.`],
    soles: [k => `${k.luna} se pone delante de los soles a las ${k.hora}, pero son más de uno y no puede con todos. No se hace de noche: se hace raro.`, k => `A las ${k.hora}, ${k.luna} tapa uno de los soles y luego el otro. Las sombras no saben hacia dónde ponerse.`, k => `${k.luna} cruza por delante de los soles a las ${k.hora}. Durante un rato todo tiene otro color, y nadie sale bien parado.`],
    lluvia: [k => `Caen estrellas, y todas salen ${k.fig.del}, así que se le echa la culpa.`, k => `Caen estrellas desde ${k.fig.el}. Cada cual cuenta las suyas y quien ve menos hace el desayuno.`,
      k => `Caen estrellas desde ${k.fig.el}. Se pide un deseo por cada una y se acaba enseguida, porque no hay tantos.`, k => `Caen estrellas desde ${k.fig.el}. Es la mejor noche del año para que un silencio no resulte raro.`],
    encuentro: [k => `${k.ab} se cruzan sin rozarse. Se invita a cenar a alguien con quien no se habla.`, k => `${k.a} alcanza a ${k.b}, o al revés: se lleva discutiendo desde que hay ventanas.`, k => `${k.ab} pasan la noche casi pegados. Mañana cada cual seguirá por su lado, y no hay que darle más vueltas.`],
    vuelve: [k => `${k.a} se da la vuelta y desanda el camino durante unas semanas. Mientras tanto no se firma nada.`, k => `${k.a} se ha dejado algo y vuelve a por ello. Buen momento para ordenar cajones.`]
  };
  const LOCAL = {
    mar: "Se saca la barca más vieja a dar una vuelta por la bahía, para que no se ofenda.", montaña: "Se sube a pie hasta donde se pueda y se baja contando que se llegó.",
    desierto: "Se riega la calle entera, que es la mayor locura que se puede hacer aquí.", bosque: "Se cuelga un farol de cada árbol y se tarda tres días en encontrarlos todos.",
    hielo: "Se abre la despensa y se come lo que haya, sin preguntar qué era.", llano: "Se corre alrededor del pueblo con un saco al hombro. Gana quien no lo suelta."
  };

  /** La figura de la que parece salir cada lluvia de estrellas. No hay dos lluvias de la misma. */
  OC.figuraDe = function figuraDe(cielo, lluvia) {
    if (!cielo.deLluvia) {
      cielo.deLluvia = new Map(); const usadas = new Set();
      for (const l of cielo.lluvias) { const f = cielo.figuras.filter(x => !usadas.has(x)).reduce((a, b) => (A.angulo(b.centro, l.origen) < A.angulo(a.centro, l.origen) ? b : a)); usadas.add(f); cielo.deLluvia.set(l, f); }
    }
    return cielo.deLluvia.get(lluvia);
  };

  /** Las fiestas y los apuntes de un año. `grande` son las fiestas; lo demás son cosas del cielo que conviene saber. */
  OC.fiestas = function fiestas(cielo, ciclo = 0) {
    const cache = cielo.misFiestas ??= new Map();
    if (cache.has(ciclo)) return cache.get(ciclo);
    const tipo = cielo.pueblo, dado = OC.azar(`${cielo.clave}|${ciclo}`, "fiestas"), veces = {}, turno = t => { const l = TEXTOS[t], i = veces[t] ??= t === "eclipse" ? 0 : dado.ent(l.length); veces[t]++; return l[i % l.length]; };
    const lista = [], pon = (s, nombre, texto, grande) => lista.push({ noche: s.noche, hora: s.hora, tipo: s.tipo, nombre, texto, grande, s });
    for (const s of OC.sucesos(cielo, ciclo)) {
      const k = { luna: s.luna?.nombre, hora: hora(s.cuando ?? s.hora), a: s.a?.nombre, b: s.b?.nombre, ab: s.b && OC.lista([s.a.nombre, s.b.nombre]), roja: ROJA[tipo] };
      switch (s.tipo) {
        case "estacion": pon(s, ...deEstacion(cielo, s.i), true); break;
        case "eclipse": { const ya = veces[`luna ${k.luna}`]; if (s.entero) veces[`luna ${k.luna}`] = true;
          pon(s, s.entero ? "Luna roja" : "Luna mordida", turno(!s.entero ? "mordida" : ya ? "otraVez" : "eclipse")(k), s.entero && !(veces.rojas = (veces.rojas ?? 0) + 1, veces.rojas > 1)); break; }
        case "sol": if (cielo.soles.length > 1) { pon(s, "Soles mordidos", turno("soles")(k), false); break; }
          pon(s, s.entero ? "Noche a mediodía" : "Sol mordido", turno(s.entero ? "sol" : "solMordido")(k), s.entero && !(veces.soles = (veces.soles ?? 0) + 1, veces.soles > 1)); break;
        case "llenas": pon(s, "La Noche Blanca", `${cielo.lunas.length === 2 ? "Las dos lunas están llenas" : "Todas las lunas están llenas"} a la vez, o casi. Se puede leer en la calle, y hay quien saca el libro para que se vea.`, true); break;
        case "oscura": pon(s, "La Noche Negra", "No hay luna ninguna. Es la mejor noche del año para mirar estrellas y la peor para volver a casa.", true); break;
        case "juntas": pon(s, "El Abrazo", `${k.ab} ${s.d < 0.7 * G ? "se tocan" : `pasan a ${s.d < 1.6 * G ? "un dedo" : "dos dedos"} una de otra`} a las ${k.hora}. Buena noche para hacer las paces, o para dar una mala noticia.`, true); break;
        case "lluvia": {
          const f = OC.figuraDe(cielo, s.lluvia), n = { A: "Las Pulgas", P: "Los Botones", C: "Las Chispas", L: "Las Goteras" }[f.nombre.clase];
          pon(s, `${n} ${f.corto.del}`, turno("lluvia")({ fig: f.corto }), s.lluvia.fuerza > 0.55); lista[lista.length - 1].f = f; break;
        }
        case "encuentro": pon(s, k.ab, turno("encuentro")(k), false); break;
        case "vuelve": pon(s, `${k.a} vuelve atrás`, turno("vuelve")(k), false); break;
        case "cometa": pon(s, `El año de ${cielo.cometa.nombre}`, `Vuelve ${cielo.cometa.nombre}, el cometa, que tarda ${Math.round(cielo.cometa.periodo)} años. Quien lo ve dos veces en la vida tiene derecho a repetir postre.`, true); break;
      }
    }
    // Las fiestas del pueblo son cuando su figura pasa por encima de los tejados.
    const alta = cielo.figuras.reduce((a, b) => (b.altura > a.altura ? b : a)), noche = Math.floor(OC.mejorNoche(alta, cielo) * cielo.noches) % cielo.noches;
    lista.push({ noche, hora: 24, tipo: "local", nombre: `Fiestas de ${cielo.nombre}`, texto: `${alta.corto.El} pasa justo por encima de los tejados. ${LOCAL[tipo]}`, grande: true, f: alta });
    lista.sort((a, b) => a.noche - b.noche || a.hora - b.hora);
    cache.set(ciclo, lista);
    return lista;
  };

  /* ---- Lo que se recuerda y lo que viene ---- */

  const COLETILLA = ["Ese año hubo trigo para dos.", "Ese año se casó medio pueblo.", "Ese año no volvieron las cigüeñas, sin que se sepa si tuvo que ver.", "La escuela cerró una semana y nadie protestó.",
    "Todavía hay quien cuenta que lo predijo.", "Se escribió una canción muy mala que todo el mundo se sabe.", "Hubo quien vendió la casa y luego la tuvo que comprar otra vez.", "Nacieron tres niñas y a las tres las llamaron igual.",
    "El alcalde dijo unas palabras. Se recuerda que fueron muchas.", "Se plantó un árbol para acordarse. El árbol sigue; el motivo hay que mirarlo aquí.", "Desde entonces se cierra la puerta con dos vueltas.", "Quien lo vio lo cuenta distinto cada vez, y mejor."];
  OC.cronica = function cronica(cielo, ciclo = 0) {
    const dado = OC.azar(cielo.clave, "cronica"), finales = dado.baraja(COLETILLA), notas = [], AÑOS = 64;
    const pon = (y, valor, texto, s) => notas.push({ ciclo: y, valor, texto, noche: s.noche, hora: s.hora, s });
    let rojas = null, juntas = 0;
    for (let y = -AÑOS; y < 0; y++) {
      const todo = OC.sucesos(cielo, y), enteras = todo.filter(s => s.tipo === "eclipse" && s.entero);
      for (const s of todo) {
        if (s.tipo === "cometa") pon(y, 100, s.m < 0.3 ? `Volvió ${cielo.cometa.nombre}, el cometa. Se veía antes de que acabara de hacerse de noche.` : s.m < 2.4 ? `Volvió ${cielo.cometa.nombre}, el cometa, con la cola bien peinada.` : `Volvió ${cielo.cometa.nombre}, el cometa, bastante más flojo de lo que contaban los viejos.`, s);
        if (s.tipo === "encuentro" && s.d < 0.3 * G) pon(y, 60 - 100 * s.d / G, (++juntas % 2 ? `${OC.lista([s.a.nombre, s.b.nombre])} se juntaron tanto que parecían una sola estrella.` : `${s.a.nombre} se puso delante de ${s.b.nombre}. Hubo que esperar dos noches para saber cuál era cuál.`), s);
        if (s.tipo === "juntas" && s.d < 0.35 * G) pon(y, 45 - 60 * s.d / G, `${s.a.nombre} pasó por delante de ${s.b.nombre} y durante un rato hubo una luna menos.`, s);
      }
      const par = enteras.find(s => enteras.some(o => o.luna !== s.luna && o.noche === s.noche));
      if (par) pon(y, 80, `Se pusieron rojas dos lunas en la misma noche.`, par);
      if (enteras.length && (!rojas || enteras.length >= rojas.n)) rojas = { n: enteras.length, y, s: enteras[enteras.length - 1] };
    }
    if (rojas && rojas.n > 2) pon(rojas.y, 30, `Hubo ${OC.numero(rojas.n)} lunas rojas. A la última ya no se levantó nadie de la mesa.`, rojas.s);
    const clase = {}, elegidas = notas.sort((a, b) => b.valor - a.valor || b.ciclo - a.ciclo).filter(n => (clase[n.s.tipo] = (clase[n.s.tipo] ?? 0) + 1) <= 2).slice(0, 7).sort((a, b) => a.ciclo - b.ciclo);
    elegidas.forEach((n, i) => { n.año = cielo.añoCero + n.ciclo; if (i % 2 === 0) n.texto += ` ${finales.pop()}`; });
    let vuelve = null;
    const hoy = Math.max(0, ciclo);          // solo puede verse en los años de alrededor de cada vuelta
    for (const v of OC.vueltas(cielo.cometa, hoy - 2, hoy + 1100)) for (let y = Math.max(hoy, Math.floor(v - 1.2)); y <= v + 1.2 && !vuelve; y++) { const s = OC.sucesos(cielo, y).find(x => x.tipo === "cometa"); if (s) vuelve = { ciclo: y, año: cielo.añoCero + y, noche: s.noche, hora: s.hora }; }
    return { notas: elegidas, vuelve };
  };

  OC.numero = n => ["cero", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte"][n] ?? String(n);

  /* ---- Dibujar un mes ---- */

  /** La parte con luz de una luna. */
  OC.fase = function fase(x, y, r, llena, crece) {
    const e = 2 * llena - 1, n = v => Math.round(v * 100) / 100;
    return `M${n(x)} ${n(y - r)}A${n(r)} ${n(r)} 0 0 ${crece ? 1 : 0} ${n(x)} ${n(y + r)}A${n(Math.abs(e) * r)} ${n(r)} 0 0 ${(e > 0) === crece ? 1 : 0} ${n(x)} ${n(y - r)}`;
  };
  OC.mesEnSvg = function mesEnSvg(cielo, ciclo, mes, { hoy = -1 } = {}) {
    const { dias } = OC.semana(cielo), n = dias.length, C = 42, F = cielo.lunas.length ? 40 : 28, primero = OC.diaSemana(cielo, ciclo, mes.desde), filas = Math.ceil((primero + mes.hasta - mes.desde) / n), fiestas = OC.fiestas(cielo, ciclo), s = [];
    const T = 20, an = n * C, al = T + filas * F, cuantas = cielo.lunas.length, r = cuantas > 3 ? 19 / cuantas - 0.8 : cuantas > 2 ? 4.6 : cuantas > 1 ? 5.6 : 6.6;
    s.push(`<svg viewBox="0 0 ${an} ${al}" width="${an}" height="${al}" role="group" aria-label="${OC.limpia(mes.nombre)}">`);
    dias.forEach((d, i) => s.push(`<text x="${(i + 0.5) * C}" y="11" text-anchor="middle" class="dia">${OC.limpia(d.length > 6 ? `${d.slice(0, 5)}.` : d)}</text>`));
    for (let noche = mes.desde; noche < mes.hasta; noche++) {
      const k = primero + noche - mes.desde, x = (k % n) * C, y = T + Math.floor(k / n) * F, f = fiestas.filter(q => q.noche === noche), fiesta = f.some(q => q.grande);
      s.push(`<g class="noche${noche === hoy ? " hoy" : ""}${fiesta ? " fiesta" : ""}" data-noche="${noche}"${f.length ? ` data-hora="${f.find(q => q.grande)?.hora ?? f[0].hora}"` : ""}><rect x="${x + 1.5}" y="${y + 1.5}" width="${C - 3}" height="${F - 3}" class="caja"/><text x="${x + 7}" y="${y + 14}" class="num">${noche - mes.desde + 1}</text>`);
      if (f.length) s.push(`<circle cx="${x + C - 9}" cy="${y + 10}" r="${fiesta ? 3 : 1.8}" class="punto"/>`);
      cielo.lunas.forEach((l, i) => {
        const u = OC.luna(cielo, l, ciclo + noche / cielo.noches, 24), cx = x + C / 2 + (i - (cielo.lunas.length - 1) / 2) * (2 * r + 1.6), cy = y + F - 11;
        s.push(`<circle cx="${cx}" cy="${cy}" r="${r}" class="luna"/><path d="${OC.fase(cx, cy, r, u.llena, u.crece)}" class="luz"/>`);
      });
      s.push(`</g>`);
    }
    s.push(`</svg>`);
    return s.join("");
  };
})(globalThis.OC ??= {});
