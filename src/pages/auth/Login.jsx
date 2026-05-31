import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login as loginService } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { ROLES } from '../../config/roles';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/common/Alert';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ correo: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const validate = () => {
    if (!form.correo.trim() || !form.password.trim()) {
      setError('Por favor completa todos los campos.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const { token, user } = await loginService(form.correo.trim(), form.password);
      login(token, user);

      if (user.rol_id === ROLES.ADMIN)         navigate('/admin/dashboard');
      else if (user.rol_id === ROLES.EMPLEADO) navigate('/empleado/dashboard');
      else {
        console.warn('Rol no reconocido:', user.rol_id);
        navigate('/catalogo');
      }
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Correo o contraseña incorrectos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.container}>
      <div style={s.card}>
        <h1 style={s.logo}>✏️ PropapeWeb</h1>
        <p style={s.sub}>Inicia sesión para continuar</p>

        {error && <Alert tipo="error" mensaje={error} />}

        <form onSubmit={handleSubmit} noValidate>
          <Input
            label="Correo electrónico"
            name="correo"
            type="email"
            value={form.correo}
            onChange={handleChange}
            required
          />

          <div style={s.passwordWrapper}>
            <Input
              label="Contraseña"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={handleChange}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              style={s.eyeBtn}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              )}
            </button>
          </div>

          <Button type="submit" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Ingresando...' : 'Iniciar sesión'}
          </Button>
        </form>

        <p style={s.footer}>
          ¿No tienes cuenta? <Link to="/register">Regístrate</Link>
          {' · '}
          <Link to="/recuperar-password">¿Olvidaste tu contraseña?</Link>
        </p>
      </div>
    </div>
  );
}

const s = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: '#f5f5f5',
  },
  card: {
    background: 'white',
    padding: '2.5rem',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '400px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.1)',
  },
  logo:   { textAlign: 'center', color: '#1a1a2e', marginBottom: '0.3rem' },
  sub:    { textAlign: 'center', color: '#888', marginBottom: '1.5rem' },
  footer: { textAlign: 'center', marginTop: '1.2rem', fontSize: '0.88rem' },
  passwordWrapper: {
    position: 'relative',
  },
  eyeBtn: {
    position: 'absolute',
    right: '0.75rem',
    bottom: '0.6rem',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '0.25rem',
    color: '#888',
    display: 'flex',
    alignItems: 'center',
    lineHeight: 1,
  },
};