// Route Handler (BFF, como next/app/api/reservas/route.js del Lab 16): recibe el POST del navegador
// en el MISMO origen de Next y lo reenvía a Express servidor-a-servidor (sin CORS). Conserva el código HTTP.
import { apiBase } from '../../../lib/backend.js';

export async function POST(request) {
  try {
    const upstream = await fetch(`${apiBase()}/api/reclamos`, {
      method: 'POST',
      headers: { 'Content-Type': request.headers.get('content-type') || '' },
      body: await request.text(),
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    return Response.json({ message: 'No se pudo confirmar el registro del reclamo' },
      { status: e.name === 'TimeoutError' ? 504 : 502 });
  }
}
