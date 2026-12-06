// Arranque: lee la configuración de .env (node --env-file) y escucha. createApp() no escucha,
// así las pruebas crean su propia instancia en un puerto libre y con una copia de los datos.
import { join } from 'node:path';
import { createApp } from './src/app.mjs';

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '127.0.0.1';
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT debe ser un entero entre 1 y 65535');

const origins = (process.env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const archivo = join(import.meta.dirname, 'data', 'db.json');
const app = createApp({ archivo, origins, log: true });
app.listen(port, host, () => console.log(`API Curar (Express): http://${host}:${port}`));
