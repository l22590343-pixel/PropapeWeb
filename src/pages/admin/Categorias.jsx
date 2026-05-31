import { useState, useEffect } from 'react';
import {
  getCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria,
} from '../../services/categoriaService';
import { getProductos } from '../../services/productoService';
import Alert from '../../components/common/Alert';
import Loader from '../../components/common/Loader';

const ICONOS = [
  '📓','📔','📒','📕','📗','📘','📙','📚','📖',
  '✏️','🖊️','🖋️','📝','🖌️','🖍️',
  '📐','📏','✂️','🗂️','📁','📂','🗃️','🗄️',
  '🎨','🖼️','🎭',
  '📎','🖇️','📌','📍','🔗',
  '🔋','💡','🔌','💻','🖥️','🖨️','⌨️','🖱️',
  '📦','📫','📬','📭','📮','🗳️',
  '📊','📈','📉','🗒️','🗓️','📅','📆',
  '🔎','🔍','🔑','🔐','🔒','🔓',
  '⭐','🏆','🎯','💎','🎁','🎀',
  '🧮','📟','📠','📷','📸',
  '✅','❌','⚠️','🔔','📢','📣',
];

const formVacio = { nombre: '', descripcion: '', icono: '📦' };

export default function Categorias() {
  const [categorias, setCategorias]           = useState([]);
  const [productos, setProductos]             = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [mostrarForm, setMostrarForm]         = useState(false);
  const [mostrarIconos, setMostrarIconos]     = useState(false);
  const [editando, setEditando]               = useState(null);
  const [form, setForm]                       = useState(formVacio);
  const [alerta, setAlerta]                   = useState(null);
  const [guardando, setGuardando]             = useState(false);
  const [confirmEliminar, setConfirmEliminar] = useState(null);

  useEffect(() => { cargarDatos(); }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [cats, prods] = await Promise.all([getCategorias(), getProductos()]);
      setCategorias(cats);
      setProductos(prods);
    } catch {
      mostrarAlerta('error', 'Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  const mostrarAlerta = (tipo, mensaje) => {
    setAlerta({ tipo, mensaje });
    setTimeout(() => setAlerta(null), 3500);
  };

  const contarProductos = (catId) =>
    productos.filter((p) => Number(p.categoria_id) === Number(catId) && p.activo).length;

  const abrirFormNuevo = () => {
    setEditando(null);
    setForm(formVacio);
    setMostrarForm(true);
    setMostrarIconos(false);
  };

  const abrirFormEditar = (cat) => {
    setEditando(cat);
    setForm({ nombre: cat.nombre, descripcion: cat.descripcion || '', icono: cat.icono || '📦' });
    setMostrarForm(true);
    setMostrarIconos(false);
  };

  const cerrarForm = () => {
    setMostrarForm(false);
    setEditando(null);
    setForm(formVacio);
    setMostrarIconos(false);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      mostrarAlerta('error', 'El nombre es obligatorio');
      return;
    }
    setGuardando(true);
    try {
      if (editando) {
        const actualizada = await actualizarCategoria(editando.id, { ...form, activo: editando.activo });
        setCategorias((prev) =>
          prev.map((c) => (c.id === editando.id ? { ...c, ...actualizada } : c))
        );
        mostrarAlerta('success', '✅ Categoría actualizada correctamente');
      } else {
        const nueva = await crearCategoria(form);
        setCategorias((prev) => [...prev, nueva]);
        mostrarAlerta('success', '✅ Categoría creada correctamente');
      }
      cerrarForm();
    } catch (err) {
      mostrarAlerta('error', err.response?.data?.mensaje || 'Error al guardar');
    } finally {
      setGuardando(false);
    }
  };

  const handleToggleEstado = async (cat) => {
    try {
      await actualizarCategoria(cat.id, {
        nombre:      cat.nombre,
        descripcion: cat.descripcion,
        icono:       cat.icono,
        activo:      !cat.activo,
      });
      setCategorias((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, activo: !c.activo } : c))
      );
      mostrarAlerta(
        'success',
        `Categoría ${!cat.activo ? '✅ activada' : '○ desactivada'} correctamente`
      );
    } catch {
      mostrarAlerta('error', 'Error al cambiar el estado');
    }
  };

  const confirmarEliminar = (cat) => setConfirmEliminar(cat);

  const handleEliminar = async () => {
    if (!confirmEliminar) return;
    try {
      await eliminarCategoria(confirmEliminar.id);
      setCategorias((prev) => prev.filter((c) => c.id !== confirmEliminar.id));
      mostrarAlerta('success', `🗑️ Categoría "${confirmEliminar.nombre}" eliminada`);
    } catch {
      mostrarAlerta('error', 'Error al eliminar la categoría');
    } finally {
      setConfirmEliminar(null);
    }
  };

  if (loading) return <Loader />;

  return (
    <div>

      {/* ── Modal confirmación eliminar ── */}
      {confirmEliminar && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={{ fontSize: '3rem', textAlign: 'center' }}>🗑️</div>
            <h3 style={s.modalTitulo}>¿Eliminar categoría?</h3>
            <p style={s.modalTexto}>
              Estás a punto de eliminar <strong>"{confirmEliminar.nombre}"</strong>.
              {contarProductos(confirmEliminar.id) > 0 && (
                <span style={{ color: '#e94560', display: 'block', marginTop: '0.5rem' }}>
                  ⚠️ Tiene {contarProductos(confirmEliminar.id)} producto(s) asociados.
                </span>
              )}
            </p>
            <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'center', marginTop: '1.5rem' }}>
              <button style={s.btnDanger} onClick={handleEliminar}>Sí, eliminar</button>
              <button style={s.btnOutline} onClick={() => setConfirmEliminar(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Encabezado ── */}
      <div style={s.header}>
        <div>
          <h2 style={s.titulo}>🏷️ Categorías</h2>
          <p style={s.subtitulo}>
            Organiza los productos para facilitar la administración e inventario
          </p>
        </div>
        <button style={s.btnPrimary} onClick={abrirFormNuevo}>
          + Nueva categoría
        </button>
      </div>

      {alerta && <Alert tipo={alerta.tipo} mensaje={alerta.mensaje} />}

      {/* ── Formulario ── */}
      {mostrarForm && (
        <div style={s.formCard}>
          <h3 style={s.formTitulo}>
            {editando ? `✏️ Editar — ${editando.nombre}` : '➕ Nueva categoría'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div style={s.formGrid}>

              {/* Nombre */}
              <div style={s.campo}>
                <label style={s.label}>Nombre *</label>
                <input
                  name="nombre" value={form.nombre} onChange={handleChange}
                  placeholder="Ej: Cuadernos" required style={s.input}
                />
              </div>

              {/* Selector de icono */}
              <div style={s.campo}>
                <label style={s.label}>Icono seleccionado</label>
                <button
                  type="button"
                  style={s.iconoSelector}
                  onClick={() => setMostrarIconos(!mostrarIconos)}
                >
                  <span style={{ fontSize: '1.6rem' }}>{form.icono}</span>
                  <span style={{ color: '#888', fontSize: '0.88rem' }}>
                    {mostrarIconos ? '▲ Cerrar' : '▼ Cambiar icono'}
                  </span>
                </button>
              </div>

              {/* Descripción */}
              <div style={{ ...s.campo, gridColumn: '1 / -1' }}>
                <label style={s.label}>Descripción</label>
                <textarea
                  name="descripcion" value={form.descripcion} onChange={handleChange}
                  placeholder="Describe brevemente esta categoría..."
                  rows={2} style={{ ...s.input, resize: 'vertical' }}
                />
              </div>
            </div>

            {/* Panel de iconos */}
            {mostrarIconos && (
              <div style={s.iconosPanel}>
                <p style={{ fontSize: '0.82rem', color: '#888', marginBottom: '0.8rem' }}>
                  Selecciona un icono:
                </p>
                <div style={s.iconosGrid}>
                  {ICONOS.map((ic) => (
                    <button
                      key={ic} type="button" title={ic}
                      onClick={() => { setForm({ ...form, icono: ic }); setMostrarIconos(false); }}
                      style={{
                        ...s.iconoBtn,
                        background: form.icono === ic ? '#e94560' : '#f5f5f5',
                        boxShadow:  form.icono === ic ? '0 0 0 2px #e94560' : 'none',
                        transform:  form.icono === ic ? 'scale(1.15)' : 'scale(1)',
                      }}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.8rem', marginTop: '1.2rem' }}>
              <button type="submit" style={s.btnPrimary} disabled={guardando}>
                {guardando ? 'Guardando...' : editando ? '💾 Actualizar' : '✅ Crear categoría'}
              </button>
              <button type="button" style={s.btnOutline} onClick={cerrarForm}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Tarjetas resumen ── */}
      <div style={s.resumenGrid}>
        {[
          { label: 'Total categorías', value: categorias.length,                                             icon: '🏷️', color: '#4f46e5' },
          { label: 'Total productos',  value: productos.length,                                              icon: '📦', color: '#059669' },
          { label: 'Con productos',    value: categorias.filter((c) => contarProductos(c.id) > 0).length,   icon: '✅', color: '#0891b2' },
          { label: 'Sin productos',    value: categorias.filter((c) => contarProductos(c.id) === 0).length, icon: '⚠️', color: '#d97706' },
        ].map((r) => (
          <div key={r.label} style={s.resumenCard}>
            <div style={{ ...s.resumenIconBox, background: r.color + '18' }}>
              <span style={{ fontSize: '1.3rem' }}>{r.icon}</span>
            </div>
            <div>
              <p style={s.resumenValor}>{r.value}</p>
              <p style={s.resumenLabel}>{r.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Tabla ── */}
      {categorias.length === 0 ? (
        <div style={s.vacio}>
          <p style={{ fontSize: '3rem' }}>🏷️</p>
          <p style={{ color: '#888', marginTop: '0.5rem' }}>No hay categorías registradas aún</p>
          <button style={{ ...s.btnPrimary, marginTop: '1rem' }} onClick={abrirFormNuevo}>
            Crear primera categoría
          </button>
        </div>
      ) : (
        <div style={s.tableCard}>
          <table style={s.table}>
            <thead>
              <tr style={s.thead}>
                <th style={s.th}>Icono</th>
                <th style={s.th}>Nombre</th>
                <th style={s.th}>Descripción</th>
                <th style={s.th}>Productos</th>
                <th style={s.th}>Estado</th>
                <th style={s.th}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {categorias.map((cat) => {
                const numProd = contarProductos(cat.id);
                return (
                  <tr key={cat.id} style={s.tr}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#fafafa'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                  >
                    {/* Icono */}
                    <td style={{ ...s.td, fontSize: '1.8rem', textAlign: 'center', width: '60px' }}>
                      {cat.icono || '📦'}
                    </td>

                    {/* Nombre */}
                    <td style={s.td}>
                      <span style={s.nombreCat}>{cat.nombre}</span>
                    </td>

                    {/* Descripción */}
                    <td style={{ ...s.td, color: '#888', fontSize: '0.85rem', maxWidth: '220px' }}>
                      {cat.descripcion || <span style={{ color: '#ccc' }}>Sin descripción</span>}
                    </td>

                    {/* Productos */}
                    <td style={s.td}>
                      <span style={{
                        ...s.badge,
                        background: numProd > 0 ? '#e8f5e9' : '#fff8e1',
                        color:      numProd > 0 ? '#2e7d32' : '#a16207',
                      }}>
                        {numProd} {numProd === 1 ? 'producto' : 'productos'}
                      </span>
                    </td>

                    {/* Estado — botón toggle */}
                    <td style={s.td}>
                      <button
                        onClick={() => handleToggleEstado(cat)}
                        title="Clic para cambiar estado"
                        style={{
                          background:   cat.activo ? '#e8f5e9' : '#fff0f0',
                          color:        cat.activo ? '#2e7d32' : '#e94560',
                          border:       'none',
                          cursor:       'pointer',
                          fontWeight:   '600',
                          padding:      '0.4rem 0.9rem',
                          borderRadius: '20px',
                          fontSize:     '0.82rem',
                        }}
                      >
                        {cat.activo ? '● Activa' : '○ Inactiva'}
                      </button>
                    </td>

                    {/* Acciones */}
                    <td style={s.td}>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          style={s.btnEditar}
                          onClick={() => abrirFormEditar(cat)}
                          title="Editar categoría"
                        >
                          ✏️ Editar
                        </button>
                        <button
                          style={s.btnEliminar}
                          onClick={() => confirmarEliminar(cat)}
                          title="Eliminar categoría"
                        >
                          🗑️ Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const s = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
  },
  modal: {
    background: 'white', borderRadius: '16px', padding: '2rem',
    width: '100%', maxWidth: '420px', textAlign: 'center',
    boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
  },
  modalTitulo: { color: '#1a1a2e', margin: '0.8rem 0 0.5rem' },
  modalTexto:  { color: '#555', fontSize: '0.95rem', lineHeight: 1.5 },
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
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
    gap: '1rem',
  },
  campo:  { display: 'flex', flexDirection: 'column', gap: '0.4rem' },
  label:  { fontSize: '0.88rem', fontWeight: '600', color: '#444' },
  input: {
    padding: '0.75rem', border: '1px solid #ddd', borderRadius: '8px',
    fontSize: '0.95rem', width: '100%', boxSizing: 'border-box', fontFamily: 'inherit',
  },
  iconoSelector: {
    display: 'flex', alignItems: 'center', gap: '0.8rem',
    padding: '0.6rem 1rem', border: '1px solid #ddd', borderRadius: '8px',
    background: 'white', cursor: 'pointer', width: '100%',
  },
  iconosPanel: {
    marginTop: '1rem', padding: '1rem', background: '#fafafa',
    borderRadius: '10px', border: '1px solid #eee',
  },
  iconosGrid: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  iconoBtn: {
    width: '40px', height: '40px', border: 'none', borderRadius: '8px',
    cursor: 'pointer', fontSize: '1.3rem', transition: 'all 0.15s',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  resumenGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: '1rem', marginBottom: '1.5rem',
  },
  resumenCard: {
    background: 'white', borderRadius: '10px', padding: '1rem',
    display: 'flex', alignItems: 'center', gap: '0.8rem',
    boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
  },
  resumenIconBox: {
    width: '44px', height: '44px', borderRadius: '10px',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  resumenValor: { fontSize: '1.4rem', fontWeight: '700', color: '#1a1a2e', margin: 0 },
  resumenLabel: { color: '#888', fontSize: '0.78rem', margin: 0 },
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
  td: { padding: '1rem', color: '#333', verticalAlign: 'middle' },
  nombreCat: { fontWeight: '600', color: '#1a1a2e' },
  badge: {
    padding: '0.3rem 0.8rem', borderRadius: '20px',
    fontSize: '0.82rem', fontWeight: '600',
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