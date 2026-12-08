# GESTIÓN DE DESARROLLO DE SOFTWARE
**Unidad N.º 2 · Del problema a la propuesta de proyecto**

# TRABAJO PRÁCTICO N.º 1
## Problema, Propuesta y Objetivos

| Campo | Detalle |
| :--- | :--- |
| **Proyecto / TFI** | LUMEN — Biblioteca Personal Editorial y Audiolibro con Foco Óptico |
| **Área de Aplicación** | Gestión de Acervo Bibliográfico Personal/Privado, Lectura Digital Ergonométrica, Maquetación Editorial Automatizada y Accesibilidad Auditiva |
| **Fecha de Inicio Documental** | Diciembre de 2026 |

---

## 1. Análisis del problema u oportunidad

Quienes administran una biblioteca personal o privada de libros digitales, tratados académicos, monografías ilustradas y documentos extensos en formato PDF enfrentan cotidianamente una experiencia de lectura fría, lenta y fragmentada. Los archivos PDF de gran tamaño (entre 100 MB y 500 MB) suelen congelar el navegador o demorar minutos en abrirse; los visores convencionales ofrecen fondos blancos estridentes que provocan fatiga visual tras pocos minutos; la organización por carpetas locales dificulta filtrar por disciplinas, autoría o extensión; y quienes desean escuchar sus libros mientras descansan la vista deben recurrir a herramientas externas desconectadas que pierden la sincronización con el texto.

El síntoma visible es la fricción y el abandono de la lectura digital prolongada («esperar a que cargue un PDF pesado», «cansancio ocular por pantallas brillantes y mala tipografía», «perder el renglón exacto donde quedó la lectura anterior», «no poder alternar entre leer y escuchar en la misma interfaz» y «carecer de control sobre qué personas acceden al acervo y quién puede publicar obras»). La **causa de fondo** es que **no existe una plataforma web de biblioteca personal que unifique la ingesta fraccionada de PDFs pesados sin latencia, la maquetación editorial automática en pieles de reposo óptico, la lectura sincronizada con audiolibro y foco óptico renglón por renglón, y el gobierno privado del acervo mediante roles de Administrador y Lector**.

* **A quién afecta:** Al propietario/administrador de una biblioteca personal o privada que necesita curar, maquetar y organizar volúmenes PDF extensos por disciplinas; y a los lectores invitados o miembros autorizados que buscan habitar un espacio silencioso y ergonómico para leer, escuchar y retomar sus obras desde cualquier dispositivo.
* **Resultados esperados:** Que el Administrador pueda cargar **archivos PDF pesados (hasta 500 MB)** mediante **transmisión fraccionada en 20 bloques paralelos**, previsualizar el pliego editorial en vivo eligiendo una de las **4 pieles literarias** (*Marfil Clásico*, *Sepia Pergamino*, *Tinta Nocturna* y *Bosque Botánico*) y publicar la obra instantáneamente en el catálogo; que cualquier usuario recorra una **portada arquitectónica interactiva 2.5D** (con 5 estancias y *Modo Película*), explore el **acervo en vista dual** (*Carta Editorial* y *Cubiertas 3D Táctiles*) con búsqueda y filtros por disciplina, pruebe obras en el **Atril Interactivo en Vivo** o abra el **Lector Santuario a Pantalla Completa**; que active el **Audiolibro Sincronizado con Foco Óptico renglón por renglón** (halo ámbar sobre la oración activa, desenfoque suave periférico, control de cadencia `0.85x–1.5x` y **Ambiente Acústico de Sala**); y que gestione su progreso desde un **Espacio Interno (`/biblioteca`)** con retome exacto de renglón, métricas de almacenamiento y gobierno de roles (**Administrador** / **Lector**).
* **Beneficios de fondo:** Eliminación de tiempos de espera al abrir volúmenes PDF de cientos de megabytes, reducción sustancial de la fatiga visual en sesiones largas, continuidad perfecta entre lectura visual y escucha guiada, y preservación ordenada y privada del acervo bibliográfico personal.

---

## 2. Objetivo general

Lograr que administradores y lectores habiten, organicen y disfruten su acervo bibliográfico en formato PDF de manera fluida, ergonómica e inmersiva mediante **LUMEN**, una aplicación web editorial con control de acceso por roles (*Administrador* y *Lector*), portada arquitectónica 2.5D, ingesta fraccionada de PDFs pesados (hasta 500 MB en 20 bloques paralelos) con maquetación automática en cuatro pieles literarias de reposo visual, catálogo dual (*Carta Editorial* y *Cubiertas 3D*), motor de audiolibro sincronizado con foco óptico renglón por renglón y ambiente acústico de sala, y un espacio interno privado con persistencia exacta del último renglón leído y métricas del acervo.

---

## 3. Objetivos específicos SMART

Los plazos «al momento del lanzamiento», «primer mes de uso» y «primeros 3 meses en funcionamiento» se contabilizan a partir de la puesta en producción de la versión 1.0 al cierre de la Semana 10 del proyecto.

| N.º | Objetivo específico (SMART) | Cómo se mide su cumplimiento |
| :--- | :--- | :--- |
| **OE1** | **Portada arquitectónica 2.5D, catálogo dual y gestión de usuarios/roles (RBAC)**<br>Disponer, al finalizar las 10 semanas de desarrollo, de una portada inmersiva con recorrido espacial WebGL de 5 estancias (y respaldo GPU), un módulo de autenticación (`/login`) con roles diferenciados (**Administrador** y **Lector**) y un catálogo interactivo con vista dual (*Carta Editorial* y *Cubiertas 3D Táctiles*), búsqueda en tiempo real, ordenamiento y filtros por disciplinas activas. | Verificación funcional sobre 15 escenarios de navegación y permisos: el 100 % de las 5 estancias renderiza a $\ge 30\text{–}60\text{ fps}$ (o activa respaldo GPU), el rol *Lector* tiene bloqueadas las acciones administrativas y el catálogo filtra y ordena en $< 200\text{ ms}$ en ambas vistas. |
| **OE2** | **Ingesta fraccionada de PDFs pesados (hasta 500 MB) y maquetación editorial automática**<br>Implementar, al cierre del desarrollo, un módulo exclusivo para Administradores capaz de subir archivos PDF de hasta 500 MB mediante carga fraccionada en 20 bloques paralelos (*chunks*), extraer capítulos y tokenizar oraciones para lectura inmediata, y previsualizar en tiempo real el pliego con la piel literaria elegida antes de publicarlo. | Prueba controlada con 10 archivos PDF de distintos tamaños (entre 20 MB y 500 MB): el 100 % completa la carga fraccionada sin bloquear el hilo principal del navegador, publica el volumen en el catálogo y permite abrir el primer capítulo en $< 1\text{ s}$. |
| **OE3** | **Lector editorial con 4 pieles literarias, tipografía calibrada y retome exacto de renglón**<br>Contar, para la primera versión, con el **Atril Interactivo en Vivo** en portada y el **Lector Santuario a Pantalla Completa** (`/lector/[id]`), equipados con tipografía *Cormorant Garamond*, letra capitular, ajuste tipográfico (`A-`/`A+`), cambio instantáneo entre **4 pieles literarias** (*Marfil Clásico*, *Sepia Pergamino*, *Tinta Nocturna* y *Bosque Botánico*), atajos de teclado y guardado automático del último renglón leído. | Prueba de lectura sobre 6 obras con cambio en vivo de las 4 pieles, 5 niveles de tamaño tipográfico y cierre/reapertura de sesión: el 100 % conserva el contraste calibrado sin parpadeos y retoma exactamente en el renglón guardado. |
| **OE4** | **Motor de audiolibro sincronizado con foco óptico renglón por renglón y ambiente acústico**<br>Garantizar, al finalizar el proyecto, un motor unificado de audiolibro (*Web Speech API* + temporizador de cadencia inteligente) con velocidades `0.85x`, `1x`, `1.25x` y `1.5x`, modo lectura guiada en silencio, **Foco Óptico activable** (iluminación ámbar del renglón activo y desenfoque suave de los vecinos) y sintetizador de **Ambiente Acústico de Sala** (*Web Audio API* sin archivos externos). | Prueba de integración de 12 sesiones de escucha continua (en Atril y Pantalla Completa) variando velocidad, pausa, salto por clic en renglón y audio de sala: el 100 % mantiene sincronía exacta entre la oración narrada y el renglón iluminado con autoscroll centrado. |
| **OE5** | **Espacio interno (`/biblioteca`), diseño híbrido adaptativo (PC + Móvil) y alta disponibilidad**<br>Asegurar un espacio interno privado (*Mi Santuario*, *Acervo Completo*, *Disciplinas* y *Usuarios y Permisos*) con KPIs de almacenamiento y lectores para Administradores, interfaz adaptativa para escritorio y móvil, y una disponibilidad del servicio $\ge 99,5\%$ mensual durante los primeros 3 meses de operación. | Verificación de las 4 pestañas en PC y celular (comprobando actualización en tiempo real de KPIs al subir un PDF o suspender un usuario) y reporte de monitoreo externo con uptime $\ge 99,5\%$ mensual ($< 3,6\text{ hs}$ de caída/mes). |

**Alcance del objetivo general:** OE1 establece la identidad arquitectónica, el descubrimiento dual del acervo y el gobierno de roles; OE2 resuelve el problema técnico central de ingerir y maquetar PDFs pesados sin bloqueos; OE3 ofrece el entorno de lectura ergonómica con 4 pieles y retome preciso; OE4 integra la accesibilidad auditiva mediante foco óptico renglón por renglón y ambiente sonoro; y OE5 consolida la administración privada del santuario con acceso multiplataforma confiable.

---

## 4. Propuesta de proyecto preliminar

### 4.1 Nombre del proyecto
**LUMEN — Plataforma de Biblioteca Personal Editorial y Audiolibro con Foco Óptico.**

### 4.2 Antecedentes y justificación
La mayoría de los lectores de PDF y gestores de archivos personales (carpetas en la nube, visores integrados en navegadores o apps genéricas de documentos) tratan a los libros como trámites técnicos planos: descargan binarios enteros antes de mostrar una página, fatigan la vista con fondos descalibrados y carecen de herramientas de foco atencional o narración sincronizada.

Frente a esta oportunidad, se propone desarrollar **LUMEN**, una biblioteca virtual editorial diseñada como un **santuario digital de lectura**. Su propuesta combina una experiencia curatorial cálida (recorrido espacial 2.5D en 5 estancias, catálogo en *Carta Editorial* y *Cubiertas 3D*) con ingeniería orientada al rendimiento y el descanso visual: carga fraccionada de PDFs pesados en 20 bloques paralelos, maquetación automática en cuatro pieles literarias calibradas (*Marfil Clásico*, *Sepia Pergamino*, *Tinta Nocturna* y *Bosque Botánico*), un **Atril de Luz y Voz** con foco óptico renglón por renglón y sintetizador de sala de lectura sin archivos externos, todo gobernado desde un espacio interno privado con roles de **Administrador** y **Lector**.

### 4.3 Objetivo general y objetivos específicos
* **Objetivo general:** el redactado en la sección 2.
* **Objetivos específicos (redacción SMART y forma de medición en la sección 3):**
  * **OE1:** Portada arquitectónica 2.5D (5 estancias), acceso con roles (*Administrador* / *Lector*) y catálogo dual (*Carta Editorial* y *Cubiertas 3D*) con filtros y búsqueda.
  * **OE2:** Ingesta fraccionada de PDFs pesados (hasta 500 MB en 20 bloques paralelos), tokenización semántica y previsualización editorial en vivo.
  * **OE3:** Lector editorial (Atril en Vivo y Pantalla Completa) con 4 pieles literarias, escala tipográfica, atajos de teclado y retome exacto de renglón.
  * **OE4:** Motor de audiolibro sincronizado (*Web Speech API* + cadencia) con Foco Óptico renglón por renglón y Ambiente Acústico de Sala (*Web Audio API*).
  * **OE5:** Espacio interno (`/biblioteca`) con KPIs de gestión, taxonomía de disciplinas, diseño adaptativo PC/Móvil y disponibilidad $\ge 99,5\%$ mensual.

---

## 5. Reflexión sobre el uso de IA

Se empleó inteligencia artificial como asistente metodológico para traducir el prototipo visual de **LUMEN** en objetivos SMART verificables y detectar decisiones técnicas críticas antes de codificar. Este análisis permitió delimitar el alcance de la carga fraccionada de PDFs pesados en 20 bloques con extracción semántica por oraciones, definir un respaldo automático en capas GPU cuando WebGL no esté disponible en dispositivos modestos, y asegurar una degradación elegante del motor de audiolibro mediante un temporizador inteligente de cadencia cuando el navegador no disponga de voces *Web Speech API*.
