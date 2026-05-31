import { useState } from 'react';
import { Link } from 'react-router-dom';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/common/Alert';

export default function RecuperarPassword() {
  const [correo, setCorreo] = useState('');
  const [enviado, setEnviado] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Aquí conectarías con tu backend cuando implementes el correo
    setEnviado(true);
  };

  return (
    <div style={s.container}>
      <div style={s.card}>
        <h2 style={s.title}>Recuperar contraseña</h2>
        {enviado ? (
          <Alert tipo="success" mensaje="Si ese correo está registrado, recibirás instrucciones pronto." />
        ) : (
          <form onSubmit={handleSubmit}>
            <Input label="Correo electrónico" name="correo" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
            <Button type="submit" style={{ width: '100%' }}>Enviar instrucciones</Button>
          </form>
        )}
        <p style={s.footer}><Link to="/login">← Volver al login</Link></p>
      </div>
    </div>
  );
}

const s = {
  container: { minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f5f5f5' },
  card: { background: 'white', padding: '2.5rem', borderRadius: '16px', width: '100%', maxWidth: '400px', boxShadow: '0 4px 24px rgba(0,0,0,0.1)' },
  title: { textAlign: 'center', color: '#1a1a2e', marginBottom: '1.5rem' },
  footer: { textAlign: 'center', marginTop: '1rem', fontSize: '0.88rem' },
};