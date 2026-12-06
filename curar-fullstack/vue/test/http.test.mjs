// La capa HTTP de Vue contra el Express REAL (con una copia de los datos). Requiere `npm install` en ../api.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../../api/src/app.mjs';
import { copiaDatos } from '../../api/test/ayuda.mjs';
import { cancelarCita, citas, citasDe, ErrorHttp, listarMedicos, medicos } from '../src/http.mjs';

async function conExpress(prueba) {
  const server = await new Promise((ok) => { const s = createApp({ archivo: copiaDatos() }).listen(0, '127.0.0.1', () => ok(s)); });
  try { await prueba(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); }
}

test('Contrato: rechaza datos con forma incorrecta aunque lleguen con 200', () => {
  assert.throws(() => medicos([{ id: 'm1', nombre: 'X' }]), /médicos/u);
  assert.throws(() => citas([{ id: 'c1', medicoId: 'm1', fecha: '2026-01-01', hora: '08:00', estado: 'Borrada' }]), /cita/u);
});

test('Omar: listarMedicos filtra por especialidad en Express', () => conExpress(async (base) => {
  const todos = await listarMedicos('', { base });
  const pediatras = await listarMedicos('Pediatría', { base });
  assert.ok(pediatras.length > 0 && pediatras.length < todos.length);
  assert.ok(pediatras.every((m) => m.especialidad === 'Pediatría'));
}));

test('Jhon: cancelar una cita activa → 200; repetir con datos viejos → ErrorHttp 409', () => conExpress(async (base) => {
  const activa = (await citasDe('12345678', { base })).find((c) => c.estado === 'Pendiente' || c.estado === 'Confirmada');
  assert.ok(activa, 'la semilla debe tener una cita activa de Ana');
  assert.equal((await cancelarCita(activa.id, { base })).estado, 'Cancelada');
  await assert.rejects(cancelarCita(activa.id, { base }), (e) => e instanceof ErrorHttp && e.status === 409);
  const despues = await citasDe('12345678', { base });
  assert.equal(despues.find((c) => c.id === activa.id).estado, 'Cancelada');
}));
