// Composición de middleware (como app.mjs del Lab 17). El ORDEN importa:
// 1) identificar y registrar la petición  2) CORS  3) leer JSON  4) rutas  5) 404  6) errores.
// Un middleware que no termina la respuesta llama a next(); next() pasa el control, no responde.
import { randomUUID } from 'node:crypto';
import cors from 'cors';
import express from 'express';
import { createRecursos } from './recursos.mjs';
import { createRoutes } from './routes.mjs';
import { createStore, HttpError } from './store.mjs';

export function createApp({ archivo, guardar = true, origins = [], log = false } = {}) {
  const app = express();
  const store = createStore({ archivo, guardar });
  app.disable('x-powered-by');

  // 1 · Identificador por petición + una línea de log al terminar (método, ruta, estado y milisegundos).
  app.use((req, res, next) => {
    const requestId = randomUUID();
    res.set('X-Request-Id', requestId);
    res.set('Cache-Control', 'no-store');
    const inicio = performance.now();
    if (log) res.on('finish', () => console.log(JSON.stringify({
      requestId, method: req.method, path: req.originalUrl, status: res.statusCode,
      ms: Math.round(performance.now() - inicio),
    })));
    next();
  });

  // 2 · CORS: solo los orígenes de .env pueden LEER la respuesta desde el navegador.
  //     No es seguridad: curl o un servidor (proxy de Vite, BFF de Next) no pasan por CORS.
  app.use(cors({
    origin: (origin, done) => done(null, !!origin && origins.includes(origin)),
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    exposedHeaders: ['Location', 'X-Request-Id'],
  }));

  // 3 · Convierte el cuerpo JSON en req.body (máximo 16 kB; si no es JSON válido → 400).
  app.use(express.json({ limit: '16kb', strict: false }));

  app.get('/health', (req, res) => res.json({ status: 'ok' }));

  // 4 · Rutas: primero las cinco con reglas propias; si ninguna coincide, el router genérico.
  app.use('/api', createRoutes(store));
  app.use('/api', createRecursos(store));

  // 5 · Nada coincidió.
  app.use((req, res) => res.status(404).json({ message: 'Ruta desconocida' }));

  // 6 · Errores (4 parámetros, siempre al final): todo fallo sale como JSON con su código.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    const status = err.status;
    if (Number.isInteger(status) && status >= 400 && status < 500) {
      return res.status(status).json({ message: status === 413 ? 'Cuerpo demasiado grande' : 'Solicitud inválida' });
    }
    console.error('Error interno', res.get('X-Request-Id'), err);
    res.status(500).json({ message: 'Error interno' });
  });

  return app;
}
