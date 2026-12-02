# Cambios

Bitácora de la lista de pedidos de agosto de 2026. Cada entrada dice cómo estaba
antes y cómo quedó, para poder revisar una decisión sin releer el código.

El número de punto es el de la lista original. Los commits llevan ese número en
el cuerpo del mensaje, así que se los encuentra con:

```
git log --grep="Punto 8"
```

---

## Punto 8. Modo noche por defecto

**Pedido:** "poner modo noche como predeterminado".

**Antes.** El tema no seguía la preferencia del sistema operativo sino el reloj:
oscuro entre las 19 y las 7, claro el resto del día. Además una pestaña que
quedaba abierta desde la tarde se oscurecía sola al cruzar las siete, porque un
intervalo revisaba la hora cada minuto. Quien tocaba el botón del tema salía de
esa regla para siempre en ese navegador.

**Ahora.** Quien no eligió nada ve el sitio oscuro, siempre. La elección manual
sigue funcionando igual y sigue guardada.

**Por qué.** La web es una pieza de marca antes que una herramienta. El trabajo
de Halley son fotos y videos, y sobre fondo oscuro se ven como en una sala de
proyección y no como en una hoja impresa. Dejar eso librado al reloj de cada
visitante significaba que la mitad de las visitas veía la versión que no
favorece al material.

**Lo que se fue con el cambio.** El intervalo que miraba la hora y la función
que preguntaba si el usuario ya había elegido, que existía sólo como guardia de
ese intervalo.

---

## Punto 6a. Los links del menú bajan en vez de saltar

**Pedido:** "que baje, y que no se teletransporte" al apretar Servicios, Cómo
trabajamos y Contacto.

**Antes.** Los tres links saltaban de golpe al ancla. Un salto instantáneo no se
lee como haber llegado a otra parte de la misma página sino como haber cargado
otra distinta: se pierde de dónde se venía y cuánto había en el medio.

**Ahora.** El navegador baja con animación hasta la sección.

**Detalle que hubo que resolver.** La cabecera es pegajosa y mide 80 píxeles, así
que al llegar el título de la sección quedaba escondido detrás de ella. Se le
puso un margen de scroll de 96 píxeles a los destinos. Va en los destinos y no en
el link para que valga igual si alguien entra con el ancla ya puesta en la URL.

**Accesibilidad.** Quien pidió menos movimiento en su sistema vuelve al salto
instantáneo, que es exactamente lo que pidió.

---

## Punto 6b. Desenfoque de movimiento

**Pedido:** "animación de transición con desenfoque de movimiento".

**Antes.** No existía.

**Ahora.** Mientras la página baja, el contenido se desenfoca dos píxeles y
recupera el foco al llegar.

**La limitación, dicha de frente.** El desenfoque de movimiento real, el que
promedia los cuadros intermedios, no existe en la web. Esto es una simulación.
Alcanza para que el ojo lea "esto se está moviendo" en lugar de "esto parpadeó",
pero no es lo mismo que el efecto de una cámara.

**Decisiones dentro del efecto.** Son dos píxeles y no más porque de más marea y
tapa el contenido en vez de acompañarlo. La vuelta al foco dura más que la ida,
así que la página se asienta en lugar de recuperar nitidez de golpe. La cabecera
no se desenfoca: es pegajosa, no se mueve respecto de la pantalla, y borronear
algo quieto sería mentir sobre lo que está pasando.

**Por qué va en un commit aparte del 6a.** Es la parte discutible del punto. La
landing tiene cuatro videos de fondo y un filtro sobre todo eso puede pesar en
máquinas modestas. Separado, se puede revertir sin perder el scroll suave, que es
lo que resuelve el problema que se reportó.

---

## Punto 2a. Reordenar las fotos de una categoría

**Pedido:** "habilitar la opción de mover las fotos de lugar, el orden".

**Antes.** El campo de orden existía en la base y la vitrina lo respetaba, pero
no había forma de cambiarlo. Lo único disponible era subir una pieza nueva, que
cae al final, o mandar una al frente de un salto con el botón de portada. Poner
la tercera antes que la segunda no se podía.

**Ahora.** Cada pieza muestra dos flechas al pasar el mouse y se mueve un lugar
por clic. Van abajo a la derecha porque arriba ya están el tilde de selección y
la estrella de portada, y tres controles en la misma esquina se tocan entre sí
con el dedo. El botón de portada sigue existiendo y hace otra cosa: salta hasta
la primera posición.

**El problema que apareció al verificar.** La primera versión intercambiaba el
número de orden entre la pieza y su vecina. Es lo barato: dos escrituras. Pero
simulándola contra la base de producción antes de dar nada por hecho, resultó que
no funciona con los datos reales. En la categoría de presupuesto las treinta y
una piezas tienen orden cero, porque se subieron antes de que el campo se usara
en serio. Con todo empatado no hay nada que intercambiar, y para correr una pieza
había que darle un número por debajo o por encima de todo el bloque, lo que no la
movía un lugar sino al principio o al final de la lista.

**La solución.** La operación renumera la categoría entera de 0 a N con las dos
piezas ya intercambiadas. Son cuarenta escrituras en el peor caso, dentro de una
transacción, en algo que hace una persona mirando una grilla: no es un camino
crítico. A cambio, el resultado es siempre exactamente un lugar, haya empates,
huecos o los números negativos que mete el botón de portada. Y deja la categoría
ordenada, así que el movimiento siguiente parte de datos sanos.

**Verificación.** Ocho casos simulados contra las cinco categorías reales, entre
empates totales, valores negativos y los dos bordes de la lista. En todos se
mueve un lugar, o no se mueve nada cuando corresponde.

**Lo que falta del punto 2.** La segunda mitad, la cuadrícula que acomode fotos
verticales y horizontales, necesita una decisión de diseño antes de escribirse.

---

## Puntos 4 y 5. Textos de la portada editables

**Pedido:** "permitirnos modificar el texto de la parte 'lo que no negociamos'" y
"permitirnos modificar el texto de 'contanos qué día es'".

**Antes.** Los dos bloques estaban escritos adentro del código de la portada. El
de "Lo que no negociamos" era una constante con cuatro pares de título y texto;
el de contacto, dos strings sueltos en el componente. Cambiar una coma pedía un
deploy.

**Ahora.** Los dos se editan desde el panel, en Textos, y salen sin esperar nada.

**Cómo funciona.** Cada bloque es un conjunto de campos con nombre. El panel los
pinta uno por uno y la página los lee y los acomoda en su maqueta. No hay HTML ni
estructura libre: lo que se edita son las palabras, así que desde el panel no se
puede romper el diseño, ni el orden, ni los botones.

**Lo que no se guarda cae al texto original.** Una instalación nueva muestra
exactamente lo mismo que hoy sin que nadie toque nada. Y vaciar un campo en el
panel equivale a restaurarlo: un campo en blanco quiere decir "no lo tocaron", no
"dejalo vacío", así que no se puede dejar un hueco en la página sin querer.
"Volver al original" borra la fila en lugar de copiar el valor de fábrica encima,
que es la diferencia que importa el día que el texto original cambie.

**Decisiones dentro del editor.** Un bloque a la vez con un desplegable arriba,
igual que el editor de mails: apilados serían una pared de campos donde no se ve
dónde termina uno y empieza el otro. Los bloques que no están elegidos quedan
montados y escondidos, así cambiar de sección para mirar otra no borra lo que
estabas escribiendo en la primera. El desplegable marca cuáles están editados.

**Por qué esto es más que dos textos.** Es la base de los puntos 7 y 16, que
piden lo mismo para toda la web y para el simulador. La maquinaria ya está: sumar
una sección nueva es agregar una entrada al catálogo y leerla donde va. Lo que
queda de esos dos puntos es inventario, no ingeniería.

**Lo que no verifiqué.** El guardado contra la base de producción, porque
escribir ahí cambiaría el texto del sitio en vivo. Verifiqué que la portada lee
del módulo nuevo y cae correctamente al texto de fábrica, y que la pantalla del
panel responde.

---

## Punto 3. El panel usa la pantalla entera

**Pedido:** "que la cuadrícula de contenido ocupe toda la pantalla y no sobren
bordes negros (pc)".

**Antes.** El contenedor del panel de administración cortaba en 1080 píxeles. En
un monitor de escritorio el sidebar ya se lleva su parte, así que la grilla de
contenidos quedaba encajonada en el medio con el fondo del panel visible a los
dos costados. Eso es lo que se veía como bordes.

**Ahora.** El contenedor no tiene tope de ancho. La grilla de fotos llega hasta
donde llega la pantalla.

**Por qué se puede sacar sin romper el resto.** Lo que necesita ancho corto no
dependía de ese tope: el encabezado de cada pantalla ya corta su bajada en 62
caracteres, los formularios traen su propio ancho y las tablas largas viven
adentro de su propio scroll horizontal. Por eso soltar el contenedor no estira
ninguna línea de texto.

---

## Punto 15. Símbolos en el detalle del presupuesto

**Pedido:** "al haberlo personalizado a tu gusto, que aparezca el precio final y
todos los ítems incluidos (con símbolos)".

**Antes.** El precio final y la lista de ítems ya estaban. Lo que faltaba eran
los símbolos: las coberturas llevaban un punto medio de viñeta, que decía "esto
cuelga de aquello" pero no decía qué era, y los momentos y complementos no
llevaban nada.

**Ahora.** Cada línea lleva el suyo: calendario para los momentos del día, imagen
para la cobertura de fotografía, reproducir para la de video, y un más para los
complementos, que es exactamente lo que son, algo que se suma sobre la cobertura.

**La decisión que importa.** El símbolo sale del rol de la línea dentro del plan,
no de su nombre. Una línea es un momento si alguna otra cuelga de ella; es una
cobertura si ella cuelga de otra; y si no es ninguna de las dos, es un
complemento. Eso lo dice la estructura del presupuesto. La alternativa era una
tabla de nombre a ícono, que se rompe en silencio el día que Halley carga un ítem
nuevo desde el panel: quedaría sin símbolo o con el equivocado y nadie se
enteraría hasta verlo en un presupuesto emitido.

**La única excepción** mira el nombre de la opción, y es la que hace falta: entre
las dos coberturas conviene distinguir foto de video de un vistazo, porque es
justamente lo que la persona vino eligiendo momento por momento.

---

## Punto 13. Sin resolver, y por qué

**Pedido:** "revisar el formato del panel 'mi panel' en pc, hay un espacio vacío
blanco".

**Lo que busqué.** Revisé la estructura de la pantalla buscando una causa
concreta: un contenedor con alto fijo, una grilla que dejara celdas huérfanas, un
bloque condicional que se ocultara dejando su espacio. No hay ninguna. La tira de
datos usa celdas flexibles que se estiran para llenar la fila, así que tampoco
deja huecos.

**Lo que queda como hipótesis.** El contenido está en una columna de 760 píxeles
centrada, así que en un monitor ancho quedan márgenes grandes a los costados.

**Por qué no lo cambié igual.** Ensanchar esa columna empeoraría lo que hay
adentro: el plan de cuotas son filas con el concepto a la izquierda y el monto a
la derecha, y a 1080 píxeles quedarían separados por un vacío largo que hace más
difícil leer qué monto corresponde a qué cuota. Es el caso opuesto al del punto
3, donde el ancho suma porque lo que se muestra son fotos.

**Qué necesito para resolverlo.** Una captura, o saber si el hueco aparece con
una sola familia o con varias. Con eso se resuelve en minutos y sin adivinar.

---

# Cómo revertir

Cada punto está en un commit propio, y el número de punto va en el cuerpo del
mensaje. Para encontrarlo:

```
git log --grep="Punto 6" --oneline
```

Ojo con uno: el commit de los puntos 4 y 5 los cierra juntos y dice "Puntos" en
plural, así que hay que buscarlo como `--grep="Puntos 4"`. La tabla de abajo es
el índice confiable; el grep es la comodidad.

Para deshacer un punto sin tocar los demás, `git revert` sobre su commit. Genera
un commit nuevo que deshace ese cambio, así que no reescribe historial y se puede
volver a aplicar después:

```
git revert 82a66e5        # deshace el desenfoque de movimiento
git revert --no-commit 82a66e5   # lo mismo, sin commitear, para revisarlo antes
```

## Tabla de puntos y commits

| Punto | Commit | Qué revierte |
|---|---|---|
| 8 | `5211221` | Vuelve al tema por hora del día |
| 6a | `b6452b0` | Vuelve al salto instantáneo en los links del menú |
| 6b | `82a66e5` | Saca el desenfoque, deja el scroll suave |
| 2a | `19a7db3` | Saca las flechas de reordenar fotos |
| 4 y 5 | `ce65dc0` | Los textos de la portada vuelven al código |
| 3 | `651fc35` | El panel vuelve a cortar en 1080 |
| 15 | `23fe7ad` | Saca los símbolos del detalle |
| 1 | `50d9d11` | Vuelve al rebobinado a saltos (los videos siguen recodificados) |
| edición sobre la página | `f62188c` | Los textos se siguen editando, pero sólo desde el panel |
| tema base nocturno | `3cf46d2` | Vuelve a la base clara, con el oscuro por sistema y por script |
| 2b | `d72b7f9` | La vitrina vuelve a la grilla de 4:3 y a recortar las verticales |
| 7 | `fbe6909` | El hero, el cometa y el encabezado de servicios vuelven al código |
| alineación de los botones | `fc6a011` | Las filas de montos vuelven a alinearse abajo |
| visor optimista | `bf19a41` | El visor vuelve a esperar la foto grande antes de mostrar algo |
| corazón blanco y rojo | `241a953` | El corazón vuelve a ser siempre rojo |
| link editar por página | `1da4000` | El botón del panel vuelve a apuntar sólo a la portada |
| M | `448d11a` | Se van los paquetes: el panel, el paso previo y la lectura; el wizard vuelve a cinco pasos |
| F, corregido | `c0942b0` | La pregunta vuelve al regreso, con el modal de "tenías uno a medias" |
| N | `e636732` | Se va la página de videos, el visor y el botón; las columnas título y descripción quedan en la base con lo cargado |
| sonido | `d7fdbad` | Probar vuelve a sonar lo guardado, un solo reloj para los avisos, sin sonido propio; el ajuste sonidoPagoKey queda en la base sin uso |
| Ñ | `14d1c49` | Se van el modal, el link de YouTube y el marco embebido; la columna youtubeId queda en la base y los videos cargados desde YouTube dejan de verse |
| M, ajustado | `62ae4f5` | Vuelve el ícono por paquete: el selector en el editor y el cuadro al lado del nombre |
| M, corregido | `b6ff31c` | Vuelven los rótulos escritos a mano, con el desfasaje en modo paquete |
| I, ajustado | `0ede2c8` | Los cubos vuelven a girar todos sobre la vertical y hacia el mismo lado |
| N, ajustado | `eeb84cc` | El reproductor vuelve a tener sólo el botón de silencio |
| Ñ, ajustado | `5c1a18e` | Se va el selector de miniatura; la columna posterId queda en la base sin uso |
| O | `abc9d4c` | Agregar vuelve a invitar siempre; la columna invitadaEl queda en la base sin uso |
| P | `1097f51` | Marcar una cuota vuelve a cobrar siempre la mora; la columna sinMora queda en la base y los perdones ya dados se pierden |
| Q | `fc16755` | Vuelve el desplegable de una cuota sola y se va la casilla de mora vieja del alta |
| Q, corregido | `a9f7b2c` | Las casillas vuelven a elegir cuotas sueltas, y marcar una salteando anteriores vuelve a dejarla impaga |
| R | `4698083` | Vuelve la casilla de todo o nada en el alta; los perdones ya dados quedan donde están |
| S | `6a1ace5` | Vuelve la lista plana de alumnos; la tabla Subgrupo y la columna quedan en la base y las carpetas armadas se pierden |
| T | `de03f90` | Vuelve la lista plana de grupos; la tabla Colegio queda en la base, el campo vuelve a llamarse colegio y los agrupamientos se pierden |
| U | `e971d28` | Se va el envío en masa; vuelve a invitar o recordar de a un grupo por vez |
| V | `7f850b8` | Marcar a mano vuelve a no avisarle a nadie; el comprobante vuelve a nombrar sólo la primera cuota saldada |
| W | `6ed6d5a` | Se va el correo de cierre; terminar de pagar vuelve a no avisar nada; la columna cierreAvisadoEl queda en la base sin uso |
| X | `6ad4848` | Se va el aviso de repetidos; el alta vuelve a aceptar el mismo nombre escrito de otra forma sin decir nada |
| Y | `56dd89f` | Se va la entrada sin link; los emails habilitados vuelven a necesitar el link; la tabla AccesoSinEnlace y la columna abiertaSinEnlace quedan en la base sin uso |
| Z | `a0d03b9` | Se va el cupo: /entrar y el registro vuelven a mandar links sin límite |
| AA | `516710d` | Se van Gestión de fechas, el ítem del menú y el link del plan; las fechas ya movidas quedan como están y se vuelven moviéndolas; los dos procedimientos quedan sin uso |
| AB | `2d4c0f4` | La imputación vuelve a recalcular la mora a hoy sobre la suma de pagos: las cuotas pagadas vuelven a acumular mora con el tiempo; las columnas recargo y recargoFijado quedan en la base sin uso |
| AC | `5acd731` | Se va la sección Mora de la ficha y el procedimiento perdonDeMora; los perdones ya dados quedan en sinMora y siguen valiendo; volver al precio del curso vuelve a borrar la fila entera de ajuste, con el perdón y la mora fijada adentro |
| AD | `a93d60a` | El ejemplo del email vuelve a decir mama@mail.com |
| AE | `574da6f` | Se va el buscador de la tabla del curso |
| AF | `0609691` | Se va la entrada sin link por curso: el interruptor, la marca en la lista, Cursos enteros en Ajustes y el procedimiento; la columna entradaSinEnlace queda en la base sin uso y los cursos abiertos vuelven al correo; las sesiones ya abiertas así siguen vivas hasta vencer o hasta quitarlas a mano |
| AG | `9fd1a85` | El medidor vuelve a los topes del plan gratuito escritos en el código y a cortar el día a medianoche de Córdoba; el plan elegido queda guardado sin uso |
| AH | `4f54f21` | Se vuelve a mandar a dominios que no existen: esos correos rebotan y suman a la tasa de rebotes |
| AI | `36ee193` | Se va la pantalla Dominios y entrega y su botón en la bandeja. AJ, AK y AL viven en esa pantalla: hay que revertirlos antes |
| AJ | `6484b54` | Se van el webhook de Resend, los estados de entrega de la bandeja y el bloqueo de direcciones; las columnas y la tabla quedan sin uso. Hay que borrar el webhook en Resend, que si no sigue llamando a una ruta que ya no existe |
| AJ, ajustado | `4d031f3` | Con una clave de sólo envío, la salud vuelve a decir que conectar los avisos es un botón |
| AK | `0955923` | Todo vuelve a salir de EMAIL_FROM; los remitentes elegidos quedan guardados sin uso |
| AL | `817329a` | Los envíos en masa vuelven a salir de golpe; lo ya programado en Resend sale igual a su hora, así que conviene cancelar los pendientes desde la bandeja antes de revertir |
| AM | `01354b6` | Se va la API para bots y su bloque en Ajustes; el bot recibe 404 y deja de dar altas. Los alumnos que ya dio de alta quedan, y las claves guardadas en la tabla de ajustes quedan sin uso |
| AN | `321b834` | Se va la sección de Instagram de los mails y su bloque en Textos de los mails. El token y los posts quedan guardados en la tabla de ajustes sin uso, y las fotos en S3 (`instagram/`); se pueden borrar a mano |
| AN, ajustado | `6ca2f0c` | Vuelve la conexión con la API de Meta en lugar de las fotos subidas a mano. Las fotos subidas quedan en S3 y en la tabla de ajustes sin uso |
| AO | `f4d706f` | Se van el modal de por qué no llegó, el buscador de la Bandeja y el link desde la ficha del alumno. No toca datos |
| AP | `dbcda1d` | Las fotos de Instagram vuelven a ser sólo subidas, sin las de la vitrina ni las de fábrica, y el link de fábrica vuelve a halley.audiovisual (que es otra cuenta). Las elegidas de la vitrina quedan guardadas sin uso |
| AM, ajustado | `d6507d8` | La guía de la API vuelve a la versión anterior y los mensajes del alta vuelven a decir "quedó dado de alta" y "ya estaba cargado" |
| AQ | `710fb53` | Se va el bloque Escribirle a un colegio y su modal; Probar plantillas vuelve a ofrecer todos los tipos. Los mensajes ya en cola salen igual a su hora (conviene cancelarlos desde la bandeja antes), y el valor MENSAJE queda en la base sin uso |
| AR | `94cd16b` | El mensaje a un colegio vuelve a ser sólo texto: se van la imagen, el banner y el flyer. Las imágenes subidas quedan en S3 (`mails/`) |
| A | `acca85c` | Vuelve la portada grande a las páginas de servicio |
| B | `06102e3` | Las tarjetas vuelven a ser clickeables sólo en el botón |
| C | `6e2b8f3` | Los avisos vuelven a la variable de entorno |
| D y E | `1c285b9` | La fecha vuelve a ser obligatoria y se ofrecen todos los planes |
| G | `72c899e` | Vuelven las flechas de subir y bajar en todos lados |
| H | `f3b0022` | Las cuotas vuelven a tener sólo el tinte de fondo |
| F | `f8cea3c` | El presupuesto deja de guardarse a medias |
| I | `c3b61a0` | Vuelve el cuadro de película en el costado del acceso |
| J | `752dabe` | Las páginas de servicio vuelven al código, y las tarjetas con ellas |
| K | `cba99df` | Se van los corazones; la columna likes queda en la base sin uso |
| L | `4aa9b60` | Se van las valoraciones; la tabla queda en la base sin uso |

## Los dos casos que necesitan un paso más

**Punto 6.** Son dos commits. Revirtiendo sólo `82a66e5` se va el desenfoque y
queda el scroll suave, que es lo que resuelve el problema reportado. Revertir los
dos deja todo como estaba.

**Puntos 4 y 5.** El commit devuelve los textos al código, pero si alguien ya
editó y guardó desde el panel, esas filas quedan en la tabla de ajustes sin que
nadie las lea. No molestan, pero para dejarlo limpio se borran las claves que
empiezan con `texto:`.

**C.** Revertirlo deja la clave `mailAvisos` guardada en la tabla de ajustes si
alguien la cargó. No molesta: el código vuelto atrás no la lee.

**M.** Revertir el commit saca el panel, el paso previo y la lectura de paquetes,
pero la tabla `Paquete` queda en la base con lo que Halley haya cargado. No molesta:
nadie la lee. Para sacarla del todo hay que correr `npx prisma db push` después de
revertir, y eso sí borra los paquetes cargados. Los presupuestos ya emitidos no
dependen de ella en ningún caso.

**Punto 7.** Mismo caso que los puntos 4 y 5: el commit devuelve esos textos al
código, pero si alguien ya editó y guardó, quedan filas en la tabla de ajustes que
nadie va a leer. No molestan. Para dejarlo limpio se borran las claves `texto:hero`,
`texto:concepto` y `texto:servicios`.

**Punto 2b.** Revertir el commit devuelve la grilla de 4:3, pero las columnas
`ancho` y `alto` quedan en la base con sus datos. No molestan: nadie las lee y
el esquema vuelve a mencionarlas apenas se rehaga el cambio. Para dejarlo
prolijo del todo hay que correr `npx prisma db push` después de revertir, que es
lo que las saca. Y si se revierte y se rehace, las fotos no se vuelven a medir
porque las medidas siguen ahí.

**Tema base nocturno.** Revertirlo devuelve las dos vías viejas, la preferencia
del sistema y el script, así que quien tenga el teléfono en claro vuelve a ver la
web blanca hasta que corra el JavaScript. Las elecciones guardadas en los
navegadores siguen valiendo en las dos versiones: la clave de `localStorage` y los
valores no cambiaron. Lo único que hay que mirar si se revierte es que el
`color-scheme` vuelve a colgar del atributo, que es el agujero que este cambio
tapó.

**Edición sobre la página.** Revertirla no toca ningún texto guardado. Lo único
que se va es la forma de editarlos tocándolos; la pantalla de Textos del panel
queda intacta y sigue editando los mismos campos. Es la revertida más barata de
la lista.

## Lo que no se revierte con git

**El reordenamiento de fotos (punto 2a)** deja la categoría renumerada de 0 a N
la primera vez que se mueve una pieza. Revertir el código saca las flechas, pero
el orden nuevo queda: es un dato, no código. No hay nada que arreglar, sólo
conviene saberlo.

---

## Punto 1. El rebobinado de las portadas, ahora fluido

**Pedido original:** "que tengan la animación invertida cuando el cursor pase a
otro lado, porque si no se ve como un corte muy en seco".

**Lo que en realidad pasaba.** La animación invertida ya existía: al sacar el
cursor el video volvía hacia atrás en vez de cortar. Lo que no funcionaba era
cómo volvía. Se trababa, y trabado se lee como roto.

**La causa, que no estaba en el código.** Los tres videos tenían **un solo
keyframe cada uno**. En un video comprimido, sólo los keyframes se pueden mostrar
de forma directa; el resto de los cuadros se reconstruyen a partir del anterior.
Con un único keyframe al principio, pedir el cuadro 80 obliga al navegador a
reconstruir los 80 anteriores. El rebobinado pide un cuadro distinto sesenta
veces por segundo, así que estaba pidiendo lo más caro posible al ritmo más
exigente posible.

**Qué se hizo con los videos.** Se recodificaron con un keyframe cada quince
cuadros. Ahora el peor caso es reconstruir catorce, no ochenta. El costo es
tamaño: los tres pasaron de 884 KB a 2,2 MB en conjunto, porque un keyframe pesa
bastante más que un cuadro intermedio. Es un costo aceptable acá porque los
videos no se bajan hasta que la tarjeta está por entrar en pantalla: quien nunca
scrollea hasta los servicios no paga nada.

**Verificación de calidad.** Los originales sin comprimir ya no existen, así que
la recodificación partió de los archivos comprimidos y podía degradar la imagen.
Se comparó un recorte al 100% del cuadro 60 de quince, que es el más difícil de
los tres por ser escena oscura con luces, y no se distingue del anterior.

**Qué se hizo con el código.** El rebobinado pedía un cuadro nuevo en cada cuadro
de pantalla, sin mirar si el navegador había terminado de servir el anterior.
Cuando no daba abasto los pedidos se encimaban: la imagen se quedaba clavada y
después pegaba un salto. Ahora cada paso espera a que el anterior haya terminado.
Si el navegador tarda, los pasos se hacen más largos pero siguen siendo parejos,
que es lo que el ojo lee como fluido. La velocidad la sigue marcando el reloj, así
que el retroceso dura lo mismo en una máquina rápida que en una lenta: lo que
cambia es en cuántos tramos se divide.

**Lo que sigue igual.** En el teléfono no rebobina, y es a propósito: la
animación se dispara al entrar en pantalla, y cuando la tarjeta sale no hay nadie
mirándola.

---

## Editar los textos tocándolos en la página

**Pedido:** "para editar el contenido de la landing se me viene a la cabeza
integrarles una feature de web builder, que esencialmente sea un sidebar para
cambiar aspectos importantes, pero más que nada cuando hacemos click en un
párrafo que en el sidebar nos aparezca para modificar el mismo".

**Antes.** Los textos de la portada ya se podían editar, pero desde una pantalla
aparte del panel. Para cambiar una frase había que acordarse de en qué sección de
la página estaba, encontrarla en un desplegable que la nombra con el nombre que
alguien le puso en un catálogo, y después volver a la portada a ver cómo quedó.

**Ahora.** Se entra a la portada con el modo prendido, se toca la frase, y el
panel de la derecha abre justo ese campo. Se escribe, se guarda, y el texto
cambia en la página misma.

**Por qué sobre la página de verdad y no sobre una vista previa.** Una vista
previa adentro del panel reintroduce la duda que venía a sacar, que es si lo que
se ve es lo que va a quedar. Acá no hay copia: es la portada, con sus fuentes, su
ancho real y el tema que tenga puesto el navegador. Si el título entra en dos
renglones, se ve entrando en dos renglones.

**Quién lo ve.** Hacen falta las dos cosas: ser administrador y pedirlo con
`?editar=1`. Sin la cookie no alcanza con escribir la dirección; sin el `?editar=1`
un administrador ve la portada igual que cualquiera, que es lo que hay que poder
hacer para revisar el sitio. Del panel, en Textos, sale un botón que ya lleva el
modo puesto.

**Qué cuesta cuando nadie está editando.** Nada. Los textos se marcan con un
atributo que sólo se agrega en modo edición, así que el HTML que recibe un
visitante es exactamente el de antes: ni un nodo de más, ni una clase de más. La
consulta de la cookie no agrega trabajo porque la portada ya se armaba en cada
visita, que es lo que le permite mostrar la vitrina actualizada.

**Detalles que se resolvieron en el camino.**

- El punteado que marca qué se puede tocar va por fuera del texto y no lo empuja,
  así que la página en modo edición mide exactamente lo mismo que la publicada. Un
  borde la correría unos píxeles y uno terminaría ajustando un texto contra una
  maqueta que no es la real.
- Un texto que quedó vacío no se podría tocar, porque no ocupa lugar. En modo
  edición se le reserva un hueco visible, que es justo cuando más falta hace poder
  entrar a escribirlo.
- El desenfoque que aparece al bajar por los links del menú deja afuera al editor.
  No es estética: desenfocar un elemento lo convierte en el marco de referencia de
  sus hijos fijos, así que la barra y el panel habrían dejado de estar fijos y se
  habrían ido con el scroll en medio de una edición.
- La cabecera del sitio es pegajosa y se pega arriba de todo. En modo edición se
  pega cuarenta píxeles más abajo, para no meterse debajo de la barra del editor.

**Lo que no cambió.** La pantalla de Textos del panel sigue estando y sigue
sirviendo, para repasar todo junto y para encontrar un texto cuando no se sabe en
qué parte de la página estaba. Son dos puertas a lo mismo: el almacenamiento es el
que ya existía, cada texto ya era un campo con nombre. Esto sólo agrega cómo
encontrarlo.

**Lo que esto habilita.** Los puntos 7 y 16 piden lo mismo para el resto de la web
y para el simulador. A medida que esos textos entren al catálogo, quedan editables
sobre la página sin escribir nada nuevo: alcanza con marcarlos.

**Lo que no verifiqué.** El guardado contra la base de producción, por lo mismo de
siempre: escribir ahí cambiaría el texto del sitio en vivo. El guardado usa la
misma llamada que la pantalla del panel, con el mismo contenido, y esa ya está en
uso. Verifiqué que la portada marca sus doce textos sólo en modo edición, que un
visitante sin la cookie no ve nada aunque escriba `?editar=1`, y que las reglas de
estilo del modo llegan a la hoja compilada.

---

## El tema base pasa a ser el nocturno

**Pedido:** "el theme base tiene que ser el nocturno, osea el oscuro".

**Antes.** El oscuro ya era lo que veía todo el mundo, pero no era la base: era
una corrección. La paleta escrita en el CSS era la clara, y el oscuro se aplicaba
por dos caminos que corrían en paralelo, la preferencia del sistema operativo y
un script que ponía un atributo en el HTML antes de pintar. Eso funcionaba en el
caso normal y fallaba en los bordes: sin JavaScript, con el script bloqueado, o
con `localStorage` tirando una excepción, alguien con el sistema en claro se
quedaba con la web blanca para siempre.

**Ahora.** La paleta escrita en el CSS es la nocturna. El claro quedó abajo, como
lo que hay que pedir con el botón. El HTML que manda el servidor ya viene oscuro,
sin esperar a que corra nada.

**Lo que se ve no cambió.** Y eso es a propósito. La portada renderizada con el
código nuevo salió idéntica, píxel por píxel, a la renderizada con el anterior:
lo que cambió es de dónde sale el oscuro, no cómo se ve. Quien ya estaba viendo
la web no se entera de nada.

**La preferencia del sistema deja de participar.** Antes, un teléfono configurado
en claro empujaba hacia la versión clara y el script lo corregía. Ahora el tema lo
decide la marca y punto: el trabajo de Halley son fotos y videos, y sobre papel
oscuro se ven como en una sala y no como en una hoja. El botón sigue estando para
quien prefiera el claro, y su elección se sigue guardando en ese navegador.

**Qué se dio vuelta.** No alcanzaba con cambiar nueve colores. El oscuro vivía
repartido en seis bloques condicionales, cada uno escrito dos veces (una por
preferencia del sistema y otra por el atributo). Los doce se reemplazaron por seis
pares limpios de base más excepción: los colores, el color-scheme, los tintes de
cuota saldada y vencida, los dos dibujos del logo, el sol y la luna del botón, la
paleta propia de la landing y el cometa.

**Un arreglo que apareció en el camino: los controles del navegador.** El
`color-scheme`, que es lo que le avisa al navegador de qué color dibujar los
desplegables, los checkboxes, el autorrelleno y la selección de texto, colgaba del
atributo. Como el atributo ahora sólo existe para quien tocó el botón, el resto se
habría quedado con la página pintada en oscuro y el navegador convencido de que es
clara, dibujando chapa clara encima de las pantallas negras. Ahora se declara en la
raíz, junto con los colores.

**Otro que apareció al imprimir.** El `color-scheme` se hereda, así que el oscuro
de la pantalla llegaba al papel: en un PDF de prueba los checkboxes salían como
cuadrados negros sobre la hoja blanca. El bloque de impresión ya declaraba que en
papel no hay tema, así que ahora también lo declara para lo que dibuja el
navegador y no el CSS.

**Por qué el PDF no se puso negro.** Es la parte que más fácil se rompía y la
razón por la que no se rompió merece quedar escrita. El bloque de impresión y la
vista de documento del panel están fuera de toda capa de CSS, y en la cascada lo
que no está en una capa le gana a lo que sí, sin siquiera mirar especificidad. Los
colores del tema están todos dentro de capas. Por eso la hoja sigue saliendo
blanca aunque la pantalla esté negra, y por eso el comentario del CSS avisa que
sacar una de esas reglas de su capa rompería el PDF en silencio.

**Lo único que sí cambia en el papel.** Los tintes de cuota saldada y vencida se
imprimen ahora con los valores del nocturno en vez de los del diurno. Son verde y
rojo muy tenues en los dos casos y sobre blanco quedan igual de pálidos; lo miré
impreso y se lee bien. No se agregó una regla para volver a los viejos porque la
diferencia no se percibe.

**Cómo se verificó.** Con Chrome sin interfaz, que en esta máquina reporta
preferencia clara, que es justamente el caso que antes fallaba:

- La portada por defecto sale oscura, y es byte por byte la misma imagen que salía
  antes del cambio.
- Un banco de pruebas estático, sin servidor ni JavaScript de por medio, sale
  oscuro sin el atributo y claro con él, con los controles del navegador siguiendo
  al tema en los dos casos.
- El PDF impreso se abrió y se le leyeron los colores uno por uno: papel blanco,
  tinta negra, bordes grises y nada del tema oscuro adentro.
- El panel y el simulador se miraron enteros.

**Lo que no se tocó.** Los mails, que arman su propio HTML y ya se declaran claros
por su cuenta. Y la vista de documento del panel, que fuerza la hoja blanca y
sigue haciéndolo igual.

---

## Punto 2b. La vitrina deja de recortar las fotos

**Pedido:** "quieren una galería como VSCO para las fotos verticales y
horizontales". Es la respuesta al punto que había quedado abierto esperando
justamente esta definición.

**Antes.** El portfolio de cada servicio era una grilla de casilleros iguales de
4:3, y cada foto entraba recortada al casillero. A una horizontal apenas se le
notaba. A una vertical le cortaba la cabeza y los pies, que en fotos de gente es
donde está la foto. Puestas una al lado de la otra no se distinguía cuál había
sido vertical: todas terminaban siendo la misma foto apaisada.

**Ahora.** La columna fija el ancho y cada foto se lleva el alto que le
corresponde por su forma. Nada se recorta.

**Por qué columnas y no una grilla.** Una grilla con piezas de alto distinto deja
agujeros al final de cada fila. Las columnas apilan sin huecos, que es lo que da
el aspecto compacto de VSCO. El costo es el orden de lectura: se lee bajando por
una columna y no cruzando la fila. Es el mismo trato que hace VSCO, y el orden
que se puso desde el panel se sigue respetando, empezando arriba a la izquierda.

**Dos columnas en el teléfono, tres en pantalla grande.** Antes era una sola
columna en el teléfono, o sea una foto por pantalla. Dos es lo que hace VSCO y lo
que deja recorrer el trabajo en vez de mirarlo de a una.

**El problema de fondo: había que saber la forma antes de tener la foto.** Sin
eso la columna arranca en cero y se estira a los tirones a medida que cada foto
llega, y la página salta bajo el dedo justo mientras alguien la está mirando. Por
eso ahora se guardan el ancho y el alto de cada pieza.

**Las fotos nuevas se miden solas al subirlas.** El navegador ya abre la imagen
para hacerle la miniatura, así que preguntarle cuánto mide no cuesta nada. Se
mide con la rotación del EXIF ya aplicada, que es lo que evita que una vertical
de teléfono entre registrada como horizontal.

**Las fotos que ya estaban se miden solas también.** La primera vez que alguien
abre una categoría, el servidor le lee el encabezado a las que no tengan medidas
y las guarda. Corre después de contestar, así que nadie espera por eso, y a la
segunda visita ya no hay nada que medir.

Se hizo así en vez de con un script de migración a propósito. Un script hay que
acordarse de correrlo, y de volver a correrlo el día que aparezca una pieza vieja
traída de otro lado. Esto se ocupa solo y no deja nada anotado en ninguna parte
que después haya que recordar.

**Cómo se le lee el tamaño a una foto sin bajarla.** Los formatos guardan el
ancho y el alto en los primeros bytes, antes de los píxeles, así que se pide sólo
el principio del archivo. Una foto de ocho megas cuesta lo que cuesta una de
cien kilobytes. Están cubiertos PNG, JPEG, WebP y GIF, que es todo lo que la
subida acepta y produce; AVIF queda afuera porque su contenedor obliga a recorrer
cajas anidadas, y una pieza sin medir no rompe nada, sólo no reserva su lugar.

No se usó una librería. `sharp` está en el árbol de dependencias porque lo
arrastra Next, pero este proyecto no la declara: apoyarse en eso es construir
sobre algo que un cambio de lockfile puede llevarse. Y son varios megas de
librería nativa para leer dos enteros.

**Un tope, que es un pasamanos y no una política.** Nada más alto que tres veces
su ancho. Una vertical de teléfono, una de cámara y una cuadrada pasan sin que se
les toque un píxel, que es todo el punto. Lo único que ataja es lo que no es una
foto: una captura de pantalla larga o un panorama girado, que sin tope se llevan
la columna entera y empujan al resto fuera de la vista.

**Lo que no cambió.** La galería de entrega a la familia sigue con su grilla de
cuadrados parejos, y es a propósito: ahí no se mira una vitrina, se busca una
foto puntual entre cientos, y para eso las celdas iguales dejan barrer con la
vista en línea recta. Los videos del portfolio también siguen en 16:9, que es la
forma que tienen.

**Cómo se verificó.** Con doce fotos de las dos orientaciones, la marcación real
de la galería y la hoja de estilos compilada del proyecto, mirando cuatro casos:
cómo se veía antes, cómo se ve ahora, cómo se ve en el teléfono y cómo se ve una
categoría cuyas piezas todavía no fueron medidas. El lector de encabezados se
probó contra los cuatro formatos, incluidas las tres variantes de WebP, y contra
tres imágenes del repo cuyas medidas ya se conocían por otro lado.

**Y contra la base de verdad.** Con las columnas ya aplicadas, las tres páginas
de servicio se abrieron una por una. La medición de fondo corrió sola y dejó las
noventa fotos medidas en la primera visita: veintiocho de bodas, cuarenta de
egresados y veintidós de quince. Los nueve videos del hero quedaron afuera, como
corresponde.

Ahí apareció el tamaño real del problema que se venía arrastrando: **veintiuna de
esas noventa fotos son verticales**, y a las veintiuna se les estaba cortando
cabeza y pies para meterlas en el casillero apaisado. Mirando la página de
egresados antes y después con las fotos reales se ve derecho: los retratos que
salían cortados a la altura de las piernas ahora salen enteros.

---

## Punto 7. El hero, el cometa y el encabezado de servicios, editables

**Pedido:** "en el web builder faltan varios campos de texto que sean editables,
desde el hero hasta cuatro tipos de día".

**Antes.** Se podían editar doce textos: los de "Lo que no negociamos" y los de
contacto. Todo lo que está arriba de eso seguía escrito en el código, o sea que
cambiar el eslogan de la portada pedía un deploy.

**Ahora.** Son veintiséis. Se sumaron tres secciones enteras: el hero, la del
cometa y el encabezado de los servicios.

**El titular del hero son tres campos y no uno.** Podría haber sido un solo texto
con saltos de línea, y estaría peor. El eslogan corta donde corta a propósito, y
en un campo único ese corte pasaría a depender de dónde termine la palabra y de
cuán ancha sea la pantalla. Además el tercer renglón se pinta distinto, que en un
campo único no se podría. Lo mismo con el título del cometa, que son dos
renglones y el segundo va en gris.

**También se pueden editar los dos botones del hero**, y el mensaje con el que se
abre el WhatsApp cuando alguien toca el primero.

**Ese mensaje destapó un hueco del editor.** No se ve en ninguna parte de la
página: vive adentro del link. Así que era un campo que existía en el catálogo y
no había forma de tocarlo sobre la página, sólo desde la pantalla del panel. El
editor sobre la página dejaba de ser una puerta completa.

Se resolvió listando, abajo del campo abierto, los demás campos de esa misma
sección. Se toca cualquier texto de la portada y desde ahí se llega a todos los
de su bloque, se vean o no. La lista se esconde mientras hay cambios sin guardar:
cambiar de campo desmonta el que estaba, y perder lo escrito por tocar un link es
la clase de cosa que hace desconfiar de un editor.

**Lo que sigue en el código.** El nombre y la línea de cada una de las cuatro
tarjetas. No es un olvido: esos textos los comparten la portada y la página de
cada categoría, y tienen que decir lo mismo en los dos lados, así que moverlos es
un trabajo aparte y no una entrada más en el catálogo.

**Cómo se verificó.** Manejando el editor de verdad desde el navegador, con la
cookie de administrador puesta: la portada marca sus veintiséis campos, tocar la
bajada del hero abre su campo, la lista de al lado ofrece los otros siete del
bloque, y tocar el del mensaje de WhatsApp lo abre con su texto adentro aunque no
se vea en la página. Escribiendo sin guardar, la lista se reemplaza por el aviso.
Un visitante sin la cookie sigue sin recibir un solo atributo de más.

Y se comparó el titular renderizado antes y después: los tres renglones ahora van
envueltos en etiquetas propias, que son de las que no cambian cómo se corta una
línea, y el estilo del titular no tiene ninguna regla que dependa de eso.

---

## Los botones que quedaban debajo de su campo

**Reportado con una captura:** el botón "Aplicar a todas" flotando más abajo que
el campo que le corresponde, sin llegar a tocarlo. Y la aclaración de que pasaba
en varios lugares.

**Por qué pasaba.** Un campo del panel son tres cosas apiladas: la etiqueta
arriba, el campo, y la nota abajo. Esas filas estaban alineadas por abajo, así
que el botón se ponía a la altura de lo último que hay en la columna, que es la
nota y no el campo. Un renglón más abajo.

Por eso pasaba en algunos y no en todos: los campos sin nota terminan en el
campo, y ahí alinear por abajo daba lo correcto. El desfasaje aparecía sólo donde
había una nota, que es justamente donde estaba la captura.

**Qué se cambió.** Esas filas ahora se alinean por el centro. El desfasaje pasó de
veintiséis píxeles a cero, y no por casualidad: la etiqueta de arriba y la nota de
abajo son del mismo cuerpo de letra, así que el centro de la columna cae justo en
el centro del campo. De yapa acomoda el bloque de la izquierda de cada fila de
cuota, que también estaba pegado abajo.

**Cuántos eran.** Tres filas, todas en la pantalla de montos de un alumno. Se
buscaron por todo el panel con un barrido que marca cualquier fila alineada por
abajo que tenga adentro un campo con nota, y después del arreglo el barrido no
encuentra ninguna.

**Cómo se verificó.** Antes de elegir se midieron las tres alternativas en el
navegador, con la hoja de estilos real, comparando el centro del botón contra el
centro del campo: alineado abajo daba 26 píxeles, centrado daba 0, y una tercera
opción con un espaciador invisible daba 2 pero desacomodaba el bloque de la
izquierda. Se eligió por la medición y no de ojo.

**Queda anotado en el código** por qué esas filas van centradas. Es de las cosas
que se "arreglan" de vuelta al revés si no está dicho.

---

## El visor deja de hacer esperar para pasar de foto

**Pedido:** "estaría tardando mucho el lightbox de la galería de los servicios en
cambiar a la siguiente foto rápido, no es optimista esa parte de la interfaz".

**Antes.** Al tocar la flecha cambiaba la dirección de la imagen y la pantalla se
quedaba con la foto anterior hasta que la nueva terminara de bajar: un pedido a
nuestro servidor, un redirigido a S3 y unos megas de archivo. El contador ya
decía el número nuevo mientras se seguía viendo la foto vieja, así que con el
dedo apurado se sentía trabado, como si el clic no hubiera entrado.

**Ahora.** Aparece al instante la miniatura, que ya está en el navegador porque
es la que se venía mirando en la grilla, y la foto grande entra encima cuando
llega. Además, mientras se mira una, se van bajando la anterior y la siguiente.

**Cuánto cambió.** Medido en el navegador, con la caché vacía y la red frenada a
algo parecido a un teléfono con mala señal, contando desde el clic hasta que se ve
la foto que se pidió:

| Paso | Antes | Ahora |
|---|---|---|
| primero | 16.117 ms | 9 ms |
| segundo | 4.432 ms | 7 ms |
| tercero | 5.716 ms | 5 ms |

**Primero la miniatura de la vecina, después la grande.** El adelanto empezó
pidiendo sólo las fotos grandes, y con eso el tercer paso todavía tardaba un
segundo y medio: era el caso donde la miniatura de esa foto tampoco estaba
bajada. La miniatura pesa unas cuarenta veces menos, así que pedirla primero es lo
que hace que el próximo paso se vea al instante; pedirla después la dejaba
esperando detrás de varios megas que en ese momento no hacían falta.

**Detalles que se resolvieron en el camino.**

- La miniatura es la que fija el tamaño de la caja, y la grande se acomoda encima.
  Va así porque la grande no mide nada hasta que baja, y una caja que crece cuando
  llega la foto es el mismo salto que se estaba tratando de sacar.
- La estructura es siempre la misma, esté cargada o no, y lo único que cambia son
  los estilos. Cambiar la estructura justo en el momento en que la foto llega es
  pedir un parpadeo.
- Una foto que ya estaba en el navegador puede terminar de cargar antes de que el
  código alcance a escuchar el aviso, y ahí el aviso no llega nunca y la foto se
  quedaría borrosa para siempre. Se pregunta por el estado del elemento en vez de
  confiar en haber llegado a tiempo.
- Volver a una foto ya vista no la muestra borrosa de nuevo: se recuerda cuáles ya
  bajaron. Desenfocar una foto que ya está en el navegador sería inventar una
  espera que no existe.

**Las piezas viejas sin miniatura** siguen esperando la grande, como siempre. No
hay nada que mostrar antes.

**Una medición que estuvo mal y se corrigió.** El primer intento preguntaba si
había algo pintado en el visor, y daba veinte milisegundos en las dos versiones.
Estaba midiendo mal: en la versión vieja la foto anterior sigue en pantalla, así
que siempre había algo pintado. Ese es justamente el defecto. La medición buena
pregunta si lo que se ve corresponde a la foto que se pidió. Y el primer par de
corridas compartió caché entre las dos versiones, lo que le regalaba a la vieja
todo lo que la nueva había bajado; se repitió con el navegador limpio cada vez.

---

## Segunda tanda: el plan hablado con Halley

Trece puntos, ordenados de chico a grande, un commit por punto salvo donde dos
se definen entre sí. Los primeros cinco:

### A. Las páginas de servicio pierden la portada grande

**Pedido:** las portadas grandes arriba de la galería tipo VSCO ocupan mucho
espacio, sacarlas.

**Qué cambió.** Se va el bloque de 21:9 entre el titular y la galería. La primera
pieza subida era esa portada y la galería arrancaba en la segunda; ahora todo lo
subido es galería. Sacar la portada sin ese cambio habría hecho desaparecer una
foto: bodas pasa de 27 en la galería a 28.

### B. Las tarjetas de servicio se clickean enteras y el botón acompaña

**Pedido:** que el hover de la portada prenda el botón a la vez, y cursor de
pointer para saber que se puede clickear.

**Qué cambió.** Un link estirado cubre la tarjeta entera, debajo del texto y los
botones, que siguen siendo suyos: el cursor avisa en cualquier parte de la foto y
tocarla entra. Y el botón "Ver" se prende con el hover de la tarjeta, no sólo con
el suyo: la tarjeta es el link y el botón es su etiqueta. El link estirado no
tiene nombre accesible ni parada de tabulador, porque el botón "Ver" ya es el
mismo destino con nombre y sería leerlo dos veces.

**Verificado** con el cursor de verdad sobre la tarjeta: el cursor es pointer y
el fondo del botón pasa a blanco.

### C. El email de avisos se configura desde el panel

**Pedido:** email para notificaciones de administración configurable en
settings, para gestionar dónde llegan los avisos de pago.

**Qué cambió.** Un campo "Email de avisos" en Ajustes. Reemplaza a la variable de
entorno como destinatario de "Pago recibido" y "Pago incompleto", que son los
únicos avisos que hoy le llegan a Halley. Es otra casilla que la de contacto a
propósito: la de contacto se publica en la web y le escribe cualquiera; ésta es a
la que quieren que les lleguen las cosas que pasan, y pueden no ser la misma
persona. Vacío cae a la variable de entorno, así que nada cambia hasta que lo
toquen.

### D y E. "Todavía no tengo fecha", y las cuotas según la fecha

**Pedido:** opción de no tengo fecha en el presupuesto. Y que la cantidad de
cuotas ofrecidas sea proporcional a la fecha del evento: si es en menos de nueve
meses, que no haya opción de nueve cuotas.

**Van juntos** porque uno define al otro: sin fecha hay que decidir qué cuotas se
ofrecen, y Halley decidió que sólo el pago único.

**La fecha.** El paso la exigía sí o sí, aunque fuera aproximada. Quien está
averiguando antes de tener salón no tiene ni aproximada, y lo que hacía era
inventar una para poder seguir, que es peor que ninguna: la hoja después dice una
fecha que nadie dijo. Ahora hay una casilla; al marcarla el campo se va (un campo
apagado con una fecha adentro sigue diciendo esa fecha), y el presupuesto sale con
la fecha a confirmar, que la hoja y el panel ya sabían mostrar.

**Las cuotas.** La última tiene que caer antes del evento: nadie va a estar
pagando la fiesta después de la fiesta. Con el evento a N meses enteros entran los
planes de hasta N cuotas, y el pago único entra siempre. Los meses van para
abajo: a dos meses y veinte días son dos, porque la tercera cuota no llegaría a
cobrarse. Una línea arriba de la lista explica por qué hay menos opciones, y si el
plan que estaba elegido queda afuera al cambiar la fecha, se pasa al más largo de
los que quedan.

**Cómo se verificó.** La regla vive junto a los planes, en datos, y se probó con
once casos borde (sin fecha, nueve meses justos, ocho meses y veintinueve días,
hoy, una fecha pasada, una fecha rota). En el navegador se recorrió el simulador
entero dos veces: marcando "no tengo fecha" llega al pago con la explicación y
sólo el pago único; eligiendo una fecha a cinco meses llega con la explicación
"con el evento a 5 meses" y el pago único a la vista. La segunda fila de esa
lista quedó debajo del pie fijo en la captura; que sea "3 cuotas" y nada más lo
sostienen la regla probada y que el plan elegido no era el pago único.

### G. Las fotos de la vitrina se reordenan arrastrando

**Pedido:** cambiar las flechas de subir y bajar por arrastrar y soltar.

**Qué cambió.** Con cursor, cada foto tiene un tirador abajo a la derecha: se
agarra, se lleva y se suelta. La que se lleva se atenúa y el lugar donde caería
se marca. Las flechas quedan sólo en pantallas táctiles, donde arrastrar con el
dedo tapa justo lo que se mueve y compite con el scroll; fue la decisión que
tomamos entre las dos opciones.

**Por qué eventos de puntero y no el arrastrar nativo.** El nativo ya lo usa la
zona de subida para recibir archivos, y los dos se pisarían. Y el tirador queda
fuera de la selección por rectángulo, que es lo que empieza al bajar el mouse en
cualquier otra parte de la grilla.

**La lista se acomoda apenas se suelta**, antes de que el servidor conteste.
Esperar la respuesta para ver la foto en su lugar es lo que hace que un arrastre
se sienta como si no hubiera entrado. Si el servidor rechaza, vuelve el orden
anterior.

**El servidor recibe la lista entera ya ordenada** y la numera de cero en
adelante. Describir el resultado y no "esta pieza va al lugar N" es lo que evita
que dos arrastres seguidos se pisen; si la categoría cambió en el medio, rechaza
entero.

**Y numera en una sola sentencia.** La primera versión hacía treinta
actualizaciones seguidas dentro de una transacción, y contra una base que está
lejos eso tardaba entre cinco y ocho segundos por arrastre. Ahora es un solo
UPDATE con la tabla de valores adentro, y tarda menos de un segundo. En el camino
apareció un problema del bundle de desarrollo: los helpers de SQL de Prisma y el
cliente salían de dos copias del módulo generado, y el fragmento llegaba a la
base como texto literal. Se resolvió armando la consulta con marcadores
numerados; cada valor viaja como parámetro, nada del usuario entra al SQL.

**Cómo se verificó.** Con el mouse de verdad sobre el panel: una foto llevada del
primer lugar al tercero aparece tercera en la base, y llevada de vuelta queda
como estaba, así que la vitrina real no cambió. Fingiendo un dispositivo sin
cursor aparecen las 28 flechas y ningún tirador. El UPDATE se probó además aparte
contra la base: toca las 28 filas en 368 milisegundos.

### H. Cada cuota lleva un rótulo de color

**Pedido:** colores que representen los estados de cuotas para los clientes,
como el de admin pero para usuarios.

**Lo que encontré.** El listado de cuotas ya era el mismo componente en el panel
y en la pantalla de la familia, con los mismos tintes verde y rojo. Pregunté qué
faltaba y la respuesta fue un rótulo por cuota.

**Qué cambió.** Cada fila lleva un rótulo con la palabra y el color: verde
"Pagada", rojo "Vencida", gris "Pendiente". Los tintes eran tenues a propósito,
y en el tema oscuro un tinte al trece por ciento es casi nada; el rótulo lo dice
sin depender de que el ojo distinga un fondo apenas verdoso de uno apenas rojizo.
La pendiente va con rótulo y no sin él: si sólo dos estados llevaran etiqueta, la
fila sin etiqueta se leería como "falta información".

**El verde entra al sistema como token**, con su valor para cada tema. Es la
segunda excepción al blanco y negro, por la misma razón que el rojo: el color
informa, no decora. Verificado en los dos temas con la hoja de estilos compilada.

### F. El presupuesto a medias se puede retomar

**Pedido:** un modal de "seguir armando" si la persona sale del armado, para
retomar por si salió sin querer.

**Qué cambió.** El armado se guarda en el navegador a medida que avanza, sin
botón: un "guardar borrador" que hay que apretar es justamente lo que nadie
aprieta antes de cerrar sin querer. Al volver al simulador, un modal pregunta si
se sigue con eso o se empieza de nuevo. Seguir restaura el evento, lo elegido,
los datos, la fecha, el plan y el paso.

**Tres límites a propósito.** Recién se guarda desde que hay algo elegido, porque
un borrador vacío no vale la pregunta. Caduca a la semana: uno de hace dos meses
es más molestia que ayuda. Y editar un presupuesto ya emitido por su código no
ofrece nada, porque ése ya tiene su página. Al generar el presupuesto, el
borrador se borra.

**Por qué en el navegador y no en el servidor.** Hasta el paso tres no hay nadie
del otro lado: no se pidió nombre ni mail. No hay a quién atarle un borrador.

**Cómo se verificó.** En el navegador: se eligió un momento con su cobertura, se
pasó al paso siguiente, se fue a la portada y se volvió. El modal apareció,
"seguir" dejó el wizard en el paso guardado y un paso atrás mostró el momento y
la cobertura marcados; "empezar de nuevo" limpió el borrador y la visita
siguiente no preguntó nada.

### I. El costado de las pantallas de acceso, con fotos reales en cubos

**Pedido:** el slider de fotos a la derecha del login está en blanco; que sea un
mosaico de fotos que cambian, idealmente cubos 3D rotando, solo para computadora.
Y la portada de la pantalla de ingreso de eventos con un collage transicionando.
Son el mismo componente: el marco de acceso lo comparten el login, el registro y
la página de cada grupo.

**Antes.** Diapositivas con un cuadro de película dibujado como marcador,
esperando que alguien dejara archivos en una carpeta. Nunca pasó.

**Ahora.** Nueve cubos en tres por tres, con una foto en cada una de sus cuatro
caras, que giran de a uno para cambiar de foto. Se alimentan solos de la vitrina:
seis de egresados, seis de bodas y seis de quince, entremezcladas. Gira uno cada
dos segundos y no todos juntos, que sería una máquina tragamonedas. Con el cursor
encima se detiene, y quien pidió menos movimiento lo ve quieto. En el teléfono
sigue oculto, como estaba.

**La consulta es pública** porque las pantallas de acceso son públicas. No expone
nada nuevo: son las mismas fotos y las mismas direcciones que la portada muestra
a cualquiera, y sólo miniaturas.

**Un detalle de geometría que apareció al mirarlo.** La primera versión no
mostraba las líneas de la grilla: la cara de adelante de cada cubo estaba
empujada hacia el ojo y la perspectiva la dibujaba un nueve por ciento más
grande, pisando a las vecinas. El cubo va ahora retraído esa misma distancia,
así la cara de adelante queda en el plano de la celda.

**Cómo se verificó.** Nueve cubos, treinta y seis caras con foto, dieciocho fotos
distintas y ninguna rota; un cubo giró dentro de los cinco segundos; y una
captura a mitad de giro muestra las dos caras a la vista y las líneas de la
grilla entre celdas.

### J. Las páginas de servicio se editan tocándolas

**Pedido:** el mismo web builder de la portada para las páginas de servicio, y
editar el contenido de la página de servicios.

**Qué cambió.** Cada página de servicio tiene su bloque en el catálogo: nombre,
línea, titular, entrada, las cuatro cosas que incluye con título y texto, y la
aclaración. Con `?editar=1` y la cookie de administrador se tocan y se cambian
igual que en la portada; sin eso el HTML es el de siempre.

**Lo que se destrabó de paso.** El nombre y la línea de cada servicio habían
quedado en el código en el punto 7, porque los comparten la portada y la página
de cada categoría y tenían que decir lo mismo en los dos lados. Ahora los dos
lados leen el mismo bloque: se cambia una vez y se ve en los dos. El mensaje de
WhatsApp de la página usa el nombre editado también.

**Los cuatro bloques se arman con una función y no a mano**, para que tengan
exactamente los mismos campos: es lo que deja que la página los lea sin
preguntar de cuál se trata. Y salir del modo edición vuelve a la página en la
que se estaba, no a la portada.

**Cómo se verificó.** Con la cookie de administrador, la página de bodas marca
sus doce campos y muestra la barra del editor; sin la cookie, cero marcas. La
portada marca ahora también el nombre y la línea de las cuatro tarjetas:
treinta y cuatro campos en total.

### K. Un corazón con contador en cada foto

**Pedido:** contador de likes para las galerías, sin sesión, que suba con cada
toque al corazón, asegurado con rate limiting para que no se pueda explotar.

**Qué cambió.** Un corazón chico abajo a la izquierda de cada foto del
portfolio, siempre a la vista, con la cuenta al lado. Se toca y sube. El número
sube apenas se toca y el servidor confirma después; esperar la respuesta para
moverlo es lo que hace sentir que el toque no entró.

**El corazón deja de significar dos cosas.** Elegir fotos para el presupuesto
usaba también un corazón. Decidimos entre las opciones que el corazón sea el
like público y que elegir marque con un tilde.

**El freno.** Es un contador público y anónimo, así que la única defensa contra
un bucle que lo infle es el freno por origen: treinta likes por minuto por IP, y
un solo like por foto por IP por hora. Ninguno es infranqueable (una red de
teléfonos comparte IP; un atacante puede rotarla), pero suben el costo de hacer
trampa muy por encima de lo que vale un número en una vitrina. Si el freno lo
para, el servidor devuelve la cuenta sin tocar y la pantalla la corrige. Además
el navegador recuerda qué fotos ya likeó, que es lo que evita el doble toque
accidental y deja el corazón pintado al volver.

**Cómo se verificó**, contra el servidor y la base de verdad: un toque suma uno
en pantalla y en la base y no abre el visor; el segundo toque no suma; treinta y
un pedidos seguidos a fotos distintas desde la misma IP cuentan treinta y
frenan el resto; volver a intentar con las mismas fotos frena los treinta y uno.
Los likes de prueba se devolvieron a cero: ninguna foto quedó con un número que
nadie le dio.

**En el camino.** La columna nueva pidió regenerar el cliente de la base, y el
archivo del motor estaba tomado por tres servidores de desarrollo que habían
quedado zombis de corridas anteriores, que además tenían agotadas las quince
conexiones del pool. Se mataron sólo esos tres, identificados por su línea de
comando, sin tocar los procesos de otros proyectos.

### L. Valoraciones después del servicio

**Pedido:** un sistema donde puedan mandar emails pidiendo feedback, con un link
mágico para subir una reseña con nombre, comentario, estrellas y foto de perfil
opcional; que venza a la semana y sea de un solo uso. Google en standby, como
dijeron.

**Cómo funciona.** Desde la ficha del alumno, "Pedir valoración" manda el mail
con el link. El link abre un formulario con estrellas, nombre, comentario y foto
opcional. Lo que llega queda esperando en la pantalla Valoraciones del panel
hasta que lo publiquen; recién ahí sale en la portada, en una sección nueva que
sólo existe si hay alguna publicada.

**Una sola fila para los tres momentos.** El link nace con el pedido y usar el
link es completar esa misma fila, con la misma mecánica que el link de acceso.
Así no hay forma de que una valoración llegue sin que alguien la haya pedido, y
el pedido y lo recibido nunca se pueden desatar. Completar y consumir van en la
misma escritura: si se marcara usado antes de guardar el texto, un corte en el
medio dejaría un link muerto y una valoración vacía.

**A quién se le manda.** A los responsables registrados, o al contacto si no hay
ninguno, igual que la invitación. Cada dirección recibe su propio link, porque un
link de un solo uso no se puede compartir entre dos personas.

**La foto.** Sube directo a S3 con una URL firmada atada al link, y la key la
elige el servidor: sin el token no se firma nada, y nadie decide dónde cae el
archivo. Al enviar se comprueba que la key sea de esa valoración, para que no se
pueda colgar una foto ajena ni un objeto cualquiera del bucket. Se sirve por su
propia ruta, pública sólo si la valoración está publicada.

**El mail es una plantilla editable más**, como las otras seis: asunto, título,
párrafo y nota se cambian desde el panel.

**Cómo se verificó**, contra el servidor y la base de verdad, con filas de prueba
que después se borraron: el link vencido y el inventado explican por qué no
andan; el válido abre el formulario; enviar completa la fila y reabrir dice que
ya se usó; el panel la lista, publicarla la pone en la portada con su nombre y
despublicarla la saca; eliminar la borra. El pedido contra un alumno real creó
el link de siete días y la notificación con el asunto y el link, sin enviar nada
porque el modo de correo es bandeja.

**Lo que queda para M.** El paso previo con presupuestos prearmados sigue
bloqueado: los tres paquetes todavía no están definidos por Halley.

---

### M. Presupuestos prearmados, y dos arreglos que vinieron con el pedido

**Pedido:** "que los chicos puedan armar presupuestos prearmados con las
opciones ya existentes. Ellos quieren usar íconos para listar los servicios."
Más dos observaciones: que todavía no se veía cómo editar el texto de las
páginas de servicio, y que los corazones fueran blancos antes de tocarlos y
rojos después.

#### El corazón

**Qué pasaba.** La galería ya pedía blanco antes y rojo después, pero el dibujo
del corazón ignoraba el color que le pasaban y pintaba siempre rojo. El antes y
el después son lo que le dice a la persona que su toque entró; iguales, no había
forma de saberlo.

**Qué cambió.** El corazón respeta el color y el grosor como las demás marcas, y
suma un estado hueco para el "todavía no". Blanco y hueco antes; rojo, lleno y
más grueso después. Verificado en la página real: el trazo del primer corazón
de egresados sale blanco, sin relleno, y hay cuarenta.

#### El botón "Editar sobre la página"

**Qué pasaba.** Las páginas de servicio eran editables desde el punto J, pero el
único camino para llegar era escribir la dirección a mano con `?editar=1`: el
botón del panel apuntaba siempre a la portada. Nadie la escribió, y con razón
se veía como que no se podía.

**Qué cambió.** Cada bloque del catálogo de textos declara en qué página vive, y
el botón del panel abre la página del bloque elegido en el desplegable.
Verificado en el panel: con "Portada" el botón lleva a `/?editar=1`; al elegir
"Página de bodas" pasa a `/servicios/bodas?editar=1`.

#### Los paquetes

**Qué es un paquete.** Una selección del catálogo con nombre, texto corto e
ícono. Los mismos momentos, coberturas, complementos y locaciones que ya
existen, elegidos de antemano por Halley. No tiene precio propio a propósito: la
selección se guarda por clave de ítem y el total se calcula en vivo contra el
catálogo, con las mismas funciones que usa el wizard. Así un cambio de precio en
el catálogo se ve en el paquete al instante, y un ítem que se apaga se cae solo.

**Dónde se arman.** En el panel, en Presupuestos, botón "Paquetes", al lado de
"Flujo del presupuesto". Una pestaña por evento. Se marca del catálogo lo que va,
se elige un ícono de un set cerrado, y a la derecha se ve la tarjeta tal cual la
va a ver la persona, con el total. No se puede guardar un paquete que no sea
contratable tal cual: al menos un momento, cada momento con foto o video, y una
locación donde haga falta. Es la misma regla que el wizard le impone a la
persona y que el servidor vuelve a comprobar al emitir; guardar algo que no la
cumple sería ofrecer al público una tarjeta que al tocar "generar" falla. Se
pueden apagar sin borrar, ordenar y borrar, igual que los ítems del catálogo.

**Qué ve el visitante.** Un paso nuevo antes del armado: "¿Cómo lo armamos?",
con una tarjeta por paquete y una más, punteada, "Armarlo a mi medida". Cada
tarjeta lista lo que incluye con el mismo detalle que después aparece en el pie
y en la hoja, símbolo por línea (calendario para el momento, foto o video para
la cobertura, más para el complemento), y el total. Es a propósito que sea la
misma pieza: lo que se ve acá es lo que se va a pagar.

**Dos recorridos y no uno con desvío.** Quien elige un paquete ya decidió qué
contrata: pasarlo igual por momentos y complementos sería hacerle confirmar una
por una las cosas que acaba de aceptar en bloque. Va directo a contacto, fecha y
pago: cuatro pasos. Quien arma a medida hace el recorrido completo: seis pasos,
como se pidió ("paso 1 de 6 en lugar de 5"). Y desde cualquier paso del recorrido
corto hay un "Ajustar a mano" que abre el armado con la selección del paquete ya
puesta, para quien quiere cambiar una sola cosa sin empezar de cero.

**Si no hay paquetes, nada cambia.** El paso previo existe sólo cuando el evento
tiene paquetes cargados. Sin ninguno, el wizard arranca en el armado con sus
cinco pasos, exactamente como hoy. Es lo que permite publicar esto antes de que
Halley cargue el primero.

**El borrador que se retoma** guarda ahora también el modo y el paquete elegido.
Si al volver el paquete ya no existe, cae al armado a medida en vez de quedar
en un paso que no está.

**Cómo se verificó**, con el navegador contra la app y la base real, en un solo
recorrido: el panel abre vacío y avisa que no hay paquetes; al agregar uno, el
editor pide primero un ítem, después la cobertura, y recién con la locación
marcada dice que se puede contratar, con el total en la vista previa; al crearlo
aparece en la lista con su ícono, su total y "1 ítem del catálogo". Como
visitante, la entrada pasa a "Paso 1 de 6" con la tarjeta del paquete (dos
líneas, dos símbolos, total) y la de armar a medida; elegir el paquete lleva a
contacto en "Paso 2 de 4", con la tira del paquete arriba y el total en el pie;
"Ajustar a mano" abre momentos en "Paso 2 de 6" con el momento ya marcado;
"Armarlo a mi medida" abre momentos en "Paso 2 de 6"; y "Volver" desde ahí
vuelve al paso previo, no al evento. Después se borró el paquete de prueba desde
el panel, la entrada volvió a "Paso 1 de 5", y la base quedó en cero paquetes.

**Lo que costó medir.** Dos veces el arnés dio todo en rojo por su culpa y no
del código: `innerText` devuelve los títulos en mayúsculas porque el CSS los
transforma, así que "Paso 1 de 5" no coincidía con "PASO 1 DE 5"; y la página
del panel tiene dos diálogos montados (el de borrar está cerrado pero existe), y
el arnés tomaba el último. Se corrigió el arnés, no el código.

**La tabla nueva** se creó en la base con el mismo comando aditivo de las otras
veces, sin tocar ningún dato existente.

---

### F, corregido. La pregunta del borrador pasa del regreso a la salida

**Pedido:** "el aviso de tenías uno a medias debería ir si salimos a otra
página que no sea la de presupuesto, que diga ¿realmente querés abandonar tu
presupuesto? o algo similar."

**Qué pasaba.** La pregunta llegaba tarde. Al volver al simulador aparecía un
modal, "Tenías uno a medias, ¿seguimos con ése o empezás de nuevo?", y quien
vuelve a la página quiere seguir, no decidir. La pregunta que sí vale la pena
es la de antes de irse: es ahí donde alguien toca el logo o un link del menú
creyendo que es otra cosa.

**Qué cambió.** Con algo ya elegido, tocar un link que se va del simulador
frena y pregunta "¿Salís del presupuesto?", con "Seguir armando" y "Salir
igual". No dice que se pierde porque no se pierde: el modal aclara que queda
guardado en el navegador una semana y que al volver se sigue desde ahí. Es la
chance de no irse sin querer, no una amenaza.

Al volver ya no hay modal. El borrador se retoma solo y arriba del paso queda
una línea, "Seguís con el presupuesto que dejaste a medias", con "Empezar de
nuevo" al lado para quien no quería eso. La línea se va apenas se avanza de
paso: cumplió su función. "Empezar de nuevo" borra el borrador y deja el wizard
como recién entrado, con el mismo evento; antes sólo cerraba el modal, porque el
borrador todavía no se había aplicado.

**Qué frena y qué no.** Sólo los links de la propia app que salen del
simulador: el menú, el logo, "Mi panel", el pie. Un ancla de la misma página,
una pestaña nueva (WhatsApp) o un clic con Ctrl no son irse. Sin nada elegido
no pregunta nada. Cerrar la pestaña, recargar o tocar "atrás" del navegador no
pasan por acá: ahí el navegador no deja poner un mensaje propio, y el genérico
que ofrece dice que se pierden los cambios, que sería mentira porque el borrador
queda guardado.

**Cómo se verificó**, en el navegador contra la app real, en un recorrido: sin
nada elegido, "Servicios" navega derecho y no aparece nada. Con un momento y su
cobertura elegidos, "Servicios" frena en el simulador y muestra el modal con el
texto de que queda guardado. "Seguir armando" cierra y la cobertura sigue
marcada. El logo vuelve a frenar y "Salir igual" lleva a la portada. Al volver
al simulador no aparece el modal viejo, aparece la línea de aviso, la cobertura
sigue marcada y el pie dice el mismo total. "Continuar" esconde la línea y pasa
al paso dos. Y "Empezar de nuevo" saca la línea, deja el total en cero, nada
marcado y el borrador borrado del navegador.

---

### N. La página de videos de cada servicio, con su visor

**Pedido:** una subpágina de videos por servicio, a la que se entra por un
tercer botón (en quince, reemplazando a "Ver qué incluye"); dos columnas con
título, descripción y un botón de reproducir que se note; y un visor de video
propio de Halley, que respete la identidad. Y todo gestionable desde el panel.

**Qué se muestra.** Los mismos videos que Halley sube a la categoría desde
Contenidos, en `/servicios/{categoría}/videos`. Cada uno con su cuadro, su
título y su descripción en dos columnas, y un botón de reproducir cuadrado con
borde, como todo en el sitio, que al pasar el cursor se invierte a blanco. El
primer cuadro del archivo hace de portada, sin bajar el video entero.

**Desde el panel.** Título y descripción son dos columnas nuevas de cada pieza
subida. En Contenidos, la etiqueta "Video" de cada celda pasó a ser un botón
que abre un formulario con los dos campos, y muestra el título si hay: así se
ve de un vistazo a cuáles les falta. Vacíos no se muestran: un video sin título
sale como "Video N" y sin descripción sale sin ella. Los textos de arriba de la
página (título y bajada) son dos campos más del bloque de textos de cada
servicio, editables tocándolos con `?editar=1` como el resto.

**El botón.** "Ver videos" existe sólo si la categoría tiene videos: uno que
lleve a una página vacía es una promesa rota. En bodas y quince, que ya tienen
tres botones por el simulador, reemplaza a "Ver qué incluye", como se pidió
para quince; la sección sigue estando más abajo. En egresados y marcas se suma
como tercero. Sin videos, todo queda como estaba.

**El visor.** No es el visor de fotos con un video adentro. Es a pantalla
completa, sobre negro, con la cabecera "Video N de M" y la cruz para cerrar,
las flechas a los costados, el reproductor propio del sitio (barra recta,
controles en blanco, sin nada redondeado) y debajo el título y la descripción
que Halley cargó. Escape cierra, las flechas del teclado pasan, la página de
atrás no scrollea mientras está abierto. Cambiar de video desmonta y monta el
reproductor: cambiarle la dirección al mismo elemento deja al navegador decidir
si vuelve a arrancar, y no todos lo hacen.

**Cómo se verificó**, contra la app y la base real. Como ninguna categoría
tenía videos, se movió temporalmente un clip del hero a bodas y se devolvió al
final, con el hero de nuevo en nueve clips y bodas en cero. Por HTTP: bodas
muestra "Ver videos" y no "Ver qué incluye"; egresados, al revés; la subpágina
responde con el título, "Reproducir" y "Video 1". En el navegador: el panel
abre el formulario desde la etiqueta, guarda el título y la descripción, y la
página pública los muestra a dos columnas con el botón; tocar el cuadro abre el
visor con "Video 1 de 1", el título, la descripción y el reproductor propio,
con el scroll de la página bloqueado; Escape lo cierra. Se vaciaron los textos
desde el panel y la base confirmó que quedaron en nulo antes de devolver el
clip.

**Dos matices honestos.** En el navegador sin interfaz el video del visor
quedó en pausa: Chrome no deja arrancar con sonido sin un gesto real de la
persona, y el clic simulado no cuenta como gesto. En un navegador de verdad el
toque sobre la tarjeta sí cuenta y el video arranca solo. Y el arnés marcó una
vez "el modal no se cerró" tres segundos y medio después de guardar, cuando la
escritura había entrado: la base está lejos y esa escritura tardó más que la
espera. Se confirmó leyendo la base, no el modal.


### El sonido al cobrar: suena el elegido, se puede subir uno propio, y los avisos se van a tiempo

**Pedido:** los sonidos del desplegable "Sonido al cobrar" no cambiaban al
probarlos; poder subir un sonido personalizado; y los avisos de pago recibido
tardaban demasiado en desvanecerse.

**Qué pasaba.** El botón Probar avisaba "mostrá un cobro de prueba" sin decir
con qué sonido, y el cartel usaba el sonido guardado que le pasa el layout del
panel, que se carga una vez por sesión. Cambiar el desplegable no cambiaba lo
que Probar hacía sonar, y aun después de Guardar seguía sonando el anterior
hasta recargar la página. Los tres archivos sí son distintos (campana, moneda y
pulso duran 0,99, 0,39 y 0,5 segundos): el problema era cuál se elegía, no el
archivo. Y los carteles tenían un solo reloj que sacaba al primero de la fila
y recién ahí empezaba a contar para el siguiente: con tres pagos seguidos, el
tercero tardaba veintisiete segundos en irse.

**Ahora.** Probar manda el sonido que está elegido en ese momento, aunque no se
haya guardado, que es lo que uno espera al tocar Probar después de cambiar el
desplegable. Al guardar, el panel se refresca para que el layout tenga el
sonido nuevo. Cada cartel lleva su propio reloj de siete segundos desde que
llega, y un clic sobre él lo saca antes.

**El sonido propio.** Debajo del desplegable hay "Subir un sonido propio": un
MP3, WAV, OGG o M4A de hasta 2 MB. Va al bucket bajo `sonidos/`, la clave
queda en el ajuste `sonidoPagoKey`, aparece la opción "Sonido propio" en el
desplegable ya elegida, y se escucha una vez. "Quitar" lo borra del bucket y
vuelve a Campana. Se sirve por `/api/sonido`, que redirige a una URL firmada
fresca, con una caché corta de dos minutos para que un archivo nuevo no siga
sonando como el viejo.

**Verificación.** Con el arnés sobre la app real: Campana, Moneda y Pulso
hicieron sonar cada uno su archivo al tocar Probar sin guardar; tres carteles
seguidos se fueron a los diez segundos del primer clic, cada uno a los siete
de haber llegado. La subida: el PUT al bucket respondió 200, el ajuste se
guardó, sonó `/api/sonido?v=…`, la ruta redirigió al archivo en CloudFront y el
desplegable mostró "Sonido propio"; Quitar dejó la ruta en 404 y el
desplegable en Campana. Una nota del arnés: la regla de CORS del bucket admite
el dominio del sitio y `localhost:3000`, y el servidor de desarrollo estaba en
el 3001 porque otra app ocupaba el 3000, así que el navegador de prueba
bloqueó el PUT hasta correrlo sin esa comprobación. No es del código: en
producción las fotos suben por la misma puerta.

**Rollback:** fila "sonido" de la tabla.

### Ñ. Videos de YouTube no listados, y el modal de videos por categoría

**Pedido:** que los videos de cada servicio puedan ser de YouTube no listado,
además de archivos subidos; y gestionarlos desde Contenidos, con un botón
"Videos" al lado de "Subir" en cada categoría que abra un modal para manejar
los videos de esa categoría.

**Antes.** Un video entraba sólo subiendo el archivo, mezclado con las fotos de
la categoría; el título y la descripción se editaban desde su celda en la
galería, y para ordenarlos había que arrastrarlos entre las fotos.

**Ahora.** Cada tarjeta de categoría en Contenidos tiene "Videos", con la
cantidad al lado, entre "Subir" y "Ver galería". Abre un modal con los videos
de esa categoría: el cuadro, el título, la descripción y de dónde viene
(YouTube o Archivo) en cada fila; flechas para ordenarlos entre sí sin mover
las fotos; la papelera; y tocando la fila, el formulario de título y
descripción. Arriba, el campo para pegar un link de YouTube, en cualquiera de
sus formas (largo, corto, un short, un embed o el id pelado), y al lado "O
subir un archivo". El mismo video dos veces en la misma categoría se rechaza
con "Ese video ya está en esta categoría"; en dos categorías distintas sí
puede estar. El modal aclara que el video tiene que ser público o no listado:
uno privado no se puede mostrar.

**Cómo se guarda.** Un video de YouTube es una fila de contenido como
cualquier pieza, con la columna nueva `youtubeId` y la clave de almacenamiento
puesta en un centinela `youtube:{categoría}:{id}`. Así se ordena, se titula y
se saca con el mismo código que el resto, y al sacarlo no hay nada que borrar
del bucket: el video sigue en YouTube. La ruta `/api/contenido/{id}` redirige
a la miniatura que genera YouTube, con lo que cualquier grilla que pida la
pieza como imagen la muestra igual.

**El visor.** Para un video de YouTube embebe el reproductor por el dominio sin
cookies, con arranque automático, sin sugeridos de otros canales al terminar,
con la marca al mínimo y la barra en blanco. Los controles siguen siendo los de
YouTube: reemplazarlos exige cargar su SDK, que la política de seguridad del
sitio no admite. Lo que sí es de Halley es todo lo de alrededor: el marco
sobre negro, el contador "Video N de M", el título, la descripción y las
flechas. La política de seguridad admite ahora el marco de esos dos dominios
de YouTube; sin eso el navegador lo deja en blanco sin avisar. Los archivos
subidos siguen con el reproductor propio.

**La galería pública.** La sección de videos de la galería de cada servicio
usa las mismas tarjetas y el mismo visor que la página de videos, con título,
descripción y botón de reproducir. Antes era una grilla propia sin textos que
abría el visor de fotos con un video adentro. El rótulo "Reproducir" lleva un
degradé abajo para leerse también sobre una miniatura clara, como las que
manda YouTube.

**Verificación.** Con el arnés sobre la app real y un video público de prueba
que se sacó al final: la fila apareció con su miniatura a los dos segundos y
medio de tocar Agregar, el repetido se rechazó, el título y la descripción se
guardaron y el botón pasó a decir "Videos 1"; en la galería del panel la celda
muestra la imagen y no un video vacío, y `/api/contenido/{id}` redirigió a la
miniatura de YouTube. En la página de bodas apareció "Ver videos" y se escondió
"Ver qué incluye"; la página de videos mostró la tarjeta en dos columnas; el
visor abrió el marco de YouTube, que cargó con 200 y sin ningún mensaje de la
política de seguridad. Sacarlo avisó que "sigue en YouTube", vació la lista y
el botón "Ver videos" desapareció. La primera corrida encontró el marco
bloqueado por la política de seguridad: el script que aplicaba las ediciones
había cortado antes de llegar a esa y a la de la celda del panel. Sin la
corrida, esto habría salido con el visor en negro.

**Ajuste posterior.** En el modal, el botón Agregar quedaba más abajo que el
campo del link. La ayuda del campo ("Se pega el link del video y listo") vivía
adentro del campo, y alinear los tres al pie de la fila los alineaba con la
ayuda y no con el input; el botón de subir lo compensaba con un margen a mano
y el de agregar no. La ayuda pasó a una fila propia debajo de los tres, y los
pies del campo y de los dos botones quedan al ras, sin margen a mano. Medido en
el navegador: cero píxeles de diferencia entre los tres.

**Rollback:** fila Ñ de la tabla.

### M, ajustado. El ícono sale del paquete

**Pedido:** "los íconos no son para que estén al lado del título del evento,
son para los ítems, lo cual hiciste bien".

**Qué había.** Cada paquete llevaba un ícono elegido en el panel, de un set de
doce, dibujado en un cuadro al lado del nombre: en la tarjeta del paso previo,
en la franja "Paquete X" de los pasos siguientes, en la fila del panel y en la
vista previa del editor. Y el desglose de cada paquete ya traía su propio
ícono por línea: calendario para un momento, foto o video para la cobertura,
más para un complemento. Ese segundo juego es el que Halley pidió; el primero
sobraba y competía con él sin decir nada.

**Ahora.** El nombre del paquete va solo, y los íconos quedan en el desglose,
uno por ítem, deducidos de qué es cada cosa. Se sacó el selector de ícono del
editor de paquetes, y el router ya no lo recibe ni lo guarda. La tarjeta
"Armarlo a mi medida" pierde también su cuadro con el más, para no quedar como
la única con dibujo.

**La columna.** `Paquete.icono` sigue en la base con su valor por defecto y una
nota en el esquema que dice que no se usa. Borrarla es un cambio destructivo
que no hace falta para que nada funcione; si en un año sigue sin uso, se va.

**Texto.** La bajada del paso previo se acortó: de "Elegí un paquete que ya
pensamos, o armalo vos ítem por ítem. En los dos casos el precio se ve en vivo
y al final te queda guardado con su código" a "Elegí un paquete que ya pensamos
o personalizalo paso por paso". Lo del precio en vivo y el código ya lo dice la
pantalla sola.

**Rollback:** fila "M, ajustado" de la tabla.

### M, corregido. El rótulo de cada pantalla cuenta como el indicador

**Pedido:** "cuando vamos al paquete prearmado, en la parte de a quién le
mandamos esto dice Paso 4, pero en el indicador de paso dice Paso 2 de 4".

**Qué pasaba.** El indicador de arriba cuenta sobre la lista de pasos, que
desde M cambia de largo: seis con paquetes y armado a mano, cuatro en modo
paquete, cinco sin paquetes. El rótulo de cada pantalla, en cambio, estaba
escrito a mano: "Paso 4" en contacto, "Paso 5" en fecha, "Paso 6" en pago, y
"Parte 1" y "Parte 2" en momentos y complementos. Con la lista de seis
coincidían por casualidad; en modo paquete, contacto es el segundo y decía
cuarto.

**Ahora.** El rótulo sale del mismo índice que el indicador: cada pantalla
recibe "Paso N" ya calculado y lo dibuja. Momentos y complementos también:
dicen "Paso 2" y "Paso 3" con paquetes, "Paso 1" y "Paso 2" sin ellos. El paso
previo conserva "Para empezar".

**Verificación.** Con el arnés en bodas, que tiene un paquete cargado: elegir
el paquete y continuar lleva a contacto con "Paso 2 de 4" arriba y "Paso 2" en
la cabecera; "Armarlo a mi medida" lleva a momentos con "Paso 2 de 6" y "Paso
2". En quince, sin paquetes, momentos es "Paso 1 de 5" y "Paso 1".

**Rollback:** fila "M, corregido" de la tabla.

### I, ajustado. Los cubos giran en distintas direcciones

**Pedido:** "los cubos de la página /entrar tienen que girar en distintas
direcciones".

**Qué había.** Los nueve cubos giraban sobre el mismo eje y hacia el mismo
lado: siempre sobre la vertical, siempre hacia la izquierda. De a uno cada dos
segundos, pero todos iguales, y eso se lee como una sola cinta que corre.

**Ahora.** Cada cubo tiene su eje y su sentido. El eje alterna por posición,
y como la grilla es de tres por tres, que es impar, queda en damero: dos
cubos vecinos nunca giran sobre el mismo eje. El sentido cambia de a dos, así
que hay cuatro combinaciones repartidas: sobre la vertical hacia un lado o el
otro, sobre la horizontal hacia arriba o hacia abajo.

**Un detalle de geometría.** La celda no es cuadrada (246 por 299 píxeles en
la pantalla de prueba). El cubo tiene de profundidad la mitad del lado sobre
el que gira: el ancho si gira sobre la vertical, el alto si gira sobre la
horizontal. Con la misma medida para los dos, las aristas de las caras no se
tocan al girar y se ve un hueco en la esquina. Cada cubo declara su medida y
el resto del CSS es el de antes.

**Verificación.** En el navegador, los nueve cubos quedaron Y X Y / X Y X /
Y X Y, y en cuatro giros seguidos se vieron los cuatro sentidos: +X, -Y, -X y
+Y. La captura a mitad de un giro muestra el cubo de canto con las aristas
cerradas.

**Rollback:** fila "I, ajustado" de la tabla.

### N, ajustado. El reproductor tiene volumen, no sólo silencio

**Pedido:** "sólo faltaría que el player tenga para subir o bajar el volumen y
no sólo mutear".

**Ahora.** Al lado del botón de silencio hay una barra de volumen, la misma
barra recta que la del tiempo pero más corta. Llevarla a cero silencia y el
ícono lo dice; subirla desde cero saca el silencio, porque nadie sube el
volumen para seguir sin oír. Con el teclado, flecha arriba y flecha abajo
suben y bajan de a diez; izquierda y derecha siguen siendo del visor, que las
usa para pasar de video. El botón de silencio sigue andando y la barra lo
refleja vacía mientras está en silencio.

**En el teléfono no aparece.** En iOS el volumen del video lo manejan los
botones del aparato y el navegador ignora lo que se le pida desde la página.
Una barra que no hace nada es peor que ninguna, así que en pantallas chicas
queda sólo el botón de silencio, que sí funciona.

**Verificación.** Con un clip del hero movido a marcas por un minuto y
devuelto al final, en el visor público: la barra puso el volumen en 0,3; en
cero el video quedó silenciado y el ícono pasó a "Activar sonido"; flecha
arriba lo dejó en 0,1 sin silencio; silenciar con el botón vació la barra.

**Rollback:** fila "N, ajustado" de la tabla.

### Ñ, ajustado. La miniatura de cada video se elige desde el modal

**Pedido:** "falta poder seleccionar desde el modal en el panel de admin la
miniatura de los videos".

**Antes.** La miniatura no se elegía: un archivo mostraba su primer cuadro,
que suele ser negro o un fotograma cualquiera, y un video de YouTube la que
YouTube genera.

**Ahora.** En el modal de videos, el cuadro de cada fila es un botón. Abre el
mismo selector de imágenes que usa el catálogo del simulador: una foto que ya
está en la vitrina, de cualquier categoría, o una nueva que se sube desde ahí.
Elegir guarda al instante, sin botón de guardar aparte; "Quitar la imagen"
vuelve a lo de siempre. La fila lo dice al lado del origen: "Archivo ·
miniatura propia".

**Dónde se ve.** En la tarjeta de la página de videos, como cuadro del
reproductor propio antes del primer fotograma, en la galería de la categoría
en el panel, en la vista previa de Contenidos, y para un video de YouTube
también en su dirección `/api/contenido/{id}`, que pasa a redirigir a la
miniatura elegida en vez de a la de YouTube.

**Cómo se guarda.** Una columna nueva en la pieza, `posterId`, que apunta a
otra pieza de la vitrina. Es una relación de la tabla consigo misma: si la
imagen elegida se borra, la referencia queda en null sola y el video vuelve
a su cuadro de siempre, sin una miniatura rota.

**Verificación.** Con un clip del hero movido a marcas por un minuto y
devuelto al final: desde el modal, el selector cargó las 121 imágenes de la
vitrina; elegir la primera dejó la fila con esa imagen y la leyenda
"miniatura propia"; la página pública mostró la tarjeta con la imagen y sin
video de fondo; el reproductor la tenía como cuadro previo; la celda de la
galería del panel mostró la imagen; al reabrir el selector la elegida tenía
su tilde, y "Quitar la imagen" devolvió el primer cuadro del archivo.

**Rollback:** fila "Ñ, ajustado" de la tabla.

### O. Cargar alumnos sin invitarlos, para invitarlos después

**Pedido:** "es posible que podamos directamente agregar padres y no invitarlos,
para invitarlos después pero tenerlos registrados mientras tanto".

**Antes.** Agregar un alumno siempre mandaba la invitación en el mismo acto. Los
dos botones lo decían: "Agregar e invitar" y "Cargar e invitar". No había forma
de anotar un alumno sin que su familia recibiera un mail en ese momento.

**Ahora.** Los dos formularios tienen una casilla "Invitar ahora", marcada de
entrada, que es lo de siempre. Sacándola, el alumno queda cargado completo, con
su email de contacto, su CVU y su link de pago, y la familia no se entera. El
botón cambia a "Agregar" y a "Cargar" para que no prometa un mail que no va a
salir, y debajo de la casilla se lee qué pasa en cada caso.

**Cómo se sabe a quién falta invitar.** Cada alumno guarda la fecha en que salió
su invitación. En null, la familia todavía no recibió nada, y la fila lo muestra
con una etiqueta "Sin invitar" al lado de "Sin cuenta". Arriba, en Acciones,
aparece "Invitar a los que faltan" con cuántos son, y sólo aparece si hay
alguno. "Invitar a todos" sigue estando para el caso de querer reenviarle al
grupo entero.

**Los recordatorios esperan a la invitación.** Un recordatorio de cuota a una
familia que nunca fue invitada sería el primer mail que recibe de Halley, y le
hablaría de una deuda sin haberle explicado antes de qué se trata. Así que
"Recordar pendientes" saltea a los que todavía no fueron invitados y dice
cuántos salteó, y el recordatorio de a uno avisa "esta familia todavía no fue
invitada, invitala primero" en vez de mandarlo igual.

**Los que ya estaban.** Hasta ahora agregar siempre invitaba, así que los 19
alumnos cargados quedaron marcados como invitados el día que se crearon. Sin
eso, "Invitar a los que faltan" les hubiera escrito a todos de nuevo y los
recordatorios se habrían frenado para el grupo entero.

**Una precisión.** Lo que queda anotado es el alumno con el email de la familia.
La cuenta del padre recién existe cuando él entra por la invitación y se
registra: eso no se puede adelantar desde el panel.

**Verificación.** Con un alumno de prueba cargado y borrado al final: la casilla
vino marcada y el botón decía "Agregar e invitar"; al sacarla el botón pasó a
"Agregar" y el texto de abajo cambió; el alumno entró con las etiquetas "Sin
cuenta" y "Sin invitar"; el menú del grupo mostró "Invitar a los que faltan
(1)"; el recordatorio de a uno respondió "Esta familia todavía no fue invitada";
e "Invitar a los que faltan" reportó una sola invitación enviada. En la base,
las invitaciones pasaron de 19 a 20: ninguna de las 19 familias ya invitadas
recibió un segundo mail.

**Rollback:** fila O de la tabla.

### P. La mora se puede perdonar al marcar una cuota pagada

**Pedido:** poder no cobrarle intereses al que se anota tarde, por si ya abonó
por otro medio, con una casilla para confirmarlo y una vista previa de cuánto
es la mora y cuánto el total con ella sumada. Confirmado con Fran.

**Antes.** Marcar una cuota como pagada registraba el saldo entero, con la mora
adentro, y no había forma de dejarla afuera. Para la familia que pagó en
efectivo o a otra cuenta y se carga una semana después, eso es cobrarle un
recargo por un atraso que fue administrativo y no de ella.

**El problema de fondo.** Acá el estado de una cuota no se guarda: se deriva
repartiendo lo pagado sobre el plan, y la mora se recalcula desde la fecha de
vencimiento cada vez. Así que no alcanzaba con registrar sólo el capital: la
cuota seguiría mostrando saldo, y ese saldo sería justamente el recargo que se
quiso perdonar. Perdonar tenía que quedar anotado.

**Ahora.** Cada alumno puede tener la mora de una cuota perdonada. Es una
columna en la tabla donde ya guarda lo que tiene distinto del grupo, como un
precio negociado aparte, así que no hizo falta inventar nada nuevo. Se pone al
marcar la cuota sin cobrar la mora, y se saca al deshacer.

**En la pantalla.** Donde antes había un solo número, ahora hay un desglose:
capital, mora y el total. Al lado, una casilla "Cobrar la mora", que viene
marcada porque cobrarla sigue siendo lo normal. Al destildarla el total baja al
capital en vivo, el recargo se muestra tachado, y la confirmación dice cuánto se
está perdonando antes de aplicarlo. La casilla aparece sólo cuando hay mora que
cobrar: si no la hay, sería un control que no cambia nada.

**Desde cada alumno.** La gestión de cuotas se abre ahora también desde la ficha
del alumno, debajo de su plan, con él ya tildado y su nombre en el encabezado.
Es donde se decide, mirando qué cuota está impaga y cuánto lleva de recargo. La
pantalla es la misma que la del menú del grupo, que sigue estando para marcar a
varios de una.

**Al deshacer.** Deshacer todo lo marcado a mano devuelve también la mora
perdonada, y la confirmación lo avisa. Deshacer sólo el último marcado no la
toca: no hay forma de saber cuál de los pagos anteriores la perdonó, y borrar un
perdón que nadie quiso deshacer es peor que dejarlo.

**Verificación.** Con un alumno real del grupo de egresados, restaurando su
estado exacto al final. Tenía una cuota con recargo, y el desglose mostró el
capital y la mora por separado. Al destildar la casilla el total bajó al capital
y el recargo quedó tachado. Al confirmar se registró el capital solo, y el
alumno quedó debiendo cero: la cuota no volvió a aparecer impaga por el recargo,
que era el riesgo. Al deshacer todo, los pagos a mano desaparecieron, la marca
de perdón se fue y la mora volvió a contarse. Su pago anterior se restauró con
su monto, su referencia y su fecha originales.

**Rollback:** fila P de la tabla.

### Q. Varias cuotas a la vez, y la mora vieja del que entra tarde

**Pedido:** poder marcar varias cuotas como pagas de una, en vez de una sola o
todas; y tener al agregar un alumno la opción de no sumarle intereses.

**Varias cuotas.** Donde había un desplegable de una sola cuota ahora hay una
fila de casillas numeradas: se tildan las que se pagaron y listo. "Todo lo que
falte" sigue siendo la primera y la que viene puesta. Debajo se lee en una
frase qué se va a hacer, y el total de arriba se actualiza al tildar. Era un
desplegable porque al principio se marcaba de a una, y lo normal es al revés:
la familia que se pone al día con tres meses juntos no se carga de a una cuota
por vez.

**La mora del que entra tarde.** Los dos formularios de alta tienen ahora una
casilla "No cobrarle la mora de lo ya vencido", que aparece sólo si el plan
tiene cuotas vencidas. Sin ella, el que se suma a mitad de año entra debiendo
el recargo de los meses en que todavía no era alumno. Tildándola arranca sin
ese recargo, y lo que se atrase de acá en adelante sí le corre, porque de eso
ya es responsable. Se anota cuota por cuota, así que después se puede volver
atrás con una sola.

**Lo que faltaba.** Esto último se había pedido en el primer mensaje y quedó
afuera: la casilla al marcar como pagada cubre el caso de la familia que ya
abonó, pero no el de sumar a alguien sabiendo que arranca con mora que no es
suya. Son dos momentos distintos y hacían falta los dos.

**Verificación.** Con el grupo de egresados, sin llegar a registrar nada: el
selector mostró las seis cuotas del plan, tildando la uno y la tres la frase
pasó a "Se saldan las cuotas 1 y 3" y la confirmación a "Marcar las cuotas 1 y
3". La casilla del alta apareció con el texto que cuenta las tres cuotas
vencidas del plan, destildada, y al tildarla pasó a decir que arranca sin
recargo por esas tres.

**Rollback:** fila Q de la tabla.

### Q, corregido. Marcar cuotas es marcar hasta una cuota

**Lo que pasaba.** Marcar la cuota tres debiendo la uno registraba el monto de
la tres, pero esa plata se imputaba a la uno y a parte de la dos, porque lo que
se paga se aplica siempre de la cuota más vieja a la más nueva. Resultado: se
marcaba la tres y la tres seguía figurando impaga, con su mora ya perdonada. El
administrador veía que marcar no hacía efecto, y tenía razón.

Es anterior a la mora opcional. El desplegable de una sola cuota tenía el mismo
problema desde que existe, sólo que sin el perdón de por medio se notaba menos:
la deuda bajaba lo que tenía que bajar, pero en la cuota equivocada.

**Ahora.** Las casillas numeradas eligen hasta dónde, no cuáles. Tocando la
tres quedan pintadas la uno, la dos y la tres, y debajo se lee que van juntas
porque lo que se paga se imputa de la más vieja a la más nueva. Así lo que se
ve antes de confirmar es lo que queda después.

No se pierde nada con esto: marcar una cuota salteando las anteriores era algo
que el sistema no podía cumplir. Una familia que debe julio y paga el monto de
septiembre está pagando julio, y esa es la regla de imputación de siempre.

**Verificación.** Contra el panel real, con dos alumnos de prueba borrados al
terminar. Marcando la cuota uno sin intereses: se registró su capital, quedó
pagada y sin mora, y el resto del plan no se movió. Marcando hasta la tres sin
intereses: se registraron los tres capitales juntos, las tres quedaron pagadas
y la deuda bajó exactamente a lo que queda del plan. Antes de la corrección,
ese mismo caso dejaba la tres impaga.

**Rollback:** fila "Q, corregido" de la tabla.

### R. A qué cuotas no cobrarles mora, elegidas de a una

**Pedido de Fran:** que no sean puntualmente las vencidas, sino poder elegir
cuota por cuota a cuáles no cobrarles intereses.

**Antes.** Al dar de alta había una casilla sola: "No cobrarle la mora de lo ya
vencido", todo o nada. Servía para el que se suma a mitad de año, pero no para
el caso más fino, que es el real: alguien que arregló dos de las tres cuotas
que debe y no la tercera.

**Ahora.** En su lugar hay una fila de casillas numeradas, una por cuota del
plan, que se tildan de a una. Al lado quedan dos atajos: "Ninguna" y "Las ya
vencidas", que es lo que se toca casi siempre. Las cuotas que todavía no
vencieron se ven atenuadas, porque hoy no acumulan nada y tildarlas es
adelantarse a un recargo que no existe. Debajo se lee en una frase qué queda
perdonado y que en el resto corre la regla de siempre.

**Por qué acá sí se eligen sueltas.** En la pantalla de marcar pagas, las
casillas eligen hasta dónde y no cuáles, porque lo que se paga se imputa de la
cuota más vieja a la más nueva y saltear una no es algo que el sistema pueda
cumplir. Perdonar la mora es distinto: no mueve plata, y el perdón de una cuota
no depende de las otras. Por eso son dos selectores parecidos con reglas
distintas, y cada uno hace lo que su caso permite.

**Verificación.** Contra el panel real, con un alumno de prueba borrado al
terminar. El selector mostró las seis cuotas con las tres vencidas en firme y
las otras tres atenuadas. El atajo tildó las tres vencidas, destildar la dos
dejó la uno y la tres, y tildar la cinco la sumó aunque no haya vencido. Al
crear el alumno, en la base quedaron perdonadas exactamente las cuotas 1, 3 y
5.

**Rollback:** fila R de la tabla.

### S. Carpetas de alumnos dentro de un grupo

**Pedido:** poder organizar los alumnos de un grupo en carpetas, arrastrando,
sin que eso toque la estructura ni los números de hoy.

**Por qué.** Los grupos grandes ya no se manejan en una lista plana: Obispo
Caixal tiene 59 alumnos y Nuevo Milenio 64, y son varios cursos mezclados.
Partirlos en grupos de verdad obligaría a repetir el plan de cuotas, el link de
registro y la cuenta que cobra, que es justo lo que no hay que tocar.

**Qué son.** Sólo organización. No cobran distinto, no tienen plan propio y no
cambian ninguna cuenta. El plan sigue viviendo en el grupo y los totales se
calculan igual que antes, sobre todos los alumnos. Un alumno está en una
carpeta o en ninguna; los que no están en ninguna quedan arriba, en "Sin
asignar", y eso es un estado válido y no un pendiente: un grupo puede no usar
carpetas nunca y funciona como siempre.

**En la pantalla.** La tabla se parte en secciones, cada una con su nombre, su
cuenta de alumnos y cuánto deben entre todos. Adentro van alfabéticos y no por
fecha de carga, porque con sesenta alumnos lo que uno hace es buscar a alguien.
Se arrastra desde el cuadro del alumno, que es la única columna sin nada que
tocar, y se suelta en cualquier fila de la carpeta destino, que es más fácil
que apuntarle a una línea fina. La lista se acomoda antes de que el servidor
conteste.

**Cómo se llenan.** Además del arrastre, los dos formularios de alta eligen a
qué carpeta entran los que se carguen. Es la forma en que se van a llenar de
verdad: se pega la lista de un curso con su carpeta ya elegida, en vez de
cargarla y arrastrar de a uno.

**Borrar una carpeta no borra a nadie.** Los alumnos vuelven a "Sin asignar" y
el cartel lo dice con el número antes de confirmar. Vale la pena que esté
escrito, porque borrar un grupo sí borra a sus alumnos y la cercanía se presta
a confusión.

**Un detalle que mejoró de paso.** El número de cuadro de cada alumno salía de
su posición en la pantalla. Ahora sale de su lugar en el orden de carga del
grupo, así mover a alguien de carpeta no le cambia la etiqueta ni se la corre a
todos los de abajo.

**Verificación.** Contra el panel real, con una carpeta de prueba borrada al
terminar. Crearla la mostró vacía con su invitación a arrastrar. Arrastrar a
una alumna la movió en la base y partió los subtotales: de 20 alumnos que
debían $ 2.023.314 quedaron 19 debiendo $ 1.918.314 y una debiendo $ 105.000.
Borrar la carpeta la devolvió a "Sin asignar" sin perder a nadie: el grupo
terminó con sus 20 alumnos y cero carpetas.

**Rollback:** fila S de la tabla.

### T. Colegios: varios cursos en un renglón, con los números sumados

**Pedido:** poder agrupar grupos en un item, que ese item una los números de
los grupos agrupados, y con un desplegable ver los grupos incluidos y volver a
los números individuales.

**Qué es.** Un colegio junta los cursos que son del mismo lugar. Existe para el
panel y nada más: cada curso sigue con su plan de cuotas, su link de registro y
su cuenta que cobra. Jesús María ya tenía tres cursos cargados como tres grupos
sueltos, sin nada que los juntara.

**En la lista.** El colegio se ve como una tarjeta con los mismos cuatro
números que un curso, pero sumados: recaudado, plan total, al día y con
vencidas. Abajo, un desplegable que dice cuántos cursos tiene y los muestra
tal como se veían antes, cada uno con los suyos. Los que no están en ningún
colegio quedan abajo, bajo el rótulo "Sin colegio".

**Cómo se arma.** Cada tarjeta de curso tiene un botón que dice a qué colegio
pertenece, o "Sin colegio". Se toca y se elige de una lista. Los colegios se
crean con un botón arriba de la lista, se renombran y se borran. Borrar un
colegio no borra ningún grupo ni toca un peso: los cursos vuelven a la lista
sueltos.

**Un nombre que se aclaró de paso.** El grupo tenía un campo llamado `colegio`
que en realidad es el renglón de abajo del nombre: el colegio en egresados, el
tipo de evento en un particular. Ahora que el colegio es una fila propia, dos
cosas distintas no podían llamarse igual: ese campo pasó a llamarse
`subtitulo`. La columna de la base no se movió, así que no hubo migración, y el
compilador marcó los veinticinco lugares que había que tocar.

**Verificación.** Contra el panel real, agrupando los tres cursos de Jesús
María y deshaciéndolo al terminar. La tarjeta del colegio mostró 3 cursos y 103
alumnos, y cada número coincidió exactamente con la suma de los tres cursos por
separado: recaudado, plan total, al día y con vencidas. El desplegable los
mostró de vuelta con sus números individuales, y al borrar el colegio los tres
volvieron sueltos a la lista.

**Algo que apareció mirando los números.** Cuatro alumnos tienen precio propio
de un peso por cuota: dos en Sociales y uno en Arte, más otros con precios
reales negociados. Los de un peso parecen una prueba que quedó: uno de ellos
pagó ciento ochenta mil pesos contra un plan de seis, así que tiene ese dinero
a favor y el recaudado del curso no lo cuenta, que es lo correcto. No es un
error del sistema, pero conviene revisarlos.

**Rollback:** fila T de la tabla.

### U. Enviar notificaciones a varios colegios de una

**Pedido:** un botón de enviar notificación en el colegio, que abra un modal
para elegir si se le manda a un colegio, a dos o a todos, y mandar los mails en
masa.

**Por qué importa el cómo.** El 24 y el 25 de septiembre una carga grande mandó
doscientos mails de golpe, se agotó la cuota diaria del proveedor y 251 avisos
nunca salieron, para 170 familias. Nadie se enteró hasta días después. Así que
esta pantalla es exactamente la que causó ese problema, y se construyó para que
no se repita.

**Qué hace.** Cada tarjeta de colegio tiene "Enviar notificación". Abre un modal
con el colegio desde el que se entró ya tildado, y adentro se pueden sumar los
demás, incluidos los cursos que no están en ningún colegio, con atajos para
todos y para ninguno. Se elige qué mandar, invitación o recordatorio, y en las
invitaciones si va sólo a los que falta invitar o a todos.

**Lo que se ve antes de apretar.** A cuántas familias se le va a escribir, de
cuántos cursos, y a cuántas no y por qué: sin email, ya invitadas, todavía sin
invitar, al día. Decir "a 540 de 652" sin el resto es un número que no se puede
auditar. Arriba de cien destinatarios avisa que conviene partirlo en dos días.

**Cómo manda.** De a veinticinco, con pausa de un segundo y medio entre tandas,
con barra de avance y el detalle de lo que no salió. El bucle lo lleva la
pantalla y no el servidor a propósito: una sola llamada con cuatrocientos
destinatarios se pasa del tiempo de respuesta y queda a medias sin que nadie
sepa dónde. De a tandas, lo que se cortó se ve. Mientras manda, el modal no se
puede cerrar.

**Verificación.** Contra el panel real, con un colegio de prueba borrado al
terminar y sin mandar nada masivo. El botón aparece en la tarjeta, el modal abre
con ese colegio tildado, y con todos tildados mostró 0 familias de 21 cursos,
112 sin email y 540 ya invitadas, que son exactamente los números de la base. El
envío de verdad se probó con un solo alumno: devolvió un enviado y cero
fallados, creó una notificación y no salió por el proveedor porque el modo local
es bandeja. Después se restauró al alumno y se borró esa notificación.

**Una medición que conviene saber.** La vista previa tarda entre tres y cuatro
segundos con 652 alumnos, porque calcula el plan de cada uno para saber quién
debe algo. Mientras tanto dice "Contando…".

**Rollback:** fila U de la tabla.

### V. El comprobante también sale cuando el pago se carga a mano

**Pregunta de la que salió:** cuando una persona completa sus cuotas, sea por la
plataforma o por confirmación manual del administrador, ¿siempre le llega un
correo?

**Lo que había.** No. Marcar cuotas a mano creaba el pago y ahí terminaba: la
familia no recibía constancia de nada. Y no es un caso de borde. De los 692
pagos registrados en el sistema, 534 se cargaron a mano, o sea tres de cada
cuatro. Los 160 comprobantes que salieron alguna vez corresponden casi uno a uno
con los 158 pagos que entraron por Talo o Mercado Pago. El padre que iba a la
oficina y pagaba en efectivo no recibía ni el aviso de que su plata había
entrado.

**Lo que hace ahora.** La gestión de cuotas tiene una casilla "Mandar el
comprobante". Viene tildada cuando se está marcando a un alumno solo, que es el
caso del pago en efectivo, y apagada cuando se marcan varios, que es el otro uso
de esa pantalla: cargar de golpe un colegio que adelantó cuotas, donde avisar
sería mandar cien mails que nadie pidió. La casilla dice en los dos estados qué
va a pasar, y la confirmación lo repite: "le llega el comprobante por mail" o
"no sale ningún mail".

**El tope.** Pasadas 25 familias la casilla se apaga sola y explica por qué.
No es un límite de la base: cada aviso es un mail que sale uno atrás del otro, y
doscientos no entran en el tiempo de una respuesta. Para alcances grandes está
el envío en masa del punto U, que manda de a tandas y muestra el avance. El
router rechaza el pedido si le llega tildado con más de 25, así que la pantalla
lo apaga antes para que lo importante, que es registrar el pago, no se caiga por
el aviso.

**El aviso a Halley no sale.** El pago lo acaba de cargar el administrador;
mandarle un mail contándole lo que escribió él no le informa nada y le llena la
casilla.

**El comprobante nombra todas las cuotas que el pago saldó.** Un pago puede
cerrar tres de una, y decir "cuota 4" por una plata que cerró la 4, la 5 y la 6
es un comprobante que no coincide con lo que se pagó, justo en el papel al que
la familia vuelve si algo no le cierra. La plantilla tiene ahora dos variables:
`{cuotas}` trae la frase ya armada, "la cuota 4" o "las cuotas 4, 5 y 6", y
`{cuota}` sigue siendo los números pelados para quien quiera redactarlo distinto.

**Un arreglo de datos que vino con esto.** El texto guardado del comprobante
usaba `{cuota}` adentro de la frase "del pago de la cuota {cuota}", que con
varias cuotas salía como "de la cuota 4, 5, 6". Ese campo era idéntico al valor
de fábrica viejo, o sea que nadie lo había escrito, así que pasó a `{cuotas}`.
La nota de abajo sí está escrita por Halley y se conservó, con dos palabras
corregidas: decía "eleguir" y "Audiovial".

**Verificado** contra el panel real, con un grupo de prueba de tres cuotas
vencidas y dos alumnos, borrado al terminar. Entrando por un alumno la casilla
viene tildada; eligiendo hasta la cuota 3 la confirmación dice "Marcar las
cuotas 1, 2 y 3" y avisa que sale el mail. Al registrar quedó una sola
notificación, de tipo confirmación, dirigida al email del alumno, con el cuerpo
diciendo "las cuotas 1, 2 y 3" y "quedás al día con todo el plan". No salió
aviso al administrador, y al alumno sin email no le salió nada. Abriendo la
misma pantalla para el grupo entero, la casilla viene apagada.

**Rollback:** fila V de la tabla.

### W. El correo de cierre cuando una familia termina de pagar

**Qué faltaba.** Terminar de pagar no era un evento para el sistema. La familia
pagaba la última cuota y, con suerte, recibía el comprobante de ese pago como si
fuera uno más, con una línea que decía que quedaba al día. El que había pagado en
efectivo no recibía ni eso. De las 22 familias que ya terminaron su plan, 16
cerraron con un pago cargado a mano, así que nunca les llegó nada. Una relación
de ocho o doce meses terminaba en silencio.

**Qué hace ahora.** Cuando un pago deja el plan en cero sale un correo propio,
"Terminaste de pagar", con el agradecimiento, el monto del pago que lo cerró, el
total pagado, la cantidad de cuotas y el link al panel. El texto es editable
desde el panel como el resto, y menciona la galería sin prometerla: dice que
cuando esté publicada se entra desde ahí.

**Sale en lugar del comprobante de ese pago, no además.** Dos mails al mismo
tiempo sobre la misma plata son uno de más, y éste dice todo lo que decía el
otro. Por eso lleva adentro el monto del último pago.

**Sale por los dos caminos.** El webhook del proveedor y el marcado a mano
comparten la misma función, porque un plan se cierra igual venga la plata de
donde venga. En el marcado a mano lo gobierna la misma casilla del punto V: si
se eligió no avisar, no sale nada, y queda para la próxima vez.

**Sale una sola vez por alumno, y eso hubo que guardarlo.** Acá el estado de
pago no está guardado en ningún lado: la deuda se deriva repartiendo lo pagado
sobre las cuotas, así que "ya no debe nada" vuelve a ser verdad cada vez que
alguien lo pregunta. Sin una marca, el mismo mail de felicitación saldría otra
vez con cualquier movimiento posterior. La columna nueva es `cierreAvisadoEl`, y
guarda cuándo se avisó, no cuándo se terminó de pagar. En null no quiere decir
que la familia deba algo: quiere decir que nadie se lo dijo.

**Cómo se evita el mail doble.** El sello no se lee y después se escribe, se
escribe condicionado a que siga vacío, en una sola sentencia. Los proveedores
reintentan sus avisos y a veces llegan a la par: dos entradas simultáneas que
leyeran primero verían las dos que está vacío y mandarían las dos. Con la
escritura condicionada, la base resuelve el empate y la que pierde no manda nada.
El sello se pone antes de mandar y no después, porque si el envío falla queda
registrado como fallido en la bandeja y se puede reintentar a mano, mientras que
un corte entre el envío y el sello haría que el mail salga dos veces, y de los
dos errores ése es el que la familia ve.

**Las 22 familias que ya terminaron no reciben nada retroactivo.** Su columna
queda vacía, que es la verdad: nadie les avisó. Si alguna vuelve a tener
movimiento, ahí recibirá el correo.

**Verificado** contra el panel real, con un grupo de prueba de dos cuotas y tres
alumnos, borrado al terminar. Marcando a mano las dos cuotas de una salió el
correo de cierre y el aviso a Halley, sin comprobante además, con el sello
escrito en la base. Deshaciendo y volviendo a marcar siguió habiendo un solo
correo de cierre, y esa segunda vez salió el comprobante normal, que es lo
esperado. Marcando sólo la cuota 1 de 2 salió el comprobante normal, y al marcar
la segunda salió el de cierre. Por transferencia, disparando el webhook contra el
servidor local, pasó lo mismo. En el panel la bandeja muestra el rótulo "Plan
terminado" y la plantilla aparece en el desplegable de textos.

**Rollback:** fila W de la tabla.

### X. Avisar antes de cargar un alumno que ya podría estar

**De dónde salió.** Revisando por qué no salían las invitaciones de Inmaculada
aparecieron dos alumnos cargados dos veces: "Araceli Merlo" y "Merlo Araceli" en
Economía, y "Bertaina Emilia" junto a "Bertaina María Emilia" en Centro. Mismo
email, mismo curso, la misma persona escrita de dos formas.

**Por qué el sistema no lo vio.** Dar de alta ya era idempotente, pero por
nombre exacto: pegar dos veces la misma lista no duplica a nadie. Exacto no
alcanza contra listas escritas a mano, donde el mismo chico aparece como
"Apellido Nombre" en una planilla y "Nombre Apellido" en la siguiente. Para el
sistema son dos cadenas distintas, así que eran dos alumnos.

**Qué costaba.** No es un renglón de más en una tabla. Cada alumno tiene su
propio plan de cuotas, así que el grupo figura cobrando el doble de lo que
corresponde, y la familia figura debiendo el doble. Y cada alumno recibe sus
mails: la invitación llega dos veces, y después cada recordatorio de cada cuota,
al mismo buzón.

**Qué hace ahora.** Los dos formularios del alta, el de uno por uno y el pegado
en bloque, se detienen antes de crear nada si algo se parece a lo que ya está.
El aviso muestra contra quién se parece, por qué se parece, si comparten el
email, y si esa familia ya fue invitada. Y dice en una línea qué pasa si se
sigue de largo, que es lo que no se ve desde el panel.

**Avisa, no bloquea.** En un curso hay hermanos y hay nombres que se repiten, y
quién es quién lo sabe el que está cargando la lista, no el sistema. Un control
que impide pasar obliga a pelearlo cuando se equivoca, y como se equivoca
seguido, se termina buscando cómo saltearlo. Los dos botones son "Volver y
revisar", que es lo que casi siempre conviene y por eso tiene el peso visual, y
"Es otra persona, agregar igual".

**Cómo decide que se parece.** Compara las palabras del nombre sin acentos, sin
mayúsculas y sin puntuación, y sin importar el orden. Marca dos casos: las
mismas palabras en distinto orden, y el nombre corto contenido entero adentro
del largo. Para el segundo pide al menos dos palabras en común, y ese mínimo es
todo lo que separa un aviso útil de uno que molesta: sin él, "Luna Delfina" y
"Luna Tamara" saltarían por compartir el apellido, y "Nicolás David Muñoz" y
"Nicolás Olmos" por compartir el nombre.

**El email no dispara el aviso por su cuenta.** Los hermanos comparten casilla,
así que saltaría en todos. Sí se informa cuando además el nombre se parece,
porque ahí deja de ser una sospecha.

**El pegado en bloque también se compara consigo mismo**, no sólo contra el
grupo: una lista puede traer al mismo alumno dos veces antes de que el curso lo
tenga ni una vez.

**Medido antes de construirlo.** Corrí la regla contra los 723 alumnos reales,
curso por curso: 15.957 comparaciones y exactamente 2 pares marcados, que son
los 2 que de verdad están duplicados. Ningún falso positivo. Y contra 12 casos
armados a mano, incluidos los de hermanos y los de acentos, los 12 dieron lo
esperado.

**Verificado** contra el panel real, con un grupo de prueba borrado al terminar,
y corrido tres veces seguidas para descartar que algo quedara al azar. Cargando
"Merlo Araceli" con "Araceli Merlo" ya en el grupo, el aviso abre, lo nombra,
explica que son las mismas palabras en otro orden, marca el mismo email y avisa
de los dos planes y de los mails duplicados. "Volver y revisar" cierra sin crear
a nadie. "Es otra persona, agregar igual" lo crea con el nombre escrito. Un
nombre nuevo de verdad no abre nada y se crea derecho, y "Luna Tamara" con su
hermana "Luna Delfina" ya cargada tampoco abre nada. En el pegado en bloque, una
lista de cuatro con un repetido adentro y otro contra el grupo marca los dos,
deja afuera al que es nuevo, y al volver no carga a nadie.

**Lo que no cubre.** El alta pública del link del grupo no crea alumnos: las
familias eligen el suyo de la lista que cargó el administrador, así que por ahí
no entran duplicados.

**Rollback:** fila X de la tabla.

### Y. Entrar sin link: la familia que no logra abrir el correo

**De dónde salió.** Una madre de Inmaculada Centro pidió 23 links de acceso en
un día. Cada uno le llegaba, cada uno lo abría entre 12 segundos y 2 minutos
después, cada uno le abría una sesión válida (15 en total), y a los pocos
segundos pedía otro. El panel funcionaba. Lo que pasaba es que abría el link en
la app de correo y volvía a pedir desde un navegador donde no había cookie. No
es un problema del sistema; es una persona a la que el mecanismo del link no le
sale, y no va a empezar a salirle. El cliente pidió que para esos casos el email
alcance.

**Qué hace ahora.** Desde Acciones del alumno hay una sección "Entrar sin link"
que lista los emails de esa familia (los responsables y el contacto cargado) con
un botón "Dejar entrar sin link", y un campo "Otro email" para el caso real: la
madre que usa un hotmail distinto del que figura. Habilitar crea la cuenta y el
vínculo con el alumno si no existían, que es lo que el link del grupo habría
hecho si ella pudiera abrirlo. Desde ese momento, escribir ese email en Entrar
la lleva derecho a su panel, sin correo. La sección muestra desde cuándo entra
así, cuántas veces entró y la última vez, y le da a Fran el mensaje listo para
copiar y mandarle por WhatsApp, con el email escrito entero.

**Qué cuesta y por qué se acepta.** Cualquiera que escriba ese email entra al
panel de esa familia: el plan, la deuda, el alias para pagar y las fotos. Por eso
el botón no habilita al primer clic: el segundo clic dice exactamente eso, con el
email y el nombre de la hija. Y por eso la puerta se ve en tres lugares: en el
modal, en la tabla del curso con un rótulo "Entra sin link" al lado del email, y
en Ajustes, donde se listan todas las que están abiertas con su rastro de uso y
un botón para quitarlas. No vence sola a propósito: la madre no va a aprender a
usar el link en 90 días, y vencer la devolvería al problema justo cuando nadie
se acuerda. Se cambia vencimiento por visibilidad.

**No es la demo.** El sistema ya tenía un modo de entrar sin verificar el email,
AUTH_PADRES=directo, que es una herramienta de demostración y pasa por
demoAbierta(). Esta funcionalidad no la toca ni la usa: es una excepción de
producción, por cuenta, guardada en una tabla nueva (AccesoSinEnlace), que vale
con la demo cerrada. La regla de la auditoría f682023 queda intacta: un grep de
demoAbierta sobre el módulo nuevo devuelve cero.

**Lo que abre y lo que no.** Sólo lo que esa cuenta ya tiene: sus alumnos
vinculados. Desde el link de registro del grupo, el email habilitado entra
directo si elige a su propia hija, pero si elige a otro chico va por el link de
siempre y no vincula nada. La lista nunca sirve para reclamar un alumno nuevo
sin probar el email. Para que la madre vea a un hermano, Fran lo habilita desde
la ficha del hermano.

**Quitar y Sacar son dos cosas.** "Quitar" en Entrar sin link vuelve al correo
y cierra exactamente las sesiones que entraron así: las que canjearon un link
probaron el email y siguen vivas, porque cerrarlas devolvería a la familia al
problema de los 23 links. La persona sigue siendo responsable. "Sacar" en
Responsables la saca de la familia; si con eso la cuenta se queda sin alumnos,
también le apaga la puerta, y lo dice. Sin eso quedaba una fila inerte que se
reactivaba sola el día que ese email volvía a registrarse por el link de algún
grupo. Lo mismo hacen eliminar un alumno, eliminar un grupo y el "quitar
responsable" que una familia puede hacer desde su propio panel.

**Avisa, no bloquea.** La única negativa es el cupo de tres responsables por
alumno, que es una regla del dominio que ya existía: con tres, el cuarto email
recibe "ya tiene 3 responsables. Sacá uno desde Responsables para habilitar otro
email" y no se crea nada.

**Tres detalles que salieron de la revisión y quedaron adentro.** Si Fran
aprieta Quitar en el mismo instante en que alguien está entrando, la sesión
recién creada se deshace y esa persona ve "este email ya no entra sin link" en
vez de quedar con una sesión que ya nadie podría cerrar. La IP que se guarda por
entrada se recorta a 64 caracteres, porque viene de un encabezado que cualquiera
puede escribir. Y habilitar dos veces casi a la vez (la misma ficha en dos
pestañas) no falla: la segunda no hace nada.

**Verificado** contra la app real en local, con un grupo de prueba de tres
alumnos borrado al terminar y sin mandar ningún mail. Habilitar desde el modal
con el email de contacto: el segundo clic nombra el email y a la hija, el
mensaje dice "Listo", aparece el rótulo, el rastro dice "todavía no entró", la
fila para copiar lleva el email entero, y en la base quedan la cuenta, el Tutor
y la fila con cero usos. Entrar desde /entrar sin cookie con ese email termina
en /mi con el panel de la hija, sin "Revisá tu correo", sin crear ningún link, y
la base muestra la sesión marcada, usos en uno y el origen cargado. Un email no
habilitado sigue recibiendo el link. Desde el link del grupo, elegir a la hija
entra directo y elegir a otro chico va por el link sin crear vínculo. Quitar con
dos sesiones sin link y una por link cierra las dos y deja la tercera, el
responsable sigue, y el email vuelve a ir por el link. Habilitar desde la ficha
de la hermana reutiliza la misma fila y dice "ya entraba sin link por ZZ Hija
Uno; ahora también ve a ZZ Hija Dos"; Sacar a una no apaga la puerta y Sacar a
la otra sí, con el mensaje que lo dice. Ajustes lista el email con la alumna y
el curso, y Quitar desde ahí lo saca y muestra "Nadie entra sin link". Con tres
responsables, un cuarto email es rechazado con el mensaje del cupo y no toca la
base. Todo esto corrido como un solo arnés, en verde de punta a punta y sin
excepciones en el navegador.

**Rollback:** fila Y de la tabla.

### Z. Un cupo de pedidos en la entrada de familias

**De dónde salió.** Dos cosas juntas. Los 23 links de un día de la madre de
Inmaculada mostraron que /entrar manda links sin ningún límite: cada envío es un
correo real a quien sea que escriban, y un script podría pedir miles. Y con el
punto Y aparece una lista de emails que entran sin link: sin un freno, se
podría recorrer a velocidad plena probando emails hasta dar con uno.

**Qué hace.** Un cupo por origen (la IP real detrás del proxy) para todo
intento en /entrar y en el registro desde el link del grupo: 60 pedidos cada
diez minutos. El pedido que se pasa no manda nada y ve "Demasiados intentos
desde esta red. Esperá diez minutos y volvé a probar." Cubre el link, el modo
directo de la demo y la entrada sin link por igual, porque va antes de mirar
cualquiera de los tres.

**Por qué antes de la lista y no después.** Los jueces del diseño lo marcaron:
un cupo que sólo cuenta cuando el email ya está habilitado no frena a quien
prueba, porque probar emails que no están no consume nada. El freno tiene que
contar intentos, no aciertos.

**Por qué 60 y no 5.** Una reunión de curso registra a treinta familias detrás
del mismo wifi del colegio en diez minutos, y un operador de celular pone a un
barrio entero detrás de la misma IP. Sesenta las deja pasar; para un script
sigue siendo un muro, y para recorrer una lista de emails lo vuelve inútil. No
hay cupo por email a propósito: un tercero podría agotar el de la madre y
dejarla afuera, y para un email conocido una sola sesión ya es todo el daño.

**Lo que no cubre.** Vive en memoria del proceso, como el freno del panel de
admin: se reinicia con cada deploy, y si algún día corren varias instancias
cada una cuenta por su lado. En desarrollo, sin encabezado de proxy, todos los
pedidos comparten la misma llave.

**Verificado** contra la app local en un Chrome real: 64 envíos seguidos de
/entrar con un email inexistente, en el camino del link. Los primeros 60
pasaron y crearon exactamente 60 links; a partir del 61 el formulario muestra
el mensaje del cupo y no crea ninguno más. Links y avisos de prueba borrados al
terminar.

**Rollback:** fila Z de la tabla.

### AA. Gestión de fechas: los vencimientos del curso, todos juntos y con la mora a la vista

**Pedido.** Fran quiere cambiar las fechas de vencimiento de las cuotas de un
curso, no de alumnos sueltos: todo el grupo. Empezó como una solapa dentro de
Gestión de cuotas y terminó como una pantalla propia, porque Gestión de cuotas
aplica a los alumnos tildados y una fecha del curso al lado de esas casillas
haría creer que se cambia a los tildados cuando se cambia a los 58.

**Qué hace.** En el menú Acciones del curso hay un ítem nuevo, "Gestión de
fechas", y en el cuadro "Plan de cuotas" un link "Fechas" al lado de "Editar
montos". Los dos abren el mismo modal. Arriba, una línea de tiempo con los meses
del plan y una marca por cuota, con una raya en "hoy": es lo que no se veía en
ningún lado, si las cuotas están parejas, si hay un hueco, si una quedó fuera
de orden. Cuando una fecha se edita, la marca se mueve y deja la vieja en hueco.
Después, dos herramientas de a muchas que sólo llenan los campos: "Correr todo
el plan" un mes antes o después, y "Todas el día" para poner el mismo día del
mes en todas. Después, una cuota por renglón con su campo de fecha, y al lado lo
que hace falta para decidir: cuántas familias tienen esa cuota vencida hoy,
cuántas tienen fecha propia y no van a cambiar, y el "20/05 → 20/07" cuando se
tocó, en rojo si queda en el pasado. Abajo, "Se va a guardar: 4 fechas",
Descartar cambios y Guardar fechas.

**Por qué la fecha pasa por una previa y el monto no.** El estado de cada
cuota no se guarda: se deriva de lo pagado y de cuánto tiempo pasó desde el
vencimiento, con un recargo compuesto del 3% por mes entero. Mover una fecha
para adelante le borra recargo a todo el curso en el acto; moverla para atrás
se lo crea. Ese número no lo calcula nadie de cabeza. Guardar abre una
confirmación que lista cada cambio y muestra, con la misma función que después
usan el panel, el cobro y la galería, cuántas familias tienen alguna cuota
vencida antes y después, la mora acumulada del curso antes y después, a cuántas
les baja o les sube la deuda y por cuánto, cuántas quedan sin deuda o pasan a
deber (que es lo que abre o cierra la galería de entrega, y se dice sólo si el
curso tiene galerías), qué cuotas quedan fuera de orden y qué familias con fecha
propia no cambian. Y la última línea, siempre: no sale ningún mail.

**Se avisa, no se bloquea.** Una fecha para atrás está permitida porque es la
única forma de corregir un curso creado con el mes equivocado; el cartel va en
rojo y recuerda que la mora que se crea se puede perdonar desde Gestión de
cuotas. Una cuota fuera de orden también, porque correr un plan entero un mes
cuota por cuota pasa necesariamente por ahí; se marca con un rótulo y se aclara
que lo que se pague se sigue imputando por número. No se renumera nada.

**Las fechas propias por alumno mandan.** Si a alguien se le puso una fecha
propia en esa cuota, cambiar la del curso no lo toca. El renglón lo cuenta y la
confirmación lo repite. No se ofrece quitarlas desde acá.

**Por qué la previa vive en el servidor.** La imputación está en dominio.ts,
que no se puede importar desde el navegador, y la ficha no manda a la pantalla
el perdón de mora por cuota, así que el cliente ni siquiera podría reimputar
bien. Dos procedimientos nuevos con el mismo input, uno que calcula y otro que
escribe: lo que se anuncia es exactamente lo que se guarda, en una sola
transacción. Sin cambio de esquema.

**Verificado** contra la app real en local, en un Chrome de verdad, con un curso
de prueba de cuatro cuotas (dos ya vencidas) y tres familias (una sin pagos, una
con un pago, una con fecha propia en la cuota 2), borrado al terminar. El modal
abre desde el menú y desde el cuadro del plan, la línea de tiempo tiene cuatro
marcas y la raya de hoy, los renglones dicen "2 familias vencidas" y "1 con
fecha propia: no cambia" donde corresponde. "Un mes después" cambia las cuatro,
muestra "20/07 → 20/08" y duplica las marcas con las viejas en hueco; "Todas el
día 10" cambia el día; "Descartar cambios" vuelve a nada. Con el calendario de
la cuota 1 llevada a enero del año siguiente, el renglón muestra "Fuera de
orden" y la confirmación dice "la cuota 1 queda después de la 2". Tres meses
para atrás: "queda en el pasado" en rojo, y la confirmación anuncia "A 3
familias les sube la deuda: $ 4.861 más de recargo" con la nota del perdón;
cancelar no escribe nada. Dos meses para adelante: la previa anunció "vencidas
3 → 2" y "mora $ 1.818 → $ 0", y después de guardar la base, imputada con la
función de verdad, dio exactamente 2 y $ 0; las cuatro fechas corrieron dos
meses, la fecha propia de la cuota 2 quedó intacta, salió el aviso "4 fechas
guardadas" y el modal se cerró. Sin excepciones en el navegador.

**Rollback:** fila AA de la tabla.

### AB. Lo pagado queda pagado: la mora deja de crecer después del pago

**De dónde salió.** Fran preguntó, con razón, si al mover la fecha de una cuota
los que ya pagaron iban a tener mora. La respuesta con el código de entonces
era que sí, y peor: no hacía falta mover ninguna fecha. La imputación recibía
la suma de lo pagado sin fechas y recalculaba el recargo "a hoy" cada vez que
alguien miraba, así que no podía distinguir entre quien pagó y quien no. Una
cuota pagada entera con su mora del día volvía a figurar vencida al cumplirse el
mes siguiente, porque lo exigible de hoy ya era más que lo pagado entonces.
Medido en producción: hoy ningún caso, el 21 de octubre 49 familias con
$ 48.761 de mora inventada, el 21 de noviembre 322.

**Por qué no alcanzaba con imputar en orden cronológico.** Esa era la primera
idea: aplicar cada pago con el recargo del día del pago y congelar ahí. Arregla
el crecimiento con el tiempo, pero sigue derivando la mora de la fecha de
vencimiento, así que mover una fecha para atrás alcanza a los que ya pagaron:
una familia que pagó el 25/09 contra el 20/09, sin mora, pasa a haber pagado
cuatro meses tarde si la cuota se mueve al 20/05. Una regla derivada no puede
ser inmune a que le cambien un dato de entrada. Para que lo pagado quede pagado
hay que recordar qué se saldó.

**Qué cambió.** Dos columnas: cada pago anota qué parte fue mora
(`Pago.recargo`) y cada cuota de cada alumno fija su mora el día que un pago le
cubre el capital (`CuotaAlumno.recargoFijado`), se haya pagado entera o no. La
imputación nueva tiene dos bolsas: el capital va a las cuotas de la más vieja a
la más nueva, y la mora va a las moras fijadas. Una cuota con el capital
cubierto no vuelve a derivar mora nunca: ni porque pasen los meses ni porque se
mueva la fecha. Si su mora fijada no se pagó entera, lo que falta queda como
saldo, pero congelado. Sólo las cuotas con capital impago tienen mora viva, y
esa sigue saliendo de la fecha y de hoy, como siempre. Los dos caminos que
registran pagos, el webhook y el marcado a mano, deciden antes de escribir qué
parte del pago es mora y qué cuotas fijan la suya, con la misma caminata que
después hace la imputación.

**La reconstrucción.** Los 956 pagos que ya existían no tenían ese dato. Un
script los reprodujo en orden, familia por familia, con la imputación nueva y
las fechas que valían cuando se pagó, y escribió el recargo de cada pago y la
mora fijada de cada cuota (1.387). Para Inmaculada RV, cuyas fechas se movieron
el 15/10 con Gestión de fechas, se usaron las siete fechas anteriores, las de
la confirmación que Fran vio: reconstruir con las de hoy le habría fijado a
quien pagó a tiempo una mora que nunca debió.

**La red de seguridad.** Antes de escribir nada, la función nueva se comparó
con la vieja para las 971 familias, cuota por cuota, al centavo. Hoy, fuera de
RV: cero diferencias y la misma deuda total. En RV: las 36 familias difieren a
propósito, porque la vieja les está cobrando $ 92.075 de más por el movimiento
de fechas, incluidas las dos que pagaron a tiempo y hoy figuran debiendo
$ 1.883 cada una. Simulando el 21/10: la vieja inventa 49 cuotas fantasma y la
nueva ninguna. El 21/11: 322 contra ninguna.

**Verificado** además de punta a punta contra la app local, con un curso de
prueba borrado al terminar: una familia paga por webhook lo exigible de hoy y
el pago guarda $ 609 de recargo, la cuota fija $ 609, queda paga y sigue paga
un mes después; otra la marca Fran cobrando la mora, mismo resultado; otra la
marca sin cobrarla y queda paga con mora cero; otra paga por webhook sólo el
capital y queda vencida debiendo exactamente los $ 609 de mora, que un mes
después siguen siendo $ 609 y no $ 927, con el aviso de pago incompleto a
Halley; y una que no paga figura vencida con capital y mora. Después se movió
la cuota 1 dos meses para atrás con los procedimientos de Gestión de fechas: las
cuatro que pagaron no cambiaron un peso, la que no pagó subió, y la vista previa
había dicho exactamente eso, sube una y baja ninguna.

**Lo que hay que hacer al desplegar.** Volver a correr la reconstrucción
después del deploy: los pagos que el código viejo registre entre la
reconstrucción y el deploy quedan sin su recargo anotado, y el script es
idempotente, recalcula todo desde los pagos.

**Lo que no cambia.** La fórmula de la mora (3% compuesto por mes entero, sin
tope), el orden de imputación, las pantallas, la previa de Gestión de fechas
(usa esta misma función y queda bien sola) y el perdón de mora por cuota.

**Rollback:** fila AB de la tabla.

### AC. Perdonar la mora desde la ficha, antes de que empiece a correr

**De dónde salió.** Fran quería perdonarle la mora de la cuota de septiembre
a algunas familias y no encontraba dónde. La mora se perdonaba en dos lugares
y ninguno servía para su caso: al dar de alta, que es antes de que exista el
problema, y al marcar una cuota como paga, que registra un pago que todavía no
entró. El caso real está en el medio: la familia avisa que va a pagar tarde,
Halley acuerda no cobrarle el recargo, y la cuota sigue impaga hasta que paguen
por el link. Encima no veía ningún monto: la cuota de septiembre vence el 20/09
y hasta el 20/10 debe cero de mora, porque la mora cuenta meses enteros. Así
que ni aparecía la casilla de Marcar pagas, que sólo sale con mora mayor a
cero, ni había un número que mirar. Medido en Inmaculada RV el 15/10: a 11
alumnos cuya cuota pendiente era la 3 (vence el 20/09, mora cero) la casilla no
les apareció; a 7 cuya cuota pendiente era la 2 (corrida al 20/08, $ 900) sí.
Mismo colegio, misma pantalla.

**Qué cambió.** La ficha del alumno tiene una sección Mora, entre el plan y el
precio. Arriba dice cuánto debe de mora hoy y cuántas cuotas tiene perdonadas.
Después, una fila por cuota con la frase que le corresponde: hoy suma tanto y
desde tal día pasa a tanto; venció y todavía no suma recargo, desde tal día
debe tanto; todavía no vence, sin recargo hasta tal día; pagó el capital y le
queda la mora fijada, que ya no crece; pagada; perdonada. Y un interruptor
"Perdonar" en cada cuota que no esté paga. Perdonar no registra ningún pago:
la cuota se sigue debiendo, sin recargo. Se puede volver atrás con el mismo
interruptor. Una cuota paga no lo tiene: perdonarle la mora después de cobrada
no es perdonar, es devolver, y eso se decide mirando los pagos.

**El dato nuevo.** La imputación ya sabía cuánto debe hoy; lo que faltaba era
cuándo y a cuánto salta. Eso lo calcula `proximaMora` en `dominio.ts`, al lado
de la fórmula, y el detalle del grupo lo manda por cuota. Es nulo cuando la
mora no va a saltar: paga, perdonada o fijada. Los ajustes de la ficha ahora
traen el perdón de cada cuota. El procedimiento `alumno.perdonDeMora` escribe
el mismo campo que ya escribían el alta y Marcar pagas, y rechaza una cuota
que no sea del plan de ese alumno: sin ese chequeo, un id de otro curso
crearía una fila que la imputación nunca leería y el panel diría "perdonada"
sobre nada.

**Un arreglo de paso.** Volver al precio del curso borraba la fila entera de
ajuste de esa cuota, y en esa misma fila viven el perdón de la mora y, desde
AB, la mora fijada al pagar. O sea que "Volver al del curso" podía borrarle un
perdón, o devolverle la mora a una cuota ya pagada, convirtiendo lo pagado en
saldo a favor. Ahora pone en nulo lo que se deshace y borra la fila sólo si no
quedó nada dicho, con la misma poda que usa el perdón al apagarse.

**Verificado** contra la app local con un curso de prueba borrado al terminar.
Por la API: los saltos de cada cuota (vencida con mora viva, vencida con cero,
pendiente, pagada, con el capital cubierto y la mora fijada), perdonar y volver
atrás, la perdonada sigue en cero dos meses después, volver al precio del
curso no borra el perdón, y una cuota de otro curso se rechaza sin escribir
nada. En la pantalla: la sección está, cada fila dice su frase, el clic en
"Perdonar" escribe en la base y la fila pasa a "Perdonada", el resumen cuenta
la cuota, las otras filas no cambian, el segundo clic vuelve atrás y borra la
fila vacía, la cuota pagada no tiene casilla y la de capital pelado dice que su
mora ya no crece. Sin errores de JS.

**Lo que no cambia.** El perdón del alta y la casilla de Marcar pagas siguen
igual. "Deshacer todos los marcados a mano" sigue borrando todos los perdones
del alumno, también los dados desde la ficha: no hay forma de saber cuál vino
de dónde, y la confirmación lo avisa.

**Rollback:** fila AC de la tabla.

### AD. El ejemplo del email ya no dice "mamá"

**De dónde salió.** El campo del email mostraba `mama@mail.com` como ejemplo
en las cinco pantallas donde se escribe uno: el registro, la de entrar y tres
del panel. A las familias no les gustó, y con razón: presupone quién se
registra y quién paga.

**Qué cambió.** El ejemplo pasa a `nombre@mail.com` en las cinco. Nada más.

**Rollback:** fila AD de la tabla.

### AE. Un buscador en la tabla del curso

**De dónde salió.** Fran pidió poder buscar alumnos. Con sesenta por curso y
carpetas, encontrar a uno era recorrer la tabla con la rueda y la vista.

**Qué cambió.** Arriba de la tabla, a la derecha de "Nueva carpeta", hay un
campo de búsqueda. Filtra mientras se escribe y no va al servidor: la lista
entera ya está en la pantalla y se refresca sola cada dos segundos y medio.
Compara sin acentos ni mayúsculas, sobre el nombre, el email de contacto, los
emails de los responsables registrados y el alias de pago: "nunez" encuentra a
Núñez, y el email que llegó en una transferencia encuentra a la familia. Al
lado dice cuántos coinciden de cuántos. Buscando, las carpetas sin
coincidencias se esconden; si no coincide nadie, la tabla lo dice con la
palabra buscada. Al borrar, vuelve todo. El número de cuadro de cada alumno no
cambia: sale del orden de carga, no de la posición en pantalla.

**Verificado** en el navegador contra la app local, con tres alumnos de prueba
borrados al terminar: búsqueda por apellido sin acento, por email de contacto,
por alias, por email de responsable, sin coincidencias y al vaciar el campo.

**Lo que no cambia.** Arrastrar a una carpeta sigue funcionando con la lista
filtrada. La lista de Gestión de cuotas no tiene buscador: queda para después
si hace falta.

**Rollback:** fila AE de la tabla.

### AF. Entrar sin link para todo un curso

**De dónde salió.** Fran pidió poder desactivar la verificación del email
para algunos colegios: que las familias entren directo con el email. Ya
existía la excepción por familia (punto Y) y la venía usando una por una: en
Ajustes ya figuran varias. En esos colegios el link del correo es más traba
que protección: no lo encuentran, lo abren en la app equivocada, piden otro.

**Qué cambió.** Cada curso tiene un interruptor "Entrar sin link" en su
página, debajo del modo prueba. Encendido, las familias de ese curso se
registran desde el link del grupo y entran derecho, sin correo, y después
entran desde /entrar con sólo el email. Encenderlo pide un segundo clic que
dice el costo con todas las letras: cualquiera que sepa el email de una
familia del curso entra a su panel. Apagarlo es un clic y cierra las sesiones
que entraron así; las que canjearon un link probaron el email y siguen vivas.
La pantalla del registro cambia lo que promete: "entrás directo, sin link ni
contraseña". La puerta se ve en tres lugares: el bloque del curso, en el color
de alerta y con el conteo de sesiones vivas que entraron así; la marca "Entra
sin link" en la lista de grupos; y Ajustes, que ahora lista los cursos enteros
arriba de las familias.

**Lo que abre y lo que no.** A diferencia de la excepción por familia, ésta sí
vincula alumnos nuevos desde el link del grupo: es exactamente lo que se
pidió. Siguen valiendo el cupo de tres responsables por alumno y el cupo de
sesenta intentos cada diez minutos por IP. La sesión es de la cuenta, así que
una familia con un hijo en un curso abierto y otro en uno cerrado ve a los
dos. No es una herramienta de demo: no mira demoAbierta() ni AUTH_PADRES, vale
en producción, y queda documentada como la segunda excepción deliberada en la
sección de seguridad del README.

**Cómo está hecho.** Una columna en el grupo (`Grupo.entradaSinEnlace`). En
`acceso-sin-enlace.ts`, `cursoSinEnlace` decide si un email entra por su
curso: con un alumno elegido manda el curso de ese alumno; sin alumno, que ya
sea responsable de alguien en un curso abierto. La acción de entrar la consulta
después de la excepción por cuenta y antes de mandar el link, y marca la
sesión igual que la de por cuenta. `cambiarEntradaSinEnlaceDelCurso` enciende
o apaga y, al apagar, borra las sesiones marcadas de cuentas sin excepción
propia que no tengan otro curso abierto. El detalle del curso trae la puerta y
el conteo de sesiones vivas; la lista de grupos y la pantalla pública del
grupo traen la puerta.

**Verificado** contra la app local, con dos cursos de prueba borrados al
terminar. Una familia se registra en el curso abierto y termina en su panel
sin pasar por "Revisá tu correo", sin ningún link creado, con la cuenta
vinculada al alumno y la sesión marcada. Vuelve a entrar desde /entrar con
sólo el email. En el curso de control, el mismo registro manda el correo y no
abre sesión. En el panel, el bloque dice "Todo el curso" y cuenta las dos
sesiones; apagar las cierra y lo avisa; encender pide confirmar y la base no
cambia hasta el segundo clic; con la puerta cerrada, /entrar vuelve a mandar
el correo; Ajustes lista el curso. Sin errores de JS.

**Rollback:** fila AF de la tabla.

---

## Tercera tanda: más correos sin hundir el dominio

Fran quiere poder mandar más correos, a varios colegios de una, sin terminar
en spam. Antes de construir miré los números de los últimos 45 días, y dos
cosas cambiaron el plan:

- **El cupo no es el freno.** Desde el 29 de septiembre salen entre 400 y 980
  correos en un día sin un solo rechazo de cupo: la cuenta de Resend ya está en
  un plan pago, sin tope diario. Octubre cerró en unos 4.500. Lo que decía lo
  contrario era el medidor de la bandeja, que tenía escritos a mano los números
  del plan gratuito y mostraba "casi sin cupo" en rojo.
- **Más dominios no dan más cupo.** El tope es de la cuenta, no de cada
  dominio, y repartir el mismo envío entre dominios para esquivar los filtros
  es justo lo que los filtros castigan. Lo que sí sirve de tener más de un
  dominio es separar los avisos que no pueden fallar (el link para entrar, los
  comprobantes) de los envíos en masa, para que un mal día de los masivos no
  arrastre a los otros.

Lo que más pesa sobre la reputación hoy es otra cosa: correos que van a
direcciones que no existen, y picos de golpe. Los puntos que siguen van por
ahí.

### AG. El medidor del cupo sigue al plan de verdad

**De dónde salió.** El medidor de la bandeja tenía los topes del plan gratuito
(100 por día, 3.000 por mes) escritos en el código. Halley pasó a un plan pago
a fines de septiembre y el panel siguió marcando "casi sin cupo" con miles de
correos de margen. Un medidor que alarma de más termina sin que nadie lo mire,
que es lo mismo que no tenerlo.

**Qué cambió.** El plan se elige en un desplegable arriba del medidor: Gratis,
Pro de 50.000 o de 100.000, o Scale. Con un plan pago desaparece el medidor
diario, porque esos planes no cortan por día y un tope inventado engaña. Si el
plan elegido es el gratuito y en los últimos 30 días hubo un día con más de
100 correos aceptados, el panel lo dice en rojo: ese plan no puede ser.

**El corte del día.** Antes el día se cortaba a medianoche de Córdoba. Resend
reinicia el tope diario a medianoche UTC, que en Argentina son las 21: entre
las 21 y las 24 el panel mostraba cupo gastado que Resend ya había devuelto.
Ahora corta a la misma hora que Resend, y debajo del medidor diario lo dice.

**Cómo está hecho.** El plan se guarda en la tabla de ajustes, en una clave
propia que no viaja con el formulario general. Los planes viven en
`src/app/_datos/correo.ts`, que lo leen el servidor para medir y el panel para
dibujar. El procedimiento `notificacion.uso` devuelve además el día con más
envíos de los últimos 30, que es lo que alimenta el aviso.

**Verificado** contra la app local con una base de pruebas propia y un Resend
falso: sin elegir, el plan es el gratuito; con 151 aceptados en un día aparece
el aviso; un envío de la 01:00 UTC cuenta en "hoy" y uno de las 23:30 UTC no;
al elegir Pro desaparecen el aviso y el medidor diario y el mes pasa a medirse
contra 50.000.

**Hay que hacer una cosa.** En la bandeja, elegir el plan que figura en la
cuenta de Resend. Hasta entonces el panel muestra el aviso rojo, que es lo
correcto.

**Rollback:** fila AG de la tabla.

### AH. No se le escribe a un dominio que no recibe correo

**De dónde salió.** Un correo a un dominio que no existe vuelve como rebote, y
los rebotes son lo que más rápido hunde la reputación de un dominio: Resend
pausa la cuenta pasado el 4%. Revisando a dónde fueron los correos del último
mes aparecieron dos cosas:

- **Los avisos a Halley van a un dominio que no existe.** El campo "Email de
  avisos" de Ajustes está vacío, así que se usa la casilla del sistema,
  `admin@halleyproducciones.com`, y ese dominio no está registrado. Fueron 955
  avisos en 60 días ("Pago recibido", "Plan terminado", "Pago incompleto") que
  no le llegaron a nadie. Es lo mismo que vimos en septiembre y sigue igual.
- **Nueve familias tienen el dominio mal escrito.** `gmail.con`, `gmail.comm`,
  `hotmail.comn`, `hotmail.coms`, `hotmail.como`, `gmail.com.ae`,
  `gmail.com.ar`, `mi.unc.esu.ar` y `mi.unv.edu.ar`. Ninguno puede recibir
  correo, y a esas familias les siguen saliendo recordatorios.

**Qué cambió.** Antes de mandar, el sistema le pregunta al DNS si el dominio
del destinatario recibe correo. Si no recibe, el correo no sale: queda en la
bandeja con "No salió" en vez de "Falló el envío", y al abrirlo dice cuál es
el dominio y que seguramente la dirección está mal escrita. No gasta cupo ni
suma un rebote.

**Las decisiones adentro.**

- Si el DNS no contesta a tiempo, el correo sale igual. Frenar el link para
  entrar de una familia por un problema de red de este lado sería peor que el
  rebote que se quería evitar.
- Cada dominio se pregunta una vez cada seis horas, no con cada correo: un
  envío en masa repite gmail.com cuatrocientas veces. Si el DNS no contestó, se
  vuelve a preguntar a los cinco minutos.
- La espera máxima es de cinco segundos en total, no los veinte del resolvedor
  de fábrica.
- No cambié a quién le llegan los avisos a Halley. Que empiecen a llegarle
  quince correos por día a una casilla que hoy no recibe nada es una decisión
  de Fran, no del sistema. Lo que sí cambió es que dejan de mandarse al vacío.

**Lo que no cubre.** `gmaim.com` es un dominio estacionado que sí acepta
correo: el DNS dice que recibe, así que pasa. Ése lo va a señalar la pantalla
de salud del correo, que compara contra los proveedores conocidos.

**Verificado** contra la app local con un Resend falso: de tres invitaciones,
la de `gmail.com` llega a Resend y las de `gmail.con` y `hotmail.comn` no; las
tres quedan en la bandeja, y las dos frenadas dicen "No salió" con el motivo,
sin culpar a Resend.

**Hay que hacer una cosa.** En Ajustes, completar "Email de avisos" con la
casilla donde Fran quiera recibir los avisos de pagos. Hasta entonces esos
avisos quedan en la bandeja como "No salió".

**Rollback:** fila AH de la tabla.

### AI. Dominios y salud del correo, en una pantalla

**De dónde salió.** Fran pidió poder administrar dominios para mandar a
muchos colegios sin arriesgar el spam. Hoy lo que decide si un correo llega
está repartido en tres lugares: los dominios en Resend, el DNS en Cloudflare
y las casillas configuradas en el servidor. Ninguno de los tres muestra el
problema más grave que encontré: hay **dos claves DKIM distintas publicadas**
en `resend._domainkey.halleyaudiovisual.com`. Resend firma con una sola y
marca el dominio como verificado porque encuentra la suya, pero el servidor
que recibe el correo toma cualquiera de las dos. Cuando toma la otra, la firma
no verifica y el correo pierde la confianza que le da el dominio.

**Qué cambió.** En la bandeja hay un botón nuevo, "Dominios y entrega", que
lleva a una pantalla con tres partes:

- **Salud del correo.** Una lista de chequeos con su estado (Problema,
  Revisar, Bien) y, cuando hay algo que hacer, qué hacer y dónde. Mira la firma
  DKIM, los registros de envío, la política DMARC, si el dominio tiene casilla,
  a dónde contestan las familias, a dónde le llegan a Halley los avisos, y las
  direcciones de las familias. Lo roto va primero.
- **Dominios en Resend.** Cada dominio con su estado y sus registros, y para
  cada registro lo que hay publicado de verdad en el DNS: "Publicado", "No está
  publicado" o "Publicado, con uno de más". Los nombres y valores se copian con
  un clic. Se puede agregar un dominio o subdominio y pedirle a Resend que
  verifique.
- **Direcciones que no van a llegar.** Las de familias cuyo dominio no existe
  y las que se parecen demasiado a un proveedor conocido para ser reales, con
  la dirección que seguramente quisieron escribir y el alumno y el curso para
  ir a corregirla.

**Lo que dice hoy sobre Halley**, con el DNS real y lo que se ve en la base:

| Chequeo | Estado |
|---|---|
| Firma DKIM | Problema: dos claves publicadas |
| Avisos de pagos a Halley | Problema: `admin@halleyproducciones.com`, que no existe |
| A dónde contestan las familias | Problema si el servidor no tiene `EMAIL_REPLY_TO`: cae en la misma casilla |
| Política DMARC | Revisar: publicada sin dirección de reportes |
| Casilla en halleyaudiovisual.com | Revisar: el dominio no recibe correo |
| Registros de envío | Bien |

**Para qué sirve agregar un dominio, y para qué no.** Un subdominio sirve
para separar los envíos en masa de los avisos que no pueden fallar: si un día
los masivos caen en spam, el link para entrar no se arrastra con ellos. No
sirve para mandar más, porque el cupo es de la cuenta y no de cada dominio, y
la pantalla lo dice al lado del campo. Los subdominios se agregan en la misma
región que los que ya hay, São Paulo.

**Las decisiones adentro.**

- Todo lo publicado sale del DNS público, no del panel de Resend: es la única
  forma de ver lo que sobra.
- Las claves RSA empiezan todas igual, así que para decir cuál borrar la
  pantalla muestra el tramo donde las dos difieren, que es lo que se puede
  buscar en Cloudflare.
- El nombre completo de cada registro se arma sin preguntarle al DNS cuál
  existe. Probé primero esa forma y fallaba: el mismo nombre en la raíz casi
  siempre existe, porque es el del dominio principal, y daba por publicados
  los registros de un subdominio recién agregado.
- Para saber si el dominio tiene casilla se mira el registro MX y nada más.
  La raíz tiene la dirección de la web, y técnicamente eso alcanza para que
  un servidor intente entregarle, pero ahí no hay nadie escuchando correo.
- Las direcciones se miran en las dos fuentes: el email de contacto del
  alumno y las cuentas de los responsables. Las cuentas también, porque las
  que entran sin link nunca probaron su email.
- La lista de proveedores conocidos está para no marcar como error a los que
  existen: `mail.com` se parece a `gmail.com` y es real.

**Si la clave de Resend sólo puede mandar**, la parte de dominios lo dice y
explica cómo crear una con acceso completo. La salud del correo funciona
igual, porque sale del DNS.

**Verificado** contra la app local, con un Resend falso que devuelve el
dominio de Halley con la clave DKIM que usa, y el DNS real. Detecta las dos
claves y nombra la que sobra; los registros de envío coinciden; DMARC y la
casilla quedan para revisar; Reply-To y avisos dan problema. De siete
alumnos de prueba, marca `gmail.con` y `gmail.com.ar` como inexistentes y
`gmaim.com` y una cuenta en `hotmial.com` como mal escritas, cada una con su
sugerencia, y no marca `gmail.com`, `mail.com` ni un dominio de empresa real.
Agregar `Novedades.HalleyAudiovisual.com` lo crea en minúsculas y en São
Paulo, con sus tres registros sin publicar; el repetido devuelve el error de
Resend; verificar lo pasa a "Verificando". En el teléfono no hay scroll
horizontal. Sin errores de JavaScript.

**Hay que hacer, en Cloudflare:**

1. Borrar el registro TXT de `resend._domainkey` que la pantalla señala.
2. Activar DMARC Management, que agrega los reportes.
3. Activar Email Routing para que `hola@halleyaudiovisual.com` reciba.

**Rollback:** fila AI de la tabla.

### AJ. Avisos de entrega: rebotes y quejas

**De dónde salió.** En la bandeja, "Enviado" quiere decir que Resend aceptó
el correo y nada más. No se sabe si llegó, si rebotó o si alguien lo marcó
como spam. Esos dos últimos números son los que deciden si Resend pausa la
cuenta (4% de rebotes, 0,08% de quejas), y son también los que más pesan en
la reputación del dominio. Sin medirlos, a una dirección que no existe se le
seguía escribiendo cada vez que salía un recordatorio.

**Qué cambió.**

- **Resend avisa qué pasó con cada correo.** En Dominios y entrega hay una
  sección nueva, "Avisos de entrega", con un botón que crea el webhook en
  Resend apuntando a Halley y guarda la clave con que Resend firma cada aviso.
  Apretarlo dos veces no crea dos.
- **La bandeja dice qué pasó.** Cada fila pasa de "Enviado" a "Entregado",
  "Rebotó" (con lo que contestó el servidor del destinatario) o "Marcado como
  spam". Una demora queda anotada sin cambiar el estado.
- **Las direcciones problemáticas se bloquean solas.** A una dirección que
  rebotó de forma permanente no se le manda nada más. A una familia que marcó
  un correo como spam no se le mandan invitaciones, recordatorios ni pedidos
  de valoración, pero sí lo que pide ella misma: el link para entrar y el
  comprobante de un pago. Cortarle eso sería dejarla afuera de su cuenta. Un
  rebote temporal, como una casilla llena, no bloquea.
- **La salud del correo mide la tasa.** Rebotes y quejas de los últimos 30
  días contra los topes de Resend, con Revisar desde la mitad del tope y
  Problema desde el tope.
- **Las bloqueadas aparecen en la lista de direcciones**, con la fecha y el
  motivo, y un "Quitar el bloqueo" para cuando la familia arregló su casilla.
  Quitarlo también la saca de la lista de supresión de Resend: si no, Resend
  la seguiría frenando de su lado.
- **El envío en masa las descuenta antes de mandar.** La vista previa cuenta
  aparte a las familias con la dirección rebotada o mal escrita y a las que
  marcaron spam.

**Las decisiones adentro.**

- La ruta del webhook es una puerta abierta a internet y la cuida sólo la
  firma: sin ella cualquiera podría marcar como rebotada la dirección de una
  familia. Se verifica sobre el cuerpo crudo, antes de leerlo como JSON.
- La clave vive en la base, en una fila que no viaja con el formulario de
  ajustes. Para quien prefiera crear el webhook a mano queda la variable
  `RESEND_WEBHOOK_SECRET`.
- La tasa se calcula sobre los correos que tuvieron algún aviso, no sobre
  todos los enviados. Si no, el primer mes después de conectar mezclaría
  correos medidos con correos que nunca se iban a medir, y daría más baja de
  lo que es.
- Si Resend avisa que un correo que había aceptado finalmente no salió, deja
  de contar como enviado, en la bandeja y en el medidor del cupo.

**Cómo está hecho.** Una tabla nueva, `DireccionBloqueada`, y cuatro columnas
nuevas en `Notificacion`: `entregadoEl`, `rebotadoEl`, `quejaEl` y
`detalleEntrega`, más un índice por `resendId`, que es por donde llegan los
avisos. La ruta es `/api/webhooks/resend`. La lógica está en
`registrarEventoDeEntrega` y el freno antes de mandar sigue siendo uno solo,
`motivoParaNoMandar`, que ahora también mira los bloqueos.

**Verificado** contra la app local con un Resend falso y avisos firmados con
la misma librería que usa Resend. Sin conectar, la ruta contesta 503 y la
salud lo pide. Conectar crea el webhook con la URL pública y los eventos de
correo, y una segunda vez no crea otro; la clave no aparece en nada de lo que
recibe el panel. Una firma falsa y un cuerpo tocado después de firmar dan 401
y no tocan la base. Entregado, rebote permanente, queja, demora, rebote
temporal y falla se aplican cada uno como corresponde, y un aviso repetido no
rompe nada. Después: a la dirección rebotada no le sale una invitación, a la
que se quejó tampoco, pero el comprobante de su pago sí. La vista previa del
envío en masa las descuenta con su motivo. "Quitar el bloqueo" desde la
pantalla la saca también de la supresión de Resend, y el correo vuelve a
salir. Sin errores de JavaScript.

**Hay que hacer una cosa.** En Dominios y entrega, apretar "Conectar los
avisos". Si la clave de Resend del servidor es de sólo envío, la pantalla lo
dice y explica cómo hacerlo a mano.

**Rollback:** fila AJ de la tabla. Las columnas y la tabla nuevas quedan en la
base sin uso.

### AK. Un remitente para los avisos y otro para los envíos en masa

**De dónde salió.** Es la parte de "una instancia de dominios" que sí sirve
para mandar a muchos colegios sin arriesgar lo demás. Hoy todo sale de la
misma dirección: el link para entrar de una familia que está esperando con el
teléfono en la mano y la invitación a un colegio entero de cuatrocientos
alumnos. Si un día una tanda grande junta quejas y el dominio pierde
reputación, el que paga es el link para entrar.

**Qué cambió.** En Dominios y entrega hay una sección "Remitentes" con dos
filas:

- **Avisos y accesos:** el link para entrar, los comprobantes, los avisos de
  pago y los presupuestos.
- **Envíos en masa:** invitaciones, recordatorios de cuota y pedidos de
  valoración.

Cada una muestra desde dónde sale hoy y se cambia eligiendo nombre, dirección
y uno de los dominios verificados en Resend. La pantalla muestra cómo va a
salir antes de guardar, y si el dominio elegido es nuevo avisa que todavía no
tiene reputación. "Volver al de siempre" y "Usar el de los avisos" deshacen.
Sin nada elegido, todo sigue saliendo de `EMAIL_FROM`, como hasta ahora.

**Cómo se usa para separar.** Se agrega un subdominio (por ejemplo
`novedades.halleyaudiovisual.com`) en la sección Dominios, se cargan sus
registros en Cloudflare, se verifica, y se elige para los envíos en masa. Los
avisos quedan en el dominio de siempre, con su historial.

**Las decisiones adentro.**

- Sólo se puede elegir un dominio verificado. Con uno sin verificar Resend
  rechaza cada correo, y el primero en enterarse sería una familia sin su
  link para entrar. El servidor lo vuelve a comprobar al guardar; no alcanza
  con que el desplegable no lo ofrezca.
- El nombre no puede tener `<`, `>`, comillas ni `@`, y la dirección sólo
  letras, números, punto, guión y `+`: son los caracteres que rompen el
  encabezado del correo.
- Cada correo de la bandeja anota de qué remitente salió, y al abrirlo lo
  dice. Con dos dominios, "de dónde salió" es lo primero que hay que saber
  ante un rebote.
- La salud del correo ahora revisa la firma y los registros de cada dominio
  en uso, no sólo del de `EMAIL_FROM`. DMARC y la casilla son de la raíz y se
  revisan una vez aunque haya dos subdominios.

**Cómo está hecho.** Dos claves nuevas en los ajustes del correo y una
columna nueva, `Notificacion.remitente`. `remitentePara(tipo)` decide; los
tipos en masa son los mismos que ya usaba el bloqueo por quejas.

**Verificado** contra la app local con un Resend falso. De fábrica, una
invitación sale de `EMAIL_FROM` y queda anotada. No deja elegir un dominio
sin verificar, uno que no está en Resend, un nombre con `<` ni una dirección
con espacios. Verificado el subdominio, la invitación sale de él y el
comprobante de un pago sigue saliendo del de siempre. La salud revisa DKIM de
los dos dominios y marca el del subdominio sin publicar; DMARC aparece una
sola vez. En la pantalla, "Usar el de los avisos" vuelve a uno solo y
"Cambiar" abre el formulario con los dominios verificados. Sin errores de
JavaScript.

**Rollback:** fila AK de la tabla. La columna `remitente` queda en la base sin
uso.

### AL. Los envíos en masa salen con ritmo

**De dónde salió.** Lo que más castiga la reputación de un dominio no es el
volumen sino el salto. En octubre hubo días de 23 correos y uno de 981: el 24,
952 recordatorios salieron en 28 minutos, entre las 20 y las 20:30. Para un
proveedor de correo eso es lo que hace alguien con una lista comprada. Las tandas de 25
con un segundo y medio de pausa que puse en septiembre separaban los pedidos
a Resend, pero los correos igual llegaban todos en el mismo rato. Y la
pantalla tenía que quedar abierta hasta el final.

**Qué cambió.** Un envío en masa ya no sale de golpe. Cada correo se programa
en Resend con su hora y Resend lo entrega a esa hora, aunque nadie tenga el
panel abierto:

- **Espaciados.** De a 100 por hora por defecto, uno cada 36 segundos. En
  Dominios y entrega se elige 50, 100, 150, 300 o sin ritmo.
- **De día.** Entre las 8 y las 21 de Argentina. Lo que no entra hoy sale
  mañana desde las 8. Un correo que llega a las 3 de la mañana queda debajo de
  los que llegan después, y un correo que se abre ayuda a la reputación.
- **En fila.** Un envío nuevo va detrás del que ya está en cola, no encima.
- **Con calentamiento para un dominio nuevo.** Si los masivos salen de un
  dominio que se usa por primera vez, los primeros siete días siguen la tabla
  de Resend: 150 el primer día, 250 el segundo, hasta 2.000 el séptimo, y como
  mucho 50 por hora al principio. La pantalla dice en qué día está. El dominio
  de siempre no se calienta: tiene historial desde julio.

Lo que pide una familia (el link para entrar, un comprobante) no pasa nunca
por la cola: sale en el momento. Un correo a una sola familia, aunque sea una
invitación o un recordatorio, también.

**Dónde se ve.**

- **Antes de mandar**, el modal de envío por colegio dice a qué ritmo salen y
  a qué hora sale el último. Es la misma cuenta que después reparte las horas,
  así que lo que promete es lo que pasa.
- **Al terminar**, dice "en cola" y a qué hora sale el último, no "enviados".
  Lo mismo los botones del curso ("Invitar a todos", "Recordar pendientes") y
  la carga en bloque con invitación.
- **En la bandeja**, una tira "En cola" con cuántos esperan y hasta cuándo, y
  cada fila programada dice "Sale" con su hora.

**Lo que se puede deshacer.**

- **Cancelar los pendientes**, desde la tira de la bandeja, con una
  confirmación. Cancela en Resend de a 25, empezando por los más lejanos, y
  no toca los que están a menos de medio minuto de salir.
- **El pago cancela su recordatorio.** Es el costo de mandar con ritmo: un
  recordatorio programado para la tarde le llegaría a la familia que pagó al
  mediodía, diciéndole que debe lo que ya pagó. Cuando entra un pago, por
  transferencia o marcado a mano, se cancelan los recordatorios en cola de
  ese alumno. Si cancelar falla, el pago se registra igual.

**Las decisiones adentro.**

- La cola vive en Resend y no en Halley. Programar hasta 30 días está en todos
  los planes, y así no hace falta agregar un proceso que corra solo en el
  servidor. Si la cola pasara los 30 días, el correo no sale y lo dice.
- El reparto de horas es una función pura (`siguientesTurnos`), separada de la
  base. La usa el envío para darle su hora a cada correo y el modal para
  estimar. Si fueran dos cuentas distintas, tarde o temprano dirían cosas
  distintas.
- Un turno a menos de un minuto sale directo, sin hora: programarlo no
  espacia nada.
- Para los primeros tres días del calentamiento Resend da sólo el tope
  diario. Uso 50 por hora, el del cuarto día, porque un tope diario solo no
  impide mandar los 150 en diez minutos.
- Sin ritmo, todo sale como antes, con la pausa entre tandas. Elegir "sin
  ritmo" muestra un aviso en rojo, en la pantalla y en el modal.

**Cómo está hecho.** Dos columnas nuevas en `Notificacion`: `programadaPara`,
con índice, y `canceladaEl`. El ritmo se guarda en los ajustes del correo. La
lógica está en `src/server/ritmo.ts`; `entregar` pide el turno sólo para los
correos marcados en masa y con el destinatario ya aprobado, para que uno que
no va a salir no ocupe una hora.

**Verificado.** La función de los turnos, con horas fijas: a las 10 el
primero sale ya y los siguientes cada 36 segundos; a las 20:30 entran 50
antes de las 21 y el 51 pasa a las 8 del día siguiente; a las 2 de la mañana
espera a las 8; detrás de una cola, 36 segundos después del último; sin
ritmo, todos ahora; con un dominio nuevo, 50 por hora y 150 el primer día, 250
el segundo desde las 8, 75 por hora el quinto día y el ritmo normal desde el
octavo. Contra la app local con un Resend falso: invitar a un curso de 30
reparte 30 horas separadas 36 segundos y dentro del horario, Resend recibe
cada una con su hora y la que se estimó antes es la que quedó; los
recordatorios van detrás; marcar paga una cuota cancela en Resend el
recordatorio en cola de ese alumno y no su invitación. En el navegador: la
bandeja muestra la cola, las horas y "Cancelado"; el modal del colegio dice el
ritmo y la hora del último, y al terminar dice "en cola"; "Cancelar los
pendientes" pide confirmar, cancela todo y la tira desaparece; con un
subdominio nuevo para los masivos, la pantalla muestra el día 1 de
calentamiento y 200 correos no entran en el día; sin ritmo salen todos sin
hora. Sin errores de JavaScript.

**Rollback:** fila AL de la tabla. Las dos columnas quedan en la base sin uso.
Lo que ya esté programado en Resend sale igual a su hora: revertir no lo
cancela.

### AJ, ajustado. La salud no promete un botón que no está

**Qué pasaba.** Probando con una clave de Resend de sólo envío, que puede ser
la que tiene hoy el servidor, la salud del correo decía "Conectalos abajo, es
un botón", y abajo no había botón: con esa clave el webhook no se puede crear
desde el panel.

**Qué cambió.** Con una clave de sólo envío, el consejo dice que desde acá no
se puede y remite a la explicación de cómo hacerlo a mano, que ya estaba en la
sección Avisos de entrega.

**Verificado** con la app local y una clave de sólo envío: la pantalla
reconoce la clave, explica cómo pedir una completa, no ofrece cambiar
remitentes ni conectar los avisos, la salud sigue revisando DKIM desde el DNS,
y mandar correos sigue funcionando.

**Rollback:** fila "AJ, ajustado" de la tabla.

## Cuarta tanda: el bot de WhatsApp da altas

Fran quiere que Hariaz, el bot de WhatsApp, dé de alta al egresado cuando una
familia pide sumarse: nombre del alumno, correo de la familia, colegio y
división. Que confirme recién cuando el panel diga que salió bien, y que no
duplique al que ya está cargado. Hasta acá el alta existía sólo detrás de la
sesión del panel.

### AM. Una API para que el bot dé de alta alumnos

**Qué hay.** Dos pedidos con una clave:

- `GET /api/v1/cursos`: los cursos donde se puede dar de alta, con colegio,
  curso y una etiqueta para mostrarle a la familia.
- `POST /api/v1/alumnos`: el alta. Crea al alumno con su CVU y le manda la
  invitación por correo, lo mismo que Agregar alumno.

La clave se genera en Ajustes, en un bloque nuevo, Conexión para bots. Se
muestra una sola vez; en la base queda sólo su huella SHA-256. Hay una a la
vez: generar otra corta la anterior en el momento, y Revocar cierra la API. El
bloque dice cómo termina la clave y cuándo se usó por última vez.

**Colegio y división no se buscan por texto.** Los datos de producción no dan
para eso: en Monserrat y Manuel Belgrano cada división es un curso aparte
("6TO F", "EA3"), en Jesús María es la orientación ("ARTE 2027"), y en el
resto todo el colegio es un solo curso con el nombre escrito de cualquier
manera ("CRISTO REY", "Mercedarias 2027"). Adivinar "Monse, la F" del lado del
panel daría altas en el curso equivocado. El bot pide la lista, encuentra el
curso, lo confirma con la familia y manda el id. Salen los mismos cursos en los
que una familia se puede registrar sola: egresados, con el registro abierto y
con cuenta que cobra.

**No duplica, y frena lo dudoso.** Del otro lado no hay una persona mirando la
lista del curso, así que el alta es más estricta que la del panel:

- El mismo nombre, en cualquier orden, con o sin acentos y mayúsculas, no crea
  otro: contesta `ya_estaba`. Usa la misma comparación que el aviso de
  repetidos del panel (`src/lib/nombres.ts`). Si el alumno estaba cargado sin
  email y sin nadie registrado (la lista del colegio), el email que trae el bot
  se guarda y sale la invitación. Si ya tenía otro email o responsables, no se
  toca nada y se devuelve el link para sumarse como otro responsable.
- Un nombre parecido sin ser igual ("Juan Pérez" contra "Pérez Juan Ignacio")
  frena con `409` y los candidatos. El bot pregunta y vuelve con el nombre
  exacto o con `forzar`.
- El email se revisa antes de crear nada: dominio que no recibe, dirección que
  ya rebotó o que parece mal escrita ("gmail.com.ar", "gmaim.com") frenan con
  `422` y la sugerencia. Es la misma revisión de AH y de la salud del correo:
  una familia que escribe por WhatsApp tipea rápido, y cada rebote resta
  reputación.
- Reintentar es seguro: el mismo pedido dos veces contesta `ya_estaba` sin
  mandar otro correo. Tres pedidos iguales al mismo tiempo terminan en un solo
  alumno, porque las altas de un mismo curso pasan de a una.

**La mora de lo ya vencido se perdona.** En el panel el admin elige, cuota por
cuota, a cuáles no cobrarles mora cuando alguien se suma tarde. El bot no
tiene a quién preguntarle, y el recargo corrió cuando el alumno no existía en
el sistema. Se perdona la de todas las cuotas vencidas al momento del alta, y
la respuesta dice cuáles. Si Halley quiere cobrarla, se vuelve a activar desde
la ficha del alumno.

**Frenos.** Las claves malas cuentan para el mismo freno por IP que el login
del panel. Las altas nuevas tienen un tope de 60 por hora: un bot que entra en
un bucle crearía CVUs y mandaría invitaciones sin parar. Lo que ya estaba
cargado no cuenta para el tope.

**Cómo está hecho.** La clave vive en `src/server/clave-api.ts`, en la tabla
de ajustes con claves propias que no viajan con el formulario general. El alta
está en `src/server/alta-api.ts` y reusa `crearAlumno`, `perdonarMora` e
`invitarFamilia`, las mismas del botón. Las rutas son
`src/app/api/v1/cursos/route.ts` y `src/app/api/v1/alumnos/route.ts`. Cada
respuesta trae `mensaje` en castellano, para que el bot lo pueda leer sin
traducir códigos. No hay cambios en la base.

**Verificado** contra un build de producción local, con una base de pruebas
propia, Talo simulado y un Resend falso, en 62 comprobaciones: la clave
(huella en la base, reemplazo, revocar), el catálogo (sin cursos cerrados, de
prueba ni particulares), el alta con su invitación y su mora perdonada, cada
caso de repetido, cada email que frena, tres pedidos simultáneos, el tope de 60
por hora y el bloque de Ajustes en escritorio y en celular.

**Hay que hacer una cosa.** Generar la clave en Ajustes después del deploy y
pasársela a Fran por un canal privado, junto con `docs/api.md`.

**Rollback:** fila AM de la tabla.

## Quinta tanda: que las familias sigan a Halley en Instagram

Valentin pidió una sección de Instagram en los mails de agradecimiento, para
que las familias sigan la cuenta, con posts que el admin pueda manejar o, mejor,
que lleguen solos.

### AN. Instagram en los mails

**Qué hay.** El mail de plan terminado ("Terminaste de pagar", el único que da
las gracias) termina con una sección nueva antes del pie: el rótulo "Seguinos en
Instagram", una línea, los últimos tres posts de la cuenta en cuadrado, cada uno
con link a su post, y un botón "Seguir a @halley.audiovisual". El texto plano
del mail suma una línea con el link.

Se maneja en Bandeja > Textos de los mails, en un bloque nuevo abajo de todo:

- En qué mails sale: plan terminado (de fábrica), pago acreditado y pedido de
  valoración.
- Cuántos posts: tres en una fila o seis en dos.
- La cuenta: conectar con el token, actualizar, desconectar.
- Los posts: los últimos doce, con cuáles salen en el mail y un botón para
  ocultar cada uno.

**Los posts llegan solos.** Con la API de Instagram con inicio de sesión de
Instagram, que no pide página de Facebook. La conexión es un token de 60 días
que se genera en el panel de Meta y se pega en el de Halley; desde ahí se
renueva solo cada semana. No hay un flujo de OAuth propio: para una sola cuenta,
la de Halley, el botón Generar token de Meta alcanza, y es una ruta pública
menos.

**Las fotos se copian.** Las URLs de las fotos que da Instagram están firmadas
y vencen en horas, y un mail se abre días después. Cada foto se baja una vez y
queda en S3 con una dirección propia y fija, `/api/instagram/<id>`, que es lo
que llevan los mails. No se borran: un mail de hace meses sigue mostrando sus
fotos aunque esos posts ya no estén entre los últimos. Un video entra con su
miniatura; uno sin miniatura (Instagram la saca si tiene música con derechos)
se saltea.

**No demora ni frena un mail.** El de plan terminado sale del webhook de pagos.
La sección se arma con lo que ya está guardado; si tiene más de doce horas, se
pide una actualización por detrás, sin esperarla. Si Instagram falla o el token
venció, el mail sale con los posts de antes y el panel muestra el error. Sin
conectar, la sección sale igual con el botón, que es lo que más importa.

**En el mail.** Las fotos se recortan en cuadrado con un div de alto fijo y
`overflow` oculto, no con `object-fit`, que Gmail no entiende y estiraría una
foto vertical. Donde tampoco anda el recorte (Outlook de escritorio) la foto
sale entera, más alta, sin deformarse.

**Cómo está hecho.** Todo en `src/server/instagram.ts`: el token, los posts y
las preferencias van en la tabla de ajustes, sin cambios en la base. La foto la
sirve `src/app/api/instagram/[id]/route.ts`, que sólo acepta ids de dígitos y
no consulta la base. La sección del mail es `seccionInstagramHtml` en
`email-plantilla.ts`. S3 suma `subirObjeto`, para lo que sube el servidor y no
el navegador. Dos variables nuevas, `AWS_S3_ENDPOINT` e `INSTAGRAM_API_URL`,
sirven sólo para probar contra servidores falsos; en producción van vacías.

**Verificado** contra un build de producción local con la base de pruebas, y
falsos de Resend, de la API de Instagram y de S3, en 46 comprobaciones: la
sección sin conectar, un token malo, la conexión, las fotos copiadas con caché
larga, la ruta de las fotos contra ids raros, el orden y los links en el mail,
ocultar, elegir mails y cantidad, la renovación del token a la semana, Instagram
caído, la actualización por detrás, la muestra desde la bandeja, el panel en
escritorio y en celular, y desconectar.

**Hay que hacer una cosa.** Para que salgan los posts: crear la app en Meta,
generar el token y pegarlo en el bloque nuevo. Sin eso la sección sale igual,
con el botón.

**Rollback:** fila AN de la tabla.

### AN, ajustado. Las fotos se suben a mano

**Por qué.** Valentin lo pidió así: traer los posts con la API de Meta pide
crear una app en Meta, una cuenta profesional y un token que vence, y es mucho
trabajo para algo que se resuelve subiendo un par de fotos. AN no llegó a
producción, así que nadie llegó a conectar nada.

**Qué cambió.** El bloque de Textos de los mails queda en tres partes: en qué
mails sale (igual que antes), las fotos (hasta tres, se suben y se quitan) y el
botón, que sigue llevando al Instagram de Ajustes. Cada foto del mail lleva al
perfil, como el botón. Se fueron el token, la conexión, la renovación, la
actualización por detrás, ocultar posts y elegir cantidad.

**Las fotos.** JPG o PNG de hasta 3 MB, porque son los formatos que muestra
cualquier cliente de correo (una foto de iPhone en HEIC sale rota en Outlook).
Suben directo a S3 con una URL firmada, el mismo camino que el sonido propio
de Ajustes, así que la CSP y el CORS del bucket ya estaban. Antes de anotar una
foto se mira que el archivo esté en S3: una subida cortada no deja un cuadro
roto en los mails. Quitar una foto no la borra, porque la usan los mails que
ya salieron.

**Cómo está hecho.** `src/server/instagram.ts` quedó en las fotos y los
mails elegidos, en la tabla de ajustes. La ruta `/api/instagram/[id]` ahora
acepta UUID y sigue sin consultar la base. Se fueron `INSTAGRAM_API_URL` y
`subirObjeto`; `AWS_S3_ENDPOINT` queda para probar contra un S3 falso.

**Verificado** contra un build de producción local con la base de pruebas y
falsos de Resend y de S3, en 32 comprobaciones: la sección sin fotos, subir,
una foto firmada pero no subida, un WebP, el tope de tres, la ruta contra ids
raros, el orden y los links en el mail, quitar (y que la quitada siga
sirviendo), en qué mails sale, la muestra desde la bandeja, y en el navegador
subir de verdad con el selector de archivos y quitar, en escritorio y celular.

**Hay que hacer una cosa.** Subir dos o tres fotos en el bloque nuevo.

**Rollback:** fila "AN, ajustado" de la tabla.

## Sexta tanda: entender qué pasa con los mails

### AO. Por qué no le llegó un mail a una familia

**De dónde salió.** La pregunta llega así: "a la mamá de Fulano no le llegó".
La respuesta estaba repartida y el panel no la juntaba: lo que anotó Halley al
mandar, lo que cuentan los avisos de entrega (todavía sin conectar) y lo que
sabe Resend de cada mail. Al medir los últimos 3.000 envíos apareció además que
22 familias no reciben nada porque tienen la casilla llena o Microsoft las
rechaza, y nadie se enteraba.

**Qué hay.**

- **Buscador en la Bandeja**, por email o por parte del asunto. Antes se veían
  los últimos 50 y el mail de esa familia casi nunca estaba.
- **"¿Llegó? Ver qué pasó con este mail"** en cada mail de la Bandeja. Abre un
  modal con la respuesta en una frase (llegó, no llegó, todavía no se sabe),
  la explicación, qué hacer, los datos del envío y lo que contestó el servidor
  de la familia. Si la dirección está bloqueada, se desbloquea desde ahí.
- **Desde la ficha del alumno**, en Avisos por email, un link por cada email
  de la familia que abre la Bandeja con ese email buscado.

**Las razones.** Cada caso dice qué pasó y qué hacer, en palabras de quien
atiende a la familia: la casilla llena (existe, no se bloquea: que libere
espacio o pase otro mail), la dirección que no existe, el rechazo temporal de
Hotmail y Outlook, la lista de bloqueo de Resend, la familia que lo marcó como
spam, un envío demorado, el dominio que no existe y Halley frenó, el rechazo de
Resend al mandar, lo programado y lo cancelado. Cuando llegó, dice que llegó al
servidor de la familia, no necesariamente a su bandeja de entrada, y le
sugiere buscarlo en Spam y en Promociones. "Volver a mandarlo" sólo aparece
donde se puede: invitación, recordatorio y pedido de valoración; un
comprobante no tiene botón y el link para entrar lo pide la familia.

**Funciona sin los avisos de entrega.** Cada vez que se abre, le pregunta a
Resend el estado de ese mail y el tipo de rebote. Con los avisos conectados la
bandeja ya lo sabe, y el modal igual consulta lo más fresco.

**Cómo está hecho.** La traducción es una función pura,
`razonDeEntrega` en `src/server/diagnostico-mail.ts`, sin base ni red; la
consulta a Resend y a la base está al lado, en `diagnosticarNotificacion`. El
procedimiento es `notificacion.diagnostico`, y `notificacion.listar` suma
`buscar`. El modal es `por-que-no-llego.tsx`. Los nombres de los tipos de
mail y de los estados de Resend pasan a `src/app/_datos/correo.ts`, para que
la bandeja y el modal digan lo mismo.

**Verificado** contra un build de producción local con la base de pruebas y un
Resend falso que contesta el estado de cada mail, en 24 comprobaciones: cada
razón (entregado, casilla llena, inexistente, Microsoft, bloqueo de Resend,
spam, demorado, bloqueada, comprobante, dominio inexistente, rechazo al
mandar), un id que no existe, el buscador, y en el navegador la bandeja que
abre con la búsqueda puesta, el modal con su razón y qué hacer, desbloquear
desde el modal y el link desde la ficha del alumno, en escritorio y celular.

**Rollback:** fila AO de la tabla.

### AP. Instagram en los mails: fotos de la vitrina y el usuario correcto

**Qué pidió Valentin.** Que el link sea el de la cuenta de verdad,
halley_audiovisual (el de fábrica decía halley.audiovisual, con punto, y
llevaba a otra cuenta), y que las fotos se reusen de las que ya hay.

**Qué cambió.**

- El link de fábrica de Instagram pasa a instagram.com/halley_audiovisual, en
  Ajustes y en la web. Si en Ajustes hay uno guardado, manda ése.
- En el bloque de Textos de los mails, el cuadro para sumar foto ofrece
  **De la vitrina** además de **Subir una**. El selector abre en Egresados y
  tiene las otras categorías; las que ya están en el mail se ven marcadas.
- Mientras nadie elija, la sección lleva las tres primeras fotos de Egresados
  de la vitrina, así sale con fotos desde el primer día. Quitar o sumar una
  deja elegidas las que quedan, y desde ahí manda lo que eligió el admin.

**De la vitrina y no de las galerías.** Las galerías son el material de cada
familia, con fotos de chicos, entregado a ellas solas: no pueden ir en un mail
a todas. La vitrina es lo que ya está publicado en la web.

**Formatos.** De la vitrina entran JPG, PNG y WebP, en su versión chica
(`/api/contenido/<id>?m=1`). WebP lo muestran Gmail, Hotmail en la web y
Apple Mail, que son casi todas las familias; AVIF no, y queda afuera, igual
que los videos.

**Verificado** en la misma corrida que AO, en 14 comprobaciones: el link de
fábrica, las tres de Egresados por defecto, la vitrina sin AVIF ni videos ni
la portada, el mail con las fotos chicas y el botón a @halley_audiovisual,
quitar una de fábrica, elegir de otra categoría, el tope de tres, una foto
que ya no está, y en el navegador el aviso de las de fábrica y el selector.

**Hay que hacer una cosa.** Si en Ajustes hay guardado el link viejo, con
punto, cambiarlo a https://instagram.com/halley_audiovisual.

**Rollback:** fila AP de la tabla.

### AM, ajustado. La guía de la API dice la forma exacta de cada respuesta

**De dónde salió.** El equipo de Hariaz leyó la guía y no pudo programar dos
cosas: en la tabla del 200, "invitacion" aparecía con dos valores separados
por coma y no decía cómo se llamaba el segundo campo; y no estaba escrita la
forma de `candidatos`, `sugerencia` y `campos`.

**Qué cambió.** `docs/api.md` trae las cuatro salidas del 200 completas,
sacadas de respuestas reales: `invitacion` es un objeto con `estado` y,
cuando el estado es `no_corresponde`, `motivo`. Suma la regla en una línea
(se confirma si `estado` es `enviada` o `motivo` es `ya_tenia_este_email`;
si no, se manda el link), una tabla con la forma de los tres campos extra de
los errores y un ejemplo real de cada uno. Los dos mensajes que suponían el
género del alumno ("quedó dado de alta", "ya estaba cargado") pasan a neutro.
Ningún campo cambió de nombre ni de forma.

**Rollback:** fila "AM, ajustado" de la tabla.

### AQ. Escribirle a un colegio desde la Bandeja

**Qué pidió Valentin.** Mandar mensajes propios a los grupos, con la
plantilla de siempre y el texto que escriba el admin, viendo cómo queda
mientras lo escribe, y eligiendo a quién: un botón por colegio y, adentro,
los cursos de ese colegio.

**Qué hay.** En la Bandeja, un bloque **Escribirle a un colegio** con un botón
por colegio, que dice cuántos cursos y alumnos tiene. Cada botón abre un modal
con tres partes:

- **Enviar a.** Los cursos de ese colegio, todos tildados de entrada. Si un
  curso tiene carpetas, se eligen cuáles, más "Sin carpeta" para los alumnos
  que no están en ninguna.
- **El mensaje.** Asunto, título (si va vacío, el asunto), el texto (una línea
  en blanco separa párrafos; un salto simple se respeta) y, si se quiere, el
  botón «Ver mi plan de pagos» con el link de cada familia. `{alumno}` y
  `{curso}` se cambian por los de cada familia.
- **La vista previa.** El mail tal cual llega, armado en el navegador con la
  misma función que lo manda, y actualizado con cada tecla. Usa una familia
  real del alcance para las variables. En el celular el mail se achica
  entero, como hacen los clientes de correo.

Abajo dice a cuántas familias y direcciones les llega, quiénes quedan afuera
y por qué (sin email, dirección rebotada o mal escrita, marcaron spam) y, con
el ritmo de hoy, cuándo sale el último. Enviar pide un segundo clic con la
cantidad de direcciones.

**Qué es un colegio acá.** El colegio cargado en Grupos o, para los cursos que
no están en ninguno, el nombre de colegio que figura en el curso. Así cada
colegio tiene su botón aunque nadie lo haya agrupado. Sólo cursos de
egresados: un particular es una familia sola.

**Cómo sale.** Con el ritmo de los envíos en masa, nunca de golpe, y de a
tandas de 25 con el avance a la vista. A quien marcó un correo como spam no le
llega. Dos hermanos con la misma casilla reciben uno solo, salvo que el
mensaje los nombre con `{alumno}`. Cada dirección se vuelve a controlar al
mandar: tiene que seguir siendo de esa familia.

**De paso.** "Probar plantillas" ofrecía todos los tipos de mail, pero sólo
siete tienen muestra: elegir el pedido de valoración o el pago incompleto
daba error al mandar. Ahora ofrece sólo esos siete, con la misma lista que usa
el servidor.

**Cómo está hecho.** El tipo nuevo de notificación es `MENSAJE`, con los
masivos. El mail lo arma `armarMensaje` en `src/lib/mensaje.ts`, que usan el
servidor y la vista previa. El alcance y las tandas están en
`src/server/mensajes.ts`, con el router `mensaje`; la pantalla es
`mensaje-colegio.tsx`. La lista de muestras pasa a `src/app/_datos/correo.ts`.

**Verificado** contra un build de producción local con la base de pruebas y
el Resend falso, en 34 comprobaciones: la lista de colegios (cursos, carpetas,
cursos sin colegio, particulares afuera), el alcance por curso y por carpeta,
los descartes, el envío con el ritmo, las variables, el salto de línea, el
botón, los hermanos con y sin `{alumno}`, una dirección ajena y un asunto
vacío; y en el navegador el botón por colegio, la vista previa que cambia al
escribir, sacar un curso, la confirmación, el aviso de que quedó en cola y el
desplegable de Probar plantillas, en escritorio y celular.

**Hay que hacer una cosa antes del deploy.** `npx prisma db push` contra
producción: agrega el valor `MENSAJE` a los tipos de notificación. Sin eso,
mandar un mensaje falla; lo demás sigue andando.

**Rollback:** fila AQ de la tabla. Revertir no saca el valor `MENSAJE` de la
base, que queda sin uso.

### AR. Un banner o un flyer en el mensaje a un colegio

**Qué pidió Valentin.** Que el mensaje pueda llevar una imagen: como banner,
como flyer dentro de la plantilla o como flyer solo.

**Qué hay.** En el modal, antes del título, **Imagen (opcional)**: se sube un
JPG, PNG o GIF de hasta 5 MB y se elige dónde va.

- **Arriba, como banner.** A lo ancho, entre la cabecera de Halley y el título.
- **En la plantilla, debajo del texto.** El flyer en el cuerpo, antes del
  botón.
- **Sola, como flyer.** El mail es la imagen y el pie de Halley, sin cabecera,
  título ni saludo. El texto pasa a opcional y sólo va en la versión en texto.

En las tres se puede poner un link al tocar la imagen. La vista previa cambia
con cada opción.

**El flyer solo avisa.** Un mail que es sólo una imagen es el que más va a
parar a spam o a Promociones, porque los filtros no pueden leerlo. La pantalla
lo dice en rojo y sugiere la opción con texto. Igual lleva el pie de Halley y
una versión en texto con el asunto y el link de la imagen, que es lo poco que
ayuda.

**Cómo está hecho.** La imagen sube directo a S3 con una URL firmada (`mails/
<id>`) y se confirma que llegó antes de usarla; la sirve
`/api/mail/imagen/[id]`, que sólo acepta UUID y no consulta la base. Al mandar,
cada tanda vuelve a mirar que la imagen exista: si no, no sale ningún mail con
un cuadro roto. La plantilla suma `banner` y `flyer`, y `flyerEmail` arma el
flyer solo con el mismo pie, que pasó a una función.

**Verificado** contra un build de producción local con la base de pruebas y
los falsos de Resend y S3, en 25 comprobaciones: subir y confirmar, un WebP,
la ruta contra ids raros, cada posición en el mail que sale (dónde cae, el
ancho, el link), la versión en texto, el flyer solo sin mensaje, un mensaje
vacío en la plantilla, un link sin http, una imagen que no está subida, y en el
navegador subir desde el modal y la vista previa de las tres formas.

**Rollback:** fila AR de la tabla. Las imágenes subidas quedan en S3.
