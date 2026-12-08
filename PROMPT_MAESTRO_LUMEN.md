# PROMPT MAESTRO DE CONSTRUCCIÓN ONE-SHOT — LUMEN
> **Santuario Editorial, Biblioteca Personal PDF & Audiolibro con Foco Óptico (v1.0 + CR-01)**
>
> **Cómo usar este prompt:** Entregá este archivo completo a un agente de desarrollo dentro de la carpeta del proyecto (`Biblioteca Personal`), donde se encuentran la referencia visual en `./mockup/` (`index.html`, `styles.css`, `app.js`, `webgl-stage.js`, `assets/scene-01.jpg` a `scene-05.jpg`) y la documentación de gestión en `./docs/` (`01_TP1` a `06_TP5_Parte_B`). Está diseñado para construir la aplicación full stack completa en un solo intento, sin placeholders ni lógica simulada en backend.

---

## 0. INSTRUCCIÓN DIRECTA PARA EL AGENTE DE DESARROLLO

Actuá como **Arquitecto de Software Principal e Ingeniero Full Stack Senior** especializado en **Next.js (App Router), TypeScript, Drizzle ORM (SQLite/Turso), Tailwind CSS, shadcn/ui, WebGL/GLSL y Web Audio/Speech APIs**.

Tu misión es **construir de principio a fin, de un solo intento y lista para ejecutar localmente y desplegar en Vercel + Turso**, la aplicación full stack **LUMEN — Biblioteca Personal Editorial y Audiolibro con Foco Óptico**, cumpliendo simultáneamente:

1. **El alcance funcional completo** especificado en los documentos de gestión `./docs/01_TP1` a `./docs/06_TP5_Parte_B` (Objetivos **OE1 a OE5**, Criterios **CA-01 a CA-08**, mitigaciones de riesgos **RI1 a RI5** y el cambio aprobado **CR-01: Marcadores y Notas por Renglón Exportables**).
2. **La identidad visual exacta y la experiencia sensorial** definidas en `./mockup/index.html`, `./mockup/styles.css`, `./mockup/app.js`, `./mockup/webgl-stage.js` y las 5 escenas arquitectónicas en `./mockup/assets/scene-01.jpg` a `scene-05.jpg` (que debés copiar a `public/scenes/`). **NO** reemplaces la dirección de arte cálida/editorial de LUMEN por un dashboard genérico blanco/azul: adaptá los componentes de `shadcn/ui` al sistema de diseño editorial de LUMEN.
3. **La arquitectura limpia por capas y el rigor de ingeniería** detallados en las secciones 1 a 12 de esta especificación: **toda regla de negocio vive únicamente en la capa de servicios (`src/services/*`)**, las rutas `/api/*` y Server Actions son adaptadores finos, la autenticación usa cookies `httpOnly` verificadas contra base de datos en cada request, y la ingesta de PDFs pesados funciona realmente con transmisión fraccionada en 20 bloques (*chunks*) y extracción real de texto/oraciones en servidor.

**Reglas de ejecución obligatorias:**
- No dejes `TODO`, datos hardcodeados en el cliente ni funciones vacías.
- Construí todo el proyecto en la raíz (conservando intactas las carpetas `./docs/` y `./mockup/` como referencia).
- Antes de finalizar, ejecutá y verificá que pasen sin errores: `pnpm install`, `pnpm run db:migrate`, `pnpm run db:seed`, `pnpm run typecheck` (o `tsc --noEmit`) y `pnpm run build`.

---

## 1. Objetivo

Desarrollar y publicar **LUMEN**, una plataforma web full stack de **Biblioteca Personal Editorial y Audiolibro con Foco Óptico** que permita a administradores y lectores habitar, organizar, leer y escuchar su acervo bibliográfico en formato PDF sin bloqueos ni fatiga visual.

Stack obligatorio: **TypeScript**, **React**, **Next.js (App Router)**, **API REST (Route Handlers)**, **Tailwind CSS**, **shadcn/ui**, **Drizzle ORM** con **SQLite** en desarrollo y **libSQL (Turso)** en producción, **Zod** para validación compartida, autenticación propia con **cookie `httpOnly` firmada** y hash seguro de contraseñas, y despliegue en **Vercel**.

Al completarse, el sistema debe garantizar:
- Modelado relacional íntegro en tablas normalizadas (libros, capítulos/renglones, disciplinas, usuarios, sesiones de subida fraccionada, progreso exacto de lectura y notas por renglón).
- Autenticación y permisos por rol (`admin` y `lector`) verificados en el servidor en cada operación.
- Operaciones compuestas críticas (publicación atómica de un PDF ensamblado con sus capítulos y renglones, baja lógica protegida de disciplinas/usuarios, actualización de progreso) resueltas en **transacciones atómicas**.
- Experiencia editorial inmersiva idéntica al mockup LUMEN: recorrido arquitectónico WebGL 2.5D con respaldo automático GPU, 4 pieles literarias calibradas, catálogo dual, Atril en Vivo, Lector Santuario a Pantalla Completa y Audiolibro con Foco Óptico y Ambiente Acústico de Sala.

---

## 2. Descripción general y alcance

### Dentro del alcance (Versión 1.0 + Cambio CR-01 aprobado)
- **Portada arquitectónica 2.5D (`/`)**: recorrido espacial WebGL por 5 estancias con respaldo automático GPU, Modo Película manos libres, prueba de atmósfera de pieles, Manifiesto Editorial con iluminación progresiva, explorador de **Acervo Dual** (*Carta Editorial* y *Cubiertas 3D*), **Atril Interactivo en Vivo**, sección de Ingeniería Editorial y acordeón FAQ.
- **Acceso (`/login`) y permisos por rol (RBAC)**: inicio de sesión real con email/contraseña (más accesos de demostración opcionales configurables en desarrollo/demo), gestión de perfil (`/perfil`) y control estricto de permisos entre **Administrador** y **Lector**.
- **Ingesta fraccionada de PDFs pesados (hasta 500 MB)**: carga dividida en **20 bloques paralelos (*chunks*)** con reintento automático por bloque fallido, ensamblado en servidor, extracción semántica de capítulos y tokenización en oraciones editoriales, metadatos, selección de piel literaria predeterminada y **previsualización del pliego en vivo** antes de publicar.
- **Lector editorial de reposo visual**: disponible en el **Atril en Vivo** y en el **Lector Santuario a Pantalla Completa (`/lector/[id]`)** con **4 pieles literarias** (*Marfil Clásico*, *Sepia Pergamino*, *Tinta Nocturna*, *Bosque Botánico*), tipografía *Cormorant Garamond*, letra capitular, escala tipográfica (`A-`/`A+`), atajos de teclado (`Espacio`, `↑/↓`, `F`, `Esc`) y persistencia exacta del último renglón leído.
- **Audiolibro sincronizado con Foco Óptico y Ambiente de Sala**: síntesis de voz (*Web Speech API* `es-*`) + temporizador inteligente de respaldo por longitud/velocidad (`0.85x`, `1x`, `1.25x`, `1.5x`), modo silencioso guiado, iluminación ámbar del renglón activo con desenfoque periférico (`2.2px`), autoscroll centrado y sintetizador **Ambiente Acústico de Sala** (*Web Audio API*, ruido marrón cálido sin archivos externos).
- **Marcadores y Notas por Renglón Exportables (CR-01)**: crear, editar y eliminar marcadores/notas sobre cualquier renglón del lector, ver el panel lateral de anotaciones del libro y exportar todas las notas en `.md` / `.txt`.
- **Espacio Interno (`/biblioteca`)**: panel privado responsive con 4 vistas (*Mi Santuario* con tarjeta *Continuar lectura* y KPIs de almacenamiento/volúmenes/disciplinas/lectores solo Admin; *Acervo Completo*; *Disciplinas*; *Usuarios y Permisos* solo Admin).

### Fuera del alcance (Exclusiones explícitas del TP 2 y TP 5B)
- Tienda comercial, pasarelas de pago o venta de libros.
- Red social pública, reseñas abiertas o rankings entre lectores.
- Voces neuronales pagas por carácter (ElevenLabs / Cloud TTS pago).
- Soporte nativo de archivos EPUB, MOBI o PDFs protegidos con DRM (diferido a v1.1).
- OCR neuronal sobre libros escaneados como imagen pura sin capa de texto (diferido a v1.1).
- Aplicaciones nativas separadas en tiendas móviles.

---

## 3. Usuarios y roles

El sistema cuenta con dos roles: **`admin`** (Administrador / Curador del Acervo) y **`lector`** (Lector Registrado). **Todos los permisos se verifican obligatoriamente en el servidor (capa de servicios)**; ocultar botones en la UI es solo ayuda visual.

| Acción | Administrador (`admin`) | Lector (`lector`) |
| :--- | :---: | :---: |
| Recorrer portada 2.5D, probar Atril en Vivo y explorar acervo público/habilitado | Sí | Sí |
| Leer obras en `/lector/[id]`, cambiar 4 pieles y escala tipográfica | Sí | Sí |
| Usar Audiolibro, Foco Óptico y Ambiente Acústico de Sala | Sí | Sí |
| Guardar progreso exacto de lectura y retomar en `/biblioteca` | Sí | Sí |
| Crear, editar, eliminar y exportar sus propios marcadores y notas (CR-01) | Sí | Sí |
| Subir PDFs pesados (ingesta en 20 bloques) y publicar/editar/dar de baja obras | Sí | **No (`403`)** |
| Crear, editar y activar/ocultar disciplinas del acervo | Sí | **No (`403`)** |
| Ver KPIs globales de administración (almacenamiento GB, lectores activos) | Sí | **No (`403`)** |
| Gestionar usuarios (alta, cambio de rol, activar/suspender, reset password) | Sí | **No (`403`)** |
| Cambiar su propia contraseña en `/perfil` | Sí | Sí |

---

## 4. Estructura de la aplicación y rutas (Next.js App Router)

La aplicación utiliza **App Router** de Next.js con enrutamiento basado en archivos y dos layouts diferenciados:
- **Portada pública/editorial (`/`)** y **Acceso (`/login`)** y **Lector Santuario (`/lector/[id]`)**: sin sidebar administrativo, inmersión total.
- **Espacio Interno (`/biblioteca/*` y `/perfil`)**: layout compartido con **sidebar izquierdo fijo** en escritorio (`lg:w-64`, fondo `#15110D`) y **cabecera sticky con pestañas horizontales** en móvil (`< lg`), mostrando usuario conectado, rol y botón de salir.

| Módulo | Pantallas / Flujos | Ruta App Router | Acceso |
| :--- | :--- | :--- | :--- |
| **Portada Editorial** | Recorrido 2.5D (5 estancias), Filosofía, Acervo Dual, Atril en Vivo, Ingeniería, FAQ | `/` | Público / Autenticado |
| **Acceso** | Login editorial dividido con validación y acceso rápido opcional en dev | `/login` | Público |
| **Lector Santuario** | Pliego a pantalla completa, 4 pieles, Foco Óptico, Audiolibro, Panel Notas CR-01 | `/lector/[id]` | Autenticado (o lectura demo en portada) |
| **Mi Santuario** | Saludo, tarjeta *Continuar lectura* (retome exacto), KPIs Admin, Ediciones Recientes | `/biblioteca` | Autenticado (KPIs solo `admin`) |
| **Acervo Completo** | Búsqueda, orden, vista dual (*Carta* / *Cubiertas 3D*), edición/baja obra (`admin`) | `/biblioteca/catalogo` | Autenticado |
| **Disciplinas** | Listado con conteo de obras, alta, edición y activar/ocultar (`admin`) | `/biblioteca/disciplinas` | Autenticado (gestión `admin`) |
| **Usuarios y Roles** | Tabla de miembros, alta, alternar rol, activar/suspender, reset password | `/biblioteca/usuarios` | Solo `admin` |
| **Perfil** | Datos del usuario y cambio de contraseña | `/perfil` | Autenticado |

Los formularios breves y la **Ingesta de PDF Pesado (20 bloques + preview en vivo)** y **Alta Rápida de Disciplina** se abren en ventanas modales (`shadcn/ui Dialog`) reutilizables desde la portada (si está autenticado como `admin`) y desde `/biblioteca`.

---

## 5. Requerimientos funcionales

### Portada Arquitectónica y Navegación (`RF-P`)
- **RF-P1 Recorrido 2.5D WebGL (5 estancias).** Escenario sticky (`310vh` desktop / `285vh` móvil) con motor GLSL WebGL (`webgl-stage.js` portado a componente React `SpatialWebGLStage`) que proyecta profundidad 2.5D, polvo cálido flotante, grano analógico y transiciones suaves entre las 5 escenas (`scene-01.jpg` a `scene-05.jpg`). Si el dispositivo no soporta WebGL o tiene `prefers-reduced-motion`, activa automáticamente el **respaldo en capas GPU/CSS** (mitigación **RI4**).
- **RF-P2 Controles del recorrido.** Píldora flotante superior izquierda con scroll-spy (`Recorrido`, `Acervo`, `Atril Vivo`, `Ingeniería`, `Preguntas` + CTA `Mi Biblioteca`), píldora utilitaria derecha (`Sala`, indicador de sesión/rol, `+ Cargar PDF` solo Admin, `Acceso`), riel lateral derecho con las 5 estancias, botón **Modo Película** manos libres (interrumpible con rueda/teclado/táctil) y selector de atmósfera de 4 pieles en la Parada 3.
- **RF-P3 Filosofía, Ingeniería y FAQ.** Manifiesto tipográfico con iluminación progresiva palabra por palabra al hacer scroll sobre anillos concéntricos SVG, bloque de cita editorial + 3 pilares arquitectónicos y sección asimétrica de preguntas frecuentes con acordeones fluidos.

### Ingesta Fraccionada de PDFs Pesados (`RF-I`)
- **RF-I1 Carga fraccionada en 20 bloques (*chunked upload*).** Exclusivo `admin`. Permite seleccionar un archivo PDF real (hasta **500 MB**), dividirlo en cliente en 20 fragmentos (*chunks*) y transmitirlos secuencialmente o con concurrencia controlada a la API con verificación de índice y **reintento automático hasta 3 veces por bloque fallido** (mitigación **RI5**), reflejando cada bloque completado en la **matriz visual de 20 celdas** y porcentaje en vivo.
- **RF-I2 Extracción semántica y tokenización.** Al completarse los 20 bloques, el servidor ensambla el binario, extrae el texto real del PDF (`pdf-parse` o `pdfjs-dist`), limpia encabezados repetitivos/saltos rotos y segmenta el contenido en capítulos y **oraciones editoriales independientes** listas para el Foco Óptico (mitigación **RI1**). Incluye un botón opcional *«Simular volumen ilustrado de 285 MB»* en el modal para demostración rápida de la matriz de bloques y publicación con texto editorial de muestra.
- **RF-I3 Metadatos y previsualización en vivo.** En el mismo modal dividido: título, autoría, subtítulo opcional, selección de disciplina activa y selector de las **4 pieles literarias predeterminadas** con **previsualización en tiempo real del pliego resultante** (con letra capitular). Al confirmar, publica la obra atómicamente y redirige al lector `/lector/[id]`.

### Catálogo Dual y Disciplinas (`RF-C`)
- **RF-C1 Catálogo dual interactivo.** Presenta las obras activas en dos modos conmutables: **Carta Editorial** (índices `01..NN`, categoría, tamaño PDF en MB, duración estimada de audio, título en serif, autoría y miniatura ovalada) y **Cubiertas 3D Táctiles** (tarjetas con perspectiva 3D, lomo con sombra y canto de hojas al hover).
- **RF-C2 Búsqueda, filtros y ordenamiento.** Búsqueda en vivo por título, autoría, disciplina o subtítulo; filtro por píldoras de disciplinas activas; ordenamiento por *recientes*, *más escuchados*, *título (A–Z)* y *mayor extensión (páginas)*. En `/biblioteca/catalogo`, búsqueda, filtro y paginación viven en los `searchParams` de la URL.
- **RF-C3 Edición y baja lógica de obras.** El `admin` puede editar metadatos (título, autoría, subtítulo, disciplina, piel predeterminada) y dar de baja lógica una obra (`activo = false`), conservando historial y notas sin borrar físicamente.
- **RF-C4 Gestión de disciplinas.** El `admin` puede crear, renombrar y activar/ocultar disciplinas (desde modal rápido o `/biblioteca/disciplinas`). Ocultar una disciplina la retira de los filtros públicos; no se permite eliminar ni ocultar una disciplina si viola integridad sin confirmación (ver Regla 8).

### Lector Editorial y 4 Pieles Literarias (`RF-L`)
- **RF-L1 Cuatro pieles literarias calibradas.** Soporte instantáneo y persistente en sesión para **Marfil Clásico** (`marfil`), **Sepia Pergamino** (`sepia`), **Tinta Nocturna** (`nocturna`) y **Bosque Botánico** (`bosque`) con los tokens exactos del mockup.
- **RF-L2 Atril Interactivo en Vivo (`/#atril-vivo`).** Permite elegir entre las obras destacadas, alternar pieles, ajustar cuerpo tipográfico (`17px–28px`), activar/desactivar Foco Óptico, escuchar renglón por renglón y expandir el estado actual (obra, renglón, piel, reproducción) a `/lector/[id]`.
- **RF-L3 Lector Santuario a Pantalla Completa (`/lector/[id]`).** Pliego centrado con barra de progreso superior en gradiente terracota-ámbar, cabecera sticky adaptable a la piel activa, selector de capítulos (si el libro tiene múltiples capítulos), letra capitular en el primer renglón, ajuste de fuente (`17px–31px`), atajos de teclado (`Espacio`: Play/Pausa, `↑/↓` o `←/→`: cambiar renglón, `F`: alternar Foco Óptico, `N`: abrir/cerrar panel de notas, `Esc`: volver) y guardado automático (debounced) del progreso en servidor.

### Audiolibro Sincronizado, Foco Óptico y Ambiente Acústico (`RF-A`)
- **RF-A1 Foco Óptico renglón por renglón.** Cuando está activo (`optical-focus-active`), el renglón seleccionado/hablado luce nítido con fondo cálido (`--spot-bg`), borde izquierdo iluminado (`--spot-border`) y sombra suave (`--spot-shadow`), mientras el resto de los renglones se atenúan (`opacity: 0.27; filter: blur(2.2px)`). Hacer clic en cualquier renglón salta inmediatamente a él y centra el scroll suavemente.
- **RF-A2 Motor unificado de audiolibro con respaldo dual.** Utiliza *Web Speech API* (`SpeechSynthesisUtterance`, voz `es-*`) con velocidades cíclicas `0.85x`, `1x`, `1.25x` y `1.5x`. Incorpora un **temporizador de cadencia inteligente** (`max(2400ms, longitud * 60 / velocidad)`) como respaldo automático si `speechSynthesis` falla o no dispara `onend`, más un botón de **modo silencioso guiado** (`Voz: ON` / `Silencio`) para avanzar el foco óptico sin audio (mitigación **RI3**).
- **RF-A3 Ambiente Acústico de Sala.** Sintetizador construido 100 % con **Web Audio API** (ruido marrón filtrado pasa-bajos a `340 Hz` con rampa de ganancia suave, cero archivos `.mp3` externos) activable desde la portada y desde la consola flotante del lector, acompañado de un ecualizador visual animado de 4 barras.

### Marcadores y Notas por Renglón Exportables — Cambio CR-01 (`RF-N`)
- **RF-N1 Marcar y anotar renglones.** En `/lector/[id]`, el usuario autenticado puede guardar un marcador o escribir una nota breve asociada al renglón activo (`libroId + capituloIndex + renglonIndex`), editarla o eliminarla. Los renglones anotados muestran un discreto indicador ámbar en el margen.
- **RF-N2 Panel y exportación de notas.** Un cajón lateral (*Sheet*) dentro del lector lista todas las notas y marcadores del usuario para esa obra ordenados por ubicación, permite saltar al renglón con un clic y ofrece el botón **Exportar notas (.md)** descargando un documento Markdown limpio con título, autoría, texto citado del renglón y comentario del lector.

### Espacio Interno (`/biblioteca`), Retome y KPIs (`RF-B`)
- **RF-B1 Mi Santuario (`/biblioteca`).** Saludo contextual, tarjeta **Continuar lectura** con la última obra abierta por el usuario (barra de progreso porcentual, botón *«Retomar en renglón N»* y botón *«▶ Reanudar con voz»*), y grilla de **Ediciones Recientes**.
- **RF-B2 KPIs de Gobierno (solo `admin`).** Cuatro tarjetas en tipografía serif monumental actualizadas desde base de datos: *Volúmenes activos*, *Disciplinas activas*, *Lectores activos* y *Acervo PDF total (en GB)*, más alerta visual discreta si el almacenamiento supera el 85 % de la cuota configurada (`MAX_STORAGE_GB`, mitigación **RI5**).

### Usuarios y Acceso (`RF-U`)
- **RF-U1 Sesión segura.** Inicio con email y contraseña (`/login`), cierre de sesión y protección de rutas privadas. Un usuario con `activo = false` no puede iniciar sesión ni seguir operando.
- **RF-U2 Gestión de usuarios (`admin`).** Listado con búsqueda/filtro, alta de usuario con contraseña temporal, cambio de rol (`admin`/`lector`), activación/suspensión lógica y restablecimiento de contraseña temporal (mostrada una sola vez).
- **RF-U3 Cambio de contraseña propia (`/perfil`).** Todo usuario autenticado puede actualizar su contraseña validando la actual.

---

## 6. Reglas de negocio invariantes (validadas en servidor)

1. **Verificación de sesión y estado activo en cada pedido.** Toda operación privada resuelve al usuario contra la base de datos: si fue suspendido o perdió el rol `admin`, la revocación es inmediata aunque conserve la cookie.
2. **RBAC estricto en servicios.** Ninguna mutación administrativa (ingesta PDF, edición/baja de libros, gestión de disciplinas, alta/edición de usuarios, KPIs globales) puede ejecutarse con rol `lector`; el servicio lanza `403 SIN_PERMISO`.
3. **Auto-protección administrativa.** Un administrador no puede suspender su propia cuenta ni degradar su propio rol (`422 OPERACION_SOBRE_SI_MISMO`).
4. **Límite e integridad de carga fraccionada.** Cada sesión de subida PDF valida extensión `.pdf`, tamaño máximo `500 MB`, exactamente `totalBloques` (20 por defecto) dentro del rango permitido y verifica que estén recibidos todos los bloques (`0..N-1`) antes de ensamblar y publicar.
5. **Publicación atómica de obra.** Al finalizar una subida, la creación del registro en `libros`, la inserción de sus `capitulos_renglones` y el cierre de `sesiones_subida_pdf` ocurren en una **única transacción**: si falla la extracción/tokenización, no quedan registros huérfanos.
6. **Baja lógica y preservación histórica.** Libros y usuarios nunca se eliminan físicamente si tienen historial o actividad; se desactivan con `activo = false`.
7. **Unicidad normalizada.** El `email` de usuarios y el `nombre` de disciplinas son únicos de forma insensible a mayúsculas/espacios (`409 EMAIL_DUPLICADO` / `409 DISCIPLINA_DUPLICADA`).
8. **Protección de disciplinas en uso.** Al intentar ocultar/desactivar una disciplina que posee libros activos, se rechaza con `409 DISCIPLINA_EN_USO` salvo que se reasignen o se confirme explícitamente según la regla elegida (por defecto, proteger con `409 DISCIPLINA_EN_USO` para mantener consistencia del catálogo).
9. **Progreso de lectura por usuario y obra (upsert idempotente).** Cada par `(usuarioId, libroId)` mantiene una única fila de progreso con `capituloIndex`, `renglonIndex` (acotado al rango válido del libro), `porcentaje`, `pielPreferida` y `actualizadoEn`.
10. **Aislamiento de notas personales (CR-01).** Las notas y marcadores por renglón son privados de cada usuario; nadie puede leer, editar ni borrar notas de otro usuario (`403` / `404`).
11. **Contador de lecturas auditable.** Abrir una obra en `/lector/[id]` registra/incrementa `lecturas` mediante servicio controlado (evitando sobrescritura directa desde el cliente).
12. **Trazabilidad y seguridad.** Todas las entidades registran `creadoEn`; contraseñas se almacenan únicamente con hash `bcryptjs` (coste ≥ 10); jamás se devuelven hashes ni rutas internas de disco en la API.

---

## 7. Modelo de datos mínimo (Drizzle ORM · SQLite / Turso)

Todas las tablas incluyen `id` entero autoincremental y `creadoEn` (ISO UTC).

| Tabla | Campos principales | Relaciones y notas |
| :--- | :--- | :--- |
| `usuarios` | `email` (único), `nombre`, `passwordHash`, `rol` (`admin` \| `lector`), `activo` (boolean), `ultimoAccesoEn`, `creadoEn` | Verificado en DB en cada request |
| `disciplinas` | `nombre` (único), `slug` (único), `activa` (boolean), `creadoEn` | Agrupa los libros del acervo |
| `libros` | `titulo`, `autor`, `subtitulo`, `disciplinaId`, `paginas`, `tamanoMb`, `duracionTexto`, `lecturas`, `pielPredeterminada` (`marfil` \| `sepia` \| `nocturna` \| `bosque`), `escenaIndex` (0–4), `colorLomo`, `colorAcento`, `archivoRuta`, `activo`, `creadoPorId`, `creadoEn` | FK a `disciplinas` y `usuarios` |
| `capitulos_renglones` | `libroId`, `capituloIndex`, `capituloTitulo`, `renglonIndex`, `texto` | Índice compuesto único `(libroId, capituloIndex, renglonIndex)` para apertura en $< 1\text{ s}$ sin leer el PDF binario |
| `sesiones_subida_pdf` | `token` (UUID único), `usuarioId`, `nombreArchivo`, `tamanoBytes`, `totalBloques` (20), `bloquesRecibidosJson`, `estado` (`en_curso` \| `ensamblado` \| `publicado` \| `fallido`), `expiraEn`, `creadoEn` | Controla reanudación y reintentos por bloque de hasta 500 MB |
| `progreso_lectura` | `usuarioId`, `libroId`, `capituloIndex`, `renglonIndex`, `porcentaje`, `pielPreferida`, `tamanoFuente`, `actualizadoEn` | Índice único `(usuarioId, libroId)` · alimenta *Continuar lectura* |
| `notas_renglon` | `usuarioId`, `libroId`, `capituloIndex`, `renglonIndex`, `contenido`, `esMarcador` (boolean), `actualizadoEn`, `creadoEn` | Cambio **CR-01** · privado por usuario, exportable a Markdown |

---

## 8. Sistema de diseño visual exacto (fidelidad total a `./mockup/`)

**Directriz crítica de UI:** Inspeccioná `./mockup/index.html`, `./mockup/styles.css`, `./mockup/app.js` y `./mockup/webgl-stage.js` antes de escribir el CSS/componentes. Utilizá **Tailwind CSS + shadcn/ui** estilizados con los tokens exactos de **LUMEN** (y copiá `./mockup/assets/scene-01.jpg` .. `scene-05.jpg` a `public/scenes/`).

### Paleta base del Santuario (modo oscuro arquitectónico)
- Fondo Obsidiana: `#100D0A` (`--bg-obsidian`)
- Fondo Expreso (tarjetas/sidebar): `#16120E` / `#15110D` (`--bg-espresso`)
- Fondo Nogal: `#1E1914` (`--bg-walnut`)
- Tinta Marfil (primario): `#F4EFE6` (`--ink-ivory`)
- Arena (secundario): `#B6ABA0` (`--ink-sand`)
- Apagado (metadatos): `#857B70` (`--ink-muted`)
- Divisores Hairline: `rgba(244, 239, 230, 0.11)`
- Acento Firma Terracota: `#D86928` (hover `#E57838`)
- Brillo Ámbar: `#E5A962`

### Tipografía (Google Fonts via `next/font/google`)
- **Editorial (títulos, citas, cifras KPI, pliego de lectura):** `Cormorant Garamond` (400, 500, 600, 700 + italic)
- **Interfaz (UI, botones, formularios):** `Plus Jakarta Sans` (300, 400, 500, 600, 700)
- **Índices y contadores (`01 / 05`, `Renglón 01 / 06`, `1x`, `%`):** `JetBrains Mono` (400, 500)

### Variables exactas de las 4 Pieles Literarias
- **`.skin-marfil` (Marfil Clásico):** `--paper-outer: #EDE6D8`, `--paper-sheet: #FAF6EE`, `--paper-ink: #1D1915`, `--paper-muted: #6C6358`, `--paper-border: #DFD5C3`, `--paper-accent: #B85620`, `--spot-bg: rgba(216,105,40,0.13)`, `--spot-border: #D86928`
- **`.skin-sepia` (Sepia Pergamino):** `--paper-outer: #E4D5BC`, `--paper-sheet: #F1E5CE`, `--paper-ink: #2E2115`, `--paper-muted: #735D46`, `--paper-border: #D4C0A0`, `--paper-accent: #9A5220`, `--spot-bg: rgba(166,92,34,0.16)`, `--spot-border: #A65C22`
- **`.skin-nocturna` (Tinta Nocturna):** `--paper-outer: #100D0A`, `--paper-sheet: #191511`, `--paper-ink: #EFE9DF`, `--paper-muted: #9A8F82`, `--paper-border: rgba(244,239,230,0.12)`, `--paper-accent: #E59256`, `--spot-bg: rgba(216,105,40,0.17)`, `--spot-border: #E59256`
- **`.skin-bosque` (Bosque Botánico):** `--paper-outer: #0E1612`, `--paper-sheet: #14201A`, `--paper-ink: #E8F0EB`, `--paper-muted: #8CA396`, `--paper-border: rgba(212,175,55,0.18)`, `--paper-accent: #D6AE58`, `--spot-bg: rgba(214,174,88,0.14)`, `--spot-border: #D6AE58`

### Componentes firma y calidad de interfaz
- **Píldora glassmorphism (`.arko-pill`)**: `rgba(17,14,10,0.72)` + `backdrop-filter: blur(20px) saturate(140%)` + borde `rgba(244,239,230,0.12)`.
- **Foco Óptico (`.optical-focus-active`)**: renglones no activos con `opacity: 0.27; filter: blur(2.2px); transform: scale(0.993)`; renglón `.is-spoken` con `opacity: 1; filter: blur(0); border-left: 3px solid var(--spot-border); transform: scale(1.01)`.
- **Cubiertas 3D (`.tactile-book`)**: perspectiva `1100px`, rotación `rotateY(-9deg) rotateX(3deg) translateY(-6px)` al hover con canto de hojas `#E5DEC9` / `#CFC5AE`.
- **Estados completos y accesibilidad**: carga (skeletons cálidos), vacío con acción de restablecer, error claro, confirmación modal (`AlertDialog`) para acciones irreversibles (baja de libro, ocultar disciplina, suspender usuario, eliminar nota), notificaciones *toast* discretas arriba a la derecha (jamás `window.alert`), responsive probado desde `360px` hasta `1920px`.

---

## 9. Requerimientos técnicos y puesta en marcha

| Capa | Tecnología | Carácter |
| :--- | :--- | :--- |
| Lenguaje | TypeScript (modo estricto) | Obligatorio |
| Framework | Next.js 15+ (App Router) | Obligatorio |
| API | REST con Route Handlers (`/api/*`) + Server Actions finas | Obligatorio |
| Estilos y UI | Tailwind CSS + shadcn/ui (adaptado a tokens LUMEN) | Obligatorio |
| Motor Espacial & Audio | WebGL GLSL 2.5D + fallback GPU · Web Speech API · Web Audio API | Obligatorio |
| Procesamiento PDF | `pdf-parse` (o `pdfjs-dist` en Node) + almacenamiento local `./storage/pdfs` en dev / S3-R2 configurable en prod | Obligatorio |
| Base de datos | SQLite (`@libsql/client` archivo local) en dev · Turso (libSQL) en prod | Obligatorio |
| ORM y migraciones | Drizzle ORM + `drizzle-kit` | Obligatorio |
| Validación | Zod (esquemas compartidos cliente/servidor) | Obligatorio |
| Autenticación | Cookie `httpOnly` firmada (HMAC-SHA256 / JWT) + `bcryptjs` | Obligatorio |
| Hosting | Vercel + Turso | Obligatorio |

**Puesta en marcha local obligatoria (sin pasos manuales adicionales):**
```bash
pnpm install
cp .env.example .env
pnpm run db:migrate
pnpm run db:seed
pnpm run dev
```

Variables mínimas en `.env.example`:
- `DATABASE_URL=file:./local.db`
- `DATABASE_AUTH_TOKEN=` (solo para Turso en producción)
- `AUTH_SECRET=lumen-dev-secret-cambiar-en-produccion-min-32-chars`
- `STORAGE_DIR=./storage/pdfs`
- `MAX_STORAGE_GB=10`
- `NEXT_PUBLIC_ALLOW_DEMO_LOGIN=true`

---

## 10. Pautas arquitectónicas por capas

**Principio rector:** **Cada regla de negocio vive en un único lugar: `src/services/*`.**

| Capa | Ubicación sugerida | Responsabilidad | Prohibición |
| :--- | :--- | :--- | :--- |
| **Acceso a datos** | `src/db/schema.ts`, `src/db/index.ts`, `drizzle/` | Esquema Drizzle, migraciones y conexión SQLite/Turso | Sin reglas de negocio |
| **Esquemas y errores** | `src/lib/schemas/*`, `src/lib/errors.ts`, `src/lib/format.ts` | Zod compartido, clase `ApiError(status, code, message, details)` y formateadores únicos | Sin lógica HTTP |
| **Servicios** | `src/services/*.service.ts` (`auth`, `usuarios`, `disciplinas`, `ingesta`, `libros`, `progreso`, `notas`, `santuario`) | Validan con Zod, verifican rol RBAC, aplican reglas de negocio (con comentario citando `RF-*` o `Regla N`), abren transacciones y devuelven DTOs limpios | No conocen `NextRequest`, cookies ni JSX |
| **Adaptadores** | `src/app/api/**/route.ts`, `src/actions/*.ts`, `src/lib/api-handler.ts` | Envoltorio común que resuelve sesión desde DB, parsea body/params, llama al servicio y traduce `ApiError` al JSON estándar | No duplican validaciones ni reglas |
| **Interfaz** | `src/app/**`, `src/components/**` | Server Components para lectura con estado en URL + Client Components pequeños para WebGL, Atril, Lector, Audio y Modales | Nunca reemplazan controles del servidor |

### Sesión y seguridad en 3 barreras
1. `src/middleware.ts`: redirige a `/login` si falta la cookie de sesión en `/biblioteca/*`, `/lector/*` y `/perfil`.
2. Layouts/Pages privadas (Server Components): llaman a `getCurrentUser()` (consulta real en DB) y verifican `activo === true` y rol.
3. Cada función en `src/services/*`: recibe `actor: AuthUser` y exige rol (`requireAdmin(actor)`) lanzando `403 SIN_PERMISO` si no corresponde.

### Seed mediante servicios (`src/db/seed.ts`)
El script `pnpm run db:seed` crea el primer administrador (`laura@lumen.editorial`) y luego inserta usuarios, disciplinas, los **6 volúmenes editoriales del mockup** (con capítulos y renglones reales completos), progreso inicial y notas de ejemplo **invocando los mismos servicios** de la aplicación (siendo además idempotente si se vuelve a correr).

---

## 11. Especificación completa de la API REST (`/api/*`)

### 11.1 Convenciones
- JSON en `camelCase` (`Content-Type: application/json`), salvo subida binaria de bloques (`application/octet-stream` o `multipart/form-data`).
- Cookie `httpOnly`, `SameSite=Lax`, `Secure` en producción.
- Paginación estándar (`page`, `pageSize` defecto 20, máx 100):
  ```json
  { "data": [], "page": 1, "pageSize": 20, "total": 6 }
  ```
- Error estándar único:
  ```json
  {
    "error": {
      "code": "VALIDACION",
      "message": "Hay campos con errores.",
      "details": [{ "campo": "titulo", "mensaje": "Es obligatorio." }]
    }
  }
  ```

### 11.2 Resumen de endpoints (29 rutas)

| Método | Ruta | Rol | Requerimiento |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Público | RF-U1 |
| `POST` | `/api/auth/logout` | Ambos | RF-U1 |
| `GET` | `/api/auth/me` | Ambos | RF-U1 |
| `PUT` | `/api/auth/password` | Ambos | RF-U3 |
| `GET` | `/api/usuarios` | Admin | RF-U2 |
| `POST` | `/api/usuarios` | Admin | RF-U2 |
| `PATCH` | `/api/usuarios/[id]` | Admin | RF-U2 |
| `POST` | `/api/usuarios/[id]/reset-password` | Admin | RF-U2 |
| `GET` | `/api/disciplinas` | Público / Ambos | RF-C4 |
| `POST` | `/api/disciplinas` | Admin | RF-C4 |
| `PATCH` | `/api/disciplinas/[id]` | Admin | RF-C4 |
| `GET` | `/api/libros` | Público / Ambos | RF-C1, RF-C2 |
| `GET` | `/api/libros/[id]` | Público / Ambos | RF-L2, RF-L3 |
| `PATCH` | `/api/libros/[id]` | Admin | RF-C3 |
| `GET` | `/api/libros/[id]/contenido` | Público / Ambos | RF-L2, RF-L3 |
| `POST` | `/api/libros/[id]/lectura` | Ambos | Regla 11 |
| `POST` | `/api/ingesta/iniciar` | Admin | RF-I1 |
| `PUT` | `/api/ingesta/[token]/bloques/[indice]` | Admin | RF-I1 |
| `POST` | `/api/ingesta/[token]/finalizar` | Admin | RF-I2, RF-I3 |
| `POST` | `/api/ingesta/simular` | Admin | RF-I2 (Demo 285 MB) |
| `GET` | `/api/progreso` | Ambos | RF-B1 |
| `GET` | `/api/progreso/[libroId]` | Ambos | RF-L3 |
| `PUT` | `/api/progreso/[libroId]` | Ambos | RF-L3 |
| `GET` | `/api/libros/[id]/notas` | Ambos | RF-N1 |
| `POST` | `/api/libros/[id]/notas` | Ambos | RF-N1 |
| `PATCH` | `/api/notas/[notaId]` | Ambos | RF-N1 |
| `DELETE` | `/api/notas/[notaId]` | Ambos | RF-N1 |
| `GET` | `/api/libros/[id]/notas/exportar` | Ambos | RF-N2 (`.md`) |
| `GET` | `/api/santuario` | Ambos | RF-B1, RF-B2 |

### 11.3 Contratos clave
- **Ingesta en 20 bloques (`POST /api/ingesta/iniciar` → `PUT .../bloques/[indice]` → `POST .../finalizar`):**
  1. `iniciar` recibe `{ nombreArchivo, tamanoBytes, totalBloques: 20 }`, valida `.pdf` y `<= 500 MB`, devuelve `{ token, totalBloques }`.
  2. `bloques/[indice]` recibe el binario del fragmento `0..19`, lo persiste temporalmente y marca el bloque en `sesiones_subida_pdf` (idempotente para reintentos). Devuelve `{ indice, recibidos, totalBloques, porcentaje }`.
  3. `finalizar` recibe `{ titulo, autor, subtitulo?, disciplinaId, pielPredeterminada }`, verifica 20/20 bloques, ensambla el PDF, extrae texto/capítulos/oraciones, calcula páginas/duración estimada y en **una sola transacción** crea el libro y sus renglones. Devuelve `201` con el libro creado listo para abrir en `/lector/[id]`.
- **Santuario (`GET /api/santuario`):** devuelve `{ usuario, continuarLectura, recientes, kpisAdmin }` donde `kpisAdmin` es `null` para rol `lector` y `{ volumenes, disciplinasActivas, lectoresActivos, almacenamientoGb, cuotaGb, alertaCuota }` para rol `admin`.
- **Exportar Notas (`GET /api/libros/[id]/notas/exportar`):** responde `Content-Type: text/markdown; charset=utf-8` y `Content-Disposition: attachment; filename="notas-<slug>.md"` con las citas y notas del usuario autenticado.

### 11.4 Códigos de error estándar

| HTTP | `code` | Significado |
| :--- | :--- | :--- |
| 400 | `JSON_INVALIDO` | Cuerpo mal formado |
| 401 | `NO_AUTENTICADO` | Falta sesión o usuario inactivo |
| 401 | `CREDENCIALES_INVALIDAS` | Email/contraseña incorrectos o cuenta suspendida |
| 403 | `SIN_PERMISO` | Rol insuficiente o intento de acceder a notas ajenas |
| 404 | `NO_ENCONTRADO` | Recurso inexistente |
| 409 | `EMAIL_DUPLICADO` | Correo ya registrado |
| 409 | `DISCIPLINA_DUPLICADA` | Nombre de disciplina repetido |
| 409 | `DISCIPLINA_EN_USO` | Se intenta desactivar disciplina con libros activos |
| 409 | `BLOQUES_INCOMPLETOS` | Se intenta finalizar una ingesta sin los 20 bloques |
| 422 | `VALIDACION` | Error de esquema Zod (`details` por campo) |
| 422 | `ARCHIVO_NO_VALIDO` | No es PDF o supera 500 MB |
| 422 | `PDF_SIN_TEXTO_EXTRAIBLE` | PDF corrupto o sin capa de texto legible |
| 422 | `CONTRASENA_ACTUAL_INCORRECTA` | Cambio de clave rechazado |
| 422 | `OPERACION_SOBRE_SI_MISMO` | Admin intenta suspenderse o quitarse rol |
| 500 | `ERROR_INTERNO` | Falla inesperada (log en servidor, nunca detalle al cliente) |

---

## 12. Datos iniciales (`db:seed`), orden de construcción y verificación final

### Datos de prueba obligatorios en `src/db/seed.ts`
1. **Usuarios (4, mismos del mockup):**
   - `laura@lumen.editorial` / `LumenAdmin2026!` — **Laura Méndez** (`admin`, activa)
   - `pablo@lumen.editorial` / `LumenLector2026!` — **Pablo Ruiz** (`lector`, activo)
   - `sofia@lumen.editorial` / `LumenLector2026!` — **Sofía Alarcón** (`lector`, activa)
   - `martin@lumen.editorial` / `LumenLector2026!` — **Martín Herrera** (`lector`, suspendido)
2. **Disciplinas (6):** *Arquitectura*, *Inteligencia Artificial*, *Diseño Editorial*, *Literatura*, *Filosofía*, *Historia*.
3. **Obras editoriales (6, fieles a `./mockup/app.js`):**
   - *La Geometría del Silencio* (Clara Valenzuela · Arquitectura · 412 págs · 185 MB · 7h 20m · piel `marfil`)
   - *Mentes Sintéticas y Lenguaje* (Dr. Mateo Salgado · Inteligencia Artificial · 528 págs · 214 MB · 9h 15m · piel `nocturna`)
   - *Tratado de la Tipografía Viva* (Elena K. Bresson · Diseño Editorial · 340 págs · 268 MB · 6h 05m · piel `sepia`)
   - *Cartas desde el Jardín de Invierno* (Julián Santoro · Literatura · 276 págs · 94 MB · 5h 10m · piel `bosque`)
   - *Ética de la Atención Plena* (Sofía Alarcón · Filosofía · 388 págs · 142 MB · 6h 50m · piel `marfil`)
   - *Atlas de Bibliotecas Perdidas* (H. R. Lindqvist · Historia · 610 págs · 312 MB · 11h 40m · piel `sepia`)
4. **Progreso inicial y Notas CR-01:** Progreso guardado para Laura y Pablo en *La Geometría del Silencio* (renglón 3) y al menos 2 notas de ejemplo para demostrar la exportación Markdown desde el primer arranque.

### Orden de implementación recomendado dentro de tu ejecución one-shot
1. **Scaffold y Assets:** Inicializar Next.js + TypeScript + Tailwind + shadcn/ui + Drizzle + Zod + bcryptjs + pdf-parse; copiar `./mockup/assets/scene-01.jpg`..`scene-05.jpg` a `public/scenes/`; configurar `.env.example`, `globals.css` con todos los tokens y las 4 pieles de LUMEN.
2. **Base de datos y Capa de Servicios:** Crear `src/db/schema.ts`, migración inicial (`drizzle-kit`), `src/lib/errors.ts`, `src/lib/auth.ts`, `src/lib/schemas/*` y todos los servicios en `src/services/*` con transacciones y comentarios de trazabilidad (`RF-*` / `Regla N`).
3. **API REST y Seed:** Implementar las 29 rutas en `src/app/api/**` usando el wrapper común `apiHandler`, más `src/db/seed.ts` usando los servicios.
4. **Frontend Editorial Fiel al Mockup:**
   - Portada `/` (`SpatialWebGLStage` con WebGL + fallback GPU, píldoras flotantes, Modo Película, Manifiesto, Acervo Dual, Atril en Vivo, Ingeniería, FAQ).
   - Acceso `/login` y `/perfil`.
   - Lector Santuario `/lector/[id]` (4 pieles, Foco Óptico, motor dual Web Speech + cadencia, Web Audio Sala, atajos de teclado, panel y exportación de Notas CR-01).
   - Espacio Interno `/biblioteca` (layout sidebar/móvil, *Mi Santuario* con retome y KPIs Admin, *Acervo Completo*, *Disciplinas*, *Usuarios y Permisos*) y Modal de Ingesta PDF en 20 bloques con preview en vivo.
5. **README y Verificación Automática Obligatoria:**
   - Generar `README.md` con descripción, arquitectura, variables de entorno, usuarios de prueba y comandos de arranque.
   - Ejecutar `pnpm run db:migrate`, `pnpm run db:seed`, `npx tsc --noEmit` y `pnpm run build`.
   - Levantar el servidor y verificar mediante pruebas rápidas que: (a) un `lector` recibe `403` en `/api/usuarios` y `/api/ingesta/iniciar`; (b) un usuario suspendido (`martin@lumen.editorial`) recibe `401` al intentar ingresar; (c) el flujo de ingesta en 20 bloques publica un libro atómicamente y abre en `/lector/[id]`; (d) progreso y notas CR-01 persisten y exportan `.md` correctamente.

**Comenzá ahora mismo a construir el proyecto LUMEN completo siguiendo esta especificación.**
