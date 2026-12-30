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
    man: { n: 'Manitas', pl: 'Manitas', sueldo: 380, d: 'Limpian, riegan y arreglan máquinas antes de que exploten. O después.' }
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
    refran: { n: 'Refranitis', sala: 'refran', pago: 580, d: 'Solo habla en refranes, y se los inventa.', c: 'El Desrefranador extrae los refranes sobrantes y los embotella.' }
  };

  // ---------- Salas ----------
  // min: ancho y fondo mínimos, vistos con la puerta delante. base + m2 por casilla.
  const SALAS = {
    dorm: { n: 'Dormitorio', g: 'vida', min: [2, 2], max: [6, 4], ini: [3, 3], base: 500, m2: 90, d: 'Más ancho, más camas. A solas se duerme mejor.' },
    comedor: { n: 'Comedor', g: 'vida', min: [3, 3], max: [9, 7], ini: [5, 4], base: 700, m2: 70, d: 'Mesas de cuatro. Sin cocina no hay nada que servir.' },
    cocina: { n: 'Cocina', g: 'vida', min: [3, 2], max: [6, 4], ini: [4, 3], base: 1200, m2: 110, quien: 'coc', d: 'Un fogón por cocinero. Huele a gloria o a quemado.' },
    salon: { n: 'Salón', g: 'vida', min: [3, 3], max: [8, 7], ini: [4, 4], base: 600, m2: 70, quien: 'art', d: 'Tele, sofá y dominó. Con un artista entretiene el doble.' },
    bano: { n: 'Baño adaptado', g: 'vida', min: [2, 2], max: [4, 3], ini: [2, 2], base: 700, m2: 100, d: 'Hace que cada ayuda cunda más. Uno por cada doce residentes.' },
    pers: { n: 'Sala de personal', g: 'vida', min: [3, 2], max: [6, 4], ini: [3, 3], base: 500, m2: 60, d: 'Café, sofá y quejas sobre ti. La plantilla se recupera antes.' },
    dia: { n: 'Centro de día', g: 'vida', min: [4, 3], max: [8, 6], ini: [5, 4], base: 1500, m2: 80, d: 'Llegan visitantes en autobús. Pagan por cada achaque curado.' },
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
    aula: { n: 'Aula', g: 'mejora', min: [3, 3], max: [6, 4], ini: [4, 3], base: 1800, m2: 70, d: 'Manda aquí a tu plantilla y volverá sabiendo más.' }
  };
  const OBJETOS = {
    maceta: { n: 'Maceta', coste: 60, amb: 2, tapa: 1, planta: 1, d: 'Alegra el pasillo. Hay que regarla.' },
    banco: { n: 'Banco', coste: 90, amb: .5, d: 'Las colas se llevan mejor sentado.', banco: 1 },
    clima: { n: 'Climatizador', coste: 220, tapa: 1, d: 'Frío en verano y calor en invierno, cuatro casillas a la redonda.', clima: 4.6 },
    cuadro: { n: 'Cuadro del pueblo', coste: 150, amb: 3, tapa: 1, d: 'Un bodegón enorme. Nadie sabe quién lo pintó.' },
    domino: { n: 'Mesa de dominó', coste: 240, amb: 1, d: 'Dos sitios y discusiones garantizadas.', ocio: 1 },
    naranjo: { n: 'Naranjo', coste: 180, amb: 4, tapa: 1, fuera: 1, planta: 1, d: 'Para el jardín. Huele todo el edificio.' },
    farola: { n: 'Farola', coste: 120, amb: 1, tapa: 1, fuera: 1, d: 'Para el jardín. Da ambiente de noche.' }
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
    marques: { n: 'El Marqués de la Croqueta', d: 'El título se lo dio él mismo, pero con mucha dignidad.' }
  };

  // ---------- Pueblos ----------
  // ed: rectángulos del edificio. alas: ampliaciones a la venta. pu: columna de la entrada (dos casillas).
  const NIVELES = [
    {
      n: 'Villacal de la Siesta', W: 26, H: 25, ed: [[5, 4, 16, 13]], pu: 12, caja: 16000, fama: 45, oro: 8, plata: 13, vip: 'flora', ini: 'basico', tutorial: 1,
      salas: ['dorm', 'comedor', 'cocina', 'salon', 'consulta', 'siesta', 'patio'], objs: ['maceta', 'banco', 'naranjo', 'farola'], ach: ['siesta'], sucesos: ['cole'],
      meta: { res: 10, curas: 12, sat: 50 }, carta: 'Un pueblo tranquilo. Tanto, que la gente se duerme andando. Monta tu primera residencia: Reme te lleva de la mano.'
    },
    {
      n: 'Croquetal del Río', W: 31, H: 26, ed: [[5, 4, 16, 14]], alas: [{ r: [21, 6, 7, 9], p: 4000 }], pu: 12, caja: 19000, fama: 45, oro: 9, plata: 15, vip: 'marques', gato: 1,
      salas: ['bano', 'pers', 'gim', 'croq'], objs: ['domino'], ach: ['siesta', 'rodilla', 'croqueta'], sucesos: ['cole', 'feria', 'alcaldesa'],
      meta: { res: 13, curas: 25, fama: 52 }, carta: 'Aquí se fríe todo. Hay rodillas que anuncian lluvia y vecinos con aspecto de croqueta. Vas a necesitar un manitas.'
    },
    {
      n: 'Peinado del Monte', W: 32, H: 28, ed: [[4, 4, 12, 17], [16, 4, 12, 8]], alas: [{ r: [16, 12, 12, 9], p: 6000 }], pu: 9, caja: 24000, fama: 45, oro: 10, plata: 16, vip: 'gemelas', gato: 1,
      salas: ['dia', 'pelu'], objs: ['cuadro'], ach: ['siesta', 'rodilla', 'croqueta', 'cardado'], sucesos: ['feria', 'alcaldesa', 'inspeccion', 'aumento'],
      meta: { res: 15, curas: 45, fama: 56 }, carta: 'El viento de la sierra carda sin piedad. Abre un centro de día: los visitantes pagan bien, pero no saben esperar.'
    },
    {
      n: 'Puerto Levante', W: 34, H: 28, ed: [[4, 4, 18, 16]], alas: [{ r: [22, 4, 8, 16], p: 7000 }], pu: 12, caja: 27000, fama: 42, oro: 11, plata: 18, vip: 'salitre', gato: 1, tiempo: 1,
      salas: ['termas', 'camilla'], objs: ['clima'], ach: ['siesta', 'rodilla', 'croqueta', 'cardado', 'frio'], sucesos: ['levante', 'inspeccion', 'aumento', 'palomas', 'feria'],
      meta: { res: 18, curas: 65, fama: 58, caja: 12000 }, carta: 'Verano de horno, invierno de nevera y un viento con nombre propio. Pon climatizadores y vigila las palomas.'
    },
    {
      n: 'Nietos de Abajo', W: 36, H: 31, ed: [[4, 4, 11, 19], [15, 4, 10, 8], [25, 4, 7, 19]], alas: [{ r: [15, 12, 10, 11], p: 8000 }], pu: 8, caja: 30000, fama: 42, oro: 12, plata: 19, vip: 'compas', gato: 1, tiempo: 1, rival: 1,
      salas: ['tablao', 'nietos', 'aula'], objs: [], ach: ['siesta', 'rodilla', 'cardado', 'frio', 'compas', 'nietitis'], sucesos: ['excursion', 'rival', 'aumento', 'inspeccion', 'palomas', 'cole'],
      meta: { res: 20, curas: 90, fama: 60 }, carta: 'Aquí tiene su sede don Próspero Ladrillo, y no le gusta la competencia. Si ofrece trabajo a tu gente, no te quedes mirando.'
    },
    {
      n: 'Gafas la Real', W: 36, H: 31, ed: [[4, 4, 20, 17]], alas: [{ r: [24, 4, 8, 9], p: 6000 }, { r: [24, 13, 8, 8], p: 6000 }], pu: 13, caja: 32000, fama: 40, oro: 13, plata: 20, vip: 'bombilla', gato: 1, tiempo: 1, rival: 1,
      salas: ['gafas', 'taller'], objs: [], ach: ['siesta', 'croqueta', 'cardado', 'compas', 'nietitis', 'gafas'], sucesos: ['bostezo', 'excursion', 'rival', 'inspeccion', 'aumento', 'levante'],
      meta: { res: 22, curas: 115, fama: 62, inventos: 2 }, carta: 'Nadie ve nada y todos lo buscan. Abre un taller de inventos y ten cuidado: por aquí los bostezos se contagian.'
    },
    {
      n: 'Refranes de la Sierra', W: 38, H: 34, ed: [[4, 15, 16, 13]], alas: [{ r: [4, 4, 16, 11], p: 5000 }, { r: [20, 15, 14, 13], p: 6000 }, { r: [20, 4, 14, 11], p: 7000 }], pu: 11, caja: 38000, fama: 40, oro: 14, plata: 22, vip: 'tiza', gato: 1, tiempo: 1, rival: 1,
      salas: ['radio', 'refran'], objs: [], ach: ['rodilla', 'cardado', 'frio', 'nietitis', 'gafas', 'batalla', 'refran'], sucesos: ['bostezo', 'excursion', 'rival', 'inspeccion', 'aumento', 'palomas', 'alcaldesa'],
      meta: { res: 24, curas: 140, fama: 65 }, carta: 'A quien madruga, le duele la espalda. Empiezas en un ala pequeña y tendrás que comprar el resto.'
    },
    {
      n: 'Gran Residencia del Cabo', W: 42, H: 34, ed: [[4, 5, 23, 19]], alas: [{ r: [27, 5, 11, 10], p: 8000 }, { r: [27, 15, 11, 9], p: 8000 }], pu: 15, caja: 40000, fama: 38, oro: 16, plata: 25, vip: 'tabarra', gato: 1, tiempo: 1, rival: 1,
      salas: [], objs: [], ach: Object.keys(ACHAQUES), sucesos: ['bostezo', 'excursion', 'rival', 'inspeccion', 'aumento', 'palomas', 'levante', 'feria', 'alcaldesa', 'cole'],
      meta: { res: 32, curas: 200, fama: 72, caja: 30000 }, carta: 'El sitio que todos quieren, con vistas al mar y todos los achaques conocidos. Don Próspero ya ha encargado el cartel con su nombre.'
    }
  ];
  const LIBRE = { n: 'Solar propio', W: 42, H: 34, ed: [[4, 5, 23, 19]], alas: [{ r: [27, 5, 11, 10], p: 5000 }, { r: [27, 15, 11, 9], p: 5000 }], pu: 15, caja: 60000, fama: 55, gato: 1, tiempo: 1, salas: Object.keys(SALAS), objs: Object.keys(OBJETOS), ach: Object.keys(ACHAQUES), sucesos: ['bostezo', 'excursion', 'inspeccion', 'aumento', 'palomas', 'levante', 'feria', 'alcaldesa', 'cole'], meta: {}, libre: 1, carta: 'Sin objetivos y con todo abierto. Haz lo que te apetezca.' };

  // Peticiones del vecino célebre de cada pueblo
  const PETICIONES = {
    flora: { tx: 'Aquí falta verde, criatura. Cuando haya seis plantas, hablamos.', n: 'Seis plantas', f: 'plantas', v: 6, premio: 1500 },
    marques: { tx: 'Un marqués no come de pie. Quiero un comedor con dieciséis asientos.', n: 'Comedor de 16 asientos', f: 'asientos', v: 16, premio: 1800 },
    gemelas: { tx: 'Queremos un patio… con fuente… y que nadie nos… interrumpa.', n: 'Un patio', f: 'patio', v: 1, premio: 2000 },
    salitre: { tx: 'Seis climatizadores, grumete, o me vuelvo a la mar.', n: 'Seis climatizadores', f: 'clima', v: 6, premio: 2200 },
    compas: { tx: 'Que se cure a diez personas del compás. El arte es para quien lo aguanta.', n: 'Diez curas de compás', f: 'compas', v: 10, premio: 2600 },
    bombilla: { tx: 'Termina tres inventos y te dejo el mío. No preguntes qué hace.', n: 'Tres inventos', f: 'inventos', v: 3, premio: 3000 },
    tiza: { tx: 'Quiero ver a cuatro personas de tu plantilla con matrícula de honor.', n: 'Cuatro en plantilla con nivel 5', f: 'maestros', v: 4, premio: 3200 },
    tabarra: { tx: 'Que el ánimo medio llegue a 75. Y que conste que me quejaré igual.', n: 'Ánimo medio de 75', f: 'sat', v: 75, premio: 4000 }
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
    'Se recuerda que las colas son para hacerlas, no para comentarlas.', 'El concurso de refranes lo ha ganado quien ríe el último.'
  ];
  const QUEJAS = ['¿Esto es una cola o una procesión?', 'He visto crecer esa maceta.', 'A este paso me jubilo otra vez.', 'Mi tía tardaba menos, y va con andador.', 'Voy a pedir la hoja de reclamaciones. Y un cojín.'];

  return { PUESTOS, RASGOS, ACHAQUES, SALAS, OBJETOS, INVENTOS, GENTE, NIVELES, LIBRE, PETICIONES, NM, NF, NS, AP, BIOS, MEGA, QUEJAS };
})();
if (typeof module !== 'undefined') module.exports = Datos;
