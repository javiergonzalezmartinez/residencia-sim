/* Contenido del juego: salas, achaques, personal, pueblos, personajes y textos.
   Todo es inventado. Los euros son euros de juego. */
const Datos = (() => {
  'use strict';

  // ---------- Quién trabaja ----------
  const PUESTOS = {
    aux: { n: 'Auxiliar', pl: 'Auxiliares', sueldo: 420, d: 'Acuden cuando un residente pide ayuda. También llevan el Siestario y el Locutorio de nietos.' },
    san: { n: 'Sanitario/a', pl: 'Sanitarios', sueldo: 760, d: 'Pasan consulta y manejan las máquinas más delicadas.' },
    art: { n: 'Artista', pl: 'Artistas', sueldo: 600, d: 'Peinan, tocan, graban y animan el salón.' },
    coc: { n: 'Cocinero/a', pl: 'Cocina', sueldo: 500, d: 'Una persona da de comer a unas veinte. También enseñan a hacer croquetas.' },
    man: { n: 'Manitas', pl: 'Manitas', sueldo: 380, d: 'Limpian, riegan y arreglan máquinas antes de que exploten. O después.' },
    con: { n: 'Conductor/a', pl: 'Conducción', sueldo: 420, d: 'Llevan la furgoneta del centro de día. Uno por furgoneta. Frenan con todo el cuerpo.' }
  };
  const RASGOS = {
    rapida: { n: 'Va como una moto', d: 'Camina más deprisa.' },
    tranqui: { n: 'No se altera por nada', d: 'Se cansa menos.' },
    canta: { n: 'Canta todo el turno', d: 'Alegra a quien tiene cerca.' },
    manazas: { n: 'Manos de mantequilla', d: 'Las máquinas le duran menos.' },
    cotilla: { n: 'Se entera de todo', d: 'Averigua antes qué le pasa a cada uno.' },
    fina: { n: 'Repasa lo repasado', d: 'Falla menos, pero tarda más.' },
    sieso: { n: 'De pocas palabras', d: 'Cobra menos y nadie sabe si está contento.' },
    cafe: { n: 'Vive en la cafetera', d: 'Descansa más a menudo.' }
  };

  // ---------- Achaques ----------
  const ACHAQUES = {
    siesta: { n: 'Siesta descarrilada', sala: 'siesta', pago: 260, d: 'Se duerme de pie y a media frase. Ronca en verso.', c: 'La mecedora hidráulica vuelve a poner la siesta en su sitio: después de comer.' },
    rodilla: { n: 'Rodilla meteoróloga', sala: 'gim', pago: 300, d: 'Le duele cuando va a llover. Últimamente llueve solo encima de su cabeza.', c: 'El Enderezador estira la rodilla hasta que deja de dar el parte.' },
    croqueta: { n: 'Croquetitis', sala: 'croq', pago: 320, d: 'De tanto pensar en croquetas ha empezado a parecer una.', c: 'Se le enseña a hacerlas, se come doce y se le pasa.' },
    cardado: { n: 'Cardado inestable', sala: 'pelu', pago: 340, d: 'El peinado crece con cada cumplido. Ya no cabe por las puertas.', c: 'El Secatrón 3000 lo reduce a un volumen legal.' },
    frio: { n: 'Frío de agosto', sala: 'termas', pago: 360, d: 'Cuarenta grados y pide otra rebeca. Le castañetean hasta las pantuflas.', c: 'Un remojo en las termas a temperatura de cocido.' },
    compas: { n: 'Compás incontrolable', sala: 'tablao', pago: 400, d: 'Los pies van por bulerías y el resto del cuerpo detrás.', c: 'Se le da un tablao y se deja que termine. Puede tardar.' },
    nietitis: { n: 'Nietitis aguda', sala: 'nietos', pago: 430, d: 'Enseña fotos de los nietos a desconocidos, plantas y electrodomésticos.', c: 'Una dosis de videollamada en pantalla gigante, con beso al cristal.' },
    gafas: { n: 'Gafas errantes', sala: 'gafas', pago: 470, d: 'Busca unas gafas. Lleva cuatro puestas.', c: 'El Buscagafas las localiza por ultrasonidos y las retira de una en una.' },
    batalla: { n: 'Batallitis crónica', sala: 'radio', pago: 520, d: 'Empezó a contar una historia el martes y va por la mili.', c: 'Se graba en el estudio y se emite. A las tres de la madrugada.' },
    refran: { n: 'Refranitis', sala: 'refran', pago: 580, d: 'Solo habla en refranes, y se los inventa.', c: 'El Desrefranador extrae los refranes sobrantes y los embotella.' },
    juanete: { n: 'Juanete sísmico', sala: 'podo', pago: 430, d: 'Cada paso hace temblar la sala. El observatorio ha llamado dos veces.', c: 'Se lima con la Lijadora hasta que deja de salir en las noticias.' },
    dentadura: { n: 'Dentadura fugitiva', sala: 'dental', pago: 420, d: 'Se le ha escapado la dentadura. Anda por el pasillo, riéndose de todos.', c: 'Tócala para atraparla. Luego se ajusta con el Cepillo industrial.' },
    sordera: { n: 'Sordera selectiva', sala: 'oido', pago: 440, d: 'Oye perfectamente la palabra «postre». Todo lo demás, no.', c: 'La Trompetilla turbo abre el oído al resto del diccionario.' },
    tension: { n: 'Tensión dramática', sala: 'novela', pago: 470, d: 'Le sube con cada capítulo. Ayer supo que el malo era el gemelo.', c: 'Se le cuenta el final de la novela, con tacto, y baja sola.' },
    ganchillo: { n: 'Ganchillo expansivo', sala: 'lana', pago: 490, d: 'Teje todo lo que no se mueve. El gato ya lleva jersey.', c: 'La Devanadora deshace el tapete antes de que llegue al techo.' },
    buenosdias: { n: 'Buenosdiítis', sala: 'movil', pago: 400, d: 'Ha mandado «buenos días» con flores a 400 contactos. Son las seis de la tarde.', c: 'Un manitas le saca de los grupos, uno por uno.' }
  };

  // ---------- Salas ----------
  // min: ancho y fondo mínimos, vistos con la puerta delante. base + m2 por casilla.
  const SALAS = {
    dorm: { n: 'Dormitorio', g: 'vida', min: [2, 2], max: [6, 4], ini: [3, 3], base: 500, m2: 90, d: 'Más ancho, más camas. A solas se duerme mejor.' },
    comedor: { n: 'Comedor', g: 'vida', min: [3, 3], max: [9, 7], ini: [5, 4], base: 700, m2: 70, d: 'Mesas de cuatro. Sin cocina no hay nada que servir.' },
    cocina: { n: 'Cocina', g: 'vida', min: [3, 2], max: [6, 4], ini: [4, 3], base: 1200, m2: 110, quien: 'coc', d: 'Un fogón por cocinero. Huele a gloria o a quemado.' },
    despensa: { n: 'Despensa', g: 'vida', min: [2, 2], max: [5, 4], ini: [3, 2], base: 900, m2: 90, d: 'Cámara fría y estantes. Aquí la comida dura más del doble.' },
    salon: { n: 'Salón', g: 'vida', min: [3, 3], max: [8, 7], ini: [4, 4], base: 600, m2: 70, quien: 'art', d: 'Tele, sofá y dominó. Con un artista entretiene el doble.' },
    bano: { n: 'Baño adaptado', g: 'vida', min: [2, 2], max: [4, 3], ini: [2, 2], base: 700, m2: 100, d: 'Hace que cada ayuda cunda más y salva la tarde si algo sienta mal. Uno por cada doce residentes.' },
    pers: { n: 'Sala de personal', g: 'vida', min: [3, 2], max: [6, 4], ini: [3, 3], base: 500, m2: 60, d: 'Café, sofá y quejas sobre ti. La plantilla se recupera antes.' },
    dia: { n: 'Centro de día', g: 'vida', min: [4, 3], max: [8, 6], ini: [5, 4], base: 1500, m2: 80, d: 'Llegan visitantes en autobús. Pagan por cada achaque curado. Con furgoneta y talleres, vuelven a diario.' },
    visitas: { n: 'Sala de visitas', g: 'vida', min: [3, 3], max: [8, 5], ini: [4, 4], base: 900, m2: 70, d: 'Butacas en pareja: una para la familia y otra para quien la aguanta. Mejoran las reseñas.' },
    patio: { n: 'Patio', g: 'vida', abierta: true, min: [3, 3], max: [7, 7], ini: [4, 4], base: 800, m2: 60, d: 'Fuente, naranjos y fresquito. Alegra todo lo que tiene cerca.' },
    consulta: { n: 'Consulta', g: 'cura', min: [3, 3], max: [6, 4], ini: [3, 3], base: 1500, m2: 90, quien: 'san', serv: 'diag', t: 5, d: 'Aquí se averigua qué le pasa a cada uno. La primera parada.' },
    camilla: { n: 'Mesa camilla', g: 'cura', min: [3, 3], max: [6, 4], ini: [3, 3], base: 1100, m2: 70, quien: 'art', serv: 'diag', t: 5, d: 'Diagnóstico por cotilleo, con brasero y pastas. Descarga la consulta.' },
    siesta: { n: 'Siestario', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 1600, m2: 80, quien: 'aux', serv: 'cura', t: 6, maq: 'Mecedora hidráulica', vida: 14, d: 'Encarrila siestas con una mecedora hidráulica.' },
    gim: { n: 'Gimnasio', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 1900, m2: 80, quien: 'san', serv: 'cura', t: 6, maq: 'Enderezador', vida: 12, d: 'Calla las rodillas que dan el tiempo.' },
    croq: { n: 'Escuela de croquetas', g: 'cura', min: [4, 3], max: [8, 4], ini: [4, 3], base: 2000, m2: 80, quien: 'coc', serv: 'cura', t: 7, maq: 'Croquetadora', vida: 13, d: 'Cura la croquetitis por saturación.' },
    pelu: { n: 'Peluquería', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 2200, m2: 80, quien: 'art', serv: 'cura', t: 6, maq: 'Secatrón 3000', vida: 11, d: 'Devuelve los cardados a este mundo.' },
    termas: { n: 'Termas', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 2500, m2: 90, quien: 'san', serv: 'cura', t: 7, maq: 'Caldera', vida: 11, d: 'Agua a temperatura de cocido para el frío de agosto.' },
    tablao: { n: 'Tablao', g: 'cura', min: [4, 3], max: [8, 4], ini: [4, 3], base: 2700, m2: 80, quien: 'art', serv: 'cura', t: 8, maq: 'Tarima vibradora', vida: 12, d: 'Donde los pies terminan lo que empezaron.' },
    nietos: { n: 'Locutorio de nietos', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 2900, m2: 80, quien: 'aux', serv: 'cura', t: 6, maq: 'Nietoscopio', vida: 12, d: 'Nietos en pantalla gigante, con botón de «come más».' },
    gafas: { n: 'Buscagafas', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 3200, m2: 80, quien: 'san', serv: 'cura', t: 6, maq: 'Buscagafas', vida: 9, d: 'Detecta gafas por ultrasonidos. También dentaduras.' },
    radio: { n: 'Estudio de radio', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 3400, m2: 80, quien: 'art', serv: 'cura', t: 8, maq: 'Emisora', vida: 11, d: 'Las batallitas se graban, se emiten y se olvidan.' },
    refran: { n: 'Desrefranador', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 3800, m2: 90, quien: 'san', serv: 'cura', t: 7, maq: 'Desrefranador', vida: 8, d: 'Succiona refranes. No meter la cabeza sin supervisión.' },
    taller: { n: 'Taller de inventos', g: 'mejora', min: [3, 3], max: [6, 4], ini: [4, 3], base: 2600, m2: 80, quien: 'san', d: 'Sanitarios con soldador. De aquí salen las mejoras.' },
    aula: { n: 'Aula', g: 'mejora', min: [3, 3], max: [6, 4], ini: [4, 3], base: 1800, m2: 70, d: 'Manda aquí a tu plantilla y volverá sabiendo más.' },
    podo: { n: 'Podología', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 2600, m2: 80, quien: 'san', serv: 'cura', t: 6, maq: 'Lijadora de precisión', vida: 11, d: 'Lima juanetes hasta que dejan de mover los cuadros.' },
    dental: { n: 'Clínica dental', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 2700, m2: 80, quien: 'san', serv: 'cura', t: 6, maq: 'Cepillo industrial', vida: 10, d: 'Ajusta dentaduras con vida propia.' },
    oido: { n: 'Gabinete del oído', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 2700, m2: 80, quien: 'aux', serv: 'cura', t: 6, maq: 'Trompetilla turbo', vida: 12, d: 'Para que oigan algo más que «postre».' },
    novela: { n: 'Desnovelador', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 2900, m2: 80, quien: 'art', serv: 'cura', t: 7, maq: 'Tensiómetro de novela', vida: 11, d: 'Un artista cuenta el final y baja la tensión. A veces lloran los dos.' },
    lana: { n: 'Devanadora', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 2900, m2: 80, quien: 'aux', serv: 'cura', t: 6, maq: 'Devanadora', vida: 11, d: 'Deshace ganchillo a cuarenta por hora.' },
    movil: { n: 'Clínica del móvil', g: 'cura', min: [3, 3], max: [7, 4], ini: [3, 3], base: 2500, m2: 80, quien: 'man', serv: 'cura', t: 6, maq: 'Desinstalador', vida: 12, d: 'Salir de un grupo sin que nadie se ofenda. La lleva un manitas.' },
    cafeteria: { n: 'Cafetería', g: 'vida', min: [3, 3], max: [8, 6], ini: [4, 4], base: 900, m2: 75, quien: 'coc', d: 'Café, churros y mesa para opinar. Con alguien en la barra, además deja dinero.' },
    biblioteca: { n: 'Biblioteca', g: 'vida', min: [3, 3], max: [7, 5], ini: [4, 3], base: 700, m2: 70, d: 'Novelas del Oeste y silencio. Quien lee, descansa.' },
    cine: { n: 'Cine', g: 'vida', min: [4, 4], max: [8, 7], ini: [5, 5], base: 1400, m2: 75, d: 'Sesión doble y caramelos con papel ruidoso. Por la tarde entretiene el doble.' },
    lavanderia: { n: 'Lavandería', g: 'vida', min: [2, 2], max: [5, 4], ini: [3, 2], base: 800, m2: 90, d: 'Sábanas limpias y calcetines viudos. Una por cada quince residentes sube el ánimo.' },
    huerto: { n: 'Huerto', g: 'vida', abierta: true, fuera: 1, min: [3, 2], max: [8, 4], ini: [5, 2], base: 400, m2: 40, d: 'Va en el jardín. Da verdura cada mes y ocupa a quien sabe de tomates.' }
  };
  const OBJETOS = {
    maceta: { n: 'Maceta', coste: 60, amb: 2, tapa: 1, planta: 1, d: 'Alegra el pasillo. Hay que regarla.' },
    banco: { n: 'Banco', coste: 90, amb: .5, d: 'Las colas se llevan mejor sentado.', banco: 1 },
    clima: { n: 'Climatizador', coste: 220, tapa: 1, d: 'Frío en verano y calor en invierno, cuatro casillas a la redonda.', clima: 4.6 },
    cuadro: { n: 'Cuadro del pueblo', coste: 150, amb: 3, tapa: 1, d: 'Un bodegón enorme. Nadie sabe quién lo pintó.' },
    domino: { n: 'Mesa de dominó', coste: 240, amb: 1, d: 'Dos sitios y discusiones garantizadas.', ocio: 1 },
    naranjo: { n: 'Naranjo', coste: 180, amb: 4, tapa: 1, fuera: 1, planta: 1, d: 'Para el jardín. Huele todo el edificio.' },
    farola: { n: 'Farola', coste: 120, amb: 1, tapa: 1, fuera: 1, d: 'Para el jardín. Da ambiente de noche.' },
    // Regalos: no se compran, se ganan
    caracola: { n: 'Caracola gigante', coste: 0, regalo: 1, amb: 4, tapa: 1, d: 'De la playa. Se oye el mar y, a veces, la radio.' },
    botijo: { n: 'Botijo monumental', coste: 0, regalo: 1, amb: 4, tapa: 1, d: 'Del mercadillo. Costó la mitad que al principio.' },
    carreta: { n: 'Carreta de romería', coste: 0, regalo: 1, amb: 5, tapa: 1, d: 'Con flores de papel. Las de verdad se las comió el buey.' },
    croquetona: { n: 'Croqueta de oro', coste: 0, regalo: 1, amb: 5, tapa: 1, d: 'Réplica del museo. No se come. Alguien lo ha comprobado.' },
    alfombra: { n: 'Alfombra regateada', coste: 0, regalo: 1, amb: 4, d: 'Tres horas de regateo. Vuela, dijo el vendedor.' },
    trofeo: { n: 'Trofeo', coste: 0, regalo: 1, amb: 6, tapa: 1, d: 'Se ganó limpiamente. Casi todo el rato.' },
    ascensor: { n: 'Ascensor', coste: 0, fijo: 1, d: 'Sube a la planta de arriba. Si se estropea, hay escaleras y quejas.' }
  };

  // ---------- Inventos ----------
  const INVENTOS = {
    pantuflas: { n: 'Pantuflas con ruedas', pts: 60, d: 'La plantilla camina un 20 % más deprisa.' },
    aceite: { n: 'Aceite de abuela', pts: 70, d: 'Las máquinas duran un 70 % más.' },
    lupa: { n: 'Lupa de portera', pts: 80, d: 'Los diagnósticos aciertan casi siempre a la primera.' },
    colchon: { n: 'Colchón nube', pts: 90, d: 'Los residentes descansan antes y mejor.' },
    croq: { n: 'Croqueta perpetua', pts: 100, d: 'Comen más contentos y pasan menos hambre.' },
    receta: { n: 'Receta secreta', pts: 120, d: 'Cada cura se paga un 25 % mejor.' },
    escoba: { n: 'Escoba autónoma', pts: 110, d: 'Se ensucia la mitad. A veces persigue al gato.' }
  };

  // ---------- Comida ----------
  // Precio de cada ración, y cuánto alimenta y alegra
  const MENUS = {
    barato: { n: 'De batalla', pr: 14, com: .85, sat: -4, d: 'Sopa. De segundo, la misma sopa sin caldo.' },
    casero: { n: 'Casero', pr: 24, com: 1, sat: 0, d: 'Lo de siempre, bien hecho.' },
    fiesta: { n: 'De fiesta', pr: 42, com: 1.15, sat: 5, d: 'Entrantes, segundo, postre y discusión por el postre.' }
  };
  const PEDIDOS = [{ n: 'Lo justo', k: .5, pr: 1.1, d: 'Para medio mes. Sale algo más caro.' }, { n: 'Un mes', k: 1, pr: 1, d: 'Lo normal. Sin despensa, va justo de fecha.' }, { n: 'A lo grande', k: 2.2, pr: .78, d: 'Mucho más barato. Sin despensa, se echa a perder.' }];
  const DIETAS = { sal: { n: 'Sin sal', q: '¡Esto lleva sal!' }, tritu: { n: 'Triturado', q: '¿Y esto cómo se mastica?' }, azucar: { n: 'Sin azúcar', q: '¡Esto lleva azúcar!' }, verdura: { n: 'Alérgico a la verdura, dice', q: '¡Hay un guisante!' } };
  // ---------- Centro de día ----------
  const RUTAS = { barrio: { n: 'El barrio', cab: 4, t: 4, pago: 130, d: 'Cuatro personas, a la vuelta de la esquina.' }, pueblo: { n: 'Todo el pueblo', cab: 6, t: 7, pago: 150, d: 'Seis personas. Con parada en la panadería.' }, cortijos: { n: 'Los cortijos', cab: 8, t: 11, pago: 175, d: 'Ocho personas y mucho bache. Pagan más y llegan más tarde.' } };
  const TALLERES = {
    gimnasia: { n: 'Gimnasia de silla', quien: 'san', d: 'Quien va tarda más en tener achaques.' },
    manual: { n: 'Manualidades', quien: 'art', d: 'Macarrones pegados que luego se venden. 15 € por persona.' },
    cocina: { n: 'Cocina de la abuela', quien: 'coc', d: 'Lo que se cocina va a la despensa.' },
    huerto: { n: 'Huerto', quien: 'man', d: 'Necesita un patio. Da verduras y riega las plantas.' },
    musica: { n: 'Coplas y palmas', quien: 'art', d: 'Anima a todo el edificio. Incluido quien no quería.' },
    batallas: { n: 'Cuentabatallas', quien: 'aux', d: 'Une mucho. La confianza sube más deprisa.' }
  };
  const FURGONETA = 3000;
  // ---------- Familias ----------
  const FAMILIAS = {
    hija: { n: 'la hija de', d: 'Pregunta por todo. Busca a alguien de la plantilla y no lo suelta.' },
    yerno: { n: 'el yerno de', d: 'Mira el reloj. Si no hay dónde sentarse, lo escribirá.' },
    prima: { n: 'la prima de', d: 'Trae un túper. Si huele raro, tócalo antes de que llegue.' },
    nieto: { n: 'el nieto de', d: 'Corre, mancha y aprieta botones. Cura la nietitis gratis. Tócalo y se calma un rato.' },
    recoge: { n: 'la familia de', d: 'Viene a recoger. La hora es orientativa.' }
  };
  const RESENAS = {
    5: ['«Volvería a ingresar a mi suegra.»', '«Mi padre no quiso venirse a comer a casa. Cinco estrellas y un disgusto.»', '«Han puesto pastas. Con chocolate.»', '«He pedido plaza. Tengo 43 años.»'],
    4: ['«Muy bien todo. Quito una por el aparcamiento.»', '«Mi madre me presentó a sus amigas. Tiene más que yo.»', '«El gato me ha juzgado, pero con cariño.»'],
    3: ['«Correcto. Como un domingo.»', '«Ni fu ni fa. Mi tía dice que fu.»'],
    2: { pie: '«De pie en el pasillo, como un paragüero.»', mugre: '«He merendado con vistas a una mancha.»', cara: '«Mi padre tenía cara de haber perdido al dominó. Dos veces.»', espera: '«Esperé tanto que me ofrecieron habitación.»', comida: '«La merienda sabía a martes.»' },
    1: { pie: '«Ni una silla. Mi marido se ha sentado en una maceta.»', mugre: '«El suelo cruje. Es moqueta, dicen. No hay moqueta.»', cara: '«Me ha pedido que le saque de aquí con un gesto muy discreto.»', espera: '«Vine a ver a mi madre y vi un pasillo.»', comida: '«Le ha sentado mal hasta el agua.»' }
  };

  // ---------- Personajes ----------
  const GENTE = {
    reme: { n: 'Reme Cantarero', d: 'Recepcionista jubilada. Lleva cuarenta años jubilándose.' },
    ladrillo: { n: 'Don Próspero Ladrillo', d: 'Dueño de Residencias Ladrillo. Sonríe con los dientes de otro.' },
    baremo: { n: 'Severa Baremo', d: 'Inspectora. Mide los abrazos con cinta métrica.' },
    bando: { n: 'Candela Bando', d: 'Alcaldesa. Inaugura lo que haga falta.' },
    flora: { n: 'Doña Flora Geranio', d: 'Habla con las macetas y a veces les da la razón.' },
    salitre: { n: 'Capitán Salitre', d: 'Marinero en tierra. Se marea si el suelo no se mueve.' },
    compas: { n: 'El Niño del Compás', d: 'Tiene 88 años. Lo de niño es artístico.' },
    tiza: { n: 'Doña Clotilde Tiza', d: 'Maestra. Te corrige las faltas al hablar.' },
    tabarra: { n: 'Doña Virtudes Tabarra', d: 'Tiene una queja y la va a usar.' },
    bombilla: { n: 'Don Fulgencio Bombilla', d: 'Inventor. El fuego casi siempre es a propósito.' },
    gemelas: { n: 'Paca y Pepa Mellado', d: 'Gemelas. Llevan sesenta años terminándose las…' , corto: 'Paca Mellado' },
    marques: { n: 'El Marqués de la Croqueta', d: 'El título se lo dio él mismo, pero con mucha dignidad.' },
    parentela: { n: 'Doña Angustias Parentela', d: 'Diecisiete nietos y un cuaderno donde apunta quién llama.' },
    puchero: { n: 'Don Eufrasio Puchero', d: 'Cocinó para un ministro. No dice cuál.' },
    rotonda: { n: 'Manola Rotonda', d: 'Condujo autobuses cuarenta años. Todavía frena con el pie.' },
    hija: { n: 'Maricarmen, la hija de alguien', d: 'Portavoz de las familias. Nadie la ha elegido.' },
    cohete: { n: 'Don Ramiro Cohete', d: 'Pirotécnico jubilado. Las cejas le crecerán, dice.' },
    directo: { n: 'Paloma Directo', d: 'Presentadora. Entra en directo hasta en el baño.' }
  };

  // ---------- Pueblos ----------
  // ed: rectángulos del edificio. alas: ampliaciones a la venta. pu: columna de la entrada (dos casillas).
  const NIVELES = [
    {
      n: 'Villacal de la Siesta', W: 26, H: 25, ed: [[5, 4, 16, 13]], pu: 12, caja: 16000, fama: 45, oro: 8, plata: 13, vip: 'flora', ini: 'basico', tutorial: 1,
      salas: ['dorm', 'comedor', 'cocina', 'salon', 'consulta', 'siesta', 'patio'], objs: ['maceta', 'banco', 'naranjo', 'farola'], ach: ['siesta'], sucesos: ['cole', 'bostezo'],
      meta: { res: 10, curas: 12, sat: 50 }, carta: 'Un pueblo tranquilo. Tanto, que la gente se duerme andando. Monta tu primera residencia: Reme te lleva de la mano.'
    },
    {
      n: 'Croquetal del Río', W: 31, H: 26, ed: [[5, 4, 16, 14]], alas: [{ r: [21, 6, 7, 9], p: 4000 }], pu: 12, caja: 19000, fama: 45, oro: 9, plata: 15, vip: 'marques', gato: 1,
      f: ['cocina', 'deco'], salas: ['bano', 'pers', 'despensa', 'gim', 'croq'], objs: ['domino'], ach: ['siesta', 'rodilla', 'croqueta'], sucesos: ['cole', 'feria', 'alcaldesa', 'ensaladilla', 'duelo', 'verdura'],
      nov: [['A tu gusto', 'Toca una sala y pulsa Decorar: pared, zócalo, suelo y cuadros. En los dormitorios sube el ánimo.'], ['La comida se compra', 'Eliges menú y cuánto pides. Si se pasa de fecha, alguien se arrepentirá.']],
      meta: { res: 13, curas: 25, fama: 52 }, carta: 'Aquí se fríe todo. Hay rodillas que anuncian lluvia y vecinos con aspecto de croqueta. Vas a necesitar un manitas.'
    },
    {
      n: 'Peinado del Monte', W: 32, H: 28, ed: [[4, 4, 12, 17], [16, 4, 12, 8]], alas: [{ r: [16, 12, 12, 9], p: 6000 }], pu: 9, caja: 24000, fama: 45, oro: 10, plata: 16, vip: 'gemelas', gato: 1,
      f: ['furgo', 'fiestas'], salas: ['dia', 'pelu', 'huerto'], objs: ['cuadro'], ach: ['siesta', 'rodilla', 'croqueta', 'cardado'], sucesos: ['feria', 'alcaldesa', 'inspeccion', 'aumento', 'verdura', 'ensaladilla'],
      nov: [['Furgoneta y talleres', 'Con un conductor, el centro de día recoge a la misma gente cada mañana. Si le gusta, querrá quedarse a vivir.'], ['El calendario', 'Cumpleaños, Carnaval, San Juan, uvas… Cada fiesta se prepara y se juega.']],
      meta: { res: 15, curas: 45, fama: 56 }, carta: 'El viento de la sierra carda sin piedad. Abre un centro de día: los visitantes pagan bien, pero no saben esperar.'
    },
    {
      n: 'Puerto Levante', W: 34, H: 28, ed: [[4, 4, 18, 16]], alas: [{ r: [22, 4, 8, 16], p: 7000 }], pu: 12, caja: 27000, fama: 42, oro: 11, plata: 18, vip: 'salitre', gato: 1, tiempo: 1,
      f: ['familias'], salas: ['termas', 'camilla', 'visitas', 'cafeteria'], objs: ['clima'], ach: ['siesta', 'rodilla', 'croqueta', 'cardado', 'frio'], sucesos: ['levante', 'inspeccion', 'aumento', 'palomas', 'feria', 'ensaladilla', 'duelo'],
      nov: [['Llegan las familias', 'Vienen en barco, preguntan y luego escriben una reseña. Una sala de visitas ayuda.']],
      meta: { res: 18, curas: 65, fama: 58, caja: 12000 }, carta: 'Verano de horno, invierno de nevera y un viento con nombre propio. Pon climatizadores y vigila las palomas.'
    },
    {
      n: 'Nietos de Abajo', W: 36, H: 31, ed: [[4, 4, 11, 19], [15, 4, 10, 8], [25, 4, 7, 19]], alas: [{ r: [15, 12, 10, 11], p: 8000 }], pu: 8, caja: 30000, fama: 42, oro: 12, plata: 19, vip: 'compas', gato: 1, tiempo: 1, rival: 1,
      f: ['viajes', 'equipo'], salas: ['tablao', 'nietos', 'aula', 'lavanderia'], objs: [], ach: ['siesta', 'rodilla', 'cardado', 'frio', 'compas', 'nietitis'], sucesos: ['excursion', 'rival', 'aumento', 'inspeccion', 'palomas', 'cole', 'duelo', 'verdura', 'urgencia'],
      nov: [['Excursiones', 'En Gestión eliges destino y qué se lleva. Con la casa vacía, las obras salen más baratas.'], ['Amigos y piques', 'Tu plantilla se lleva bien. O no. Los amigos juntos rinden más.']],
      meta: { res: 20, curas: 90, fama: 60 }, carta: 'Aquí tiene su sede don Próspero Ladrillo, y no le gusta la competencia. Si ofrece trabajo a tu gente, no te quedes mirando.'
    },
    {
      n: 'Gafas la Real', W: 39, H: 32, ed: [[4, 4, 20, 18]], alas: [{ r: [24, 4, 11, 9], p: 6000 }, { r: [24, 13, 11, 9], p: 6000 }], pu: 13, caja: 32000, fama: 40, oro: 13, plata: 20, vip: 'bombilla', gato: 1, tiempo: 1, rival: 1,
      salas: ['gafas', 'taller', 'cine'], objs: [], ach: ['siesta', 'croqueta', 'cardado', 'compas', 'nietitis', 'gafas'], sucesos: ['bostezo', 'excursion', 'rival', 'inspeccion', 'aumento', 'levante', 'ensaladilla', 'apagon', 'goteras', 'mando', 'torneo'],
      nov: [['Aquí pasa de todo', 'Apagones, goteras y un mando a distancia que no aparece. También hay torneos.']],
      meta: { res: 22, curas: 115, fama: 62, inventos: 2 }, carta: 'Nadie ve nada y todos lo buscan. Abre un taller de inventos y ten cuidado: por aquí los bostezos se contagian.'
    },
    {
      n: 'Refranes de la Sierra', nieva: 1, W: 38, H: 34, ed: [[4, 15, 16, 13]], alas: [{ r: [4, 4, 16, 11], p: 5000 }, { r: [20, 15, 14, 13], p: 6000 }, { r: [20, 4, 14, 11], p: 7000 }], pu: 11, caja: 38000, fama: 40, oro: 14, plata: 22, vip: 'tiza', gato: 1, tiempo: 1, rival: 1,
      f: ['noche'], salas: ['radio', 'refran', 'biblioteca'], objs: [], ach: ['rodilla', 'cardado', 'frio', 'nietitis', 'gafas', 'batalla', 'refran'], sucesos: ['bostezo', 'excursion', 'rival', 'inspeccion', 'aumento', 'palomas', 'alcaldesa', 'duelo', 'verdura', 'ola', 'tele', 'torneo'],
      nov: [['De noche también se vive', 'Hay quien asalta la nevera. Pon a alguien en el turno de noche o toca a los paseantes.']],
      meta: { res: 24, curas: 140, fama: 65 }, carta: 'A quien madruga, le duele la espalda. Empiezas en un ala pequeña y tendrás que comprar el resto.'
    },
    {
      n: 'Gran Residencia del Cabo', W: 44, H: 36, ed: [[4, 5, 24, 21]], alas: [{ r: [28, 5, 12, 11], p: 8000 }, { r: [28, 16, 12, 10], p: 8000 }], pu: 15, caja: 40000, fama: 38, oro: 19, plata: 28, vip: 'tabarra', gato: 1, tiempo: 1, rival: 1,
      salas: [], objs: [], ach: Object.keys(ACHAQUES).slice(0, 10), sucesos: ['bostezo', 'excursion', 'rival', 'inspeccion', 'aumento', 'palomas', 'levante', 'feria', 'alcaldesa', 'cole', 'ensaladilla', 'duelo', 'verdura', 'apagon', 'goteras', 'ola', 'mando', 'torneo', 'tele', 'urgencia'],
      meta: { res: 32, curas: 200, fama: 72, caja: 30000 }, carta: 'El sitio que todos quieren, con vistas al mar y todos los achaques conocidos. Don Próspero ya ha encargado el cartel con su nombre.'
    },
    // La isla: tres pueblos aparte, a los que se llega en barco desde Puerto Levante
    {
      n: 'Isla Domingo', isla: 1, W: 36, H: 29, ed: [[4, 4, 19, 17]], alas: [{ r: [23, 4, 9, 17], p: 6000 }], pu: 11, caja: 30000, fama: 45, oro: 12, plata: 19, vip: 'parentela', gato: 1, familias: 2, domingo: 2,
      f: ['familias'], salas: ['nietos', 'movil'], objs: [], ach: ['siesta', 'rodilla', 'cardado', 'frio', 'nietitis', 'buenosdias'], sucesos: ['cole', 'palomas', 'mando', 'excursion', 'inspeccion', 'duelo', 'verdura'],
      nov: [['Aquí siempre es domingo', 'Viene el doble de familias. Los nietos también.']],
      meta: { res: 16, resenas: 25, fama: 62 }, carta: 'En esta isla el barco solo trae familias. Preparan las preguntas durante el viaje. Quieren verlo todo, y lo quieren ver limpio.'
    },
    {
      n: 'Pucherales', isla: 1, W: 38, H: 30, ed: [[4, 4, 20, 17]], alas: [{ r: [24, 4, 10, 17], p: 6000 }], pu: 12, caja: 31000, fama: 42, oro: 14, plata: 22, vip: 'puchero', gato: 1, tiempo: 1, rival: 1, siempre: 'calor',
      f: ['cocina'], salas: ['dental'], objs: [], ach: ['croqueta', 'siesta', 'cardado', 'dentadura', 'frio', 'rodilla'], sucesos: ['goteras', 'ensaladilla', 'duelo', 'duelo', 'duelo', 'verdura', 'inspeccion', 'feria', 'rival'],
      nov: [['Agosto todo el año', 'La comida se pasa en la mitad de tiempo. Sin despensa, no hay manera.']],
      meta: { res: 18, platos: 300, duelos: 2, fama: 62 }, carta: 'Aquí se come muy en serio y hace calor hasta en enero. Don Próspero ha abierto un catering al lado. Dice que las croquetas son suyas.'
    },
    {
      n: 'Merendero Alto', isla: 1, nieva: 1, W: 40, H: 31, ed: [[4, 4, 21, 18]], alas: [{ r: [25, 4, 11, 18], p: 7000 }], pu: 12, caja: 37000, fama: 42, oro: 14, plata: 21, vip: 'rotonda', gato: 1, tiempo: 1, usuarios: 1.6, llegan: .4,
      f: ['furgo', 'viajes'], salas: ['tablao', 'podo'], objs: [], ach: ['siesta', 'rodilla', 'croqueta', 'cardado', 'frio', 'compas', 'juanete'], sucesos: ['urgencia', 'torneo', 'excursion', 'bostezo', 'inspeccion', 'aumento', 'cole', 'alcaldesa', 'ensaladilla'],
      nov: [['Todos quieren apuntarse', 'En este pueblo hay cola para el centro de día. Falta quien conduzca.'], ['Excursiones', 'En Gestión eliges destino y qué se lleva. De vuelta traen recuerdos.']],
      meta: { usuarios: 12, vecinos: 3, curas: 90, fama: 64 }, carta: 'Un pueblo en cuesta donde nadie quiere mudarse, pero todos quieren merendar. Pon furgonetas, buenos talleres y gánate su confianza.'
    },
    {
      n: 'Cohetes de Arriba', isla: 1, W: 52, H: 31, ed: [[4, 4, 21, 18]], alas: [{ r: [25, 4, 9, 18], p: 7000 }, { r: [37, 5, 12, 12], p: 8000, asc: [19, 21, 38, 16] }], pu: 12, caja: 38000, fama: 42, oro: 15, plata: 23, vip: 'cohete', gato: 1, tiempo: 1, rival: 1, festivo: 1,
      f: ['fiestas', 'viajes', 'equipo', 'noche'], salas: ['oido', 'novela', 'lana', 'cine', 'biblioteca', 'lavanderia'], objs: [], ach: ['siesta', 'croqueta', 'cardado', 'sordera', 'tension', 'ganchillo'], sucesos: ['torneo', 'tele', 'apagon', 'mando', 'cole', 'excursion', 'urgencia', 'goteras', 'ola', 'inspeccion'],
      nov: [['Fiesta todos los meses', 'Aquí hay algo que celebrar siempre. Hazlas bien, que cuentan.'], ['Segunda planta', 'Se compra como un ala y se sube en ascensor.']],
      meta: { res: 26, fiestas: 10, bodas: 1, fama: 72 }, carta: 'El pueblo entero vive para la siguiente fiesta. Y don Ramiro guarda los cohetes en el armario. Si dos residentes se miran mucho, prepara la tarta.'
    }
  ];
  const LIBRE = { n: 'Solar propio', W: 62, H: 36, ed: [[4, 5, 24, 21]], alas: [{ r: [28, 5, 12, 11], p: 5000 }, { r: [28, 16, 12, 10], p: 5000 }, { r: [45, 6, 14, 13], p: 7000, asc: [21, 25, 46, 18] }], pu: 15, caja: 60000, fama: 55, gato: 1, tiempo: 1, salas: Object.keys(SALAS), objs: Object.keys(OBJETOS).filter(o => !OBJETOS[o].regalo && !OBJETOS[o].fijo), ach: Object.keys(ACHAQUES), f: ['cocina', 'deco', 'furgo', 'familias', 'fiestas', 'viajes', 'equipo', 'noche'], sucesos: ['bostezo', 'excursion', 'inspeccion', 'aumento', 'palomas', 'levante', 'feria', 'alcaldesa', 'cole', 'ensaladilla', 'duelo', 'verdura', 'apagon', 'goteras', 'ola', 'mando', 'torneo', 'tele', 'urgencia'], meta: {}, libre: 1, carta: 'Sin objetivos y con todo abierto. Haz lo que te apetezca.' };

  // Peticiones del vecino célebre de cada pueblo
  const PETICIONES = {
    flora: { tx: 'Aquí falta verde, criatura. Cuando haya seis plantas, hablamos.', n: 'Seis plantas', f: 'plantas', v: 6, premio: 1500 },
    marques: { tx: 'Un marqués no come de pie. Quiero un comedor con dieciséis asientos.', n: 'Comedor de 16 asientos', f: 'asientos', v: 16, premio: 1800 },
    gemelas: { tx: 'Queremos un patio… con fuente… y que nadie nos… interrumpa.', n: 'Un patio', f: 'patio', v: 1, premio: 2000 },
    salitre: { tx: 'Seis climatizadores, grumete, o me vuelvo a la mar.', n: 'Seis climatizadores', f: 'clima', v: 6, premio: 2200 },
    compas: { tx: 'Que se cure a diez personas del compás. El arte es para quien lo aguanta.', n: 'Diez curas de compás', f: 'compas', v: 10, premio: 2600 },
    bombilla: { tx: 'Termina tres inventos y te dejo el mío. No preguntes qué hace.', n: 'Tres inventos', f: 'inventos', v: 3, premio: 3000 },
    tiza: { tx: 'Quiero ver a cuatro personas de tu plantilla con matrícula de honor.', n: 'Cuatro en plantilla con nivel 5', f: 'maestros', v: 4, premio: 3200 },
    tabarra: { tx: 'Que el ánimo medio llegue a 75. Y que conste que me quejaré igual.', n: 'Ánimo medio de 75', f: 'sat', v: 75, premio: 4000 },
    parentela: { tx: 'Quiero diez reseñas de cinco estrellas. Las voy a leer en voz alta en Navidad.', n: 'Diez reseñas de cinco estrellas', f: 'cinco', v: 10, premio: 3000 },
    puchero: { tx: 'Dos meses seguidos sin una barriga suelta y te enseño mi sofrito.', n: 'Dos meses sin barrigas', f: 'sinbrote', v: 2, premio: 3000 },
    rotonda: { tx: 'Dos furgonetas, criatura. Una para la gente y otra para el andador.', n: 'Dos furgonetas', f: 'furgos', v: 2, premio: 3200 },
    cohete: { tx: 'Que se celebren tres fiestas como Dios manda, con ruido, y te dejo encender la traca.', n: 'Tres fiestas celebradas', f: 'fiestas', v: 3, premio: 3500 }
  };

  // ---------- Textos ----------
  const NM = ['Anselmo', 'Rafael', 'Curro', 'Manuel', 'Sebastián', 'Paco', 'Diego', 'Fermín', 'Joaquín', 'Eusebio', 'Salvador', 'Tomás', 'Ignacio', 'Cristóbal', 'Benito', 'Lorenzo', 'Agustín', 'Honorio', 'Casimiro', 'Leandro'];
  const NF = ['Milagros', 'Carmen', 'Rocío', 'Encarna', 'Dolores', 'Mercedes', 'Pepa', 'Angustias', 'Remedios', 'Consuelo', 'Rosario', 'Amparo', 'Paquita', 'Soledad', 'Inés', 'Juana', 'Matilde', 'Concha', 'Eulalia', 'Purificación'];
  const NS = ['Lucía', 'Marcos', 'Nerea', 'Álvaro', 'Yolanda', 'Iván', 'Marta', 'Samuel', 'Triana', 'Hugo', 'Elena', 'Omar', 'Sara', 'Nacho', 'Irene', 'Raúl', 'Noelia', 'Adrián', 'Celia', 'Jaime', 'Fátima', 'Gorka', 'Leire', 'Bruno'];
  const AP = ['Barea', 'Galván', 'Cantos', 'Pavón', 'Lobato', 'Sotelo', 'Carrasco', 'Vela', 'Orellana', 'Morales', 'Rincón', 'Gallardo', 'Peña', 'Zambrano', 'Bernal', 'Cortés', 'Valle', 'Pimentón', 'Buendía', 'Calatrava', 'Merino'];
  const BIOS = ['Llega siempre cinco minutos antes de llegar tarde.', 'Se sabe el nombre de todos los nietos.', 'Hace un café discutible, pero lo hace.', 'Nunca ha perdido unas gafas. Ajenas.', 'Tiene mano con las familias difíciles.', 'Aprendió con su abuela, que no aprobaba nada.', 'Archiva hasta la lista de la compra.', 'Corre poco, pero no para.', 'Remata los crucigramas de los demás.', 'Dejó la banca por esto y no se arrepiente mucho.', 'Lleva tiritas de dinosaurios.', 'Fue mimo. No quiere hablar de ello.', 'Tiene tres diplomas y una planta muerta.', 'Opina que el silencio está sobrevalorado.'];
  const MEGA = [
    'Quien tenga el mando de la tele, que lo devuelva. Sin preguntas.', 'Hay croquetas. Repetimos: hay croquetas.', 'El torneo de dominó se aplaza por falta de deportividad.', 'Se han encontrado unas gafas. Y otras. Y otras.', 'El próximo que cambie el canal, friega.',
    'La clase de gimnasia empieza ya. La de siesta, también.', 'Se busca pareja de mus. Abstenerse quien haga señas.', 'Familias: los caramelos se entregan en recepción, no por la ventana.', 'El termostato no se toca. Lo decimos por alguien concreto.', 'Hoy se cuenta hasta diez de verdad.',
    'Se ruega no alimentar a la inspectora.', 'Ha aparecido una dentadura. Sonríe a todo el mundo.', 'La máquina que echa humo está bien. La que no, no tanto.', 'El gato Croqueta no trabaja aquí. Dejen de pedirle cosas.', 'Aviso a la plantilla: el sofá de la sala de personal no es un puesto fijo.', 'Quien haya cardado al gato, que lo descarde.',
    'Se recuerda que las colas son para hacerlas, no para comentarlas.', 'El concurso de refranes lo ha ganado quien ríe el último.', 'Familias: lo que hay en el túper se declara en recepción.', 'La furgoneta sale ya. El que esté buscando las gafas, que no las busque.', 'El guiso de hoy lleva cariño. Y laurel. El laurel no se come.', 'Se ruega a los nietos que no aprieten el botón rojo. Ni el verde.', 'El taller de macarrones se ha quedado sin macarrones. Hoy se come sopa.'
  ];
  const QUEJAS = ['¿Esto es una cola o una procesión?', 'He visto crecer esa maceta.', 'A este paso me jubilo otra vez.', 'Mi tía tardaba menos, y va con andador.', 'Voy a pedir la hoja de reclamaciones. Y un cojín.'];

  return { PUESTOS, RASGOS, ACHAQUES, SALAS, OBJETOS, INVENTOS, MENUS, PEDIDOS, DIETAS, RUTAS, TALLERES, FURGONETA, FAMILIAS, RESENAS, GENTE, NIVELES, LIBRE, PETICIONES, NM, NF, NS, AP, BIOS, MEGA, QUEJAS };
})();
if (typeof module !== 'undefined') module.exports = Datos;
