import { Link, useNavigate } from "react-router-dom";
import { useCarrito } from "../../hooks/useCarrito";
import { useAuth } from "../../hooks/useAuth";
import { formatMXN } from "../../utils/formatCurrency";

export default function Carrito() {
  const { items, quitar, cambiarCantidad, vaciar, total } = useCarrito();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const totalCarrito = items.reduce((a, i) => a + i.cantidad, 0);
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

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
        <h2 style={s.titulo}>🛒 Mi carrito</h2>

        {items.length === 0 ? (
          <div style={s.vacio}>
            <p style={{ fontSize: "4rem", margin: 0 }}>🛒</p>
            <h3 style={{ color: "#1a1a2e", margin: "1rem 0 0.5rem" }}>
              Tu carrito está vacío
            </h3>
            <p style={{ color: "#888", marginBottom: "1.5rem" }}>
              Agrega productos desde el catálogo
            </p>
            <Link to="/catalogo" style={s.btnPrimary}>
              🛍️ Ir al catálogo
            </Link>
          </div>
        ) : (
          <div style={s.layout}>
            {/* Lista de productos */}
            <div style={{ flex: 1 }}>
              {items.map((item) => (
                <div
                  key={item.id}
                  style={{ ...s.itemCard, animation: "fadeIn 0.3s ease" }}
                >
                  <div style={s.itemImg}>
                    {item.imagen_url ? (
                      <img
                        src={item.imagen_url}
                        alt={item.nombre}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <span style={{ fontSize: "2rem" }}>📦</span>
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <Link
                      to={`/producto/${item.id}`}
                      style={{ textDecoration: "none" }}
                    >
                      <h3 style={s.itemNombre}>{item.nombre}</h3>
                    </Link>
                    <p style={s.itemCat}>
                      {item.categoria_nombre || "General"}
                    </p>
                    <p style={s.itemPrecioUnit}>
                      {formatMXN(item.precio)} por unidad
                    </p>
                  </div>
                  <div style={s.itemControles}>
                    <div style={s.cantControl}>
                      <button
                        style={s.btnCant}
                        onClick={() =>
                          cambiarCantidad(item.id, item.cantidad - 1)
                        }
                      >
                        −
                      </button>
                      <span style={s.cantNum}>{item.cantidad}</span>
                      <button
                        style={s.btnCant}
                        onClick={() =>
                          cambiarCantidad(item.id, item.cantidad + 1)
                        }
                      >
                        +
                      </button>
                    </div>
                    <p style={s.itemSubtotal}>
                      {formatMXN(item.precio * item.cantidad)}
                    </p>
                    <button
                      onClick={() => quitar(item.id)}
                      style={s.btnEliminar}
                      title="Quitar"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}

              <button onClick={vaciar} style={s.btnVaciar}>
                🗑️ Vaciar carrito
              </button>
            </div>

            {/* Resumen */}
            <div style={s.resumen}>
              <h3 style={s.resumenTitulo}>📋 Resumen del pedido</h3>

              {items.map((item) => (
                <div key={item.id} style={s.resumenItem}>
                  <span style={{ color: "#555", fontSize: "0.85rem" }}>
                    {item.nombre} × {item.cantidad}
                  </span>
                  <span style={{ fontWeight: "600", fontSize: "0.85rem" }}>
                    {formatMXN(item.precio * item.cantidad)}
                  </span>
                </div>
              ))}

              <div style={s.resumenLinea} />

              <div style={s.resumenItem}>
                <span style={{ color: "#888" }}>Subtotal</span>
                <span>{formatMXN(total)}</span>
              </div>
              <div style={s.resumenItem}>
                <span style={{ color: "#888" }}>IVA (16%)</span>
                <span>{formatMXN(total * 0.16)}</span>
              </div>
              <div style={s.resumenItem}>
                <span style={{ color: "#888" }}>Envío</span>
                <span style={{ color: "#059669" }}>
                  {total >= 500 ? "Gratis" : formatMXN(50)}
                </span>
              </div>

              <div style={s.resumenLinea} />

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "1.5rem",
                }}
              >
                <span
                  style={{
                    fontWeight: "700",
                    fontSize: "1.1rem",
                    color: "#1a1a2e",
                  }}
                >
                  Total
                </span>
                <span
                  style={{
                    fontWeight: "700",
                    fontSize: "1.3rem",
                    color: "#e94560",
                  }}
                >
                  {formatMXN(total * 1.16 + (total >= 500 ? 0 : 50))}
                </span>
              </div>

              {total < 500 && (
                <div style={s.envioAlert}>
                  🚚 Agrega {formatMXN(500 - total)} más para envío gratis
                </div>
              )}

              <Link to="/checkout" style={s.btnCheckout}>
                Proceder al pago →
              </Link>
              <Link to="/catalogo" style={s.btnSeguir}>
                ← Seguir comprando
              </Link>
            </div>
          </div>
        )}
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
  contenedor: { maxWidth: "1100px", margin: "0 auto", padding: "1.5rem" },
  titulo: { color: "#1a1a2e", marginBottom: "1.5rem" },
  vacio: {
    textAlign: "center",
    background: "white",
    borderRadius: "16px",
    padding: "4rem",
    boxShadow: "0 2px 10px rgba(0,0,0,0.07)",
  },
  layout: {
    display: "flex",
    gap: "1.5rem",
    alignItems: "flex-start",
    flexWrap: "wrap",
  },
  itemCard: {
    background: "white",
    borderRadius: "12px",
    padding: "1.2rem",
    marginBottom: "0.8rem",
    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
    display: "flex",
    gap: "1rem",
    alignItems: "center",
  },
  itemImg: {
    width: "72px",
    height: "72px",
    borderRadius: "10px",
    background: "#f8f8fa",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  itemNombre: {
    color: "#1a1a2e",
    margin: 0,
    fontSize: "0.95rem",
    fontWeight: "700",
  },
  itemCat: { color: "#aaa", fontSize: "0.75rem", margin: "2px 0" },
  itemPrecioUnit: { color: "#888", fontSize: "0.82rem", margin: 0 },
  itemControles: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "0.5rem",
    flexShrink: 0,
  },
  cantControl: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    background: "#f8f8fa",
    borderRadius: "8px",
    padding: "4px 8px",
  },
  btnCant: {
    width: "28px",
    height: "28px",
    border: "none",
    background: "white",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "1rem",
    boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
  },
  cantNum: { minWidth: "24px", textAlign: "center", fontWeight: "700" },
  itemSubtotal: { color: "#e94560", fontWeight: "700", margin: 0 },
  btnEliminar: {
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: "1rem",
    color: "#ccc",
  },
  btnVaciar: {
    background: "none",
    border: "1px solid #f0f0f0",
    color: "#aaa",
    padding: "0.5rem 1rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "0.85rem",
    marginTop: "0.5rem",
  },
  resumen: {
    width: "320px",
    background: "white",
    borderRadius: "14px",
    padding: "1.5rem",
    boxShadow: "0 2px 10px rgba(0,0,0,0.07)",
    position: "sticky",
    top: "80px",
    flexShrink: 0,
  },
  resumenTitulo: { color: "#1a1a2e", margin: "0 0 1rem", fontSize: "1rem" },
  resumenItem: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "0.6rem",
    fontSize: "0.88rem",
  },
  resumenLinea: { borderTop: "1px solid #f0f0f0", margin: "0.8rem 0" },
  envioAlert: {
    background: "#e8f5e9",
    color: "#2e7d32",
    padding: "0.7rem",
    borderRadius: "8px",
    fontSize: "0.82rem",
    marginBottom: "1rem",
    textAlign: "center",
  },
  btnCheckout: {
    display: "block",
    background: "#e94560",
    color: "white",
    textAlign: "center",
    padding: "0.9rem",
    borderRadius: "10px",
    textDecoration: "none",
    fontWeight: "700",
    fontSize: "1rem",
    marginBottom: "0.8rem",
  },
  btnSeguir: {
    display: "block",
    textAlign: "center",
    color: "#888",
    textDecoration: "none",
    fontSize: "0.88rem",
  },
  btnPrimary: {
    background: "#e94560",
    color: "white",
    padding: "0.8rem 1.8rem",
    borderRadius: "10px",
    textDecoration: "none",
    fontWeight: "600",
    display: "inline-block",
  },
};
