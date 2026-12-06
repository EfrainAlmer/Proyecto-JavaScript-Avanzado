// Contrato HTTP de las cinco funcionalidades que se presentan (como routes.mjs del Lab 17).
// Cada ruta convierte el resultado del store en una respuesta: código, cabeceras y JSON.
// Express 5 propaga los errores (también los de funciones async) al middleware de errores de app.mjs.
import { Router } from 'express';
import { HttpError } from './store.mjs';

/** Las escrituras solo aceptan JSON: 415 si es otro tipo, 400 si no llega cuerpo. */
export function exigirJson(req) {
  const tipo = req.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (tipo !== 'application/json') throw new HttpError(415, 'Usa application/json');
  if (req.body === undefined) throw new HttpError(400, 'Cuerpo vacío');
}

export function createRoutes(store) {
  const router = Router();

  // 1 · Jesus (React) — Iniciar sesión: 200 con el usuario (sin contraseña), 401 o 422.
  router.post('/login', (req, res) => {
    exigirJson(req);
    res.json(store.login(req.body));
  });

  // 2 · Angelo (React) — Reservar cita: 201 + Location, 409 si la hora está tomada, 422 si faltan datos.
  router.post('/citas', (req, res) => {
    exigirJson(req);
    const cita = store.reservar(req.body);
    res.location(`/api/citas/${cita.id}`).status(201).json(cita);
  });

  // 3 · Omar (Vue) — Directorio: GET /api/medicos?especialidad=Pediatría&q=ana
  router.get('/medicos', (req, res) => {
    res.json(store.medicos(req.query));
  });

  // 4 · Efrain (Next) — Libro de reclamaciones: 201 + Location o 422.
  router.post('/reclamos', (req, res) => {
    exigirJson(req);
    const reclamo = store.crearReclamo(req.body);
    res.location(`/api/reclamos/${reclamo.id}`).status(201).json(reclamo);
  });

  // 5 · Jhon (Vue) — Mis citas: GET /api/citas?dni=12345678 (sin dni devuelve todas, como necesita React).
  router.get('/citas', (req, res) => {
    res.json(store.citas(req.query));
  });

  // 5 · Jhon (Vue) — Cambiar estado de una cita: 200, 404, 409 si la transición no es válida, 422.
  router.patch('/citas/:id', (req, res) => {
    exigirJson(req);
    res.json(store.cambiarEstado(req.params.id, req.body));
  });

  return router;
}
