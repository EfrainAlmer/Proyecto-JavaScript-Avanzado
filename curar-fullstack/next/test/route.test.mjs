// El Route Handler (BFF) y la capa HTTP de Next contra el Express REAL. Requiere `npm install` en ../api.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../../api/src/app.mjs';
import { copiaDatos } from '../../api/test/ayuda.mjs';
import { POST } from '../app/api/reclamos/route.js';
import { listarSedes, obtenerSede, ErrorHttp, recibo, sedes } from '../lib/http.mjs';

const RECLAMO = { tipo: 'Queja', dni: '12345678', nombre: 'Ana', correo: 'a@b.pe', telefono: '987654321',
  domicilio: 'Lima', sede: 's1', servicio: 'Consulta', detalle: 'Demora', pedido: 'Mejorar' };

async function conExpress(prueba) {
  const server = await new Promise((ok) => { const s = createApp({ archivo: copiaDatos() }).listen(0, '127.0.0.1', () => ok(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const anterior = process.env.API_BASE_URL;
  process.env.API_BASE_URL = base;
  try { await prueba(base); } finally { process.env.API_BASE_URL = anterior; server.close(); }
}
const peticion = (cuerpo) => new Request('http://127.0.0.1:3000/api/reclamos', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });

test('Contrato: sedes y recibo mal formados se rechazan', () => {
  assert.throws(() => sedes([{ id: 's1' }]), /sede/u);
  assert.throws(() => recibo({ id: '1', codigo: 'X', estado: 'Recibido' }), /Recibo/u);
});

test('Lectura en servidor: lista y detalle; sede inexistente → ErrorHttp 404', () => conExpress(async (base) => {
  const lista = await listarSedes(base);
  assert.ok(lista.length > 0);
  assert.equal((await obtenerSede(base, lista[0].id)).nombre, lista[0].nombre);
  await assert.rejects(obtenerSede(base, 'nada'), (e) => e instanceof ErrorHttp && e.status === 404);
}));

test('Route Handler: reenvía a Express y conserva 201 y 422', () => conExpress(async () => {
  const ok = await POST(peticion(RECLAMO));
  assert.equal(ok.status, 201);
  assert.match((await ok.json()).codigo, /^LR-/u);
  const mal = await POST(peticion({ ...RECLAMO, detalle: '' }));
  assert.equal(mal.status, 422);
}));

test('Route Handler: Express apagado → 502 sin falsa confirmación', async () => {
  const anterior = process.env.API_BASE_URL;
  process.env.API_BASE_URL = 'http://127.0.0.1:9';
  try {
    const r = await POST(peticion(RECLAMO));
    assert.equal(r.status, 502);
  } finally { process.env.API_BASE_URL = anterior; }
});
