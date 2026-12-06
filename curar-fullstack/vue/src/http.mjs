// Capa HTTP del cliente Vue (como vue/src/http.mjs del Lab 16): Fetch + tiempo límite + validación del contrato.
// No sabe nada de Vue: los componentes llaman a estas funciones y deciden qué mostrar.
const texto = (x) => typeof x === 'string' && x.length > 0;
const ESTADOS = ['Pendiente', 'Confirmada', 'Atendida', 'Cancelada'];

/** Error con el código HTTP y el mensaje que envió Express ({ message }). */
export class ErrorHttp extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---------- Contrato: un 200 con datos mal formados también es un fallo
export function medicos(raw) {
  if (!Array.isArray(raw) || !raw.every((m) => m && texto(m.id) && texto(m.nombre) && texto(m.especialidad) && Array.isArray(m.horario))) {
    throw new Error('Contrato de médicos inválido');
  }
  return raw;
}
export function cita(raw) {
  if (!raw || !texto(raw.id) || !texto(raw.medicoId) || !texto(raw.fecha) || !texto(raw.hora) || !ESTADOS.includes(raw.estado)) {
    throw new Error('Contrato de cita inválido');
  }
  return raw;
}
export function citas(raw) {
  if (!Array.isArray(raw)) throw new Error('Contrato de citas inválido');
  return raw.map(cita);
}

// ---------- Transporte
export async function request(url, { signal, ...opciones } = {}) {
  const limite = AbortSignal.timeout(5000);
  const respuesta = await fetch(url, {
    ...opciones, cache: 'no-store', signal: signal ? AbortSignal.any([signal, limite]) : limite,
  });
  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new ErrorHttp(respuesta.status, cuerpo?.message ?? `HTTP ${respuesta.status}`);
  return cuerpo;
}

// ---------- Omar · GET /api/medicos?especialidad=
export function listarMedicos(especialidad = '', { base = '', signal } = {}) {
  const filtro = especialidad ? `?especialidad=${encodeURIComponent(especialidad)}` : '';
  return request(`${base}/api/medicos${filtro}`, { signal }).then(medicos);
}

// ---------- Jhon · GET /api/citas?dni= y PATCH /api/citas/:id
export function citasDe(dni, { base = '' } = {}) {
  return request(`${base}/api/citas?dni=${encodeURIComponent(dni)}`).then(citas);
}
export function cancelarCita(id, { base = '' } = {}) {
  return request(`${base}/api/citas/${encodeURIComponent(id)}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado: 'Cancelada' }),
  }).then(cita);
}

/** Texto para el usuario: el mensaje de Express con su código, o el fallo de red / tiempo. */
export function mensaje(e) {
  if (e instanceof ErrorHttp) return `${e.status} · ${e.message}`;
  if (e?.name === 'TimeoutError') return 'Express no respondió a tiempo.';
  if (e?.name === 'AbortError') return '';
  if (e instanceof TypeError) return 'No hay conexión con Express (¿está encendido en el puerto 3001?).';
  return e?.message ?? 'Error inesperado';
}
