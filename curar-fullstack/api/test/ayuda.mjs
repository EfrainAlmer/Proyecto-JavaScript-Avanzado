// Cada prueba trabaja sobre una COPIA de data/seed.json en una carpeta temporal: nunca toca db.json.
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.mjs';

export function copiaDatos() {
  const archivo = join(mkdtempSync(join(tmpdir(), 'curar-')), 'db.json');
  copyFileSync(join(import.meta.dirname, '..', 'data', 'seed.json'), archivo);
  return archivo;
}

/** Levanta la app en un puerto libre, ejecuta la prueba y la cierra. */
export async function conServidor(prueba, { origins = [] } = {}) {
  const app = createApp({ archivo: copiaDatos(), origins });
  const server = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const pedir = (ruta, opciones = {}) => fetch(base + ruta, opciones);
  const json = (metodo, ruta, cuerpo) => pedir(ruta, {
    method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
  });
  try { await prueba({ pedir, json }); } finally { server.close(); }
}
