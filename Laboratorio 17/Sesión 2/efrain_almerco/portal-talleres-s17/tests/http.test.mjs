import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createApp } from '../api/src/app.mjs';
import { workshops, receipt, list, reserve } from '../vue/src/http.mjs';

let server, base;
before(async () => {
  server = createApp({ labModes: true }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise(resolve => server.close(resolve)));

test('Contratos: rechazan datos con forma incorrecta', () => {
  assert.throws(() => workshops([{ id: 'react', seats: '2' }]));
  assert.throws(() => workshops({}));
  assert.deepEqual(workshops([]), []);
  assert.throws(() => receipt({ id: 'x', workshopId: 'react', seats: 9, remaining: 0 }));
  assert.throws(() => receipt(null));
});

test('Cliente HTTP con API Express real: lectura y reserva', async () => {
  const before = await list(base);
  assert.deepEqual(before.map(w => w.seats), [2, 3, 4]);
  const r = await reserve({ workshopId: 'pruebas', seats: 2 }, base);
  assert.equal(r.remaining, 2);
  assert.equal((await list(base)).find(w => w.id === 'pruebas').seats, 2);
  await assert.rejects(() => reserve({ workshopId: 'pruebas', seats: 4 }, base), /409/);
  await assert.rejects(() => list(base, 'error'), /503/);
  await assert.rejects(() => list(base, 'invalido'), /Contrato/);
});

test('Los módulos HTTP de Vue y Next son idénticos', async () => {
  const a = await readFile(new URL('../vue/src/http.mjs', import.meta.url), 'utf8');
  const b = await readFile(new URL('../next/lib/http.mjs', import.meta.url), 'utf8');
  assert.equal(a, b);
});

test('Route Handler de Next reenvía el POST y conserva el estado', async () => {
  process.env.API_BASE_URL = base;
  const { POST } = await import('../next/app/api/reservas/route.js');
  const call = (body) => POST(new Request('http://localhost/api/reservas', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
  }));
  const ok = await call(JSON.stringify({ workshopId: 'accesibilidad', seats: 1 }));
  assert.equal(ok.status, 201);
  assert.equal((await ok.json()).remaining, 2);
  assert.equal((await call(JSON.stringify({ workshopId: 'accesibilidad', seats: 9 }))).status, 422);
  process.env.API_BASE_URL = 'http://127.0.0.1:9';
  assert.equal((await call('{}')).status, 502);
  process.env.API_BASE_URL = base;
});
