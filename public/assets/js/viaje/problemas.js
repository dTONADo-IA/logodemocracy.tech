/* Nave Ulises · viaje 1: 5 situaciones, cada una en 5 niveles del mismo razonamiento (25 problemas).
   1 Ver · 2 Separar · 3 Dudar · 4 Conectar · 5 Crear. Cada respuesta se comprueba con una regla; sin IA.
   err: qué revela cada error. misma = la prueba daría igual en los dos casos · deseo = mira lo que uno quiere, no lo que es ·
   demas = concluye más de lo que los datos permiten · confirma = busca solo lo que le da la razón · otra = distracción.
   Este archivo es el original; la copia de assets/js/viaje debe ser idéntica (tests/auditoria/viaje.test.js). */
(function (raiz) {
'use strict';
var CAPS = [
{ id:'patrulla', t:'La patrulla', intro:['Estás fuera de la nave, con la reparación a medias, y una patrulla viene hacia ti. Trae un código correcto, una voz conocida y mucho apuro.','El apuro es de ellos. El tiempo es tuyo.'],
  fin:'La patrulla apaga sus luces y se aleja. La esclusa sigue cerrada, y fuiste tú quien lo decidió.', eco:'Los troyanos aceptaron un regalo sin revisar lo que traía adentro. Eneida, libro II.' },
{ id:'senal', t:'La señal', intro:['Hay una voz en la radio de tu casco. Sabe tu nombre y promete un camino más corto.','No te pido que no escuches. Te pido que escuches bien.'],
  fin:'La oíste completa y no te moviste de tu ruta. Ahora es solo un sonido que queda atrás.', eco:'Ulises quiso oír a las sirenas, y para no seguirlas se hizo atar al mástil. Odisea, canto XII.' },
{ id:'ojo', t:'El ojo', intro:['La estación Polifemo te dejó entrar. Salir es otra cosa: un solo ojo vigila todo y decide quién es un peligro.','Averigua qué ve ese ojo, y qué cree que ve.'],
  fin:'El ojo registró tu salida. En su informe se lee: «Salió Nadie».', eco:'Ulises dijo llamarse Nadie, y el cíclope gritó que Nadie lo había herido. Odisea, canto IX.' },
{ id:'loto', t:'La estación Loto', intro:['Luz tibia, música baja, comida gratis. En la estación Loto nadie tiene prisa.','Aquí nadie te va a atacar. Por eso es difícil.'],
  fin:'Te levantaste y nadie te detuvo. Nunca hizo falta que lo hicieran.', eco:'Quien probaba el loto se olvidaba del regreso. Odisea, canto IX.' },
{ id:'itaca', t:'Ítaca', intro:['Ahí está. Más pequeña de lo que la recordabas, y llena de gente que no conoces.','Llegar no es lo mismo que volver. Examina también tu propia casa.'],
  fin:'Te quitaste el casco. Nadie tuvo que pelear. El reino nunca fue la base: era poder mirarla con tus propios ojos.', eco:'Ulises volvió disfrazado a Ítaca y puso a prueba a los suyos antes de mostrarse. Odisea, cantos XIII a XXII.' }];
var P = [
/* ═════ 1 · LA PATRULLA ═════ */
{ id:'1a', c:0, n:1, tipo:'uno', t:'El código', e:'Suena la radio de tu casco.', cita:['Tenemos el código de Ítaca','Somos de Ítaca'], q:'¿Qué hay que dar por supuesto para creerles?',
  o:['Que solo alguien de Ítaca puede tener ese código','Que el código es difícil de memorizar','Que Ítaca está lejos de aquí'], ok:0, f:['','Fácil o difícil, alguien pudo copiarlo.','La distancia no dice quiénes son.'],
  h:['De «lo tenemos» pasan a «somos». ¿Qué une las dos frases?','¿Y si el código fue robado?'], w:'Tener la llave no prueba que la casa sea tuya.' },
{ id:'1b', c:0, n:2, tipo:'separa', t:'Cuatro kilómetros', e:'Tu visor marca una nave a cuatro kilómetros. Envió un código correcto. Una voz dice que viene a ayudarte.', q:'¿Qué sabes y qué estás suponiendo?',
  o:['El código es correcto','Vienen a ayudarte','Hay una nave a cuatro kilómetros','Tu base la envió'], ok:[1,0,1,0],
  h:['Pregunta por cada frase: ¿lo comprobó un instrumento, o alguien lo dijo?','Que una voz lo diga es un hecho. Lo que dice, todavía no.'], w:'Sabes lo que marcan tus instrumentos. La ayuda y la base las puso la voz.' },
{ id:'1c', err:['misma','misma',0,'deseo'], c:0, n:3, tipo:'uno', t:'Una sola pregunta', e:'«Abra la esclusa. Queda poco tiempo». Puedes hacer una sola cosa antes de decidir.', hip:['Vienen de Ítaca','Son impostores'], q:'¿Cuál te dirá la verdad?',
  o:['Pedirles que repitan el código','Preguntarles si los envió Ítaca','Preguntarles por un hangar que no existe','Calcular cuánto necesitas su ayuda'], ok:2,
  f:['Quien lo robó también lo repetiría sin error.','Un impostor también diría que sí.','','Eso habla de ti, no de ellos.'],
  h:['Imagina la respuesta de un amigo y la de un impostor. Si son iguales, no sirve.','Busca algo que solo alguien de la base corregiría.'], w:'«En el hangar 4 está el teniente Vera», respondieron. Ítaca tiene tres hangares.' },
{ id:'1d', err:[0,'demas','demas','demas'], c:0, n:4, tipo:'uno', t:'Cuatro personas', e:'Atenea reúne la información. El registro y el sensor son confiables.', datos:['Registro: toda patrulla de Ítaca sale con dos tripulantes.','Sensor de calor: en esa nave hay cuatro personas.','La voz: «Somos patrulla de Ítaca y no hemos recogido a nadie».'], q:'¿Qué puedes asegurar?',
  o:['La voz miente en algo','La nave no es de Ítaca','Recogieron a dos personas','Llevan a dos prisioneros'], ok:0,
  f:['','Podría ser de Ítaca y haber recogido a dos.','Podría ser, pero también podría no ser una patrulla.','Nada dice quiénes son los otros dos.'],
  h:['La voz afirma dos cosas a la vez. ¿Pueden ser ciertas las dos?','Algo es falso, pero ¿sabes cuál de las dos partes?'], w:'O no son patrulla, o recogieron a alguien. No sabes cuál, pero sí que mienten.' },
{ id:'1e', c:0, n:5, tipo:'elige', k:3, t:'Control de acceso', e:'Vendrán otras naves. Diseña las reglas para decidir a quién abrirle.', q:'Elige 3 comprobaciones que cumplan todo.',
  o:['Pedir el código otra vez: 1 min','Preguntar por un hangar falso: 2 min','Contarlos con el sensor de calor: 1 min','Consultar a la base: 6 min','Hacer que apaguen los motores: 2 min','Contarlos con un dron: 3 min'],
  r:[['En total, 6 minutos como máximo.',function(s){return s[0]+2*s[1]+s[2]+6*s[3]+2*s[4]+3*s[5]<=6}],['Una debe delatar a quien robó el código.',function(s){return s[1]||s[3]}],['Una debe decirte cuántos son.',function(s){return s[2]||s[5]}],['Deben quedar sin poder moverse.',function(s){return s[4]}]],
  h:['Hay una sola forma de que no puedan moverse. Parte por esa.','Te quedan 4 minutos para dos comprobaciones. La base se los come todos.'], w:'Seis minutos, y ya no dependes de que alguien te caiga bien.' },

/* ═════ 2 · LA SEÑAL ═════ */
{ id:'2a', c:1, n:1, tipo:'uno', t:'Los que escribieron', e:'La voz es tranquila. Habla de un atajo entre dos lunas.', cita:['Todos los que nos escribieron llegaron bien','El atajo es seguro'], q:'¿Qué hay que dar por supuesto para creerlo?',
  o:['Que el atajo es más corto','Que la voz es de una persona','Que quien no llegó también habría escrito'], ok:2, f:['Corto o largo, falta saber si es seguro.','Una máquina también podría tener razón.',''],
  h:['¿Quiénes pueden escribir después de un viaje?','Piensa en los que no aparecen en la lista.'], w:'Solo escriben los que llegaron. Los demás no pueden contarlo.' },
{ id:'2b', c:1, n:2, tipo:'separa', t:'Tu nombre en la radio', e:'La transmisión dice tu nombre y se repite cada sesenta minutos. Viene de una luna helada donde se ve una sola luz.', q:'¿Qué sabes y qué estás suponiendo?',
  o:['Alguien te espera allá','La señal dice tu nombre','Se repite cada sesenta minutos','Hay alguien junto a esa luz'], ok:[0,1,1,0],
  h:['Que algo suene a invitación no lo convierte en un hecho.','¿Quién puede encender una luz? ¿Solo una persona?'], w:'Una luz encendida no prueba que haya alguien. Y tu nombre no prueba que te esperen.' },
{ id:'2c', err:[0,'misma','otra','misma'], c:1, n:3, tipo:'uno', t:'La pausa', e:'La voz parece conversar contigo. Te saluda, hace una pausa y sigue, como si te hubiera oído.', hip:['Alguien te responde','Es una grabación'], q:'¿Qué prueba lo aclara?',
  o:['Pedirle que repita una palabra que inventaste','Saludarla y esperar la pausa','Subir el volumen','Medir de dónde viene la señal'], ok:0,
  f:['','Hace la pausa siempre. Parecería que te oye en los dos casos.','Más fuerte no cambia lo que es.','Vendría del mismo lugar en los dos casos.'],
  h:['¿Qué puede hacer una persona que una grabación no?','Busca algo que la grabación no pudo prever.'], w:'Inventaste «marulén». La voz hizo su pausa y dijo: «Qué bueno oírte».' },
{ id:'2d', err:['confirma',0,'otra','confirma'], c:1, n:4, tipo:'uno', t:'Cuatro fichas', e:'La señal afirma: «Toda nave que tomó el atajo llegó a su destino». Atenea encuentra cuatro fichas, cada una con una parte oculta.', datos:['Argo: tomó el atajo. Llegada oculta.','Quimera: no tomó el atajo. Llegada oculta.','Dorada: llegó a su destino. Ruta oculta.','Tifón: no llegó a su destino. Ruta oculta.'], q:'¿Qué fichas tienes que abrir, y solo esas, para saber si alguna desmiente a la señal?',
  o:['Argo y Dorada','Argo y Tifón','Solo Argo','Quimera y Dorada'], ok:1,
  f:['Si Dorada llegó, no desmiente nada, haya tomado o no el atajo.','','Falta una: otra nave podría haber tomado el atajo sin llegar.','Ninguna de las dos puede desmentir a la señal.'],
  h:['¿Cómo sería la nave que desmiente a la señal? Descríbela entera.','Tomó el atajo y no llegó. ¿Cuáles de las cuatro podrían ser así?'], w:'Solo desmiente la frase una nave que entró y no llegó. Las demás confirman o no dicen nada.' },
{ id:'2e', c:1, n:5, tipo:'ordena', t:'Oír sin ir', e:'Quieres escuchar el mensaje completo sin cambiar de rumbo. Ordena el plan.', q:'Toca las acciones en el orden en que las harás.',
  o:['Abrir el canal','Recuperar el timón','Grabar el mensaje','Avisar tu posición a Ítaca','Cerrar el canal','Entregar el timón a Atenea'],
  r:[['Mientras el canal esté abierto, el timón lo tiene Atenea.',function(s){return s[5]<s[0]&&s[1]>s[4]}],['Solo puedes grabar con el canal abierto.',function(s){return s[0]<s[2]&&s[2]<s[4]}],['Ítaca debe saber dónde estás antes de que oigas nada.',function(s){return s[3]<s[0]}],['Para avisar tu posición necesitas tener el timón.',function(s){return s[3]<s[5]||s[3]>s[1]}]],
  h:['Parte por lo que tiene que estar hecho antes de abrir el canal.','Avisar exige tener el timón. Entonces, ¿qué va antes de entregarlo?'], w:'No confiaste en tu fuerza de voluntad: preparaste las cosas para no necesitarla.' },

/* ═════ 3 · EL OJO ═════ */
{ id:'3a', c:2, n:1, tipo:'uno', t:'Una sola cámara', e:'La estación tiene una cámara fija en el pasillo central. El sistema informa cada minuto.', cita:['No vi movimiento','No hay nadie'], q:'¿Qué está dando por supuesto?',
  o:['Que la estación es muy antigua','Que la cámara ve todo lo que pasa','Que de noche nadie trabaja'], ok:1, f:['La edad no cambia lo que la cámara alcanza a ver.','','No habló de horarios, habló de lo que vio.'],
  h:['Pasa de «no vi» a «no hay». ¿Qué tendría que ser cierto?','¿Qué pasa en los rincones?'], w:'No ver algo solo vale como prueba si estabas mirando todo.' },
{ id:'3b', c:2, n:2, tipo:'separa', t:'Riesgo 87', e:'El sistema te marca en rojo: «Riesgo 87». Ayer marcó a dos naves. Una de ellas era de carga.', q:'¿Qué sabes y qué estás suponiendo?',
  o:['Eres un peligro para la estación','Las naves de ayer eran peligrosas','El sistema te dio un 87','Una de las naves era de carga'], ok:[0,0,1,1],
  h:['Un número en pantalla es un hecho. Lo que significa, ¿también?','Que marque a alguien, ¿prueba que acertó?'], w:'El 87 existe. Que mida bien el peligro es otra cosa, y nadie la ha mostrado.' },
{ id:'3c', err:['misma','misma','misma',0], c:2, n:3, tipo:'uno', t:'Qué ve el ojo', e:'Tienes que cruzar el pasillo. Antes necesitas saber qué hace sonar la alarma.', hip:['Reconoce personas','Solo detecta calor'], q:'¿Qué prueba lo distingue?',
  o:['Cruzar caminando despacio','Esperar a que pase un guardia','Contar cuántas puertas hay','Dejar una estufa encendida en el pasillo'], ok:3,
  f:['Eres una persona y tienes calor. Sonaría en los dos casos.','También es una persona con calor. No aclara nada.','Las puertas son las mismas en los dos casos.',''],
  h:['Una persona tiene las dos cosas: forma y calor. Sepáralas.','Busca algo que tenga una y no la otra.'], w:'Sonó la alarma por una estufa. El ojo no reconoce a nadie: mide temperatura.' },
{ id:'3d', err:['demas','demas',0,'demas'], c:2, n:4, tipo:'uno', t:'La luz roja', e:'Encuentras el manual. Estas tres reglas se cumplen siempre. En este momento, la luz roja está apagada.', datos:['Si el ojo ve a alguien, suena la alarma.','Si suena la alarma, se cierra la puerta.','Si la puerta está cerrada, la luz roja está encendida.'], q:'¿Qué puedes asegurar?',
  o:['Que nadie está en el pasillo','Que el ojo está apagado','Que la alarma no está sonando','Que el ojo volverá a mirar pronto'], ok:2,
  f:['El ojo no vio a nadie. Podría haber alguien donde no alcanza a ver.','Puede estar encendido y no haber visto nada.','','Las reglas no dicen nada de lo que vendrá.'],
  h:['Recorre las reglas al revés, partiendo por la luz.','Luz apagada: entonces la puerta no está cerrada. ¿Y entonces?'], w:'Sin luz no hay puerta cerrada, y sin puerta cerrada no hay alarma. Hasta ahí llega lo seguro.' },
{ id:'3e', c:2, n:5, tipo:'grupos', t:'El formulario', e:'Para salir, el sistema te pide tres datos. Con la combinación correcta, la puerta se abre sola.', q:'Elige una opción de cada grupo.',
  g:[['Nombre',0,3],['Motivo',3,6],['Salida',6,9]], o:['Ulises','Invitado 7','Nadie','Visita','Reparación','Carga','Puerta norte','Puerta sur','Muelle'],
  r:[['No puedes dar el nombre de tu nave.',function(s){return !s[0]}],['Un invitado solo puede declarar visita.',function(s){return !s[1]||s[3]}],['Quien viene de visita sale por la puerta norte.',function(s){return !s[3]||s[6]}],['La puerta norte tiene guardia y no deben verte.',function(s){return !s[6]}],['El muelle solo se abre si declaras carga.',function(s){return !s[8]||s[5]}],['La carga pide dos firmas y viajas sin nadie más.',function(s){return !s[5]}]],
  h:['Empieza por el guardia. Si no sales por el norte, ¿qué motivo queda descartado?','Sin visita no hay invitado. Sin carga no hay muelle.'], w:'Nadie, reparación, puerta sur. El sistema abrió sin hacer preguntas.' },

/* ═════ 4 · LA ESTACIÓN LOTO ═════ */
{ id:'4a', c:3, n:1, tipo:'uno', t:'Ninguna queja', e:'Un hombre te ofrece asiento junto a la ventana. Lleva ahí un buen rato.', cita:['Nadie se ha quejado nunca','Aquí todos están bien'], q:'¿Qué está dando por supuesto?',
  o:['Que quien estuviera mal se quejaría','Que la estación es cómoda','Que tú también te vas a quedar'], ok:0, f:['','Puede ser cómoda y que alguien lo pase mal.','Habla de los demás, no de ti.'],
  h:['Pasa de «no se quejan» a «están bien». ¿Qué falta en medio?','¿Por qué alguien podría estar mal y callar?'], w:'El silencio puede ser bienestar, costumbre o cansancio. Solo, no dice cuál.' },
{ id:'4b', c:3, n:2, tipo:'separa', t:'Nueve horas', e:'Entraste por un momento. El reloj de tu nave marca que pasaron nueve horas. La comida es gratis. Nadie te pidió que te quedaras.', q:'¿Qué sabes y qué estás suponiendo?',
  o:['Pasaron nueve horas','Te quedaste porque quisiste','Aquí nadie gana nada contigo','La comida es gratis'], ok:[1,0,0,1],
  h:['Que nadie te lo pidiera, ¿prueba que lo decidiste tú?','Si algo es gratis, ¿sabes ya quién lo paga?'], w:'Nueve horas y comida gratis: eso lo sabes. Por qué te quedaste todavía está por verse.' },
{ id:'4c', err:['misma','otra',0,'misma'], c:3, n:3, tipo:'uno', t:'Por qué se quedan', e:'Hay gente que lleva meses en la misma silla. Todos sonríen.', hip:['Eligen quedarse','Perdieron la cuenta del tiempo'], q:'¿Qué prueba lo aclara mejor?',
  o:['Preguntarles si están contentos','Contar cuántos son','Mostrarles cuánto tiempo llevan','Llevarles más comida'], ok:2,
  f:['Dirían que sí en los dos casos.','El número no dice por qué se quedan.','','La aceptarían en los dos casos.'],
  h:['¿Qué le cambiaría a quien no se ha dado cuenta, y no a quien ya eligió?','Dales el dato que tal vez les falta, y mira qué hacen.'], w:'Algunos sonrieron y siguieron ahí. Otros se pusieron de pie, pálidos.' },
{ id:'4d', err:['otra','otra','rinde',0], c:3, n:4, tipo:'uno', t:'La alarma apagada', e:'Alguien apagó la alarma que dejaste puesta. Fue una de estas tres personas, y solo una. Atenea confirma que solo una de las tres frases es verdadera.', datos:['Lara: «Fue Milo».','Milo: «Yo no fui».','Sabas: «Yo tampoco fui».'], q:'¿Quién la apagó?',
  o:['Milo','Lara','No se puede saber','Sabas'], ok:3,
  f:['Entonces Lara y Sabas dirían la verdad: serían dos frases verdaderas.','Entonces Milo y Sabas dirían la verdad: serían dos.','Sí se puede: prueba con cada persona y cuenta las frases verdaderas.',''],
  h:['Supón que fue una persona y cuenta cuántas frases resultan verdaderas.','Lara y Milo se contradicen: una de esas dos frases es la verdadera. ¿Y la de Sabas?'], w:'Entre Lara y Milo, uno dice la verdad. Con eso la cuenta está llena, y Sabas miente.' },
{ id:'4e', c:3, n:5, tipo:'elige', k:3, t:'Salir a tiempo', e:'Vas a volver a entrar una última vez, a buscar a alguien. Prepara tu salida antes.', q:'Elige 3 medidas que cumplan todo.',
  o:['Una alarma en tu bolsillo','Un aviso en las pantallas de la estación','Alguien que vaya a buscarte','Dejar el motor encendido','Contarle a alguien a qué vas','Pedir que te guarden la silla'],
  r:[['Algo debe avisarte a ti aunque te olvides de mirar la hora.',function(s){return s[0]||s[2]}],['Nada puede depender de la estación.',function(s){return !s[1]&&!s[5]}],['Una alarma se apaga con un dedo: si la llevas, alguien más debe ir por ti.',function(s){return !s[0]||s[2]}],['Irán a buscarte solo si alguien sabe a qué fuiste.',function(s){return !s[2]||s[4]}],['Con el motor encendido, nadie puede dejar la nave para buscarte.',function(s){return !s[3]||!s[2]}]],
  h:['Descarta primero lo que depende de la estación. Quedan cuatro medidas.','Si alguien va a buscarte, ¿qué necesita y qué lo impide?'], w:'Una alarma, alguien que va por ti y una razón compartida. Volver también se prepara.' },

/* ═════ 5 · ÍTACA ═════ */
{ id:'5a', c:4, n:1, tipo:'uno', t:'Cuarenta mensajes', e:'Entras con el casco puesto. Una mujer habla del comandante ausente.', cita:['Nunca recibimos un mensaje','Se olvidó de nosotros'], q:'¿Qué está dando por supuesto?',
  o:['Que Ítaca ha cambiado mucho','Que el viaje fue muy largo','Que si hubiera escrito, habría llegado'], ok:2, f:['El cambio de Ítaca no explica el silencio.','Largo o corto, podría haber escrito.',''],
  h:['Pasa de «no recibimos» a «se olvidó». ¿Qué pudo pasar en medio?','Entre quien escribe y quien lee hay un camino.'], w:'Escribiste cuarenta veces. Alguien se quedó con los mensajes.' },
{ id:'5b', c:4, n:2, tipo:'separa', t:'El puesto de mando', e:'Un hombre ocupa tu silla. Lleva tu insignia y dice que lo nombraron. La firma del nombramiento no se puede leer.', q:'¿Qué sabes y qué estás suponiendo?',
  o:['Nadie autorizó el nombramiento','El hombre lleva tu insignia','Quiere quedarse con Ítaca','Dice que lo nombraron'], ok:[0,1,0,1],
  h:['Que te moleste no lo convierte en un hecho.','Una firma ilegible, ¿prueba que no hubo permiso?'], w:'También lo que nos indigna puede ser una suposición. Esa es la más difícil de ver.' },
{ id:'5c', err:['misma',0,'otra','misma'], c:4, n:3, tipo:'uno', t:'La lealtad', e:'Nadie sabe quién eres. Un oficial jura que es leal al comandante ausente.', hip:['Es leal','Lo dice por conveniencia'], q:'¿Qué prueba lo distingue mejor?',
  o:['Pedirle que lo jure otra vez','Ver si lo sostiene cuando le cuesta el puesto','Preguntarle cuántos años lleva en Ítaca','Fijarse en si conoce el himno'], ok:1,
  f:['Jurar dos veces es igual de fácil en los dos casos.','','Los años no dicen de qué lado está.','El himno lo conocen todos.'],
  h:['¿En qué momento se separan quien es leal y quien solo lo parece?','Decirlo es gratis. Busca cuándo deja de serlo.'], w:'Una palabra pesa cuando sostenerla cuesta algo.' },
{ id:'5d', err:[0,'otra','otra','otra'], c:4, n:4, tipo:'uno', t:'La sala de mensajes', e:'Alguien entró a la sala donde se perdieron tus mensajes. Hay cinco registros de esa noche, y exactamente uno está equivocado.', datos:['Conteo: a las 20:00 no había nadie adentro.','Entrada: entre las 20:00 y las 21:00 entró una sola persona.','Salida: entre las 20:00 y las 21:00 no salió nadie.','Cámara: a las 20:30 había dos personas adentro.','Piso: a las 20:40 había el peso de una sola persona.'], q:'¿Cuál está equivocado?',
  o:['La cámara','La entrada','El conteo','El piso'], ok:0,
  f:['','Aunque hubieran entrado dos, nadie salió. El piso no podría marcar una sola.','Aunque ya hubiera alguien adentro, nadie salió. El piso no podría marcar una sola.','Aun sin el piso, chocan los demás: nadie al inicio, una sola entrada y dos adentro.'],
  h:['Saca un registro y mira si los otros cuatro pueden ser ciertos a la vez.','Nadie al comienzo, entra una persona, no sale nadie. ¿Cuántas hay?'], w:'Entró una sola persona. La cámara la vio dos veces: a ella y a su reflejo.' },
{ id:'5e', c:4, n:5, tipo:'ordena', t:'Volver sin pelear', e:'Tienes las pruebas y una sola noche. Ordena el plan para recuperar Ítaca sin violencia.', q:'Toca las acciones en el orden en que las harás.',
  o:['Quitarte el casco','Mostrar los mensajes perdidos','Hablar con quien reconoce tu voz','Pedir que Ítaca vote','Reunir a los leales','Cerrar la puerta de mando'],
  r:[['Para reunir a los leales, alguien que te reconozca debe responder por ti.',function(s){return s[2]<s[4]}],['Si te quitas el casco antes de tener aliados, te arrestan.',function(s){return s[4]<s[0]}],['La puerta se cierra justo antes de quitarte el casco.',function(s){return s[5]+1===s[0]}],['Nadie creerá los mensajes sin ver tu cara.',function(s){return s[0]<s[1]}],['Ítaca vota cuando ya conoce los mensajes.',function(s){return s[1]<s[3]}]],
  h:['¿Quién puede ayudarte mientras todavía llevas el casco?','Voz, leales y puerta. Recién entonces, el casco.'], w:'Primero la confianza, después la cara, después las pruebas. Al final decidieron todos.' }
];
function estado(p, r) { if (p.tipo !== 'ordena') return r; var s = []; r.forEach(function (o, i) { s[o] = i; }); return s; }
function revisar(p, r) {
  if (p.tipo === 'uno') return { ok: r === p.ok, rotas: [], dice: p.f[r] || '' };
  if (p.tipo === 'separa') { var mal = r.filter(function (v, i) { return v !== p.ok[i]; }).length; return { ok: !mal, rotas: [], dice: mal === 1 ? 'Una frase está en el lugar equivocado.' : 'Hay ' + mal + ' frases en el lugar equivocado.' }; }
  var s = estado(p, r), x = []; p.r.forEach(function (c, i) { if (!c[1](s)) x.push(i); }); return { ok: !x.length, rotas: x, dice: '' };
}
var api = { P: P, CAPS: CAPS, revisar: revisar, estado: estado };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.Viaje = api;
})(this);
