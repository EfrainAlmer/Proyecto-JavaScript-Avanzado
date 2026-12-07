// Capa HTTP de Next: Fetch + tiempo límite + contrato. La usan el servidor (lectura) y el cliente (reclamo).
const texto = (x) => typeof x === 'string' && x.length > 0;

export class ErrorHttp extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---------- Contrato
export function sede(raw) {
  if (!raw || !texto(raw.id) || !texto(raw.nombre) || !texto(raw.tipo) || !texto(raw.direccion) || !Array.isArray(raw.seguros)) {
    throw new Error('Contrato de sede inválido');
  }
  return raw;
}
export function sedes(raw) {
  if (!Array.isArray(raw)) throw new Error('Contrato de sedes inválido');
  return raw.map(sede);
}
export function recibo(raw) {
  if (!raw || !texto(raw.id) || !/^LR-\d{4}-\d{5}$/u.test(raw.codigo ?? '') || raw.estado !== 'Recibido') {
    throw new Error('Recibo de reclamo inválido');
  }
  return raw;
}

// ---------- Transporte
export async function request(url, opciones = {}) {
  const respuesta = await fetch(url, { ...opciones, cache: 'no-store', signal: AbortSignal.timeout(5000) });
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new ErrorHttp(respuesta.status, cuerpo?.message ?? `HTTP ${respuesta.status}`);
  return cuerpo;
}

// Lectura en el SERVIDOR de Next: va directo a Express (base = apiBase()).
export const listarSedes = (base) => request(`${base}/api/sedes`).then(sedes);
export const obtenerSede = (base, id) => request(`${base}/api/sedes/${encodeURIComponent(id)}`).then(sede);

// Escritura desde el NAVEGADOR: va a /api/reclamos de Next (mismo origen), que la reenvía a Express.
export function enviarReclamo(datos, base = '') {
  return request(`${base}/api/reclamos`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos),
  }).then(recibo);
}

export function mensaje(e) {
  if (e instanceof ErrorHttp) return `${e.status} · ${e.message}`;
  if (e?.name === 'TimeoutError') return 'El servidor no respondió a tiempo.';
  if (e instanceof TypeError) return 'Sin conexión con el servidor.';
  return e?.message ?? 'Error inesperado';
}
