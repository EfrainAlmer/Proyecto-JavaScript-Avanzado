// Página del libro de reclamaciones: el SERVIDOR lee las sedes (para el select) y entrega
// el formulario, que es un componente de CLIENTE porque tiene estado y eventos.
import { apiBase } from '../../lib/backend.js';
import { listarSedes, mensaje } from '../../lib/http.mjs';
import FormReclamo from './FormReclamo.jsx';

export const dynamic = 'force-dynamic';

export default async function Reclamos({ searchParams }) {
  const { sede = '' } = await searchParams;   // /reclamos?sede=s1 llega desde el detalle de la sede
  let lista = [];
  let error = '';
  try {
    lista = await listarSedes(apiBase());
  } catch (e) {
    error = mensaje(e);
  }

  return (
    <>
      <h1>Libro de reclamaciones</h1>
      {error
        ? <p role="alert" className="err">Lectura fallida: {error}</p>
        : <FormReclamo sedes={lista.map(({ id, nombre }) => ({ id, nombre }))} sedeInicial={sede} />}
    </>
  );
}
