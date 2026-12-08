# GESTIÓN DE DESARROLLO DE SOFTWARE — UNIDAD N.º 6
# TRABAJO PRÁCTICO N.º 5
## PARTE A: SEGUIMIENTO Y CONTROL

| Ficha de Control | Datos y Parámetros del Proyecto |
| :--- | :--- |
| **Proyecto / TFI** | LUMEN — Biblioteca Personal Editorial y Audiolibro con Foco Óptico |
| **Punto de Control** | Auditoría al Cierre de la Semana 5 (50 % del Cronograma Global) |
| **Hito Auditado** | Hito H2 — MVP Ingesta Fraccionada de PDFs Pesados (20 Bloques) + Acervo Dual y Disciplinas |
| **Línea Base del Proyecto (TP 3 / TP 4)** | 10 Semanas · 8 Paquetes (26 tareas) · $BAC = 417,0\text{ hs}$ PERT ($\sigma = 13,7\text{ hs}$) / $458,0\text{ hs}$ Juicio de Expertos (Línea base adoptada: $437,5\text{ hs}$) |
| **Capacidad Neta Semanal** | 44,6 hs/semana (52,5 hs brutas con factor de productividad real del 85 %) |
| **Fecha de Corte / Control** | Fin de Semana 5 (Mitad exacta del cronograma de 10 semanas) |
| **Diagnóstico Integrado** | **EN CONTROL** — Desvío técnico leve dentro del margen de Juicio de Expertos (0 % Riesgos Materializados) |

---

## 1. Indicadores de Seguimiento a la Fecha de Corte (Fin de Semana 5)

Se establece como fecha de corte formal el cierre de la **Semana 5** (punto de auditoría del Hito H2). Según la línea base planificada en el TP N.º 4 ($BAC_{\text{PERT}} = 417,0\text{ hs}$ / $437,5\text{ hs}$ adoptadas), a esta fecha debían encontrarse finalizados los Paquetes 1, 2 y 3, más las tareas 4.1 y 4.2 del Paquete 4 ($16,0 + 17,0 = 33,0\text{ hs}$). Esto configuraba un Valor Planificado acumulado de **$PV = 225,0\text{ hs}$**, equivalente al **54,0 %** del BAC PERT.

| Dimensión | Indicador y Fórmula | Meta / Línea Base | Valor Real al Corte | Estado y Diagnóstico |
| :--- | :--- | :--- | :--- | :--- |
| **1. Cronograma**<br>*(Físico y Temporal)* | • Avance Planificado ($PV\%$)<br>• Avance Físico Real ($EV\%$)<br>• Variación ($SV = EV - PV$)<br>• Desempeño ($SPI = EV / PV$)<br>• Cumplimiento Hitos H1 y H2 | • $PV = 225,0\text{ hs}$ (54,0 %)<br>• $SPI$ meta $\ge 0,95$<br>• H1 (S2) y H2 (S5) al 100 % | • $EV = 213,1\text{ hs}$ (51,1 %)<br>• $SV = -11,9\text{ hs}$ (-2,9 %)<br>• $SPI = 0,947$ (94,7 %)<br>• H1: 100 % \| H2: 100 % (Ingesta + Acervo) | **DESVÍO LEVE (ÁMBAR)**<br>Hito H2 cumplido en Ingesta PDF y Acervo Dual; atraso de 11,9 hs (~1,3 días laborables) en el cierre del Atril Interactivo en Vivo (tarea 4.2 al 30 %). |
| **2. Esfuerzo / Costo**<br>*(Horas-Hombre)* | • Esfuerzo Real Imputado ($AC$)<br>• Variación Esfuerzo ($CV = EV - AC$)<br>• Eficiencia ($CPI = EV / AC$)<br>• Proyección ($EAC = BAC / CPI$) | • $PV$ a S5 $= 225,0\text{ hs}$<br>• $BAC_{\text{PERT}} = 417,0\text{ hs}$<br>• Techo J. Exp. $= 458,0\text{ hs}$<br>• $CPI$ meta $\ge 0,95$ | • $AC = 230,0\text{ hs}$ (55,2 %)<br>• $CV = -16,9\text{ hs}$<br>• $CPI = 0,927$ (92,7 %)<br>• $EAC = 450,1\text{ hs}$ | **DENTRO DEL TECHO (VERDE)**<br>Se consumieron 16,9 hs más que PERT, proyectando un cierre ($EAC = 450,1\text{ hs}$) cómodamente por debajo del techo de 458,0 hs de Juicio de Expertos. |
| **3. Riesgos**<br>*(Matriz TP N.º 4)* | • Tasa Materialización<br>• Efectividad Mitigaciones<br>• Desvíos por Causas Externas | • 5 riesgos (RI1 a RI5)<br>• Meta: 0 riesgos críticos materializados | • **0 de 5 materializados (0,0 %)**<br>• Mitigaciones RI1, RI2 y RI4 100 % efectivas | **ÓPTIMO (VERDE)**<br>Ningún riesgo se materializó. El desvío es estrictamente técnico y responde al ajuste fino del motor de carga fraccionada de PDFs y la tokenización semántica. |

### Interpretación Conjunta y Diagnóstico Metodológico
El 0 % de riesgos materializados demuestra que la limpieza temprana de estructuras PDF complejas (RI1), el respaldo automático GPU del recorrido 2.5D (RI4) y el control del alcance (RI2) evitaron bloqueos. Al contrastar $AC = 230,0\text{ hs}$ contra $PV = 225,0\text{ hs}$, se confirma que el equipo sostuvo su capacidad semanal planificada (+5,0 hs). El valor ganado ($EV = 213,1\text{ hs}$, $SPI = 0,947$, $CPI = 0,927$) evidencia que los Paquetes 1, 2 y 3 convergieron en la práctica hacia las estimaciones de **Juicio de Expertos** (86, 70 y 53 hs reales frente a 87, 70 y 53 hs de J. Exp.), ratificando la solidez de la banda de estimación definida en el TP N.º 3.

---

## 2. Comparación Planificado vs. Real (Semanas 1 a 5)

### 2.1 Evolución Semanal Acumulada (Línea Base PERT vs. Valor Ganado y Esfuerzo Real)

| Semana / Hito | Planificado ($PV$) | Real Ganado ($EV$) | Esfuerzo Real ($AC$) | Variaciones y Estado de Tareas |
| :--- | :--- | :--- | :--- | :--- |
| **Semana 1** | 44,0 hs \| **44,0 hs** (10,6 %) | 44,0 hs \| **44,0 hs** (10,6 %) | 46,0 hs \| **46,0 hs** | $SV = 0,0\text{h}$ ($SPI\ 1,00$) \| $CV = -2,0\text{h}$ ($CPI\ 0,96$)<br>1.1, 1.2 y avance de 1.3 cerrados. Calibración de 4 pieles y tipografía insumió 21 hs (J. Exp.). |
| **Semana 2 (★ H1)** | 45,0 hs \| **89,0 hs** (21,3 %) | 45,0 hs \| **89,0 hs** (21,3 %) | 47,0 hs \| **93,0 hs** | $SV = 0,0\text{h}$ ($SPI\ 1,00$) \| $CV = -4,0\text{h}$ ($CPI\ 0,96$)<br>Paquete 1 cerrado al 100 % (★ Hito H1 cumplido, WebGL + fallback GPU y RBAC activos) e inicio de 2.1. |
| **Semana 3** | 46,0 hs \| **135,0 hs** (32,4 %) | 42,0 hs \| **131,0 hs** (31,4 %) | 46,0 hs \| **139,0 hs** | $SV = -4,0\text{h}$ ($SPI\ 0,97$) \| $CV = -8,0\text{h}$ ($CPI\ 0,94$)<br>2.1 (*chunked upload* en 20 bloques) y 2.2 (tokenización de oraciones) cerrados con precisión J. Exp. |
| **Semana 4** | 45,0 hs \| **180,0 hs** (43,2 %) | 41,0 hs \| **172,0 hs** (41,2 %) | 46,0 hs \| **185,0 hs** | $SV = -8,0\text{h}$ ($SPI\ 0,96$) \| $CV = -13,0\text{h}$ ($CPI\ 0,93$)<br>Se cierra Paquete 2 (100 %) y se completan 3.1 y 3.2 (API catálogo + vista *Carta* y *Cubiertas 3D*). |
| **Semana 5 (★ H2)** | 45,0 hs \| **225,0 hs** (54,0 %) | 41,1 hs \| **213,1 hs** (51,1 %) | 45,0 hs \| **230,0 hs** | $SV = -11,9\text{h}$ ($SPI\ 0,947$) \| $CV = -16,9\text{h}$ ($CPI\ 0,927$)<br>Se cierra Paquete 3 (100 %, ★ Hito H2 aprobado) y 4.1 (motor de 4 pieles). Resta 70 % de 4.2 (11,9 hs). |

### 2.2 Desempeño Acumulado por Paquete de Trabajo al Corte (Fin S5)

| Paquete de Trabajo | Planificado ($PV$) | Ganado Real ($EV$) | Esfuerzo Real ($AC$) | Estado al Corte |
| :--- | :---: | :---: | :---: | :--- |
| Paquete 1: Plataforma Base, Diseño Editorial, Roles y 2.5D | 80,0 hs (100 %) | 80,0 hs (100 %) | 86,0 hs | **COMPLETADO** (J. Exp.: 87 hs) |
| Paquete 2: Ingesta Fraccionada de PDFs y Tokenización | 63,0 hs (100 %) | 63,0 hs (100 %) | 70,0 hs | **COMPLETADO** (J. Exp.: 70 hs) |
| Paquete 3: Acervo Dual (*Carta* / *3D*) y Disciplinas | 49,0 hs (100 %) | 49,0 hs (100 %) | 53,0 hs | **COMPLETADO** (J. Exp.: 53 hs) |
| Paquete 4: Lector Editorial y Atril en Vivo (4.1 y 4.2) | 33,0 hs (63,5 %) | 21,1 hs (40,6 %) | 21,0 hs | **EN CURSO** (Resta 70 % de 4.2) |
| **TOTALES AL CORTE (S5)** | **225,0 hs** | **213,1 hs** | **230,0 hs** | **Desvío: -11,9 hs en cronograma** |

---

## 3. Análisis de Desvíos y Causa Raíz

* **Descarte de bloqueos externos (0 % riesgos activados):** Las escenas arquitectónicas base, las fuentes tipográficas y el entorno de almacenamiento estuvieron disponibles a tiempo, y no se aceptaron cambios fuera de alcance.
* **Causa Raíz Primaria — Convergencia de horas hacia Juicio de Expertos en el motor WebGL y la ingesta de PDFs pesados:**
  * **Paquete 1 (Plataforma Base y Recorrido 2.5D):** PERT estimaba 80,0 hs frente a 87,0 hs de Juicio de Expertos. Afinar el shader GLSL con mapas de profundidad, motas de polvo cálidas y el respaldo automático GPU sin tartamudeo consumió 86,0 hs reales.
  * **Paquete 2 (Ingesta Fraccionada de PDFs Pesados y Tokenización):** PERT estimaba 63,0 hs frente a 70,0 hs de Juicio de Expertos. Garantizar la transmisión paralela en 20 bloques para archivos de hasta 500 MB y la limpieza semántica de saltos de página/encabezados al tokenizar oraciones demandó exactamente 70,0 hs reales.
  * **Efecto de desplazamiento:** Esas ~17 hs adicionales respecto a PERT desplazaron 11,9 hs del Atril Interactivo en Vivo (tarea 4.2) al arranque de la Semana 6.

---

## 4. Plan de Acción Correctiva y Recuperación

| Código y Acción Correctiva | Causa Raíz que Resuelve | Implementación Operativa Concreta | Impacto Cuantificable |
| :--- | :--- | :--- | :--- |
| **AC-1: Reutilización de componentes de pliego/pieles entre Atril y Lector (4.2/4.3) y consola acústica unificada (5.1/5.3)** | Desfasaje de -11,9 hs al cierre de S5 por mayor esfuerzo en WebGL y el pipeline de ingesta PDF. | • Compartir un único componente de pliego editorial (`literary-sheet`) y el mismo controlador de 4 pieles/tipografía entre el Atril en Vivo y el Lector Santuario a Pantalla Completa (ahorro de **5,0 hs** en Paquete 4).<br>• Unificar el motor de reproducción (`stage` / `reader`), el ecualizador y el sintetizador de Ambiente de Sala bajo una misma máquina de estados con pruebas automatizadas de cadencia (ahorro de **6,0 hs** en Paquete 5). | • Recupera **11,0 hs netas** antes del Hito H3 (Fin S7).<br>• Eleva el $SPI$ nuevamente por encima de $0,98$. |
| **AC-2: Absorción del margen restante en la holgura de Semanas 9 y 10** | Brecha residual de esfuerzo (+9,8 % entre PERT y Juicio de Expertos). | • En el Gantt (TP 4), las Semanas 9 y 10 conservan holgura frente a la capacidad neta de 44,6 hs/sem.<br>• Se asigna esa reserva para absorber el saldo remanente sin estrés ni costos adicionales. | • Garantiza el cierre del Hito H4 en la Semana 10 dentro de la línea base adoptada (437,5 hs) y bajo el techo de 458,0 hs. |

---

## 5. Reporte de Avance para Interesados Clave (1 Página Ejecutiva)

> **REPORTE EJECUTIVO DE AVANCE N.º 02 — CORTE SEMANA 5 (MITAD DE PROYECTO)**  
> **Estado:** EN CONTROL · **51,1 % Avance Físico Real** · **0 % Riesgos Materializados**  
> **Para:** Administrador / Curador del Proyecto LUMEN

1. **Resumen de Estado:** Al cumplirse la mitad exacta del cronograma (Semana 5 de 10), **LUMEN** registra un avance físico real del 51,1 % frente al 54,0 % planificado, manteniendo intacta la fecha de entrega final al cierre de la Semana 10.
2. **Módulos Ya Completados y Operativos (100 %):**
   * **Portada Arquitectónica 2.5D y Roles (RBAC):** Recorrido fluido por las 5 estancias con Modo Película y respaldo automático GPU, acceso `/login` y separación estricta entre *Administrador* y *Lector* validados.
   * **Ingesta Fraccionada de PDFs Pesados (hasta 500 MB):** Transmisión en 20 bloques paralelos sin congelar la interfaz, tokenización de capítulos/oraciones y previsualización en vivo del pliego editorial al 100 %.
   * **Acervo Dual y Disciplinas:** Catálogo en vista *Carta Editorial* y *Cubiertas 3D Táctiles* con búsqueda en tiempo real, ordenamiento y alta de disciplinas al 100 %.
3. **Explicación de la Leve Variación (~1,3 días):** La diferencia de 11,9 horas se destinó a asegurar la estabilidad de la carga de PDFs de hasta 500 MB y la fluidez del recorrido 2.5D. Se mantiene dentro del margen previsto de Juicio de Expertos (458 hs máximas), sin costos extra ni impacto en la fecha final.
4. **Próximo Punto de Control (Fin Semana 7 — Hito H3):** Entregaremos el Atril Interactivo en Vivo, el Lector Santuario a Pantalla Completa con las 4 pieles literarias y el motor completo de Audiolibro con Foco Óptico renglón por renglón y Ambiente Acústico de Sala.
