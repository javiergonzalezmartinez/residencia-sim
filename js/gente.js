/* La gente: la plantilla que se puede contratar, los vecinos que llegaron después y lo que queda de cada uno.
   Solo textos. Se suma a datos.js y cosas.js. */
(() => {
  'use strict';
  const D = typeof Datos !== 'undefined' ? Datos : require('./datos.js');

  // ---------- Plantilla: [nombre, lo que se lee al contratar, lo que cuenta cuando coge confianza] ----------
  const PLANTILLA = {
    aux: [
      ['Nacho Calatrava', 'Dejó la banca por esto. Dice que aquí los números saludan.', 'Todavía cuadra la caja del parchís. Falta un céntimo desde marzo y no duerme.'],
      ['Noelia Gallardo', 'Se sabe el nombre de todos los nietos y el de sus perros.', 'Lleva una libreta con los cumpleaños. El suyo no lo ha apuntado, a ver si alguien cae.'],
      ['Hugo Morales', 'Usa tiritas de dinosaurios. Las normales, según él, no curan igual.', 'El tricerátops lo reserva para casos graves. Se lo ha puesto a sí mismo dos veces.'],
      ['Triana Vela', 'Canta mientras hace camas. Las esquinas le salen a compás.', 'Grabó un disco a los nueve años. Vendió tres copias, todas a su tía.'],
      ['Samuel Pavón', 'Fue mimo. No quiere hablar de ello.', 'Un martes, sin avisar, hizo lo de la pared. Aplaudió todo el pasillo.'],
      ['Fátima Cantos', 'Dobla una manta en cuatro segundos. Está grabado.', 'Aprendió con cinco hermanos pequeños y una sola manta.'],
      ['Gorka Sotelo', 'Levanta un sofá con una mano. Luego le pide perdón al sofá.', 'Fue campeón de su valle arrastrando piedras. A la mejor le manda una postal cada verano.'],
      ['Celia Barea', 'Encuentra cualquier par de gafas en menos de un minuto.', 'Las suyas las perdió en 2018. Las que lleva son de alguien que tampoco las encuentra.'],
      ['Iván Rincón', 'Llega siempre cinco minutos antes de llegar tarde.', 'El reloj era de su abuelo. Atrasa, y no piensa arreglarlo.'],
      ['Leire Zambrano', 'Habla bajito. Se la oye mejor que a nadie.', 'Trabajó en una biblioteca con eco. Salió hablando así.'],
      ['Omar Bernal', 'Hace trenzas, lazos y nudos marineros. A veces, a la vez.', 'Iba para marino, pero se mareaba en el puerto.'],
      ['Rosa Peñalver', 'Tiene cinco hijos y dice que venir a trabajar es descansar.', 'Los cinco han pasado por aquí a merendar. Ninguno se quería ir.'],
      ['Bruno Lobato', 'Reparte las meriendas en rima.', 'Guarda un cuaderno con todos sus versos. Tratan de yogures.'],
      ['Yolanda Merino', 'Treinta años en esto. Ya no la asusta nada, salvo las palomas.', 'Fue una sola paloma, en una boda. No da más detalles.'],
      ['Adrián Cortés', 'Saca a bailar a quien lleva andador. El andador también baila.', 'Daba clases de salón. Dejó el salón y se quedó con la gente.'],
      ['Nerea Carrasco', 'Pregunta «¿cómo estamos?» y espera la respuesta.', 'Una vez tardaron dos horas en contestarle. Se sentó.'],
      ['Jaime Ortuño', 'Se ríe de los chistes antes de que acaben.', 'Los apunta. Va por el tercer tomo y el primero ya era malo.'],
      ['Carmela Valle', 'Remata los crucigramas de los demás. En silencio y a boli.', 'El autor de los crucigramas le escribió para rendirse.']
    ],
    san: [
      ['Lucía Galván', 'Tiene letra de médico y se la lee en voz alta a quien haga falta.', 'Fue dos años a clases de caligrafía. No sirvieron, pero hizo amigos.'],
      ['Marcos Peña', 'Tiene tres diplomas y una planta muerta.', 'La planta se llama Esperanza. Sigue regándola.'],
      ['Elena Pimentón', 'Calienta el fonendo antes de usarlo. Es famosa por eso.', 'Lo lleva en el bolsillo con un huevo duro recién hecho. Luego se come el huevo.'],
      ['Raúl Cantero', 'Acierta la tensión a ojo. Después la toma, por educación.', 'También acierta el signo del zodiaco. Eso no lo pone en el informe.'],
      ['Irene Salvatierra', 'Fue la primera de su promoción. Eran dos.', 'El segundo es su marido. Lo recuerda en las cenas.'],
      ['Álvaro Montes', 'Explica cada achaque con plastilina.', 'Una rodilla le salió tan bien que está en un museo pequeño.'],
      ['Sara Linares', 'No se pone nerviosa. Una vez bostezó en mitad de una tormenta.', 'Solo le tiembla la mano cuando corta tarta.'],
      ['Martín Escudero', 'Receta paseos. Funcionan casi siempre.', 'Él no pasea. Lo reconoce y cambia de tema.'],
      ['Aurora Cid', 'Escucha el corazón y te dice si lleva ritmo.', 'Toca los bongos en un grupo que todavía busca nombre.'],
      ['Víctor Olmedo', 'Mira tres veces antes de decir nada. Luego acierta.', 'Con las películas hace lo mismo. Su familia ya no le espera para comentarlas.'],
      ['Blanca Quesada', 'Lleva caramelos en la bata. Uno por persona y sin excepciones.', 'Hay una excepción. No dirá quién.'],
      ['Elías Navarro', 'Estudió en tres idiomas y se equivoca en los tres.', 'Sueña en un cuarto que nadie ha identificado.'],
      ['Pilar Montoro', 'Dejó un hospital enorme porque nadie se sabía su nombre.', 'Aquí se lo saben todos. También el de su madre.'],
      ['Daniel Ferrer', 'Mira la garganta a todo el mundo, por costumbre.', 'Así conoció a su novia, en un ascensor.']
    ],
    man: [
      ['Marta Sotomayor', 'Arregla lo que sea con cinta. Lo que no, con dos cintas.', 'Su coche es cinta en un setenta por ciento. Ha pasado la inspección.'],
      ['Quique Molina', 'Habla con las plantas. Dice que la de la entrada le contesta.', 'Están enfadados. Espera que la planta dé el primer paso.'],
      ['Olga Ramírez', 'Abre un motor y le sobran piezas. Después funciona mejor.', 'Con lo que ha ido sobrando se está montando una moto.'],
      ['Julián Tejero', 'Barre hacia dentro. Según él, así entra la suerte.', 'Un año barrió hacia fuera y perdió el autobús tres veces.'],
      ['Rebeca Soto', 'Fue fontanera de barcos. El ruido del agua la duerme.', 'En casa deja un grifo goteando. Tiene una planta debajo, que está enorme.'],
      ['Santi Herrero', 'Silba siempre la misma canción. Nadie sabe cómo acaba.', 'Él tampoco. Por eso sigue.'],
      ['Vicky Alarcón', 'Lleva el llavero más grande de la comarca.', 'Solo usa dos llaves. Las demás le dan seguridad.'],
      ['Emilio Cobo', 'Engrasa las puertas y luego echa de menos el ruido.', 'Dejó una sin engrasar, la del fondo. Va a oírla los viernes.'],
      ['Lola Espinar', 'Pinta sin salirse. Hasta las esquinas quedan agradecidas.', 'De pequeña se salía siempre. Su madre guarda todos los dibujos.'],
      ['Andrés Villar', 'Cambió una bombilla en 2011 y todavía funciona. La visita.', 'Le lleva un paño suave. Nadie más puede tocarla.'],
      ['Mónica Duarte', 'Desmonta despertadores para relajarse.', 'Los vuelve a montar. Ahora suenan cuando uno ya ha descansado.'],
      ['Rubén Castaño', 'Fue jardinero de un laberinto. Tardó en volver.', 'Conoció a su mujer dentro. Buscaban la misma salida.'],
      ['Amaya Robles', 'Sabe de dónde viene cada gotera y qué quiere.', 'A una le puso nombre. Cuando por fin la arregló, guardó el cubo.']
    ],
    art: [
      ['Jorge Farruco', 'Toca la guitarra con los ojos cerrados y la puerta abierta.', 'Afina un poco bajo, como su abuelo. Lo hace a propósito.'],
      ['Estrella Reyes', 'Bailó en seis tablaos. Dos siguen en pie.', 'De los otros cuatro guarda una astilla de cada uno.'],
      ['Toni Bambalina', 'Hizo de árbol en todas las funciones del colegio.', 'A los treinta le dieron una frase. Se puso tan contento que la dijo dos veces.'],
      ['Candela Ríos', 'Canta boleros a las plantas. Han crecido torcidas, de sentimiento.', 'Su mayor éxito fue una nana. Nadie la ha oído entera.'],
      ['Félix Cascabel', 'Fue payaso. Los niños se reían y los mayores, más.', 'Lleva la nariz en el bolsillo, por si hace falta.'],
      ['Manuela Ortega', 'Enseña a bailar sentado. Nadie se queda en la silla.', 'Se rompió una pierna y dio la clase igual. De ahí salió el método.'],
      ['Ginés Palomo', 'Su acordeón es más viejo que él, y lo sabe.', 'Lo ganó a las cartas. A veces lo presta para que no se aburra.'],
      ['Azucena Lozano', 'Pinta retratos. A todos les quita diez años y una preocupación.', 'El suyo lleva años empezado. Dice que todavía no se ve.'],
      ['Rafa Tormo', 'Cuenta chistes larguísimos. El final es lo de menos.', 'Tiene uno que dura cuatro días. Se lo piden mucho.'],
      ['Mila Candil', 'Trabajó de eco en un teatro pequeño.', 'Cuando está contenta repite el final de las frases. De las frases.']
    ],
    coc: [
      ['Charo Puchero', 'Cocina para seis, sean cuantos sean. Siempre sobra.', 'En su casa eran once. También sobraba.'],
      ['Basilio Laurel', 'Pone laurel en todo. En el postre se contiene.', 'Casi siempre.'],
      ['Hortensia Caldera', 'Prueba la sopa, se queda callada y solo entonces sonríe.', 'La receta es de su madre. Le falta un ingrediente y lo confiesa cada vez que la sirve.'],
      ['Iñaki Larrea', 'Hace la tortilla con cebolla. No admite preguntas.', 'Una vez la hizo sin cebolla, por amor. No salió bien ninguna de las dos cosas.'],
      ['Sole Almendros', 'Dejó un restaurante con estrella porque allí nadie rebañaba.', 'Guarda la estrella en el cajón de los cubiertos.'],
      ['Paulino Marmita', 'Aprendió con su abuela, que no aprobaba nada.', 'El día que aprobó unas lentejas, llamó a toda la familia.'],
      ['Gloria Candelaria', 'Fríe de oído. Cuando la croqueta canta, la saca.', 'Reconoce una buena bechamel por el silencio de la mesa.'],
      ['Kike Albahaca', 'Cultiva hierbas en botas viejas. El tomillo calza un 43.', 'La hierbabuena era de su padre. Las botas también.'],
      ['Nuria Cazorla', 'Escribe el menú en verso. El jueves no rima.', 'Lleva cuatro años con el jueves. Ya no le importa el menú, es personal.']
    ],
    con: [
      ['Ramiro Curvas', 'Conduce como si llevara una tarta. A veces la lleva.', 'Fue pastelero veinte años. Ni una guinda fuera de su sitio.'],
      ['Teresa Arcén', 'Se sabe todos los baches y saluda a los importantes.', 'Taparon uno en primavera. Sigue esquivándolo.'],
      ['Abel Carretero', 'Llevó el autobús del colegio. Nada le distrae.', 'Aún cuenta cabezas en los semáforos, aunque vaya solo.'],
      ['Merche Olivares', 'Da una vuelta de más a la rotonda si el paisaje lo merece.', 'Su récord son siete. Había almendros en flor.'],
      ['Lino Faro', 'Llega siempre. No siempre por donde le dicen.', 'Se compró un mapa y descubrió que llevaba años yendo bien.'],
      ['Begoña Prado', 'Pone la radio bajita y deja que cada parada elija canción.', 'La de la última parada es siempre la misma. Ya la canta el motor.']
    ]
  };
  // Para quien llegue cuando ya no quede nadie de la lista
  const BIOS = ['Trae su propia taza. Nadie más puede usarla.', 'Se ofrece para todo y hace la mitad. Es bastante.', 'Nunca ha perdido unas gafas. Ajenas.', 'Hace un café discutible, pero lo hace.', 'Corre poco, pero no para.', 'Archiva hasta la lista de la compra.', 'Opina que el silencio está sobrevalorado.', 'Tiene mano con las familias difíciles. Viene de una.', 'Saluda a las máquinas al entrar, por si acaso.', 'Viene en bicicleta y se va andando. Luego vuelve a por la bicicleta.', 'Colecciona bolígrafos prestados.', 'Sabe silbar con dos dedos y no abusa.', 'Juega al ajedrez por correo. Va ganando desde 2016.', 'Lleva paraguas en agosto. Acertó una vez.', 'Se sabe el reglamento de memoria y se salta la página nueve.', 'Fue de vacaciones a su propio pueblo. Repetirá.', 'Cuenta hasta tres antes de contestar. Se le ve contar.', 'Le caen bien los lunes. Nadie sabe por qué.', 'Prometió no traer bizcocho. Ha traído bizcocho.', 'Aplaude cuando aterriza el ascensor.', 'Pide perdón a las puertas automáticas.', 'Guarda los lazos de todos los regalos. De todos.'];

  // ---------- Reseñas y megafonía: más, para que no suenen siempre las mismas ----------
  const R = D.RESENAS;
  R[5].push('«Fuimos una hora y salimos de noche.»', '«Mi abuela me ha dicho que la próxima vez avise, que tiene agenda.»', '«Huele a colonia y a guiso. Así olía mi infancia.»', '«Saben cómo se llama mi perro. Yo no se lo he dicho a nadie.»', '«Mi tío ha engordado dos kilos y ha hecho tres amigos.»', '«Mi madre canta. No la oía cantar desde el 94.»', '«Llevé una tarta y volví con dos.»', '«Nos echaron a las nueve. Con cariño, pero nos echaron.»', '«Mi padre me ha ganado al dominó. Vuelvo el domingo a por la revancha.»', '«La recepcionista me ha regañado por venir poco. Tiene razón.»', '«Mis hijos han pedido quedarse. Tienen seis años.»', '«Mi suegra me ha sonreído. Algo están haciendo bien.»', '«Le pregunté si necesitaba algo. Dijo que más tardes.»', '«Busqué algo de lo que quejarme. Me ofrecieron ayuda para buscarlo.»', '«Vine de visita y acabé pelando patatas. Repetiré.»', '«Mi abuelo ya no pregunta cuándo se va. Pregunta cuándo vuelvo.»');
  R[4].push('«Todo perfecto. Quito una porque se acabaron las croquetas.»', '«Me dieron un caramelo y un consejo. Solo había pedido el caramelo.»', '«Mi padre ronca igual, pero más contento.»', '«La quinta estrella la pondré cuando mi madre me deje hablar.»', '«Muy bien. El bingo, eso sí, está amañado.»', '«Sofá comodísimo. Me desperté a las siete.»', '«Nos enseñaron la casa entera. Dos veces. La segunda, mi tía.»', '«Casi perfecto. El café necesita vacaciones.»', '«Me perdí por el pasillo y acabé en clase de baile. No me quejo.»', '«Mi abuela ya no me llama a las siete. Me llama a las nueve, que antes está ocupada.»', '«El de la guitarra se sabe tres canciones. Pero qué tres.»');
  R[3].push('«Ni bien ni mal. Hacía bueno.»', '«Esperaba menos. También esperaba más.»', '«Mi hermano dice que cuatro. Mi hermana, que dos. Aquí estamos.»', '«La visita, normal. Aparcar, una aventura.»', '«Regular tirando a merienda.»', '«Mi madre dice que está bien. Lo dice mirando a otro lado.»', '«Cumple. Como mi cuñado.»');
  const mas = (n, o) => { for (const k in o) R[n][k] = [R[n][k], ...o[k]]; };
  mas(2, { pie: ['«Una hora de pie. Me sé el pasillo de memoria.»', '«Nos hemos turnado una silla entre cuatro. Ha habido votación.»', '«Vine con tacones. No volverá a pasar.»'], mugre: ['«Se me ha pegado un zapato. Todavía está allí.»', '«Hay una mancha con forma de Portugal. Lleva tiempo.»', '«Mi hijo ha escrito su nombre en la mesa. Con el dedo.»'], cara: ['«Le pregunté qué tal y miró por la ventana.»', '«Me pidió un libro, una manta y otra residencia.»', '«Estaba deseando que nos fuéramos para poder quejarse a gusto.»'], espera: ['«Me dio tiempo a leer el tablón entero. El menú es viejo.»', '«Cuando salió, ya me había hecho amiga de la maceta.»', '«Esperé lo que dura una película. Sin película.»'], comida: ['«La sopa estaba fría y de mal humor.»', '«Le pregunté qué había comido y dijo que sí.»', '«El flan no temblaba. Yo, un poco.»'] });
  mas(1, { pie: ['«He visitado a mi madre en posición de firmes.»', '«Dos horas de pie. Mi rodilla va a escribir su propia reseña.»'], mugre: ['«Al final limpié yo. Lo digo para que lo sepan.»', '«Traje flores y se las di al suelo, que le hacían más falta.»'], cara: ['«Tenía la maleta hecha. Por si acaso, dijo.»', '«No dijo ni una palabra. En mi familia eso es grave.»'], espera: ['«Llegué en manga corta y me fui con abrigo.»', '«Me han salido canas esperando. Al menos ya doy el perfil.»'], comida: ['«He visto la lenteja. Una.»', '«El menú decía “sorpresa” y era verdad.»'] });
  D.MEGA.push('Quien haya ganado al mus, que deje ya de dar la vuelta al ruedo.', 'Se ha perdido un sitio en la cola. Su dueño lo describe como «el mío».', 'La fiesta sorpresa del sábado es el sábado. Disimulen.', 'Hay un paraguas en recepción. Lleva aquí desde que no llueve.', 'La gimnasia de silla cambia de sala. Las sillas, también.', 'Se recuerda que el jardín es de todos y el geranio, de Reme.', 'Quien ha contado el final de la novela, que hoy no salga.', 'El coro ensaya a las seis. Quedan avisados.', 'Ha llegado pan caliente. Sin carreras, por favor. Eso es una carrera.', 'El bastón con luces no es un juguete. Reme ya lo ha devuelto.', 'Ha aparecido una carta de amor sin firmar. Hay once voluntarios.', 'Se busca cuarta persona para el dominó. Imprescindible paciencia.', 'La hora de la siesta no se negocia. La de despertar, un poco.', 'Las zapatillas del pasillo llevan tres días solas. Recójanlas, que da pena verlas.', 'El médico dice que anden. Reme dice que por lo fregado, no.', 'Han llamado preguntando por «el guapo». Se ruega no acudir en grupo.', 'El bizcocho era para la merienda. Era.', 'Gracias a quien arregló el reloj. Ahora acierta dos veces al día.', 'En el pasillo largo, los andadores tienen preferencia.', 'Mañana, foto de grupo. Quien no quiera salir, detrás de la maceta.', 'El gato ha elegido sofá. Disculpen las molestias.', 'Hay clase de móvil. La da un nieto de ocho años con mucha paciencia.', 'Quedan tres natillas. No es una amenaza, es información.');
  D.QUEJAS.push('He hecho amigos en esta cola. Ya nos hemos enfadado.', 'Cuando me puse aquí, esto era campo.', 'Si lo llego a saber, traigo merienda.', '¿Hay cola para quejarse de la cola?', 'Que alguien cuente algo. Que no sea lo de ayer.', 'Se me ha curado solo y ahora tengo otra cosa.', 'He avanzado una baldosa. Habrá que celebrarlo.');

  // ---------- Nombres de residentes ----------
  D.NM.push('Baldomero', 'Ramiro', 'Nicanor', 'Gregorio', 'Emeterio', 'Hilario', 'Pascual', 'Santiago', 'Vicente', 'Jacinto', 'Cipriano', 'Abelardo', 'Rogelio', 'Valentín', 'Fulgencio', 'Arturo', 'Macario', 'Blas', 'Isidoro', 'Leocadio');
  D.NF.push('Josefa', 'Teresa', 'Asunción', 'Fuensanta', 'Candelaria', 'Manuela', 'Visitación', 'Adela', 'Trinidad', 'Petra', 'Aurelia', 'Virtudes', 'Felisa', 'Catalina', 'Rosalía', 'Esperanza', 'Herminia', 'Casilda', 'Ascensión', 'Leonor');
  D.AP.push('Alcántara', 'Benítez', 'Cabello', 'Durán', 'Escobar', 'Fuentes', 'Guerrero', 'Hidalgo', 'Luque', 'Maldonado', 'Navas', 'Osuna', 'Palacios', 'Quintero', 'Robledo', 'Salazar', 'Toledo', 'Vargas', 'Zurita');

  // ---------- Dieciocho vecinos más. Van detrás de los treinta de cosas.js, y el orden importa ----------
  D.VECINOS.push(
    ['La esquina más recta del parador', 'Dobló sábanas cuarenta años. Vienen de fuera a ver una.'], ['Heladera de la sierra', 'Abría en enero. Vendía poco, pero no se le derretía nada.', 1], ['Arbitraje internacional de futbolín', 'Sacó roja a un portero de madera. Cumplió la sanción entera.'], ['Intérprete de comidas familiares', 'Traducía lo que decía una suegra. Evitó tres divorcios y un testamento.'], ['Relojero impuntual', 'Arreglaba los relojes de todo el pueblo. El suyo iba por libre.', 0],
    ['La colección se acabó sola', 'Reunió todas las monedas de chocolate del mundo. Luego vino una tarde mala.'], ['Orquesta de una sola persona', 'Bombo, acordeón y platillos. Discutía con la sección de viento.'], ['Cartógrafa de atajos', 'Dibujó todos los de la comarca. Pasan por casa de su prima.', 1], ['Quien subía el puente', 'Era levadizo y no pasaban barcos. Lo subía para que la gente charlara.'], ['Jurado de dos mil paellas', 'Solo aprobó una. Era la suya.'],
    ['Fotógrafa de bodas ajenas', 'No la invitaban. Sus fotos eran las únicas con los novios riéndose.', 1], ['Cazador de mariposas sin gafas', 'Nunca cazó ninguna. Tiene una colección magnífica de hojas.', 0], ['Habló con un astronauta', 'Por radio, una noche. Le preguntó si allí hacía falta chaqueta.'], ['Vendía enciclopedias hasta la G', 'Solo le dieron siete tomos. Sabe muchísimo de faisanes.'], ['Domador de canarios', 'Cinco canarios y un trapecio. Había que sentarse muy cerca.', 0],
    ['El botijo para zurdos', 'Lo patentó. Al día siguiente alguien giró uno normal.'], ['Quien subía la luna', 'En un teatro, con una polea. Una noche no la bajó y nadie quiso irse.'], ['Submarinista de pantano', 'Buscaba un pueblo sumergido. Encontró el bar. Estaba cerrado.']
  );
  D.AFICION.push(
    ['sabana', 'una sábana doblada en 1969. No se abre'], ['helado', 'el cucurucho de cartón que presidía el puesto'], ['futbolin', 'un futbolín de mesa, con un portero castigado'], ['bandera', 'una bandera blanca con manchas de gazpacho'], ['cuco', 'un reloj de cuco que sale cuando quiere'],
    ['monedas', 'la hucha de las monedas de chocolate, vacía'], ['bombo', 'el bombo, con los platillos encima'], ['mapa', 'el mapa de los atajos, lleno de migas'], ['palanca', 'la palanca del puente. Mejor no tocarla'], ['paella', 'la única paellera que aprobó'],
    ['camara', 'una cámara con un carrete a medias'], ['red', 'el cazamariposas y una hoja muy bonita'], ['radio', 'la emisora, siempre encendida y bajita'], ['tomos', 'la enciclopedia, de la A a la G'], ['jaula', 'la jaula con la puerta abierta. El canario vuelve a comer'],
    ['botija', 'el botijo con asa para zurdos'], ['luna', 'la luna del teatro, que da un poco de luz'], ['escafandra', 'la escafandra, con un geranio dentro']
  );

  // ---------- Despedidas: [lo que deja, cómo lo recuerda la casa]. Mismo orden que VECINOS. Aquí no hay chistes ----------
  const ADIOS = [
    ['el despertador', 'A las cuatro ha sonado su reloj. Nadie lo ha apagado hasta que ha terminado.'], ['el sombrero', 'En el salón han puesto su película. Esta vez, alguien ha encontrado una foto de frente.'], ['el balón', 'Alguien ha dejado su balón en el jardín, en el punto exacto. El viento no lo ha movido.'], ['la saca de cartas', 'Hay un buzón nuevo en recepción. Está lleno de postales para ella.'], ['la copa', 'La partida de los jueves sigue. Le guardan la silla y la baraja.'],
    ['la guitarra', 'Han cantado su bolero entero. Todos se sabían el final.'], ['el patito', 'Han venido todos sus hermanos. Se han hecho sitio, como siempre.'], ['el proyector', 'Han puesto una película en el salón y la han visto hasta el final.'], ['el tomate', 'Había dejado semillas para todos, en sobres, con el nombre de cada uno.'], ['el faro', 'Su faro se queda encendido, por si pasa alguien.'],
    ['el flotador', 'Ha venido el alcalde. Dice que todo lo que sabe de flotar lo aprendió aquí.'], ['la máquina de coser', 'Casi todos llevan puesto algo que cosió ella. Se han dado cuenta al mirarse.'], ['el globo terráqueo', 'Ha llegado una carta de Australia. La han leído en voz alta, despacio.'], ['la campana', 'Han tocado las campanas del pueblo, una a una. Afinadas.'], ['la corona', 'La corona preside hoy el comedor. Reina titular.'],
    ['el volante', 'Han hecho su camino favorito, el más largo. Nadie ha preguntado cuánto faltaba.'], ['el bote de tapones', 'Cada uno ha echado un tapón en su bote. Ya no hace falta contarlos.'], ['la chistera', 'Sus nietos han pedido que nadie cuente nunca el truco. Prometido.'], ['el tren', 'A su hora, por megafonía, han leído todas las estaciones de su línea.'], ['las maletas', 'Han subido sus maletas una última vez. Despacio, como le gustaba.'],
    ['la máquina de escribir', 'Había dejado escrito su texto. Empieza así: «Me lo he pasado muy bien».'], ['la bicicleta', 'Han dado la vuelta al pueblo todos juntos, los cuatro kilómetros, sin prisa.'], ['a Ramón', 'Ramón tiene flor fresca. Se turnan para ponérsela.'], ['el teléfono', 'Han llamado los dos que unió. Han estado un rato en la línea, sin decir nada.'], ['la oveja', 'Anoche costaba dormir. Alguien empezó a contar en voz alta y siguieron todos.'],
    ['las llaves', 'Del tercero izquierda no contó nada. Cumplió su palabra.'], ['el gramófono', 'Ha sonado su gramófono y han bailado los que podían. El ministro ha mandado flores.'], ['el semáforo', 'Su semáforo se ha quedado un buen rato en verde.'], ['la rueda de churros', 'El domingo hubo churros para todos. Los hicieron sin mirar, como él.'], ['la urna', 'Han votado un nombre para el banco de la entrada. Ha sido por unanimidad.'],
    ['la sábana', 'Su cama se ha quedado hecha. Nadie quiere deshacer la esquina.'], ['el cucurucho', 'Han abierto la ventana y han repartido helado. Hacía frío y ha dado igual.'], ['el futbolín', 'La última partida ha acabado en empate. Lo ha decidido el público.'], ['la bandera blanca', 'Han comido todos en la misma mesa y se han entendido muy bien.'], ['el cuco', 'El cuco ha salido a su hora por primera vez.'],
    ['la hucha', 'Esta mañana había una moneda de chocolate en cada mesilla.'], ['el bombo', 'Han tocado sus canciones entre todos. Han hecho falta nueve personas.'], ['el mapa', 'En su mapa había un camino marcado hasta esta casa. Era el más largo de todos.'], ['la palanca', 'Hoy la gente se ha parado en el pasillo a hablar. Un buen rato.'], ['la paellera', 'El domingo hubo arroz con su receta. Aprobado, y con nota.'],
    ['la cámara', 'Han encontrado una foto que nadie conocía. Sale ella, riéndose.'], ['el cazamariposas', 'Esta tarde había algo amarillo volando en la puerta. Era una mariposa.'], ['la emisora', 'A medianoche han encendido su radio y han dado las buenas noches.'], ['la enciclopedia', 'Han conseguido los tomos que faltaban. Leen una página cada tarde.'], ['la jaula', 'Los canarios han venido a la ventana. Los cinco.'],
    ['el botijo', 'Su botijo ha pasado hoy de mano en mano, por la izquierda.'], ['la luna', 'Han subido la luna y esta noche no la baja nadie.'], ['la escafandra', 'En la mesa del rincón hay dos cafés servidos. Los paga la casa.']
  ];
  // Lo que escribe la familia un mes después
  const CARTAS = ['«Nos contaba por teléfono qué había comido y con quién. Nunca dijo que se aburriera. Gracias».', '«En su mesilla encontramos una lista de nombres. Eran los vuestros».', '«Al principio hablaba de volver a casa. Un día empezó a llamar casa a esto».', '«Su habitación olía a colonia y a merienda. Nos gustaba mucho ir».', '«En la última llamada se oían risas detrás. Nos quedamos con eso».', '«Nos pidió que os diéramos las gracias uno por uno. Sois muchos, así que os escribimos».'];

  Object.assign(D, { PLANTILLA, BIOS, ADIOS, CARTAS });
  if (typeof module !== 'undefined') module.exports = D;
})();
