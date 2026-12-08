# GESTIÓN DE DESARROLLO DE SOFTWARE
**Unidad N.º 3 · Alcance, interesados y condiciones del proyecto**

# TRABAJO PRÁCTICO N.º 2
## Interesados, Alcance y Condiciones del Proyecto

| Campo | Detalle |
| :--- | :--- |
| **Proyecto / TFI** | LUMEN — Biblioteca Personal Editorial y Audiolibro con Foco Óptico |
| **Fecha** | Diciembre de 2026 |

| PUNTO DE PARTIDA · TP N.º 1 |
| :--- |
| **Objetivo general:** lograr que administradores y lectores habiten, organicen y disfruten su acervo bibliográfico PDF de manera fluida, ergonómica e inmersiva mediante **LUMEN**, una aplicación web editorial con roles, ingesta fraccionada de PDFs pesados, cuatro pieles literarias y audiolibro con foco óptico.<br>**Objetivos específicos:** **OE1** Portada arquitectónica 2.5D, catálogo dual y roles (RBAC) · **OE2** Ingesta fraccionada de PDFs pesados (hasta 500 MB) y maquetación automática · **OE3** Lector editorial con 4 pieles literarias, atajos y retome exacto · **OE4** Audiolibro sincronizado con foco óptico renglón por renglón y ambiente acústico · **OE5** Espacio interno (`/biblioteca`), diseño híbrido adaptativo PC/Móvil y disponibilidad. |

---

## 1. Registro de interesados

| Interesado | Rol en el proyecto | Expectativa concreta | Objetivos |
| :--- | :--- | :--- | :--- |
| **Administrador / Curador del Acervo (Patrocinador)** | Propietario de la biblioteca personal; valida el alcance, carga PDFs pesados, define disciplinas, asigna pieles predeterminadas y administra permisos de acceso. | Subir volúmenes de hasta 500 MB sin que se congele el navegador, ver la maquetación previa en vivo, controlar el almacenamiento (GB), gestionar disciplinas y alternar permisos de lectores en un clic. | OE1 a OE5 |
| **Lectores Registrados / Invitados** | Personas autorizadas con cuenta propia (rol *Lector*) que acceden a la biblioteca privada para leer y escuchar obras. | Disfrutar de una lectura sin fatiga visual eligiendo cualquiera de las 4 pieles literarias, escuchar libros con foco óptico iluminado renglón por renglón y retomar exactamente donde dejaron la última sesión. | OE1, OE3, OE4, OE5 |
| **Desarrollador / Equipo de Desarrollo** | Diseña la arquitectura, implementa el motor WebGL 2.5D, la carga por *chunks* de PDFs, el lector con foco óptico, el motor de voz/sala y despliega la aplicación. | Contar con el prototipo visual validado (LUMEN), reglas claras de permisos RBAC, especificaciones de las 4 pieles y criterios medibles para ingesta de PDFs y sincronización de audio. | OE1 a OE5 |
| **Proveedores Cloud y Almacenamiento de Objetos** | Proveen el alojamiento web, la base de datos relacional y el almacenamiento seguro de los PDFs fraccionados. | Operar dentro de las capas gratuitas o económicas acordadas, protegiendo la privacidad del acervo mediante HTTPS/SSL y manteniendo estabilidad operativa. | OE2, OE5 |

### Matriz de poder e interés

| | **INTERÉS BAJO** | **INTERÉS ALTO** |
| :--- | :--- | :--- |
| **PODER ALTO** | **Mantener satisfecho**<br>*Sin interesados en este cuadrante*<br>Al tratarse de una biblioteca personal/privada a medida, quien financia y aprueba el diseño es también el curador y usuario principal del sistema. | **Gestionar de cerca**<br>*Administrador / Curador del Acervo · Equipo de Desarrollo*<br>Definen y validan el diseño editorial LUMEN, la ingesta fraccionada de PDFs pesados, las 4 pieles literarias, el foco óptico con voz y la separación estricta de roles. |
| **PODER BAJO** | **Monitorear**<br>*Proveedores Cloud y Almacenamiento de Objetos*<br>Se monitorean cuotas de almacenamiento (GB), ancho de banda para *chunks*, latencia de apertura, uptime del servidor y respaldos automáticos. | **Mantener informados**<br>*Lectores Registrados / Invitados*<br>Participan en pruebas de usabilidad móvil y escritorio para validar la comodidad visual de las 4 pieles, la cadencia de voz y el retome de lectura. |

---

## 2. Documento de alcance

El proyecto entrega la versión 1.0 completamente funcional de **LUMEN**, cubriendo de punta a punta los cinco objetivos específicos establecidos en el TP N.º 1 y reflejando fielmente la experiencia diseñada en el prototipo editorial.

### 2.1 Inclusiones

| Entregable | Qué incluye la primera versión (v1.0) | Objetivos |
| :--- | :--- | :--- |
| **Portada Arquitectónica 2.5D (WebGL) y Manifiesto Editorial** | Recorrido espacial continuo por **5 estancias** (*El umbral de piedra*, *La galería de volúmenes*, *La mesa redonda*, *El atril acústico* y *El santuario privado*) con motor WebGL GLSL (proyección de profundidad, motas de polvo cálidas y respaldo automático en capas GPU), riel lateral de estancias, **Modo Película** manos libres, prueba de atmósfera de pieles en la parada 3 y manifiesto con iluminación progresiva al hacer scroll. | OE1 |
| **Autenticación (`/login`) y Gobierno por Roles (RBAC)** | Pantalla de acceso dividida con cita editorial, validación de credenciales y diferenciación estricta de permisos entre **Administrador** (ingesta de PDFs, gestión de disciplinas, KPIs de almacenamiento y administración de usuarios) y **Lector** (experiencia limpia enfocada en lectura, audiolibro y seguimiento personal). | OE1, OE5 |
| **Catálogo Dual del Acervo y Taxonomía de Disciplinas** | Explorador del acervo en portada e interior con selector de vista **Carta Editorial** (índices numerados, metadatos de tamaño PDF/audio y miniaturas ovaladas) y **Cubiertas 3D Táctiles** (lomo, textura y acentos). Incluye buscador en tiempo real por título/autor/temática, ordenamiento (*recientes*, *más escuchados*, *título A–Z*, *extensión*) y píldoras de disciplinas activas con alta rápida para Administradores. | OE1 |
| **Módulo de Ingesta Fraccionada de PDFs Pesados (hasta 500 MB)** | Modal exclusivo de Administrador con carga de archivos PDF reales dividida en **20 bloques paralelos (*chunks*)**, matriz visual de progreso, extracción semántica de capítulos y oraciones, carga de metadatos (título, autoría, disciplina), selección de **piel literaria predeterminada** y **previsualización en tiempo real del pliego** antes de publicar y abrir la obra. | OE2 |
| **Lector Editorial de Reposo Visual (Atril en Vivo + Pantalla Completa)** | Pliego editorial con tipografía *Cormorant Garamond*, letra capitular y márgenes áureos, disponible tanto en el **Atril Interactivo en Vivo** (sección demostrativa en portada) como en el **Lector Santuario a Pantalla Completa** (`/lector/[id]`). Permite alternar en vivo las **4 pieles literarias** (*Marfil Clásico*, *Sepia Pergamino*, *Tinta Nocturna* y *Bosque Botánico*), escalar tipografía (`A-`/`A+`), ver progreso superior, usar atajos de teclado (`Espacio`, `↑/↓`, `F`, `Esc`) y guardar el renglón exacto para retomar. | OE3 |
| **Motor de Audiolibro Sincronizado con Foco Óptico y Ambiente de Sala** | Narración renglón por renglón con *Web Speech API* y temporizador inteligente de respaldo, velocidades `0.85x`, `1x`, `1.25x` y `1.5x`, modo lectura guiada en silencio, consola flotante con ecualizador acústico, **Foco Óptico activable** (halo ámbar nítido en la oración activa y desenfoque suave de $2,2\text{ px}$ en las líneas vecinas) y sintetizador **Ambiente Acústico de Sala** (*Web Audio API*, ruido marrón cálido sin archivos de audio externos). | OE4 |
| **Espacio Interno (`/biblioteca`) y Diseño Híbrido Adaptativo** | Panel privado con barra lateral fija en escritorio y cabecera/pestañas táctiles en móvil. Incluye 4 secciones: **Mi Santuario** (saludo, tarjeta *Continuar lectura* con retome al renglón exacto, KPIs de volúmenes, disciplinas, lectores activos y GB de acervo solo para Admin, y ediciones recientes), **Acervo Completo**, **Disciplinas** (crear/activar/ocultar) y **Usuarios y Permisos** (solo Admin: alternar rol y activar/suspender cuentas). | OE5 |

### 2.2 Lineamientos de Diseño UI/UX (Escritorio vs. Móvil)

Para honrar la estética editorial de **LUMEN** tanto en sesiones de curaduría profunda (PC) como en lectura/escucha cotidiana (celular), la interfaz aplica un enfoque **híbrido adaptativo**:

* **Vista Escritorio (Curaduría, Recorrido Inmersivo y Estudio Panorámico):**
  * *Portada:* Píldora flotante superior con navegación *scroll-spy*, píldora utilitaria derecha (Ambiente de Sala, Rol, `+ Cargar PDF`, Acceso) y riel vertical de estancias sobre el lienzo WebGL 2.5D.
  * *Espacio Interno (`/biblioteca`):* Barra lateral izquierda fija (`Sidebar`) con acceso a *Mi Santuario*, *Acervo Completo*, *Disciplinas*, *Usuarios y Permisos* y botón destacado `+ Subir PDF Pesado`.
  * *Modal de Ingesta dividido:* A la izquierda, dropzone fraccionado en 20 bloques y metadatos; a la derecha, selector de las 4 pieles con previsualización en vivo del pliego.
* **Vista Móvil (Lectura Táctil y Audiolibro en Movimiento):**
  * *Navegación limpia:* Menú desplegable compacto en portada y cabecera fija con pestañas horizontales deslizables en `/biblioteca`.
  * *Lector Santuario táctil:* Pliego optimizado a una columna con márgenes respirables, toque directo sobre cualquier renglón para mover el foco óptico y consola inferior compacta de audiolibro accesible con el pulgar.
  * *Notificaciones discretas:* Pila de *toasts* superiores sin ventanas emergentes bloqueantes (`alert`) que nunca tapan la consola de audio.

### 2.3 Exclusiones explícitas

*Exclusión definitiva:* descartada por contradecir la privacidad/filosofía del proyecto o generar costos externos innecesarios. *Exclusión pospuesta (Futuro Alcance):* no entra en v1.0 para proteger el plazo de 10 semanas, pero queda documentada para v1.1 / v2.0.

| Qué NO incluye | Tipo | Aclaración |
| :--- | :--- | :--- |
| **Tienda comercial, pasarela de pagos o venta de libros** | Definitiva | LUMEN es una biblioteca personal/privada para el acervo propio del usuario, no un comercio electrónico. |
| **Red social pública, reseñas abiertas o rankings entre lectores** | Definitiva | La experiencia prioriza el silencio visual, la privacidad y el recogimiento editorial sin ruido social. |
| **Voces neuronales pagas por carácter (ElevenLabs / Cloud TTS pago)** | Pospuesta | Para mantener costo \$0 de síntesis, v1.0 utiliza *Web Speech API* nativa con respaldo inteligente de cadencia. La integración opcional con APIs neuronales queda para v2.0. |
| **Soporte nativo de archivos EPUB, MOBI o PDFs protegidos con DRM** | Pospuesta | La versión 1.0 se especializa en archivos PDF sin DRM mediante ingesta por bloques. Otros formatos editoriales quedan para v1.1. |
| **OCR avanzado sobre libros antiguos escaneados como imagen pura** | Pospuesta | En v1.0 la tokenización opera sobre PDFs con capa de texto extraíble; el OCR neuronal para escaneos sin texto queda para v1.1. |
| **Aplicaciones nativas separadas en Google Play / App Store** | Pospuesta | El acceso móvil se resuelve con la misma base web adaptativa instalable sin costos de tiendas. |

---

## 3. Criterios de aceptación

| N.º | Criterio de aceptación | Cómo se verifica (dato u observación concreta) | Objetivo |
| :--- | :--- | :--- | :--- |
| **CA1** | La portada ejecuta el recorrido arquitectónico de 5 estancias (WebGL o respaldo GPU), el login valida credenciales y aplica permisos diferenciados (*Admin* vs. *Lector*), y el catálogo filtra/ordena en ambas vistas (*Carta Editorial* y *Cubiertas 3D*). | Prueba funcional con 2 roles y 6 obras base: las 5 paradas y el Modo Película operan con fluidez; el rol *Lector* no accede a *Usuarios* ni a *Subir PDF*; la búsqueda y filtros responden en $< 200\text{ ms}$ en ambas vistas. | OE1 |
| **CA2** | El Administrador puede subir un PDF pesado (hasta 500 MB) en 20 bloques paralelos sin bloquear la UI, previsualizar el pliego en las 4 pieles, publicarlo en el catálogo y abrir su primer capítulo de inmediato. | Prueba controlada con 10 PDFs (de 20 MB a 500 MB): matriz de 20 bloques completada al 100 %, obra visible al instante en el catálogo y apertura del lector en $< 1\text{ s}$. | OE2 |
| **CA3** | Tanto el Atril en Vivo como el Lector Santuario a Pantalla Completa aplican las 4 pieles literarias (*Marfil*, *Sepia*, *Nocturna*, *Bosque*), escalan tipografía (`A-`/`A+`), responden a atajos de teclado y guardan el renglón exacto de lectura. | Recorrido de prueba sobre 6 volúmenes cambiando pieles, tamaño de fuente y cerrando/reabriendo la sesión: 100 % de persistencia del renglón en la tarjeta *Continuar lectura*. | OE3 |
| **CA4** | El motor de audiolibro narra renglón por renglón sincronizado con el Foco Óptico (halo ámbar + desenfoque periférico), soporta velocidades `0.85x–1.5x`, modo silencio y activa/detiene el Ambiente Acústico de Sala sin archivos externos. | Prueba de 12 sesiones de escucha en Atril y Pantalla Completa (clic directo en renglón, cambio de velocidad y toggle de Sala): 100 % de sincronía texto-voz y autoscroll centrado. | OE4 |
| **CA5** | El espacio interno (`/biblioteca`) muestra KPIs actualizados en tiempo real para Admin, permite activar/ocultar disciplinas y suspender/cambiar roles de usuarios, funciona en PC/móvil y mantiene $\ge 99,5\%$ de uptime mensual. | Verificación de cambios en vivo (subir PDF actualiza GB y volúmenes; ocultar disciplina la retira del filtro) en escritorio y celular, más reporte de monitor externo $\ge 99,5\%$. | OE5 |

---

## 4. Supuestos y restricciones

### 4.1 Supuestos (lo que damos por cierto para planificar)
* **S1.** Los archivos PDF cargados por el Administrador son legales/propios y contienen capa de texto extraíble (no protegidos con DRM ni escaneos ilegibles).
* **S2.** Los usuarios acceden desde navegadores modernos (Chrome, Edge, Firefox o Safari) con soporte para *Web Audio API*, *Web Speech API* y aceleración gráfica estándar.
* **S3.** Las escenas arquitectónicas base del recorrido 2.5D y la identidad tipográfica (*Cormorant Garamond*, *Plus Jakarta Sans*, *JetBrains Mono*) ya están aprobadas a partir del prototipo LUMEN.
* **S4.** Los usuarios cuentan con conexión a Internet para ingerir PDFs y sincronizar su progreso de lectura entre dispositivos.

### 4.2 Restricciones (límites fijos del proyecto)
* **R1. Tiempo:** La primera versión operativa (v1.0) debe completarse en un cronograma acotado de **10 semanas** de desarrollo.
* **R2. Presupuesto:** Proyecto de costo nulo o mínimo (*Free Tier* en hosting cloud, almacenamiento de objetos económico y \$0 en APIs de voz pagas).
* **R3. Privacidad y Seguridad:** El acervo bibliográfico y las cuentas de lectores son estrictamente privados; el acceso requiere autenticación segura y control de roles (RBAC) validado en backend.
* **R4. Única base de código adaptativa:** Aplicación web responsive para escritorio y móvil con respaldo automático GPU si el dispositivo no soporta WebGL.

---

## 5. Riesgos identificados de manera informal

| N.º | Situación que complicaría el proyecto | Objetivo afectado |
| :--- | :--- | :--- |
| **RI1** | **Inconsistencias en la estructura interna de PDFs pesados:** documentos con columnas múltiples, encabezados repetidos o codificaciones atípicas que dificulten la tokenización limpia en capítulos y renglones. | OE2 |
| **RI2** | **Desborde del alcance (*scope creep*):** incorporar durante el desarrollo funciones no pactadas (soporte EPUB/MOBI con DRM, OCR de escaneos, voces neuronales pagas) retrasando los módulos centrales. | OE1 a OE5 |
| **RI3** | **Desincronización o diferencias de *Web Speech API* entre navegadores:** pausas inesperadas, falta de voces en español o disparo irregular del evento `onend` en ciertos navegadores móviles/escritorio. | OE4 |
| **RI4** | **Bajo rendimiento gráfico del recorrido WebGL 2.5D en dispositivos modestos:** caídas de FPS en celulares o notebooks sin GPU dedicada al transicionar entre las 5 estancias. | OE1, OE5 |
| **RI5** | **Límites de almacenamiento o cortes de red durante la subida de PDFs de 200–500 MB:** interrupciones parciales de bloques (*chunks*) o agotamiento de cuota gratuita de almacenamiento cloud. | OE2, OE5 |

---

## 6. Revisión cruzada y validación de reglas de negocio

| Pregunta de la revisión | Qué se observó en el análisis | Qué se ajustó / precisó en este documento |
| :--- | :--- | :--- |
| **¿Qué sucede si un navegador no tiene voces TTS o falla `speechSynthesis`?** | Si el foco óptico dependiera exclusivamente del evento `onend` de la voz, la lectura guiada se congelaría en navegadores restrictivos. | Se estableció en OE4 y CA4 un **motor dual con temporizador inteligente de cadencia** (calculado por longitud de oración y velocidad) más un **modo silencioso guiado** (`Voz: OFF`). |
| **¿Qué ocurre si el dispositivo del lector no soporta WebGL?** | La portada arquitectónica podría quedar en negro o trabar el scroll en equipos sin aceleración WebGL. | Se fijó en OE1 y R4 un **respaldo automático en capas GPU** que preserva la transición fluida de las 5 estancias sin degradar la experiencia. |
| **¿Cómo evitar que un Lector altere el catálogo o vea datos de otros usuarios?** | Mostrar botones administrativos deshabilitados sin validación real en servidor expondría la integridad del acervo. | Se definió **RBAC estricto en backend y frontend (CA1/CA5)**: las rutas de ingesta PDF, gestión de disciplinas y administración de usuarios validan el rol `admin` en servidor. |

---

## 7. Reflexión sobre el uso de IA

En esta instancia la inteligencia artificial ayudó a delimitar con claridad las fronteras entre la versión 1.0 de **LUMEN** y las exclusiones pospuestas (como EPUB con DRM, OCR sobre imágenes y voces neuronales pagas), además de anticipar riesgos reales de ejecución en navegador —como la heterogeneidad de *Web Speech API* y el rendimiento de WebGL— proponiendo salvaguardas concretas desde la definición del alcance.
