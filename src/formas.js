// De la forma de una figura a lo que la gente ve en ella.
(function (OC) {
  "use strict";
  const A = OC.astro;

  /** Mira el dibujo (puntos y aristas) y dice de qué clase es. */
  OC.forma = function forma(puntos, aristas) {
    const n = puntos.length, vecinos = puntos.map(() => []);
    for (const [a, b] of aristas) { vecinos[a].push(b); vecinos[b].push(a); }
    const grado = vecinos.map(v => v.length);
    const largo = (a, b) => Math.hypot(puntos[a][0] - puntos[b][0], puntos[a][1] - puntos[b][1]);
    const puntas = grado.filter(g => g === 1).length;

    if (aristas.length >= n) {              // tiene un lazo
      const vivo = grado.slice(), quitados = new Set();
      for (let sigue = true; sigue;) {
        sigue = false;
        for (let i = 0; i < n; i++) if (vivo[i] === 1) { vivo[i] = 0; quitados.add(i); sigue = true; for (const j of vecinos[i]) if (vivo[j] > 0) vivo[j]--; }
      }
      if (!quitados.size) return "lazo";
      return puntas === 1 ? "lazo con cola" : "ramas";
    }
    if (puntas === 2) {                     // una fila de estrellas
      const [ini, fin] = grado.flatMap((g, i) => (g === 1 ? [i] : []));
      const recta = largo(ini, fin) / aristas.reduce((s, [a, b]) => s + largo(a, b), 0);
      return recta > 0.86 ? "recta" : recta > 0.5 ? "curva" : "enroscada";
    }
    if (Math.max(...grado) >= 4 || (puntas === 4 && n <= 7)) return "cruz";
    return puntas === 3 ? "horca" : "ramas";
  };

  // nombre, género, clase (Animal, Persona, Cosa, Lugar), formas y pueblos que lo verían antes.
  // «el» marca los femeninos que llevan artículo masculino: el Ancla rota.
  const lista = `
    Lanza f C recta; Flecha f C recta; Remo m C recta mar; Cayado m C recta montaña,llano; Aguja f C recta; Mástil m C recta mar;
    Arpón m C recta mar,hielo; Bastón m C recta; Camino m L recta,curva; Espada f C recta; Caravana f C recta desierto; Puente m L recta,curva;
    Trineo m C recta,lazo_con_cola hielo; Surco m C recta llano; Garza f A recta,horca llano,mar; Frontera f L recta; Escalera f C recta; Viga f C recta;
    Hoz f C curva llano; Arco m C curva; Anzuelo m C curva,enroscada mar; Cuerno m C curva; Río m L curva; Serpiente f A curva,enroscada;
    Ola f C curva mar; Duna f L curva desierto; Comadreja f A curva bosque; Lagarto m A curva desierto; Colmillo m C curva hielo;
    Anguila f A curva,enroscada mar; Delfín m A curva mar; Zorro m A curva,ramas bosque,desierto,hielo; Lombriz f A curva,enroscada llano; Trenza f C curva;
    Caracol m A enroscada,lazo_con_cola; Soga f C enroscada,curva; Nudo m C enroscada,lazo; Víbora f A enroscada desierto; Ovillo m C enroscada; Humo m C enroscada;
    Laberinto m L enroscada,lazo; Raíz f C enroscada,cruz bosque; Remolino m L enroscada mar; Gato m A enroscada,ramas; Oreja f C enroscada,lazo;
    Corona f C lazo; Pozo m L lazo desierto,llano; Red f C lazo mar; Anillo m C lazo; Escudo m C lazo; Nido m L lazo bosque,montaña; Ventana f L lazo;
    Espejo m C lazo; Cerca f L lazo llano,montaña; Isla f L lazo mar; Hogaza f C lazo; Tambor m C lazo; Tortuga f A lazo,lazo_con_cola; Lago m L lazo montaña,hielo;
    Rueda f C lazo; Máscara f C lazo; Cueva f L lazo montaña; Queso m C lazo montaña;
    Cazo m C lazo_con_cola; Cometa f C lazo_con_cola; Llave f C lazo_con_cola; Pez m A lazo_con_cola mar; Raya f A lazo_con_cola mar; Cántaro m C lazo_con_cola desierto;
    Laúd m C lazo_con_cola; Farol m C lazo_con_cola; Sartén f C lazo_con_cola; Cuchara f C lazo_con_cola; Escorpión m A lazo_con_cola,ramas desierto; Barca f C lazo_con_cola mar;
    Ballena f A lazo_con_cola mar,hielo; Arado m C lazo_con_cola,horca llano; Tienda f L lazo_con_cola,lazo desierto,hielo; Campana f C lazo_con_cola montaña; Ratón m A lazo_con_cola; Topo m A lazo_con_cola llano;
    Araña f A cruz,ramas; Mano f C cruz,horca; Árbol m C cruz,ramas bosque; Cangrejo m A cruz,ramas mar; Molino m L cruz,horca llano; Encina f C cruz,ramas bosque,llano; Pulpo m A cruz,ramas mar;
    Espantapájaros m C cruz,horca llano; Encrucijada f L cruz,horca; Águila f_el A cruz,horca montaña; Murciélago m A cruz,horca; Copo m C cruz,horca hielo; Hoguera f L cruz,horca; Ciervo m A cruz,ramas bosque;
    Horca f C horca; Grulla f A horca llano; Ancla f_el C horca mar; Cuervo m A horca; Rama f C horca bosque; Golondrina f A horca; Gaviota f A horca mar;
    Halcón m A horca montaña,desierto; Honda f C horca; Tridente m C horca mar; Abedul m C horca bosque,hielo; Lechuza f A horca bosque; Hacha f_el C horca bosque; Candil m C horca;
    Cazadora f P ramas,horca; Lobo m A ramas bosque,hielo; Oso m A ramas hielo,bosque,montaña; Caballo m A ramas llano; Vieja f P ramas; Pastor m P ramas montaña; Tejedora f P ramas;
    Camello m A ramas desierto; Cabra f A ramas montaña; Bailarina f P ramas,cruz; Ladrón m P ramas,horca; Barquera f P ramas mar; Jabalí m A ramas bosque; Liebre f A ramas llano; Perro m A ramas;
    Reno m A ramas hielo; Segadora f P ramas llano; Náufrago m P ramas,horca mar; Gigante m P ramas; Niña f P ramas,horca; Herrero m P ramas; Mula f A ramas; Viuda f P ramas; Buey m A ramas llano;
    Foca f A ramas,curva hielo,mar; Leñador m P ramas,horca bosque; Partera f P ramas; Aguador m P ramas desierto; Mendigo m P ramas,horca; Músico m P ramas; Centinela m P ramas,horca,recta;
    Peregrina f P ramas,horca`;
  OC.PALABRAS = lista.split(";").map(t => {
    const [nombre, genero, clase, formas, pueblos] = t.trim().split(/\s+/);
    return { nombre, fem: genero[0] === "f", el: genero !== "f", clase, formas: formas.replace(/_/g, " ").split(","), pueblos: pueblos?.split(",") ?? [] };
  });

  // Los apellidos también salen de algo que se ve. Los de «cualquiera» son para las demás.
  const inv = x => [x, x];
  OC.APELLIDOS = {
    siempre: { AP: [inv("Insomne"), ["Despierto", "Despierta"], ["Terco", "Terca"]], CL: [["Eterno", "Eterna"], ["Quieto", "Quieta"]] },
    baja: { AP: [["Cansado", "Cansada"], ["Tímido", "Tímida"], ["Agachado", "Agachada"]], CL: [["Hundido", "Hundida"], ["Caído", "Caída"]] },
    debil: { AP: [["Callado", "Callada"], ["Flaco", "Flaca"]], CL: [["Perdido", "Perdida"], ["Olvidado", "Olvidada"], ["Borroso", "Borrosa"]] },
    brilla: { AP: [["Blanco", "Blanca"], inv("Grande")], CL: [["Claro", "Clara"], ["Encendido", "Encendida"]] },
    roja: { AP: [["Tuerto", "Tuerta"], ["Herido", "Herida"], ["Rojo", "Roja"]], CL: [["Rojo", "Roja"], ["Quemado", "Quemada"]] },
    franja: { AP: [["Mojado", "Mojada"], ["Blanco", "Blanca"]], CL: [["Blanco", "Blanca"], ["Hundido", "Hundida"]] },
    sola: { AP: [["Solo", "Sola"], ["Huraño", "Huraña"]], CL: [["Último", "Última"], ["Apartado", "Apartada"]] },
    grande: { AP: [inv("Grande"), ["Largo", "Larga"]], CL: [inv("Grande"), ["Largo", "Larga"]] },
    chica: { AP: [["Chico", "Chica"], ["Flaco", "Flaca"]], CL: [["Chico", "Chica"], ["Roto", "Rota"]] },
    cualquiera: { AP: [["Cojo", "Coja"], ["Viejo", "Vieja"], ["Ajeno", "Ajena"], ["Sordo", "Sorda"]], CL: [["Roto", "Rota"], ["Viejo", "Vieja"], ["Torcido", "Torcida"], ["Prestado", "Prestada"], ["Vacío", "Vacía"]] }
  };
})(globalThis.OC ??= {});
