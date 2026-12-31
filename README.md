# Achaque mate

Juego de gestión y humor para el navegador. Montas residencias de mayores en doce pueblos y curas achaques que no salen en ningún manual: el cardado que crece con cada cumplido, la dentadura que se escapa por el pasillo o la croquetitis.

![Portada del juego](capturas/portada.jpg)

**Jugar:** https://javiergonzalezmartinez.github.io/residencia-sim/

En el móvil se puede instalar: queda con su icono en la pantalla de inicio y funciona sin conexión. En Android sale el botón «Instalar en el móvil» en la portada; en iPhone, ese mismo botón explica los pasos.

También puedes descargar el repositorio y abrir `index.html`.

## Qué hay dentro

- **Se aprende jugando:** la primera partida empieza con don Anselmo, que ha llegado dormido y sin reserva. Una cama, una máquina, alguien que la maneje, y a abrir las puertas.
- **Doce pueblos:** ocho en tierra firme y cuatro en una isla a la que se llega en barco. Cada uno con su paisaje, sus objetivos, hasta tres estrellas y algo nuevo que aprender. Al terminar dos se abre un solar propio, sin objetivos.
- **Dieciséis achaques** que se ven en el personaje. Primero hay que averiguar qué tiene en la consulta y después pasarlo por la máquina que toca. Las urgencias llegan en ambulancia y pasan delante.
- **Treinta y cinco salas** del tamaño que quieras: se estiran por las esquinas y la puerta se pone donde convenga. En dos sitios hay planta de arriba, con un ascensor que a veces se para.
- **Familias, cocina y centro de día:** visitas de domingo con reseña, menús y fechas de caducidad, y una furgoneta que trae cada mañana a la misma gente.
- **Excursiones** a cuatro destinos. Eliges qué se lleva, resuelves lo que pase por el camino y vuelven con recuerdos para decorar.
- **Fiestas y torneos** que se juegan: función del colegio, baile de la feria, doce uvas, bingo, petanca, dominó y duelo de croquetas. También hay cumpleaños, carnaval, hoguera de San Juan y bodas.
- **Luz y estaciones:** amanece, atardece y se encienden las farolas. El sol entra por las ventanas y el jardín cambia con el mes.
- **Tiempo:** llueve, se forman charcos, hay tormentas, nieva en la sierra y el viento mueve los árboles. Con lluvia nadie sale al patio y el huerto se riega solo.
- **Cada cual a lo suyo:** barren, cocinan, hacen punto, juegan al dominó, se ríen o bailan en las fiestas.
- **Interiores vividos:** cada vecino guarda en su cuarto un recuerdo de su historia y su propia colcha. La tele echa siete programas, la cocina humea y el gato duerme donde encuentra sitio.
- **Voces sin palabras:** cada personaje murmura, se ríe y se queja con un tono propio. Se pueden quitar.
- **Foto para enseñar:** le pones nombre a la residencia y sale una imagen con sus estrellas, lista para mandar.
- **Decorar a tu gusto:** pared, zócalo, suelo y cuadros de cada sala y de los pasillos, desde el segundo pueblo. Se ve antes de pagar, y un dormitorio cuidado sube el ánimo.
- **Imprevistos:** apagones, goteras, olas de calor, un mando a distancia perdido, palomas, inspecciones y un competidor que intenta llevarse a tu gente.
- **Plantilla con carácter:** seis oficios, ocho manías, amistades, piques y turno de noche. Se puede coger a alguien y soltarlo donde haga falta.
- **Encargos de los vecinos:** cuarenta y ocho historias cortas, una por cada uno, con algo que buscar, preguntar o montar y un final que eliges tú.
- **Historias de dos:** dieciocho asuntos pendientes entre dos vecinos. Lo que decidas vuelve uno o dos meses después.
- **Setenta personas en plantilla**, cada una con su nombre y su vida. Cuando cogen confianza, cuentan algo más. En una misma casa nadie se repite.
- **Despedidas:** muy de vez en cuando, alguien muy mayor se va mientras duerme. La casa planta un árbol con su nombre o guarda algo suyo. No resta puntos ni dinero, y se puede quitar en el menú de pausa.
- **Para volver:** una vitrina con vecinos, plantilla e historias, treinta y un logros, un reto distinto cada semana y un modo tranquilo sin quiebra.

![Los primeros minutos y un encargo](capturas/arranque.jpg)

![Una historia de dos, una despedida y el árbol con su nombre](capturas/vecinos.jpg)

![Una partida avanzada](capturas/partida.jpg)

## Cómo se juega

| | Móvil | Ordenador |
|---|---|---|
| Mover el mapa | Un dedo | Arrastrar o flechas |
| Acercar | Dos dedos | Rueda, `+` y `-` |
| Ver a alguien o una sala | Tocar | Clic |
| Coger a alguien de la plantilla | Mantener el dedo | Mantener el clic |
| Girar y construir | Botones | `R` e Intro |
| Parar y cambiar el ritmo | Botones | Espacio y `1` a `5` |

El caracol pone el juego a la mitad de velocidad, y se recuerda para la próxima vez. Mientras eliges en un panel o colocas una sala, el tiempo se para; si prefieres que corra, se cambia en el menú de pausa.

Lo que tiene un círculo amarillo pide un toque: goteras, dentaduras sueltas, palomas o quien va de noche a la nevera. Si queda fuera de la pantalla, una flecha indica por dónde.

Reme, la recepcionista, dice en cada momento qué hace falta. Al tocar su bocadillo te lleva al sitio.

La partida se guarda sola en el navegador. No se envía nada a ningún sitio. Para seguir en otro sitio, «Llevar o traer partida» la convierte en un código que se copia y se pega. En iPhone hace falta, porque el icono instalado guarda sus cosas aparte de Safari.

![La misma casa cuando anochece](capturas/noche.jpg)

![Un rincón de la casa de cerca](capturas/interior.jpg)

![Una tarde de lluvia](capturas/lluvia.jpg)

![La planta de arriba, con cine y biblioteca](capturas/planta.jpg)

![El juego en el móvil](capturas/movil.jpg)

<img src="capturas/foto.jpg" width="420" alt="La foto que se comparte">

## Cómo está hecho

JavaScript sin bibliotecas y sin compilar. Personajes, salas, retratos y música se generan con código; las únicas imágenes son los iconos de la aplicación. Lo único externo son dos tipos de letra de Google Fonts.

| Archivo | Qué hace |
|---|---|
| `js/datos.js`, `js/cosas.js` | Salas, achaques, pueblos, personajes, excursiones, logros y textos. Lo primero que tocar para añadir contenido |
| `js/gente.js` | La plantilla, los vecinos nuevos, reseñas, megafonía y despedidas. Solo textos |
| `js/cuentos.js`, `js/cruces.js` | Las historias de un vecino y las de dos, con sus finales |
| `js/adios.js` | Cuándo hay una despedida y qué deja |
| `js/muebles.js` | Amuebla cada sala según su tamaño y la puerta |
| `js/motor.js`, `js/vida.js` | Las reglas. No tocan la pantalla y se pueden ejecutar en Node |
| `js/pincel.js` | Formas con volumen, materiales, sombras y contornos |
| `js/dibujo.js`, `js/terreno.js` | Personas, salas y objetos; jardín, calle y campo, por trozos y a la resolución de la pantalla |
| `js/detalles.js` | Recuerdos, colchas, lo que echan en las pantallas y el gato dormido |
| `js/escena.js` | Cámara, luz de cada hora, clima y efectos |
| `js/retratos.js`, `js/pueblos.js` | Retratos de los personajes y mapa |
| `js/musica.js` | Guitarra, palmas, sonidos y voces |
| `js/foto.js` | La foto de la residencia |
| `js/llevar.js` | El código para llevarse la partida |
| `js/juegos.js` | Los minijuegos de fiestas y torneos |
| `js/juego.js` | Pantallas y controles |
| `sw.js`, `manifest.webmanifest`, `iconos/` | Instalación en el móvil y copia para jugar sin conexión |

## Pruebas

```sh
node --test tests/motor.test.js
```

Entre otras cosas, un jugador automático que sigue los consejos de Reme termina los doce pueblos. Para verlo jugar mes a mes: `node tests/bot.js 0` (del 0 al 11).

## Créditos

Homenaje a los juegos de gestión hospitalaria de los noventa. Personajes, textos, dibujos y música son originales. Los pueblos, las personas y las cifras son inventados.
