// Pruebas HTTP: la app real en un puerto libre, comprobando códigos, cabeceras y JSON.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conServidor } from './ayuda.mjs';

const CITA = { dniPaciente: '12345678', medicoId: 'm1', seguro: 'SIS', fecha: '2030-01-07', hora: '08:00' };

test('GET /health y 404 general en JSON', () => conServidor(async ({ pedir }) => {
  assert.deepEqual(await (await pedir('/health')).json(), { status: 'ok' });
  const r = await pedir('/nada');
  assert.equal(r.status, 404);
  assert.equal((await r.json()).message, 'Ruta desconocida');
}));

test('POST /api/login: 200 sin contraseña, 401 y 415', () => conServidor(async ({ pedir, json }) => {
  const ok = await json('POST', '/api/login', { dni: '87654321', password: 'medico123' });
  assert.equal(ok.status, 200);
  const u = await ok.json();
  assert.equal(u.medicoId, 'm1');
  assert.equal('password' in u, false);
  assert.equal((await json('POST', '/api/login', { dni: '87654321', password: 'mal' })).status, 401);
  assert.equal((await pedir('/api/login', { method: 'POST', body: 'dni=1' })).status, 415);
}));

test('POST /api/citas: 201 + Location; misma hora → 409; JSON roto → 400', () => conServidor(async ({ pedir, json }) => {
  const r = await json('POST', '/api/citas', CITA);
  assert.equal(r.status, 201);
  const cita = await r.json();
  assert.equal(r.headers.get('location'), `/api/citas/${cita.id}`);
  assert.equal((await (await pedir(r.headers.get('location'))).json()).estado, 'Pendiente');
  assert.equal((await json('POST', '/api/citas', CITA)).status, 409);
  const roto = await pedir('/api/citas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(roto.status, 400);
}));

test('Concurrencia: dos reservas de la misma hora a la vez → un 201 y un 409', () => conServidor(async ({ json }) => {
  const r = await Promise.all([json('POST', '/api/citas', CITA), json('POST', '/api/citas', CITA)]);
  assert.deepEqual(r.map((x) => x.status).sort(), [201, 409]);
}));

test('GET /api/medicos?especialidad= filtra en el servidor', () => conServidor(async ({ pedir }) => {
  const todos = await (await pedir('/api/medicos')).json();
  const cardio = await (await pedir(`/api/medicos?especialidad=${encodeURIComponent('Cardiología')}`)).json();
  assert.ok(cardio.length > 0 && cardio.length < todos.length);
  assert.ok(cardio.every((m) => m.especialidad === 'Cardiología'));
}));

test('POST /api/reclamos: 201 con código del servidor; incompleto → 422', () => conServidor(async ({ json }) => {
  const datos = { tipo: 'Reclamo', dni: '12345678', nombre: 'Ana', correo: 'a@b.pe', telefono: '987654321',
    domicilio: 'Lima', sede: 's1', servicio: 'Consulta', detalle: 'Demora', pedido: 'Mejorar' };
  const r = await json('POST', '/api/reclamos', datos);
  assert.equal(r.status, 201);
  assert.match((await r.json()).codigo, /^LR-/u);
  assert.equal((await json('POST', '/api/reclamos', { tipo: 'Reclamo' })).status, 422);
}));

test('PATCH /api/citas/:id: cancelar 200; volver a cancelar → 409; inexistente → 404', () => conServidor(async ({ json }) => {
  const cita = await (await json('POST', '/api/citas', CITA)).json();
  const r = await json('PATCH', `/api/citas/${cita.id}`, { estado: 'Cancelada' });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).estado, 'Cancelada');
  const otra = await json('PATCH', `/api/citas/${cita.id}`, { estado: 'Cancelada' });
  assert.equal(otra.status, 409);
  assert.match((await otra.json()).message, /cancelada/u);
  assert.equal((await json('PATCH', '/api/citas/nadie', { estado: 'Cancelada' })).status, 404);
}));

test('GET /api/citas?dni= solo devuelve las del paciente; DNI mal formado → 422', () => conServidor(async ({ pedir }) => {
  const todas = await (await pedir('/api/citas')).json();
  const mias = await (await pedir('/api/citas?dni=12345678')).json();
  assert.ok(mias.length > 0 && mias.length < todas.length);
  assert.ok(mias.every((c) => c.dniPaciente === '12345678'));
  assert.equal((await pedir('/api/citas?dni=12')).status, 422);
}));

test('Router genérico: GET /api/usuarios sin contraseñas; recurso desconocido → 404', () => conServidor(async ({ pedir }) => {
  const usuarios = await (await pedir('/api/usuarios')).json();
  assert.ok(usuarios.length > 0 && usuarios.every((u) => !('password' in u)));
  assert.equal((await pedir('/api/secretos')).status, 404);
}));

test('CORS: origen permitido recibe la cabecera; otro origen no', () => conServidor(async ({ pedir }) => {
  const pre = await pedir('/api/citas', { method: 'OPTIONS', headers: {
    Origin: 'http://localhost:5174', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), 'http://localhost:5174');
  const ajeno = await pedir('/api/sedes', { headers: { Origin: 'https://example.org' } });
  assert.equal(ajeno.status, 200);
  assert.equal(ajeno.headers.get('access-control-allow-origin'), null);
}, { origins: ['http://localhost:5174'] }));
