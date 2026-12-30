# Achaque mate

Juego de gestión y humor para el navegador. Montas residencias de mayores en ocho pueblos y curas achaques que no salen en ningún manual: el cardado que crece con cada cumplido, la rodilla que anuncia lluvia o la croquetitis.

![Portada del juego](capturas/portada.jpg)

**Jugar:** https://javiergonzalezmartinez.github.io/residencia-sim/

También funciona sin conexión a un servidor: descarga el repositorio y abre `index.html`.

## Qué hay dentro

- **Ocho pueblos** en un mapa, cada uno con su paisaje, sus objetivos, hasta tres estrellas y algo nuevo que aprender. Al terminar dos se abre un solar propio, sin objetivos.
- **Diez achaques** que se ven en el personaje. Primero hay que averiguar qué tiene en la consulta y después pasarlo por la máquina que toca.
- **Veintidós salas** del tamaño que quieras: se estiran por las esquinas y la puerta se pone donde convenga.
- **Plantilla con carácter:** cinco oficios y ocho manías. Se puede coger a alguien y soltarlo donde haga falta.
- **Sucesos:** autobuses averiados, bostezos contagiosos, palomas, inspecciones, viento de levante y un competidor que intenta llevarse a tu gente.
- **Siete inventos**, personajes propios con su petición y música que se compone sola.

![Una partida avanzada](capturas/partida.jpg)

## Cómo se juega

| | Móvil | Ordenador |
|---|---|---|
| Mover el mapa | Un dedo | Arrastrar o flechas |
| Acercar | Dos dedos | Rueda, `+` y `-` |
| Ver a alguien o una sala | Tocar | Clic |
| Coger a alguien de la plantilla | Mantener el dedo | Mantener el clic |
| Girar y construir | Botones | `R` e Intro |
| Parar y cambiar el ritmo | Botones | Espacio y `1` a `4` |

Reme, la recepcionista, dice en cada momento qué hace falta. Al tocar su bocadillo te lleva al sitio.

La partida se guarda sola en el navegador. No se envía nada a ningún sitio.

![El juego en el móvil](capturas/movil.jpg)

## Cómo está hecho

JavaScript sin bibliotecas, sin compilar y sin imágenes: personajes, salas, retratos y música se generan con código. Lo único externo son dos tipos de letra de Google Fonts.

| Archivo | Qué hace |
|---|---|
| `js/datos.js` | Salas, achaques, pueblos, personajes y textos. Lo primero que tocar para añadir contenido |
| `js/muebles.js` | Amuebla cada sala según su tamaño y la puerta |
| `js/motor.js` | Las reglas. No toca la pantalla y se puede ejecutar en Node |
| `js/dibujo.js`, `js/escena.js` | Dibujo isométrico, cámara, luces y efectos |
| `js/retratos.js`, `js/pueblos.js` | Retratos de los personajes y mapa |
| `js/musica.js` | Guitarra, palmas y sonidos |
| `js/juego.js` | Pantallas y controles |

## Pruebas

```sh
node --test tests/motor.test.js
```

Entre otras cosas, un jugador automático que sigue los consejos de Reme termina los ocho pueblos. Para verlo jugar mes a mes: `node tests/bot.js 0` (del 0 al 7).

## Créditos

Homenaje a los juegos de gestión hospitalaria de los noventa. Personajes, textos, dibujos y música son originales. Los pueblos, las personas y las cifras son inventados.
