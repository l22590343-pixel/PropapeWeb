import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../../services/authService';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/common/Alert';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ nombre: '', apellidos: '', correo: '', password: '', telefono: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.container}>
      <div style={s.card}>
        <h2 style={s.title}>Crear cuenta</h2>
        {error && <Alert tipo="error" mensaje={error} />}
        <form onSubmit={handleSubmit}>
          <Input label="Nombre" name="nombre" value={form.nombre} onChange={handleChange} required />
          <Input label="Apellidos" name="apellidos" value={form.apellidos} onChange={handleChange} />
          <Input label="Correo" name="correo" type="email" value={form.correo} onChange={handleChange} required />
          <Input label="Teléfono" name="telefono" value={form.telefono} onChange={handleChange} />
          <Input label="Contraseña" name="password" type="password" value={form.password} onChange={handleChange} required />
          <Button type="submit" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Registrando...' : 'Crear cuenta'}
          </Button>
        </form>
        <p style={s.footer}>
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </div>
    </div>
  );
}

const s = {
  container: { minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f5f5f5' },
  card: { background: 'white', padding: '2.5rem', borderRadius: '16px', width: '100%', maxWidth: '420px', boxShadow: '0 4px 24px rgba(0,0,0,0.1)' },
  title: { textAlign: 'center', color: '#1a1a2e', marginBottom: '1.5rem' },
  footer: { textAlign: 'center', marginTop: '1.2rem', fontSize: '0.88rem' },
};