import { useAuth } from '../../hooks/useAuth';

export default function Perfil() {
  const { user } = useAuth();
  return (
    <div style={{ padding: '2rem', maxWidth: '500px', margin: '0 auto' }}>
      <h2 style={{ color: '#1a1a2e', marginBottom: '1.5rem' }}>👤 Mi Perfil</h2>
      <div style={{ background: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)' }}>
        <p><strong>Nombre:</strong> {user?.nombre} {user?.apellidos}</p>
        <p style={{ marginTop: '0.8rem' }}><strong>Correo:</strong> {user?.correo}</p>
        <p style={{ marginTop: '0.8rem' }}><strong>Teléfono:</strong> {user?.telefono || '—'}</p>
      </div>
    </div>
  );
}