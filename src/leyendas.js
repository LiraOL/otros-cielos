// Las leyendas. Ninguna sale del azar sin más: cada una explica algo que se ve en su cielo.
// cielo.js averigua los hechos (qué figuras no coinciden nunca, cuál no se pone…) y aquí
// está lo que la gente cuenta de ellos.
(function (OC) {
  "use strict";

  /* ---- Un nombre con sus artículos ---- */

  OC.nombrar = function nombrar(palabra, apellido) {
    const { nombre, fem, el, clase } = palabra, n = apellido ? `${nombre} ${apellido[fem ? 1 : 0]}` : nombre;
    const vivo = clase === "A" || clase === "P";
    return {
      nombre: n, fem, clase, vivo,
      el: `${el ? "el" : "la"} ${n}`, El: `${el ? "El" : "La"} ${n}`,
      al: el ? `al ${n}` : `a la ${n}`, Al: el ? `Al ${n}` : `A la ${n}`,
      del: el ? `del ${n}` : `de la ${n}`,
      obj: vivo ? (el ? `al ${n}` : `a la ${n}`) : `${el ? "el" : "la"} ${n}`,   // ver al Lobo, ver la Barca
      o: fem ? "a" : "o", lo: fem ? "la" : "lo", un: fem ? "una" : "uno", su: fem ? "la" : "el"
    };
  };
  const juntos = (c, o) => { const f = c.fem && o.fem; return { los: f ? "las" : "los", os: f ? "as" : "os", otro: o.fem ? "la otra" : "el otro" }; };

  /** Una lista como se dice: «a, b y c», y «e» delante de i. */
  OC.lista = function lista(cosas) {
    if (cosas.length < 2) return cosas[0] ?? "";
    const ultima = cosas[cosas.length - 1];
    return `${cosas.slice(0, -1).join(", ")} ${/^h?[ií](?![aeou])/i.test(ultima) ? "e" : "y"} ${ultima}`;
  };

  /* ---- Lo que se cuenta ---- */

  // [hecho, clases de la figura, clases de la otra, texto]. V = animal o persona; * = cualquiera.
  // c: la figura · o: la otra · k: el sitio y lo que haga falta para explicarlo.
  const L = OC.LEYENDAS = [
    // Nunca están en el cielo a la vez.
    ["nunca", "V", "V", (c, o, k, j = juntos(c, o)) => `${c.El} le debe dinero ${o.al}. Por eso se marcha siempre antes de que ${o.el} asome, y nadie ${j.los} ha visto nunca junt${j.os}.`],
    ["nunca", "V", "V", (c, o, k, j = juntos(c, o)) => `${c.El} y ${o.el} se pelearon por una tontería y siguen sin hablarse. Cuando sale ${c.un}, ${j.otro} ya se ha ido.`],
    ["nunca", "V", "V", (c, o) => `${c.El} lleva toda la vida buscando ${o.al}. Pregunta por todas partes y siempre le dicen lo mismo: acaba de irse.`],
    ["nunca", "V", "C", (c, o) => `${c.El} perdió ${o.el} y sale cada noche a buscar${o.lo}. No ${o.lo} va a encontrar: ${o.el} solo asoma cuando ${c.el} ya se ha ido a dormir.`],
    ["nunca", "V", "C", (c, o) => `${o.El} era ${c.del}, hasta que se ${o.lo} jugó y perdió. Ahora, en cuanto ${o.lo} ve venir, se marcha por el otro lado.`],
    ["nunca", "V", "L", (c, o) => `${c.Al} le han hablado mucho ${o.del}, pero no se lo cree. Cada vez que mira, ahí no hay nada.`],
    ["nunca", "V", "L", (c, o) => `${c.El} nació en ${o.el} y no puede volver. Cuando ${o.el} sale por un lado del cielo, ${c.el} ya se ha tenido que ir por el otro.`],
    ["nunca", "C", "C", (c, o, k, j = juntos(c, o)) => `Quien colgó ${c.el} en el cielo quiso colgar también ${o.el}, pero solo tenía un clavo. Por eso nunca están ${j.los} dos a la vez.`],
    ["nunca", "C", "C", (c, o, k, j = juntos(c, o)) => `Dicen que ${c.el} y ${o.el} son lo mismo visto por los dos lados. Nadie ha podido comparar${j.los}, porque nunca salen a la vez.`],
    ["nunca", "C", "L", (c, o) => `Tendría que estar en ${o.el}, pero alguien se ${c.lo} llevó a la otra punta del cielo. Cuando ${o.el} sale, ${c.el} ya está lejos.`],
    ["nunca", "C", "V", (c, o) => `${c.El} es ${o.del}, que no deja de buscar${c.lo}. Siempre llega tarde: cuando ${o.el} sale, ${c.el} ya se ha puesto.`],
    ["nunca", "L", "V", (c, o) => `En ${c.el} nadie ha visto nunca ${o.al}, y dicen que es un cuento para asustar a los niños. Lo mismo dice ${o.el} ${c.del}.`],
    ["nunca", "L", "L", (c, o) => `Entre ${c.el} y ${o.el} hay medio cielo de camino. Nadie lo ha hecho entero: cuando se llega a un sitio, el otro ya se ha puesto.`],
    ["nunca", "L", "C", (c, o) => `En ${c.el} todavía esperan que les devuelvan ${o.el}. ${o.El} sale cada noche a la hora en que allí ya no queda nadie despierto.`],

    // Una sale siempre detrás de la otra.
    ["sigue", "V", "V", (c, o) => `${c.El} va detrás ${o.del} desde la primera noche. Sale por el mismo sitio, un rato después, y no le ha ganado ni un paso.`],
    ["sigue", "V", "V", (c, o, k) => `${o.El} no sabe que ${c.el} va detrás. En ${k.sitio} se lo han gritado muchas veces, pero está lejos y no oye.`],
    ["sigue", "P", "A", (c, o) => `${c.El} saca a pasear ${o.al} todas las noches. ${o.El} va delante, así que es quien elige el camino.`],
    ["sigue", "A", "P", (c, o) => `${c.El} siguió ${o.al} un día hasta su casa y ya no hubo manera. Ahora van a todas partes así: ${o.el} delante y ${c.el} un rato después.`],
    ["sigue", "V", "C", (c, o) => `${c.Al} se le escapó ${o.el} cuesta arriba. ${o.fem ? "La" : "Lo"} sigue por todo el cielo, siempre con el mismo rato de retraso.`],
    ["sigue", "V", "L", (c, o) => `${c.El} va camino ${o.del}. Lleva andando desde que hay noches y sigue exactamente a la misma distancia.`],
    ["sigue", "C", "V", (c, o) => `${o.El} va tirando ${c.del} por todo el cielo. Primero asoma quien tira y, al rato, la carga.`],
    ["sigue", "C", "C", (c, o) => `Primero se hizo ${o.el} y después, con lo que sobró, ${c.el}. Todavía salen en ese orden.`],
    ["sigue", "L", "V", (c, o) => `${c.El} es lo que ${o.el} va dejando atrás. Si volviera la cabeza ${c.lo} vería, pero no la vuelve.`],
    ["sigue", "*", "*", (c, o, k) => `Primero sale ${o.el} y, cuando ya nadie se acuerda, ${c.el}. En ${k.sitio} se dice «eso viene como ${c.el}» de lo que tarda, pero llega.`],

    // No se pone nunca.
    ["siempre", "V", null, c => `${c.El} no se acuesta. Una vez se durmió y, al despertar, faltaba una estrella.`],
    ["siempre", "V", null, c => `${c.El} da vueltas al norte como quien ha perdido las llaves. Nadie ${c.lo} ha visto sentarse.`],
    ["siempre", "A", null, c => `${c.El} está atad${c.o} al norte con una cuerda corta. Da la vuelta entera cada noche y nunca llega a tocar el suelo.`],
    ["siempre", "V", null, c => `Los niños que no quieren dormir señalan ${c.obj}, que tampoco se acuesta. Les contestan que por eso tiene esa cara.`],
    ["siempre", "C", null, (c, o, k) => `Colgaron ${c.el} tan cerca del norte que no se ha puesto nunca. En ${k.sitio} dicen que es lo único que no se ha caído al menos una vez.`],
    ["siempre", "C", null, c => `${c.El} se queda fuera toda la noche, todas las noches, porque nadie se acuerda de guardar${c.lo}. Tampoco se ha estropeado.`],
    ["siempre", "L", null, c => `${c.El} no cierra. Está ahí a cualquier hora de cualquier noche, y por eso es donde quedan quienes no se ponen de acuerdo.`],
    ["siempre", "L", null, c => `Quien vive en ${c.el} no ha visto nunca un amanecer de cerca. Le han contado que hace ruido.`],
    ["siempre", "*", null, (c, o, k) => `${c.El} da la vuelta entera sin tocar el agua. A bordo se jura por ${c.el}, porque es lo que nunca falla.`, k => k.pueblo === "mar"],
    ["siempre", "*", null, c => `Quien se pierde de noche busca ${c.obj}, que está todo el año. No dice por dónde es, pero acompaña.`],

    // Apenas asoma por el sur.
    ["baja", "V", null, c => `${c.El} es tímid${c.o}. Asoma por el sur, ve que hay gente mirando y se vuelve a meter.`],
    ["baja", "V", null, c => `${c.El} anda agachad${c.o} por el borde del cielo. Unos dicen que acecha algo y otros que le duele la espalda.`],
    ["baja", "*", null, (c, o, k) => `Cuentan los viajeros que, más al sur, ${c.el} sube hasta lo alto del cielo. En ${k.sitio} nadie se lo cree.`],
    ["baja", "C", null, c => `Alguien dejó ${c.el} en el borde del cielo, para luego. Ahí sigue.`],
    ["baja", "L", null, c => `${c.El} queda tan cerca del suelo que todos los años alguien sale andando a ver si llega. Vuelven con hambre.`],
    ["baja", "*", null, c => `${c.El} sale tan baj${c.o} que casi siempre ${c.lo} tapa algo. Hay quien ha cumplido los sesenta sin ver${c.lo}.`],

    // Tiene la estrella del polo.
    ["polar", "*", null, (c, o, k) => `Lleva encima a ${k.estrella}, la estrella que no se mueve. Todo lo demás da vueltas alrededor ${c.del}, y se le ha subido un poco a la cabeza.`],
    ["polar", "*", null, (c, o, k) => `En ${c.el} está ${k.estrella}, el clavo del que cuelga el cielo. No es la que más brilla, pero es la única que se queda quieta, y por eso es a la que se pregunta.`],

    // Tiene la estrella más brillante.
    ["brilla", "A", null, (c, o, k) => `${k.estrella}, la que más brilla de todas, es el ojo ${c.del}. El otro lo tiene cerrado: se hace ${c.su} dormid${c.o}.`],
    ["brilla", "P", null, (c, o, k) => `${k.estrella}, la que más brilla de todas, es la lámpara ${c.del}. La enciende antes que nadie porque le da miedo la oscuridad, y lo sabe todo el mundo.`],
    ["brilla", "C", null, (c, o, k) => `${k.estrella} es la que más brilla de todas. Dicen que es ahí donde ${c.el} está más gastad${c.o}, de tanto que ${c.lo} han tocado.`],
    ["brilla", "L", null, (c, o, k) => `${k.estrella}, la que más brilla de todas, es una ventana encendida en ${c.el}. Quien vive ahí se acuesta tarde.`],

    // Tiene una estrella roja.
    ["roja", "A", null, (c, o, k) => `La estrella roja es ${k.estrella}, una brasa que ${c.el} robó del primer fuego. La lleva en la boca, y por eso nunca se le ha oído.`],
    ["roja", "A", null, (c, o, k) => `${k.estrella} es el ojo rojo ${c.del}. Unos dicen que es de rabia y otros que es el polen.`],
    ["roja", "P", null, (c, o, k) => `Se ${c.lo} reconoce por ${k.estrella}, la brasa de su pipa. Mientras siga encendida, no hay prisa.`],
    ["roja", "P", null, (c, o, k) => `${k.estrella}, la roja, es la herida ${c.del}. Se la hizo pelando fruta, pero cuenta otra cosa.`],
    ["roja", "C", null, (c, o, k) => `${k.estrella} es roja porque ${c.el} acaba de salir de la fragua. Todavía no se ha atrevido nadie a coger${c.lo}.`],
    ["roja", "L", null, (c, o, k) => `${k.estrella}, la roja, es la hoguera que alguien dejó encendida en ${c.el}. Se discute mucho sobre quién fue.`],

    // Está metida en la franja blanca.
    ["franja", "V", null, (c, o, k) => `${c.El} se metió en ${k.franja.el} detrás de algo que brillaba. Allí brilla todo, así que sigue buscando.`],
    ["franja", "C", null, (c, o, k) => `A alguien se le cayó ${c.el} cruzando ${k.franja.el}, y todavía no ha tocado el fondo.`],
    ["franja", "L", null, (c, o, k) => `${c.El} está a medio camino ${k.franja.del}. Es donde para a descansar quien va al otro lado.`],
    ["franja", "*", null, (c, o, k) => `Entre tanta estrella pequeña cuesta encontrar ${c.obj}. En ${k.sitio} sirve para saber quién tiene buena vista y quién presume.`],

    // Pasa justo por encima.
    ["cenit", "*", null, (c, o, k) => `En su temporada, ${c.el} pasa justo por encima de ${k.sitio}. Mientras está ahí arriba no se puede mentir, así que la gente procura no hablar.`],
    ["cenit", "*", null, c => `Para ver bien ${c.obj} hay que tumbarse en el suelo. Es ${c.su} favorit${c.o} de quien no tiene prisa.`],
    ["cenit", "V", null, (c, o, k) => `Nadie sube más alto que ${c.el}, y nadie ve mejor lo que pasa abajo. Cuando algo se pierde en ${k.sitio} se le pregunta. Contestar, no contesta.`],
    ["cenit", "C", null, c => `Quien nace con ${c.el} justo encima no se pierde nunca. Eso cuentan, al menos, quienes han nacido así.`],

    // Solo tiene estrellas débiles.
    ["debil", "*", null, c => `Para ver ${c.obj} hay que mirar un poco al lado. Si se ${c.lo} mira de frente, se esconde.`],
    ["debil", "V", null, c => `Las noches de luna, ${c.el} se queda en casa. Las demás sale, pero sin hacer ruido.`, k => k.lunas > 0],
    ["debil", "*", null, c => `Casi nadie ha visto ${c.obj}. Quien ${c.lo} encuentra una vez ya no puede dejar de ver${c.lo}.`],

    // No tiene a nadie cerca.
    ["sola", "V", null, c => `Nadie quiso ponerse cerca ${c.del}. Ronca.`],
    ["sola", "C", null, c => `${c.El} está apartad${c.o} porque nadie se acuerda de para qué servía, y a estas alturas da apuro preguntar.`],
    ["sola", "L", null, c => `Alrededor ${c.del} no hay casi nada. Quien ${c.lo} puso ahí lo hizo por el silencio.`],

    // Son vecinas.
    ["vecina", "V", "V", (c, o) => `${c.El} y ${o.el} duermen con la misma manta y se pasan la noche tirando cada cual de su lado.`],
    ["vecina", "V", "C", (c, o) => `${c.El} cuida ${o.el} mientras vuelve su dueño. Se lo pidieron solo para un momento.`],
    ["vecina", "V", "L", (c, o) => `${c.El} vive al lado ${o.del} y no ha entrado nunca. Dice que mañana.`],
    ["vecina", "C", "C", (c, o, k, j = juntos(c, o)) => `${c.El} y ${o.el} se hicieron para usarse junt${j.os}. Se ha olvidado para qué, y por separado no sirven.`],
    ["vecina", "C", "V", (c, o) => `${o.El} dice que ${c.el} es suy${c.o}. No lo es, pero nadie quiere discutir con ${o.el}.`],
    ["vecina", "C", "L", (c, o) => `Quien salió ${o.del} con prisa se dejó ${c.el} en la puerta.`],
    ["vecina", "L", "V", (c, o) => `${o.El} llegó ${c.al} de paso. De eso hace ya unos cuantos miles de años.`],
    ["vecina", "*", "*", (c, o, k) => `Para encontrar ${c.obj} se busca primero ${o.obj} y, con el brazo estirado, se ${k.punos === 1 ? "cuenta un puño" : `cuentan ${["", "", "dos", "tres", "cuatro"][k.punos]} puños`} desde allí.`, k => k.punos >= 1 && k.punos <= 4],

    // Para las demás: cuándo se ven.
    ["estacion", "*", null, (c, o, k) => `Cuando ${c.el} está en lo más alto a medianoche, ${k.estacion.punto}. En ${k.sitio} no hace falta otro calendario.`],
    ["estacion", "V", null, (c, o, k) => `${c.El} viene en ${k.estacion.nombre} y se va sin despedirse.`],
    ["estacion", "C", null, (c, o, k) => `${c.El} se guarda todo el año y se saca en ${k.estacion.nombre}, para que no se gaste.`],
    ["estacion", "L", null, (c, o, k) => `Dicen que a mitad ${k.estacion.del} se puede llegar andando ${c.al}. El resto del año está cerrado.`]
  ];

  /** Las leyendas que valen para un hecho y estas figuras. */
  OC.leyendasPara = (hecho, c, o, k) => L.filter(([h, cc, co, , si]) => h === hecho && deClase(cc, c) && (co ? o && deClase(co, o) : true) && (!si || si(k)));
  const deClase = (clase, x) => clase === "*" || clase === x.clase || (clase === "V" && x.vivo);

  /* ---- El hecho, sin adornos ---- */

  const grados = x => `${Math.round(x)}°`;
  const rato = h => {
    const m = Math.round(h * 4) * 15;
    if (m <= 45) return `${m} minutos`;
    const horas = Math.floor(m / 60), n = ["", "una hora", "dos horas", "tres horas", "cuatro horas"][horas];
    return m % 60 ? `${n} y ${{ 15: "cuarto", 30: "media", 45: "tres cuartos" }[m % 60]}` : n;
  };
  OC.EXPLICA = {
    nunca: (c, o) => `En este cielo, ${c.el} y ${o.el} nunca se ven a la vez.`,
    sigue: (c, o, k) => `${c.El} sale unos ${rato(k.horas)} después que ${o.el}.`.replace("unos una", "una").replace("unos dos", "unas dos").replace("unos tres", "unas tres"),
    siempre: c => `${c.El} gira alrededor del polo sin llegar a ponerse.`,
    baja: (c, o, k) => `En lo más alto, solo sube a ${grados(k.altura)} sobre el horizonte.`,
    polar: (c, o, k) => `${k.estrella} está a menos de un grado del polo, el punto que no se mueve.`,
    brilla: (c, o, k) => `${k.estrella} es la estrella más brillante de este cielo.`,
    roja: (c, o, k) => `${k.estrella} se ve roja a simple vista.`,
    franja: (c, o, k) => `Está dentro de la franja blanca, ${k.franja.el}.`,
    cenit: (c, o, k) => `Culmina a ${grados(k.altura)} de altura, casi en la vertical.`,
    debil: () => `No tiene ninguna estrella brillante.`,
    sola: (c, o, k) => `La figura más cercana está a ${grados(k.distancia)}.`,
    vecina: (c, o, k) => `Entre las dos hay ${grados(k.distancia)}. Un puño con el brazo estirado mide unos diez.`,
    estacion: (c, o, k) => `Culmina a medianoche en ${k.estacion.nombre}.`
  };

  /* ---- La gente ---- */

  const ESTACIONES = [["la", "primavera"], ["el", "verano"], ["el", "otoño"], ["el", "invierno"]];
  /** Estación de una noche del año (0 a 1). */
  OC.estacion = año => {
    const x = ((año % 1) + 1) % 1 * 4, i = Math.floor(x), [art, nombre] = ESTACIONES[i], parte = x - i;
    return {
      i, nombre, del: art === "el" ? `del ${nombre}` : `de la ${nombre}`,
      punto: parte < 1 / 3 ? `empieza ${art} ${nombre}` : parte > 2 / 3 ? `se acaba ${art} ${nombre}` : `es plen${art === "el" ? "o" : "a"} ${nombre}`
    };
  };

  // Quién pone los nombres, cómo llama a la franja blanca y qué hace en cada estación.
  OC.GENTES = {
    mar: {
      gente: "gente de mar",
      franja: [["la", "Estela", "La dejó el primer barco que salió de aquí. No ha vuelto, pero todavía se ve por dónde iba."],
        ["la", "Sal", "Es la sal que quedó cuando se secó el primer mar."]],
      avisos: [["se calafatean las barcas", "vuelven los charranes"], ["entran las sardinas", "se duerme en la playa"],
        ["se recogen las redes buenas", "empiezan los temporales"], ["nadie sale a la mar sin avisar", "se remiendan las velas junto al fuego"]]
    },
    montaña: {
      gente: "gente de montaña",
      franja: [["la", "Ventisca", "Es la nieve que el viento arranca de una cumbre tan alta que nadie la ha visto."],
        ["el", "Rebaño", "Son las ovejas de un pastor que las contaba en voz alta y perdió la cuenta."]],
      avisos: [["se sube el ganado a los pastos altos", "bajan crecidos los arroyos"], ["se siega el heno", "se abren los pasos"],
        ["se baja el ganado", "huele a leña en todas las casas"], ["se cierran los pasos", "se cuentan los quesos que quedan"]]
    },
    desierto: {
      gente: "gente del desierto",
      franja: [["la", "Polvareda", "La levantó una caravana al pasar. Cuando se pose, dicen, sabremos adónde iba."],
        ["el", "Río Seco", "Es un río al que le quitaron el agua y le dejaron las piedras."]],
      avisos: [["florece la arena durante tres días", "salen las caravanas"], ["se viaja solo de noche", "se tapan los pozos con piedras"],
        ["vuelven las caravanas", "se cogen los dátiles"], ["cae la única lluvia del año", "amanece con escarcha en los cántaros"]]
    },
    bosque: {
      gente: "gente del bosque",
      franja: [["el", "Humo", "Sale de una chimenea que no se ve. Alguien cena tarde."],
        ["la", "Telaraña", "Nadie la limpia, porque nadie quiere saber de quién es."]],
      avisos: [["sube la savia", "se ven los primeros osos, flacos"], ["se saca la miel", "maduran los arándanos"],
        ["berrean los ciervos", "se sale a por setas"], ["se corta la leña", "se oye a los lobos desde las casas"]]
    },
    hielo: {
      gente: "gente del hielo",
      franja: [["el", "Aliento", "Es el aliento de alguien muy grande que duerme en el norte."],
        ["la", "Grieta", "Es una grieta en el hielo de arriba. Se ve la luz que hay al otro lado."]],
      avisos: [["se rompe el hielo del puerto", "vuelven las focas a la orilla"], ["anidan las aves en los acantilados", "la noche dura lo que una cena"],
        ["se ahúma el pescado", "pasan los renos hacia el sur"], ["se camina sobre el mar", "nadie sale sin cuerda"]]
    },
    llano: {
      gente: "gente de campo",
      franja: [["la", "Harina", "A alguien se le rompió el saco camino del molino y no se dio cuenta hasta llegar."],
        ["la", "Paja", "La levanta el viento de una era que nadie ha encontrado."]],
      avisos: [["se siembra la cebada", "vuelven las cigüeñas"], ["se siega el trigo", "se riega de noche"],
        ["se hace la vendimia", "se ara"], ["se hace la matanza", "la niebla no levanta en días"]]
    }
  };
})(globalThis.OC ??= {});
