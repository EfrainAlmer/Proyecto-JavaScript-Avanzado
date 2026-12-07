# Portal de talleres UTP — Semana 17 (Express.js)

API REST modular con Express 5 y los clientes Vue y Next.js de la semana 16.

```
api/    Express 5: server.mjs, src/{app,routes,store}.mjs y pruebas
vue/    SPA Vue 3 + Vite (puerto 5173)
next/   Next.js App Router (puerto 3000)
tests/  pruebas de compatibilidad con los clientes
```

## Uso

```bash
cd api
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
npm run dev                 # http://127.0.0.1:3001  (dejar abierta)
npm test                    # 6 de dominio + 7 HTTP

# Desde la raíz (con las dependencias de api instaladas)
node --test tests/http.test.mjs

# Clientes, en otras terminales (uno de cada vez si usas React en 5173)
cd vue  && npm install && npm run dev
cd next && npm install && npm run dev
```

Reiniciar la API restablece los cupos (2, 3 y 4).
