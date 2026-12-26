# Otros cielos

Escribe el nombre de un lugar, real o inventado, y mira su cielo.

![El cielo de Monte Gris, con la figura de la Peregrina señalada y su leyenda al lado](docs/monte-gris.jpg)

Cada nombre tiene el suyo, siempre el mismo: sus estrellas, sus lunas, una franja blanca y unas treinta constelaciones con las leyendas de la gente que vive debajo. Se puede girar, esperar a que pase la noche, cambiar de estación y sacar la carta estelar en papel.

## Verlo

Descarga el repositorio y abre `index.html` con doble clic. No hay que instalar nada, no usa servidor y el nombre que escribas no sale de tu navegador.

- **Arrastra** para mirar alrededor y usa la rueda o dos dedos para acercarte. Con el teclado, las flechas, `+` y `-`.
- **Toca una figura** para leer su leyenda. Si esa noche no se ve, el cielo gira hasta una en que sí.
- **La dirección guarda el nombre.** Quien la abra verá el mismo cielo que tú.

## Las leyendas son verdad

Las leyendas no se reparten al azar. Primero se calcula qué pasa en ese cielo y después se elige una historia que lo explique, como hace el mito de Orión, que huye del Escorpión y nunca se ve a la vez que él.

| Lo que pasa en el cielo | Lo que se cuenta |
|---|---|
| Dos figuras no coinciden nunca | *La Cazadora le debe dinero a la Lombriz. Por eso se marcha siempre antes de que la Lombriz asome.* |
| Una sale siempre detrás de otra | *A la Peregrina se le escapó el Farol cuesta arriba. Lo sigue por todo el cielo, siempre con el mismo rato de retraso.* |
| Una gira junto al polo y no se pone | *El Oso no se acuesta. Una vez se durmió y, al despertar, faltaba una estrella.* |
| Una apenas asoma por el sur | *La Bailarina es tímida. Asoma, ve que hay gente mirando y se vuelve a meter.* |
| Una no tiene a nadie cerca | *Nadie quiso ponerse cerca del Oso. Ronca.* |

Debajo de cada leyenda está el hecho sin adornos, para comprobarlo moviendo la hora y la noche del año. Las pruebas también lo comprueban, en más de cien cielos.

Los nombres salen de la forma: una fila de estrellas puede ser una lanza o un remo, y un lazo con cola, un cazo o una raya. En la costa se ven más barcas y en el llano, más arados. Cuando el nombre del sitio da una pista, se aprovecha: Puerto Ciego tiene mar y faro.

![El cielo de Vadohondo, con una aurora sobre el hielo](docs/vadohondo.jpg)

## En una partida de rol

**Carta** dibuja el cielo entero en una hoja. Se descarga como imagen o SVG, y se imprime con todas las leyendas detrás. Sirve para dar a los jugadores el cielo de su mundo, para que una pista esté en una constelación o para saber qué se ve esa noche desde la muralla.

![Carta estelar de Monte Gris](docs/carta.svg)

## Por dentro

JavaScript sin dependencias ni compilación.

| Archivo | Qué hace |
|---|---|
| `src/azar.js` | Convierte el nombre en números al azar que siempre son los mismos |
| `src/astro.js` | Geometría: dónde está cada cosa a cada hora y desde cada latitud |
| `src/cielo.js` | Estrellas, lunas y figuras, y los hechos que se ven en ellas |
| `src/formas.js` | De la forma de una figura a su nombre |
| `src/leyendas.js` | Las leyendas y la gente que las cuenta |
| `src/lengua.js` | Nombres de estrellas, de lunas y de sitios |
| `src/vista.js` | El cielo en pantalla |
| `src/carta.js` | La carta estelar |
| `src/app.js` | Los controles de la página |

Las pruebas necesitan Node 22 o posterior:

```sh
node pruebas/cielo.test.js
```

**Añadir una leyenda** es añadir una línea en `src/leyendas.js`: el hecho que explica, qué clase de figura la protagoniza y el texto. Cambia algunas leyendas, pero no mueve ninguna estrella.

**Cambiar el cielo de todos.** Si se toca cómo se colocan las estrellas o se eligen los nombres, quien tenga guardado un cielo encontrará otro. `pruebas/huellas.json` lo vigila; si el cambio es a propósito, se actualiza con `node pruebas/huellas.js`.

## De dónde sale

Lo imaginó y lo escribió Claude, un modelo de Anthropic, en diciembre de 2026. LiraOL le dejó un repositorio en blanco y le preguntó qué le apetecía crear.
