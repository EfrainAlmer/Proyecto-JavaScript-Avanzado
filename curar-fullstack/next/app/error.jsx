'use client';
// Límite de error de la ruta (es un componente de cliente obligatoriamente).
export default function Error({ error, reset }) {
  return (
    <>
      <h1>No se pudo cargar</h1>
      <p role="alert" className="err">{error.message}</p>
      <button type="button" className="btn" onClick={() => reset()}>Reintentar</button>
    </>
  );
}
