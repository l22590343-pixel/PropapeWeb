import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useProductos } from "../../hooks/useProductos";
import { useCarrito } from "../../hooks/useCarrito";
import { useAuth } from "../../hooks/useAuth";
import { getCategorias } from "../../services/categoriaService";
import { formatMXN } from "../../utils/formatCurrency";
import Loader from "../../components/common/Loader";

export default function Catalogo() {
  const { productos, loading } = useProductos({ activo: true });
  const { agregar, items } = useCarrito();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [catActiva, setCatActiva] = useState("");
  const [orden, setOrden] = useState("nombre");
  const [agregados, setAgregados] = useState({});

  useEffect(() => {
    getCategorias()
      .then(setCategorias)
      .catch(() => {});
  }, []);

  const handleAgregar = (prod) => {
    agregar(prod);
    setAgregados((prev) => ({ ...prev, [prod.id]: true }));
    setTimeout(
      () => setAgregados((prev) => ({ ...prev, [prod.id]: false })),
      1200,
    );
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const filtrados = productos
    .filter((p) => p.activo !== false && p.stock > 0)
    .filter(
      (p) =>
        !busqueda || p.nombre.toLowerCase().includes(busqueda.toLowerCase()),
    )
    .filter((p) => !catActiva || String(p.categoria_id) === String(catActiva))
    .sort((a, b) => {
      if (orden === "precio_asc") return a.precio - b.precio;
      if (orden === "precio_desc") return b.precio - a.precio;
      return a.nombre.localeCompare(b.nombre);
    });

  const totalCarrito = items.reduce((a, i) => a + i.cantidad, 0);

  if (loading) return <Loader />;

  return (
    <div style={{ minHeight: "100vh", background: "#f8f9fa" }}>
      <style>{`
        @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.08)} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      {/* ── Navbar ── */}
      <nav style={s.nav}>
        <Link to="/catalogo" style={s.logo}>
          ✏️ PropapeWeb
        </Link>
        <div style={s.navLinks}>
          {user && <span style={s.bienvenida}>👋 {user.nombre}</span>}
          <Link to="/mis-pedidos" style={s.navLink}>
            📋 Mis pedidos
          </Link>
          <Link to="/perfil" style={s.navLink}>
            👤 Perfil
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

      {/* ── Hero ── */}
      <div style={s.hero}>
        <h1 style={s.heroTitulo}>🛍️ Catálogo de productos</h1>
        <p style={s.heroSub}>
          Encuentra todo lo que necesitas para tu papelería
        </p>
        <div style={s.searchWrap}>
          <span style={{ fontSize: "1.1rem" }}>🔍</span>
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar productos..."
            style={s.searchInput}
          />
          {busqueda && (
            <button onClick={() => setBusqueda("")} style={s.clearBtn}>
              ✕
            </button>
          )}
        </div>
      </div>

      <div style={s.contenedor}>
        {/* ── Filtros ── */}
        <div style={s.filtrosBar}>
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              flexWrap: "wrap",
              flex: 1,
            }}
          >
            <button
              onClick={() => setCatActiva("")}
              style={{
                ...s.catBtn,
                background: !catActiva ? "#1a1a2e" : "white",
                color: !catActiva ? "white" : "#555",
              }}
            >
              Todas
            </button>
            {categorias.map((c) => (
              <button
                key={c.id}
                onClick={() => setCatActiva(String(c.id))}
                style={{
                  ...s.catBtn,
                  background: catActiva === String(c.id) ? "#e94560" : "white",
                  color: catActiva === String(c.id) ? "white" : "#555",
                }}
              >
                {c.icono} {c.nombre}
              </button>
            ))}
          </div>
          <select
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            style={s.ordenSelect}
          >
            <option value="nombre">A-Z</option>
            <option value="precio_asc">Precio ↑</option>
            <option value="precio_desc">Precio ↓</option>
          </select>
        </div>

        {/* ── Resultados ── */}
        <p style={{ color: "#888", fontSize: "0.85rem", marginBottom: "1rem" }}>
          {filtrados.length} producto{filtrados.length !== 1 ? "s" : ""}{" "}
          encontrado{filtrados.length !== 1 ? "s" : ""}
        </p>

        {filtrados.length === 0 ? (
          <div style={s.vacio}>
            <p style={{ fontSize: "3rem" }}>🔍</p>
            <h3 style={{ color: "#1a1a2e" }}>Sin resultados</h3>
            <p style={{ color: "#888" }}>
              Intenta con otra búsqueda o categoría
            </p>
            <button
              style={s.btnPrimary}
              onClick={() => {
                setBusqueda("");
                setCatActiva("");
              }}
            >
              Ver todos
            </button>
          </div>
        ) : (
          <div style={s.grid}>
            {filtrados.map((p) => {
              const enCarrito = items.find((i) => i.id === p.id);
              const fueAgregado = agregados[p.id];
              return (
                <div
                  key={p.id}
                  style={{ ...s.card, animation: "fadeIn 0.3s ease" }}
                >
                  <Link
                    to={`/producto/${p.id}`}
                    style={{ textDecoration: "none" }}
                  >
                    <div style={s.cardImg}>
                      {p.imagen_url ? (
                        <img
                          src={p.imagen_url}
                          alt={p.nombre}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <span style={{ fontSize: "3rem" }}>
                          {p.icono || "📦"}
                        </span>
                      )}
                    </div>
                    <div style={s.cardBody}>
                      <span style={s.cardCat}>
                        {p.categoria_nombre || "General"}
                      </span>
                      <h3 style={s.cardNombre}>{p.nombre}</h3>
                      {p.descripcion && (
                        <p style={s.cardDesc}>
                          {p.descripcion.slice(0, 60)}
                          {p.descripcion.length > 60 ? "…" : ""}
                        </p>
                      )}
                      <p style={s.cardPrecio}>{formatMXN(p.precio)}</p>
                    </div>
                  </Link>
                  <div style={s.cardFooter}>
                    <span
                      style={{
                        fontSize: "0.78rem",
                        color: p.stock <= 5 ? "#e94560" : "#aaa",
                      }}
                    >
                      {p.stock <= 5
                        ? `⚠️ Solo ${p.stock} disponibles`
                        : `Stock: ${p.stock}`}
                    </span>
                    <button
                      onClick={() => handleAgregar(p)}
                      style={{
                        ...s.btnAgregar,
                        background: fueAgregado
                          ? "#059669"
                          : enCarrito
                            ? "#4f46e5"
                            : "#e94560",
                        animation: fueAgregado ? "pulse 0.4s ease" : "none",
                      }}
                    >
                      {fueAgregado
                        ? "✓ Agregado"
                        : enCarrito
                          ? `🛒 (${enCarrito.cantidad})`
                          : "🛒 Agregar"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <footer style={s.footer}>
        <p>
          ✏️ PropapeWeb — {new Date().getFullYear()} · Todos los derechos
          reservados
        </p>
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
  hero: {
    background: "linear-gradient(135deg,#1a1a2e,#16213e)",
    padding: "2.5rem 2rem",
    textAlign: "center",
  },
  heroTitulo: { color: "white", fontSize: "1.8rem", margin: "0 0 0.4rem" },
  heroSub: {
    color: "rgba(255,255,255,0.6)",
    margin: "0 0 1.2rem",
    fontSize: "0.95rem",
  },
  searchWrap: {
    display: "flex",
    alignItems: "center",
    gap: "0.6rem",
    background: "white",
    borderRadius: "10px",
    padding: "0.6rem 1rem",
    maxWidth: "480px",
    margin: "0 auto",
  },
  searchInput: {
    border: "none",
    outline: "none",
    fontSize: "0.95rem",
    flex: 1,
    fontFamily: "inherit",
  },
  clearBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "#aaa",
    fontSize: "1rem",
  },
  contenedor: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "1.5rem 1.5rem 3rem",
  },
  filtrosBar: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    marginBottom: "1.2rem",
    flexWrap: "wrap",
  },
  catBtn: {
    padding: "0.4rem 0.9rem",
    borderRadius: "20px",
    border: "1px solid #e0e0e0",
    cursor: "pointer",
    fontSize: "0.83rem",
    fontWeight: "600",
    transition: "all 0.15s",
  },
  ordenSelect: {
    padding: "0.4rem 0.8rem",
    border: "1px solid #ddd",
    borderRadius: "8px",
    fontSize: "0.85rem",
    background: "white",
    cursor: "pointer",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))",
    gap: "1.2rem",
  },
  card: {
    background: "white",
    borderRadius: "14px",
    overflow: "hidden",
    boxShadow: "0 2px 10px rgba(0,0,0,0.07)",
    display: "flex",
    flexDirection: "column",
    transition: "transform 0.2s,box-shadow 0.2s",
  },
  cardImg: {
    height: "140px",
    background: "#f8f8fa",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  cardBody: { padding: "1rem", flex: 1 },
  cardCat: {
    fontSize: "0.72rem",
    color: "#aaa",
    textTransform: "uppercase",
    fontWeight: "600",
  },
  cardNombre: {
    color: "#1a1a2e",
    margin: "0.3rem 0 0.4rem",
    fontSize: "0.95rem",
    fontWeight: "700",
  },
  cardDesc: {
    color: "#888",
    fontSize: "0.8rem",
    margin: "0 0 0.5rem",
    lineHeight: 1.4,
  },
  cardPrecio: {
    color: "#e94560",
    fontWeight: "700",
    fontSize: "1.1rem",
    margin: 0,
  },
  cardFooter: {
    padding: "0.8rem 1rem",
    borderTop: "1px solid #f0f0f0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  btnAgregar: {
    color: "white",
    border: "none",
    padding: "0.4rem 0.9rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.82rem",
    transition: "background 0.2s",
  },
  btnPrimary: {
    background: "#e94560",
    color: "white",
    border: "none",
    padding: "0.7rem 1.4rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  },
  vacio: {
    textAlign: "center",
    padding: "3rem",
    background: "white",
    borderRadius: "14px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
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
