'use client';
// FLUJO DE EFRAIN (escritura) · componente de CLIENTE (React en el navegador):
//   navegador → POST /api/reclamos (Route Handler de Next, mismo origen) → Express POST /api/reclamos
//   vuelta: 201 con el código del reclamo, o 422 con el mensaje de Express.
import { useRef, useState } from 'react';
import { enviarReclamo, mensaje } from '../../lib/http.mjs';

const VACIO = { tipo: 'Reclamo', nombre: '', dni: '', correo: '', telefono: '', domicilio: '', servicio: '', detalle: '', pedido: '' };

export default function FormReclamo({ sedes, sedeInicial }) {
  const [datos, setDatos] = useState({ ...VACIO, sede: sedes.some((s) => s.id === sedeInicial) ? sedeInicial : '' });
  const [enviando, setEnviando] = useState(false);
  const [recibo, setRecibo] = useState(null);
  const [error, setError] = useState('');
  const candado = useRef(false);            // bloqueo inmediato: dos clics rápidos = un solo POST

  const cambiar = (e) => setDatos((d) => ({ ...d, [e.target.name]: e.target.value }));

  async function enviar(e) {
    e.preventDefault();
    if (candado.current) return;
    candado.current = true;
    setEnviando(true);
    setError('');
    setRecibo(null);
    try {
      // Como Curar en React, se guarda el NOMBRE de la sede (el select trabaja con el id).
      const sede = sedes.find((s) => s.id === datos.sede)?.nombre ?? '';
      setRecibo(await enviarReclamo({ ...datos, sede }));
      setDatos((d) => ({ ...VACIO, sede: d.sede }));
    } catch (err) {
      setError(mensaje(err));               // el 422 de Express llega hasta aquí
    } finally {
      setEnviando(false);
      candado.current = false;
    }
  }

  if (recibo) {
    return (
      <div className="recibo" role="status">
        <h2>Reclamo registrado</h2>
        <p>Código: <strong>{recibo.codigo}</strong> · Estado: {recibo.estado}</p>
        <p className="sub">El código, la fecha y el estado los asignó Express, no el navegador.</p>
        <button type="button" className="btn ghost" onClick={() => setRecibo(null)}>Registrar otro</button>
      </div>
    );
  }

  const campo = (name, label, props = {}) => (
    <label>{label}<input name={name} value={datos[name]} onChange={cambiar} {...props} /></label>
  );

  return (
    <form className="form" onSubmit={enviar} noValidate>
      <fieldset>
        <legend>Tipo</legend>
        {['Reclamo', 'Queja'].map((t) => (
          <label key={t} className="radio">
            <input type="radio" name="tipo" value={t} checked={datos.tipo === t} onChange={cambiar} /> {t}
          </label>
        ))}
      </fieldset>
      <div className="rejilla">
        {campo('nombre', 'Nombres y apellidos', { autoComplete: 'name' })}
        {campo('dni', 'DNI', { inputMode: 'numeric', maxLength: 8 })}
        {campo('correo', 'Correo', { type: 'email', autoComplete: 'email' })}
        {campo('telefono', 'Teléfono', { inputMode: 'tel', autoComplete: 'tel' })}
        {campo('domicilio', 'Domicilio', { autoComplete: 'street-address' })}
        <label>Sede
          <select name="sede" value={datos.sede} onChange={cambiar}>
            <option value="">Elige una sede</option>
            {sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </label>
        {campo('servicio', 'Servicio', { placeholder: 'Ej. Consulta externa' })}
      </div>
      <label>Detalle<textarea name="detalle" rows={3} value={datos.detalle} onChange={cambiar} /></label>
      <label>Pedido<textarea name="pedido" rows={2} value={datos.pedido} onChange={cambiar} /></label>
      {error && <p role="alert" className="err">{error}</p>}
      <button type="submit" className="btn" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar reclamo'}</button>
    </form>
  );
}
