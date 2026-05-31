import { useState, useEffect, useRef } from 'react';
import {
  getEmpleados,
  getPermisosEmpleado,
  asignarPermisos,
} from '../../services/empleadoService';
import {
  crearUsuario,
  actualizarUsuario,
  toggleActivoUsuario,
} from '../../services/usuarioService';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';

const TODOS_PERMISOS = [
  { id: 1, nombre: 'ver_productos',      descripcion: 'Ver listado de productos',    modulo: 'productos' },
  { id: 2, nombre: 'agregar_productos',  descripcion: 'Agregar nuevos productos',    modulo: 'productos' },
  { id: 3, nombre: 'editar_productos',   descripcion: 'Editar productos existentes', modulo: 'productos' },
  { id: 4, nombre: 'eliminar_productos', descripcion: 'Eliminar productos',          modulo: 'productos' },
  { id: 5, nombre: 'ver_ventas',         descripcion: 'Ver historial de ventas',     modulo: 'ventas'    },
  { id: 6, nombre: 'registrar_ventas',   descripcion: 'Registrar nuevas ventas',     modulo: 'ventas'    },
  { id: 7, nombre: 'ver_clientes',       descripcion: 'Ver listado de clientes',     modulo: 'clientes'  },
  { id: 8, nombre: 'editar_clientes',    descripcion: 'Editar datos de clientes',    modulo: 'clientes'  },
  { id: 9, nombre: 'ver_reportes',       descripcion: 'Ver y descargar reportes',    modulo: 'reportes'  },
];

const MODULOS = [...new Set(TODOS_PERMISOS.map((p) => p.modulo))];

const AVATARES_DICEBEAR = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Maria',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Carlos',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Sofia',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Juan',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Laura',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Pedro',
];

const AVATAR_DEFAULT = 'https://api.dicebear.com/7.x/avataaars/svg?seed=default';

// ─── localStorage helpers ────────────────────────────────────────────────────

/** IDs de empleados eliminados */
const getEliminados = () =>
  JSON.parse(localStorage.getItem('empleados_eliminados') || '[]');

const agregarEliminado = (id) => {
  const lista = getEliminados();
  const key   = String(id);
  if (!lista.includes(key)) {
    lista.push(key);
    localStorage.setItem('empleados_eliminados', JSON.stringify(lista));
  }
};

/**
 * Parche (patch) de campos para empleados que NO son del backend real.
 * Estructura: { [id]: { campo: valor, ... } }
 */
const getPatch = () =>
  JSON.parse(localStorage.getItem('empleados_patch') || '{}');

const setPatch = (patch) =>
  localStorage.setItem('empleados_patch', JSON.stringify(patch));

/** Aplica el parche guardado sobre un empleado */
const aplicarPatch = (emp) => {
  const patch = getPatch();
  const key   = String(emp.id);
  return patch[key] ? { ...emp, ...patch[key] } : emp;
};

/** Guarda cambios de un empleado en el parche */
const guardarPatch = (id, cambios) => {
  const patch = getPatch();
  const key   = String(id);
  patch[key]  = { ...(patch[key] || {}), ...cambios };
  setPatch(patch);
};

/** Elimina un empleado del parche (cuando se borra definitivamente) */
const borrarPatch = (id) => {
  const patch = getPatch();
  delete patch[String(id)];
  setPatch(patch);
};

// ─── Formulario vacío / errores vacíos ──────────────────────────────────────

const formVacio = {
  nombre: '', apellidos: '', correo: '',
  password: '', confirmarPassword: '', telefono: '',
  avatar: AVATARES_DICEBEAR[0],
};

const erroresVacio = {
  nombre: '', apellidos: '', correo: '',
  password: '', confirmarPassword: '', telefono: '',
};

// ─── Validadores ─────────────────────────────────────────────────────────────

const validarEmail    = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validarTelefono = (tel)   => tel === '' || /^[\d\s\-().+]{7,15}$/.test(tel);

// ─── Icono ojo ───────────────────────────────────────────────────────────────

const IconoOjo = ({ visible }) => (
  <svg
    width="18" height="18" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round"
  >
    {visible ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
);

// ─── Campo de entrada (fuera del componente para no perder foco) ─────────────

const CampoInput = ({ nombre, label, type = 'text', placeholder, required, value, error, onChange }) => {
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const esPassword = type === 'password';
  const tipoFinal  = esPassword ? (mostrarPassword ? 'text' : 'password') : type;

  return (
    <div style={estilos.campo}>
      <label style={estilos.label}>
        {label} {required && <span style={{ color: '#e94560' }}>*</span>}
      </label>
      <div style={{ position: 'relative' }}>
        <input
          name={nombre}
          type={tipoFinal}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete="off"
          style={{
            ...estilos.input,
            borderColor:  error ? '#e94560' : '#ddd',
            background:   error ? '#fff8f8' : 'white',
            paddingRight: esPassword ? '2.5rem' : '0.75rem',
          }}
        />
        {esPassword && (
          <button
            type="button"
            onClick={() => setMostrarPassword((v) => !v)}
            title={mostrarPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
            style={estilos.btnOjo}
          >
            <IconoOjo visible={mostrarPassword} />
          </button>
        )}
      </div>
      {error && <span style={estilos.errorMsg}>⚠ {error}</span>}
    </div>
  );
};

// ─── Componente principal ────────────────────────────────────────────────────

export default function Empleados() {
  const [empleados, setEmpleados]             = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [alerta, setAlerta]                   = useState(null);
  const [mostrarForm, setMostrarForm]         = useState(false);
  const [editando, setEditando]               = useState(null);
  const [form, setForm]                       = useState(formVacio);
  const [errores, setErrores]                 = useState(erroresVacio);
  const [guardando, setGuardando]             = useState(false);
  const [confirmEliminar, setConfirmEliminar] = useState(null);
  const [modalPermisos, setModalPermisos]     = useState(null);
  const [permisosSelec, setPermisosSelec]     = useState([]);
  const [guardandoPerm, setGuardandoPerm]     = useState(false);
  const [busqueda, setBusqueda]               = useState('');
  const [fotoPreview, setFotoPreview]         = useState(null);
  const inputFileRef                          = useRef(null);
  const cargadoRef                            = useRef(false);

  useEffect(() => {
    if (cargadoRef.current) return;
    cargadoRef.current = true;
    cargarEmpleados();
  }, []);

  // ── Carga inicial ──────────────────────────────────────────────────────────
  const cargarEmpleados = async () => {
    setLoading(true);
    try {
      const eliminados = getEliminados();

      // ── Empleados reales del backend ──
      let empleadosReales = [];
      try {
        const data = await getEmpleados();
        empleadosReales = data
          .filter((e) => !eliminados.includes(String(e.id)))
          .map((e, i) => ({
            ...e,
            avatar:  e.avatar || AVATARES_DICEBEAR[i % AVATARES_DICEBEAR.length],
            esDummy: false,
          }))
          // Aplica parche guardado (p. ej. cambio de activo desde el frontend)
          .map(aplicarPatch);
      } catch {
        empleadosReales = [];
      }

      // ── Empleados dummy de Platzi ──
      const res  = await fetch('https://api.escuelajs.co/api/v1/users');
      const json = await res.json();

      const correosReales = new Set(empleadosReales.map((e) => e.correo.toLowerCase()));

      const platziEmpleados = json
        .filter((u) => u.name && u.email)
        .filter((u) => !correosReales.has(u.email.toLowerCase()))
        .filter((u) => !eliminados.includes(`platzi_${u.id}`))
        .slice(0, 20)
        .map((u) => ({
          id:        `platzi_${u.id}`,
          nombre:    u.name.split(' ')[0] || u.name,
          apellidos: u.name.split(' ').slice(1).join(' ') || '',
          correo:    u.email,
          telefono:  '',
          avatar:    u.avatar && u.avatar.startsWith('http') ? u.avatar : AVATAR_DEFAULT,
          activo:    true,
          esDummy:   true,
        }))
        // 👇 Aplica el parche guardado (activo, ediciones, etc.)
        .map(aplicarPatch);

      setEmpleados([...empleadosReales, ...platziEmpleados]);
    } catch {
      mostrarAlerta('error', 'Error al cargar los empleados');
    } finally {
      setLoading(false);
    }
  };

  const mostrarAlerta = (tipo, mensaje) => {
    setAlerta({ tipo, mensaje });
    setTimeout(() => setAlerta(null), 3500);
  };

  // ── Validaciones ──────────────────────────────────────────────────────────

  const validarCampo = (nombre, valor, formActual) => {
    switch (nombre) {
      case 'nombre':
        if (!valor.trim())            return 'El nombre es obligatorio';
        if (valor.trim().length < 2)  return 'Mínimo 2 caracteres';
        if (valor.trim().length > 50) return 'Máximo 50 caracteres';
        return '';
      case 'apellidos':
        if (valor && valor.length > 50) return 'Máximo 50 caracteres';
        return '';
      case 'correo':
        if (!valor.trim())        return 'El correo es obligatorio';
        if (!validarEmail(valor)) return 'Ingresa un correo válido';
        if (!editando) {
          const existe = empleados.find(
            (e) => e.correo.toLowerCase() === valor.toLowerCase()
          );
          if (existe) return 'Este correo ya está registrado';
        } else {
          const existe = empleados.find(
            (e) =>
              e.correo.toLowerCase() === valor.toLowerCase() &&
              e.id !== editando.id
          );
          if (existe) return 'Este correo ya está registrado';
        }
        return '';
      case 'password':
        if (!editando && !valor)           return 'La contraseña es obligatoria';
        if (valor && valor.length < 6)     return 'Mínimo 6 caracteres';
        if (valor && !/[A-Z]/.test(valor)) return 'Debe tener al menos una mayúscula';
        if (valor && !/[0-9]/.test(valor)) return 'Debe tener al menos un número';
        return '';
      case 'confirmarPassword':
        if (!editando && !valor) return 'Confirma tu contraseña';
        if (valor && valor !== (formActual?.password ?? form.password))
          return 'Las contraseñas no coinciden';
        return '';
      case 'telefono':
        if (valor && !validarTelefono(valor)) return 'Formato inválido';
        return '';
      default:
        return '';
    }
  };

  const validarFormulario = () => {
    const campos = ['nombre', 'apellidos', 'correo', 'password', 'confirmarPassword', 'telefono'];
    const nuevosErrores = {};
    let valido = true;
    campos.forEach((campo) => {
      const error = validarCampo(campo, form[campo], form);
      nuevosErrores[campo] = error;
      if (error) valido = false;
    });
    setErrores(nuevosErrores);
    return valido;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nuevoForm = { ...form, [name]: value };
    setForm(nuevoForm);
    setErrores((prev) => ({
      ...prev,
      [name]: validarCampo(name, value, nuevoForm),
      ...(name === 'password' && {
        confirmarPassword: validarCampo('confirmarPassword', nuevoForm.confirmarPassword, nuevoForm),
      }),
    }));
  };

  // ── Foto de perfil ────────────────────────────────────────────────────────

  const handleFotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      mostrarAlerta('error', 'La imagen no puede superar 2MB');
      return;
    }
    if (!file.type.startsWith('image/')) {
      mostrarAlerta('error', 'Solo se permiten archivos de imagen');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFotoPreview(reader.result);
      setForm((prev) => ({ ...prev, avatar: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  // ── Formulario ────────────────────────────────────────────────────────────

  const abrirFormNuevo = () => {
    setEditando(null);
    setForm(formVacio);
    setErrores(erroresVacio);
    setFotoPreview(null);
    setMostrarForm(true);
  };

  const abrirFormEditar = (emp) => {
    setEditando(emp);
    setForm({
      nombre:            emp.nombre,
      apellidos:         emp.apellidos || '',
      correo:            emp.correo,
      password:          '',
      confirmarPassword: '',
      telefono:          emp.telefono || '',
      avatar:            emp.avatar || AVATARES_DICEBEAR[0],
    });
    setErrores(erroresVacio);
    setFotoPreview(emp.avatar || null);
    setMostrarForm(true);
  };

  const cerrarForm = () => {
    setMostrarForm(false);
    setEditando(null);
    setForm(formVacio);
    setErrores(erroresVacio);
    setFotoPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) {
      mostrarAlerta('warning', 'Corrige los errores antes de continuar');
      return;
    }
    setGuardando(true);
    try {
      if (editando) {
        // ── Editar empleado dummy ──
        if (editando.esDummy) {
          const cambios = {
            nombre:    form.nombre,
            apellidos: form.apellidos,
            correo:    form.correo,
            telefono:  form.telefono,
            avatar:    form.avatar,
          };
          // 👇 Persiste los cambios en localStorage
          guardarPatch(editando.id, cambios);

          setEmpleados((prev) =>
            prev.map((emp) =>
              emp.id === editando.id ? { ...emp, ...cambios } : emp
            )
          );
          mostrarAlerta('success', '✅ Empleado actualizado correctamente');
          cerrarForm();
          return;
        }

        // ── Editar empleado real ──
        const payload = { ...form, rol_id: 2 };
        if (!form.password) delete payload.password;
        delete payload.confirmarPassword;
        const actualizado = await actualizarUsuario(editando.id, payload);

        // También guarda en parche por si hay campos que el backend no devuelve
        guardarPatch(editando.id, { avatar: form.avatar });

        setEmpleados((prev) =>
          prev.map((emp) =>
            emp.id === editando.id
              ? { ...emp, ...actualizado, avatar: form.avatar, esDummy: false }
              : emp
          )
        );
        mostrarAlerta('success', '✅ Empleado actualizado correctamente');
      } else {
        // ── Crear empleado nuevo ──
        const payload = { ...form, rol_id: 2 };
        delete payload.confirmarPassword;
        const nuevo = await crearUsuario(payload);
        setEmpleados((prev) => [
          { ...nuevo, avatar: form.avatar, esDummy: false },
          ...prev,
        ]);
        mostrarAlerta('success', '✅ Empleado registrado correctamente');
      }
      cerrarForm();
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'Error al guardar');
    } finally {
      setGuardando(false);
    }
  };

  // ── Toggle activo ─────────────────────────────────────────────────────────

  const handleToggleActivo = async (emp) => {
    const nuevoActivo = !emp.activo;
    try {
      if (emp.esDummy) {
        // 👇 Persiste el cambio de estado en localStorage
        guardarPatch(emp.id, { activo: nuevoActivo });

        setEmpleados((prev) =>
          prev.map((e) => (e.id === emp.id ? { ...e, activo: nuevoActivo } : e))
        );
        mostrarAlerta('success',
          nuevoActivo ? `✅ ${emp.nombre} activado` : `○ ${emp.nombre} desactivado`
        );
        return;
      }

      // Empleado real: llama al backend y luego actualiza estado local + parche
      await toggleActivoUsuario(emp.id);
      guardarPatch(emp.id, { activo: nuevoActivo });

      setEmpleados((prev) =>
        prev.map((e) => (e.id === emp.id ? { ...e, activo: nuevoActivo } : e))
      );
      mostrarAlerta('success',
        nuevoActivo ? `✅ ${emp.nombre} activado` : `○ ${emp.nombre} desactivado`
      );
    } catch {
      mostrarAlerta('error', 'Error al cambiar el estado');
    }
  };

  // ── Eliminar ──────────────────────────────────────────────────────────────

  const handleEliminar = async () => {
    if (!confirmEliminar) return;
    try {
      agregarEliminado(confirmEliminar.id);
      borrarPatch(confirmEliminar.id); // Limpia parche del eliminado

      setEmpleados((prev) => prev.filter((e) => e.id !== confirmEliminar.id));

      if (!confirmEliminar.esDummy) {
        try { await toggleActivoUsuario(confirmEliminar.id); } catch { /* no crítico */ }
      }

      mostrarAlerta('success', `🗑️ Empleado "${confirmEliminar.nombre}" eliminado`);
    } catch {
      mostrarAlerta('error', 'Error al eliminar');
    } finally {
      setConfirmEliminar(null);
    }
  };

  // ── Permisos ──────────────────────────────────────────────────────────────

  const abrirPermisos = async (emp) => {
    setModalPermisos(emp);
    try {
      if (emp.esDummy) { setPermisosSelec([]); return; }
      const permisos = await getPermisosEmpleado(emp.id);
      setPermisosSelec(permisos.map((p) => p.id));
    } catch {
      setPermisosSelec([]);
    }
  };

  const togglePermiso = (id) => {
    setPermisosSelec((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const guardarPermisos = async () => {
    setGuardandoPerm(true);
    try {
      if (modalPermisos.esDummy) {
        mostrarAlerta('success', `✅ Permisos de ${modalPermisos.nombre} actualizados`);
        setModalPermisos(null);
        return;
      }
      await asignarPermisos(modalPermisos.id, permisosSelec);
      mostrarAlerta('success', `✅ Permisos de ${modalPermisos.nombre} actualizados`);
      setModalPermisos(null);
    } catch {
      mostrarAlerta('error', 'Error al guardar permisos');
    } finally {
      setGuardandoPerm(false);
    }
  };

  // ── Filtro búsqueda ───────────────────────────────────────────────────────

  const filtrados = empleados.filter((e) => {
    const termino = busqueda.trim().toLowerCase();
    if (!termino) return true;
    const nombreCompleto = `${e.nombre} ${e.apellidos || ''}`.toLowerCase();
    return (
      nombreCompleto.includes(termino) ||
      e.correo.toLowerCase().includes(termino) ||
      (e.telefono && e.telefono.toLowerCase().includes(termino))
    );
  });

  if (loading) return <Loader />;

  return (
    <div>

      {/* ── Modal eliminar ── */}
      {confirmEliminar && (
        <div style={estilos.overlay}>
          <div style={estilos.modal}>
            <div style={{ fontSize: '3rem', textAlign: 'center' }}>🗑️</div>
            <h3 style={estilos.modalTitulo}>¿Eliminar empleado?</h3>
            <p style={estilos.modalTexto}>
              Estás a punto de eliminar a{' '}
              <strong>{confirmEliminar.nombre} {confirmEliminar.apellidos}</strong>.
              Esta acción no se puede deshacer.
            </p>
            <div style={estilos.modalBtns}>
              <button style={estilos.btnDanger} onClick={handleEliminar}>Sí, eliminar</button>
              <button style={estilos.btnOutline} onClick={() => setConfirmEliminar(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal permisos ── */}
      {modalPermisos && (
        <div style={estilos.overlay}>
          <div style={{ ...estilos.modal, maxWidth: '520px' }}>
            <div style={estilos.modalHeader}>
              <img
                src={modalPermisos.avatar}
                alt=""
                style={estilos.avatarModal}
                onError={(e) => { e.target.src = AVATAR_DEFAULT; }}
              />
              <div>
                <h3 style={{ margin: 0, color: '#1a1a2e' }}>
                  🔐 Permisos de {modalPermisos.nombre}
                </h3>
                <p style={{ margin: 0, color: '#888', fontSize: '0.85rem' }}>
                  {modalPermisos.correo}
                </p>
              </div>
            </div>
            {MODULOS.map((modulo) => (
              <div key={modulo} style={estilos.moduloBloque}>
                <p style={estilos.moduloTitulo}>
                  {modulo === 'productos' ? '📦'
                    : modulo === 'ventas'   ? '💰'
                    : modulo === 'clientes' ? '👥' : '📊'}{' '}
                  {modulo.charAt(0).toUpperCase() + modulo.slice(1)}
                </p>
                <div style={estilos.permisosGrid}>
                  {TODOS_PERMISOS.filter((p) => p.modulo === modulo).map((p) => (
                    <label key={p.id} style={estilos.permisoLabel}>
                      <input
                        type="checkbox"
                        checked={permisosSelec.includes(p.id)}
                        onChange={() => togglePermiso(p.id)}
                        style={{ marginRight: '8px', accentColor: '#e94560' }}
                      />
                      <span style={{ fontSize: '0.88rem' }}>{p.descripcion}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <div style={{ ...estilos.modalBtns, marginTop: '1.5rem' }}>
              <button style={estilos.btnPrimary} onClick={guardarPermisos} disabled={guardandoPerm}>
                {guardandoPerm ? 'Guardando...' : '💾 Guardar permisos'}
              </button>
              <button style={estilos.btnOutline} onClick={() => setModalPermisos(null)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Encabezado ── */}
      <div style={estilos.header}>
        <div>
          <h2 style={estilos.titulo}>👷 Empleados</h2>
          <p style={estilos.subtitulo}>
            Administra el personal, sus accesos y permisos dentro del sistema
          </p>
        </div>
        <button style={estilos.btnPrimary} onClick={abrirFormNuevo}>
          + Nuevo empleado
        </button>
      </div>

      {alerta && <Alert tipo={alerta.tipo} mensaje={alerta.mensaje} />}

      {/* ── Formulario ── */}
      {mostrarForm && (
        <div style={estilos.formCard}>
          <h3 style={estilos.formTitulo}>
            {editando ? `✏️ Editar — ${editando.nombre}` : '➕ Nuevo empleado'}
          </h3>
          <form onSubmit={handleSubmit} noValidate>

            {/* Foto de perfil */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={estilos.label}>Foto de perfil</label>
              <div style={estilos.fotoSection}>
                <div style={estilos.fotoPreviewBox}>
                  <img
                    src={fotoPreview || form.avatar}
                    alt="preview"
                    style={estilos.fotoPreview}
                    onError={(e) => { e.target.src = AVATAR_DEFAULT; }}
                  />
                  <button
                    type="button"
                    style={estilos.btnSubirFoto}
                    onClick={() => inputFileRef.current.click()}
                  >
                    📷 Subir foto
                  </button>
                  <span style={{ fontSize: '0.75rem', color: '#aaa' }}>
                    JPG, PNG — máx. 2MB
                  </span>
                  <input
                    ref={inputFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFotoChange}
                    style={{ display: 'none' }}
                  />
                </div>
                <div>
                  <p style={{ fontSize: '0.82rem', color: '#888', marginBottom: '0.5rem' }}>
                    O elige un avatar:
                  </p>
                  <div style={estilos.avatarGrid}>
                    {AVATARES_DICEBEAR.map((av) => (
                      <img
                        key={av} src={av} alt="avatar"
                        onClick={() => {
                          setForm((prev) => ({ ...prev, avatar: av }));
                          setFotoPreview(av);
                        }}
                        style={{
                          ...estilos.avatarOpcion,
                          border:    form.avatar === av ? '3px solid #e94560' : '3px solid transparent',
                          transform: form.avatar === av ? 'scale(1.1)' : 'scale(1)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Campos */}
            <div style={estilos.formGrid}>
              <CampoInput
                nombre="nombre" label="Nombre" placeholder="Nombre"
                required value={form.nombre} error={errores.nombre} onChange={handleChange}
              />
              <CampoInput
                nombre="apellidos" label="Apellidos" placeholder="Apellidos"
                value={form.apellidos} error={errores.apellidos} onChange={handleChange}
              />
              <CampoInput
                nombre="correo" label="Correo" type="email"
                placeholder="correo@ejemplo.com" required
                value={form.correo} error={errores.correo} onChange={handleChange}
              />
              <CampoInput
                nombre="telefono" label="Teléfono" placeholder="555-123-4567"
                value={form.telefono} error={errores.telefono} onChange={handleChange}
              />
              <CampoInput
                nombre="password"
                label={editando ? 'Nueva contraseña (vacío = sin cambio)' : 'Contraseña'}
                type="password" placeholder="••••••••"
                required={!editando}
                value={form.password} error={errores.password} onChange={handleChange}
              />
              <CampoInput
                nombre="confirmarPassword" label="Confirmar contraseña"
                type="password" placeholder="••••••••"
                required={!editando}
                value={form.confirmarPassword} error={errores.confirmarPassword} onChange={handleChange}
              />
            </div>

            {/* Indicador de seguridad */}
            {form.password && (
              <div style={{ marginTop: '0.8rem' }}>
                <p style={{ fontSize: '0.82rem', color: '#888', marginBottom: '4px' }}>
                  Seguridad de la contraseña:
                </p>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {[
                    form.password.length >= 6,
                    /[A-Z]/.test(form.password),
                    /[0-9]/.test(form.password),
                    /[^A-Za-z0-9]/.test(form.password),
                  ].map((cumple, i) => (
                    <div key={i} style={{
                      flex: 1, height: '4px', borderRadius: '2px',
                      background: cumple
                        ? ['#e94560','#f59e0b','#3b82f6','#059669'][i]
                        : '#e0e0e0',
                      transition: 'background 0.3s',
                    }} />
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '4px' }}>
                  {[
                    { label: '6+ chars', ok: form.password.length >= 6 },
                    { label: 'Mayúscula', ok: /[A-Z]/.test(form.password) },
                    { label: 'Número',   ok: /[0-9]/.test(form.password) },
                    { label: 'Especial', ok: /[^A-Za-z0-9]/.test(form.password) },
                  ].map((r) => (
                    <span key={r.label} style={{ fontSize: '0.72rem', color: r.ok ? '#059669' : '#aaa' }}>
                      {r.ok ? '✓' : '○'} {r.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.8rem', marginTop: '1.5rem' }}>
              <button type="submit" style={estilos.btnPrimary} disabled={guardando}>
                {guardando ? 'Guardando...' : editando ? '💾 Actualizar' : '✅ Registrar empleado'}
              </button>
              <button type="button" style={estilos.btnOutline} onClick={cerrarForm}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Tarjetas resumen ── */}
      <div style={estilos.resumenGrid}>
        {[
          { label: 'Total empleados', value: empleados.length,                          icon: '👷', color: '#4f46e5' },
          { label: 'Activos',         value: empleados.filter((e) => e.activo).length,  icon: '✅', color: '#059669' },
          { label: 'Inactivos',       value: empleados.filter((e) => !e.activo).length, icon: '○',  color: '#e94560' },
        ].map((r) => (
          <div key={r.label} style={estilos.resumenCard}>
            <div style={{ ...estilos.resumenIconBox, background: r.color + '18' }}>
              <span style={{ fontSize: '1.3rem' }}>{r.icon}</span>
            </div>
            <div>
              <p style={estilos.resumenValor}>{r.value}</p>
              <p style={estilos.resumenLabel}>{r.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Barra de búsqueda ── */}
      <div style={estilos.searchBar}>
        <span style={estilos.searchIcon}>🔍</span>
        <input
          placeholder="Buscar por nombre, apellidos, correo o teléfono..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={estilos.searchInput}
        />
        {busqueda && (
          <>
            <span style={estilos.searchCount}>
              {filtrados.length} resultado{filtrados.length !== 1 ? 's' : ''}
            </span>
            <button
              onClick={() => setBusqueda('')}
              style={estilos.btnLimpiar}
              title="Limpiar búsqueda"
            >
              ✕
            </button>
          </>
        )}
      </div>

      {/* ── Tabla ── */}
      {filtrados.length === 0 ? (
        <div style={estilos.vacio}>
          <p style={{ fontSize: '3rem' }}>👷</p>
          <p style={{ color: '#888', marginTop: '0.5rem' }}>
            {busqueda ? `No se encontraron empleados para "${busqueda}"` : 'No hay empleados registrados aún'}
          </p>
          {busqueda ? (
            <button style={{ ...estilos.btnOutline, marginTop: '1rem' }} onClick={() => setBusqueda('')}>
              Limpiar búsqueda
            </button>
          ) : (
            <button style={{ ...estilos.btnPrimary, marginTop: '1rem' }} onClick={abrirFormNuevo}>
              Registrar primer empleado
            </button>
          )}
        </div>
      ) : (
        <div style={estilos.tableCard}>
          <table style={estilos.table}>
            <thead>
              <tr style={estilos.thead}>
                <th style={estilos.th}>Empleado</th>
                <th style={estilos.th}>Correo</th>
                <th style={estilos.th}>Teléfono</th>
                <th style={estilos.th}>Estado</th>
                <th style={estilos.th}>Permisos</th>
                <th style={estilos.th}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((emp) => (
                <tr key={emp.id} style={estilos.tr}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#fafafa'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                >
                  <td style={estilos.td}>
                    <div style={estilos.empleadoCell}>
                      <img
                        src={emp.avatar}
                        alt={emp.nombre}
                        onError={(e) => { e.target.src = AVATAR_DEFAULT; }}
                        style={{
                          ...estilos.avatar,
                          opacity: emp.activo ? 1 : 0.4,
                          filter:  emp.activo ? 'none' : 'grayscale(100%)',
                        }}
                      />
                      <div>
                        <p style={estilos.nombreEmp}>
                          {emp.nombre} {emp.apellidos || ''}
                        </p>
                        <p style={estilos.idEmp}>ID #{emp.id}</p>
                      </div>
                    </div>
                  </td>
                  <td style={{ ...estilos.td, color: '#555', fontSize: '0.88rem' }}>
                    {emp.correo}
                  </td>
                  <td style={{ ...estilos.td, color: '#888', fontSize: '0.88rem' }}>
                    {emp.telefono || '—'}
                  </td>
                  <td style={estilos.td}>
                    <button
                      onClick={() => handleToggleActivo(emp)}
                      title={emp.activo ? 'Clic para desactivar' : 'Clic para activar'}
                      style={{
                        background:   emp.activo ? '#e8f5e9' : '#fff0f0',
                        color:        emp.activo ? '#2e7d32' : '#e94560',
                        border:       'none', cursor: 'pointer',
                        fontWeight:   '600', padding: '0.4rem 0.9rem',
                        borderRadius: '20px', fontSize: '0.82rem',
                      }}
                    >
                      {emp.activo ? '● Activo' : '○ Inactivo'}
                    </button>
                  </td>
                  <td style={estilos.td}>
                    <button
                      style={{ ...estilos.btnPermisos, opacity: !emp.activo ? 0.5 : 1 }}
                      onClick={() => abrirPermisos(emp)}
                      disabled={!emp.activo}
                      title={!emp.activo ? 'Activa el empleado primero' : 'Gestionar permisos'}
                    >
                      🔐 Permisos
                    </button>
                  </td>
                  <td style={estilos.td}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button style={estilos.btnEditar} onClick={() => abrirFormEditar(emp)}>
                        ✏️ Editar
                      </button>
                      <button style={estilos.btnEliminar} onClick={() => setConfirmEliminar(emp)}>
                        🗑️ Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Estilos ─────────────────────────────────────────────────────────────────

const estilos = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000, padding: '1rem',
  },
  modal: {
    background: 'white', borderRadius: '16px', padding: '2rem',
    width: '100%', maxWidth: '420px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
    maxHeight: '90vh', overflowY: 'auto',
  },
  modalHeader: {
    display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem',
  },
  avatarModal: {
    width: '56px', height: '56px', borderRadius: '50%',
    background: '#f0f0f8', border: '2px solid #e94560', objectFit: 'cover',
  },
  modalTitulo: { color: '#1a1a2e', margin: '0.8rem 0 0.5rem', textAlign: 'center' },
  modalTexto:  { color: '#555', fontSize: '0.95rem', lineHeight: 1.5, textAlign: 'center' },
  modalBtns:   { display: 'flex', gap: '0.8rem', justifyContent: 'center' },
  moduloBloque: {
    background: '#fafafa', borderRadius: '10px', padding: '1rem',
    marginBottom: '0.8rem', border: '1px solid #f0f0f0',
  },
  moduloTitulo: { fontWeight: '600', color: '#1a1a2e', fontSize: '0.9rem', margin: '0 0 0.8rem' },
  permisosGrid: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  permisoLabel: {
    display: 'flex', alignItems: 'center', cursor: 'pointer',
    padding: '0.4rem 0.6rem', borderRadius: '6px',
  },
  header: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: '1.2rem',
  },
  titulo:    { color: '#1a1a2e', margin: 0 },
  subtitulo: { color: '#888', fontSize: '0.88rem', marginTop: '0.3rem' },
  btnPrimary: {
    background: '#e94560', color: 'white', border: 'none',
    padding: '0.7rem 1.4rem', borderRadius: '8px',
    cursor: 'pointer', fontWeight: '600', fontSize: '0.95rem',
  },
  btnOutline: {
    background: 'transparent', border: '1px solid #e94560',
    color: '#e94560', padding: '0.7rem 1.4rem',
    borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
  },
  btnDanger: {
    background: '#e94560', color: 'white', border: 'none',
    padding: '0.7rem 1.4rem', borderRadius: '8px',
    cursor: 'pointer', fontWeight: '600',
  },
  formCard: {
    background: 'white', borderRadius: '12px', padding: '1.5rem',
    marginBottom: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.07)',
    border: '1px solid #f0f0f0',
  },
  formTitulo: { color: '#1a1a2e', margin: '0 0 1.2rem' },
  fotoSection: {
    display: 'flex', gap: '1.5rem', alignItems: 'flex-start',
    flexWrap: 'wrap', marginTop: '0.5rem',
  },
  fotoPreviewBox: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem',
  },
  fotoPreview: {
    width: '90px', height: '90px', borderRadius: '50%',
    border: '3px solid #e94560', objectFit: 'cover', background: '#f0f0f8',
  },
  btnSubirFoto: {
    background: '#f0f0f8', color: '#4f46e5', border: '1px dashed #c0c0e8',
    padding: '0.4rem 0.8rem', borderRadius: '8px',
    cursor: 'pointer', fontWeight: '600', fontSize: '0.82rem',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: '1rem',
  },
  campo:    { display: 'flex', flexDirection: 'column', gap: '0.4rem' },
  label:    { fontSize: '0.88rem', fontWeight: '600', color: '#444' },
  input: {
    padding: '0.75rem', border: '1px solid #ddd', borderRadius: '8px',
    fontSize: '0.95rem', width: '100%', boxSizing: 'border-box',
    fontFamily: 'inherit', transition: 'border-color 0.2s',
  },
  errorMsg:  { fontSize: '0.78rem', color: '#e94560', marginTop: '2px' },
  btnOjo: {
    position: 'absolute', right: '0.65rem', top: '50%',
    transform: 'translateY(-50%)',
    background: 'none', border: 'none', cursor: 'pointer',
    color: '#aaa', display: 'flex', alignItems: 'center',
    padding: '0', lineHeight: 1,
  },
  avatarGrid: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  avatarOpcion: {
    width: '48px', height: '48px', borderRadius: '50%',
    cursor: 'pointer', transition: 'all 0.15s', background: '#f0f0f8',
  },
  resumenGrid: {
    display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem',
  },
  resumenCard: {
    background: 'white', borderRadius: '10px', padding: '1rem',
    display: 'flex', alignItems: 'center', gap: '0.8rem',
    boxShadow: '0 1px 6px rgba(0,0,0,0.06)', flex: 1, minWidth: '130px',
  },
  resumenIconBox: {
    width: '44px', height: '44px', borderRadius: '10px',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  resumenValor: { fontSize: '1.4rem', fontWeight: '700', color: '#1a1a2e', margin: 0 },
  resumenLabel: { color: '#888', fontSize: '0.78rem', margin: 0 },
  searchBar: {
    display: 'flex', alignItems: 'center', gap: '0.6rem',
    background: 'white', borderRadius: '10px', padding: '0.6rem 1rem',
    boxShadow: '0 1px 6px rgba(0,0,0,0.06)', marginBottom: '1rem',
    border: '1px solid #f0f0f0',
  },
  searchIcon: { fontSize: '1rem', flexShrink: 0 },
  searchInput: {
    border: 'none', outline: 'none', fontSize: '0.95rem',
    width: '100%', background: 'transparent', fontFamily: 'inherit',
  },
  searchCount: {
    fontSize: '0.78rem', color: '#888', whiteSpace: 'nowrap', flexShrink: 0,
  },
  btnLimpiar: {
    background: '#f0f0f0', border: 'none', borderRadius: '50%',
    width: '22px', height: '22px', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '0.7rem', color: '#666', flexShrink: 0,
  },
  tableCard: {
    background: 'white', borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflowX: 'auto',
  },
  table:  { width: '100%', borderCollapse: 'collapse' },
  thead:  { borderBottom: '2px solid #f0f0f0', background: '#fafafa' },
  th: {
    padding: '0.9rem 1rem', textAlign: 'left', fontSize: '0.78rem',
    color: '#888', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.05em',
  },
  tr: { borderBottom: '1px solid #f8f8f8', background: 'white', transition: 'background 0.15s' },
  td: { padding: '0.9rem 1rem', color: '#333', verticalAlign: 'middle' },
  empleadoCell: { display: 'flex', alignItems: 'center', gap: '0.8rem' },
  avatar: {
    width: '44px', height: '44px', borderRadius: '50%',
    background: '#f0f0f8', border: '2px solid #e8e8f0',
    flexShrink: 0, objectFit: 'cover',
  },
  nombreEmp: { fontWeight: '600', color: '#1a1a2e', margin: 0, fontSize: '0.95rem' },
  idEmp:     { color: '#aaa', fontSize: '0.78rem', margin: 0 },
  btnPermisos: {
    background: '#fff8e1', color: '#a16207', border: 'none',
    padding: '0.45rem 0.9rem', borderRadius: '6px',
    cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem',
  },
  btnEditar: {
    background: '#f0f0f8', color: '#4f46e5', border: 'none',
    padding: '0.45rem 0.9rem', borderRadius: '6px',
    cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem',
  },
  btnEliminar: {
    background: '#fff0f0', color: '#e94560', border: 'none',
    padding: '0.45rem 0.9rem', borderRadius: '6px',
    cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem',
  },
  vacio: {
    background: 'white', borderRadius: '12px', padding: '3rem',
    textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.07)',
  },
};