# Portal de talleres UTP — Semana 16 (Vue.js y Next.js)

Dos interfaces para una misma API REST (la de la semana 15).

```
api/    servidor HTTP en memoria (puerto 3001) y sus pruebas
vue/    SPA Vue 3 + Vite (puerto 5173)
next/   Next.js App Router (puerto 3000)
tests/  pruebas adicionales
```

## Uso

```bash
# Raíz: pruebas y API (no requiere instalar paquetes)
node --test api/server.test.mjs tests/http.test.mjs
node api/server.mjs          # dejar abierta

# Otra terminal
cd vue  && npm install && npm run dev     # http://127.0.0.1:5173
# Otra terminal
cd next && npm install && npm run dev     # http://127.0.0.1:3000
```

Reiniciar la API restablece los cupos (2, 3 y 4).
Para otro host de API en Next: `next/.env.local` con `API_BASE_URL=...`.
