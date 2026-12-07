// FLUJO DE EFRAIN (lectura) · Server Component: el SERVIDOR de Next pide las sedes a Express
// y envía al navegador el HTML ya con los datos (míralo con "Ver código fuente").
import Link from 'next/link';
import { apiBase } from '../lib/backend.js';
import { listarSedes, mensaje } from '../lib/http.mjs';

export const dynamic = 'force-dynamic';   // se ejecuta en cada visita: datos frescos

export default async function Sedes() {
  let lista = [];
  let error = '';
  try {
    lista = await listarSedes(apiBase());
  } catch (e) {
    error = mensaje(e);
  }

  return (
    <>
      <h1>Sedes de atención</h1>
      {error ? <p role="alert" className="err">Lectura fallida: {error}</p> : (
        <div className="tiles">
          {lista.map((s) => (
            <article key={s.id} className="tile">
              <p className="sub">{s.tipo}</p>
              <h2>{s.nombre}</h2>
              <p className="sub">{s.direccion}</p>
              <p className="chips">{s.seguros.map((x) => <span key={x}>{x}</span>)}</p>
              <Link className="btn ghost" href={`/sedes/${s.id}`}>Ver sede</Link>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
