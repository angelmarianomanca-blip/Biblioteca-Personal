# GESTIÓN DE DESARROLLO DE SOFTWARE — UNIDAD N.º 7
# TRABAJO PRÁCTICO N.º 5
## PARTE B: CIERRE, ENTREGABLES, GESTIÓN DEL CAMBIO E INFORME FINAL

| Ficha de Cierre Auditado | Datos y Resultados Finales del Proyecto |
| :--- | :--- |
| **Proyecto / TFI** | LUMEN — Biblioteca Personal Editorial y Audiolibro con Foco Óptico |
| **Hito de Cierre Auditado** | Hito H4 — Pase a Producción, Entrega Documental y Aceptación Formal (Fin Semana 10) |
| **Línea Base (TP 3 / TP 4 / TP 5A)** | 10 Semanas · 8 Paquetes (26 tareas) · $BAC = 417,0\text{ hs}$ PERT ($\sigma = 13,7\text{ hs}$) / $458,0\text{ hs}$ Juicio de Expertos (Línea base adoptada: $437,5\text{ hs}$ · Capacidad: $44,6\text{ hs/sem}$) |
| **Desempeño Final Acumulado** | $EV = 417,0\text{ hs}$ PERT (100 % Alcance Base + CR-01 Notas) · $AC\text{ Final} = 436,0\text{ hs}$ · $SPI = 1,000$ · $CPI = 1,003$ (s/ línea adoptada) · 0 % Riesgos Materializados |
| **Estado de Acreditación** | **PROYECTO CERRADO AL 100 % EN TIEMPO Y FORMA** — Aceptado formalmente por el Administrador / Patrocinador |

---

## 1. Verificación de Criterios de Aceptación (con Evidencia Concreta)

En cumplimiento de la Unidad N.º 7, se audita uno por uno cada criterio de aceptación definido en el TP N.º 1 y TP N.º 2 y trazado en los Hitos H1–H4 del TP N.º 4:

| Código / Trazab. | Criterio de Aceptación | Estado | Evidencia Concreta de Cumplimiento (o Justificación) |
| :--- | :--- | :---: | :--- |
| **CA-01**<br>*(Paq. 1 · H1)* | **Portada Arquitectónica 2.5D (WebGL + Respaldo GPU), Roles (RBAC) y Diseño Editorial:** 5 estancias fluidas, Modo Película, `/login` y permisos *Admin*/*Lector* (Tareas 1.1 a 1.5). | **CUMPLIDO** | Validado en Hito H1 (Semana 2). Las 5 estancias corrieron a 60 fps en escritorio y activaron respaldo GPU limpio en equipos sin WebGL; pruebas RBAC confirmaron aislamiento total de acciones administrativas para *Lector*. |
| **CA-02**<br>*(Paq. 2 · OE2 · H2)* | **Ingesta Fraccionada de PDFs Pesados (hasta 500 MB) y Maquetación Automática:** Carga en 20 bloques paralelos sin bloqueos, tokenización y previsualización en vivo (Tareas 2.1 a 2.3). | **CUMPLIDO** | Cerrado en Hito H2 (Semana 5). 10 PDFs probados (20 MB a 500 MB, incluyendo volumen de 285 MB): 100 % transmitido en 20 bloques sin congelar la UI, con apertura inmediata del primer capítulo en $< 1\text{ s}$. |
| **CA-03**<br>*(Paq. 3 · OE1 · H2)* | **Catálogo Dual (*Carta Editorial* y *Cubiertas 3D*) y Disciplinas:** Búsqueda en tiempo real, ordenamiento y píldoras de disciplinas activas (Tareas 3.1 a 3.3). | **CUMPLIDO** | Cerrado en Hito H2 (Semana 5). Cambio instantáneo entre *Carta Editorial* y *Cubiertas 3D Táctiles*, filtrado y ordenamiento en $< 150\text{ ms}$ y alta rápida de disciplinas verificada para *Admin*. |
| **CA-04**<br>*(Paq. 4 · OE3 · H3)* | **Lector Editorial (Atril en Vivo + Pantalla Completa `/lector/[id]`) y 4 Pieles Literarias:** *Marfil*, *Sepia*, *Nocturna* y *Bosque*, escala `A-`/`A+` y atajos de teclado (Tareas 4.1 a 4.3). | **CUMPLIDO** | Validado en Hito H3 (Semana 7) reutilizando el componente de pliego editorial (ahorro 5,0 hs por AC-1). Cambio en vivo de las 4 pieles, atajos (`Espacio`, `↑/↓`, `F`, `Esc`) y retome exacto verificados sobre 6 obras. |
| **CA-05**<br>*(Paq. 5 · OE4 · H3)* | **Audiolibro Sincronizado con Foco Óptico Renglón por Renglón y Ambiente de Sala:** *Web Speech API* + cadencia (`0.85x–1.5x`), halo ámbar, modo silencio y *Web Audio API* (Tareas 5.1 a 5.3). | **CUMPLIDO** | Entregado en Hito H3 (Semana 7) con consola acústica unificada (ahorro 6,0 hs por AC-1). 12 sesiones cruzadas confirmaron 100 % de sincronía texto-voz, autoscroll centrado y ambiente cálido de sala sin archivos externos. |
| **CA-06**<br>*(Paq. 6 · OE5 · Iter. 3)* | **Espacio Interno (`/biblioteca`), Retome de Lectura, KPIs y Gobierno de Usuarios:** *Mi Santuario*, *Acervo Completo*, *Disciplinas* y *Usuarios y Permisos* (Tareas 6.1 a 6.3). | **CUMPLIDO** | Completado en Semana 8. Tarjeta *Continuar lectura* retomó exactamente en el renglón guardado; KPIs de volúmenes, disciplinas, lectores activos y GB se actualizaron en tiempo real al publicar PDFs o suspender cuentas. |
| **CA-07**<br>*(Paq. 7 · OE5 · H4)* | **Pruebas E2E, Rendimiento WebGL/Móvil y Uptime $\ge 99,5\%$:** Validación integral, despliegue cloud con SSL/TLS, almacenamiento PDF, backups y monitoreo activo (Tareas 7.1 a 7.3). | **CUMPLIDO** | Hito H4 aprobado en Semana 10. Suite E2E aprobada al 100 %, usabilidad móvil validada en las 4 pieles, deploy cloud con HTTPS/SSL, backups diarios y monitor externo activo ($\ge 99,5\%$ mensual). |
| **CA-08**<br>*(Cambio CR-01)* | **Marcadores y Notas por Renglón Exportables + Soporte Nativo EPUB/MOBI con DRM:** Solicitado al inicio de la Semana 6. | **CUMPLIDO PARCIAL\*** | Se implementó al 100 % el módulo de **marcadores y notas subrayadas por renglón** con exportación en texto/Markdown (6,0 hs en S9). *\*El soporte nativo EPUB/MOBI con DRM (18,0 hs) se difirió formalmente a v1.1 aplicando RI2.* |

---

## 2. Paquete de Documentación Mínima y Manual de Usuario (Paquete 8)

### 2.1 Estructura del Paquete Documental Entregado

```text
PAQUETE DE DOCUMENTACIÓN MÍNIMA ENTREGADO (HITO H4 - SEMANA 10)
├── 1. DOCUMENTACIÓN DE GESTIÓN DEL PROYECTO (Trazabilidad TP 1 a TP 5)
│   ├── 01_TP1_Problema_Propuesta_y_Objetivos.md (Objetivos OE1–OE5 SMART)
│   ├── 02_TP2_Interesados_Alcance_y_Condiciones.md (Alcance, Diseño Editorial, Exclusiones y CA1–CA5)
│   ├── 03_TP3_Estimacion_del_Proyecto.md (WBS 8 Paquetes/26 Tareas, PERT 417 hs / J.Exp. 458 hs)
│   ├── 04_TP4_Planificacion_Cronograma_y_Riesgos.md (Gantt 10 Semanas, H1–H4 y Riesgos RI1–RI5)
│   ├── 05_TP5_Parte_A_Seguimiento_y_Control.md (Auditoría EVM Corte S5 y Acciones AC-1 / AC-2)
│   └── 06_TP5_Parte_B_Cierre_Entregables_e_Informe_Final.md (Cambio CR-01, Cierre y Lecciones)
│
├── 2. DOCUMENTACIÓN TÉCNICA Y DE OPERACIONES (Mantenimiento y Continuidad)
│   ├── Documento de Arquitectura de Software (SAD - WebGL 2.5D, Chunked Upload y Motor Acústico)
│   ├── Diagrama Entidad-Relación (DER) y Diccionario de Datos (Obras, Capítulos, Disciplinas, Usuarios, Progreso)
│   ├── Especificación de API REST (~28 operaciones) y Protocolo de Ingesta Fraccionada (20 Bloques)
│   └── Runbook de Despliegue Cloud, SSL/TLS, Almacenamiento de Objetos, Backups y Monitor de Uptime
│
└── 3. DOCUMENTACIÓN DE USUARIO FINAL (Adopción Cotidiana)
    ├── Guía Rápida de Ingesta de PDFs Pesados, Disciplinas y Gobierno de Roles (Administrador)
    └── Manual de Lectura Editorial, 4 Pieles, Foco Óptico, Audiolibro y Atajos (Lector)
```

### 2.2 Manual de Usuario Breve: Funcionalidad Principal

| Paso | Operación Cotidiana |
| :---: | :--- |
| **1** | **Recorrido e Ingreso al Santuario:** Al abrir **LUMEN**, podés recorrer las 5 estancias del santuario (con scroll o pulsando **«▶ Modo Película»**), activar el sonido cálido de **«Sala»** en la barra superior o ingresar directamente a **«Mi Biblioteca»** o **«Acceso»** (`/login`) con tu cuenta de *Administrador* o *Lector*. |
| **2** | **Explorar el Acervo y Probar en el Atril:** En la sección **«Acervo»**, alterná entre **Carta Editorial** y **Cubiertas 3D**, buscá por título/autor y filtrá por disciplina. Podés probar cualquier libro directamente en el **Atril de Luz y Voz** o abrirlo en el **Lector Santuario a Pantalla Completa**. |
| **3** | **Leer con 4 Pieles y Escuchar con Foco Óptico:** Dentro del lector, elegí tu piel literaria (*Marfil Clásico*, *Sepia Pergamino*, *Tinta Nocturna* o *Bosque Botánico*), ajustá el tamaño de letra (`A-`/`A+`) y tocá cualquier renglón o pulsá **«▶ Escuchar»** (o `Espacio`). La oración activa se iluminará en ámbar mientras el resto se difumina suavemente; podés variar la cadencia (`0.85x–1.5x`), pasar a modo silencioso o usar los atajos `↑/↓`, `F` y `Esc`. |
| **4** | **Cargar PDFs Pesados y Administrar el Espacio Interno (Admin):** Desde **«+ Cargar PDF»** (en portada o en `/biblioteca`), seleccioná un volumen PDF de hasta 500 MB para transmitirlo en 20 bloques paralelos, completá título, autoría y disciplina, previsualizá el pliego en la piel deseada y pulsá **«Publicar y Abrir Edición»**. En `/biblioteca`, gestioná disciplinas, alterná roles/estados de usuarios y retomá tus lecturas exactamente en el último renglón. |

---

## 3. Gestión de un Cambio de Último Momento (Solicitud de Cambio CR-01)

| Campo | Detalle y Resolución Metodológica |
| :--- | :--- |
| **Código y Fecha del Pedido** | **Solicitud de Cambio CR-01** — Presentada al inicio de la Semana 6 (inmediatamente después del corte de control del Hito H2). |
| **Descripción del Pedido** | El Administrador/Patrocinador solicitó incorporar dos mejoras no previstas en el TP N.º 2: (a) **guardar marcadores y notas breves sobre cualquier renglón iluminado con exportación en texto/Markdown**, y (b) añadir **soporte nativo para importar archivos EPUB y MOBI protegidos con DRM**. |
| **Impacto Analizado**<br>*(Cronograma y Esfuerzo)* | • **Estado al corte S5:** $EV = 213,1\text{ hs}$, $AC = 230,0\text{ hs}$, $EAC = 450,1\text{ hs}$ (margen de $7,9\text{ hs}$ bajo el techo de $458,0\text{ hs}$ de J. Exp.).<br>• **Esfuerzo del cambio completo:** $24,0\text{ hs}$ totales ($6,0\text{ hs}$ para marcadores/notas por renglón + $18,0\text{ hs}$ para parser EPUB/MOBI y manejo de DRM), lo cual superaría el techo presupuestario ($> 474\text{ hs}$) y pondría en riesgo el Hito H3 (Lector y Audiolibro). |
| **Decisión Tomada y Justificación**<br>*(Trazabilidad RI2 y AC-1/AC-2)* | **DECISIÓN: APROBACIÓN PARCIAL CON PARTICIÓN DE ALCANCE (6,0 hs en v1.0 / 18,0 hs diferidas a v1.1).**<br>1. **Protocolo RI2 (TP 4):** Se protege el alcance núcleo (OE1–OE5) y el techo de $458,0\text{ hs}$.<br>2. **Financiamiento sin desvío (TP 5A):** Las $11,0\text{ hs}$ recuperadas mediante AC-1 (componente de pliego compartido en Paquete 4 + consola acústica unificada en Paquete 5) permitieron absorber las **6,0 hs** de los marcadores y notas por renglón en Semana 9, cerrando el proyecto en $436,0\text{ hs}$ (1,5 h debajo de la línea base adoptada de $437,5\text{ hs}$). El soporte de formatos EPUB/MOBI queda documentado para v1.1. |

---

## 4. Informe Ejecutivo de Cierre del Proyecto (Hito H4 — Fin Semana 10)

### 4.1 Balance de Alcance: Línea Base Acordada vs. Alcance Final Entregado

| Paquete de Trabajo (EDT TP 3 / TP 4) | PERT (TP 3) | J. Exp. (TP 3) | Real ($AC$) | Estado Final | Alcance Entregado y Observaciones |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Paquete 1:** Plataforma Base, Diseño, Roles y 2.5D | 80,0 hs | 87,0 hs | 86,0 hs | **100 % ENTREGADO** | Entorno, 4 pieles, WebGL 2.5D + fallback GPU, RBAC y *toasts* (S1–S2). |
| **Paquete 2:** Ingesta PDF Pesados y Tokenización | 63,0 hs | 70,0 hs | 70,0 hs | **100 % ENTREGADO** | Carga en 20 bloques hasta 500 MB, tokenización y preview en vivo (S2–S4). |
| **Paquete 3:** Acervo Dual (*Carta* / *3D*) y Disciplinas | 49,0 hs | 53,0 hs | 53,0 hs | **100 % ENTREGADO** | Vistas duales, búsqueda/orden en vivo y taxonomía de disciplinas (S4–S5). |
| **Paquete 4:** Lector Editorial, 4 Pieles y Atril en Vivo | 52,0 hs | 57,0 hs | 48,0 hs | **100 % ENTREGADO** | Atril y Lector Pantalla Completa unificados (ahorro 5,0 hs por AC-1). |
| **Paquete 5:** Audiolibro, Foco Óptico y Ambiente Sala | 51,0 hs | 56,0 hs | 47,0 hs | **100 % ENTREGADO** | *Web Speech* + cadencia, Foco Óptico y *Web Audio* (ahorro 6,0 hs AC-1). |
| **Paquete 6:** Espacio Interno (`/biblioteca`) y Retome | 46,0 hs | 49,0 hs | 46,0 hs | **100 % ENTREGADO** | Retome exacto de renglón, KPIs Admin, disciplinas y usuarios (S7–S8). |
| **Paquete 7:** Calidad, Testing Integral y Deploy | 45,0 hs | 52,0 hs | 49,0 hs | **100 % ENTREGADO** | Pruebas E2E, rendimiento WebGL/móvil, deploy SSL, backups y uptime (S8–S10). |
| **Paquete 8:** Gestión, Manuales + **CR-01 Notas** | 31,0 hs (+0) | 34,0 hs (+0) | 37,0 hs *(31+6)* | **100 % + CR-01\*** | Paquete documental completo, capacitación + Marcadores/Notas CR-01 (6,0 hs). |
| **TOTALES DEL PROYECTO (10 SEMANAS)** | **417,0 hs** | **458,0 hs** | **436,0 hs** | **100 % CERRADO** | **-1,5 h bajo Línea Base Adoptada (437,5 hs) y -22,0 hs bajo Techo J. Exp.** |

### 4.2 Resumen de Indicadores de Seguimiento: Corte Semana 5 vs. Cierre Semana 10

| Dimensión / Indicador EVM | Estado al Corte S5 (Parte A) | Resultado Final S10 (Parte B) | Análisis de Evolución y Cierre |
| :--- | :--- | :--- | :--- |
| **Cronograma y Valor Ganado**<br>($PV, EV, SV, SPI$) | • $PV = 225,0\text{ hs}$ (54,0 %)<br>• $EV = 213,1\text{ hs}$ (51,1 %)<br>• $SV = -11,9\text{ hs}$<br>• $SPI = 0,947$ (Ámbar) | • $PV = 417,0\text{ hs}$ (100 %)<br>• $EV = 417,0\text{ hs}$ (100 %)<br>• $SV = 0,0\text{ hs}$<br>• **$SPI = 1,000$ (Verde)** | Recuperación completa de las 11,9 hs mediante AC-1 (11,0 hs ahorradas en S6–S7) y absorción final en Iteración 3 (AC-2). |
| **Esfuerzo / Costo en Horas**<br>($AC, CV, CPI, EAC$) | • $AC = 230,0\text{ hs}$<br>• $CV = -16,9\text{ hs}$ (s/ PERT)<br>• $CPI = 0,927$ (s/ PERT)<br>• $EAC = 450,1\text{ hs}$ | • **$AC\text{ Final} = 436,0\text{ hs}$** (incl. CR-01)<br>• Var. s/ Base Adoptada (437,5h) $= +1,5\text{ h}$<br>• $CPI$ s/ Base $= \mathbf{1,003}$<br>• 22,0 hs bajo Techo J. Exp. (458h) | La unificación de componentes entre Atril y Lector Santuario permitió absorber CR-01 Notas cerrando por debajo de la línea base. |
| **Gestión de Riesgos**<br>*(RI1 a RI5 del TP 4)* | • 0 de 5 materializados (0 %)<br>• RI1, RI2 y RI4 controlados | • **0 de 5 materializados (0 %)**<br>• RI1 a RI5 mitigados al 100 % | Efectividad plena de las mitigaciones: limpieza de PDFs (RI1), partición CR-01 (RI2), temporizador dual TTS (RI3), respaldo GPU para WebGL (RI4) y reintento por bloques (RI5). |

### 4.3 Lecciones Aprendidas del Proyecto

* **LA-01 · Respaldo de Cadencia Dual en Audiolibros Web (RI3):** Complementar *Web Speech API* con un temporizador inteligente basado en longitud de oración y velocidad aseguró que el Foco Óptico renglón por renglón funcione de forma determinística en todos los navegadores, incluso sin voces instaladas o en modo silencioso.
* **LA-02 · Degradación Elegante para Experiencias WebGL 2.5D (RI4):** Incorporar un respaldo automático en capas GPU desde el Paquete 1 permitió entregar una portada arquitectónica cinematográfica en equipos modernos sin sacrificar la fluidez ni la accesibilidad en celulares o equipos modestos.
* **LA-03 · Estimación Dual PERT + Juicio de Expertos en Ingesta de Archivos Pesados:** Los paquetes de mayor complejidad técnica (Recorrido 2.5D y carga fraccionada de PDFs hasta 500 MB) convergieron hacia las horas del Juicio de Expertos. Adoptar la línea base intermedia (437,5 hs) absorbió esa variabilidad ($\sigma = 13,7\text{ hs}$) sin comprometer la fecha de cierre.
* **LA-04 · Gestión Disciplinada del Alcance (CR-01 / RI2):** Particionar el pedido de Semana 6 —entregando marcadores y notas por renglón en 6,0 hs para v1.0 y difiriendo el soporte EPUB/MOBI con DRM a v1.1— sumó alto valor para el lector sin poner en riesgo el Hito H3 ni el cierre en Semana 10.
