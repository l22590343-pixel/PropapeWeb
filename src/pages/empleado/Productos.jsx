import { useState } from "react";
import { useProductos } from "../../hooks/useProductos";
import { getCategorias } from "../../services/categoriaService";
import { formatMXN } from "../../utils/formatCurrency";
import { useCarrito } from "../../hooks/useCarrito";
import { useEffect } from "react";
import Loader from "../../components/common/Loader";

export default function ProductosEmpleado() {
  const { productos, loading } = useProductos();
  const { agregar } = useCarrito();
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [catActiva, setCatActiva] = useState("");
  const [orden, setOrden] = useState("nombre");
  const [soloStock, setSoloStock] = useState(false);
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

  const filtrados = productos
    .filter((p) => p.activo !== false)
    .filter((p) => !soloStock || p.stock <= (p.stock_min || 5))
    .filter(
      (p) =>
        !busqueda || p.nombre.toLowerCase().includes(busqueda.toLowerCase()),
    )
    .filter((p) => !catActiva || String(p.categoria_id) === String(catActiva))
    .sort((a, b) => {
      if (orden === "precio_asc") return a.precio - b.precio;
      if (orden === "precio_desc") return b.precio - a.precio;
      if (orden === "stock_asc") return a.stock - b.stock;
      return a.nombre.localeCompare(b.nombre);
    });

  const bajoStock = productos.filter(
    (p) => p.activo && p.stock <= (p.stock_min || 5),
  );

  if (loading) return <Loader />;

  return (
    <div>
      <style>{`@keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }`}</style>

      {/* Encabezado */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "1.2rem",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <h2 style={{ color: "#1a1a2e", margin: 0 }}>📦 Productos</h2>
          <p
            style={{ color: "#888", fontSize: "0.88rem", margin: "0.3rem 0 0" }}
          >
            Consulta el catálogo y estado del inventario
          </p>
        </div>
      </div>

      {/* KPIs rápidos */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        {[
          {
            icon: "📦",
            label: "Total productos",
            value: productos.filter((p) => p.activo).length,
            color: "#4f46e5",
          },
          {
            icon: "✅",
            label: "Con stock",
            value: productos.filter((p) => p.activo && p.stock > 0).length,
            color: "#059669",
          },
          {
            icon: "⚠️",
            label: "Bajo stock",
            value: bajoStock.length,
            color: "#d97706",
          },
          {
            icon: "❌",
            label: "Sin stock",
            value: productos.filter((p) => p.activo && p.stock === 0).length,
            color: "#e94560",
          },
        ].map((k) => (
          <div
            key={k.label}
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "1rem",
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
                  fontSize: "1.1rem",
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

      {/* Filtros */}
      <div
        style={{
          background: "white",
          borderRadius: "12px",
          padding: "1rem",
          marginBottom: "1.5rem",
          boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "1rem",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          {/* Búsqueda */}
          <div
            style={{
              flex: 1,
              minWidth: "200px",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              border: "1px solid #ddd",
              borderRadius: "8px",
              padding: "0.6rem 0.9rem",
            }}
          >
            <span>🔍</span>
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar producto..."
              style={{
                border: "none",
                outline: "none",
                width: "100%",
                fontFamily: "inherit",
                fontSize: "0.92rem",
              }}
            />
            {busqueda && (
              <button
                onClick={() => setBusqueda("")}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#aaa",
                }}
              >
                ✕
              </button>
            )}
          </div>

          {/* Orden */}
          <select
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            style={{
              padding: "0.6rem 0.9rem",
              border: "1px solid #ddd",
              borderRadius: "8px",
              fontSize: "0.88rem",
              background: "white",
              cursor: "pointer",
            }}
          >
            <option value="nombre">A-Z</option>
            <option value="precio_asc">Precio ↑</option>
            <option value="precio_desc">Precio ↓</option>
            <option value="stock_asc">Stock ↑</option>
          </select>

          {/* Toggle bajo stock */}
          <button
            onClick={() => setSoloStock((v) => !v)}
            style={{
              padding: "0.6rem 1rem",
              borderRadius: "8px",
              border: "1px solid",
              cursor: "pointer",
              fontWeight: "600",
              fontSize: "0.85rem",
              background: soloStock ? "#fff8e1" : "white",
              color: soloStock ? "#a16207" : "#555",
              borderColor: soloStock ? "#fbbf24" : "#ddd",
            }}
          >
            ⚠️ Solo bajo stock {soloStock && `(${bajoStock.length})`}
          </button>
        </div>

        {/* Categorías */}
        {categorias.length > 0 && (
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              flexWrap: "wrap",
              marginTop: "0.8rem",
            }}
          >
            <button
              onClick={() => setCatActiva("")}
              style={{
                padding: "0.3rem 0.8rem",
                borderRadius: "20px",
                border: "1px solid",
                cursor: "pointer",
                fontSize: "0.82rem",
                fontWeight: "600",
                background: !catActiva ? "#1a1a2e" : "white",
                color: !catActiva ? "white" : "#555",
                borderColor: !catActiva ? "#1a1a2e" : "#ddd",
              }}
            >
              Todas
            </button>
            {categorias.map((c) => (
              <button
                key={c.id}
                onClick={() => setCatActiva(String(c.id))}
                style={{
                  padding: "0.3rem 0.8rem",
                  borderRadius: "20px",
                  border: "1px solid",
                  cursor: "pointer",
                  fontSize: "0.82rem",
                  fontWeight: "600",
                  background: catActiva === String(c.id) ? "#e94560" : "white",
                  color: catActiva === String(c.id) ? "white" : "#555",
                  borderColor: catActiva === String(c.id) ? "#e94560" : "#ddd",
                }}
              >
                {c.icono} {c.nombre}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Resultados */}
      <p style={{ color: "#888", fontSize: "0.85rem", marginBottom: "1rem" }}>
        {filtrados.length} producto{filtrados.length !== 1 ? "s" : ""}{" "}
        encontrado{filtrados.length !== 1 ? "s" : ""}
      </p>

      {filtrados.length === 0 ? (
        <div
          style={{
            background: "white",
            borderRadius: "12px",
            padding: "3rem",
            textAlign: "center",
            boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
          }}
        >
          <p style={{ fontSize: "3rem", margin: 0 }}>🔍</p>
          <h3 style={{ color: "#1a1a2e", margin: "0.8rem 0 0.4rem" }}>
            Sin resultados
          </h3>
          <p style={{ color: "#888" }}>Prueba con otro término o categoría</p>
          <button
            style={{
              background: "#e94560",
              color: "white",
              border: "none",
              padding: "0.6rem 1.2rem",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "600",
              marginTop: "1rem",
            }}
            onClick={() => {
              setBusqueda("");
              setCatActiva("");
              setSoloStock(false);
            }}
          >
            Ver todos
          </button>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              background: "white",
              borderRadius: "12px",
              overflow: "hidden",
              boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
              animation: "fadeIn 0.3s ease",
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: "2px solid #f0f0f0",
                  background: "#fafafa",
                }}
              >
                {[
                  "Producto",
                  "Categoría",
                  "Precio",
                  "Stock",
                  "Estado",
                  "Acción",
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "0.9rem 1rem",
                      textAlign: "left",
                      fontSize: "0.75rem",
                      color: "#888",
                      textTransform: "uppercase",
                      fontWeight: "600",
                      letterSpacing: "0.04em",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtrados.map((p) => {
                const stockOk = p.stock > (p.stock_min || 5);
                const sinStock = p.stock === 0;
                const fueAgregado = agregados[p.id];
                return (
                  <tr
                    key={p.id}
                    style={{ borderBottom: "1px solid #f8f8f8" }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = "#fafafa")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = "white")
                    }
                  >
                    <td style={{ padding: "1rem" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.8rem",
                        }}
                      >
                        <div
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "8px",
                            background: "#f8f8fa",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "1.3rem",
                            flexShrink: 0,
                          }}
                        >
                          {p.imagen_url ? (
                            <img
                              src={p.imagen_url}
                              alt=""
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                borderRadius: "8px",
                              }}
                            />
                          ) : (
                            "📦"
                          )}
                        </div>
                        <div>
                          <p
                            style={{
                              margin: 0,
                              fontWeight: "600",
                              color: "#1a1a2e",
                              fontSize: "0.9rem",
                            }}
                          >
                            {p.nombre}
                          </p>
                          {p.descripcion && (
                            <p
                              style={{
                                margin: 0,
                                color: "#aaa",
                                fontSize: "0.75rem",
                              }}
                            >
                              {p.descripcion.slice(0, 40)}
                              {p.descripcion.length > 40 ? "…" : ""}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td
                      style={{
                        padding: "1rem",
                        color: "#666",
                        fontSize: "0.88rem",
                      }}
                    >
                      {p.categoria_nombre || "—"}
                    </td>
                    <td
                      style={{
                        padding: "1rem",
                        fontWeight: "700",
                        color: "#e94560",
                        fontSize: "1rem",
                      }}
                    >
                      {formatMXN(p.precio)}
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <span
                          style={{
                            fontWeight: "700",
                            color: sinStock
                              ? "#e94560"
                              : !stockOk
                                ? "#d97706"
                                : "#059669",
                            fontSize: "0.95rem",
                          }}
                        >
                          {p.stock}
                        </span>
                        <span style={{ color: "#aaa", fontSize: "0.75rem" }}>
                          / mín {p.stock_min || 5}
                        </span>
                      </div>
                      {/* Mini barra */}
                      <div
                        style={{
                          width: "80px",
                          height: "4px",
                          background: "#f0f0f0",
                          borderRadius: "2px",
                          marginTop: "4px",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.min(100, (p.stock / Math.max(p.stock_min || 5, 1)) * 50)}%`,
                            height: "100%",
                            background: sinStock
                              ? "#e94560"
                              : !stockOk
                                ? "#d97706"
                                : "#059669",
                            borderRadius: "2px",
                          }}
                        />
                      </div>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <span
                        style={{
                          background: sinStock
                            ? "#ffebee"
                            : !stockOk
                              ? "#fff8e1"
                              : "#e8f5e9",
                          color: sinStock
                            ? "#c62828"
                            : !stockOk
                              ? "#a16207"
                              : "#2e7d32",
                          padding: "0.25rem 0.7rem",
                          borderRadius: "20px",
                          fontSize: "0.78rem",
                          fontWeight: "600",
                        }}
                      >
                        {sinStock
                          ? "Sin stock"
                          : !stockOk
                            ? "Bajo stock"
                            : "Disponible"}
                      </span>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <button
                        onClick={() => !sinStock && handleAgregar(p)}
                        disabled={sinStock}
                        style={{
                          background: fueAgregado
                            ? "#059669"
                            : sinStock
                              ? "#f0f0f0"
                              : "#e94560",
                          color: sinStock ? "#aaa" : "white",
                          border: "none",
                          padding: "0.4rem 0.9rem",
                          borderRadius: "8px",
                          cursor: sinStock ? "not-allowed" : "pointer",
                          fontWeight: "600",
                          fontSize: "0.82rem",
                          transition: "background 0.2s",
                        }}
                      >
                        {fueAgregado
                          ? "✓ Agregado"
                          : sinStock
                            ? "Sin stock"
                            : "🛒 Agregar"}
                      </button>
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
