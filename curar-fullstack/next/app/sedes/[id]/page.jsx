// Ruta dinámica /sedes/s1: la carpeta [id] es el parámetro. Si Express responde 404, Next muestra not-found.jsx.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apiBase } from '../../../lib/backend.js';
import { ErrorHttp, obtenerSede } from '../../../lib/http.mjs';

export const dynamic = 'force-dynamic';

export default async function Sede({ params }) {
  const { id } = await params;              // en Next 15+ params es una promesa
  let s;
  try {
    s = await obtenerSede(apiBase(), id);
  } catch (e) {
    if (e instanceof ErrorHttp && e.status === 404) notFound();
    throw e;
  }

  return (
    <article className="detalle">
      <Link href="/" className="volver">← Todas las sedes</Link>
      <p className="sub">{s.tipo}</p>
      <h1>{s.nombre}</h1>
      <dl>
        <dt>Dirección</dt><dd>{s.direccion}</dd>
        <dt>Teléfono</dt><dd>{s.telefono ?? '—'}</dd>
        <dt>Seguros</dt><dd>{s.seguros.join(' · ')}</dd>
      </dl>
      <Link className="btn" href={`/reclamos?sede=${encodeURIComponent(s.id)}`}>Presentar un reclamo en esta sede</Link>
    </article>
  );
}
