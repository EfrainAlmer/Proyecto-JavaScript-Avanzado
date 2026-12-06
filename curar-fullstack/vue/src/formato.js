const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "2026-11-19" + "08:00" → "19 nov 2026 · 08:00" (mismo formato que Curar en React). */
export function fechaHora(fecha, hora) {
  const [a, m, d] = fecha.split('-');
  return `${Number(d)} ${MESES[Number(m) - 1]} ${a} · ${hora}`;
}

/** Comparación sin mayúsculas ni tildes ("Ramírez" coincide con "ramirez"). */
export const sinTildes = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export const iniciales = (nombre) => nombre.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase();
