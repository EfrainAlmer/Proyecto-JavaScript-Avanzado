// Reglas de negocio y datos de Curar (como store.mjs del Lab 17).
// No conoce req ni res: recibe datos, devuelve copias o lanza HttpError. Así se prueba sin Express.
// Diferencia con el lab: en vez de memoria, persiste en data/db.json para no perder lo reservado al reiniciar.
import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Recursos que el router genérico sirve (los mismos que usaba json-server). */
export const COLECCIONES = ['medicos', 'usuarios', 'citas', 'informes', 'recetas', 'mensajes', 'favoritos',
  'sedes', 'familiares', 'comentarios', 'reclamos'];

/** Qué estado puede seguir a cada estado. Atendida y Cancelada son finales. */
export const TRANSICIONES = {
  Pendiente: ['Confirmada', 'Atendida', 'Cancelada'],
  Confirmada: ['Atendida', 'Cancelada'],
  Atendida: [],
  Cancelada: [],
};

const texto = (x) => typeof x === 'string' && x.trim().length > 0;
const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const FECHA = /^\d{4}-\d{2}-\d{2}$/u;
const DNI = /^\d{8}$/u;

/** La contraseña nunca sale del servidor. */
const sinClave = ({ password: _password, ...resto }) => resto;

export function createStore({ archivo, guardar = true }) {
  const db = JSON.parse(readFileSync(archivo, 'utf8'));

  /** Escritura atómica: primero a un .tmp y luego se renombra (no deja el JSON a medias). */
  function persistir() {
    if (!guardar) return;
    const tmp = `${archivo}.tmp`;
    writeFileSync(tmp, JSON.stringify(db, null, 2));
    renameSync(tmp, archivo);
  }

  function coleccion(nombre) {
    if (!COLECCIONES.includes(nombre)) throw new HttpError(404, 'Recurso desconocido');
    db[nombre] ??= [];
    return db[nombre];
  }

  function buscar(nombre, id) {
    const item = coleccion(nombre).find((x) => String(x.id) === String(id));
    if (!item) throw new HttpError(404, 'Registro inexistente');
    return item;
  }

  const salida = (nombre, x) => structuredClone(nombre === 'usuarios' ? sinClave(x) : x);

  return {
    // ---------- Operaciones genéricas (sustituyen a json-server para el resto de Curar)
    listar: (nombre) => coleccion(nombre).map((x) => salida(nombre, x)),
    obtener: (nombre, id) => salida(nombre, buscar(nombre, id)),
    crear(nombre, datos) {
      if (!esObjeto(datos)) throw new HttpError(422, 'Se esperaba un objeto JSON');
      const lista = coleccion(nombre);
      const item = { ...datos, id: datos.id === undefined ? randomUUID().slice(0, 8) : String(datos.id) };
      if (lista.some((x) => String(x.id) === item.id)) throw new HttpError(409, 'Ya existe un registro con ese id');
      lista.push(item);
      persistir();
      return salida(nombre, item);
    },
    reemplazar(nombre, id, datos) {
      if (!esObjeto(datos)) throw new HttpError(422, 'Se esperaba un objeto JSON');
      const lista = coleccion(nombre);
      const i = lista.indexOf(buscar(nombre, id));
      lista[i] = { ...datos, id: String(id) };
      persistir();
      return salida(nombre, lista[i]);
    },
    modificar(nombre, id, cambios) {
      if (!esObjeto(cambios)) throw new HttpError(422, 'Se esperaba un objeto JSON');
      const item = buscar(nombre, id);
      Object.assign(item, cambios, { id: item.id });
      persistir();
      return salida(nombre, item);
    },
    eliminar(nombre, id) {
      const lista = coleccion(nombre);
      const item = buscar(nombre, id);
      lista.splice(lista.indexOf(item), 1);
      persistir();
      return salida(nombre, item);
    },

    // ---------- Jesus · Iniciar sesión
    login(datos) {
      if (!esObjeto(datos) || !texto(datos.dni) || typeof datos.password !== 'string') {
        throw new HttpError(422, 'Envía dni y password');
      }
      const u = coleccion('usuarios').find((x) => String(x.dni).trim() === datos.dni.trim());
      // Mismo mensaje si no existe el DNI o si falla la clave: no revela qué DNI están registrados.
      if (!u || String(u.password) !== datos.password) throw new HttpError(401, 'DNI o contraseña incorrectos');
      return salida('usuarios', u);
    },

    // ---------- Angelo · Reservar cita
    reservar(datos) {
      if (!esObjeto(datos) || !DNI.test(String(datos.dniPaciente ?? '')) || !texto(datos.medicoId) ||
        !['EsSalud', 'SIS'].includes(datos.seguro) || !FECHA.test(String(datos.fecha ?? '')) || !texto(datos.hora)) {
        throw new HttpError(422, 'Datos de la cita incompletos o inválidos');
      }
      const medico = coleccion('medicos').find((m) => m.id === datos.medicoId);
      if (!medico) throw new HttpError(422, 'El médico no existe');
      if (!medico.horario.includes(datos.hora)) throw new HttpError(422, 'Esa hora no está en el horario del médico');
      // Sin await entre comprobar y guardar: dos peticiones no pueden intercalarse aquí (igual que en el lab).
      const ocupada = coleccion('citas').some((c) => c.medicoId === datos.medicoId && c.fecha === datos.fecha &&
        c.hora === datos.hora && c.estado !== 'Cancelada');
      if (ocupada) throw new HttpError(409, 'Esa hora ya fue reservada');
      const { dniPaciente, paciente, medicoId, seguro, fecha, hora, motivo, familiarId } = datos;
      const cita = {
        id: `c${randomUUID().slice(0, 8)}`, dniPaciente, medicoId, seguro, fecha, hora, estado: 'Pendiente',
        ...(texto(paciente) ? { paciente } : {}), ...(texto(motivo) ? { motivo } : {}), ...(texto(familiarId) ? { familiarId } : {}),
      };
      coleccion('citas').push(cita);
      persistir();
      return structuredClone(cita);
    },

    // ---------- Omar · Directorio de médicos con filtro
    medicos({ especialidad, q } = {}) {
      const buscarTexto = typeof q === 'string' ? q.trim().toLowerCase() : '';
      return coleccion('medicos')
        .filter((m) => !texto(especialidad) || m.especialidad === especialidad)
        .filter((m) => !buscarTexto || m.nombre.toLowerCase().includes(buscarTexto))
        .map((m) => structuredClone(m));
    },

    // ---------- Efrain · Reclamo desde Next
    crearReclamo(datos) {
      const obligatorios = ['nombre', 'correo', 'telefono', 'domicilio', 'sede', 'servicio', 'detalle', 'pedido'];
      if (!esObjeto(datos) || !['Reclamo', 'Queja'].includes(datos.tipo) || !DNI.test(String(datos.dni ?? '')) ||
        !obligatorios.every((k) => texto(datos[k]))) {
        throw new HttpError(422, 'Completa todos los campos del reclamo');
      }
      const lista = coleccion('reclamos');
      // El servidor decide código, fecha y estado: no se confía en lo que mande el cliente.
      const reclamo = {
        id: randomUUID().slice(0, 8),
        codigo: `LR-${new Date().getFullYear()}-${String(lista.length + 1).padStart(5, '0')}`,
        tipo: datos.tipo, dni: datos.dni,
        ...Object.fromEntries(obligatorios.map((k) => [k, datos[k].trim()])),
        fecha: new Date().toLocaleDateString('sv-SE'), estado: 'Recibido',   // AAAA-MM-DD, como Curar React
      };
      lista.push(reclamo);
      persistir();
      return structuredClone(reclamo);
    },

    // ---------- Jhon · Citas de un paciente (más recientes primero) y cambio de estado
    citas({ dni } = {}) {
      const todas = coleccion('citas');
      if (dni === undefined) return structuredClone(todas);
      if (!DNI.test(String(dni))) throw new HttpError(422, 'El DNI debe tener 8 dígitos');
      return structuredClone(todas.filter((c) => c.dniPaciente === dni))
        .sort((a, b) => `${b.fecha} ${b.hora}`.localeCompare(`${a.fecha} ${a.hora}`));
    },

    cambiarEstado(id, cambios) {
      if (!esObjeto(cambios) || Object.keys(cambios).length !== 1 || !(cambios.estado in TRANSICIONES)) {
        throw new HttpError(422, 'Solo se puede enviar { estado } con un estado válido');
      }
      const cita = buscar('citas', id);
      if (!TRANSICIONES[cita.estado].includes(cambios.estado)) {
        throw new HttpError(409, `La cita está ${cita.estado.toLowerCase()} y no puede pasar a ${cambios.estado.toLowerCase()}`);
      }
      cita.estado = cambios.estado;
      persistir();
      return structuredClone(cita);
    },
  };
}
