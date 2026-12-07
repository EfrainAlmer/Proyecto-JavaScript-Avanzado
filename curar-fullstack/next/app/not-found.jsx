import Link from 'next/link';

export default function NoEncontrada() {
  return (
    <>
      <h1>No encontrado</h1>
      <p>Express respondió 404: esa sede no existe.</p>
      <Link className="btn ghost" href="/">Volver a las sedes</Link>
    </>
  );
}
