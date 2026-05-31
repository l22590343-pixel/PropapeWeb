import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../hooks/useAuth";
import { getVentas } from "../../services/ventaService";
import { getProductos } from "../../services/productoService";
import { formatMXN } from "../../utils/formatCurrency";
import Loader from "../../components/common/Loader";

const hoy = () => new Date().toISOString().split("T")[0];
const formatFecha = (f) =>
  new Date(f).toLocaleString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const estadoStyle = {
  completada: { bg: "#e8f5e9", color: "#2e7d32", icono: "✓" },
  cancelada: { bg: "#ffebee", color: "#c62828", icono: "✕" },
  pendiente: { bg: "#fff8e1", color: "#a16207", icono: "⏳" },
};

export default function DashboardEmpleado() {
  const { user } = useAuth();
  const [ventas, setVentas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const cargadoRef = useRef(false);

  useEffect(() => {
    if (cargadoRef.current) return;
    cargadoRef.current = true;
    Promise.allSettled([
      getVentas().catch(() => []),
      getProductos().catch(() => []),
    ])
      .then(([vts, prods]) => {
        const misVentas = (vts.value || []).filter((v) =>
          (v.empleado_nombre || "")
            .toLowerCase()
            .includes((user?.nombre || "").toLowerCase()),
        );
        setVentas(misVentas);
        setProductos(prods.value || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const misVentasHoy = ventas.filter(
    (v) => v.estado === "completada" && v.fecha?.split("T")[0] === hoy(),
  );
  const totalHoy = misVentasHoy.reduce((a, v) => a + Number(v.total), 0);
  const totalHistorico = ventas
    .filter((v) => v.estado === "completada")
    .reduce((a, v) => a + Number(v.total), 0);
  const bajoStock = productos.filter(
    (p) => p.activo && p.stock <= (p.stock_min || 5),
  );

  if (loading) return <Loader />;

  return (
    <div>
      <style>{`@keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }`}</style>

      {/* Saludo */}
      <div style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ color: "#1a1a2e", margin: 0 }}>👋 Hola, {user?.nombre}</h2>
        <p style={{ color: "#888", fontSize: "0.9rem", marginTop: "0.3rem" }}>
          {new Date().toLocaleDateString("es-MX", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
      </div>

      {/* KPIs */}
      <div style={s.kpiGrid}>
        <div style={s.kpiGrande}>
          <div
            style={{
              ...s.kpiIcon,
              background: "rgba(255,255,255,0.15)",
              width: "56px",
              height: "56px",
            }}
          >
            <span style={{ fontSize: "1.6rem" }}>💰</span>
          </div>
          <div>
            <p style={{ ...s.kpiValor, fontSize: "1.9rem", color: "white" }}>
              {totalHoy > 0 ? formatMXN(totalHoy) : "Sin ventas hoy"}
            </p>
            <p style={{ ...s.kpiLabel, color: "rgba(255,255,255,0.7)" }}>
              Mis ventas hoy
            </p>
            <p style={{ ...s.kpiSub, color: "rgba(255,255,255,0.45)" }}>
              {misVentasHoy.length} transacción
              {misVentasHoy.length !== 1 ? "es" : ""}
            </p>
          </div>
        </div>
        {[
          {
            icon: "📈",
            label: "Total histórico",
            value: formatMXN(totalHistorico),
            sub: `${ventas.filter((v) => v.estado === "completada").length} completadas`,
            color: "#4f46e5",
          },
          {
            icon: "🧾",
            label: "Total ventas",
            value: ventas.length,
            sub: "Todas mis ventas",
            color: "#059669",
          },
          {
            icon: "⚠️",
            label: "Bajo stock",
            value: bajoStock.length,
            sub: "Requieren atención",
            color: "#d97706",
          },
        ].map((t) => (
          <div key={t.label} style={s.kpiSmall}>
            <div style={{ ...s.kpiIcon, background: t.color + "18" }}>
              <span style={{ fontSize: "1.2rem" }}>{t.icon}</span>
            </div>
            <div>
              <p style={s.kpiValor}>{t.value}</p>
              <p style={s.kpiLabel}>{t.label}</p>
              <p style={s.kpiSub}>{t.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.5rem",
        }}
      >
        {/* Mis ventas recientes */}
        <div style={s.panel}>
          <p style={s.panelTitulo}>🧾 Mis ventas recientes</p>
          {ventas.length === 0 ? (
            <div
              style={{ textAlign: "center", padding: "1.5rem", color: "#aaa" }}
            >
              <p style={{ fontSize: "2rem", margin: 0 }}>🧾</p>
              <p style={{ fontSize: "0.88rem", margin: "0.5rem 0 0" }}>
                No tienes ventas registradas aún
              </p>
            </div>
          ) : (
            ventas.slice(0, 5).map((v) => {
              const est = estadoStyle[v.estado] || estadoStyle.pendiente;
              return (
                <div key={v.id} style={s.ventaItem}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.7rem",
                    }}
                  >
                    <div
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "8px",
                        background: est.bg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "1rem",
                        flexShrink: 0,
                      }}
                    >
                      {est.icono}
                    </div>
                    <div>
                      <p
                        style={{
                          margin: 0,
                          fontWeight: "600",
                          color: "#1a1a2e",
                          fontSize: "0.88rem",
                        }}
                      >
                        #{String(v.id).padStart(4, "0")} —{" "}
                        {v.cliente_nombre || "Público"}
                      </p>
                      <p
                        style={{
                          margin: 0,
                          color: "#aaa",
                          fontSize: "0.75rem",
                        }}
                      >
                        {formatFecha(v.fecha)}
                      </p>
                    </div>
                  </div>
                  <span
                    style={{
                      fontWeight: "700",
                      color: "#e94560",
                      fontSize: "0.92rem",
                    }}
                  >
                    {formatMXN(v.total)}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Productos con bajo stock */}
        <div style={s.panel}>
          <p style={s.panelTitulo}>⚠️ Productos con bajo stock</p>
          {bajoStock.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "1.5rem",
                color: "#059669",
              }}
            >
              <p style={{ fontSize: "2rem", margin: 0 }}>✅</p>
              <p style={{ fontSize: "0.88rem", margin: "0.5rem 0 0" }}>
                Todo el inventario está bien
              </p>
            </div>
          ) : (
            bajoStock.slice(0, 6).map((p) => (
              <div key={p.id} style={s.stockItem}>
                <div>
                  <p
                    style={{
                      margin: 0,
                      fontWeight: "600",
                      color: "#1a1a2e",
                      fontSize: "0.88rem",
                    }}
                  >
                    {p.nombre}
                  </p>
                  <p style={{ margin: 0, color: "#aaa", fontSize: "0.75rem" }}>
                    {p.categoria_nombre || "—"}
                  </p>
                </div>
                <span
                  style={{
                    background: p.stock === 0 ? "#ffebee" : "#fff8e1",
                    color: p.stock === 0 ? "#c62828" : "#a16207",
                    padding: "2px 10px",
                    borderRadius: "10px",
                    fontSize: "0.78rem",
                    fontWeight: "700",
                  }}
                >
                  {p.stock === 0 ? "Sin stock" : `${p.stock} uds`}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Accesos rápidos */}
      <div style={{ marginTop: "1.5rem" }}>
        <p style={s.panelTitulo}>⚡ Accesos rápidos</p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))",
            gap: "1rem",
          }}
        >
          {[
            {
              icon: "➕",
              label: "Nueva venta",
              desc: "Registrar venta",
              href: "/empleado/ventas",
              color: "#e94560",
            },
            {
              icon: "📦",
              label: "Ver productos",
              desc: "Consultar catálogo",
              href: "/empleado/productos",
              color: "#4f46e5",
            },
            {
              icon: "📋",
              label: "Mis ventas",
              desc: "Historial propio",
              href: "/empleado/ventas",
              color: "#059669",
            },
            {
              icon: "👤",
              label: "Mi perfil",
              desc: "Ver mis datos",
              href: "/perfil",
              color: "#d97706",
            },
          ].map((a) => (
            <a
              key={a.label}
              href={a.href}
              style={{ ...s.accesoCard, textDecoration: "none" }}
            >
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "10px",
                  background: a.color + "18",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.4rem",
                  marginBottom: "0.6rem",
                }}
              >
                {a.icon}
              </div>
              <p
                style={{
                  margin: 0,
                  fontWeight: "700",
                  color: "#1a1a2e",
                  fontSize: "0.9rem",
                }}
              >
                {a.label}
              </p>
              <p style={{ margin: 0, color: "#aaa", fontSize: "0.78rem" }}>
                {a.desc}
              </p>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

const s = {
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))",
    gap: "1rem",
    marginBottom: "1.5rem",
  },
  kpiGrande: {
    background: "linear-gradient(135deg,#1a1a2e,#16213e)",
    borderRadius: "14px",
    padding: "1.4rem",
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    boxShadow: "0 4px 16px rgba(26,26,46,0.2)",
    gridColumn: "span 2",
  },
  kpiSmall: {
    background: "white",
    borderRadius: "12px",
    padding: "1.1rem",
    display: "flex",
    alignItems: "center",
    gap: "0.9rem",
    boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
  },
  kpiIcon: {
    width: "44px",
    height: "44px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  kpiValor: {
    fontSize: "1.2rem",
    fontWeight: "700",
    color: "#1a1a2e",
    margin: 0,
  },
  kpiLabel: { color: "#666", fontSize: "0.82rem", margin: "2px 0 0" },
  kpiSub: { color: "#aaa", fontSize: "0.75rem", margin: 0 },
  panel: {
    background: "white",
    borderRadius: "12px",
    padding: "1.4rem",
    boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
  },
  panelTitulo: {
    fontWeight: "700",
    color: "#1a1a2e",
    margin: "0 0 1rem",
    fontSize: "0.95rem",
  },
  ventaItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0.7rem 0",
    borderBottom: "1px solid #f8f8f8",
  },
  stockItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0.7rem 0",
    borderBottom: "1px solid #f8f8f8",
  },
  accesoCard: {
    background: "white",
    borderRadius: "12px",
    padding: "1.2rem",
    boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
    cursor: "pointer",
    transition: "transform 0.15s",
  },
};
