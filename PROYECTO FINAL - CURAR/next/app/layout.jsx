import Link from 'next/link';
import './globals.css';

export const metadata = { title: 'Curar · Next.js', icons: { icon: '/favicon.svg' } };

// Layout compartido por todas las rutas: se mantiene al navegar con <Link> (sin React Router).
export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700&display=swap" />
      </head>
      <body>
        <header className="cab">
          <div className="wrap cab-in">
            <Link href="/" className="logo"><span className="cruz" aria-hidden="true">+</span>Curar</Link>
            <nav aria-label="Principal">
              <Link href="/">Sedes</Link>
              <Link href="/reclamos">Libro de reclamaciones</Link>
            </nav>
          </div>
        </header>
        <main className="wrap">
          <p className="eyebrow">Cliente Next.js · App Router · Express :3001</p>
          {children}
        </main>
      </body>
    </html>
  );
}
