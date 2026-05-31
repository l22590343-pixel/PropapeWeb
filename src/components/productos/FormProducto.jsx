import { useState, useEffect } from 'react';
import { crearProducto, actualizarProducto } from '../../services/productoService';
import { getCategorias } from '../../services/categoriaService';
import Input from '../ui/Input';
import Button from '../ui/Button';

export default function FormProducto({ producto, onGuardado, onCancelar }) {
  const [form, setForm] = useState({
    nombre: '', descripcion: '', precio: '', stock: '', stock_min: 5, categoria_id: '',
    ...producto,
  });
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getCategorias().then(setCategorias);
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const resultado = producto
        ? await actualizarProducto(producto.id, form)
        : await crearProducto(form);
      onGuardado(resultado);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.card}>
      <h3 style={{ marginBottom: '1.5rem' }}>{producto ? 'Editar producto' : 'Nuevo producto'}</h3>
      <form onSubmit={handleSubmit}>
        <div style={s.grid}>
          <Input label="Nombre" name="nombre" value={form.nombre} onChange={handleChange} required />
          <Input label="Precio (MXN)" name="precio" type="number" value={form.precio} onChange={handleChange} required />
          <Input label="Stock" name="stock" type="number" value={form.stock} onChange={handleChange} required />
          <Input label="Stock mínimo" name="stock_min" type="number" value={form.stock_min} onChange={handleChange} />
        </div>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '500' }}>Categoría</label>
          <select name="categoria_id" value={form.categoria_id} onChange={handleChange} style={s.select}>
            <option value="">Sin categoría</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre}</option>
            ))}
          </select>
        </div>
        <Input label="Descripción" name="descripcion" value={form.descripcion} onChange={handleChange} />
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
          <Button type="submit" disabled={loading}>{loading ? 'Guardando...' : 'Guardar'}</Button>
          <Button variant="outline" onClick={onCancelar}>Cancelar</Button>
        </div>
      </form>
    </div>
  );
}

const s = {
  card: { background: 'white', padding: '1.5rem', borderRadius: '12px', marginBottom: '2rem', boxShadow: '0 2px 8px rgba(0,0,0,0.07)' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0 1rem' },
  select: { width: '100%', padding: '0.75rem', border: '1px solid #ddd', borderRadius: '8px', fontSize: '1rem' },
};