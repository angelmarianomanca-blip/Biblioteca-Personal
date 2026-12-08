# Biblioteca Personal — Santuario Editorial, PDF & Audiolibro con Foco Óptico

Plataforma web full stack construida con **Next.js (App Router)**, **TypeScript**, **Tailwind CSS + shadcn/ui**, **Drizzle ORM (SQLite local / Turso libSQL en producción)**, **WebGL GLSL 2.5D**, **Web Speech API** y **Web Audio API**, implementando el alcance completo **v1.0 + CR-01** (Marcadores y Notas por Renglón Exportables en Markdown) y fidelidad total a la dirección de arte editorial de `./mockup/`.

---

## Características principales

- **Portada Arquitectónica 2.5D (`/`)**: Motor WebGL GLSL con 5 estancias (`/public/scenes/scene-01.jpg` a `scene-05.jpg`), partículas de polvo cálido, grano 35mm y respaldo automático GPU/CSS para `prefers-reduced-motion` o dispositivos sin WebGL (RI4). Incluye Modo Película manos libres, Manifiesto Editorial progresivo, Catálogo Dual (*Carta Editorial* y *Cubiertas 3D*), Atril Interactivo en Vivo y acordeón FAQ.
- **Ingesta Fraccionada de PDFs Pesados (hasta 500 MB)**: Transmisión real dividida en **20 bloques (*chunks*)** con reintento automático por bloque (hasta 3 intentos, RI5), ensamblado y extracción real de texto/capítulos/oraciones en servidor (`pdf-parse`) y publicación atómica en transacción. Incluye simulador de volumen ilustrado de 285 MB y previsualización en vivo con las 4 pieles.
- **Lector Santuario a Pantalla Completa (`/lector/[id]`)**: Cuatro pieles literarias calibradas (*Marfil Clásico*, *Sepia Pergamino*, *Tinta Nocturna*, *Bosque Botánico*), letra capitular, Foco Óptico renglón por renglón (`blur 2.2px` periférico), Audiolibro sincronizado con Web Speech API + temporizador de cadencia inteligente (RI3), Ambiente Acústico de Sala sintetizado 100% con Web Audio API, atajos de teclado (`Espacio`, `↑/↓`, `F`, `N`, `Esc`) y persistencia exacta del progreso.
- **Marcadores y Notas por Renglón Exportables (CR-01)**: Anotaciones privadas por usuario asociadas al renglón activo, panel lateral (*Sheet*) y exportación en archivo Markdown limpio (`.md`).
- **Descarga en celular (PWA)**: `manifest.json`, Service Worker (`/sw.js`), íconos 192/512px y botón interactivo *Descargar en celular* compatible con Android (Chrome/Edge) e iOS (Safari).
- **Descarga de PDF con diseño editorial e índice dinámico (`GET /api/libros/[id]/pdf?piel=...`)**: genera un PDF maquetado con la piel literaria elegida (Marfil, Sepia, Nocturna o Bosque), portada ceremonial, **Índice de Contenidos** construido a partir de los capítulos extraídos del PDF leído con números de página reales y enlaces clickeables, y pliegos con letra capitular.
- **Espacio Interno (`/biblioteca`) y Seguridad RBAC en 3 Barreras**: Middleware Edge + Server Components + Servicios (`src/services/*`) verificando sesión `httpOnly` firmada con HMAC-SHA256 y estado `activo` contra base de datos en cada request.

---

## Arquitectura por capas

- `src/db/`: Esquema Drizzle (`schema.ts`), conexión SQLite/Turso (`index.ts`), migración (`migrate.ts`) y seed idempotente vía servicios (`seed.ts`).
- `src/lib/`: Errores estándar (`errors.ts`), esquemas Zod compartidos (`schemas/index.ts`), autenticación HMAC + DB (`auth.ts`, `session-token.ts`), extractor semántico PDF (`pdf-extractor.ts`), wrapper REST (`api-handler.ts`).
- `src/services/`: **Única capa de reglas de negocio** (`auth`, `usuarios`, `disciplinas`, `libros`, `ingesta`, `progreso`, `notas`, `santuario`).
- `src/app/api/**`: 29 endpoints REST delgados que delegan en servicios.
- `src/app/**` y `src/components/lumen/**`: Interfaz editorial fiel al mockup.

---

## Puesta en marcha local

```bash
pnpm install
cp .env.example .env
pnpm run db:migrate
pnpm run db:seed
pnpm run dev
```

Abrir [http://localhost:3000](http://localhost:3000).

### Variables de entorno (`.env.example`)

| Variable | Descripción | Valor por defecto |
| :--- | :--- | :--- |
| `DATABASE_URL` | URL de SQLite local o Turso (`libsql://...`) | `file:./local.db` |
| `DATABASE_AUTH_TOKEN` | Token de Turso (solo producción) | _(vacío)_ |
| `AUTH_SECRET` | Secreto HMAC-SHA256 (mínimo 32 caracteres en prod) | `lumen-dev-secret-...` |
| `STORAGE_DIR` | Carpeta local para PDFs ensamblados y chunks | `./storage/pdfs` |
| `MAX_STORAGE_GB` | Cuota de almacenamiento para alerta del 85% (RI5) | `10` |
| `NEXT_PUBLIC_ALLOW_DEMO_LOGIN` | Muestra botones de acceso rápido demo en `/login` | `true` |

---

## Usuarios iniciales (`pnpm run db:seed`)

| Nombre | Correo | Contraseña | Rol | Estado |
| :--- | :--- | :--- | :--- | :--- |
| Laura Méndez | `laura@biblioteca.personal` | `BibliotecaAdmin2026!` | `admin` | Activa |
| Pablo Ruiz | `pablo@biblioteca.personal` | `BibliotecaLector2026!` | `lector` | Activo |
| Sofía Alarcón | `sofia@biblioteca.personal` | `BibliotecaLector2026!` | `lector` | Activa |
| Martín Herrera | `martin@biblioteca.personal` | `BibliotecaLector2026!` | `lector` | Suspendido (rechazado con `401`) |
