# TRABAJO PRÁCTICO N.º 3
## ESTIMACIÓN DEL PROYECTO
### LUMEN — Biblioteca Personal Editorial y Audiolibro con Foco Óptico (Versión 1.0)
**Materia / Metodología:** Gestión de Desarrollo de Software

---

## 0. Restricciones del Proyecto (insumo del TP N.º 2)

Las estimaciones se realizaron considerando las siguientes restricciones del alcance:

| N.º | Restricción |
| :--- | :--- |
| **R1** | El desarrollo de la versión 1.0 debe completarse dentro de un horizonte de **10 semanas** de trabajo neto. |
| **R2** | Proyecto de costo nulo o mínimo: herramientas Open Source, alojamiento cloud *Free Tier* / económico para PDFs y \$0 en APIs de voz pagas (uso de *Web Speech API* + *Web Audio API*). |
| **R3** | Toda la colección bibliográfica y los perfiles de usuarios permanecen 100 % privados bajo autenticación segura (`/login`), control de roles (RBAC: *Administrador* y *Lector*) y conexión cifrada SSL/TLS. |
| **R4** | Única base de código web con diseño editorial híbrido adaptativo (Escritorio inmersivo + Móvil táctil) y respaldo automático GPU si WebGL no está disponible. |

---

## 1. Estructura de Descomposición del Trabajo (WBS / EDT)

Se desglosó el alcance de la versión 1.0 de **LUMEN** en **8 paquetes de trabajo (Nivel 1)** y **26 tareas estimables (Nivel 2)**:

| ID | Paquete / Tarea | Restricción |
| :--- | :--- | :--- |
| **1** | **Plataforma Base, Diseño Editorial, Roles (RBAC) y Recorrido 2.5D (OE1, OE5)** | **R1, R3, R4** |
| 1.1 | Configuración de entorno, repositorio, base de datos y almacenamiento de objetos para PDFs | R1, R2 |
| 1.2 | Diseño UI/UX editorial (4 pieles literarias, tipografía Cormorant/Jakarta/JetBrains, PC y móvil) | R4 |
| 1.3 | Motor WebGL 2.5D de recorrido arquitectónico (5 estancias, Modo Película y respaldo GPU) | R4 |
| 1.4 | Autenticación (`/login`), gestión de usuarios y control de roles (*Administrador* / *Lector*) | R3 |
| 1.5 | Sistema de notificaciones *toast* no bloqueantes y estructura responsive/PWA base | R4 |
| **2** | **Ingesta Fraccionada de PDFs Pesados y Tokenización Editorial (OE2)** | **R2, R3** |
| 2.1 | Backend: Endpoint de carga fraccionada (*chunked upload* en 20 bloques paralelos hasta 500 MB) y validación | R2, R3 |
| 2.2 | Pipeline de extracción semántica de capítulos y tokenización en oraciones editoriales | R2, R3 |
| 2.3 | Frontend: Modal de ingesta con matriz visual de 20 bloques, metadatos y previsualización en vivo del pliego | R4 |
| **3** | **Acervo Dual (Carta Editorial + Cubiertas 3D) y Disciplinas (OE1)** | **R3, R4** |
| 3.1 | Backend: API de catálogo bibliográfico, búsqueda, ordenamiento y CRUD de disciplinas activas/ocultas | R3 |
| 3.2 | Frontend: Vista *Carta Editorial* (índices y óvalos) y Galería de *Cubiertas 3D Táctiles* con lomo | R4 |
| 3.3 | Filtros dinámicos en vivo, alta rápida de disciplinas y secciones de Filosofía Editorial / FAQ | R4 |
| **4** | **Lector Editorial, 4 Pieles Literarias y Atril Interactivo en Vivo (OE3)** | **R4** |
| 4.1 | Motor de 4 pieles literarias (*Marfil*, *Sepia*, *Nocturna*, *Bosque*), letra capitular y escala `A-`/`A+` | R4 |
| 4.2 | Atril Interactivo en Vivo integrado en portada con selector de obras y cambio de piel en tiempo real | R4 |
| 4.3 | Lector Santuario a Pantalla Completa (`/lector/[id]`), barra de progreso y atajos de teclado | R4 |
| **5** | **Motor de Audiolibro Sincronizado, Foco Óptico y Ambiente Acústico (OE4)** | **R2, R4** |
| 5.1 | Integración de síntesis de voz (*Web Speech API*), cadencia inteligente (`0.85x–1.5x`) y modo silencioso | R2, R4 |
| 5.2 | Motor de Foco Óptico renglón por renglón (halo ámbar, desenfoque periférico y autoscroll centrado) | R4 |
| 5.3 | Sintetizador de Ambiente Acústico de Sala (*Web Audio API*) y consola flotante con ecualizador | R2, R4 |
| **6** | **Espacio Interno (`/biblioteca`), Métricas de Acervo y Retome de Lectura (OE5)** | **R3, R4** |
| 6.1 | Backend: Persistencia de progreso de lectura por usuario/renglón y métricas de acervo (GB, volúmenes, lectores) | R3 |
| 6.2 | Frontend: Pestañas *Mi Santuario* (tarjeta *Continuar lectura* y KPIs Admin) y *Acervo Completo* | R4 |
| 6.3 | Gestión interna de *Disciplinas* (activar/ocultar) y tabla de *Usuarios y Permisos* (solo Admin) | R3, R4 |
| **7** | **Calidad, Testing Integral y Puesta en Producción (OE5)** | **R1, R2, R4** |
| 7.1 | Pruebas funcionales E2E (ingesta 285–500 MB en bloques, foco óptico, TTS, RBAC y retome) | R3 |
| 7.2 | Pruebas de rendimiento WebGL/GPU y usabilidad móvil/escritorio (4 pieles y accesibilidad) | R4 |
| 7.3 | Despliegue cloud con SSL/TLS, almacenamiento de PDFs/chunks, backups y monitoreo de uptime | R2, R3 |
| **8** | **Gestión del Proyecto, Documentación y Puesta en Marcha** | **R1** |
| 8.1 | Documentación de gestión y trazabilidad metodológica (TP 1 a TP 5) | R1 |
| 8.2 | Documentación técnica (SAD, DER, API *chunked*, shaders WebGL) y Manual Breve de Uso | R1 |
| 8.3 | Puesta en marcha asistida y capacitación de administradores y lectores | R1 |

---

## 2. Estimación por Dos Técnicas (PERT y Juicio de Expertos)

**Capacidad estimada del equipo de trabajo:** 52,5 hs brutas/semana (equivalente a una célula de 3 roles o dedicación concentrada) con un factor de productividad real del 85 % $\implies$ **44,6 hs netas/semana**.

**Fórmulas PERT:** $E_{\text{PERT}} = \dfrac{O + 4M + P}{6}$  |  Desviación estándar por tarea: $\sigma = \dfrac{P - O}{6}$  |  Global: $\sigma_{\text{total}} = \sqrt{\sum \sigma_i^2}$

| ID | Paquete / Tarea | $O$ | $M$ | $P$ | $E_{\text{PERT}}$ | $\sigma$ | Juicio Exp. |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | **Plataforma Base, Diseño Editorial, Roles y Recorrido 2.5D** | — | — | — | **80.0** | **5.8** | **87.0** |
| 1.1 | Configuración entorno, repo, BD y object storage | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| 1.2 | Diseño UI/UX editorial (4 pieles, tipografía, PC/móvil) | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 1.3 | Motor WebGL 2.5D (5 estancias, Modo Película y fallback) | 14 | 20 | 32 | 21.0 | 3.0 | 23.0 |
| 1.4 | Autenticación (`/login`), usuarios y roles (RBAC) | 10 | 16 | 28 | 17.0 | 3.0 | 18.0 |
| 1.5 | Notificaciones *toast* y estructura responsive/PWA base | 6 | 10 | 14 | 10.0 | 1.3 | 11.0 |
| **2** | **Ingesta Fraccionada de PDFs Pesados y Tokenización** | — | — | — | **63.0** | **6.0** | **70.0** |
| 2.1 | Backend *chunked upload* (20 bloques hasta 500 MB) | 14 | 22 | 36 | 23.0 | 3.7 | 26.0 |
| 2.2 | Extracción semántica de capítulos y tokenización | 14 | 22 | 36 | 23.0 | 3.7 | 25.0 |
| 2.3 | Frontend modal de ingesta, matriz 20 bloques y preview | 10 | 16 | 28 | 17.0 | 3.0 | 19.0 |
| **3** | **Acervo Dual (Carta + Cubiertas 3D) y Disciplinas** | — | — | — | **49.0** | **4.8** | **53.0** |
| 3.1 | Backend catálogo, búsqueda, orden y CRUD disciplinas | 10 | 16 | 28 | 17.0 | 3.0 | 18.0 |
| 3.2 | Frontend *Carta Editorial* y *Cubiertas 3D Táctiles* | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 3.3 | Filtros en vivo, alta rápida disciplinas y Filosofía/FAQ | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| **4** | **Lector Editorial, 4 Pieles y Atril Interactivo en Vivo** | — | — | — | **52.0** | **5.0** | **57.0** |
| 4.1 | Motor 4 pieles literarias, capitular y escala `A-`/`A+` | 10 | 15 | 26 | 16.0 | 2.7 | 17.0 |
| 4.2 | Atril Interactivo en Vivo en portada (cambio en vivo) | 10 | 16 | 28 | 17.0 | 3.0 | 19.0 |
| 4.3 | Lector Santuario Pantalla Completa, progreso y atajos | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| **5** | **Audiolibro Sincronizado, Foco Óptico y Ambiente Sala** | — | — | — | **51.0** | **4.8** | **56.0** |
| 5.1 | Síntesis de voz (*Web Speech*), cadencia y modo silencio | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 5.2 | Motor de Foco Óptico renglón a renglón y autoscroll | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 5.3 | Sintetizador Ambiente Sala (*Web Audio*) y consola | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| **6** | **Espacio Interno (`/biblioteca`), Métricas y Retome** | — | — | — | **46.0** | **4.6** | **49.0** |
| 6.1 | Backend persistencia de renglón y KPIs de acervo | 10 | 15 | 26 | 16.0 | 2.7 | 17.0 |
| 6.2 | Frontend *Mi Santuario* (retome/KPIs) y *Acervo* | 10 | 16 | 28 | 17.0 | 3.0 | 18.0 |
| 6.3 | Gestión de *Disciplinas* y tabla *Usuarios y Permisos* | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| **7** | **Calidad, Testing Integral y Despliegue Cloud** | — | — | — | **45.0** | **4.5** | **52.0** |
| 7.1 | Pruebas funcionales E2E (chunks, foco, TTS y RBAC) | 12 | 18 | 30 | 19.0 | 3.0 | 22.0 |
| 7.2 | Pruebas rendimiento WebGL/GPU y usabilidad PC/móvil | 8 | 12 | 22 | 13.0 | 2.3 | 15.0 |
| 7.3 | Despliegue cloud SSL/TLS, storage PDFs y uptime | 8 | 12 | 22 | 13.0 | 2.3 | 15.0 |
| **8** | **Gestión, Documentación y Puesta en Marcha** | — | — | — | **31.0** | **2.2** | **34.0** |
| 8.1 | Documentación de gestión (TP 1 a TP 5) | 8 | 12 | 16 | 12.0 | 1.3 | 13.0 |
| 8.2 | Documentación técnica (SAD/DER/WebGL) y Manual | 8 | 13 | 18 | 13.0 | 1.7 | 14.0 |
| 8.3 | Puesta en marcha y capacitación de usuarios | 4 | 6 | 8 | 6.0 | 0.7 | 7.0 |
| | **TOTAL DEL PROYECTO (26 TAREAS)** | — | — | — | **417.0 hs** | **13.7 hs** | **458.0 hs** |

---

## 3. Comparación y Justificación de la Estimación Única

| Paquete | PERT (hs) | Juicio Exp. (hs) | Diferencia | $\Delta\%$ |
| :--- | :---: | :---: | :---: | :---: |
| 1. Plataforma Base, Diseño Editorial, Roles y Recorrido 2.5D | 80.0 | 87.0 | +7.0 | +8.8 % |
| 2. Ingesta Fraccionada de PDFs Pesados y Tokenización | 63.0 | 70.0 | +7.0 | +11.1 % |
| 3. Acervo Dual (Carta + Cubiertas 3D) y Disciplinas | 49.0 | 53.0 | +4.0 | +8.2 % |
| 4. Lector Editorial, 4 Pieles y Atril Interactivo en Vivo | 52.0 | 57.0 | +5.0 | +9.6 % |
| 5. Audiolibro Sincronizado, Foco Óptico y Ambiente Sala | 51.0 | 56.0 | +5.0 | +9.8 % |
| 6. Espacio Interno (`/biblioteca`), Métricas y Retome | 46.0 | 49.0 | +3.0 | +6.5 % |
| 7. Calidad, Testing Integral y Despliegue Cloud | 45.0 | 52.0 | +7.0 | +15.6 % |
| 8. Gestión, Documentación y Puesta en Marcha | 31.0 | 34.0 | +3.0 | +9.7 % |
| **TOTAL GENERAL** | **417.0 hs** | **458.0 hs** | **+41.0 hs** | **+9.8 %** |

**Análisis de diferencias:** La brecha global del +9,8 % refleja una consistencia sólida entre ambas técnicas. Las mayores reservas del Juicio de Expertos se ubican en **Calidad y Testing (+15,6 %)** —debido a las pruebas cruzadas de navegadores para WebGL y *Web Speech API*— y en el **Paquete 2 (+11,1 %)**, vinculado a la robustez de la carga fraccionada de PDFs de hasta 500 MB y la limpieza semántica de capítulos y oraciones.

**Decisión de estimación única (Línea Base Adoptada):** Se adopta el promedio aritmético exacto entre PERT y Juicio de Expertos: $(417,0 + 458,0) / 2 = \mathbf{437,5\text{ horas-persona}}$. Este valor se ubica dentro del intervalo de confianza del 95 % de PERT ($417,0 \pm 2 \times 13,7 \implies [389,6\text{ a }444,4\text{ hs}]$), equilibrando rigor cuantitativo con margen preventivo frente a PDFs complejos y compatibilidad de audio.

---

## 4. Esfuerzo, Duración y Costo

### A. Duración del Proyecto

| Recurso / Parámetro | Detalle | Valor |
| :--- | :--- | :--- |
| Capacidad Bruta Semanal | Dedicación equivalente de equipo (3 roles / 5 días) | 52,5 hs/semana |
| Factor de Productividad Real | Coordinación, revisiones y pruebas de validación (15 %) | 85 % |
| **Capacidad Neta Semanal** | $52,5\text{ hs} \times 0,85$ | **44,6 hs/semana** |
| **Duración Calculada** | $437,5\text{ hs} / 44,6\text{ hs/semana}$ | **9,8 semanas (~10 semanas)** |

### B. Presupuesto y Costos

Al utilizar herramientas Open Source, *Web Speech API* y *Web Audio API* nativas sin costos por carácter (R2), el desembolso real se limita a infraestructura cloud y almacenamiento de PDFs, junto con el valor de mercado simulado como referencia de gestión:

| Concepto de Costo | Monto |
| :--- | :--- |
| Hosting Web + Base de Datos Cloud (*Free Tier* / VPS económico 3 meses) | \$0 – \$25 USD |
| Almacenamiento de Objetos para PDFs pesados (Cloudflare R2 / S3 económico) | \$0 – \$10 USD |
| Dominio personalizado opcional (`.editorial` / `.app` / `.com`, 1 año) | \$15 USD |
| Certificado SSL/TLS (Let's Encrypt) y motores nativos WebGL / Web Speech / Web Audio | \$0 USD |
| **TOTAL COSTO REAL DE INFRAESTRUCTURA** | **\$15 – \$50 USD** |
| Costo de Oportunidad Simulado ($437,5\text{ hs} \times \$10\text{ USD/h}$) | \$4.375 USD |
| **PRESUPUESTO TOTAL SIMULADO DE MERCADO** | **\$4.425 USD** |

---

## 5. Análisis de Restricciones y Priorización hacia MVP

| Prioridad | Módulos Incluidos | Esfuerzo Base (PERT) | Tiempo Acum. | Justificación |
| :--- | :--- | :---: | :---: | :--- |
| **Crítica (P1)** | 1. Base/Roles/Recorrido 2.5D + 2. Ingesta PDF Chunked + 3. Acervo Dual y Disciplinas | 192,0 hs | ~4,3 semanas | Núcleo de plataforma privada, carga de PDFs pesados y exploración del catálogo. |
| **Alta (P2)** | + 4. Lector Editorial (4 Pieles + Atril) + 5. Audiolibro, Foco Óptico y Sala | 295,0 hs | ~6,6 semanas | Completa la experiencia distintiva de reposo visual y lectura/escucha sincronizada. |
| **Alta (P3)** | + 6. Espacio Interno (`/biblioteca`), KPIs de Almacenamiento y Retome Exacto | 341,0 hs | ~7,6 semanas | Consolida la administración privada y la continuidad de lectura por usuario. |
| **Complementaria (P4)** | + 7. Testing Integral/Deploy + 8. Documentación y Capacitación | 417,0 hs | 10 semanas | Garantiza estabilidad, rendimiento WebGL, seguridad y adopción fluida. |

---

## 6. Métricas de Software Seleccionadas

1. **Cantidad de Pantallas / Vistas y Modales Únicos (12 vistas/componentes clave):** Portada Arquitectónica 2.5D (5 estancias), Sección Filosofía Editorial, Explorador de Acervo Dual (*Carta* / *Cubiertas 3D*), Atril Interactivo en Vivo, Sección Ingeniería & FAQ, Acceso Dividido (`/login`), Espacio Interno — *Mi Santuario* (Retome + KPIs), *Acervo Completo*, *Disciplinas*, *Usuarios y Permisos* (Admin), Modal de Ingesta PDF Pesado (20 bloques + preview), Modal Nueva Disciplina y Lector Santuario a Pantalla Completa (`/lector/[id]`).
2. **Endpoints / Operaciones de API (~28 operaciones):** Autenticación y sesión RBAC, inicio/carga/cierre de *chunked upload* de PDFs, consulta de estado de tokenización, CRUD de libros y capítulos/oraciones, filtros y búsqueda del catálogo, CRUD y visibilidad de disciplinas, registro/consulta de último renglón leído por usuario, métricas de almacenamiento/lectores y gestión administrativa de cuentas y roles.

---

## 7. Cono de Incertidumbre

En fase de especificación de requisitos, el Cono de Incertidumbre se ubica en un rango de $0,67\times$ a $1,50\times$ (entre $293\text{ y }656\text{ hs}$ sobre la base de $437,5\text{ hs}$). Las tareas con mayor variabilidad inicial son el **Backend de carga fraccionada hasta 500 MB (Tarea 2.1, $\sigma = 3,7\text{ hs}$)** y el **Pipeline de extracción semántica de capítulos y tokenización de oraciones (Tarea 2.2, $\sigma = 3,7\text{ hs}$)**. Al finalizar la Iteración 1, la incertidumbre se comprimirá al rango $0,85\times$ a $1,15\times$, habilitando el seguimiento de valor ganado en el TP N.º 4 y TP N.º 5.
