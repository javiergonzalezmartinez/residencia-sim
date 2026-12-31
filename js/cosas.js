/* Más contenido: excursiones, fiestas, minijuegos, vecinos de álbum, logros y retos de la semana. */
(() => {
  'use strict';
  const D = typeof Datos !== 'undefined' ? Datos : require('./datos.js');

  // ---------- Excursiones ----------
  const DESTINOS = {
    playa: { n: 'La playa', de: 'de la playa', coste: 300, regalo: 'caracola', d: 'Sombrilla, silla y vigilancia del que entra al agua. Sin gorras, vuelven como gambas.', v: 'arena en sitios que no sabían que tenían' },
    mercadillo: { n: 'El mercadillo', de: 'del mercadillo', coste: 150, regalo: 'botijo', d: 'Barato. Lo caro es sacarlos de allí.', v: 'tres bolsas por cabeza y ninguna factura' },
    romeria: { n: 'La romería', de: 'de la romería', coste: 400, regalo: 'carreta', d: 'Polvo, coplas y carreta. Da mucha fama.', v: 'los zapatos perdidos y la voz también' },
    museo: { n: 'El Museo de la Croqueta', de: 'del Museo de la Croqueta', coste: 250, regalo: 'croquetona', d: 'Cuarenta salas y una tienda. Quien va, cocina mejor un mes.', v: 'hambre y mucha cultura' }
  };
  // Lo que puede pasar a mitad de camino. b: lo que ocurre si sale bien o mal la segunda opción
  const PERCANCES = {
    regateo: { en: ['mercadillo', 'romeria'], ti: 'Sigue regateando', tx: n => `${n} lleva una hora regateando por una alfombra. El vendedor ha pedido un psicólogo.`, op: [['Comprar la alfombra (200 €)', { caja: -200, regalo: 'alfombra', sat: 6, tx: 'Alfombra comprada. Dice que vuela.' }], ['Esperar a que se rinda uno', { p: .5, b: { regalo: 'alfombra', sat: 10, tx: 'Se la han regalado con tal de que se fuera.' }, m: { sat: -5, tarde: 6, tx: 'Han perdido una hora y la dignidad.' } }]] },
    otrobus: { en: ['playa', 'mercadillo', 'museo', 'romeria'], ti: 'Se ha subido a otro autobús', tx: n => `${n} se ha equivocado de autobús. Ahora va camino de un congreso de dentistas.`, op: [['Ir a buscarle en taxi (150 €)', { caja: -150, sat: 4, tx: 'Ha vuelto con un cepillo de regalo.' }], ['Que lo traigan los dentistas', { p: .6, b: { fama: 4, sat: 8, tx: 'Ha dado la charla de clausura. Le han aplaudido en pie.' }, m: { fama: -2, sat: -4, tx: 'Los dentistas han escrito una carta. Con buena letra, eso sí.' } }]] },
    pieza: { en: ['museo'], ti: 'La pieza número 14', tx: n => `${n} se ha comido la pieza número 14 del museo. Era de 1962.`, op: [['Pagarla (350 €)', { caja: -350, fama: 2, tx: 'El museo agradece la honradez y ofrece un antiácido.' }], ['Decir que era arte efímero', { p: .55, b: { fama: 5, sat: 6, tx: 'La crítica habla de «la digestión del año».' }, m: { caja: -600, fama: -2, tx: 'No ha colado. Han cobrado la croqueta y la vitrina.' } }]] },
    agua: { en: ['playa'], ti: 'No quiere salir del agua', tx: n => `${n} dice que de ahí no sale hasta septiembre.`, op: [['Prometerle un helado (40 €)', { caja: -40, sat: 9, tx: 'Ha salido antes de terminar la frase.' }], ['Esperar a la marea', { p: .5, b: { sat: 12, tx: 'La marea ha hecho su trabajo y todos han merendado mirando al mar.' }, m: { tarde: 7, sat: -4, tx: 'La marea subía. No bajaba.' } }]] },
    reina: { en: ['romeria'], ti: 'Se ha hecho con la carreta', tx: n => `${n} se ha sentado en la carreta principal y saluda como la realeza.`, op: [['Dejar que reine', { p: .6, b: { fama: 6, sat: 12, tx: 'Ha salido en el cartel del año que viene.' }, m: { caja: -300, sat: 6, tx: 'Ha nombrado tres condes y hay que invitarlos.' } }], ['Bajar con dignidad', { sat: 3, tx: 'Ha abdicado a cambio de una rosquilla.' }]] },
    mapa: { en: ['playa', 'mercadillo', 'museo', 'romeria'], ti: 'Nadie sabe volver', tx: () => 'El conductor sigue el mapa de 1974. La carretera ahora es un pantano.', op: [['Preguntar a un pastor', { p: .65, b: { sat: 7, tx: 'El pastor ha venido hasta la puerta. Con las ovejas.' }, m: { tarde: 6, sat: -3, tx: 'El pastor también se había perdido.' } }], ['Que guíe el más viejo', { sat: 8, tarde: 3, tx: 'Ha acertado a la tercera y va a contarlo hasta Navidad.' }]] }
  };

  // ---------- Fiestas del año: el número es el mes (0, enero) ----------
  const FIESTAS = { 0: 'reyes', 1: 'carnaval', 2: 'torrijas', 4: 'feria', 5: 'sanjuan', 7: 'verbena', 10: 'castanas', 11: 'uvas' };
  const FIESTA_N = { reyes: 'Roscón de Reyes', carnaval: 'Carnaval', torrijas: 'Semana de torrijas', feria: 'La Feria', sanjuan: 'Noche de San Juan', verbena: 'Verbena de agosto', castanas: 'Castañas', uvas: 'Las doce uvas' };
  const DISFRACES = ['corona', 'pirata', 'antenas', 'pollo', 'bruja'];

  // ---------- La función del colegio: apuntar la frase que falta ----------
  const FUNCION = [
    ['«¡Oh, Romeo! ¿Dónde estás, que no te…»', ['«…veo sin gafas?»', '«…llamo a gritos?»', '«…pago el alquiler?»'], 0],
    ['«Mi reino por…»', ['«…una croqueta.»', '«…un caballo.»', '«…el mando de la tele.»'], 1],
    ['«En un lugar de la Mancha, de cuyo nombre…»', ['«…me acuerdo los martes.»', '«…no quiero acordarme.»', '«…hay un cartel.»'], 1],
    ['«Todos los animales entraron en el arca, menos…»', ['«…el que se quedó aparcando.»', '«…los que no cabían.»', '«…la oveja, que es Lucas.»'], 2],
    ['«Y la princesa besó al sapo, y el sapo dijo…»', ['«Croac.»', '«…¡qué manos más frías!»', '«…yo soy el del pan.»'], 0],
    ['«Ser o no ser, esa es…»', ['«…la merienda.»', '«…la cuestión.»', '«…mi hermana.»'], 1],
    ['«Que llueva, que llueva, la Virgen de…»', ['«…la rodilla.»', '«…la Cueva.»', '«…la Nevera.»'], 1],
    ['«Soy un árbol y mi papel es…»', ['«…higiénico.»', '«…muy pequeño, pero lo hago yo.»', '«…reciclado.»'], 1],
    ['«¡Alto! ¿Quién…»', ['«…va!»', '«…se ha comido el decorado!»', '«…eres tú y dónde está Lucía!»'], 0]
  ];
  // Lo que canta Reme en el bingo
  const BINGO = { 1: 'el primero, que siempre cuela', 7: 'el de la suerte, dicen', 11: 'las dos muletas', 13: 'sin comentarios', 15: 'la niña bonita', 22: 'los dos patitos', 33: 'la edad que confiesa Paquita', 44: 'las dos sillitas', 55: 'la guardia civil, que no viene', 66: 'las dos alpargatas', 77: 'las dos banderas', 80: 'mi número favorito', 88: 'las dos calabazas', 90: 'el abuelo' };

  // ---------- Álbum de vecinos: título, historia y, si solo le pega a uno, 0 hombre o 1 mujer ----------
  const VECINOS = [
    ['Quien inventó la siesta con alarma', 'Vendió la patente por un reloj. El reloj no tenía alarma.'], ['Sombrero de repuesto', 'Fue doble de un galán de cine, pero solo de espaldas.', 0], ['El penalti de 1958', 'Lo falló. Todavía explica que el viento soplaba en contra.'], ['Cartera de tres pueblos', 'Leía las postales. Y a veces contestaba.', 1], ['Campeonato mundial de tute', 'Lo ganó en 1971. Jugaban cuatro, y dos eran primos.'],
    ['El bolero que nadie grabó', 'Lo compuso en un tren. El revisor llora al oírlo.'], ['Doce hermanos, un cuarto de baño', 'Sabe esperar como nadie en este mundo.'], ['Acomodadora del Cine Ideal', 'Ha visto el principio de cuatro mil películas y el final de ninguna.', 1], ['El tomate de cinco kilos', 'Salió en el periódico. El tomate, no quien lo plantó.'], ['Farero sin barcos', 'En veinte años pasó uno. Se saludaron.', 0],
    ['Quien enseñó a nadar a un alcalde', 'En una piscina vacía. Hubo que empezar por algo.'], ['Costurera de circo', 'Le cosió el traje al hombre bala. Dos veces.', 1], ['Una carta de Australia', 'La escribe un novio de 1954. Se equivoca de calle, pero llega.'], ['El afinador de campanas', 'Una vez las dejó en fa. El pueblo comió a deshora un año.', 0], ['Reina de las fiestas suplente', 'Nunca hizo falta. Guarda la corona en la nevera, por el pegamento.', 1],
    ['Taxista de Madrid sin mapa', 'Conoce todas las calles y tiene una opinión sobre cada una.'], ['Coleccionista de tapones', 'Tiene catorce mil. Busca el 14.001 y no afloja.'], ['Aprendiz de mago', 'Hizo desaparecer un pollo. El pollo sigue sin aparecer.'], ['Voz de la estación', 'Anunció trenes cuarenta años. Todavía avisa cuando sale al pasillo.'], ['Botones de hotel de lujo', 'Llevó las maletas de una actriz. Pesaban a piedra.'],
    ['Escribió esquelas alegres', 'La familia se quejaba. El difunto, nunca.'], ['La vuelta al pueblo en bicicleta', 'Son cuatro kilómetros. La dio trescientas veces.'], ['Pescó una bota y le hizo sitio', 'Preside la mesilla. Se llama Ramón.'], ['Telefonista de noche', 'Unió a dos enamorados por error. Llevan sesenta años casados.'], ['Contaba ovejas para otros', 'Por turnos, en una pensión. Pagaban poco, pero dormía bien.'],
    ['Portera de finca con secretos', 'Lo sabe todo del tercero izquierda. Y no va a decir más. Bueno, sí.', 1], ['Bailó con un ministro', 'El ministro pisaba. Está documentado.', 1], ['Primer semáforo de la comarca', 'Lo instaló y se quedó mirándolo hasta que cambió. Tres veces.'], ['Maestro churrero', 'Hacía la rueda sin mirar. También la cobraba sin mirar.', 0], ['Se presentó a alcalde', 'Sacó un voto. Sospecha de su mujer, que lo niega.', 0]
  ];

  // Lo que cada vecino guarda en su cuarto: [objeto de detalles.js, cómo se cuenta]. Mismo orden que VECINOS
  const AFICION = [
    ['reloj', 'un despertador que ya no se fía de nadie'], ['sombrero', 'el sombrero de las escenas de espaldas'], ['balon', 'el balón del penalti'], ['cartas', 'una saca con postales sin entregar'], ['trofeo', 'la copa del mundial de tute'],
    ['guitarra', 'la guitarra del bolero'], ['patito', 'un patito de goma, por fin solo suyo'], ['proyector', 'un proyector del Cine Ideal'], ['tomate', 'un descendiente del tomate de cinco kilos'], ['faro', 'un faro en pequeño, encendido por si pasa un barco'],
    ['flotador', 'el flotador del alcalde'], ['costura', 'la máquina que cosió el traje del hombre bala'], ['globo', 'un globo terráqueo con Australia marcada'], ['campana', 'una campana afinada en fa'], ['corona', 'la corona, con más pegamento que oro'],
    ['volante', 'el volante del taxi'], ['tapones', 'un bote de tapones. Falta el 14.001'], ['chistera', 'la chistera. El pollo ha aparecido'], ['tren', 'un tren de juguete que sale a su hora'], ['maletas', 'tres maletas de una actriz que no volvió a por ellas'],
    ['maquina', 'la máquina de escribir de las esquelas alegres'], ['bici', 'la bicicleta de los cuatro kilómetros'], ['bota', 'a Ramón, la bota, con una flor dentro'], ['telefono', 'un teléfono que aún descuelga por si acaso'], ['oveja', 'la última oveja. Las demás están contadas'],
    ['llavero', 'las llaves de todo el bloque, incluido el tercero izquierda'], ['gramola', 'el gramófono del baile con el ministro'], ['semaforo', 'un semáforo. Y lo respeta'], ['churros', 'una rueda de churros recién hecha'], ['urna', 'la urna con su voto']
  ];
  // Nombres con los que nace la residencia; luego se cambia desde la foto
  const CASAS = ['Los Naranjos', 'Villa Croqueta', 'El Patio de Reme', 'La Buena Siesta', 'Las Buganvillas', 'Casa Abanico', 'Los Geranios', 'La Mesa Camilla', 'Villa Bostezo', 'El Rincón del Tute', 'Las Zapatillas', 'Sol y Sombra'];

  // ---------- Decoración de salas ----------
  const PAREDES = { cal: ['Cal', '#fdfbf4'], crema: ['Crema', '#fbedcf'], albero: ['Albero', '#f7d68c'], melon: ['Melocotón', '#fbcfae'], teja: ['Teja', '#e8a88a'], rosa: ['Rosa', '#f8cfe0'], buga: ['Buganvilla', '#e793bb'], lila: ['Lila', '#ddcdf3'], cielo: ['Cielo', '#c3e2f6'], mar: ['Mar', '#9cc9de'], menta: ['Menta', '#cdeedd'], persiana: ['Persiana', '#a5cfb4'] };
  const ZOCALOS = { azul: ['Azul', '#2f66bd'], verde: ['Verde', '#1b7a5e'], buga: ['Buganvilla', '#c2246c'], albero: ['Albero', '#d9931a'], turquesa: ['Turquesa', '#1f97a3'], granate: ['Granate', '#8a2f3f'], negro: ['Negro', '#33404a'], madera: ['Madera', '#a9713a'], nada: ['Sin zócalo', ''] };
  const SUELOS = { roble: ['Roble', '#e8c79a', '#dfb983', 1], nogal: ['Nogal', '#a9764a', '#976339', 1], blanca: ['Tarima blanca', '#efe8dc', '#e2d8c8', 1], barro: ['Barro', '#d98f68', '#cc7f58', 2], ajedrez: ['Ajedrez', '#3d4650', '#f6f3ea', 2], damero: ['Damero azul', '#6f9fd8', '#f4f7fb', 2], agua: ['Verde agua', '#a9dccd', '#e6f5ef', 2], marmol: ['Mármol', '#f3f1ef', '#d9d5dc', 4], hidraulica: ['Hidráulica', '#f7eedd', '#2f66bd', 5], granada: ['Hidráulica roja', '#f7e6d6', '#b5344a', 5], moqueta: ['Moqueta roja', '#b8435a', '#a83850', 0], cesped: ['Césped falso', '#8cc65a', '#6fae45', 6] };
  const CUADROS = { mezcla: 'Variados', marina: 'Marinas', flores: 'Flores', retrato: 'Retratos', gatos: 'Gatos', croqueta: 'La croqueta', plato: 'Platos', abanico: 'Abanicos', maceta: 'Macetas', reloj: 'Relojes', cartel: 'Carteles', nada: 'Pared limpia' };

  // ---------- Logros: la condición recibe la partida y el progreso guardado ----------
  const LOGROS = {
    primero: { n: 'Aquí se queda uno bien', d: 'Termina tu primer pueblo.', si: (S, a) => (a.prog || []).some(Boolean) },
    tierra: { n: 'Toda la comarca', d: 'Termina los ocho pueblos de tierra firme.', si: (S, a) => [0, 1, 2, 3, 4, 5, 6, 7].every(i => (a.prog || [])[i]) },
    isla: { n: 'Lobo de mar', d: 'Termina los cuatro pueblos de la isla.', si: (S, a) => [8, 9, 10, 11].every(i => (a.prog || [])[i]) },
    oro: { n: 'Nueve estrellas', d: 'Consigue tres estrellas en tres pueblos.', si: (S, a) => (a.prog || []).filter(e => e === 3).length >= 3 },
    curas: { n: 'Cien achaques menos', d: 'Cura cien achaques en una partida.', si: S => S.curas >= 100 },
    croqueta: { n: 'Se le pasó el rebozado', d: 'Cura veinte croquetitis en una partida.', si: S => (S.curasPor.croqueta || 0) >= 20 },
    bum: { n: 'Eso no debía sonar así', d: 'Deja que explote una máquina.', si: S => S.cuentas.bum > 0 },
    palomas: { n: 'A volar', d: 'Espanta diez palomas en una partida.', si: S => S.cuentas.palomas >= 10 },
    duelo: { n: 'Mano de santo para la bechamel', d: 'Gana tres duelos de croquetas en una partida.', si: S => S.duelos >= 3 },
    cinco: { n: 'La mejor de internet', d: 'Recibe quince reseñas de cinco estrellas.', si: S => S.fa.cinco >= 15 },
    tuper: { n: 'Control de aduanas', d: 'Requisa cinco túperes sospechosos.', si: S => S.cuentas.tuper >= 5 },
    vecinos: { n: 'Vine a merendar y me quedé', d: 'Tres usuarios del centro de día se quedan a vivir.', si: S => S.cd.vecinos >= 3 },
    viaje: { n: 'No sin mi gorra', d: 'Vuelve de cuatro excursiones distintas.', si: S => Object.keys(S.via.vistos).length >= 4 },
    boda: { n: 'Que se besen', d: 'Celebra una boda.', si: S => S.bodas > 0 },
    uvas: { n: 'Sin atragantarse', d: 'Cómete las doce uvas a tiempo.', si: S => S.cuentas.uvas >= 12 },
    fiestas: { n: 'El alma de la fiesta', d: 'Celebra ocho fiestas en una partida.', si: S => S.fiestas >= 8 },
    torneo: { n: 'Vitrina llena', d: 'Gana un torneo de cada tipo.', si: S => ['bingo', 'petanca', 'domino'].every(k => S.cuentas['t_' + k]) },
    dentadura: { n: 'Pillada por los pelos', d: 'Atrapa cinco dentaduras.', si: S => S.cuentas.dientes >= 5 },
    noche: { n: 'Nevera a salvo', d: 'Manda a la cama a diez paseantes nocturnos.', si: S => S.cuentas.noct >= 10 },
    oido: { n: 'Buen oído', d: 'Termina la historia de un vecino.', si: (S, a) => Object.keys(a.historias || {}).length > 0 },
    cronista: { n: 'Cronista del pasillo', d: 'Termina diez historias de vecinos.', si: (S, a) => Object.keys(a.historias || {}).length >= 10 },
    novela: { n: 'Novela coral', d: 'Termina treinta historias de vecinos.', si: (S, a) => Object.keys(a.historias || {}).length >= 30 },
    duo: { n: 'A medias', d: 'Termina una historia de dos vecinos.', si: (S, a) => Object.keys(a.cruces || {}).length > 0 },
    coro: { n: 'Aquí se conocen todos', d: 'Termina ocho historias de dos.', si: (S, a) => Object.keys(a.cruces || {}).length >= 8 },
    equipo: { n: 'Recursos muy humanos', d: 'Gánate la confianza de veinte personas de la plantilla.', si: (S, a) => Object.keys(a.equipo || {}).length >= 20 },
    estilo: { n: 'Interiorista', d: 'Decora ocho salas a tu gusto en una partida.', si: S => S.salas.filter(o => o.est).length >= 8 },
    lleno: { n: 'No cabe un alfiler', d: 'Ten cuarenta residentes a la vez.', si: S => S.res.length >= 40 },
    rico: { n: 'Debajo del colchón', d: 'Junta 100.000 €.', si: S => S.caja >= 100000 },
    contento: { n: 'De aquí no me mueve nadie', d: 'Ánimo medio de 80 con quince residentes.', si: (S, a, M) => S.res.length >= 15 && M.satisfaccion(S) >= 80 },
    album: { n: 'Memoria de portera', d: 'Descubre quince vecinos del álbum.', si: (S, a) => Object.keys(a.album || {}).length >= 15 },
    semana: { n: 'Cita semanal', d: 'Termina un reto de la semana.', si: (S, a) => !!a.semanas }
  };

  // ---------- Reto de la semana ----------
  const MODS = {
    calor: { n: 'Verano eterno', d: 'Calor todo el año.', m: { siempre: 'calor', tiempo: 1 } }, pobre: { n: 'Bolsillos rotos', d: 'Empiezas con un tercio menos de dinero.', m: { cajax: .67 } }, caros: { n: 'Buenos convenios', d: 'Los sueldos suben un 15 %.', m: { sueldos: 1.15 } },
    prisa: { n: 'Cola en la puerta', d: 'Llega gente a toda prisa.', m: { llegan: 1.7 } }, pares: { n: 'Achaques a pares', d: 'Aparecen casi el doble de achaques.', m: { achx: .58 } }, banco: { n: 'El banco no se fía', d: 'No hay créditos.', m: { nocred: 1 } }, barro: { n: 'Zapatos con barro', d: 'Todo se ensucia el doble.', m: { mugrex: 2 } }, torpes: { n: 'Máquinas de segunda mano', d: 'Se gastan un 40 % más deprisa.', m: { usox: 1.4 } }
  };
  function semana(fecha = new Date()) { // mismo reto para todo el mundo durante la semana
    const d = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())), dia = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - dia); const a = d.getUTCFullYear(), n = Math.ceil(((d - Date.UTC(a, 0, 1)) / 864e5 + 1) / 7); let x = (a * 53 + n) * 2654435761 >>> 0; const az = k => { x = Math.imul(x ^ x >>> 15, 2246822519) >>> 0; return (x >>> 11) % k; };
    const K = Object.keys(MODS), i = az(K.length); let j = az(K.length - 1); if (j >= i) j++; const mods = [K[i], K[j]], nivel = [1, 2, 3, 4, 5, 9][az(6)]; return { id: a + '-' + n, n, nivel: mods.includes('calor') ? Math.max(3, nivel) : nivel, mods, sem: x & 0xffffff }; // el calor pide climatizadores: desde el cuarto pueblo
  }
  Object.assign(D, { AFICION, CASAS, PAREDES, ZOCALOS, SUELOS, CUADROS, DESTINOS, PERCANCES, FIESTAS, FIESTA_N, DISFRACES, FUNCION, BINGO, VECINOS, LOGROS, MODS, semana });
  if (typeof module !== 'undefined') module.exports = D;
})();
