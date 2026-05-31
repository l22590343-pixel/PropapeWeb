import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { getProductoById } from "../../services/productoService";
import { useCarrito } from "../../hooks/useCarrito";
import { useAuth } from "../../hooks/useAuth";
import { formatMXN } from "../../utils/formatCurrency";
import Loader from "../../components/common/Loader";

export default function DetalleProducto() {
  const { id } = useParams();
  const { agregar, items } = useCarrito();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [producto, setProducto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);

  useEffect(() => {
    setLoading(true);
    getProductoById(id)
      .then(setProducto)
      .catch(() => setProducto(null))
      .finally(() => setLoading(false));
  }, [id]);

  const enCarrito = items.find((i) => i.id === Number(id));
  const totalCarrito = items.reduce((a, i) => a + i.cantidad, 0);

  const handleAgregar = () => {
    for (let i = 0; i < cantidad; i++) agregar(producto);
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1500);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (loading) return <Loader />;

  if (!producto)
    return (
      <div style={{ textAlign: "center", padding: "4rem" }}>
        <p style={{ fontSize: "3rem" }}>😕</p>
        <h2>Producto no encontrado</h2>
        <Link to="/catalogo" style={{ color: "#e94560" }}>
          ← Volver al catálogo
        </Link>
      </div>
    );

  const stockOk = producto.stock > 0;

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
          <Link to="/mis-pedidos" style={s.navLink}>
            📋 Mis pedidos
          </Link>
          <Link to="/carrito" style={{ ...s.carritoBtn, position: "relative" }}>
            🛒 Carrito
            {totalCarrito > 0 && <span style={s.badge}>{totalCarrito}</span>}
          </Link>
          <button onClick={handleLogout} style={s.logoutBtn}>
            Salir
          </button>
        </div>
      </nav>

      <div style={s.contenedor}>
        {/* Breadcrumb */}
        <div style={s.breadcrumb}>
          <Link to="/catalogo" style={s.bcLink}>
            Catálogo
          </Link>
          <span style={{ color: "#ccc" }}> / </span>
          <span style={{ color: "#555" }}>{producto.nombre}</span>
        </div>

        {/* Detalle */}
        <div style={{ ...s.card, animation: "fadeIn 0.3s ease" }}>
          {/* Imagen */}
          <div style={s.imgBox}>
            {producto.imagen_url ? (
              <img
                src={producto.imagen_url}
                alt={producto.nombre}
                style={{
                  maxWidth: "100%",
                  maxHeight: "100%",
                  objectFit: "contain",
                }}
              />
            ) : (
              <span style={{ fontSize: "6rem" }}>📦</span>
            )}
            {!stockOk && <div style={s.sinStock}>Sin stock</div>}
          </div>

          {/* Info */}
          <div style={s.infoBox}>
            <span style={s.categoria}>
              {producto.categoria_nombre || "General"}
            </span>
            <h1 style={s.nombre}>{producto.nombre}</h1>
            {producto.descripcion && (
              <p style={s.descripcion}>{producto.descripcion}</p>
            )}

            <p style={s.precio}>{formatMXN(producto.precio)}</p>

            {/* Stock */}
            <div style={s.stockInfo}>
              <span
                style={{
                  color: stockOk ? "#059669" : "#e94560",
                  fontWeight: "600",
                  fontSize: "0.9rem",
                }}
              >
                {stockOk
                  ? `✅ En stock (${producto.stock} disponibles)`
                  : "❌ Sin stock"}
              </span>
            </div>

            {/* Cantidad */}
            {stockOk && (
              <div style={s.cantidadWrap}>
                <label style={s.cantidadLabel}>Cantidad:</label>
                <div style={s.cantidadControl}>
                  <button
                    style={s.btnCant}
                    onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                  >
                    −
                  </button>
                  <span style={s.cantidadNum}>{cantidad}</span>
                  <button
                    style={s.btnCant}
                    onClick={() =>
                      setCantidad((c) => Math.min(producto.stock, c + 1))
                    }
                  >
                    +
                  </button>
                </div>
                <span style={{ color: "#888", fontSize: "0.82rem" }}>
                  = {formatMXN(producto.precio * cantidad)}
                </span>
              </div>
            )}

            {/* Botones */}
            <div
              style={{
                display: "flex",
                gap: "0.8rem",
                marginTop: "1.5rem",
                flexWrap: "wrap",
              }}
            >
              <button
                onClick={handleAgregar}
                disabled={!stockOk || agregado}
                style={{
                  ...s.btnPrimary,
                  background: agregado ? "#059669" : "#e94560",
                  opacity: !stockOk ? 0.5 : 1,
                  cursor: !stockOk ? "not-allowed" : "pointer",
                }}
              >
                {agregado ? "✓ Agregado al carrito" : "🛒 Agregar al carrito"}
              </button>
              <Link to="/carrito" style={s.btnOutline}>
                Ver carrito {enCarrito && `(${enCarrito.cantidad})`}
              </Link>
            </div>

            {/* Info adicional */}
            <div style={s.infoAdicional}>
              {[
                {
                  icon: "🚚",
                  label: "Envío disponible",
                  desc: "Entrega en 24-48 hrs",
                },
                { icon: "💳", label: "Pago seguro", desc: "Múltiples métodos" },
                {
                  icon: "↩️",
                  label: "Devoluciones",
                  desc: "30 días de garantía",
                },
              ].map((r) => (
                <div key={r.label} style={s.infoItem}>
                  <span style={{ fontSize: "1.3rem" }}>{r.icon}</span>
                  <div>
                    <p
                      style={{
                        margin: 0,
                        fontWeight: "600",
                        fontSize: "0.85rem",
                        color: "#333",
                      }}
                    >
                      {r.label}
                    </p>
                    <p
                      style={{ margin: 0, fontSize: "0.78rem", color: "#888" }}
                    >
                      {r.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginTop: "1.5rem" }}>
          <Link
            to="/catalogo"
            style={{
              color: "#e94560",
              fontSize: "0.9rem",
              textDecoration: "none",
              fontWeight: "600",
            }}
          >
            ← Seguir comprando
          </Link>
        </div>
      </div>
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
  badge: {
    position: "absolute",
    top: "-8px",
    right: "-8px",
    background: "white",
    color: "#e94560",
    borderRadius: "50%",
    width: "20px",
    height: "20px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "0.72rem",
    fontWeight: "700",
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
  contenedor: { maxWidth: "1000px", margin: "0 auto", padding: "1.5rem" },
  breadcrumb: { marginBottom: "1rem", fontSize: "0.88rem" },
  bcLink: { color: "#e94560", textDecoration: "none" },
  card: {
    background: "white",
    borderRadius: "16px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    overflow: "hidden",
  },
  imgBox: {
    background: "#f8f8fa",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "320px",
    position: "relative",
    padding: "2rem",
  },
  sinStock: {
    position: "absolute",
    top: "1rem",
    left: "1rem",
    background: "#e94560",
    color: "white",
    padding: "4px 10px",
    borderRadius: "6px",
    fontSize: "0.78rem",
    fontWeight: "700",
  },
  infoBox: { padding: "2rem" },
  categoria: {
    fontSize: "0.75rem",
    color: "#aaa",
    textTransform: "uppercase",
    fontWeight: "600",
  },
  nombre: {
    color: "#1a1a2e",
    fontSize: "1.5rem",
    margin: "0.4rem 0",
    lineHeight: 1.3,
  },
  descripcion: {
    color: "#666",
    fontSize: "0.9rem",
    lineHeight: 1.6,
    margin: "0.8rem 0",
  },
  precio: {
    color: "#e94560",
    fontSize: "2rem",
    fontWeight: "700",
    margin: "1rem 0",
  },
  stockInfo: { marginBottom: "1rem" },
  cantidadWrap: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    flexWrap: "wrap",
  },
  cantidadLabel: { fontSize: "0.9rem", fontWeight: "600", color: "#555" },
  cantidadControl: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    background: "#f8f8fa",
    borderRadius: "8px",
    padding: "4px",
  },
  btnCant: {
    width: "32px",
    height: "32px",
    border: "none",
    background: "white",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "1.1rem",
    boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
  },
  cantidadNum: {
    minWidth: "32px",
    textAlign: "center",
    fontWeight: "700",
    fontSize: "1rem",
  },
  btnPrimary: {
    background: "#e94560",
    color: "white",
    border: "none",
    padding: "0.85rem 1.6rem",
    borderRadius: "10px",
    fontWeight: "600",
    fontSize: "1rem",
    transition: "background 0.2s",
  },
  btnOutline: {
    background: "transparent",
    border: "2px solid #e94560",
    color: "#e94560",
    padding: "0.82rem 1.4rem",
    borderRadius: "10px",
    fontWeight: "600",
    fontSize: "0.95rem",
    textDecoration: "none",
    display: "flex",
    alignItems: "center",
  },
  infoAdicional: {
    display: "flex",
    flexDirection: "column",
    gap: "0.8rem",
    marginTop: "1.5rem",
    paddingTop: "1.5rem",
    borderTop: "1px solid #f0f0f0",
  },
  infoItem: { display: "flex", alignItems: "center", gap: "0.8rem" },
};
