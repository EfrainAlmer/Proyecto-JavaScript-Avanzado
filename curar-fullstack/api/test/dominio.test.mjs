// Pruebas unitarias del store: reglas de negocio sin Express ni HTTP.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createStore } from '../src/store.mjs';
import { copiaDatos } from './ayuda.mjs';

const estado = (status) => (e) => e.status === status;
const nuevo = () => { const archivo = copiaDatos(); return { archivo, s: createStore({ archivo }) }; };
const CITA = { dniPaciente: '12345678', medicoId: 'm1', seguro: 'SIS', fecha: '2030-01-07', hora: '08:00' };

test('Login: correcto sin contraseña en la respuesta; clave errónea → 401; datos faltantes → 422', () => {
  const { s } = nuevo();
  const u = s.login({ dni: '12345678', password: 'paciente123' });
  assert.equal(u.nombre, 'Ana María Torres');
  assert.equal('password' in u, false);
  assert.throws(() => s.login({ dni: '12345678', password: 'x' }), estado(401));
  assert.throws(() => s.login({ dni: '99999999', password: 'x' }), estado(401));
  assert.throws(() => s.login({ dni: '12345678' }), estado(422));
});

test('Reservar: nace Pendiente; misma hora → 409; hora fuera de horario o médico inexistente → 422', () => {
  const { s } = nuevo();
  assert.equal(s.reservar(CITA).estado, 'Pendiente');
  assert.throws(() => s.reservar(CITA), estado(409));
  assert.throws(() => s.reservar({ ...CITA, hora: '23:59' }), estado(422));
  assert.throws(() => s.reservar({ ...CITA, medicoId: 'nadie' }), estado(422));
  assert.throws(() => s.reservar({ ...CITA, dniPaciente: '123' }), estado(422));
});

test('Reservar: una cita cancelada libera la hora', () => {
  const { s } = nuevo();
  const c = s.reservar(CITA);
  s.cambiarEstado(c.id, { estado: 'Cancelada' });
  assert.equal(s.reservar(CITA).estado, 'Pendiente');
});

test('Médicos: filtra por especialidad y por nombre', () => {
  const { s } = nuevo();
  const pediatras = s.medicos({ especialidad: 'Pediatría' });
  assert.ok(pediatras.length > 0 && pediatras.every((m) => m.especialidad === 'Pediatría'));
  assert.ok(s.medicos({ q: 'franco' }).some((m) => m.id === 'm1'));
  assert.equal(s.medicos().length, s.listar('medicos').length);
});

test('Reclamo: el servidor pone código, fecha y estado; incompleto → 422', () => {
  const { s } = nuevo();
  const datos = { tipo: 'Queja', dni: '12345678', nombre: 'Ana', correo: 'a@b.pe', telefono: '987654321',
    domicilio: 'Lima', sede: 's1', servicio: 'Consulta', detalle: 'Demora', pedido: 'Mejorar', estado: 'Respondido' };
  const r = s.crearReclamo(datos);
  assert.match(r.codigo, /^LR-\d{4}-\d{5}$/u);
  assert.equal(r.estado, 'Recibido');
  assert.throws(() => s.crearReclamo({ ...datos, detalle: '' }), estado(422));
});

test('Estado de cita: transiciones válidas; desde Atendida o Cancelada → 409; cuerpo extra → 422; id inexistente → 404', () => {
  const { s } = nuevo();
  const c = s.reservar(CITA);
  assert.equal(s.cambiarEstado(c.id, { estado: 'Confirmada' }).estado, 'Confirmada');
  assert.equal(s.cambiarEstado(c.id, { estado: 'Atendida' }).estado, 'Atendida');
  assert.throws(() => s.cambiarEstado(c.id, { estado: 'Cancelada' }), estado(409));
  assert.throws(() => s.cambiarEstado(c.id, { estado: 'Cancelada', dni: 'x' }), estado(422));
  assert.throws(() => s.cambiarEstado(c.id, { estado: 'Borrada' }), estado(422));
  assert.throws(() => s.cambiarEstado('nadie', { estado: 'Cancelada' }), estado(404));
});

test('Persistencia: lo reservado queda en el archivo; usuarios nunca exponen la contraseña', () => {
  const { archivo, s } = nuevo();
  const c = s.reservar(CITA);
  assert.ok(JSON.parse(readFileSync(archivo, 'utf8')).citas.some((x) => x.id === c.id));
  assert.ok(s.listar('usuarios').every((u) => !('password' in u)));
});
