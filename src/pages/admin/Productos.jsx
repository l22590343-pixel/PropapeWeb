import { useState } from 'react';
import { useProductos } from '../../hooks/useProductos';
import { eliminarProducto } from '../../services/productoService';
import { formatMXN } from '../../utils/formatCurrency';
import Button from '../../components/ui/Button';
import Loader from '../../components/common/Loader';
import FormProducto from '../../components/productos/FormProducto';

export default function ProductosAdmin() {
  const { productos, loading, setProductos } = useProductos();
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState(null);

  const handleEliminar = async (id) => {
    if (!confirm('¿Eliminar este producto?')) return;
    await eliminarProducto(id);
    setProductos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleGuardado = (producto) => {
    setProductos((prev) =>
      editando
        ? prev.map((p) => (p.id === producto.id ? producto : p))
        : [...prev, producto]
    );
    setMostrarForm(false);
    setEditando(null);
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <h2 style={{ color: '#1a1a2e' }}>📦 Productos</h2>
        <Button onClick={() => { setMostrarForm(true); setEditando(null); }}>
          + Nuevo producto
        </Button>
      </div>

      {mostrarForm && (
        <FormProducto
          producto={editando}
          onGuardado={handleGuardado}
          onCancelar={() => { setMostrarForm(false); setEditando(null); }}
        />
      )}

      <div style={{ overflowX: 'auto' }}>
        <table style={s.table}>
          <thead>
            <tr style={s.thead}>
              <th style={s.th}>Nombre</th>
              <th style={s.th}>Categoría</th>
              <th style={s.th}>Precio</th>
              <th style={s.th}>Stock</th>
              <th style={s.th}>Estado</th>
              <th style={s.th}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((p) => (
              <tr key={p.id} style={s.tr}>
                <td style={s.td}>{p.nombre}</td>
                <td style={s.td}>{p.categoria_nombre || '—'}</td>
                <td style={s.td}>{formatMXN(p.precio)}</td>
                <td style={s.td}>{p.stock}</td>
                <td style={s.td}>
                  <span style={{ ...s.badge, background: p.stock === 0 ? '#ffebee' : p.stock <= p.stock_min ? '#fff8e1' : '#e8f5e9', color: p.stock === 0 ? '#c62828' : p.stock <= p.stock_min ? '#e65100' : '#2e7d32' }}>
                    {p.stock === 0 ? 'Sin stock' : p.stock <= p.stock_min ? 'Bajo stock' : 'Disponible'}
                  </span>
                </td>
                <td style={s.td}>
                  <Button variant="outline" style={{ marginRight: '0.5rem' }} onClick={() => { setEditando(p); setMostrarForm(true); }}>
                    Editar
                  </Button>
                  <Button variant="danger" onClick={() => handleEliminar(p.id)}>
                    Eliminar
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const s = {
  table: { width: '100%', borderCollapse: 'collapse', background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.07)' },
  thead: { background: '#1a1a2e', color: 'white' },
  th: { padding: '1rem', textAlign: 'left', fontWeight: '600' },
  tr: { borderBottom: '1px solid #f0f0f0' },
  td: { padding: '0.9rem 1rem', color: '#444' },
  badge: { padding: '0.3rem 0.7rem', borderRadius: '20px', fontSize: '0.82rem', fontWeight: '600' },
};