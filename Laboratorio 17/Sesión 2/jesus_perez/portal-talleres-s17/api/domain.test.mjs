import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, validateReservation, HttpError } from './src/store.mjs';

const reserve = (s, seats, workshopId = 'react') => s.reserve({ workshopId, seats });
const status = code => err => err instanceof HttpError && err.status === code;

test('Semilla: tres talleres con cupos 2, 3 y 4', () => {
  assert.deepEqual(createStore().list().map(w => w.seats), [2, 3, 4]);
});

test('Aislamiento: cada store tiene su propio catálogo', () => {
  const a = createStore(), b = createStore();
  reserve(a, 2);
  assert.equal(a.detail('react').seats, 0);
  assert.equal(b.detail('react').seats, 2);
});

test('Copias: modificar un resultado no altera el store', () => {
  const s = createStore();
  s.list()[0].seats = 99;
  s.detail('react').seats = 99;
  assert.equal(s.detail('react').seats, 2);
});

test('Recibo: se registra y se consulta por id', () => {
  const s = createStore();
  const r = reserve(s, 1);
  assert.equal(r.remaining, 1);
  assert.deepEqual(s.receipt(r.id), r);
  assert.throws(() => s.receipt('no-existe'), status(404));
});

test('Validación: rechaza tipos, rangos y campos extra', () => {
  const bad = [null, [], {}, { workshopId: 'react', seats: '1' },
    { workshopId: 'react', seats: 0 }, { workshopId: 'react', seats: 5 },
    { workshopId: 'react', seats: 1.5 }, { workshopId: ' ', seats: 1 },
    { workshopId: 'react', seats: 1, extra: true }];
  for (const data of bad) assert.throws(() => validateReservation(data), status(422));
  assert.deepEqual(validateReservation({ workshopId: 'react', seats: 4 }),
    { workshopId: 'react', seats: 4 });
});

test('No hay sobreventa ni descuento ante conflicto; taller inexistente = 404', () => {
  const s = createStore(); reserve(s, 2);
  assert.throws(() => reserve(s, 1), status(409));
  assert.equal(s.detail('react').seats, 0);
  assert.throws(() => reserve(s, 1, 'no-existe'), status(404));
});
