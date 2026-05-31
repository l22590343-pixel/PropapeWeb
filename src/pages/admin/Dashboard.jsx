import { useEffect, useState } from 'react';
import { getDashboard, getVentasPorMes } from '../../services/reporteService';
import { getVentas } from '../../services/ventaService';
import { getProductos } from '../../services/productoService';
import { formatMXN } from '../../utils/formatCurrency';
import Loader from '../../components/common/Loader';

export default function DashboardAdmin() {
  const [data, setData]         = useState(null);
  const [ventas, setVentas]     = useState([]);
  const [productos, setProductos] = useState([]);

  useEffect(() => {
    getDashboard().then(setData);
    getVentas().then((v) => setVentas(v.slice(0, 5)));
    getProductos().then((p) =>
      setProductos([...p].sort((a, b) => b.stock - a.stock).slice(0, 5))
    );
  }, []);

  if (!data) return <Loader />;

  const tarjetas = [
    { label: 'Clientes activos',  value: data.total_clientes,        icon: '👥', color: '#4f46e5' },
    { label: 'Empleados',         value: data.total_empleados,       icon: '👷', color: '#0891b2' },
    { label: 'Productos activos', value: data.total_productos,       icon: '📦', color: '#059669' },
    { label: 'Bajo stock',        value: data.productos_bajo_stock,  icon: '⚠️', color: '#d97706' },
    { label: 'Ventas hoy',        value: formatMXN(data.ventas_hoy), icon: '💰', color: '#e94560' },
    { label: 'Ventas este mes',   value: formatMXN(data.ventas_mes), icon: '📈', color: '#7c3aed' },
  ];

  // Datos simulados de ventas por día (últimos 7 días)
  const diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const ventasDia  = [1800, 2500, 1400, 3200, 2300, 2700, 2000];
  const maxVenta   = Math.max(...ventasDia);

  const estadoColor = {
    completada: { bg: '#dcfce7', text: '#15803d' },
    cancelada:  { bg: '#fee2e2', text: '#b91c1c' },
    pendiente:  { bg: '#fef9c3', text: '#a16207' },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* ── Tarjetas ── */}
      <div style={s.grid6}>
        {tarjetas.map((t) => (
          <div key={t.label} style={s.card}>
            <div style={{ ...s.iconBox, background: t.color + '18' }}>
              <span style={{ fontSize: '1.4rem' }}>{t.icon}</span>
            </div>
            <div>
              <p style={s.valor}>{t.value}</p>
              <p style={s.label}>{t.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Gráficas ── */}
      <div style={s.grid2}>

        {/* Ventas por día */}
        <div style={s.panel}>
          <div style={s.panelHeader}>
            <span style={s.panelTitle}>Ventas por día</span>
            <span style={s.badge}>Esta semana</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '160px', padding: '0 0.5rem' }}>
            {ventasDia.map((v, i) => {
              const altura = Math.round((v / maxVenta) * 140);
              const esHoy  = i === 3;
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '11px', color: esHoy ? '#e94560' : '#888', fontWeight: esHoy ? '600' : '400' }}>
                    ${(v / 1000).toFixed(1)}k
                  </span>
                  <div style={{
                    width: '100%', height: `${altura}px`,
                    background: esHoy ? '#e94560' : '#e8e8f0',
                    borderRadius: '6px 6px 0 0',
                    transition: 'height 0.3s',
                  }} />
                  <span style={{ fontSize: '11px', color: '#aaa' }}>{diasSemana[i]}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top productos */}
        <div style={s.panel}>
          <div style={s.panelHeader}>
            <span style={s.panelTitle}>Top productos 🏆</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {productos.map((p, i) => {
              const colores = ['#e94560', '#4f46e5', '#059669', '#d97706', '#0891b2'];
              const pct = Math.round((p.stock / (productos[0]?.stock || 1)) * 100);
              return (
                <div key={p.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '13px', color: '#444', maxWidth: '70%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.nombre}
                    </span>
                    <span style={{ fontSize: '12px', color: '#888' }}>{p.stock} uds</span>
                  </div>
                  <div style={{ background: '#f0f0f0', borderRadius: '99px', height: '8px', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: colores[i], borderRadius: '99px', transition: 'width 0.4s' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Últimas ventas ── */}
      <div style={s.panel}>
        <div style={s.panelHeader}>
          <span style={s.panelTitle}>Últimas ventas</span>
          <span style={{ ...s.badge, cursor: 'pointer' }} onClick={() => window.location.href = '/admin/ventas'}>
            Ver todas →
          </span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={s.table}>
            <thead>
              <tr style={s.thead}>
                <th style={s.th}>#Folio</th>
                <th style={s.th}>Cliente</th>
                <th style={s.th}>Productos</th>
                <th style={s.th}>Total</th>
                <th style={s.th}>Estado</th>
                <th style={s.th}>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {ventas.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#aaa' }}>
                    No hay ventas registradas aún
                  </td>
                </tr>
              ) : (
                ventas.map((v) => {
                  const estado = v.estado || 'completada';
                  const colEst = estadoColor[estado] || estadoColor.pendiente;
                  return (
                    <tr key={v.id} style={s.tr}>
                      <td style={s.td}>
                        <span style={s.folio}>#{String(v.id).padStart(4, '0')}</span>
                      </td>
                      <td style={s.td}>{v.cliente_nombre || '—'}</td>
                      <td style={s.td}>{v.detalles?.length || '—'} artículos</td>
                      <td style={{ ...s.td, fontWeight: '600', color: '#1a1a2e' }}>
                        {formatMXN(v.total)}
                      </td>
                      <td style={s.td}>
                        <span style={{ ...s.estadoBadge, background: colEst.bg, color: colEst.text }}>
                          {estado === 'completada' ? '✓' : '✕'} {estado.charAt(0).toUpperCase() + estado.slice(1)}
                        </span>
                      </td>
                      <td style={{ ...s.td, color: '#888' }}>
                        {new Date(v.fecha).toLocaleDateString('es-MX')}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const s = {
  grid6: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '1rem',
  },
  card: {
    background: 'white', borderRadius: '12px', padding: '1.2rem',
    display: 'flex', alignItems: 'center', gap: '1rem',
    boxShadow: '0 1px 6px rgba(0,0,0,0.07)',
  },
  iconBox: {
    width: '48px', height: '48px', borderRadius: '10px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  valor: { fontSize: '1.4rem', fontWeight: '700', color: '#1a1a2e', margin: 0 },
  label: { color: '#888', fontSize: '0.8rem', margin: 0, marginTop: '2px' },
  
grid2: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '1rem',
  },
  
  panel: {
    background: 'white', borderRadius: '12px', padding: '1.5rem',
    boxShadow: '0 1px 6px rgba(0,0,0,0.07)',
  },
  panelHeader: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: '1.2rem',
  },
  panelTitle: { fontWeight: '600', color: '#1a1a2e', fontSize: '1rem' },
  badge: {
    background: '#f0f0f8', color: '#4f46e5', fontSize: '0.78rem',
    padding: '0.3rem 0.8rem', borderRadius: '20px', fontWeight: '500',
  },
  table: {
    width: '100%', borderCollapse: 'collapse',
  },
  thead: { borderBottom: '2px solid #f0f0f0' },
  th: {
    padding: '0.7rem 1rem', textAlign: 'left',
    fontSize: '0.78rem', color: '#888', textTransform: 'uppercase',
    fontWeight: '600', letterSpacing: '0.05em',
  },
  tr: { borderBottom: '1px solid #f8f8f8' },
  td: { padding: '0.9rem 1rem', color: '#444', fontSize: '0.92rem' },
  folio: {
    background: '#f0f0f8', color: '#4f46e5', padding: '0.2rem 0.6rem',
    borderRadius: '6px', fontSize: '0.82rem', fontWeight: '600',
  },
  estadoBadge: {
    padding: '0.3rem 0.8rem', borderRadius: '20px',
    fontSize: '0.82rem', fontWeight: '600',
  },
};