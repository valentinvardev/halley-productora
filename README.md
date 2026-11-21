# Halley — cobros, galerías y vitrina

Sistema de **Halley Audiovisual** (Córdoba), hecho por SurCodia: cobra planes de
cuotas a familias de egresados y a clientes particulares, entrega el material por
galerías privadas y publica la vitrina de la productora.

La especificación del producto está en
[`docs/Halley_Especificacion.md`](docs/Halley_Especificacion.md) y el sistema
visual en [`docs/halley-design-system.html`](docs/halley-design-system.html).

---

## Qué incluye

### Cobros

- **Grupos de egresados** — plan de N cuotas mensuales, carga de alumnos (uno por
  uno o pegando una lista), estado de cada plan con las marcas del sistema de
  diseño, invitaciones y recordatorios.
- **Clientes particulares** (bodas, 15) — un cliente único con su propio plan, con
  las cuotas cargadas de a una: una seña y un saldo no son iguales ni mensuales.
- **Dos proveedores**: Talo (transferencia a un CVU por alumno) y Mercado Pago
  (Checkout Pro). Cada grupo se rutea a la cuenta que cobra.
- **Cuentas de pago** — cada socio tiene la suya; el dinero de cada evento cae
  donde corresponde. La de Mercado Pago se vincula con un botón (OAuth).
- **Imputación derivada** — el estado de cada cuota no se guarda: se calcula
  repartiendo lo pagado, de la cuota más vieja a la más nueva, con la mora.
  Lo único que sí se recuerda es lo saldado: cada pago anota qué parte fue mora
  (`Pago.recargo`) y cada cuota fija su mora el día que se cubre su capital
  (`CuotaAlumno.recargoFijado`). Sin eso, una cuota pagada volvía a acumular
  mora con el tiempo y al mover la fecha; con eso, lo pagado queda pagado.
- **Mora perdonable por cuota** desde la ficha del alumno, con el recargo de
  hoy y el que viene a la vista. Vale antes de que la mora empiece a correr,
  que es el caso: la familia avisa que paga tarde y Halley acuerda no cobrarle
  el recargo. No registra ningún pago y se puede volver atrás.
- **Buscador en la tabla del curso**: filtra mientras se escribe, sin acentos,
  por nombre, emails (contacto y responsables) y alias de pago. Es de pantalla:
  la lista ya está cargada y se refresca sola.

### Acceso de la familia

- **Registro** desde el link del grupo (`/g/[slug]`) eligiendo al hijo de una
  lista, y login sólo con email: le llega un link de un solo uso y entra.
- **Dashboard** (`/mi`) — el pago de principio a fin, el plan cuota por cuota, los
  datos para transferir y la galería.
- **Link sin login** (`/p/[token]`) — para quien no se quiera registrar; es el que
  ya salió por mail.
- **Entrar sin link** (excepción por familia): desde la ficha del alumno, el admin
  puede habilitar un email para que escribirlo en `/entrar` alcance, sin correo.
  Es para la familia que no logra abrir el link. Se ve en la tabla del curso y en
  Ajustes, cuenta cada entrada y se quita desde ahí.
- **Entrar sin link para todo un curso** (excepción por curso): un interruptor
  en la página del curso hace que sus familias se registren y entren con sólo el
  email. Encenderlo pide confirmar y dice el costo; apagarlo cierra las sesiones
  que entraron así. Se ve en el curso, en la lista de grupos y en Ajustes.

### Galerías

Dos tipos, mismo visor:

- **De entrega** — cuelgan de un grupo y se liberan al saldar el plan. Es el
  material que se entrega una vez paga la cuota.
- **Nativas** — sueltas, con su propio link para compartir, contraseña opcional y
  vencimiento. No dependen de ningún cobro.

En los dos casos las fotos se sirven firmadas y con permiso chequeado en el
servidor, y la descarga en iPhone abre el menú de guardar en la galería.

### Vitrina

- **Contenidos** por categoría (egresados, bodas, quince, marcas) que el admin
  sube a S3 y la landing muestra, con portadas rotativas y hero configurable.
  La galería pública de cada servicio es un mosaico tipo VSCO que respeta la
  proporción de cada foto, con un corazón con contador en cada una.
- **Videos por servicio** — cada categoría tiene los suyos, subidos como archivo
  o pegados como link de YouTube no listado, con título y descripción. Salen en
  `/servicios/[slug]/videos` y en un visor propio a pantalla completa; el botón
  "Ver videos" aparece sólo cuando hay alguno cargado.
- **Pedido de presupuesto** — el visitante marca las fotos que le gustan con un
  corazón y el mensaje sale por WhatsApp al número que se configura en Ajustes.
- **Simulador de presupuesto** (`/presupuesto`) — paso a paso, con el precio en
  vivo: paquetes prearmados que Halley arma desde el panel con los ítems del
  catálogo, o armado a mano momento por momento; contacto, fecha (o sin fecha)
  y plan de cuotas según cuánto falta. Queda guardado con un código para
  retomarlo, y un borrador local avisa si se abandona a medias.
- **Textos editables** — la landing y las páginas de servicio se editan
  tocando el texto, con `?editar=1` y la sesión del panel; `/admin/textos`
  lista los bloques y lleva a cada página.
- **Valoraciones** — después del servicio sale un link mágico por mail
  (`/valorar/[token]`), y lo que llega se modera desde el panel antes de salir
  en la portada.
- **Aviso de cobro en el panel** — cuando entra un pago suena y aparece un
  cartel en cualquier pantalla del panel, con un sonido del set o uno propio.

---

## Mapa de rutas

| Ruta | Quién entra | Qué es |
|---|---|---|
| `/` | público | Landing con la vitrina |
| `/servicios/[slug]` | público | Egresados, bodas, quince, marcas |
| `/servicios/[slug]/videos` | público | Los videos del servicio, con su visor |
| `/presupuesto` · `/presupuesto/[evento]` | público | Simulador de presupuesto |
| `/presupuesto/codigo/[codigo]` | público | Retomar un presupuesto guardado |
| `/valorar/[token]` | link por mail | Dejar una valoración |
| `/g/[slug]` | público | Registro de la familia en un grupo |
| `/entrar` · `/registro` | público | Login de la familia |
| `/acceso/[token]` | público | Canje del link de acceso |
| `/p/[token]` | link personal | Pago y galería sin login |
| `/mi` | sesión de familia | Dashboard |
| `/mi/pagar/[alumnoId]` | sesión de familia | Pantalla de cobro |
| `/galeria/[token]` | link (+ contraseña) | Galería nativa |
| `/admin` | clave del panel | Grupos y particulares |
| `/admin/grupos/[id]` | clave del panel | Detalle, alumnos, galerías, cuenta que cobra |
| `/admin/galerias` | clave del panel | Galerías para compartir |
| `/admin/contenidos` | clave del panel | Vitrina, con los videos de cada categoría |
| `/admin/contenidos/[categoria]` | clave del panel | La galería de una categoría, para ordenar y titular |
| `/admin/presupuestos` | clave del panel | Presupuestos emitidos |
| `/admin/presupuestos/flujo` · `/paquetes` | clave del panel | Catálogo del simulador y paquetes prearmados |
| `/admin/transacciones` | clave del panel | Movimientos de cobro |
| `/admin/textos` | clave del panel | Textos de la landing y de los servicios |
| `/admin/valoraciones` | clave del panel | Moderar valoraciones |
| `/admin/cuentas` | clave del panel | Cuentas de pago |
| `/admin/notificaciones` | clave del panel | Bandeja de emails, con la cola de los envíos en masa |
| `/admin/notificaciones/correo` | clave del panel | Dominios y entrega: salud del correo, dominios de Resend, remitentes, ritmo |
| `/admin/notificaciones/textos` | clave del panel | Textos de los mails y la sección de Instagram |
| `/admin/ajustes` | clave del panel | WhatsApp, Instagram, contacto, email de avisos, sonido al cobrar, clave de la API para bots |
| `/api/webhooks/talo` | Talo | Aviso de transferencia |
| `/api/webhooks/mercadopago` | Mercado Pago | Aviso de pago (firma verificada) |
| `/api/webhooks/resend` | Resend | Entregas, rebotes y quejas (firma verificada) |
| `/api/v1/cursos` | clave de la API | Los cursos en los que un bot puede dar de alta |
| `/api/v1/alumnos` | clave de la API | Alta de un alumno con su invitación, sin duplicar ([docs/api.md](docs/api.md)) |
| `/api/instagram/[id]` | público | Sirve la foto de un post de Instagram copiada a S3, la que llevan los mails |
| `/api/oauth/mercadopago` | Mercado Pago | Vuelta de la vinculación |
| `/api/galeria/[fotoId]` | con permiso | Sirve una foto privada, firmada |
| `/api/contenido/[id]` | público | Sirve una pieza de la vitrina (o la miniatura de YouTube) |
| `/api/aviso/[fotoId]` | familia del grupo | Sirve la foto de un aviso |
| `/api/valoracion/[id]` | público si está publicada | Sirve la foto de una valoración |
| `/api/sonido` | panel | Sirve el sonido propio del aviso de cobro |

---

## Decisiones

| Tema | Cómo está resuelto |
|---|---|
| **Estado de las cuotas** | No se persiste: se deriva repartiendo lo pagado sobre el plan, de la más vieja a la más nueva. Así un pago parcial, uno de más o dos cuotas juntas se acomodan solos, y el panel no puede terminar diciendo algo distinto de lo que dicen los pagos. |
| **Mora** | Toda cuota vence el 20. El recargo corre por mes entero cumplido: 3% al primer mes, compuesto después y sin tope. Sale derivado como todo lo demás (`recargoPorMora` en [`dominio.ts`](src/server/dominio.ts)); lo saldado queda fijado al pagar. Se perdona por cuota (`CuotaAlumno.sinMora`): al dar de alta, al marcar pagas sin cobrarla, o desde la ficha del alumno con un interruptor. |
| **Particulares** | Un particular es un grupo de uno: mismo modelo (`Grupo` con `tipo=PARTICULAR` y un solo `Alumno`), así reutiliza la imputación, los pagos, las galerías, el panel de la familia y los avisos sin lógica nueva. El campo `colegio` guarda el tipo de evento. |
| **Ruteo de cobros** | Cada grupo apunta a una `CuentaPago`, en Talo y en Mercado Pago por igual; sin una elegida cobra la marcada por defecto, y sin ninguna cargada se cae a las credenciales del entorno. La credencial nunca sale del servidor: el panel ve los últimos cuatro caracteres. |
| **Talo** | Adaptador con dos implementaciones detrás de una interfaz (`src/server/talo/`). En `mock` genera CVU/alias; el webhook y el procesamiento del pago son los definitivos. La autenticación es un token de una hora que se renueva solo: Talo no da API key fija. |
| **Mercado Pago** | Checkout Pro: se crea una preferencia con el monto exacto y se redirige. El token es **por socio** (en su `CuentaPago`), no global. En `mock` una pantalla propia imita el checkout para poder recorrer el flujo sin plata real. |
| **Confirmación de un pago** | El webhook es sólo un aviso: el pago se vuelve a consultar contra la API del proveedor con su token antes de registrar nada. Un aviso inventado no puede fabricar plata. Idempotente por `Pago.refPago`. |
| **Galería de entrega** | Se libera cuando `deuda <= 0` — el plan completo, mora incluida. La regla se aplica en el servidor, en el punto donde se sirve el archivo: esconder un botón no protege un archivo. |
| **Material privado vs. vitrina** | La vitrina sale por CloudFront (cacheada, barata). El material de las familias **nunca**: se firma en S3 con vencimiento corto y recién después de chequear el permiso. |
| **Descarga en iPhone** | Safari ignora `download` y abre la imagen, sin forma clara de guardarla. Se usa la Web Share API con el archivo: abre la hoja nativa con "Guardar imagen". Si el navegador no la soporta, cae a la descarga común. |
| **Responsables de un alumno** | Hasta 3 (`MAX_RESPONSABLES`): los dos padres y un tercero. Más que eso deja de ser una familia y empieza a ser una filtración. La pantalla pública sólo expone el nombre del alumno y si quedan lugares. |
| **Login del panel** | Una sola clave compartida (`ADMIN_PASSWORD`) en una cookie httpOnly, con freno de fuerza bruta. Cuando Halley necesite varias cuentas se cambia por Supabase Auth sin tocar los routers. |
| **Login de la familia** | Sólo email: un link de un solo uso que dura 30 minutos y se canjea por una sesión. Sin contraseñas que recordar, filtrar ni resetear. |
| **Emails** | Resend con interruptor. Todo mensaje se registra en `Notificacion` y se ve en la Bandeja; con `EMAIL_MODE=resend` además sale de verdad. El registro es siempre primero: un problema con Resend nunca tumba el pago que lo disparó. |
| **Envíos en masa** | No salen de golpe: cada correo se programa en Resend con su hora, de a 100 por hora y entre las 8 y las 21, porque lo que más castiga a un dominio es el salto de volumen. La cola vive en Resend y no en un proceso propio. Lo que pide una familia (el link para entrar, un comprobante) sale siempre en el momento. |
| **A quién no se le escribe** | Antes de mandar se mira si el dominio del destinatario recibe correo, y el webhook de Resend bloquea las direcciones que rebotan o marcan spam. Un rebote o una queja de más acerca a Resend a pausar la cuenta. |
| **Modo oscuro** | El *negativo*: no hay paleta aparte, se invierten los mismos tokens. Sigue al sistema y el botón lo pisa. El QR queda siempre en positivo para que los lectores lo tomen. |

---

## Seguridad

Lo que hay que entender antes de tocar el entorno. Auditoría completa: commit
`f682023`.

### Las herramientas de demo son puertas abiertas

El simulador de transferencias, la confirmación de pagos falsos de Mercado Pago y
el ingreso de familias sin verificar el email existen para poder recorrer el
sistema sin plata real ni casilla de correo. Con eso encendido **cualquiera puede
darse por pagado sin transferir —y destrabar la galería— y entrar a la cuenta de
otro sabiendo su email**.

Todas pasan por `demoAbierta()` en [`src/server/demo.ts`](src/server/demo.ts):
cerradas en producción salvo `DEMO_ABIERTA="si"`, disponibles fuera de producción.
**Si se agrega una herramienta de demo nueva, tiene que preguntarle a esa
función.**

### Entrar sin link no es una herramienta de demo

Es una excepción de producción, por cuenta, que el admin decide desde la ficha
del alumno y que queda guardada en la base (tabla `AccesoSinEnlace`). No mira
`demoAbierta()` ni `AUTH_PADRES`: existe para la familia que no logra abrir el
link del correo, y vale con la demo cerrada.

Lo que abre es sólo lo que esa cuenta ya tiene: sus alumnos vinculados. Desde el
link del grupo no sirve para reclamar un alumno nuevo sin probar el email. Cada
entrada queda contada en la fila, la tabla del curso lo marca y Ajustes lista
todas las puertas abiertas. Quitarla cierra las sesiones que entraron así; las
que canjearon un link siguen vivas. El costo, y por eso el botón lo dice con el
email y el nombre antes de confirmar: quien sepa ese email entra al panel de esa
familia (plan, deuda, alias para pagar, fotos).

La misma excepción existe por curso (`Grupo.entradaSinEnlace`, interruptor en la
página del curso). Ésa sí vincula alumnos nuevos desde el link del grupo, porque
es lo que se pidió: que las familias de ese colegio se registren sin confirmar el
correo. Encenderla pide un segundo clic que dice el costo; apagarla cierra las
sesiones que entraron así (`cambiarEntradaSinEnlaceDelCurso`). Siguen valiendo el
cupo de responsables por alumno y el cupo por IP. La sesión es de la cuenta: una
familia con un hijo en un curso abierto ve también a sus otros hijos. Tampoco es
demo y tampoco mira `demoAbierta()`: es la segunda excepción deliberada.

### Defensas puestas

- **Fuerza bruta** — 5 intentos y después espera exponencial hasta 15 minutos, por
  IP, en el login del panel y en la contraseña de galería
  ([`limite-intentos.ts`](src/server/limite-intentos.ts)), y 60 pedidos cada 10
  minutos por IP en el login y el registro de familias (links, modo directo y
  entrada sin link por igual). Vive en memoria del proceso: si algún día corren
  varias instancias, hay que moverlo a un almacén compartido.
- **Cabeceras** — CSP, `nosniff`, `frame-ancestors none`, HSTS, Referrer-Policy y
  Permissions-Policy en [`next.config.js`](next.config.js).
- **Firma de webhooks** — la de Mercado Pago se verifica (HMAC-SHA256) si
  `MP_WEBHOOK_SECRET` está configurada, con tolerancia de 5 minutos contra
  reenvíos.
- **OAuth** — el callback exige sesión de admin **y** un `state` de un solo uso.
  Sin el `state`, alguien podría hacernos canjear un código suyo y quedar
  cobrando en su cuenta.
- **Galerías** — el permiso se chequea al servir cada archivo, no en la pantalla.
- **API para bots.** Una sola clave, generada en Ajustes y mostrada una vez; en
  la base queda su huella SHA-256. Generar otra corta la anterior. Los fallos
  cuentan para el mismo freno por IP que el login, y las altas nuevas tienen un
  tope de 60 por hora contra un bot que se descontrola.

### Al desplegar

1. **No definas `DEMO_ABIERTA`** y asegurate de que `NODE_ENV=production`.
2. `AUTH_PADRES` en `enlace` (es el default) — `directo` sólo sirve para demo.
3. Cambiá `ADMIN_PASSWORD`: la del ejemplo es débil y es la llave de todo el panel.

---

## Stack

Next.js (App Router) · TypeScript · tRPC v11 · Prisma · PostgreSQL (Supabase) ·
Tailwind v4 · S3 + CloudFront · Resend

El cliente de Prisma se genera en `generated/` (fuera de git) y el build lo
regenera solo. [`src/server/db.ts`](src/server/db.ts) importa `server-only`: si
algún módulo de servidor se cuela en un bundle del navegador, el build falla ahí
en vez de romperse en la pantalla de alguien.

---

## Cómo correrlo

```bash
cp .env.example .env      # completar DATABASE_URL y DIRECT_URL de Supabase
npm install
npm run db:push           # crea las tablas
npm run dev
```

Entrar a `http://localhost:3000/admin` con la clave de `ADMIN_PASSWORD` y apretar
**Cargar datos de demo**.

> **Ojo con el puerto.** `NEXT_PUBLIC_APP_URL` tiene que coincidir con el puerto
> real: de ahí salen los links personales de cada padre y ahí le pega el
> simulador al webhook. Si el 3000 está ocupado y Next arranca en el 3001,
> actualizá la variable (o levantá con `npm run dev -- --port 3000`).
>
> **Mercado Pago real no se puede probar en local.** El `auto_return` de MP
> rechaza `localhost`, así que en tu máquina `MP_MODE` queda en `mock`.
>
> **Supabase por IPv4.** La conexión directa (`db.<ref>.supabase.co`) sólo
> publica registro AAAA: desde una red sin IPv6 no se alcanza. Por eso las dos
> variables apuntan al *Session pooler*.
>
> **La región importa, y mucho.** Cada consulta paga el viaje hasta la base y una
> pantalla hace varias. Con el proyecto en `ca-central-1` medimos 250–500 ms por
> consulta y 2–4 s para abrir la pantalla de cobro desde Córdoba; en `sa-east-1`
> (São Paulo) es una fracción.

---

## Variables de entorno

Se validan **durante el build** ([`src/env.js`](src/env.js)): si falta
`DATABASE_URL` o `DIRECT_URL`, el build falla ahí.

| Variable | Para qué |
|---|---|
| `DATABASE_URL` · `DIRECT_URL` | Session pooler de Supabase |
| `ADMIN_PASSWORD` | Clave del panel |
| `ADMIN_EMAIL` | Casilla que recibe el aviso de cada pago |
| `NEXT_PUBLIC_APP_URL` | **El dominio real**, no `localhost` |
| `TALO_MODE` | `mock` o `real` |
| `TALO_API_URL` · `TALO_CLIENT_ID` · `TALO_CLIENT_SECRET` · `TALO_USER_ID` | Respaldo con `TALO_MODE=real` cuando no hay una cuenta de Talo cargada en el panel. Se canjean por un token de 1 hora que se renueva solo |
| `MP_MODE` | `mock` o `real` |
| `MP_CLIENT_ID` · `MP_CLIENT_SECRET` | App de MP: habilitan el botón de vincular |
| `MP_WEBHOOK_SECRET` | Verifica la firma de los avisos de MP |
| `EMAIL_MODE` | `bandeja` (no sale nada) o `resend` |
| `RESEND_API_KEY` · `EMAIL_FROM` | Sólo con `EMAIL_MODE=resend` |
| `EMAIL_REPLY_TO` | Casilla real a la que llegan las respuestas de las familias |
| `RESEND_WEBHOOK_SECRET` | Opcional: sólo si el webhook de Resend se crea a mano. Con el botón del panel la clave queda en la base |
| `AWS_ACCESS_KEY_ID` · `AWS_SECRET_ACCESS_KEY` | Credenciales del bucket |
| `AWS_REGION` · `AWS_S3_BUCKET` | Dónde vive el contenido |
| `AWS_S3_PREFIX` | **La carpeta de este cliente** dentro del bucket (ej. `halley`) |
| `CLOUDFRONT_DOMAIN` | CDN delante del bucket para la vitrina |
| `AWS_S3_ENDPOINT` · `INSTAGRAM_API_URL` | Sólo para probar en local contra servidores falsos. En producción, sin definir |
| `AUTH_PADRES` | `enlace` (default, correcto) o `directo` (sólo demo) |
| `DEMO_ABIERTA` | `si` abre las herramientas de demo **en producción** |

La entrada sin link no tiene variable: nace vacía y se habilita familia por
familia desde el panel.

Las de AWS son opcionales: sin ellas la subida se apaga sola y la landing usa las
imágenes de relleno. `AWS_S3_PREFIX` es lo que aísla las fotos de Halley de las de
otro proyecto que comparta el bucket.

`NEXT_PUBLIC_APP_URL` es la que más se olvida: de ahí salen los links que se le
mandan a cada familia, la `notification_url` de Mercado Pago y la URL de retorno
del OAuth. Si queda en `localhost`, nada de eso funciona.

---

## Actualizar el server

```bash
git pull
npm install        # sólo si cambiaron dependencias
npm run build      # regenera el cliente de Prisma y compila
pm2 restart halley
```

`npm run build` corre `prisma generate` primero. Es a propósito: `generated/` está
fuera de git, así que después de un pull que toca el schema el server compilaría
contra el cliente viejo y fallaría con un error de tipos que no existe en el
código.

Los cambios de schema se aplican una vez con `npm run db:push` (desde tu máquina o
desde el server, apuntando a la misma base), no en cada deploy.

---

## Poner Mercado Pago en real

1. En `mercadopago.com.ar/developers` → **Tus integraciones** → tu app, copiá el
   **Client ID** y el **Client Secret** de producción a `MP_CLIENT_ID` y
   `MP_CLIENT_SECRET`.
2. En esa misma pantalla registrá la **URL de redirección**, exacta:
   `https://TU-DOMINIO/api/oauth/mercadopago`. Sin esto MP rechaza el canje; es el
   paso que más se olvida.
3. En **Webhooks**, configurá la URL y copiá la clave secreta a
   `MP_WEBHOOK_SECRET`. Para Checkout Pro no hace falta para *recibir* los avisos
   —la `notification_url` va en cada preferencia—, pero sí para verificar la firma.
4. `MP_MODE="real"` y reiniciar.
5. En **/admin/cuentas** → **Conectar Mercado Pago**: le ponés nombre a la cuenta,
   el socio autoriza y queda vinculada. Después, en el detalle del grupo, le
   asignás esa cuenta.

El access token de OAuth **vence a los 180 días** y se renueva solo antes de cada
uso (`tokenVigente()`). Nada lee `credencial` directo: si se hiciera, los cobros de
ese socio se cortarían un día sin aviso.

La carga manual del token sigue existiendo, para Talo y como salida de respaldo.

---

## Emails con Resend

```bash
EMAIL_MODE="resend"
RESEND_API_KEY="re_..."
EMAIL_FROM="Halley Producciones <cobros@tudominio.com>"
EMAIL_REPLY_TO="hola@halleyaudiovisual.com"
```

- **Hasta verificar un dominio en Resend**, el remitente de prueba
  `onboarding@resend.dev` sólo puede escribirle a la casilla con la que creaste la
  cuenta. Para mandarle a familias reales hay que verificar el dominio de Halley.
- **`EMAIL_REPLY_TO` es lo que hace que las respuestas lleguen.** El remitente
  suele ser una dirección del dominio verificado que no tiene casilla: si una
  familia responde ahí, la respuesta se pierde.
- **Para la demo conviene `bandeja`**: los emails de prueba van a direcciones
  inventadas y mandarlos de verdad sólo ensucia la reputación del dominio.

### Dominios y entrega

Desde la Bandeja, el botón **Dominios y entrega** lleva a la pantalla que
junta todo lo que decide si un correo llega:

- **Salud del correo.** Compara lo publicado en el DNS con lo que espera
  Resend: firma DKIM (incluida una clave de más en el mismo selector, que
  Resend no muestra), registros de envío, DMARC, si el dominio tiene casilla,
  a dónde contestan las familias y a dónde llegan los avisos de pagos.
- **Dominios.** Los de la cuenta de Resend con sus registros, para copiar a
  Cloudflare; se agregan y se verifican desde acá. **Hace falta una clave de
  Resend con acceso completo**: con una de sólo envío la pantalla lo dice y lo
  demás funciona igual.
- **Remitentes.** Uno para los avisos que no pueden fallar y otro, en un
  subdominio, para los envíos en masa. Sin elegir nada sale todo de
  `EMAIL_FROM`.
- **Ritmo.** Cuántos correos en masa por hora. Un dominio nuevo sigue los siete
  días de calentamiento de Resend.
- **Avisos de entrega.** Un botón crea el webhook en Resend. Desde ahí la
  bandeja dice si cada correo llegó, rebotó o lo marcaron como spam, y esas
  direcciones se bloquean solas.
- **Direcciones que no van a llegar.** Las de familias con el dominio mal
  escrito o inexistente, con la corrección sugerida y el curso.

El plan de Resend se elige arriba del medidor de la bandeja. El medidor corta
el día a medianoche UTC, que es cuando Resend reinicia el tope.

## API para bots

El bot de WhatsApp da de alta alumnos con dos pedidos: la lista de cursos y el
alta, que es lo mismo que el botón Agregar alumno, invitación incluida. La
clave se genera en **Ajustes > Conexión para bots**. El contrato completo, con
las respuestas y qué hacer con cada una, está en [docs/api.md](docs/api.md).

## Instagram en los mails

El mail de plan terminado (y los que se elijan: pago acreditado, pedido de
valoración) termina con una sección para seguir a Halley en Instagram: los
últimos posts de la cuenta y un botón. Se maneja en **Bandeja > Textos de los
mails**, abajo de todo.

- **Sin conectar** sale igual, sólo con el botón. El link es el de Instagram en
  Ajustes.
- **Para que salgan los posts** hace falta una app de Meta (tipo Empresa, con
  Instagram) y la cuenta de Halley profesional. En la app, en la configuración
  de la API con inicio de sesión de Instagram, **Generar token** da un token de
  60 días que se pega en el panel. Desde ahí se renueva solo cada semana,
  mientras salgan mails o se actualice desde el panel.
- **Las fotos se copian a S3** (`instagram/<id>.jpg`) porque las de Instagram
  vencen en horas. No se borran nunca: las usan los mails que ya salieron.
- Los posts se actualizan solos cuando lo guardado tiene más de 12 horas, por
  detrás y sin demorar el mail. Desde el panel se ocultan los que no van.

---

## Mudar la base de región

Supabase no permite cambiar la región de un proyecto: hay que crear uno nuevo
donde se lo quiere y llevar los datos.

```bash
# 1. Crear el proyecto nuevo y copiar el connection string del Session pooler.
# 2. Crear las tablas en el destino
DATABASE_URL="<destino>" npx prisma db push
# 3. Poner el destino en DATABASE_URL_DESTINO y mudar los datos
npm run db:migrar          # agregá --vaciar si el destino ya tiene algo
# 4. Recién ahora, reemplazar DATABASE_URL y DIRECT_URL
```

[`scripts/migrar-base.mjs`](scripts/migrar-base.mjs) lee de una base y escribe en
la otra en el mismo proceso, sin pasar por JSON: así los `Decimal` de los montos y
las fechas viajan como son. Inserta en orden de claves foráneas, se niega a
escribir sobre un destino con datos y al terminar compara los conteos.

---

## Guión de la demostración

Requiere las herramientas de demo activas (en local ya lo están).

1. **Panel → Grupos.** La tira de marcas muestra el estado de cobranza de un
   vistazo: tilde es al día, punteado con saldo, tachado con cuotas vencidas.
2. **Entrar a un grupo.** Arriba las métricas y el plan; abajo la tabla de
   alumnos, cada uno con una marca por cuota.
3. **Copiar el link de registro y abrirlo en otra pestaña.** Es lo que se le manda
   a las familias.
4. **Elegir un hijo y poner un email.** En demo el link de acceso se muestra en
   pantalla en vez de mandarse por mail.
5. **Abrir ese link:** entra al dashboard con el plan completo y la galería
   trabada.
6. **Simular la transferencia.** Registra el pago y dispara el webhook igual que
   lo haría Talo.
7. **Sin recargar:** la cuota pasa a tilde en el dashboard y en el panel al mismo
   tiempo, y **se destraba la galería**.
8. **Bandeja.** La invitación, el link de acceso, la confirmación a la familia y
   el aviso a Halley, con el texto exacto que se envía.
9. **Nuevo particular.** Una boda con seña y saldo, para mostrar el otro modo.
10. **Galerías → nueva.** Subir fotos, copiar el link y abrirlo: la contraseña, el
    visor y la descarga.

---

## Pendiente

- **Rotar las credenciales de Mercado Pago** que se compartieron por chat.
- Probar el ida y vuelta del OAuth y un cobro real: necesita el dominio público
  con la URL de redirección registrada. El contrato de la API ya está verificado.
- Pasar `TALO_MODE=real` con las credenciales rotadas (el KYC ya está hecho y el adaptador está verificado contra la API real).
- Verificación de firma del webhook de Talo (la de Mercado Pago ya está).
- Correo, en Cloudflare: borrar la clave DKIM de más en `resend._domainkey`,
  activar DMARC Management y Email Routing. En el panel: completar "Email de
  avisos", elegir el plan de Resend y conectar los avisos de entrega. Todo
  figura en Dominios y entrega.
- Preguntarle a Talo si emite el QR interoperable (Transferencias 3.0) para los
  CVU de sus customers. Si lo dan, vuelve el QR y se escanea desde cualquier
  banco; hoy no hay forma de generarlo bien de nuestro lado.
- Cron de recordatorios (hoy se disparan a mano desde el panel).
- Subir a Next 16 en algún momento tranquilo: `npm audit` marca CVE de libvips vía
  sharp. **No son explotables acá** — `next/image` sólo recibe archivos de
  `public/` y no hay `remotePatterns`, así que sharp nunca procesa contenido
  subido.
- Decisión abierta: la galería se libera con `deuda <= 0` (mora incluida), no con
  "al día". Una familia puede estar al día y deber mora residual, y ahí la galería
  sigue trabada. Es coherente en todo el sistema; cambiarlo es una línea.
