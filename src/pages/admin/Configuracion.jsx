import { useState, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { actualizarUsuario } from '../../services/usuarioService';
import Alert from '../../components/common/Alert';

const AVATAR_DEFAULT = 'https://api.dicebear.com/7.x/avataaars/svg?seed=default';

const AVATARES = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Maria',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Carlos',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Sofia',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Pedro',
];

const TABS = [
  { id: 'perfil',    label: '👤 Mi perfil'         },
  { id: 'sistema',   label: '🏪 Datos del negocio'  },
  { id: 'seguridad', label: '🔐 Seguridad'          },
  { id: 'apariencia',label: '🎨 Apariencia'         },
  { id: 'sistema2',  label: '⚙️ Sistema'            },
];

// ── Componente campo ─────────────────────────────────────
const Campo = ({ label, value, onChange, type = 'text', placeholder, disabled = false, hint }) => (
  <div style={s.campo}>
    <label style={s.label}>{label}</label>
    <input
      type={type} value={value} onChange={onChange}
      placeholder={placeholder} disabled={disabled}
      style={{ ...s.input, background: disabled ? '#f8f8f8' : 'white', color: disabled ? '#aaa' : '#333' }}
    />
    {hint && <p style={s.hint}>{hint}</p>}
  </div>
);

// ── Toggle switch ────────────────────────────────────────
const Toggle = ({ label, descripcion, value, onChange }) => (
  <div style={s.toggleRow}>
    <div>
      <p style={s.toggleLabel}>{label}</p>
      {descripcion && <p style={s.toggleDesc}>{descripcion}</p>}
    </div>
    <button
      onClick={() => onChange(!value)}
      style={{
        width: '48px', height: '26px', borderRadius: '13px', border: 'none',
        background: value ? '#e94560' : '#ddd', cursor: 'pointer',
        position: 'relative', transition: 'background 0.2s', flexShrink: 0,
      }}
    >
      <div style={{
        position: 'absolute', top: '3px',
        left: value ? '25px' : '3px',
        width: '20px', height: '20px', borderRadius: '50%',
        background: 'white', transition: 'left 0.2s',
        boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
      }} />
    </button>
  </div>
);

export default function Configuracion() {
  const { user, login } = useAuth();
  const fileRef = useRef(null);

  const [tabActiva, setTabActiva] = useState('perfil');
  const [alerta, setAlerta]       = useState(null);
  const [guardando, setGuardando] = useState(false);

  // ── Perfil ───────────────────────────────────────────────
  const [perfil, setPerfil] = useState({
    nombre:    user?.nombre    || '',
    apellidos: user?.apellidos || '',
    correo:    user?.correo    || '',
    telefono:  user?.telefono  || '',
    direccion: user?.direccion || '',
    avatar:    user?.avatar    || AVATARES[0],
  });
  const [fotoPreview, setFotoPreview] = useState(user?.avatar || AVATARES[0]);

  // ── Negocio ──────────────────────────────────────────────
  const [negocio, setNegocio] = useState(() =>
    JSON.parse(localStorage.getItem('propape_negocio') || JSON.stringify({
      nombre:    'PropapeWeb',
      slogan:    'Tu papelería en línea',
      correo:    'contacto@propapeweb.com',
      telefono:  '',
      direccion: '',
      rfc:       '',
      moneda:    'MXN',
      iva:       '16',
    }))
  );

  // ── Seguridad ────────────────────────────────────────────
  const [passForm, setPassForm] = useState({ actual: '', nueva: '', confirmar: '' });
  const [passError, setPassError] = useState('');
  const [showPass, setShowPass]   = useState({ actual: false, nueva: false, confirmar: false });

  // ── Apariencia ───────────────────────────────────────────
  const [apariencia, setApariencia] = useState(() =>
    JSON.parse(localStorage.getItem('propape_apariencia') || JSON.stringify({
      colorPrimario: '#e94560',
      colorSecundario: '#1a1a2e',
      modoOscuro:    false,
      compacto:      false,
      mostrarIconos: true,
    }))
  );

  // ── Sistema ──────────────────────────────────────────────
  const [sistema, setSistema] = useState(() =>
    JSON.parse(localStorage.getItem('propape_sistema') || JSON.stringify({
      notifStockBajo:    true,
      notifVentas:       true,
      stockMinimoGlobal: '5',
      itemsPorPagina:    '10',
      formatoFecha:      'es-MX',
      backupAuto:        false,
    }))
  );

  const mostrarAlerta = (tipo, mensaje) => {
    setAlerta({ tipo, mensaje });
    setTimeout(() => setAlerta(null), 3500);
  };

  // ── Foto de perfil ───────────────────────────────────────
  const handleFoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { mostrarAlerta('error', 'La imagen no puede superar 2MB'); return; }
    if (!file.type.startsWith('image/')) { mostrarAlerta('error', 'Solo se permiten imágenes'); return; }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFotoPreview(reader.result);
      setPerfil(p => ({ ...p, avatar: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  // ── Guardar perfil ───────────────────────────────────────
  const guardarPerfil = async () => {
    if (!perfil.nombre.trim()) { mostrarAlerta('error', 'El nombre es obligatorio'); return; }
    setGuardando(true);
    try {
      const actualizado = await actualizarUsuario(user.id, {
        nombre:    perfil.nombre,
        apellidos: perfil.apellidos,
        telefono:  perfil.telefono,
        direccion: perfil.direccion,
        rol_id:    user.rol_id,
      });
      // Actualiza el contexto con los nuevos datos
      login(localStorage.getItem('token'), { ...user, ...actualizado, avatar: perfil.avatar });
      mostrarAlerta('success', '✅ Perfil actualizado correctamente');
    } catch {
      mostrarAlerta('error', 'Error al actualizar el perfil');
    } finally {
      setGuardando(false);
    }
  };

  // ── Guardar negocio ──────────────────────────────────────
  const guardarNegocio = () => {
    if (!negocio.nombre.trim()) { mostrarAlerta('error', 'El nombre del negocio es obligatorio'); return; }
    localStorage.setItem('propape_negocio', JSON.stringify(negocio));
    mostrarAlerta('success', '✅ Datos del negocio guardados');
  };

  // ── Cambiar contraseña ───────────────────────────────────
  const cambiarPassword = async () => {
    setPassError('');
    if (!passForm.actual)    { setPassError('Ingresa tu contraseña actual'); return; }
    if (!passForm.nueva)     { setPassError('Ingresa la nueva contraseña');  return; }
    if (passForm.nueva.length < 6)      { setPassError('Mínimo 6 caracteres');          return; }
    if (!/[A-Z]/.test(passForm.nueva))  { setPassError('Debe tener al menos una mayúscula'); return; }
    if (!/[0-9]/.test(passForm.nueva))  { setPassError('Debe tener al menos un número');    return; }
    if (passForm.nueva !== passForm.confirmar) { setPassError('Las contraseñas no coinciden'); return; }
    setGuardando(true);
    try {
      await actualizarUsuario(user.id, { password: passForm.nueva, rol_id: user.rol_id });
      setPassForm({ actual: '', nueva: '', confirmar: '' });
      mostrarAlerta('success', '✅ Contraseña actualizada correctamente');
    } catch {
      mostrarAlerta('error', 'Error al cambiar la contraseña');
    } finally {
      setGuardando(false);
    }
  };

  // ── Guardar apariencia ───────────────────────────────────
  const guardarApariencia = () => {
    localStorage.setItem('propape_apariencia', JSON.stringify(apariencia));
    mostrarAlerta('success', '✅ Preferencias de apariencia guardadas');
  };

  // ── Guardar sistema ──────────────────────────────────────
  const guardarSistema = () => {
    localStorage.setItem('propape_sistema', JSON.stringify(sistema));
    mostrarAlerta('success', '✅ Configuración del sistema guardada');
  };

  // ── Limpiar caché ────────────────────────────────────────
  const limpiarCache = () => {
    const keysAGuardar = ['token', 'user', 'propape_negocio', 'propape_apariencia', 'propape_sistema'];
    const backup = {};
    keysAGuardar.forEach(k => { const v = localStorage.getItem(k); if (v) backup[k] = v; });
    localStorage.clear();
    Object.entries(backup).forEach(([k,v]) => localStorage.setItem(k, v));
    mostrarAlerta('success', '✅ Caché limpiada correctamente');
  };

  return (
    <div>
      <style>{`@keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }`}</style>

      {/* ── Encabezado ── */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ color: '#1a1a2e', margin: 0 }}>⚙️ Configuración</h2>
        <p style={{ color: '#888', fontSize: '0.88rem', marginTop: '0.3rem' }}>
          Administra tu perfil, el negocio y las preferencias del sistema
        </p>
      </div>

      {alerta && <Alert tipo={alerta.tipo} mensaje={alerta.mensaje} />}

      {/* ── Tabs ── */}
      <div style={{ display:'flex', gap:'0.4rem', marginBottom:'1.5rem', background:'white', padding:'0.4rem', borderRadius:'12px', boxShadow:'0 1px 6px rgba(0,0,0,0.07)', flexWrap:'wrap' }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setTabActiva(tab.id)}
            style={{
              flex:1, minWidth:'120px', padding:'0.65rem 0.8rem',
              borderRadius:'8px', border:'none', cursor:'pointer',
              fontWeight:'600', fontSize:'0.85rem', transition:'all 0.15s',
              background: tabActiva===tab.id ? '#1a1a2e' : 'transparent',
              color:       tabActiva===tab.id ? 'white'   : '#888',
            }}
          >{tab.label}</button>
        ))}
      </div>

      {/* ══════════════════
          TAB: MI PERFIL
      ══════════════════ */}
      {tabActiva === 'perfil' && (
        <div style={{ animation:'fadeIn 0.3s ease', display:'grid', gridTemplateColumns:'280px 1fr', gap:'1.5rem' }}>

          {/* Columna izquierda: foto */}
          <div>
            <div style={s.panel}>
              <div style={{ textAlign:'center', marginBottom:'1.2rem' }}>
                <div style={{ position:'relative', display:'inline-block' }}>
                  <img
                    src={fotoPreview}
                    alt="Foto de perfil"
                    onError={e => { e.target.src = AVATAR_DEFAULT; }}
                    style={{ width:'100px', height:'100px', borderRadius:'50%', border:'3px solid #e94560', objectFit:'cover' }}
                  />
                  <button
                    onClick={() => fileRef.current?.click()}
                    style={{ position:'absolute', bottom:0, right:0, background:'#e94560', border:'none', borderRadius:'50%', width:'28px', height:'28px', cursor:'pointer', color:'white', fontSize:'0.8rem', display:'flex', alignItems:'center', justifyContent:'center' }}
                  >📷</button>
                </div>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFoto} style={{ display:'none' }} />
                <p style={{ fontWeight:'700', color:'#1a1a2e', margin:'0.8rem 0 0.2rem', fontSize:'1rem' }}>
                  {user?.nombre} {user?.apellidos || ''}
                </p>
                <span style={{ background:'#e94560', color:'white', padding:'2px 10px', borderRadius:'10px', fontSize:'0.75rem', fontWeight:'600' }}>
                  Administrador
                </span>
              </div>

              {/* Avatares predeterminados */}
              <p style={{ fontSize:'0.82rem', color:'#888', marginBottom:'0.6rem' }}>Avatar predeterminado:</p>
              <div style={{ display:'flex', flexWrap:'wrap', gap:'8px', justifyContent:'center' }}>
                {AVATARES.map(av => (
                  <img key={av} src={av} alt="avatar"
                    onClick={() => { setPerfil(p => ({...p, avatar: av})); setFotoPreview(av); }}
                    style={{
                      width:'44px', height:'44px', borderRadius:'50%', cursor:'pointer',
                      border: fotoPreview===av ? '2px solid #e94560' : '2px solid transparent',
                      transform: fotoPreview===av ? 'scale(1.1)' : 'scale(1)', transition:'all 0.15s',
                    }}
                  />
                ))}
              </div>

              {/* Info de cuenta */}
              <div style={{ marginTop:'1.2rem', paddingTop:'1.2rem', borderTop:'1px solid #f0f0f0' }}>
                <p style={s.infoRow}><span style={s.infoLabel}>ID</span> <span>#{user?.id}</span></p>
                <p style={s.infoRow}><span style={s.infoLabel}>Rol</span> <span>Administrador</span></p>
                <p style={s.infoRow}><span style={s.infoLabel}>Correo</span> <span style={{ fontSize:'0.82rem', color:'#555' }}>{user?.correo}</span></p>
              </div>
            </div>
          </div>

          {/* Columna derecha: formulario */}
          <div style={s.panel}>
            <h3 style={s.panelTitulo}>Información personal</h3>
            <div style={s.formGrid}>
              <Campo label="Nombre *"   value={perfil.nombre}    onChange={e => setPerfil(p=>({...p,nombre:e.target.value}))}    placeholder="Tu nombre" />
              <Campo label="Apellidos"  value={perfil.apellidos} onChange={e => setPerfil(p=>({...p,apellidos:e.target.value}))} placeholder="Tus apellidos" />
              <Campo label="Correo electrónico" value={perfil.correo} disabled hint="El correo no se puede cambiar desde aquí" />
              <Campo label="Teléfono"   value={perfil.telefono}  onChange={e => setPerfil(p=>({...p,telefono:e.target.value}))}  placeholder="555-123-4567" />
            </div>
            <Campo label="Dirección" value={perfil.direccion} onChange={e => setPerfil(p=>({...p,direccion:e.target.value}))} placeholder="Calle, colonia, ciudad..." />

            <div style={{ display:'flex', gap:'0.8rem', marginTop:'1.5rem' }}>
              <button style={{ ...s.btnPrimary, display:'flex', alignItems:'center', gap:'0.5rem' }}
                onClick={guardarPerfil} disabled={guardando}
              >
                {guardando
                  ? <><span style={s.spinner} /> Guardando...</>
                  : '💾 Guardar cambios'}
              </button>
              <button style={s.btnGhost}
                onClick={() => { setPerfil({ nombre:user?.nombre||'', apellidos:user?.apellidos||'', correo:user?.correo||'', telefono:user?.telefono||'', direccion:user?.direccion||'', avatar:user?.avatar||AVATARES[0] }); setFotoPreview(user?.avatar||AVATARES[0]); }}
              >
                Descartar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════
          TAB: NEGOCIO
      ══════════════════ */}
      {tabActiva === 'sistema' && (
        <div style={{ animation:'fadeIn 0.3s ease' }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.5rem' }}>

            {/* Info básica */}
            <div style={s.panel}>
              <h3 style={s.panelTitulo}>🏪 Información del negocio</h3>
              <div style={s.formGrid1}>
                <Campo label="Nombre del negocio *" value={negocio.nombre}    onChange={e => setNegocio(n=>({...n,nombre:e.target.value}))}    placeholder="PropapeWeb" />
                <Campo label="Slogan"               value={negocio.slogan}    onChange={e => setNegocio(n=>({...n,slogan:e.target.value}))}    placeholder="Tu papelería en línea" />
                <Campo label="Correo de contacto"   value={negocio.correo}    onChange={e => setNegocio(n=>({...n,correo:e.target.value}))}    type="email" placeholder="contacto@empresa.com" />
                <Campo label="Teléfono"             value={negocio.telefono}  onChange={e => setNegocio(n=>({...n,telefono:e.target.value}))}  placeholder="555-000-0000" />
                <Campo label="RFC"                  value={negocio.rfc}       onChange={e => setNegocio(n=>({...n,rfc:e.target.value}))}       placeholder="XAXX010101000" />
              </div>
              <Campo label="Dirección del negocio" value={negocio.direccion} onChange={e => setNegocio(n=>({...n,direccion:e.target.value}))} placeholder="Calle, col., ciudad, C.P." />
            </div>

            {/* Config comercial */}
            <div style={s.panel}>
              <h3 style={s.panelTitulo}>💱 Configuración comercial</h3>

              <div style={s.campo}>
                <label style={s.label}>Moneda</label>
                <select value={negocio.moneda} onChange={e => setNegocio(n=>({...n,moneda:e.target.value}))} style={s.select}>
                  <option value="MXN">🇲🇽 Peso mexicano (MXN)</option>
                  <option value="USD">🇺🇸 Dólar americano (USD)</option>
                  <option value="EUR">🇪🇺 Euro (EUR)</option>
                </select>
              </div>

              <div style={s.campo}>
                <label style={s.label}>IVA (%)</label>
                <select value={negocio.iva} onChange={e => setNegocio(n=>({...n,iva:e.target.value}))} style={s.select}>
                  <option value="0">0% — Sin IVA</option>
                  <option value="8">8% — Zona fronteriza</option>
                  <option value="16">16% — General</option>
                </select>
              </div>

              {/* Vista previa del ticket */}
              <div style={{ marginTop:'1.2rem', background:'#fafafa', borderRadius:'10px', padding:'1rem', border:'1px dashed #ddd' }}>
                <p style={{ fontSize:'0.8rem', color:'#aaa', marginBottom:'0.5rem', textTransform:'uppercase', fontWeight:'600' }}>Vista previa del ticket</p>
                <div style={{ fontFamily:'monospace', fontSize:'11px', lineHeight:1.6 }}>
                  <p style={{ textAlign:'center', fontWeight:'bold', margin:0 }}>{negocio.nombre}</p>
                  <p style={{ textAlign:'center', color:'#888', margin:0, fontSize:'10px' }}>{negocio.slogan}</p>
                  <p style={{ textAlign:'center', margin:0, fontSize:'10px' }}>{negocio.telefono || 'Tel: —'}</p>
                  <div style={{ borderTop:'1px dashed #ccc', margin:'4px 0' }} />
                  <p style={{ margin:0 }}>Producto ejemplo × 2    $90.00</p>
                  <div style={{ borderTop:'1px dashed #ccc', margin:'4px 0' }} />
                  <p style={{ margin:0 }}>Subtotal:  $90.00</p>
                  <p style={{ margin:0 }}>IVA ({negocio.iva}%):  ${(90 * Number(negocio.iva) / 100).toFixed(2)}</p>
                  <p style={{ fontWeight:'bold', margin:0 }}>TOTAL: ${(90 * (1 + Number(negocio.iva)/100)).toFixed(2)} {negocio.moneda}</p>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display:'flex', gap:'0.8rem', marginTop:'1.5rem' }}>
            <button style={s.btnPrimary} onClick={guardarNegocio}>💾 Guardar datos del negocio</button>
            <button style={s.btnGhost} onClick={() => { const def = JSON.parse(localStorage.getItem('propape_negocio')||'{}'); if(Object.keys(def).length) setNegocio(def); }}>
              Restaurar
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════
          TAB: SEGURIDAD
      ══════════════════ */}
      {tabActiva === 'seguridad' && (
        <div style={{ animation:'fadeIn 0.3s ease', display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.5rem' }}>

          {/* Cambio de contraseña */}
          <div style={s.panel}>
            <h3 style={s.panelTitulo}>🔑 Cambiar contraseña</h3>
            {passError && (
              <div style={{ background:'#ffebee', color:'#c62828', padding:'0.7rem 1rem', borderRadius:'8px', marginBottom:'1rem', fontSize:'0.88rem' }}>
                ⚠️ {passError}
              </div>
            )}
            {['actual','nueva','confirmar'].map(k => (
              <div key={k} style={{ ...s.campo, position:'relative' }}>
                <label style={s.label}>
                  {{ actual:'Contraseña actual', nueva:'Nueva contraseña', confirmar:'Confirmar nueva contraseña' }[k]}
                </label>
                <div style={{ position:'relative' }}>
                  <input
                    type={showPass[k] ? 'text' : 'password'}
                    value={passForm[k]}
                    onChange={e => setPassForm(p=>({...p,[k]:e.target.value}))}
                    placeholder="••••••••"
                    style={{ ...s.input, paddingRight:'2.5rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p=>({...p,[k]:!p[k]}))}
                    style={{ position:'absolute', right:'0.65rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#aaa', fontSize:'0.9rem' }}
                  >
                    {showPass[k] ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>
            ))}

            {/* Indicador de seguridad */}
            {passForm.nueva && (
              <div style={{ marginBottom:'1rem' }}>
                <div style={{ display:'flex', gap:'4px', marginBottom:'4px' }}>
                  {[
                    passForm.nueva.length >= 6,
                    /[A-Z]/.test(passForm.nueva),
                    /[0-9]/.test(passForm.nueva),
                    /[^A-Za-z0-9]/.test(passForm.nueva),
                  ].map((ok,i) => (
                    <div key={i} style={{ flex:1, height:'4px', borderRadius:'2px', background: ok ? ['#e94560','#f59e0b','#3b82f6','#059669'][i] : '#e0e0e0', transition:'background 0.3s' }} />
                  ))}
                </div>
                <div style={{ display:'flex', gap:'1rem' }}>
                  {[
                    { l:'6+ chars', ok: passForm.nueva.length>=6 },
                    { l:'Mayúscula', ok: /[A-Z]/.test(passForm.nueva) },
                    { l:'Número',   ok: /[0-9]/.test(passForm.nueva) },
                    { l:'Especial', ok: /[^A-Za-z0-9]/.test(passForm.nueva) },
                  ].map(r => (
                    <span key={r.l} style={{ fontSize:'0.72rem', color: r.ok?'#059669':'#aaa' }}>
                      {r.ok?'✓':'○'} {r.l}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button style={s.btnPrimary} onClick={cambiarPassword} disabled={guardando}>
              {guardando ? 'Actualizando...' : '🔐 Actualizar contraseña'}
            </button>
          </div>

          {/* Info de seguridad */}
          <div>
            <div style={s.panel}>
              <h3 style={s.panelTitulo}>🛡️ Estado de la cuenta</h3>
              {[
                { icon:'✅', label:'Cuenta verificada',      valor:'Activa',             ok:true  },
                { icon:'🔑', label:'Autenticación',          valor:'Usuario y contraseña',ok:true  },
                { icon:'👤', label:'Rol asignado',           valor:'Administrador',       ok:true  },
                { icon:'📅', label:'Sesión activa',          valor:'Esta sesión',         ok:true  },
              ].map(r => (
                <div key={r.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'0.7rem 0', borderBottom:'1px solid #f8f8f8' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'0.6rem' }}>
                    <span>{r.icon}</span>
                    <span style={{ fontSize:'0.9rem', color:'#444' }}>{r.label}</span>
                  </div>
                  <span style={{ fontSize:'0.85rem', color: r.ok ? '#059669':'#e94560', fontWeight:'600' }}>{r.valor}</span>
                </div>
              ))}
            </div>

            <div style={{ ...s.panel, marginTop:'1rem' }}>
              <h3 style={s.panelTitulo}>💡 Recomendaciones</h3>
              {[
                'Usa una contraseña de al menos 8 caracteres',
                'Combina mayúsculas, números y símbolos',
                'No compartas tu contraseña con nadie',
                'Cierra sesión en dispositivos compartidos',
              ].map((r,i) => (
                <p key={i} style={{ fontSize:'0.85rem', color:'#666', margin:'0.4rem 0', display:'flex', gap:'0.5rem' }}>
                  <span style={{ color:'#059669' }}>✓</span> {r}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════
          TAB: APARIENCIA
      ══════════════════ */}
      {tabActiva === 'apariencia' && (
        <div style={{ animation:'fadeIn 0.3s ease', display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.5rem' }}>

          {/* Opciones */}
          <div style={s.panel}>
            <h3 style={s.panelTitulo}>🎨 Preferencias visuales</h3>

            <div style={s.campo}>
              <label style={s.label}>Color primario (acento)</label>
              <div style={{ display:'flex', gap:'8px', alignItems:'center', flexWrap:'wrap' }}>
                {['#e94560','#4f46e5','#059669','#d97706','#0891b2','#7c3aed','#db2777','#dc2626'].map(c => (
                  <button key={c}
                    onClick={() => setApariencia(a=>({...a,colorPrimario:c}))}
                    style={{
                      width:'32px', height:'32px', borderRadius:'50%', background:c, border:'none', cursor:'pointer',
                      transform: apariencia.colorPrimario===c ? 'scale(1.25)' : 'scale(1)',
                      boxShadow: apariencia.colorPrimario===c ? `0 0 0 3px white, 0 0 0 5px ${c}` : 'none',
                      transition:'all 0.15s',
                    }}
                  />
                ))}
                <input type="color" value={apariencia.colorPrimario}
                  onChange={e => setApariencia(a=>({...a,colorPrimario:e.target.value}))}
                  style={{ width:'32px', height:'32px', borderRadius:'50%', border:'none', cursor:'pointer', padding:0 }}
                  title="Color personalizado"
                />
              </div>
            </div>

            <div style={{ ...s.campo, marginTop:'0.5rem' }}>
              <label style={s.label}>Color secundario (sidebar)</label>
              <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
                {['#1a1a2e','#0f172a','#1e293b','#111827','#18181b','#1c1917'].map(c => (
                  <button key={c}
                    onClick={() => setApariencia(a=>({...a,colorSecundario:c}))}
                    style={{
                      width:'32px', height:'32px', borderRadius:'50%', background:c, border:'none', cursor:'pointer',
                      transform: apariencia.colorSecundario===c ? 'scale(1.25)' : 'scale(1)',
                      boxShadow: apariencia.colorSecundario===c ? `0 0 0 3px white, 0 0 0 5px ${c}` : 'none',
                      transition:'all 0.15s',
                    }}
                  />
                ))}
              </div>
            </div>

            <div style={{ marginTop:'1.2rem', borderTop:'1px solid #f0f0f0', paddingTop:'1.2rem' }}>
              <Toggle
                label="Modo compacto"
                descripcion="Reduce el espaciado para mostrar más contenido"
                value={apariencia.compacto}
                onChange={v => setApariencia(a=>({...a,compacto:v}))}
              />
              <Toggle
                label="Mostrar iconos en menú"
                descripcion="Muestra emojis junto al texto en el sidebar"
                value={apariencia.mostrarIconos}
                onChange={v => setApariencia(a=>({...a,mostrarIconos:v}))}
              />
            </div>

            <button style={{ ...s.btnPrimary, marginTop:'1.5rem' }} onClick={guardarApariencia}>
              💾 Guardar apariencia
            </button>
          </div>

          {/* Vista previa */}
          <div style={s.panel}>
            <h3 style={s.panelTitulo}>👁️ Vista previa</h3>
            <div style={{ border:'1px solid #f0f0f0', borderRadius:'12px', overflow:'hidden', display:'flex', height:'280px' }}>

              {/* Sidebar preview */}
              <div style={{ width:'130px', background:apariencia.colorSecundario, padding:'1rem 0.8rem', display:'flex', flexDirection:'column', gap:'6px' }}>
                <p style={{ color:apariencia.colorPrimario, fontWeight:'700', fontSize:'0.8rem', margin:'0 0 8px' }}>✏️ PropapeWeb</p>
                {['Dashboard','Productos','Ventas','Reportes'].map((item,i) => (
                  <div key={item} style={{
                    padding:'6px 8px', borderRadius:'6px', fontSize:'0.75rem',
                    background: i===0 ? apariencia.colorPrimario : 'transparent',
                    color: i===0 ? 'white' : 'rgba(255,255,255,0.6)',
                  }}>
                    {apariencia.mostrarIconos && ['📊','📦','💰','📈'][i]+' '}{item}
                  </div>
                ))}
              </div>

              {/* Content preview */}
              <div style={{ flex:1, background:'#f8f8fa', padding:'1rem' }}>
                <div style={{ background:'white', borderRadius:'8px', padding:'0.8rem', marginBottom:'0.6rem', boxShadow:'0 1px 4px rgba(0,0,0,0.06)' }}>
                  <p style={{ fontSize:'0.75rem', color:'#333', fontWeight:'600', margin:0 }}>📊 Dashboard</p>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px' }}>
                  {['Ventas','Clientes','Productos','Reportes'].map(k => (
                    <div key={k} style={{ background:'white', borderRadius:'6px', padding:'0.6rem', boxShadow:'0 1px 4px rgba(0,0,0,0.05)' }}>
                      <div style={{ width:'20px', height:'20px', borderRadius:'4px', background:apariencia.colorPrimario+'20', marginBottom:'4px' }} />
                      <p style={{ fontSize:'0.65rem', color:'#888', margin:0 }}>{k}</p>
                      <p style={{ fontSize:'0.8rem', fontWeight:'700', color:'#1a1a2e', margin:0 }}>—</p>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop:'8px', display:'flex', gap:'4px' }}>
                  <button style={{ background:apariencia.colorPrimario, color:'white', border:'none', borderRadius:'4px', padding:'4px 8px', fontSize:'0.65rem', cursor:'default' }}>
                    Botón primario
                  </button>
                  <button style={{ background:'transparent', color:apariencia.colorPrimario, border:`1px solid ${apariencia.colorPrimario}`, borderRadius:'4px', padding:'4px 8px', fontSize:'0.65rem', cursor:'default' }}>
                    Secundario
                  </button>
                </div>
              </div>
            </div>
            <p style={{ fontSize:'0.78rem', color:'#aaa', marginTop:'0.8rem', textAlign:'center' }}>
              * Los cambios de color requieren recargar la página para aplicarse completamente
            </p>
          </div>
        </div>
      )}

      {/* ══════════════════
          TAB: SISTEMA
      ══════════════════ */}
      {tabActiva === 'sistema2' && (
        <div style={{ animation:'fadeIn 0.3s ease', display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1.5rem' }}>

          {/* Notificaciones y operación */}
          <div style={s.panel}>
            <h3 style={s.panelTitulo}>🔔 Notificaciones</h3>
            <Toggle
              label="Alerta de stock bajo"
              descripcion="Notificar cuando un producto llegue al stock mínimo"
              value={sistema.notifStockBajo}
              onChange={v => setSistema(s=>({...s,notifStockBajo:v}))}
            />
            <Toggle
              label="Notificaciones de ventas"
              descripcion="Recibir alertas al registrar nuevas ventas"
              value={sistema.notifVentas}
              onChange={v => setSistema(s=>({...s,notifVentas:v}))}
            />
            <Toggle
              label="Backup automático"
              descripcion="Exportar datos automáticamente cada semana"
              value={sistema.backupAuto}
              onChange={v => setSistema(s=>({...s,backupAuto:v}))}
            />

            <div style={{ marginTop:'1.2rem', borderTop:'1px solid #f0f0f0', paddingTop:'1.2rem' }}>
              <h3 style={s.panelTitulo}>📋 Operación</h3>

              <div style={s.campo}>
                <label style={s.label}>Stock mínimo global (unidades)</label>
                <input
                  type="number" min="1" max="100"
                  value={sistema.stockMinimoGlobal}
                  onChange={e => setSistema(s=>({...s,stockMinimoGlobal:e.target.value}))}
                  style={s.input}
                />
                <p style={s.hint}>Umbral por defecto para alertas de bajo stock</p>
              </div>

              <div style={s.campo}>
                <label style={s.label}>Registros por página</label>
                <select value={sistema.itemsPorPagina} onChange={e => setSistema(s=>({...s,itemsPorPagina:e.target.value}))} style={s.select}>
                  <option value="5">5</option>
                  <option value="10">10</option>
                  <option value="20">20</option>
                  <option value="50">50</option>
                </select>
              </div>

              <div style={s.campo}>
                <label style={s.label}>Formato de fecha</label>
                <select value={sistema.formatoFecha} onChange={e => setSistema(s=>({...s,formatoFecha:e.target.value}))} style={s.select}>
                  <option value="es-MX">DD/MM/AAAA (México)</option>
                  <option value="en-US">MM/DD/AAAA (EE.UU.)</option>
                  <option value="es-ES">DD-MM-AAAA (España)</option>
                </select>
              </div>
            </div>

            <button style={s.btnPrimary} onClick={guardarSistema}>
              💾 Guardar configuración
            </button>
          </div>

          {/* Mantenimiento */}
          <div>
            <div style={s.panel}>
              <h3 style={s.panelTitulo}>🛠️ Mantenimiento</h3>

              {[
                {
                  icon:'🗑️', titulo:'Limpiar caché',
                  desc:'Elimina datos temporales del navegador. No afecta la base de datos.',
                  btnLabel:'Limpiar ahora', btnColor:'#4f46e5', accion: limpiarCache,
                },
                {
                  icon:'📥', titulo:'Exportar datos',
                  desc:'Descarga un respaldo completo de ventas y productos en CSV.',
                  btnLabel:'Exportar CSV', btnColor:'#059669',
                  accion: () => {
                    mostrarAlerta('info', '📥 Usa el módulo de Reportes para exportar datos');
                  },
                },
                {
                  icon:'🔄', titulo:'Recargar sistema',
                  desc:'Recarga la aplicación para aplicar cambios de configuración.',
                  btnLabel:'Recargar', btnColor:'#d97706',
                  accion: () => window.location.reload(),
                },
              ].map(item => (
                <div key={item.titulo} style={{ padding:'1rem', background:'#fafafa', borderRadius:'10px', marginBottom:'0.8rem', border:'1px solid #f0f0f0' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                    <div style={{ flex:1 }}>
                      <p style={{ fontWeight:'600', color:'#1a1a2e', margin:'0 0 4px', fontSize:'0.92rem' }}>{item.icon} {item.titulo}</p>
                      <p style={{ color:'#888', fontSize:'0.82rem', margin:0 }}>{item.desc}</p>
                    </div>
                    <button
                      onClick={item.accion}
                      style={{ background:item.btnColor, color:'white', border:'none', padding:'0.45rem 0.9rem', borderRadius:'8px', cursor:'pointer', fontWeight:'600', fontSize:'0.82rem', marginLeft:'1rem', flexShrink:0 }}
                    >
                      {item.btnLabel}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Info del sistema */}
            <div style={{ ...s.panel, marginTop:'1rem' }}>
              <h3 style={s.panelTitulo}>ℹ️ Información del sistema</h3>
              {[
                { label:'Versión',       value:'1.0.0'                                       },
                { label:'Framework',     value:'React + Vite'                                },
                { label:'Backend',       value:'Node.js + Express'                           },
                { label:'Base de datos', value:'PostgreSQL'                                  },
                { label:'Última sesión', value:new Date().toLocaleDateString('es-MX')        },
              ].map(r => (
                <div key={r.label} style={{ display:'flex', justifyContent:'space-between', padding:'0.5rem 0', borderBottom:'1px solid #f8f8f8', fontSize:'0.85rem' }}>
                  <span style={{ color:'#888' }}>{r.label}</span>
                  <span style={{ color:'#333', fontWeight:'500' }}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Estilos ──────────────────────────────────────────────
const s = {
  panel: {
    background:'white', borderRadius:'12px', padding:'1.5rem',
    boxShadow:'0 2px 8px rgba(0,0,0,0.07)',
  },
  panelTitulo: { color:'#1a1a2e', margin:'0 0 1.2rem', fontSize:'1rem', fontWeight:'700' },
  formGrid: {
    display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem', marginBottom:'1rem',
  },
  formGrid1: { display:'flex', flexDirection:'column', gap:'0.8rem', marginBottom:'1rem' },
  campo:  { display:'flex', flexDirection:'column', gap:'0.4rem', marginBottom:'0.8rem' },
  label:  { fontSize:'0.85rem', fontWeight:'600', color:'#555' },
  hint:   { fontSize:'0.75rem', color:'#aaa', margin:'2px 0 0' },
  input: {
    padding:'0.72rem 0.9rem', border:'1px solid #ddd', borderRadius:'8px',
    fontSize:'0.93rem', fontFamily:'inherit', boxSizing:'border-box', width:'100%',
    transition:'border-color 0.2s', outline:'none',
  },
  select: {
    padding:'0.72rem 0.9rem', border:'1px solid #ddd', borderRadius:'8px',
    fontSize:'0.93rem', fontFamily:'inherit', background:'white', width:'100%',
  },
  btnPrimary: {
    background:'#e94560', color:'white', border:'none',
    padding:'0.75rem 1.4rem', borderRadius:'8px',
    cursor:'pointer', fontWeight:'600', fontSize:'0.95rem',
  },
  btnGhost: {
    background:'#f5f5f5', color:'#666', border:'none',
    padding:'0.75rem 1.2rem', borderRadius:'8px',
    cursor:'pointer', fontWeight:'500',
  },
  spinner: {
    display:'inline-block', width:'14px', height:'14px',
    border:'2px solid rgba(255,255,255,0.3)',
    borderTop:'2px solid white', borderRadius:'50%',
    animation:'spin 0.8s linear infinite',
  },
  toggleRow: {
    display:'flex', justifyContent:'space-between', alignItems:'center',
    padding:'0.8rem 0', borderBottom:'1px solid #f8f8f8', gap:'1rem',
  },
  toggleLabel: { fontWeight:'600', color:'#333', margin:0, fontSize:'0.9rem' },
  toggleDesc:  { color:'#aaa', fontSize:'0.78rem', margin:'2px 0 0' },
  infoRow: { display:'flex', justifyContent:'space-between', margin:'0.4rem 0', fontSize:'0.85rem', color:'#555' },
  infoLabel: { color:'#aaa', fontWeight:'500' },
};