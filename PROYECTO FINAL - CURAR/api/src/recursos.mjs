// Router genérico: sirve el resto de recursos de Curar igual que json-server, para que la copia de React
// siga funcionando entera. No se presenta: las reglas de negocio están en routes.mjs.
import { Router } from 'express';
import { exigirJson } from './routes.mjs';

export function createRecursos(store) {
  const router = Router();
  router.get('/:recurso', (req, res) => res.json(store.listar(req.params.recurso)));
  router.get('/:recurso/:id', (req, res) => res.json(store.obtener(req.params.recurso, req.params.id)));
  router.post('/:recurso', (req, res) => {
    exigirJson(req);
    const item = store.crear(req.params.recurso, req.body);
    res.location(`/api/${req.params.recurso}/${item.id}`).status(201).json(item);
  });
  router.put('/:recurso/:id', (req, res) => {
    exigirJson(req);
    res.json(store.reemplazar(req.params.recurso, req.params.id, req.body));
  });
  router.patch('/:recurso/:id', (req, res) => {
    exigirJson(req);
    res.json(store.modificar(req.params.recurso, req.params.id, req.body));
  });
  router.delete('/:recurso/:id', (req, res) => res.json(store.eliminar(req.params.recurso, req.params.id)));
  return router;
}
