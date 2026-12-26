// El libro de un mundo. Quien lo escribe hereda un abrigo con una constelación cosida en el
// forro que en su pueblo nadie reconoce, y sale a preguntar.
//
// El argumento es siempre el mismo; el viaje, no. La ruta, los días, las lunas, los eclipses y
// lo que cada gente ve en esas estrellas se calculan: si el libro dice que una noche la luna se
// puso roja, en la página, esa noche de ese año, se pone roja.
(function (OC) {
  "use strict";
  const A = OC.astro, { G, TAU } = A;

  /* ---- Decir números ---- */

  const UNO = ["cero", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiún", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
  const DIEZ = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
  const letra = OC.enLetra = (n, fem) => {
    const s = n < 30 ? UNO[n] : n < 100 ? DIEZ[Math.floor(n / 10)] + (n % 10 ? ` y ${UNO[n % 10]}` : "") : String(n);
    return fem ? s.replace(/veintiún$/, "veintiuna").replace(/\bun$/, "una") : s;
  };
  const dias = n => `${letra(n)} ${n === 1 ? "día" : "días"}`;
  const Mayus = s => s[0].toUpperCase() + s.slice(1);
  /** Una medida del cielo hecha con la mano. */
  const conLaMano = g => {
    const dedos = Math.round(g / 2);
    return g > 24 ? `${letra(Math.round(g / 10))} puños` : g > 14 ? "un puño y medio" : g > 8.5 ? "un puño" : dedos <= 1 ? "un dedo" : `${letra(dedos)} dedos`;
  };

  /* ---- De camino ---- */

  const TRAMO = {
    mar: [
      k => `De ${k.de} a ${k.a} se va en barco. Fueron ${k.dias}, y el patrón no habló más que una mañana, para decir «agua» y señalar por dónde entraba.`,
      k => `Embarqué en ${k.de} con un cargamento de cebollas. En ${k.dias} aprendí a dormir de pie y a no hablar de cebollas.`,
      k => `El barco de ${k.a} sale cuando se llena. Se llenó con una boda entera, que iba a casarse al otro lado. Tardamos ${k.dias} y llegaron casados quienes tenían que casarse y dos personas más.`,
      k => `En el mar no hay caminos, pero hay quien los ve. La piloto del barco a ${k.a} se guiaba por una estrella distinta a cada hora. Fueron ${k.dias} y no se perdió. Yo no entendí cómo hasta mucho después.`,
      k => `Crucé a ${k.a} en la barca del correo, que llevaba tres cartas y una silla. En ${k.dias} de mar dio tiempo a sentarse por turnos.`,
      k => `Hasta ${k.a} hay ${k.dias} de barco si sopla el viento, y el doble si no. Sopló. Lo digo porque de las cosas que salen bien no se acuerda nadie.`,
      k => `Fueron ${k.dias} de barco hasta ${k.a}. Una noche se paró el viento y el agua se quedó tan quieta que había estrellas arriba y abajo. Nadie se atrevió a escupir.`],
    montaña: [
      k => `El camino a ${k.a} dura ${k.dias}: la mitad sube y la otra mitad baja. Me dijeron que a la vuelta es al revés, y que tampoco consuela.`,
      k => `Para llegar a ${k.a} hay que cruzar la sierra. Son ${k.dias} si no nieva. Nevó, pero poco, como por compromiso.`,
      k => `De ${k.de} a ${k.a} todo son cuestas. En cada curva hay un montón de piedras y la costumbre es añadir una. Yo quité otra, para compensar, y me estuve arrepintiendo ${k.dias}.`,
      k => `De ${k.de} a ${k.a} se va por arriba, durmiendo en refugios. Dos no tenían puerta, porque alguien la había quemado para calentarse. Lo entendí y me enfadé, por ese orden y luego por el otro. Fueron ${k.dias}.`,
      k => `Tardé ${k.dias} en llegar a ${k.a}. A mitad de camino hay un sitio donde el eco responde dos veces, y la segunda con otra voz.`],
    desierto: [
      k => `Entre ${k.de} y ${k.a} hay ${k.dias} de arena. Se anda de noche y se duerme de día, debajo de un toldo que cada cual sujeta con un pie.`,
      k => `Fui a ${k.a} con una caravana que llevaba sal a donde no la hay. En ${k.dias}, quien iba en cabeza no miró el suelo ni una vez. Miraba arriba.`,
      k => `Al segundo día de arena se me acabaron las ganas de hablar, y luego volvieron, pero ya no las necesitaba. Tras ${k.dias} apareció ${k.a}, que al principio tomé por una mancha en el ojo.`,
      k => `En ${k.de} me vendieron agua para ${k.dias} y un consejo: que no me fiara de los pozos con nombre bonito. Hasta ${k.a} solo encontré uno y se llamaba Sapo. El agua era buenísima.`],
    bosque: [
      k => `El bosque se cruza en ${k.dias}. El cielo se ve solo en los claros, y en los claros siempre hay alguien que ha tenido la misma idea.`,
      k => `Anduve ${k.dias} entre árboles hasta ${k.a}. Quien vive allí los reconoce uno por uno. Para mí eran siempre el mismo, que me adelantaba cuando no miraba.`,
      k => `Hasta ${k.a} son ${k.dias} de bosque. Me perdí dos veces. La segunda encontré la cinta que había atado la primera, y me alegré como si fuera de otra persona.`,
      k => `El camino a ${k.a} lo han hecho los ciervos y la gente se limita a seguirlo. Por eso dura ${k.dias}, da tantas vueltas y pasa por tantos sitios donde se come bien.`],
    llano: [
      k => `De ${k.de} a ${k.a} el camino va recto. Se tarda ${k.dias} y ${k.a} se ve desde el principio. Es lo peor que tiene.`,
      k => `Fueron ${k.dias} de llano. El viento venía de cara y, cuando me di la vuelta para descansar, también.`,
      k => `Me llevó a ${k.a} un carro de paja. Tardamos ${k.dias} porque el buey paraba a pensar.`,
      k => `Hasta ${k.a} hay ${k.dias}, con trigo a un lado y trigo al otro. Al hacerse de noche, el cielo empezaba a la altura de los tobillos.`,
      k => `A ${k.a} se llega preguntando. Me dijeron «ahí mismo» cinco personas distintas, a lo largo de ${k.dias}.`],
    hielo: [
      k => `A ${k.a} se va en trineo. Son ${k.dias}, detrás de nueve perros que no se llevaban bien entre ellos y conmigo tampoco.`,
      k => `Anduve ${k.dias} sobre una cosa blanca que unos llamaban tierra y otros, mar. La diferencia se nota cuando cruje.`,
      k => `En el hielo no hay camino. Hay un palo clavado cada mil pasos y, entre palo y palo, fe. Hasta ${k.a} conté palos durante ${k.dias}.`],
    // Cuando ya se ha dicho todo lo de un paisaje.
    otra: [
      k => `De ${k.de} a ${k.a}, ${k.dias}. No pasó nada, y lo apunto porque es raro.`,
      k => `Hice el camino a ${k.a} con una viuda que iba a conocer a su nieto. En ${k.dias} me lo describió entero, y no lo había visto nunca.`,
      k => `Tardé ${k.dias} en llegar a ${k.a}. Me puse mal una bota el primero y no me di cuenta hasta el último.`,
      k => `Hasta ${k.a} fueron ${k.dias}. Todas las noches contaba las estrellas del forro antes de dormir, como quien cuenta el dinero.`,
      k => `El camino a ${k.a} me lo hizo corto un afilador que silbaba. Al separarnos, después de ${k.dias}, seguí oyéndolo un rato largo.`,
      k => `A ${k.a} fui sin hablar con nadie. En ${k.dias} se me olvidó cómo sonaba mi voz y, al pedir agua, me asusté.`,
      k => `De ${k.de} a ${k.a} llovió ${k.dias}. No vi una estrella en todo el camino, y las eché de menos como a gente.`,
      k => `Para ir a ${k.a} seguí a una fila de burros que se sabía el camino. ${Mayus(k.dias)} después llegamos todos, y a mí también me dieron paja.`,
      k => `Fueron ${k.dias} hasta ${k.a}. A la mitad me di cuenta de que llevaba un rato cantando una canción de mi abuela, y de que no me sabía el final.`,
      k => `Entre ${k.de} y ${k.a} gasté ${k.dias} y un par de botas.`]
  };

  const PASO = [
    p => `Pasé por ${p}, que tiene dos calles y las dos se llaman igual.`,
    p => `En ${p} me vendieron un mapa de ${p}. Estaba mal, pero muy bien dibujado.`,
    p => `En ${p} me preguntaron si venía por lo del pozo. Dije que no y se quedaron más tranquilos. Nunca supe qué era lo del pozo.`,
    p => `En ${p} me dieron de cenar sin preguntar nada y de desayunar preguntándolo todo.`,
    p => `Dormí en ${p}, donde el gallo canta tarde y todo el mundo llega tarde por su culpa.`,
    p => `En ${p} se celebraba algo. Brindé tres veces antes de enterarme de que era un entierro.`,
    p => `${p} es el sitio más bonito de todo el viaje. No digo por qué, porque me lo pidieron.`,
    p => `En ${p} solo quedaba una cama y la compartí con alguien que hablaba en sueños. Me enteré de más cosas que en un mes de camino.`,
    p => `De ${p} recuerdo la sopa.`,
    p => `En ${p} me remendaron las botas y no quisieron cobrar. Dejé las monedas debajo del plato y salí corriendo.`,
    p => `Nadie en ${p} supo decirme por qué se llama así. Se lo preguntan desde hace generaciones, y así pasan las tardes.`,
    p => `En ${p}, una criatura de cuatro años me acompañó hasta la última casa y me dijo adiós con mucha solemnidad. Cuando volví la cabeza se lo estaba diciendo a una cabra.`,
    p => `En ${p} hay un puente y no hay río. Lo hicieron por si acaso.`,
    p => `En ${p} había dos personas jugando sin tablero ni piezas. Una de las dos iba ganando.`,
    p => `La posada de ${p} se llama La Penúltima. Enfrente hay otra que se llama La Última, y está cerrada.`,
    p => `En ${p} me confundieron con alguien a quien esperaban. Era una cena estupenda y no los saqué del error hasta el postre.`,
    p => `En ${p} pregunté el camino y me lo cantaron. Tiene once estrofas y en la séptima hay que girar a la izquierda.`,
    p => `Quise dormir en ${p}, pero hacía una noche tan clara que seguí andando.`,
    p => `En ${p} hay un reloj parado al que quieren mucho. Me pidieron que no dijera la hora en voz alta.`,
    p => `Me crucé con el cartero de ${p}. Llevaba una sola carta, y era suya.`,
    p => `En ${p} me sirvieron un plato que no reconocí. Pregunté qué era y se pusieron a discutirlo.`,
    p => `En ${p} no había nadie. Quedaban pucheros en la lumbre y sillas todavía calientes. Dejé las gracias por escrito.`,
    p => `En ${p} todo el mundo es primo. A la segunda noche yo también lo era.`,
    p => `En ${p} me cortaron el pelo con las tijeras de las ovejas. Quedó mejor de lo que esperaba nadie.`,
    p => `A la entrada de ${p} hay un cartel que dice cuánto falta para llegar a ${p}.`,
    p => `En ${p} me contaron un chiste larguísimo. Lo entendí tres días después, en mitad de una cuesta.`,
    p => `De ${p} salí con un queso y una deuda, y no sé decir en qué orden.`,
    p => `En ${p} había una boda, faltaba un testigo y firmé. Ojalá sigan bien.`,
    p => `Los perros de ${p} me acompañaron hasta donde acaba su camino. Se sentaron en fila y ahí se quedaron.`,
    p => `En ${p} tienen una campana sin badajo. Cuando hay que avisar de algo, alguien sube y grita «tolón».`
  ];

  const LLEGADA = {
    mar: [s => `${s} se huele antes de verse. Luego se oye y al final, cuando ya parece conocido, aparece.`, s => `En ${s} las casas miran al agua y dan la espalda a quien llega por tierra. Hay que llamar por detrás.`,
      s => `${s} tiene más barcas que gente. A las que no usa nadie les cambian el nombre cada año, para que no se aburran.`, s => `En ${s} la marea entra por la calle mayor, saluda y se vuelve a ir.`],
    montaña: [s => `${s} está tan en cuesta que la gente de arriba conoce a la de abajo por los tejados.`, s => `Llegué a ${s} con unas piernas que no parecían mías. Me sentaron junto al fuego y no me hicieron hablar.`,
      s => `En ${s} las casas son de piedra, los tejados son de piedra y los bancos son de piedra. El pan no, pero por poco.`, s => `En ${s} se grita de una ladera a otra. Las conversaciones privadas se tienen en voz baja, que allí es la normal.`],
    desierto: [s => `${s} son cuarenta casas alrededor de un pozo. Todo lo demás está lejos.`, s => `En ${s} las puertas son muy bajas, para que el calor tenga que agacharse.`,
      s => `En ${s} se entra de noche, porque de día no hay nadie despierto para abrir.`, s => `Las calles de ${s} se barren cada mañana, y cada tarde vuelven a estar como estaban. Nadie lo considera una derrota.`],
    bosque: [s => `${s} no tiene plaza. Tiene un claro, y los días de mercado los árboles de alrededor parecen gente esperando.`, s => `En ${s} no se sabe dónde acaban las casas y empieza el bosque. Algunas mesas tienen raíces.`,
      s => `De ${s} se ve primero humo. Luego, más humo. Al final hay una puerta.`, s => `En ${s} se habla bajo, como en casa de alguien que duerme.`],
    hielo: [s => `En ${s} las casas están medio enterradas y se entra por arriba. A quien llega se lo saluda por los pies.`, s => `${s} huele a pescado, a grasa y a lana mojada. A los dos días ya no huele a nada, y ahí es cuando hay que preocuparse.`,
      s => `En ${s} hay una sola estufa grande, y el pueblo está construido alrededor por orden de frío.`],
    llano: [s => `En mitad de tanto sitio vacío está ${s}, todo junto, como si tuviera frío.`, s => `${s} tiene una torre que no sirve para nada. La hicieron para poder decir «desde la torre».`,
      s => `En ${s} nadie cierra las puertas, y con el viento que hace se nota.`, s => `A la entrada de ${s} hay un banco donde se sientan a ver llegar a la gente. Llevaban dos días viéndome llegar y ya habían hecho apuestas.`]
  };

  // Quién recibe, y qué me mete en el bolsillo al irme.
  const GENTE = {
    mar: { quien: ["Me hospedó una mujer que remendaba redes con la aguja entre los dientes.", "Me hospedó quien cuidaba el faro, que llevaba once años sin bajar.", "Pregunté a una niña que vendía cangrejos y no aceptaba rebajas.", "Me hospedó un patrón que se había quedado sin barco y lo contaba como si se hubiera quedado sin sombrero.", "Me hospedó la que toca la campana cuando hay niebla. Las noches claras no sabía qué hacer con las manos."],
      regalo: ["un anzuelo sin punta", "una caracola tapada con cera"], porque: ["Para que no pesques nada sin querer.", "No la destapes. Dentro está el ruido de aquí."] },
    montaña: { quien: ["Me hospedó un pastor que a las cabras les hablaba y a las personas les silbaba.", "Me hospedó la dueña del único horno, así que por su casa pasaba todo el mundo.", "Me hospedó un viejo que había subido a todas las cumbres menos a una, y no quiso decirme a cuál.", "Me hospedó la maestra. Tenía cuatro alumnos y dos eran el mismo, según ella.", "Me hospedó la mujer que cuida el paso. Lo abre, lo cierra y apunta quién no ha vuelto."],
      regalo: ["una esquila sin badajo", "una piedra de lo alto"], porque: ["Para que sepas que la llevas y no lo sepa nadie más.", "Pesa poco. Las de arriba pesan menos."] },
    desierto: { quien: ["Me hospedó quien guarda la llave del pozo, que duerme con ella y sueña con agua.", "Me hospedó una mujer que cada mañana leía las dunas como quien lee una carta.", "Me hospedó un vendedor de sombra. Alquilaba toldos por horas y, por la noche, los regalaba.", "Me hospedó una camellera que no había visto llover dos días seguidos y no se lo creía.", "Me hospedaron dos hermanas que no estaban de acuerdo en nada y se terminaban las frases la una a la otra."],
      regalo: ["un hueso de dátil", "un nudo de esparto"], porque: ["Plántalo donde te quedes. Y si no te quedas en ningún sitio, no lo plantes.", "Se deshace solo cuando va a llover. No se ha deshecho nunca."] },
    bosque: { quien: ["Me hospedó una carbonera, con las manos negras y la casa blanquísima.", "Me hospedó un leñador que pedía perdón antes de empezar.", "Me hospedó la que recoge la miel, que hablaba muy bajo, por costumbre.", "Me hospedó un hombre que tallaba cucharas y las regalaba a quien le caía bien. A mí me la quiso vender.", "Me hospedó una partera que conocía a todo el pueblo por los pies."],
      regalo: ["una cuchara de madera", "una bellota"], porque: ["Se come en cualquier sitio, pero no con cualquier cosa.", "Es un bosque. Le falta tiempo."] },
    hielo: { quien: ["Me hospedó una cazadora de focas que se aburría mucho hablando de focas.", "Me hospedó quien ahúma el pescado. Se lo olía llegar desde dos casas antes.", "Me hospedó una mujer que contaba el tiempo en mantas: hacía tres mantas que no venía nadie.", "Me hospedó quien cuida el fuego del pueblo, que no podía alejarse más de veinte pasos y sabía mucho de esos veinte pasos."],
      regalo: ["un botón de hueso", "un trozo de cuerda con tres nudos"], porque: ["Al abrigo le sobra un ojal.", "Dos sirven para algo. El otro es para acordarse."] },
    llano: { quien: ["Me hospedó un molinero que ya no oía el molino, ni casi nada más.", "Me hospedó una segadora que medía las distancias en canciones. Al pueblo de al lado hay seis.", "Me hospedó la que guarda las semillas, en un mueble con un cajón para cada año.", "Me hospedó un hombre que alquilaba sitio en el pajar y cobraba un cuento por noche. El primero lo ponía él."],
      regalo: ["un puñado de trigo", "una herradura muy pequeña"], porque: ["Nunca se sabe dónde va a hacer falta un campo.", "Es de un burro. Era muy buen burro."] }
  };

  /* ---- Lo que cambia arriba ---- */

  const POLO = {
    sube: [k => `El polo había subido ${k.mano} desde ${k.antes}. Cuanto más al norte se va, más alto está el clavo y menos estrellas tocan el suelo.`, k => `Medí el polo con la mano: ${k.mano} más arriba que en ${k.antes}. Es la única cuenta que me salió bien en todo el viaje.`, k => `Arriba, el centro del cielo estaba ${k.mano} más alto que en ${k.antes}. Se nota en el cuello.`],
    baja: [k => `El polo había bajado ${k.mano} desde ${k.antes}. Por el sur salían estrellas que yo no había visto nunca, y nadie les hacía caso.`, k => `Medí el polo con la mano: ${k.mano} más abajo que en ${k.antes}. El cielo se vuelca hacia un lado cuando se anda hacia el sur, y es lo único que delata que se está andando.`, k => `El centro del cielo estaba ${k.mano} más bajo que en ${k.antes}. Lo demás había venido conmigo.`],
    igual: [k => `El polo seguía a la misma altura que en ${k.antes}. Se puede ir muy lejos hacia un lado sin que el cielo se entere.`, k => `Medí el polo y no se había movido desde ${k.antes}. Andar hacia el este o el oeste es como no andar, visto desde arriba.`]
  };
  const FRANJA = [k => `La franja blanca es ${k.suya}. ${k.porque} En ${k.casa} es ${k.nuestra}, y no hay más que hablar.`, k => `A la franja blanca la llaman ${k.suya}. ${k.porque} Iba a decir que no, que es ${k.nuestra}, pero estaba comiendo su pan.`, k => `Aquí ${k.nuestra} es ${k.suya}. ${k.porque}`];
  const PERDIDA = [k => `Busqué ${k.f.obj} y no ${k.f.lo} encontré. Aquí ya no sale. En ${k.casa} estaría asomando por el sur como si nada.`, k => `${k.f.El}, que en ${k.casa} conoce todo el mundo, desde aquí no se ve. Pregunté y me miraron con pena.`];
  const FIJA = [k => `${k.f.El}, que en ${k.casa} se pone todas las noches, aquí no se pone nunca. Me quedé hasta el alba para verlo, y ${k.f.el} también.`, k => `En ${k.casa}, ${k.f.el} se va a dormir. Aquí da la vuelta entera sin tocar el suelo. Me dio la impresión de haber entrado en su casa.`];
  const NUEVA = [k => `Baja, hacia el sur, había una estrella blanca que no conocía. Se llama ${k.e}. En ${k.casa} no ha salido nunca. Llevaba ahí toda la vida, brillando para otra gente.`, k => `La primera noche vi una estrella que en ${k.casa} no existe. La llaman ${k.e} y brilla mucho. Me dio un poco de vergüenza no haberla echado de menos.`];

  const CUENTA = [k => `Me enseñó ${k.f.obj}. ${k.t}`, k => `—¿Ves ${k.f.obj}? —me dijo—. ${k.t}`, k => `De todas las historias, la que más me gustó fue la ${k.f.del}. ${k.t}`, k => `Lo primero que se aprende en ${k.sitio} es esto. ${k.t}`, k => `Me habló ${k.f.del} mientras se hacía la cena. ${k.t}`, k => `Salimos a la puerta y señaló ${k.f.obj}. ${k.t}`, k => `Esto me lo contó dos veces, porque la primera me distraje. ${k.t}`, k => `Apunto tal cual lo que me contó ${k.f.del}. ${k.t}`,
    k => `Le pregunté por ${k.f.el} y dejó lo que tenía en las manos. ${k.t}`, k => `Cuando salió ${k.f.el}, se calló todo el mundo menos una persona. ${k.t}`, k => `Lo ${k.f.del} me lo contaron entre dos, quitándose la palabra. ${k.t}`,
    k => `Hay una canción sobre ${k.f.el}, pero tiene catorce estrofas. En corto es así. ${k.t}`, k => `Para hablarme ${k.f.del} bajó la voz, como si pudiera oírse desde arriba. ${k.t}`, k => `Yo no había preguntado por ${k.f.el}, pero era tarde y quedaba vino. ${k.t}`,
    k => `Con el dedo mojado en caldo me dibujó ${k.f.obj} en la mesa. ${k.t}`];
  const COMPRUEBA = {
    nunca: k => `Me pasé una noche en vela para comprobarlo. Es verdad: no coinciden.`, sigue: k => `${k.explica} Lo comprobé dos noches seguidas.`, siempre: k => `Me levanté tres veces a mirar. Seguía ahí.`,
    baja: k => `Me subí a un tejado para ver${k.f.lo} mejor y me bajé sin haber${k.f.lo} visto mejor.`, debil: k => `Tardé un rato en encontrar${k.f.lo}, y desde entonces no he podido dejar de ver${k.f.lo}.`,
    cenit: k => `Se me cayó el sombrero al mirar.`, vecina: k => `Desde esa noche, cuando veo ${k.f.el} busco enseguida ${k.o}.`, roja: k => `Yo también la vi roja, pero no quise opinar.`
  };

  /* ---- El forro ---- */

  const ANTES = [
    k => [`Le enseñé el forro. Comparó los ${k.n} nudos con sus ${k.suyas} constelaciones, una por una, sin prisa y sin suerte.`, `—El hilo es bueno —dijo al final, por decir algo.`],
    k => [`Extendí el abrigo en el suelo. Lo miró de pie, lo miró de rodillas y torció la cabeza hacia los dos lados.`, `—Será de una ciudad —dijo. En ${k.sitio} se dice eso de las cosas que no se entienden.`],
    k => [`—Eso no es del cielo —me dijo cuando vio el forro—. O no es de este.`, `Preferí quedarme con lo segundo.`]
  ];
  const DESPUES = [
    k => [`—Esas las conocemos —dijo cuando vio el forro—. ${k.C} son ${k.f.del}. Las demás no son de nadie: pasaban por ahí.`],
    k => [`Miró el forro y luego miró al cielo, que es el orden correcto.`, `—Aquí hay ${k.c} ${k.f.del} —dijo—. Quien cosió esto se equivocó de líneas.`, `O nos equivocamos los demás, pensé. Pero me estaba invitando a cenar.`],
    k => [`Para los ${k.gente}, ${k.c} de las ${k.n} son ${k.f.del}. Le conté que en ${k.casa} eran ${k.enCasa}. Se rió. Le parecía una barbaridad.`],
    k => [`—¿Y quién tiene razón? —pregunté.`, `—Las estrellas, que no dicen nada —contestó—. Nosotros vemos ahí ${k.f.el}. Si tú ves otra cosa, la verás igual de bien.`],
    k => [`Cogió un palo y dibujó ${k.f.el} en el suelo, con ${k.c} de mis estrellas y alguna más. Yo dibujé al lado lo que llevo en el forro. Estuvimos mirando los dos dibujos hasta que los pisó un perro.`],
    k => [`Se empeñó en que era ${k.f.el} mal cosid${k.f.o}. Le dije que mi abuela cosía mal, pero no tanto.`]
  ];
  const NADA = [k => [`Las estrellas las conocía; la figura, no. En ese sitio del cielo, para los ${k.gente}, no hay nada.`, `—Está por hacer —dijo, como quien habla de un campo.`], k => [`Reconoció las estrellas enseguida, pero para los ${k.gente} no forman nada. Son estrellas sueltas.`, `—Alguien tiene que serlo —me dijo.`]];

  const ADIOS = [
    k => `Al irme caí en que no le había preguntado el nombre. A mí tampoco me lo habían preguntado. Lo apunto para que conste que fue culpa de todos.`,
    k => `Salí de ${k.sitio} de madrugada, para no despedirme. Había ocho personas en la puerta.`,
    k => `A la salida de ${k.sitio} hay una piedra donde la gente se sienta a atarse las botas. Está muy gastada. Me senté, aunque las llevaba atadas.`,
    k => `Me quedé en ${k.sitio} más noches de las que pensaba. Luego hice la cuenta y eran las que hacían falta.`,
    k => `En ${k.sitio} me dijeron «hasta luego», que es lo que se dice cuando se sabe que no.`,
    k => `Los primeros pasos al salir de un sitio son los únicos que se dan hacia atrás.`
  ];
  // Esto se repite a propósito. Al final se entiende.
  const LUZ = [
    k => `La última noche, desde el camino, en ${k.sitio} quedaba una luz encendida. Alguien que no puede dormir, pensé.`,
    k => `Otra vez una luz encendida en la última casa de ${k.sitio}, a las tantas. Empecé a fijarme.`,
    k => `En ${k.sitio} también había una luz. Pregunté de quién era y me contestaron «de nadie» con toda naturalidad.`
  ];

  /* ---- Las noches señaladas ---- */

  function nocheDe(k) {
    const { s, veces, cielo, marca } = k, n = veces[s.tipo] = (veces[s.tipo] ?? 0) + 1;
    switch (s.tipo) {
      case "eclipse": if (!s.entero) return null;
        return n === 1 ? [`El ${k.fecha} salimos todos a la calle porque ${s.luna.nombre} se estaba poniendo roja. Alguien explicó que lo que la tapa es la sombra de la tierra: la nuestra.`, `—¿La de todos? —preguntó una niña.`, `La de todos. Estuvo un buen rato moviendo los brazos, a ver si se veía.`]
          : n === 2 ? [`El ${k.fecha} hubo otra luna roja. Esta vez moví los brazos yo.`] : null;
      case "sol": if (!s.entero || n > 1) return null;
        return [`El ${k.fecha}, a las ${OC.hora(s.cuando)}, se hizo de noche. Duró lo que se tarda en soltar lo que se tiene en las manos. Luego volvió a ser de día y todo el mundo disimuló.`];
      case "lluvia": return n === 1 ? [`El ${k.fecha} cayeron estrellas, todas desde ${k.origen.el}. Conté veinte y dejé de contar, que es cuando empezaron a caer las buenas.`] : n === 2 ? [`El ${k.fecha} volvieron a caer estrellas, esta vez desde ${k.origen.el}. No pedí nada. Llevaba el abrigo puesto y no se me ocurrió qué más.`] : null;
      case "llenas": return n > 1 ? null : [`El ${k.fecha} ${cielo.lunas.length === 2 ? "las dos lunas estaban llenas" : "todas las lunas estaban llenas"}. Leí en voz alta, en mitad de la calle y sin lámpara, lo que llevaba escrito de este cuaderno. Nadie dijo nada y lo tomé como un elogio.`];
      case "oscura": return n > 1 ? null : [`El ${k.fecha} no salió ninguna luna. En una noche así se ven hasta las estrellas que no tienen nombre.${marca ? " Las del forro estaban allí en medio, como si la cosa no fuera con ellas." : ""}`];
      case "juntas": return n > 1 ? null : [`El ${k.fecha}, ${OC.lista([s.a.nombre, s.b.nombre])} pasaron tan cerca una de otra que hubo gente que se cogió de la mano, por contagio.`];
      case "encuentro": return n > 1 ? null : [`Esas noches, dos errantes, ${OC.lista([s.a.nombre, s.b.nombre])}, pasaban casi pegados. Me aseguraron que no significa nada. Me lo aseguraron muchas veces.`];
      case "cometa": return n > 1 ? null : [`El ${k.fecha} vimos el cometa. Aquí lo llaman ${cielo.cometa.nombre}. Pensé en mi abuela, que lo vio desde un barco o desde un camino, con este mismo abrigo.`];
      case "estacion": { if (n > 2) return null; const f = OC.fiestas(cielo, k.ciclo).find(x => x.tipo === "estacion" && x.noche === s.noche); return [`Coincidió con la fiesta que llaman ${f.nombre}. ${f.texto.replace(/^Empieza el año\. /, "Allí es cuando empieza el año. ")} ${n === 1 ? "Me dejaron un sitio en la mesa como si llevara años sentándome en él." : "Yo hice lo que hacía la gente de al lado, un poco más tarde."}`]; }
    }
    return null;
  }

  /* ---- El argumento ---- */

  const sumaDias = r => r.reduce((t, x) => t + x.s.dias, 0);
  const comunes = (f, estrellas) => f.estrellas.filter(e => estrellas.has(e.i)).length;

  /** De dónde viene el abrigo, qué lleva cosido y por dónde se va. */
  function planea(mundo) {
    const dado = OC.azar(mundo.clave, "libro"), { casa, gentes } = mundo, rutas = new Map();
    const ruta = (a, b) => { const c = `${a}-${b}`; if (!rutas.has(c)) rutas.set(c, mundo.ruta(a, b)); return rutas.get(c); };
    const otras = gentes.slice(1).filter(g => ruta(0, g.capital));
    let mejor = null;
    for (const g of otras) {
      const lejos = sumaDias(ruta(0, g.capital));
      for (const f of OC.deGente(mundo, g).figuras) {
        const n = f.estrellas.length, suyas = new Set(f.estrellas.map(e => e.i));
        if (n < 5 || n > 9 || f.forma === "recta" || f.hechos.polar || f.leyenda.includes(mundo.gentes[g.i].nombre)) continue;
        const casaAlta = A.culminacion(f.dec, casa.latitud) / G; if (casaAlta < 24 || Math.min(...f.estrellas.map(e => A.culminacion(A.dec(e.v), casa.latitud))) < 9 * G) continue;
        const igual = Math.max(...casa.figuras.map(h => comunes(h, suyas))); if (igual > n - 2) continue;
        const nota = Math.min(lejos, 160) / 40 - f.clara.m * 0.5 + (["lazo con cola", "horca", "ramas", "cruz"].includes(f.forma) ? 1 : 0) + (f.nombre.clase === "C" || f.nombre.clase === "L" ? 0.8 : 0) + dado.r() * 0.6;
        if (!mejor || nota > mejor.nota) mejor = { nota, g, f, suyas, n };
      }
    }
    if (!mejor) return null;
    // Se pasa por todas las gentes, por el camino más corto que acabe donde tiene que acabar.
    const medio = otras.filter(g => g !== mejor.g).map(g => g.capital); let orden = null;
    const prueba = (hecho, quedan, d) => {
      if (orden && d >= orden.d) return;
      const aqui = hecho[hecho.length - 1];
      if (!quedan.length) { const r = ruta(aqui, mejor.g.capital); if (r) { const t = d + sumaDias(r); if (!orden || t < orden.d) orden = { d: t, sitios: [...hecho, mejor.g.capital] }; } return; }
      for (const q of quedan) { const r = ruta(aqui, q); if (r) prueba([...hecho, q], quedan.filter(x => x !== q), d + sumaDias(r)); }
    };
    prueba([0], medio, 0);
    if (!orden) orden = { sitios: [0, mejor.g.capital] };
    // La abuela llegó el año del cometa, y de eso hace lo que dura una vida.
    const c = casa.cometa, vueltas = OC.vueltas(c, -170, 0), hace = dado.entre(52, 72);
    const año = vueltas.length ? vueltas.reduce((a, b) => (Math.abs(b + hace + 18) < Math.abs(a + hace + 18) ? b : a)) : -18 - hace, cometa = Math.floor(año);
    const salida = Math.max(-60, Math.min(0, Math.round(año + hace)));
    return { ...mejor, dado, sitios: orden.sitios, ruta, cometa, pasan: salida - cometa, ciclo: salida, noche: dado.ent(casa.noches) };
  }

  /** La mejor hora de esa noche para ver una figura: que esté alta, pero no encima. */
  function horaPara(cielo, noche, centro) {
    let mejor = null;
    for (let h = 20.5; h <= 28; h += 0.5) {
      const w = A.aplica(A.aHorizonte(A.tiempoSideral(noche / cielo.noches, h, cielo.desde), cielo.latitud), centro), alt = A.altura(w) / G;
      if (alt > 15 && (!mejor || Math.abs(alt - 25) + Math.abs(h - 23) < mejor.k)) mejor = { k: Math.abs(alt - 25) + Math.abs(h - 23), hora: h, az: A.acimut(w), alt };
    }
    return mejor;
  }

  /** Si se puede, que en la estampa salga también la luz encendida. */
  function conLaLuz(cielo, az) {
    const luz = OC.horizonte(cielo).luz.a;
    if (az == null) return luz + 0.2;
    const d = A.giro(luz - az);
    return Math.abs(d) < 74 * G ? az + d / 2 : az;
  }

  OC.libro = function libro(mundo) {
    if (mundo.libro) return mundo.libro;
    const p = planea(mundo);
    if (!p) return null;
    const { dado, casa = mundo.casa } = p, home = mundo.casa, { lugares, gentes } = mundo, N = home.noches, final = lugares[p.g.capital], n = letra(p.n, true), usadas = new Map(), gastadas = new Set();
    /** De cada lista se va sacando una distinta; cuando se acaban, se vuelve a barajar. */
    const saca = lista => {
      if (!usadas.get(lista)?.length) usadas.set(lista, dado.baraja(lista));
      const x = usadas.get(lista).pop();
      if (!usadas.get(lista).length) gastadas.add(lista);
      return x;
    };
    const queda = lista => !gastadas.has(lista);
    let { ciclo, noche } = p;
    const pasa = d => { noche += d; while (noche >= N) { noche -= N; ciclo++; } };
    const caps = [], veces = {}, bolsillos = [], lista = [], recorrido = [];
    const enCasa = home.figuras.map(f => ({ f, c: comunes(f, p.suyas) })).filter(x => x.c).sort((a, b) => b.c - a.c), sueltas = p.n - enCasa.reduce((t, x) => t + x.c, 0);
    const parecida = home.figuras.filter(f => f.forma === p.f.forma).sort((a, b) => Math.abs(a.estrellas.length - p.n) - Math.abs(b.estrellas.length - p.n))[0] ?? home.figuras[0];
    const reparto = OC.lista([...enCasa.map(x => `${letra(x.c, true)} ${x.f.corto.del}`), ...(sueltas ? [`${letra(sueltas, true)} de nadie`] : [])]);
    const alta = OC.fiestas(home, 0).find(f => f.tipo === "local").f;
    if (enCasa.length) lista.push(enCasa[0].f.corto.el);

    /* I. La casa */
    const est = OC.estacion(noche / N + home.desde).nombre, donde = { mar: "en la lonja", montaña: "en el horno", desierto: "en el pozo", bosque: "en la serrería", hielo: "alrededor de la estufa", llano: "en el molino" }[home.pueblo];
    caps.push({
      titulo: home.nombre, sub: `${OC.fecha(home, noche)}, año ${home.añoCero + ciclo}`, cielo: home, estampa: { ciclo, noche, hora: 22, az: OC.horizonte(home).luz.a + 0.25 },
      texto: [
        `Mi abuela cosía mal. Se lo decía todo el mundo, y ella contestaba que un botón, una vez cosido, no se acuerda de cómo lo cosieron.`,
        `Cuando murió repartimos lo que había. La mesa fue para quien tenía sitio, las sartenes para quien tenía hambre y el abrigo para mí, que tenía frío. Era un abrigo de los de antes, pesado, con los bolsillos muy hondos. Había llegado con ella a ${home.nombre} hacía ${letra(p.pasan)} años${home.cometa ? `, el año en que pasó ${home.cometa.nombre}, el cometa` : ", una noche de lluvia"}. Era lo único que traía.`,
        `Nunca dijo de dónde venía. Si se le preguntaba, decía que de lejos. Si se insistía, que de más lejos.`,
        `El primer invierno se me descosió el forro. Lo solté entero para arreglarlo, lo puse sobre la mesa y por la parte de atrás, la que va contra la tela y no ve nadie, encontré ${n} nudos de hilo blanco unidos con puntadas largas. Estaban muy bien cosidos. Eso fue lo primero que me extrañó.`,
        { forro: "mesa" },
        `Lo segundo fue que eran estrellas. En ${home.nombre} cualquiera sabe reconocer una constelación en un papel: los nudos gordos son las que más brillan y los pequeños, las que hay que buscar.`,
        `La busqué. Tenemos ${letra(home.figuras.length, true)} constelaciones y me las sé todas. No era ninguna. A lo que más se parecía era ${parecida.corto.al}, y había que querer mucho ${parecida.corto.al} para verlo. Salí a comprobarlo varias noches, con el forro doblado debajo del brazo, y en todo el cielo no había nada con esa forma.`,
        `Pregunté ${donde}. Me dijeron que sería un remiendo.`,
        `Nadie remienda con ${n} nudos y ninguna gana de que se vean. Volví a coser el forro como pude, llené los bolsillos de pan y salí de ${home.nombre} el ${OC.fecha(home, noche)}. Llevaba el abrigo puesto, ${{ verano: "aunque era verano", invierno: "que para eso era invierno", otoño: "porque empezaba a refrescar", primavera: "aunque ya no hacía falta" }[est]}.`
      ]
    });

    /* El camino */
    const revela = (() => {      // dónde se entiende el forro: no en el primer sitio, y mejor una noche en que se vean esas estrellas
      let m = noche, mejor = null;
      const paradas = p.sitios.slice(1, -1);
      paradas.forEach((s, i) => {
        m += sumaDias(p.ruta(p.sitios[i], s)) + 12;
        const c = OC.deGente(mundo, gentes[lugares[s].gente]), ve = horaPara(c, m % N, p.f.centro);
        const nota = (ve ? 0 : 3) + Math.abs(i - 1) + (i === 0 && paradas.length > 1 ? 4 : 0);
        if (!mejor || nota < mejor.nota) mejor = { nota, i };
      });
      return mejor?.i ?? -1;
    })();
    let antes = home, luces = 0;
    const paradas = p.sitios.slice(1);
    paradas.forEach((id, i) => {
      const lugar = lugares[id], gente = gentes[lugar.gente], cielo = OC.deGente(mundo, gente), esFinal = i === paradas.length - 1, texto = [], tramos = p.ruta(p.sitios[i], id);
      const k = { sitio: lugar.nombre, antes: antes.nombre, casa: home.nombre, gente: gente.nombre, n, suyas: letra(cielo.figuras.length, true) };
      const rumboDe = (a, b) => { const t = Math.atan2(b.x - a.x, a.y - b.y) / G; return ["al norte", "al nordeste", "al este", "al sudeste", "al sur", "al sudoeste", "al oeste", "al noroeste"][Math.round(((t + 360) % 360) / 45) % 8]; };

      // De camino
      let andado = 0;
      tramos.forEach((t, j) => {
        const de = lugares[t.de], a = lugares[t.a], clima = t.s.embarca ? "mar" : (() => { const c = {}; for (const [x, y] of t.s.puntos) { const v = OC.tierra.CLIMAS[mundo.tierra.clima[Math.min(199, Math.round(y)) * 300 + Math.min(299, Math.round(x))]]; if (v !== "agua") c[v] = (c[v] ?? 0) + 1; } return Object.keys(c).sort((x, y) => c[y] - c[x])[0] ?? "llano"; })();
        andado += t.s.dias; recorrido.push(t);
        const frase = saca(queda(TRAMO[clima]) ? TRAMO[clima] : TRAMO.otra)({ de: de.nombre, a: a.nombre, dias: dias(t.s.dias) });
        if (j === 0 || j === tramos.length - 1 || tramos.length < 4) texto.push(frase + (j < tramos.length - 1 ? ` ${saca(PASO)(a.nombre)}` : "")); else texto.push(saca(PASO)(a.nombre));
      });
      pasa(andado);
      const llegada = { ciclo, noche }, luna = cielo.lunas[0] && OC.luna(cielo, cielo.lunas[0], ciclo + noche / N, 23);
      const total = Math.round((ciclo - p.ciclo) * N + noche - p.noche), sub = `Los ${gente.nombre}. ${Mayus(OC.fecha(cielo, noche))}, año ${home.añoCero + ciclo}. A ${dias(total)} de ${home.nombre}`;
      const vista = horaPara(cielo, noche, p.f.centro);

      if (esFinal) { caps.push(acaba({ lugar, gente, cielo, texto, sub, llegada, luna, vista, rumboDe, antes })); return; }

      texto.push(saca(LLEGADA[lugar.tipo])(lugar.nombre));

      // Lo que ha cambiado arriba
      const sube = (cielo.latitud - antes.latitud) / G, arriba = [];
      const polo = POLO[Math.abs(sube) < 1.6 ? "igual" : sube > 0 ? "sube" : "baja"];
      if (queda(polo)) arriba.push(saca(polo)({ ...k, mano: conLaMano(Math.abs(sube)) }));
      const pierde = home.figuras.find(f => A.culminacion(f.dec, cielo.latitud) < 1 * G && f.altura > 14 && f.clara.m < 2.9 && !veces[`x${f.i}`]);
      const fija = home.figuras.find(f => !f.hechos.siempre && f.altura > 30 && f.clara.m < 2.6 && !veces[`x${f.i}`] && Math.min(...f.estrellas.map(e => A.dec(e.v))) > Math.PI / 2 - cielo.latitud + 1 * G);
      const nueva = cielo.estrellas.find(e => e.m < 1.7 && e.nombre && A.culminacion(A.dec(e.v), home.latitud) < -1 * G && A.culminacion(A.dec(e.v), cielo.latitud) > 6 * G && !veces[`e${e.i}`]);
      if (nueva && queda(NUEVA)) { veces[`e${nueva.i}`] = 1; arriba.push(saca(NUEVA)({ ...k, e: nueva.nombre })); }
      else if (pierde && queda(PERDIDA)) { veces[`x${pierde.i}`] = 1; arriba.push(saca(PERDIDA)({ ...k, f: pierde.corto })); }
      else if (fija && queda(FIJA)) { veces[`x${fija.i}`] = 1; arriba.push(saca(FIJA)({ ...k, f: fija.corto })); }
      if (i === 1 && home.lunas.length && home.lunas[0].nombre !== cielo.lunas[0].nombre) arriba.push(`A ${home.lunas[0].nombre} la llaman ${cielo.lunas[0].nombre}. Tardé dos noches en caer en que era la misma luna.`);
      if (!veces[cielo.franja.nombre] && cielo.franja.nombre !== home.franja.nombre && queda(FRANJA)) { veces[cielo.franja.nombre] = 1; arriba.push(saca(FRANJA)({ ...k, suya: cielo.franja.el, porque: cielo.franja.porque, nuestra: home.franja.el })); }
      if (arriba.length) texto.push(arriba.join(" "));

      // Quien me recibe, lo que cuenta y lo que dice del forro
      const G1 = GENTE[lugar.tipo], quien = saca(G1.quien);
      const mias = cielo.figuras.map(f => ({ f, c: comunes(f, p.suyas) })).sort((a, b) => b.c - a.c), f1 = mias[0].c >= 2 ? mias[0] : null;
      const llamativas = cielo.figuras.filter(f => f !== f1?.f && ["nunca", "sigue", "siempre", "baja", "cenit", "vecina", "roja", "debil"].includes(f.hecho));
      const cuenta = f => { const o = f.otra == null ? null : cielo.figuras[f.otra].corto.el, c = COMPRUEBA[f.hecho]; return `${saca(CUENTA)({ sitio: lugar.nombre, f: f.corto, t: f.leyenda })}${c && !veces[`c${f.hecho}`] ? (veces[`c${f.hecho}`] = 1, ` ${c({ f: f.corto, explica: f.explica, o })}`) : ""}`; };
      texto.push(quien);
      if (llamativas.length) {
        // La misma historia se cuenta en muchos sitios; aquí, una vez.
        const fin = f => `t${f.leyenda.split(/(?<=[.»]) /).at(-1)}`, nuevas = llamativas.filter(f => !veces[fin(f)]), f = dado.elige(nuevas.length ? nuevas : llamativas);
        veces[fin(f)] = 1; texto.push(cuenta(f), { figura: f });
      }

      if (i < revela) texto.push(...saca(ANTES)(k));
      else if (i === revela) {
        texto.push(`Le enseñé el forro. Descosí un lado, lo extendí sobre la mesa con los nudos hacia arriba y esperé a que dijera que no.`,
          `—¿Tú el cielo lo miras desde fuera o desde dentro? —me preguntó.`,
          `Volvió a poner el forro en su sitio, me echó el abrigo por encima de la cabeza, como cuando llueve, y me sacó a la calle. Me colocó de espaldas a un farol. La luz pasaba por los agujeros de la aguja, y vistas desde ahí debajo las estrellas estaban al revés que en la mesa. Al revés que en la mesa y al derecho que en el cielo.`,
          { forro: "dentro" },
          vista ? `Levanté una esquina para mirar y allí estaban, encima del tejado de enfrente. Las ${n}.` : `—Ahora no salen de noche —me dijo—. Van con ${home.soles.length > 1 ? "los soles" : "el sol"}. Espera unas semanas y mira ${{ 0: "al sur", 1: "hacia arriba" }[p.f.altura > 60 ? 1 : 0]}. Esperé. Allí estaban las ${n}.`,
          `Las había tenido delante toda la vida. En ${home.nombre}, ${reparto}. Las estrellas las conocía. Lo que no conocía eran las líneas.`,
          f1 ? `—¿Y qué es? —pregunté.` : `—¿Y qué son? —pregunté.`,
          f1 ? `—Para nosotros, ${letra(f1.c, true)} son ${f1.f.corto.del}. Pero eso no es ${f1.f.corto.el} —dijo, mirando las puntadas—. Eso es de otra gente.` : `—Para nosotros, nada —dijo, mirando las puntadas—. Pero para quien lo cosió, sí.`);
      } else texto.push(...saca(f1 ? DESPUES : NADA)({ ...k, f: f1?.f.corto, c: letra(f1?.c ?? 0, true), C: Mayus(letra(f1?.c ?? 0, true)), enCasa: enCasa.length ? enCasa.length > 1 ? `parte ${enCasa[0].f.corto.del} y parte ${enCasa[1].f.corto.del}` : `parte ${enCasa[0].f.corto.del}` : "estrellas sueltas" }));
      if (i >= revela && f1) {
        texto.push({ figura: f1.f, marca: p.suyas }, cuenta(f1.f));
        if (!lista.includes(f1.f.corto.el)) lista.push(f1.f.corto.el);
        if (i > revela && lista.length > 2) texto.push(dado.si(0.5) || lista.length > 4 ? `Lo añadí a la lista. Ya van ${letra(lista.length, true)}: ${OC.lista(lista)}. Y siguen siendo las mismas ${n} estrellas.` : `En el cuaderno, debajo de lo demás, apunté: ${OC.lista(lista)}. Las mismas ${n} estrellas.`);
      }
      if (i === paradas.length - 2) texto.push(
        `La última noche volvió a pedirme el abrigo. No miró las estrellas. Pasó el dedo por el hilo.`,
        `—Esto es punto atrás —dijo—. Dos hacia delante y una hacia atrás, para que no se suelte. Así cosen los ${p.g.nombre}.`,
        `—¿Dónde viven?`, `—En ${final.nombre}, ${rumboDe(lugar, final)}. No está tan lejos.`, `Sí que estaba lejos.`);

      // Las noches que me quedo, y si en alguna pasa algo
      const me = 6 + dado.ent(9), orden = ["cometa", "eclipse", "llenas", "juntas", "estacion", "sol", "lluvia", "oscura", "encuentro"];
      const sucesos = [...OC.sucesos(cielo, ciclo).filter(s => s.noche >= noche && s.noche <= noche + me).map(s => ({ s, c: ciclo })), ...(noche + me >= N ? OC.sucesos(cielo, ciclo + 1).filter(s => s.noche <= noche + me - N).map(s => ({ s, c: ciclo + 1 })) : [])].sort((a, b) => orden.indexOf(a.s.tipo) - orden.indexOf(b.s.tipo));
      let dichas = 0;
      for (const { s, c } of sucesos) {
        if (dichas >= 2) break;
        const lluvia = s.lluvia && OC.figuraDe(cielo, s.lluvia).corto;
        const t = nocheDe({ s, veces, cielo, ciclo: c, fecha: OC.fecha(cielo, s.noche), origen: lluvia, marca: i >= revela && horaPara(cielo, s.noche, p.f.centro) });
        if (t) { texto.push(...t); dichas++; caps.sucesos ??= []; caps.sucesos.push({ cielo, ciclo: c, s }); }
      }
      pasa(me);

      const r = dado.ent(G1.regalo.length), cosa = bolsillos.includes(G1.regalo[r]) ? 1 - r : r;
      if (!bolsillos.includes(G1.regalo[cosa])) { bolsillos.push(G1.regalo[cosa]); texto.push(`Antes de irme me metió en el bolsillo ${G1.regalo[cosa]}.`, `—${G1.porque[cosa]}`); }
      texto.push((i % 2 === 0 || i === paradas.length - 2) && luces < LUZ.length ? LUZ[luces++](k) : saca(ADIOS)(k));

      const ver = i >= revela ? vista : null, mira = ver ?? (f1 && horaPara(cielo, llegada.noche, f1.f.centro));
      caps.push({ titulo: lugar.nombre, sub, cielo, texto, estampa: { ...llegada, hora: mira?.hora ?? 23, az: conLaLuz(cielo, mira?.az), marca: ver && f1 ? f1.f : null } });
      antes = cielo;
    });

    /* El final */
    function acaba({ lugar, gente, cielo, texto, sub, llegada, luna, vista }) {
      const f = p.f.corto, s = lugar.nombre, abre = { mar: "de recoger las redes", montaña: "de encerrar las cabras", desierto: "de cerrar el pozo", bosque: "de buscar leña", hielo: "de mirar las trampas", llano: "de cerrar el molino" }[lugar.tipo];
      texto.push(saca(LLEGADA[lugar.tipo])(s),
        `Llegué ya de noche${!luna ? "" : luna.llena > 0.85 ? `, con ${cielo.lunas[0].nombre} casi llena` : luna.llena < 0.12 ? ", sin luna" : `, con ${cielo.lunas[0].nombre} a medias`}. Había una sola luz encendida, en la última casa.`,
        `Pregunté por la figura a la primera persona que encontré, que volvía ${abre}. No me dejó ni acabar de abrir el abrigo.`,
        `—${f.El} —dijo, como quien dice la hora—. Eso se lo cosen a quien se va.`, `—¿Para qué?`,
        p.f.hechos.siempre ? `—Para que sepa volver. Aquí no se pone nunca. Mientras ${f.lo} veas dar la vuelta entera sin tocar el suelo, es que no te has alejado demasiado.` : `—Para que sepa volver. ${f.fem ? "La" : "Lo"} miras cada noche cuando pasa por lo más alto. Si está a la altura que tiene aquí, es que has llegado.`,
        `—¿Y quién lo cose?`, `Señaló la luz.`, { estampa: { ...llegada, hora: 23, az: OC.horizonte(cielo).luz.a } },
        `Me abrió una mujer muy vieja. No preguntó quién era. Miró el abrigo, me miró a mí y volvió a mirar el abrigo. Tenía los pulgares de mi abuela.`,
        `—Has tardado —dijo. No sé a quién se lo decía.`,
        ...(bolsillos.length ? [`Me hizo sentar y me vació los bolsillos encima de la mesa, sin pedir permiso, como se hace con los niños: ${OC.lista(bolsillos)}. Lo fue poniendo todo en fila, muy despacio.`, `—Has venido por el camino largo.`] : [`Me hizo sentar y me puso delante un plato de algo caliente.`]),
        `Le conté que su hermana había muerto. Que había vivido ${letra(p.pasan)} años en ${home.nombre}, que tenía una mesa grande y que cosía mal.`,
        `—Qué va a coser mal —dijo—. Cosía como yo.`,
        `Entonces le conté lo de los botones. Se rió mucho rato, y luego ya no se estaba riendo.`,
        `Cuando se le pasó, me contó lo ${f.del}. Es esto:`, { cita: p.f.leyenda }, { figura: p.f, marca: p.suyas },
        `—Cuando se fue le dije que dejaría la luz puesta.`, `—¿Todas las noches?`, `—Las de luna llena también. Por no perder la costumbre.`,
        `Me acordé de ${p.sitios.length > 3 ? `${lugares[p.sitios[1]].nombre} y de ${lugares[p.sitios[p.sitios.length - 2]].nombre}` : lugares[p.sitios[Math.max(1, p.sitios.length - 2)]].nombre}. En todos los sitios donde había dormido quedaba siempre una luz encendida. En ${home.nombre} también hay una, y yo había creído toda la vida que era alguien que no podía dormir.`,
        vista ? `Aquella noche la apagó. Salimos a la puerta, a oscuras, y ${f.el} estaba justo donde tenía que estar.` : `Aquella noche la apagó. Salimos a la puerta, a oscuras. ${f.El} no había salido: en esa época va con ${home.soles.length > 1 ? "los soles" : "el sol"}. Me dijo que daba igual, que sabía dónde estaba.`,
        ...(vista ? [{ estampa: { ...llegada, hora: vista.hora, az: vista.az, marca: p.f, apagada: true } }] : []),
        `A la noche siguiente volvió a encenderla.`, `—Por si viene alguien más —dijo.`, { pausa: true },
        `Me quedé todo el ${{ primavera: "verano", verano: "otoño", otoño: "invierno", invierno: "tiempo que quiso la nieve" }[OC.estacion(noche / N + home.desde).nombre]}. Antes de irme descosió el forro y me preguntó qué se ve desde ${home.nombre}. Se lo dibujé: ${alta.corto.el}, que pasa justo por encima de los tejados. ${Mayus(letra(alta.estrellas.length, true))} estrellas. ${alta.corto.fem ? "La" : "Lo"} cosió al lado de la otra, con el hilo que tenía, por la parte de atrás, donde no ${alta.corto.lo} ve nadie.`,
        { forro: "dos", otra: alta },
        `—Ahora ya puedes perderte —dijo.`);
      return { titulo: s, sub, cielo, texto, final: true };
    }

    // Las que en casa no son de nadie: se ven bien y no están en ninguna figura.
    const tomadas = new Set(home.figuras.flatMap(f => f.estrellas.map(e => e.i)));
    const libres = home.estrellas.filter(e => e.m < 5 && !tomadas.has(e.i) && A.culminacion(A.dec(e.v), home.latitud) > 25 * G);
    const corro = e => libres.filter(o => A.angulo(o.v, e.v) < 15.5 * G), centro = libres.length ? libres.reduce((a, b) => (corro(b).length > corro(a).length ? b : a)) : null;
    const miradas = gentes.map(g => { const c = OC.deGente(mundo, g), q = c.figuras.map(f => ({ f, c: comunes(f, p.suyas) })).sort((a, b) => b.c - a.c)[0]; return { gente: g, sitio: lugares[g.capital].nombre, f: q.c >= 2 ? q.f : null, comunes: q.c }; });
    return mundo.libro = {
      titulo: "El forro del abrigo", mundo, figura: p.f, suyas: p.suyas, gente: p.g, casa: home, final, capitulos: caps, recorrido, revela: revela + 1, miradas, sucesos: caps.sucesos ?? [],
      desde: home.añoCero + p.ciclo, hasta: home.añoCero + ciclo, cometa: p.cometa, libres: { cuantas: libres.length, centro, estrellas: centro ? corro(centro) : [] }
    };
  };

  /** El dibujo del forro. `mesa`: como se ve desde fuera, al revés. */
  OC.forro = function forro(libro, como, otra) {
    const una = (f, x, y, lado, reves) => {
      const p = f.puntos.map(([a, b]) => [reves ? -a : a, -b]), xs = p.map(q => q[0]), ys = p.map(q => q[1]), an = Math.max(...xs) - Math.min(...xs), al = Math.max(...ys) - Math.min(...ys), k = lado / Math.max(an, al);
      const q = p.map(([a, b]) => [x + (a - (Math.max(...xs) + Math.min(...xs)) / 2) * k, y + (b - (Math.max(...ys) + Math.min(...ys)) / 2) * k]), n = v => Math.round(v * 10) / 10;
      return f.aristas.map(([a, b]) => `<path d="M${n(q[a][0])} ${n(q[a][1])}L${n(q[b][0])} ${n(q[b][1])}" stroke="currentColor" stroke-width="1.7" stroke-dasharray="11 5" stroke-linecap="round" fill="none" opacity=".75"/>`).join("")
        + f.estrellas.map((e, i) => { const r = 2.6 + 1.15 * Math.max(0, 4.6 - e.m); return `<g transform="translate(${n(q[i][0])} ${n(q[i][1])}) rotate(${(e.i * 37) % 90})"><circle r="${n(r)}" fill="currentColor"/><path d="M${n(-r * 1.7)} 0H${n(r * 1.7)}M0 ${n(-r * 1.7)}V${n(r * 1.7)}" stroke="currentColor" stroke-width="1.1" opacity=".7"/></g>`; }).join("");
    };
    const dos = como === "dos", an = dos ? 620 : 380;
    return `<svg viewBox="0 0 ${an} 300" class="forro" role="img" aria-label="${dos ? "Dos constelaciones cosidas en el forro" : "La constelación cosida en el forro"}">${una(libro.figura, dos ? 165 : 190, 150, 220, como === "mesa")}${dos ? una(otra, 460, 150, 210, false) : ""}</svg>`;
  };
})(globalThis.OC ??= {});
