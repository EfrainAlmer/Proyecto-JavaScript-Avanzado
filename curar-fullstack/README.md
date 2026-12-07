# Curar · Fullstack (Labs 16 y 17)

Copia del proyecto Curar integrada con **Express**. El proyecto original (React + json-server) queda intacto en `PROYECTO - REACT/`.

Un único backend Express y tres clientes que lo consumen por HTTP con JSON:

```
React (Curar) ── proxy Vite /api ──────────┐
Vue ─────────── proxy Vite /api ───────────┼──> Express :3001 ──> middleware → rutas → store → data/db.json
Next ────────── Server Component / Route Handler (BFF) ┘
```

| Carpeta | Qué es | Puerto |
| --- | --- | --- |
| `api/` | Express 5: middleware, rutas, reglas de negocio (`store`) y datos en `data/db.json` | 3001 |
| `react/` | Copia de Curar (React 19), ahora contra Express | 5173 |
| `vue/` | Cliente Vue 3 + Vite (directorio de médicos y mis citas) | 5174 |
| `next/` | Cliente Next.js 16 · App Router (sedes y libro de reclamaciones) | 3000 |

## Puesta en marcha

```bash
# Terminal 1 · Express (siempre primero)
cd api
npm install
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
npm run dev                   # http://127.0.0.1:3001/health → {"status":"ok"}

# Terminal 2 · React
cd react
npm install
npm run dev                   # http://127.0.0.1:5173

# Terminal 3 · Vue
cd vue
npm install
npm run dev                   # http://127.0.0.1:5174

# Terminal 4 · Next
cd next
npm install
npm run dev                   # http://127.0.0.1:3000
```

> **`npm run reset` con Express encendido no basta.** Express lee `db.json` al arrancar y trabaja en memoria; en la siguiente escritura volvería a guardar lo anterior. Orden correcto: detener Express (Ctrl+C) → `npm run reset` → `npm run dev`.

| Script en `api/` | Qué hace |
| --- | --- |
| `npm test` | 17 pruebas: 7 de reglas (sin Express) y 10 HTTP (app real en un puerto libre, con copia de los datos) |
| `npm run reset` | Copia `data/seed.json` sobre `data/db.json`. **Ejecutar antes de cada commit y de la presentación.** |
| `npm run datos` | Regenera `seed.json` y `db.json` con fechas a partir de hoy |

Cuentas: paciente `12345678` / `paciente123` · médico `87654321` / `medico123` · admin `11112222` / `admin123`.

## Un flujo completo por integrante

Cada flujo va de la interfaz a Express y vuelve. Las rutas de `routes.mjs` están numeradas igual que esta tabla.

| # | Integrante | Cadena | Funcionalidad | Ruta Express | Respuestas |
| --- | --- | --- | --- | --- | --- |
| 1 | Jesus | React → proxy → Express | Iniciar sesión (+ cadena de middleware) | `POST /api/login` | 200 · 401 · 422 |
| 2 | Angelo | React → proxy → Express | Reservar cita | `POST /api/citas` | 201 + `Location` · 409 · 422 |
| 3 | Omar | Vue → proxy → Express | Directorio de médicos con filtro | `GET /api/medicos?especialidad=` | 200 |
| 4 | Efrain | Next (servidor y Route Handler) → Express | Sedes y libro de reclamaciones | `GET /api/sedes` · `POST /api/reclamos` | 200 · 201 · 422 |
| 5 | Jhon | Vue → proxy → Express | Mis citas: consultar y cancelar | `GET /api/citas?dni=` · `PATCH /api/citas/:id` | 200 · 404 · 409 · 422 |

### Dónde está cada parte en Express

| Archivo | Qué contiene |
| --- | --- |
| `api/server.mjs` | Lee `.env` y arranca (`listen`). |
| `api/src/app.mjs` | Orden del middleware: id + log (l. 17) → CORS (l. 31) → `express.json` (l. 39) → rutas (l. 44–45) → 404 (l. 48) → errores (l. 51). |
| `api/src/routes.mjs` | Login l. 18 · reservar l. 24 · médicos l. 31 · reclamos l. 36 · citas del paciente l. 43 · cambiar estado l. 48. |
| `api/src/store.mjs` | Reglas: `login` l. 96 · `reservar` l. 107 · `medicos` l. 130 · `crearReclamo` l. 139 · `citas` l. 160 · `cambiarEstado` l. 168. |
| `api/src/recursos.mjs` | Router genérico (como json-server) para que el resto de Curar siga funcionando. **No se presenta.** |

### Cliente Vue (`vue/`)

Misma organización que el Lab 16: `http.mjs` (Fetch + tiempo límite + contrato, sin Vue) y componentes con `<script setup>`. Sin Vue Router: la pestaña activa es un `ref` en `App.vue`.

| Archivo | Omar · Directorio | Jhon · Mis citas |
| --- | --- | --- |
| Componente | `components/DirectorioMedicos.vue` | `components/MisCitas.vue` |
| Estado (`ref`) | l. 12–18: `especialidad`, `busqueda`, `medicos` | l. 12–19: `dni`, `citas`, `guardando`, `errorLectura`, `errorEscritura` |
| Derivado (`computed`) | l. 20–24: filtro por nombre **sin petición** | l. 21–22: `dniValido`, `activas` |
| Ida y vuelta | l. 26 `cargar()` · l. 43 `watch(especialidad)` → nueva petición | l. 24 `consultar()` · l. 38 `cancelar()` → PATCH y vuelve a leer |
| Hijo (props / evento) | `MedicoCard.vue`: prop `medico` (l. 69 del padre) | `CitaFila.vue`: props + `emit('cancelar')` (l. 12 y 19; el padre escucha en l. 80) |
| Capa HTTP | `http.mjs` l. 44 `listarMedicos` | `http.mjs` l. 50 `citasDe` · l. 53 `cancelarCita` |

`npm test` en `vue/` (3 pruebas) ejecuta `http.mjs` contra el Express real con una copia de los datos; necesita `npm install` hecho en `api/`.

**Demostrar el 409 de Jhon:** abrir Mis citas en **dos pestañas**, cancelar una cita en la primera y luego la misma en la segunda (que tiene datos viejos): Express responde 409 y la lista se corrige. Es la misma prueba «reserva desde Vue desactualizado» del Lab 16.

**Historia encadenada:** la cita que Angelo reserva en React (paciente 12345678) aparece en Mis citas de Vue y es la que Jhon cancela; en el directorio de Omar, «Reservar en Curar» abre la reserva de React con ese médico.

### Cliente Next (`next/`)

Misma organización que el Lab 16. Dos formas de llegar a Express:

- **Lectura en el servidor de Next** (Server Component): `page.jsx` llama a Express antes de enviar la página. El HTML ya trae las sedes (compruébalo con *Ver código fuente*). Sin CORS: es servidor a servidor.
- **Escritura desde el navegador por el BFF**: el formulario (`'use client'`) hace POST a `/api/reclamos` **de Next** (mismo origen); el Route Handler lo reenvía a Express y conserva el código (201 / 422). Si Express está apagado responde 502, nunca un falso «registrado».

| Paso del flujo de Efrain | Archivo | Línea |
| --- | --- | --- |
| Lista de sedes en el servidor (`force-dynamic`, `await listarSedes`) | `app/page.jsx` | 7, 13 |
| Detalle `/sedes/[id]` (`await params`, 404 → `notFound()`) | `app/sedes/[id]/page.jsx` | 10, 15 |
| El servidor lee las sedes y entrega el formulario de cliente | `app/reclamos/page.jsx` | 10, 14, 24 |
| Formulario de cliente (`'use client'`, `useState`, `useRef` como candado) | `app/reclamos/FormReclamo.jsx` | 1, 11–15 |
| Envío del reclamo | `app/reclamos/FormReclamo.jsx` → `lib/http.mjs` | 19, 29 → 42 |
| Route Handler (BFF) que reenvía a Express | `app/api/reclamos/route.js` | 5, 7, 15 |
| Express: ruta y regla (código, fecha y estado los pone el servidor) | `api/src/routes.mjs` · `api/src/store.mjs` | 36 · 139 |

`npm test` en `next/` (4 pruebas) ejecuta el Route Handler y la capa HTTP contra el Express real; necesita `npm install` en `api/`. Opcional: `cp .env.example .env.local` si Express no está en `127.0.0.1:3001`.

**Historia encadenada:** el reclamo registrado en Next aparece en el Curar de React, en Administración → pestaña «Libro de Reclamaciones» (admin `11112222`).

### Qué cambió en la copia de React

| Archivo | Cambio |
| --- | --- |
| `vite.config.ts` | El proxy apunta a `127.0.0.1:3001` y ya no quita el prefijo `/api`. |
| `services/curarApi.ts` (l. 35) | Nuevo `login()`: `POST /api/login`. |
| `context/AuthContext.tsx` (l. 84) | `ingresar()` ya no compara la contraseña en el navegador: llama a Express; un 401 significa credenciales incorrectas. |
| `pages/CuentaPaciente.tsx` | La contraseña actual se comprueba con el mismo `POST /api/login`. |
| `services/contract.ts`, `types/cita.ts` | `password` es opcional: Express nunca la devuelve. |
| `package.json` | Sin json-server; `datos` y `reset` pasan a `api/`. |

El flujo de Angelo no necesitó cambios en React: el cliente ya traducía el 409 (`mensajeHttp`), y ahora es Express quien lo produce de forma atómica.

## Diferencias con el Lab 17 (decisiones)

- **Persistencia en archivo** en lugar de memoria: lo que se reserva durante la presentación no se pierde al reiniciar. La escritura es atómica (`.tmp` + `rename`).
- **Router genérico** para el resto de recursos: sin él, la copia de React se rompería en todas las páginas que no se presentan.
- Las contraseñas siguen en texto plano en el JSON (sin hash): es un proyecto académico, no apto para producción.
