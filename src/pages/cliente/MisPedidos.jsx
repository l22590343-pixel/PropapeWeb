import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { getVentas } from "../../services/ventaService";
import { formatMXN } from "../../utils/formatCurrency";
import Loader from "../../components/common/Loader";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const formatFecha = (f) =>
  new Date(f).toLocaleString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const estadoStyle = {
  completada: {
    bg: "#e8f5e9",
    color: "#2e7d32",
    icono: "✓",
    label: "Completada",
  },
  cancelada: {
    bg: "#ffebee",
    color: "#c62828",
    icono: "✕",
    label: "Cancelada",
  },
  pendiente: {
    bg: "#fff8e1",
    color: "#a16207",
    icono: "⏳",
    label: "Pendiente",
  },
};

export default function MisPedidos() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [ventas, setVentas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detalle, setDetalle] = useState(null);
  const [filtro, setFiltro] = useState("");
  const cargadoRef = useRef(false);

  const totalCarrito = 0;
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  useEffect(() => {
    if (cargadoRef.current) return;
    cargadoRef.current = true;
    getVentas()
      .then((data) => {
        // Filtra solo las ventas de este cliente
        const mias = data.filter(
          (v) =>
            !v.cliente_nombre ||
            v.cliente_nombre
              ?.toLowerCase()
              .includes((user?.nombre || "").toLowerCase()),
        );
        setVentas(mias.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)));
      })
      .catch(() => setVentas([]))
      .finally(() => setLoading(false));
  }, []);

  const filtradas = ventas.filter((v) => !filtro || v.estado === filtro);

  const exportarTicket = (venta) => {
    const doc = new jsPDF({ unit: "mm", format: "a5" });
    doc.setFillColor(26, 26, 46);
    doc.rect(0, 0, 148, 20, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text("✏️  PropapeWeb — Ticket", 12, 13);
    doc.setFontSize(9);
    doc.setTextColor(80);
    doc.text(
      `Folio: #${String(venta.id).padStart(4, "0")}  |  ${formatFecha(venta.fecha)}`,
      12,
      27,
    );
    doc.text(
      `Método: ${venta.metodo_pago || "—"}  |  Estado: ${venta.estado}`,
      12,
      33,
    );
    autoTable(doc, {
      startY: 40,
      head: [["Producto", "Cant.", "Precio", "Subtotal"]],
      body: (venta.detalles || []).map((d) => [
        d.nombre,
        d.cantidad,
        formatMXN(d.precio_unitario),
        formatMXN(d.subtotal),
      ]),
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [26, 26, 46] },
    });
    const y = doc.lastAutoTable.finalY + 6;
    doc.setFontSize(11);
    doc.setTextColor(233, 69, 96);
    doc.text(`TOTAL: ${formatMXN(venta.total)}`, 12, y);
    doc.save(`ticket-${String(venta.id).padStart(4, "0")}.pdf`);
  };

  if (loading) return <Loader />;

  return (
    <div style={{ minHeight: "100vh", background: "#f8f9fa" }}>
      <style>{`@keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }`}</style>

      {/* Navbar */}
      <nav style={s.nav}>
        <Link to="/catalogo" style={s.logo}>
          ✏️ PropapeWeb
        </Link>
        <div style={s.navLinks}>
          {user && <span style={s.bienvenida}>👋 {user.nombre}</span>}
          <Link to="/catalogo" style={s.navLink}>
            🛍️ Catálogo
          </Link>
          <Link
            to="/mis-pedidos"
            style={{ ...s.navLink, color: "#e94560", fontWeight: "600" }}
          >
            📋 Mis pedidos
          </Link>
          <Link to="/carrito" style={{ ...s.carritoBtn, position: "relative" }}>
            🛒 Carrito
          </Link>
          <button onClick={handleLogout} style={s.logoutBtn}>
            Salir
          </button>
        </div>
      </nav>

      {/* Modal detalle */}
      {detalle && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "1.2rem",
              }}
            >
              <div>
                <h3 style={{ margin: 0, color: "#1a1a2e" }}>
                  🧾 Pedido #{String(detalle.id).padStart(4, "0")}
                </h3>
                <p
                  style={{
                    margin: "0.2rem 0 0",
                    color: "#888",
                    fontSize: "0.83rem",
                  }}
                >
                  {formatFecha(detalle.fecha)}
                </p>
              </div>
              <span
                style={{
                  ...estadoStyle[detalle.estado],
                  padding: "0.3rem 0.9rem",
                  borderRadius: "20px",
                  fontSize: "0.8rem",
                  fontWeight: "600",
                  background: estadoStyle[detalle.estado]?.bg,
                  color: estadoStyle[detalle.estado]?.color,
                }}
              >
                {estadoStyle[detalle.estado]?.icono}{" "}
                {estadoStyle[detalle.estado]?.label}
              </span>
            </div>

            <div
              style={{
                background: "#fafafa",
                borderRadius: "10px",
                padding: "1rem",
                marginBottom: "1rem",
                fontSize: "0.85rem",
              }}
            >
              <p style={{ margin: "0.2rem 0", color: "#555" }}>
                💳 Método: {detalle.metodo_pago || "—"}
              </p>
              {detalle.notas && (
                <p style={{ margin: "0.2rem 0", color: "#555" }}>
                  📝 Notas: {detalle.notas}
                </p>
              )}
            </div>

            <p
              style={{
                fontWeight: "600",
                color: "#1a1a2e",
                marginBottom: "0.6rem",
              }}
            >
              📦 Productos:
            </p>
            <div
              style={{
                border: "1px solid #f0f0f0",
                borderRadius: "10px",
                overflow: "hidden",
                marginBottom: "1rem",
              }}
            >
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "0.85rem",
                }}
              >
                <thead>
                  <tr style={{ background: "#fafafa" }}>
                    {["Producto", "Cant.", "Precio", "Subtotal"].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: "0.6rem 0.8rem",
                          textAlign: "left",
                          color: "#888",
                          fontWeight: "600",
                          fontSize: "0.75rem",
                          textTransform: "uppercase",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(detalle.detalles || []).map((d, i) => (
                    <tr key={i} style={{ borderTop: "1px solid #f8f8f8" }}>
                      <td style={{ padding: "0.7rem 0.8rem" }}>{d.nombre}</td>
                      <td
                        style={{
                          padding: "0.7rem 0.8rem",
                          textAlign: "center",
                        }}
                      >
                        {d.cantidad}
                      </td>
                      <td style={{ padding: "0.7rem 0.8rem" }}>
                        {formatMXN(d.precio_unitario)}
                      </td>
                      <td
                        style={{
                          padding: "0.7rem 0.8rem",
                          fontWeight: "600",
                          color: "#e94560",
                        }}
                      >
                        {formatMXN(d.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                fontWeight: "700",
                fontSize: "1.1rem",
                color: "#e94560",
                marginBottom: "1.5rem",
              }}
            >
              TOTAL: {formatMXN(detalle.total)}
            </div>

            <div
              style={{
                display: "flex",
                gap: "0.8rem",
                justifyContent: "flex-end",
              }}
            >
              <button
                style={s.btnOutline}
                onClick={() => exportarTicket(detalle)}
              >
                📄 Descargar ticket
              </button>
              <button style={s.btnGhost} onClick={() => setDetalle(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={s.contenedor}>
        {/* Encabezado */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1.5rem",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div>
            <h2 style={{ color: "#1a1a2e", margin: 0 }}>📋 Mis pedidos</h2>
            <p
              style={{
                color: "#888",
                fontSize: "0.88rem",
                margin: "0.3rem 0 0",
              }}
            >
              {ventas.length} pedido{ventas.length !== 1 ? "s" : ""} registrado
              {ventas.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Link to="/catalogo" style={s.btnPrimary}>
            🛍️ Seguir comprando
          </Link>
        </div>

        {/* KPIs */}
        {ventas.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            {[
              {
                icon: "🧾",
                label: "Total pedidos",
                value: ventas.length,
                color: "#4f46e5",
              },
              {
                icon: "✅",
                label: "Completados",
                value: ventas.filter((v) => v.estado === "completada").length,
                color: "#059669",
              },
              {
                icon: "💰",
                label: "Total gastado",
                value: formatMXN(
                  ventas
                    .filter((v) => v.estado === "completada")
                    .reduce((a, v) => a + Number(v.total), 0),
                ),
                color: "#e94560",
              },
              {
                icon: "🛒",
                label: "Último pedido",
                value: ventas[0]
                  ? formatFecha(ventas[0].fecha).split(",")[0]
                  : "—",
                color: "#d97706",
              },
            ].map((k) => (
              <div
                key={k.label}
                style={{
                  background: "white",
                  borderRadius: "12px",
                  padding: "1.1rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.8rem",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
                }}
              >
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: k.color + "18",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.2rem",
                  }}
                >
                  {k.icon}
                </div>
                <div>
                  <p
                    style={{
                      margin: 0,
                      fontWeight: "700",
                      color: "#1a1a2e",
                      fontSize: "1rem",
                    }}
                  >
                    {k.value}
                  </p>
                  <p style={{ margin: 0, color: "#888", fontSize: "0.75rem" }}>
                    {k.label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Filtros de estado */}
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            marginBottom: "1.2rem",
            flexWrap: "wrap",
          }}
        >
          {[
            { v: "", l: "Todos" },
            { v: "completada", l: "✓ Completados" },
            { v: "pendiente", l: "⏳ Pendientes" },
            { v: "cancelada", l: "✕ Cancelados" },
          ].map((f) => (
            <button
              key={f.v}
              onClick={() => setFiltro(f.v)}
              style={{
                padding: "0.4rem 0.9rem",
                borderRadius: "20px",
                border: "1px solid",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "0.83rem",
                background: filtro === f.v ? "#e94560" : "white",
                color: filtro === f.v ? "white" : "#555",
                borderColor: filtro === f.v ? "#e94560" : "#ddd",
              }}
            >
              {f.l}
            </button>
          ))}
        </div>

        {ventas.length === 0 ? (
          <div style={s.vacio}>
            <p style={{ fontSize: "4rem", margin: 0 }}>📋</p>
            <h3 style={{ color: "#1a1a2e", margin: "1rem 0 0.5rem" }}>
              Aún no tienes pedidos
            </h3>
            <p style={{ color: "#888", marginBottom: "1.5rem" }}>
              ¡Realiza tu primera compra!
            </p>
            <Link to="/catalogo" style={s.btnPrimary}>
              🛍️ Ir al catálogo
            </Link>
          </div>
        ) : filtradas.length === 0 ? (
          <div style={s.vacio}>
            <p style={{ fontSize: "3rem", margin: 0 }}>🔍</p>
            <p style={{ color: "#888", margin: "1rem 0" }}>
              No hay pedidos con ese estado
            </p>
            <button style={s.btnGhost} onClick={() => setFiltro("")}>
              Ver todos
            </button>
          </div>
        ) : (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            {filtradas.map((v) => {
              const est = estadoStyle[v.estado] || estadoStyle.pendiente;
              return (
                <div
                  key={v.id}
                  style={{ ...s.pedidoCard, animation: "fadeIn 0.3s ease" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      flexWrap: "wrap",
                      gap: "0.8rem",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: "1rem",
                        alignItems: "flex-start",
                      }}
                    >
                      <div
                        style={{
                          width: "44px",
                          height: "44px",
                          borderRadius: "10px",
                          background: est.bg,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "1.2rem",
                          flexShrink: 0,
                        }}
                      >
                        {est.icono}
                      </div>
                      <div>
                        <p
                          style={{
                            margin: 0,
                            fontWeight: "700",
                            color: "#1a1a2e",
                            fontSize: "0.95rem",
                          }}
                        >
                          Pedido #{String(v.id).padStart(4, "0")}
                        </p>
                        <p
                          style={{
                            margin: "2px 0 0",
                            color: "#888",
                            fontSize: "0.82rem",
                          }}
                        >
                          {formatFecha(v.fecha)}
                        </p>
                        <p
                          style={{
                            margin: "4px 0 0",
                            color: "#555",
                            fontSize: "0.82rem",
                          }}
                        >
                          {(v.detalles || []).length > 0
                            ? `${(v.detalles || []).length} artículo${(v.detalles || []).length !== 1 ? "s" : ""}: ${(
                                v.detalles || []
                              )
                                .slice(0, 2)
                                .map((d) => d.nombre)
                                .join(
                                  ", ",
                                )}${(v.detalles || []).length > 2 ? "…" : ""}`
                            : "Sin detalle disponible"}
                        </p>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-end",
                        gap: "0.5rem",
                      }}
                    >
                      <span
                        style={{
                          background: est.bg,
                          color: est.color,
                          padding: "0.25rem 0.8rem",
                          borderRadius: "20px",
                          fontSize: "0.78rem",
                          fontWeight: "600",
                        }}
                      >
                        {est.icono} {est.label}
                      </span>
                      <span
                        style={{
                          fontWeight: "700",
                          color: "#e94560",
                          fontSize: "1.1rem",
                        }}
                      >
                        {formatMXN(v.total)}
                      </span>
                      <span style={{ color: "#aaa", fontSize: "0.78rem" }}>
                        {v.metodo_pago || "—"}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "0.6rem",
                      marginTop: "1rem",
                      paddingTop: "1rem",
                      borderTop: "1px solid #f0f0f0",
                    }}
                  >
                    <button style={s.btnVer} onClick={() => setDetalle(v)}>
                      👁️ Ver detalle
                    </button>
                    <button
                      style={s.btnOutline}
                      onClick={() => exportarTicket(v)}
                    >
                      📄 Ticket PDF
                    </button>
                    {v.estado === "completada" && (
                      <Link
                        to="/catalogo"
                        style={{
                          ...s.btnGhost,
                          textDecoration: "none",
                          fontSize: "0.82rem",
                        }}
                      >
                        🔄 Repetir compra
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <footer style={s.footer}>
        <p>✏️ PropapeWeb — {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}

const s = {
  nav: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "1rem 2rem",
    background: "#1a1a2e",
    position: "sticky",
    top: 0,
    zIndex: 100,
    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
  },
  logo: {
    color: "#e94560",
    fontWeight: "700",
    fontSize: "1.3rem",
    textDecoration: "none",
  },
  navLinks: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    flexWrap: "wrap",
  },
  bienvenida: { color: "#aaa", fontSize: "0.88rem" },
  navLink: { color: "#ccc", textDecoration: "none", fontSize: "0.9rem" },
  carritoBtn: {
    background: "#e94560",
    color: "white",
    padding: "0.45rem 1rem",
    borderRadius: "8px",
    textDecoration: "none",
    fontWeight: "600",
    fontSize: "0.9rem",
  },
  logoutBtn: {
    background: "transparent",
    border: "1px solid rgba(255,255,255,0.2)",
    color: "#aaa",
    padding: "0.4rem 0.8rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "0.88rem",
  },
  contenedor: {
    maxWidth: "900px",
    margin: "0 auto",
    padding: "1.5rem 1.5rem 3rem",
  },
  vacio: {
    textAlign: "center",
    background: "white",
    borderRadius: "16px",
    padding: "4rem",
    boxShadow: "0 2px 10px rgba(0,0,0,0.07)",
  },
  pedidoCard: {
    background: "white",
    borderRadius: "14px",
    padding: "1.3rem",
    boxShadow: "0 2px 10px rgba(0,0,0,0.07)",
  },
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
    padding: "1rem",
  },
  modal: {
    background: "white",
    borderRadius: "16px",
    padding: "2rem",
    width: "100%",
    maxWidth: "560px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
    maxHeight: "90vh",
    overflowY: "auto",
  },
  btnPrimary: {
    background: "#e94560",
    color: "white",
    border: "none",
    padding: "0.65rem 1.2rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.9rem",
    textDecoration: "none",
    display: "inline-block",
  },
  btnOutline: {
    background: "transparent",
    border: "1px solid #e94560",
    color: "#e94560",
    padding: "0.5rem 0.9rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.82rem",
  },
  btnGhost: {
    background: "#f5f5f5",
    color: "#666",
    border: "none",
    padding: "0.5rem 0.9rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "500",
    fontSize: "0.82rem",
  },
  btnVer: {
    background: "#f0f0f8",
    color: "#4f46e5",
    border: "none",
    padding: "0.5rem 0.9rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.82rem",
  },
  footer: {
    textAlign: "center",
    padding: "1.5rem",
    color: "#aaa",
    fontSize: "0.82rem",
    borderTop: "1px solid #eee",
    background: "white",
  },
};
