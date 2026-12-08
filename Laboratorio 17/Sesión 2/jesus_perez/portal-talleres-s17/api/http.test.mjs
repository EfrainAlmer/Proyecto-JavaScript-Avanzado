import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from './src/app.mjs';

const ORIGIN = 'http://localhost:5173';

async function withServer(fn, options = {}) {
  const app = createApp({ origins: [ORIGIN], labModes: true, ...options });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body, type = 'application/json') => fetch(`${base}/api/reservas`, {
    method: 'POST', headers: { 'Content-Type': type }, body,
  });
  const helpers = {
    base,
    get: (path, init) => fetch(`${base}${path}`, init),
    post,
    reserve: (seats, workshopId = 'react') => post(JSON.stringify({ workshopId, seats })),
  };
  try { await fn(helpers); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

test('Catálogo: salud, lista y detalle', () => withServer(async ({ get }) => {
  assert.deepEqual(await (await get('/health')).json(), { status: 'ok' });
  const list = await get('/api/talleres');
  assert.equal(list.status, 200);
  assert.deepEqual((await list.json()).map(w => w.seats), [2, 3, 4]);
  const one = await get('/api/talleres/react');
  assert.equal((await one.json()).id, 'react');
}));

test('POST válido: 201, Location y recibo consultable', () => withServer(async ({ reserve, get, base }) => {
  const r = await reserve(1);
  assert.equal(r.status, 201);
  const receipt = await r.json();
  assert.equal(receipt.remaining, 1);
  assert.equal(r.headers.get('location'), `/api/reservas/${receipt.id}`);
  const again = await get(r.headers.get('location'));
  assert.equal(again.status, 200);
  assert.deepEqual(await again.json(), receipt);
  assert.ok(base);
}));

test('Errores de cuerpo: 400, 413, 415 y 422', () => withServer(async ({ post, reserve, get }) => {
  assert.equal((await post('{')).status, 400);
  assert.equal((await post('x'.repeat(5000))).status, 413);
  assert.equal((await post('{}', 'text/plain')).status, 415);
  assert.equal((await post('{"workshopId":"react","seats":"1"}')).status, 422);
  assert.equal((await reserve(0)).status, 422);
  const detail = await (await get('/api/talleres/react')).json();
  assert.equal(detail.seats, 2);
}));

test('404 y 405 con Allow', () => withServer(async ({ get }) => {
  assert.equal((await get('/api/talleres/x')).status, 404);
  assert.equal((await get('/api/reservas/x')).status, 404);
  assert.equal((await get('/nada')).status, 404);
  const r = await get('/api/reservas');
  assert.equal(r.status, 405);
  assert.equal(r.headers.get('allow'), 'POST');
  const t = await get('/api/talleres', { method: 'POST' });
  assert.equal(t.status, 405);
}));

test('Concurrencia: un éxito y un conflicto', () => withServer(async ({ get, reserve }) => {
  const r = await Promise.all([reserve(2), reserve(2)]);
  assert.deepEqual(r.map(x => x.status).sort(), [201, 409]);
  const detail = await get('/api/talleres/react');
  assert.equal((await detail.json()).seats, 0);
}));

test('CORS: origen permitido, preflight y origen no permitido', () => withServer(async ({ get, base }) => {
  const ok = await get('/api/talleres', { headers: { Origin: ORIGIN } });
  assert.equal(ok.headers.get('access-control-allow-origin'), ORIGIN);
  const pre = await fetch(`${base}/api/reservas`, {
    method: 'OPTIONS',
    headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type' },
  });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), ORIGIN);
  const bad = await get('/api/talleres', { headers: { Origin: 'https://example.org' } });
  assert.equal(bad.status, 200);
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
}));

test('Simulaciones: vacío, 503, inválido y desactivadas sin LAB_MODES', async () => {
  await withServer(async ({ get }) => {
    assert.deepEqual(await (await get('/api/talleres?modo=vacio')).json(), []);
    assert.equal((await get('/api/talleres?modo=error')).status, 503);
    const inv = await (await get('/api/talleres?modo=invalido')).json();
    assert.equal(typeof inv[0].seats, 'string');
  });
  await withServer(async ({ get }) => {
    const r = await get('/api/talleres?modo=error');
    assert.equal(r.status, 200);
    assert.equal((await r.json()).length, 3);
  }, { labModes: false });
});
