import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div style={{ textAlign: 'center', padding: '5rem' }}>
      <p style={{ fontSize: '5rem' }}>😕</p>
      <h1 style={{ color: '#1a1a2e' }}>404 — Página no encontrada</h1>
      <p style={{ color: '#888', marginBottom: '2rem' }}>La ruta que buscas no existe.</p>
      <Link to="/" style={{ background: '#e94560', color: 'white', padding: '0.8rem 1.8rem', borderRadius: '10px', textDecoration: 'none' }}>
        Volver al inicio
      </Link>
    </div>
  );
}