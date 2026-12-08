# GESTIÓN DE DESARROLLO DE SOFTWARE
# TRABAJO PRÁCTICO N.º 4
## Planificación, Cronograma, Dependencias y Riesgos

**Proyecto:** LUMEN — Biblioteca Personal Editorial y Audiolibro con Foco Óptico

---

## 1. Cronograma de Tareas (Diagrama de Gantt)

Distribución de los **8 paquetes de trabajo** a lo largo de las **10 semanas** de capacidad neta calculadas en el TP N.º 3 (44,6 hs netas/semana, línea base adoptada: 437,5 hs), orientadas a entregar la versión 1.0 completamente operativa.

| Paquete de Trabajo | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 | S10 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Plataforma Base, Diseño Editorial, Roles y Recorrido 2.5D** | ■ | ■ | | | | | | | | |
| **2. Ingesta Fraccionada de PDFs Pesados y Tokenización** | | ■ | ■ | ■ | | | | | | |
| **3. Acervo Dual (Carta + Cubiertas 3D) y Disciplinas** | | | | ■ | ■ | | | | | |
| **4. Lector Editorial, 4 Pieles y Atril Interactivo en Vivo** | | | | | ■ | ■ | | | | |
| **5. Audiolibro Sincronizado, Foco Óptico y Ambiente Sala** | | | | | | ■ | ■ | | | |
| **6. Espacio Interno (`/biblioteca`), Métricas y Retome** | | | | | | | ■ | ■ | | |
| **7. Calidad, Testing Integral y Deploy Cloud** | | | | | | | | ■ | ■ | |
| **8. Gestión, Documentación y Cierre** | | | | | | | | | ■ | ■ |
| **Hitos de Control** | | ◆ **H1** | | | ◆ **H2** | | ◆ **H3** | | | ◆ **H4** |

*Leyenda:* ◆ Hito (H1 a H4) · ■ Paquetes de desarrollo, integración y puesta en producción.

---

## 2. Hitos del Proyecto

Se definen cuatro puntos de control objetivos alineados con los objetivos específicos (TP N.º 1) y la priorización MVP (TP N.º 3):

* **H1 — Arquitectura, Diseño Editorial (4 Pieles), Roles (RBAC) y Recorrido 2.5D Aprobados (Fin Semana 2):** Entorno y almacenamiento de objetos configurados, diseño editorial aprobado, motor WebGL 2.5D con 5 estancias, Modo Película y respaldo GPU operativos, login `/login` con diferenciación *Administrador*/*Lector* y notificaciones *toast* funcionando (Paquete 1 cerrado).
* **H2 — MVP Ingesta de PDFs Pesados (20 Bloques) + Acervo Dual y Disciplinas (Fin Semana 5):** Carga fraccionada de archivos PDF hasta 500 MB sin bloqueos, extracción semántica de capítulos y oraciones, previsualización en vivo del pliego en el modal de subida, y catálogo interactivo dual (*Carta Editorial* y *Cubiertas 3D*) con búsqueda, ordenamiento y disciplinas 100 % operativos (Cubre **OE1** y **OE2**).
* **H3 — Integración Total Lector Santuario + Audiolibro con Foco Óptico y Ambiente de Sala (Fin Semana 7):** Atril Interactivo en Vivo y Lector a Pantalla Completa (`/lector/[id]`) con las 4 pieles literarias, atajos de teclado, motor unificado de voz (*Web Speech API* + cadencia inteligente), Foco Óptico renglón por renglón y sintetizador de Ambiente de Sala (*Web Audio API*) operando de forma sincronizada (Cubre **OE3** y **OE4**).
* **H4 — Pase a Producción, Espacio Interno `/biblioteca` Completo y Cierre (Fin Semana 10):** Panel interno con retome exacto de renglón, KPIs de almacenamiento/lectores y gobierno de usuarios, pruebas E2E y de rendimiento WebGL aprobadas, despliegue cloud con SSL/TLS, backups automáticos, monitoreo de uptime ($\ge 99,5\%$) y manual de usuario entregados (Cubre **OE5**).

---

## 3. Mapa de Dependencias

| Tarea / Módulo | Depende de... | Tipo de Dependencia | Justificación |
| :--- | :--- | :--- | :--- |
| **1.3 Motor WebGL 2.5D (5 estancias)** | 1.2 Diseño editorial y escenas base (S3 del TP 2) | Técnica / Insumo | Requiere las 5 escenas arquitectónicas aprobadas y la paleta cálida para calibrar shaders, profundidad y respaldo GPU. |
| **2.2 Pipeline de tokenización semántica** | 2.1 Backend *chunked upload* (20 bloques) | Técnica | La extracción de capítulos y oraciones opera sobre el ensamblado verificado de los bloques subidos al almacenamiento. |
| **2.3 Modal de ingesta con preview en vivo** | 1.2 Sistema de 4 pieles y 2.1 Endpoint *chunks* | Técnica | La matriz visual de 20 bloques consume el progreso real de subida y renderiza el pliego previo con las variables CSS de pieles. |
| **3.2 Catálogo dual (*Carta* / *Cubiertas 3D*)** | 3.1 API de catálogo y disciplinas | Técnica | Ambas vistas consumen los metadatos de libros (tamaño MB, duración, piel, disciplina) y el estado activo/oculto de categorías. |
| **4.3 Lector Santuario (`/lector/[id]`)** | 2.2 Tokenización de oraciones y 4.1 Motor de 4 pieles | Técnica | El pliego a pantalla completa renderiza las oraciones tokenizadas aplicando las 4 pieles y la escala tipográfica. |
| **5.2 Foco Óptico renglón por renglón** | 4.3 Lector Santuario y 5.1 Síntesis de voz/cadencia | Técnica | El halo ámbar, desenfoque periférico y autoscroll dependen de las oraciones indexadas y de los eventos de avance del narrador. |
| **6.1 Persistencia de progreso y KPIs** | 1.4 Autenticación RBAC y 4.3 Lector Santuario | Técnica | El retome exacto del renglón y el cálculo de GB/volúmenes/lectores requieren usuarios autenticados y eventos del lector. |
| **7.1 Pruebas funcionales E2E** | Paquetes 1 al 6 completos | Técnica | La validación integral exige probar el flujo completo: Login $\to$ Subir PDF 285 MB $\to$ Catálogo $\to$ Lector + Voz $\to$ Retome en `/biblioteca`. |

---

## 4. Iteraciones (Sprints)

| Iteración 1: Arquitectura, Ingesta PDF y Acervo (Semanas 1–5) | Iteración 2: Lector Editorial y Audiolibro Óptico (Semanas 6–7) | Iteración 3: Espacio Interno, Calidad y Cierre (Semanas 8–10) |
| :--- | :--- | :--- |
| **[Prioridad: Crítica]** | **[Prioridad: Alta]** | **[Prioridad: Complementaria / Estabilización]** |
| **Objetivo:** Habilitar plataforma base, recorrido arquitectónico 2.5D, autenticación con roles, ingesta fraccionada de PDFs pesados (hasta 500 MB) y catálogo dual con disciplinas (OE1 y OE2). | **Objetivo:** Construir el Atril Interactivo en Vivo, el Lector Santuario a Pantalla Completa con 4 pieles y el motor de Audiolibro con Foco Óptico y Ambiente de Sala (OE3 y OE4). | **Objetivo:** Completar el espacio interno (`/biblioteca`) con retome y KPIs, ejecutar pruebas E2E y de rendimiento WebGL, desplegar en cloud y entregar la documentación final (OE5). |
| **Tareas:** Paquetes 1, 2, 3 e inicio de Paquete 4 (tareas 4.1 y 4.2). Cierra con **H1** (S2) y **H2** (S5). | **Tareas:** Cierre de Paquete 4 (4.3), Paquete 5 completo e inicio de Paquete 6 (6.1). Cierra con **H3** (S7). | **Tareas:** Cierre de Paquete 6 (6.2–6.3), Paquete 7 (testing y deploy) y Paquete 8 (documentación y puesta en marcha). Cierra con **H4** (S10). |

---

## 5. Registro Formal de Riesgos

### Matriz de Probabilidad e Impacto

| | **IMPACTO BAJO** | **IMPACTO MEDIO** | **IMPACTO ALTO** |
| :--- | :--- | :--- | :--- |
| **ALTA PROB.** | | **RI4** (Rendimiento WebGL en equipos modestos) | **RI1** (Estructura irregular en PDFs pesados) |
| **MEDIA PROB.** | | **RI2** (Desborde de alcance / *scope creep*) | **RI3** (Inconsistencias *Web Speech API*) |
| **BAJA PROB.** | | | **RI5** (Cortes de red en subida 500 MB / cuota storage) |

### Plan de Respuesta a Riesgos (Mitigación y Contingencia)

| ID | Descripción del Riesgo | Respuesta Prevista (Mitigación / Contingencia) |
| :--- | :--- | :--- |
| **RI1** | PDFs pesados con maquetaciones irregulares (doble columna, encabezados repetidos o saltos de línea rotos) que degraden la tokenización de oraciones. | **Mitigar:** Implementar reglas de limpieza de encabezados/pies, reconstrucción de párrafos y pruebas sobre 10 PDFs heterogéneos.<br>**Contingencia:** Permitir al Administrador ajustar metadatos/capítulo en el modal de ingesta y aplicar segmentación segura por longitud de frase si falla la puntuación. |
| **RI2** | Desborde del alcance (*scope creep*) por sumar funciones fuera de v1.0 (EPUB/MOBI con DRM, OCR de imágenes, voces neuronales pagas) durante el desarrollo. | **Mitigar:** Mantener cerrada la tabla de Exclusiones Pospuestas del TP N.º 2 y someter cualquier pedido nuevo a evaluación de impacto formal.<br>**Contingencia:** Particionar solicitudes nuevas para que solo entren si no superan el techo de 458,0 hs o diferirlas a v1.1. |
| **RI3** | Diferencias de comportamiento en *Web Speech API* entre navegadores (ausencia de voces en español o falla del evento `onend` en móviles). | **Mitigar:** Seleccionar automáticamente la mejor voz `es-*` disponible y respaldar cada renglón con un temporizador calculado por longitud y velocidad.<br>**Contingencia:** Habilitar el cambio instantáneo a **modo lectura guiada en silencio** (`Voz: OFF`), manteniendo activo el Foco Óptico y el autoscroll. |
| **RI4** | Caídas de cuadros por segundo (FPS) o incompatibilidad WebGL en celulares o equipos sin aceleración dedicada durante el recorrido de 5 estancias. | **Mitigar:** Optimizar los shaders GLSL, limitar resolución de mapas de profundidad ($256 \times 144$) y respetar `prefers-reduced-motion`.<br>**Contingencia:** Activar automáticamente el **respaldo en capas GPU/CSS** (`useFallback`) para preservar la transición fluida sin pantalla negra. |
| **RI5** | Cortes de red durante la subida de archivos de 200–500 MB o superación de cuotas gratuitas de almacenamiento cloud. | **Mitigar:** Dividir la transmisión en 20 bloques con verificación individual y reintento automático por bloque fallido; mostrar KPI de almacenamiento (GB) al Admin.<br>**Contingencia:** Reanudar la carga desde el último bloque confirmado sin reiniciar desde 0 % y alertar al alcanzar el 85 % de la cuota. |
