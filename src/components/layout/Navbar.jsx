import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header style={s.header}>
      <span style={s.bienvenida}>
        👋 Bienvenido, <strong>{user?.nombre}</strong>
      </span>
      <button onClick={handleLogout} style={s.btn}>
        Cerrar sesión
      </button>
    </header>
  );
}

const s = {
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '1rem 2rem', background: 'white',
    borderBottom: '1px solid #e0e0e0', boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
  },
  bienvenida: { color: '#333' },
  btn: {
    background: '#e94560', color: 'white', border: 'none',
    padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer',
  },
};