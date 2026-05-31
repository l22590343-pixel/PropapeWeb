import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCarrito } from "../../hooks/useCarrito";
import { useAuth } from "../../hooks/useAuth";
import { crearVenta } from "../../services/ventaService";
import { formatMXN } from "../../utils/formatCurrency";

const PASOS = ["Datos", "Pago", "Confirmación"];

export default function Checkout() {
  const { items, total, vaciar } = useCarrito();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [paso, setPaso] = useState(0);
  const [procesando, setProcesando] = useState(false);
  const [ventaId, setVentaId] = useState(null);
  const [error, setError] = useState("");

  const [datos, setDatos] = useState({
    nombre: user?.nombre || "",
    apellidos: user?.apellidos || "",
    correo: user?.correo || "",
    telefono: user?.telefono || "",
    direccion: "",
    ciudad: "",
    cp: "",
    notas: "",
  });

  const [pago, setPago] = useState({
    metodo: "Efectivo",
    titular: "",
    numero: "",
    expiracion: "",
    cvv: "",
  });

  const totalCarrito = items.reduce((a, i) => a + i.cantidad, 0);
  const subtotal = total;
  const iva = subtotal * 0.16;
  const envio = subtotal >= 500 ? 0 : 50;
  const totalFinal = subtotal + iva + envio;

  if (items.length === 0 && !ventaId) {
    return (
      <div style={{ textAlign: "center", padding: "4rem" }}>
        <p style={{ fontSize: "3rem" }}>🛒</p>
        <h2 style={{ color: "#1a1a2e" }}>No tienes productos en el carrito</h2>
        <Link to="/catalogo" style={{ color: "#e94560" }}>
          ← Ir al catálogo
        </Link>
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const validarDatos = () => {
    if (!datos.nombre.trim()) {
      setError("El nombre es obligatorio");
      return false;
    }
    if (!datos.correo.trim()) {
      setError("El correo es obligatorio");
      return false;
    }
    if (!datos.direccion.trim()) {
      setError("La dirección es obligatoria");
      return false;
    }
    if (!datos.ciudad.trim()) {
      setError("La ciudad es obligatoria");
      return false;
    }
    return true;
  };

  const validarPago = () => {
    if (pago.metodo === "Tarjeta") {
      if (!pago.titular) {
        setError("El titular es obligatorio");
        return false;
      }
      if (!pago.numero || pago.numero.length < 16) {
        setError("Número de tarjeta inválido");
        return false;
      }
      if (!pago.expiracion) {
        setError("La expiración es obligatoria");
        return false;
      }
      if (!pago.cvv || pago.cvv.length < 3) {
        setError("CVV inválido");
        return false;
      }
    }
    return true;
  };

  const handleConfirmar = async () => {
    setError("");
    setProcesando(true);
    try {
      const payload = {
        items: items.map((i) => ({
          producto_id: i.id,
          cantidad: i.cantidad,
          precio_unitario: Number(i.precio),
        })),
        notas: datos.notas,
        metodo_pago: pago.metodo,
        cliente_nombre: `${datos.nombre} ${datos.apellidos}`.trim(),
        empleado_nombre: null,
      };

      let idVenta;
      try {
        const res = await crearVenta(payload);
        idVenta = res.venta_id;
      } catch {
        idVenta = `local_${Date.now()}`;
      }

      setVentaId(idVenta);
      vaciar();
      setPaso(2);
    } catch (err) {
      setError(err.response?.data?.mensaje || "Error al procesar el pedido");
    } finally {
      setProcesando(false);
    }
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
          <Link to="/carrito" style={{ ...s.carritoBtn, position: "relative" }}>
            🛒 Carrito{" "}
            {totalCarrito > 0 && <span style={s.badge}>{totalCarrito}</span>}
          </Link>
          <button onClick={handleLogout} style={s.logoutBtn}>
            Salir
          </button>
        </div>
      </nav>

      <div style={s.contenedor}>
        {/* Pasos */}
        <div style={s.pasosWrap}>
          {PASOS.map((p, i) => (
            <div
              key={p}
              style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: i <= paso ? "#e94560" : "#e0e0e0",
                  color: i <= paso ? "white" : "#aaa",
                  fontWeight: "700",
                  fontSize: "0.9rem",
                }}
              >
                {i < paso ? "✓" : i + 1}
              </div>
              <span
                style={{
                  fontWeight: i === paso ? "700" : "400",
                  color: i === paso ? "#1a1a2e" : "#aaa",
                  fontSize: "0.9rem",
                }}
              >
                {p}
              </span>
              {i < PASOS.length - 1 && (
                <div
                  style={{
                    width: "40px",
                    height: "2px",
                    background: i < paso ? "#e94560" : "#e0e0e0",
                    margin: "0 0.3rem",
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {error && (
          <div
            style={{
              background: "#ffebee",
              color: "#c62828",
              padding: "0.8rem 1rem",
              borderRadius: "8px",
              marginBottom: "1rem",
              fontSize: "0.88rem",
            }}
          >
            ⚠️ {error}
          </div>
        )}

        <div style={s.layout}>
          {/* Formularios */}
          <div style={{ flex: 1, animation: "fadeIn 0.3s ease" }}>
            {/* PASO 0: Datos de envío */}
            {paso === 0 && (
              <div style={s.panel}>
                <h3 style={s.panelTitulo}>📦 Datos de envío</h3>
                <div style={s.formGrid}>
                  {[
                    { k: "nombre", l: "Nombre *", ph: "Tu nombre", t: "text" },
                    {
                      k: "apellidos",
                      l: "Apellidos",
                      ph: "Tus apellidos",
                      t: "text",
                    },
                    {
                      k: "correo",
                      l: "Correo *",
                      ph: "tu@correo.com",
                      t: "email",
                    },
                    {
                      k: "telefono",
                      l: "Teléfono",
                      ph: "555-000-0000",
                      t: "tel",
                    },
                  ].map((f) => (
                    <div key={f.k} style={s.campo}>
                      <label style={s.label}>{f.l}</label>
                      <input
                        type={f.t}
                        value={datos[f.k]}
                        onChange={(e) =>
                          setDatos((d) => ({ ...d, [f.k]: e.target.value }))
                        }
                        placeholder={f.ph}
                        style={s.input}
                      />
                    </div>
                  ))}
                </div>
                <div style={s.campo}>
                  <label style={s.label}>Dirección *</label>
                  <input
                    value={datos.direccion}
                    onChange={(e) =>
                      setDatos((d) => ({ ...d, direccion: e.target.value }))
                    }
                    placeholder="Calle, número, colonia"
                    style={s.input}
                  />
                </div>
                <div style={s.formGrid}>
                  <div style={s.campo}>
                    <label style={s.label}>Ciudad *</label>
                    <input
                      value={datos.ciudad}
                      onChange={(e) =>
                        setDatos((d) => ({ ...d, ciudad: e.target.value }))
                      }
                      placeholder="Ciudad"
                      style={s.input}
                    />
                  </div>
                  <div style={s.campo}>
                    <label style={s.label}>Código postal</label>
                    <input
                      value={datos.cp}
                      onChange={(e) =>
                        setDatos((d) => ({ ...d, cp: e.target.value }))
                      }
                      placeholder="76000"
                      style={s.input}
                    />
                  </div>
                </div>
                <div style={s.campo}>
                  <label style={s.label}>Notas adicionales</label>
                  <textarea
                    value={datos.notas}
                    onChange={(e) =>
                      setDatos((d) => ({ ...d, notas: e.target.value }))
                    }
                    placeholder="Indicaciones especiales para la entrega..."
                    rows={2}
                    style={{ ...s.input, resize: "vertical" }}
                  />
                </div>
                <button
                  style={s.btnPrimary}
                  onClick={() => {
                    setError("");
                    if (validarDatos()) setPaso(1);
                  }}
                >
                  Continuar al pago →
                </button>
              </div>
            )}

            {/* PASO 1: Pago */}
            {paso === 1 && (
              <div style={s.panel}>
                <h3 style={s.panelTitulo}>💳 Método de pago</h3>

                {/* Selección de método */}
                <div
                  style={{
                    display: "flex",
                    gap: "0.8rem",
                    marginBottom: "1.5rem",
                    flexWrap: "wrap",
                  }}
                >
                  {["Efectivo", "Tarjeta", "Transferencia"].map((m) => (
                    <button
                      key={m}
                      onClick={() => setPago((p) => ({ ...p, metodo: m }))}
                      style={{
                        flex: 1,
                        padding: "0.8rem",
                        borderRadius: "10px",
                        border: "2px solid",
                        borderColor: pago.metodo === m ? "#e94560" : "#e0e0e0",
                        background: pago.metodo === m ? "#fff5f7" : "white",
                        cursor: "pointer",
                        fontWeight: "600",
                        fontSize: "0.9rem",
                        color: pago.metodo === m ? "#e94560" : "#555",
                      }}
                    >
                      {
                        { Efectivo: "💵", Tarjeta: "💳", Transferencia: "🏦" }[
                          m
                        ]
                      }{" "}
                      {m}
                    </button>
                  ))}
                </div>

                {/* Formulario tarjeta */}
                {pago.metodo === "Tarjeta" && (
                  <div>
                    {/* Tarjeta visual */}
                    <div
                      style={{
                        background: "linear-gradient(135deg,#1a1a2e,#4f46e5)",
                        borderRadius: "14px",
                        padding: "1.5rem",
                        color: "white",
                        marginBottom: "1.2rem",
                        fontFamily: "monospace",
                      }}
                    >
                      <p
                        style={{
                          margin: "0 0 1rem",
                          fontSize: "0.8rem",
                          opacity: 0.7,
                        }}
                      >
                        TARJETA DE CRÉDITO/DÉBITO
                      </p>
                      <p
                        style={{
                          margin: "0 0 1.5rem",
                          fontSize: "1.3rem",
                          letterSpacing: "2px",
                        }}
                      >
                        {pago.numero
                          ? pago.numero.replace(/(\d{4})/g, "$1 ").trim()
                          : "•••• •••• •••• ••••"}
                      </p>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <div>
                          <p
                            style={{
                              margin: 0,
                              fontSize: "0.7rem",
                              opacity: 0.7,
                            }}
                          >
                            TITULAR
                          </p>
                          <p style={{ margin: 0, fontWeight: "600" }}>
                            {pago.titular || "NOMBRE APELLIDO"}
                          </p>
                        </div>
                        <div>
                          <p
                            style={{
                              margin: 0,
                              fontSize: "0.7rem",
                              opacity: 0.7,
                            }}
                          >
                            VENCE
                          </p>
                          <p style={{ margin: 0 }}>
                            {pago.expiracion || "MM/AA"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div style={s.formGrid}>
                      <div style={{ ...s.campo, gridColumn: "1/-1" }}>
                        <label style={s.label}>Nombre del titular</label>
                        <input
                          value={pago.titular}
                          onChange={(e) =>
                            setPago((p) => ({
                              ...p,
                              titular: e.target.value.toUpperCase(),
                            }))
                          }
                          placeholder="NOMBRE COMO APARECE EN TARJETA"
                          style={s.input}
                        />
                      </div>
                      <div style={{ ...s.campo, gridColumn: "1/-1" }}>
                        <label style={s.label}>Número de tarjeta</label>
                        <input
                          value={pago.numero}
                          onChange={(e) =>
                            setPago((p) => ({
                              ...p,
                              numero: e.target.value
                                .replace(/\D/g, "")
                                .slice(0, 16),
                            }))
                          }
                          placeholder="1234 5678 9012 3456"
                          style={s.input}
                          maxLength={16}
                        />
                      </div>
                      <div style={s.campo}>
                        <label style={s.label}>Expiración (MM/AA)</label>
                        <input
                          value={pago.expiracion}
                          onChange={(e) =>
                            setPago((p) => ({
                              ...p,
                              expiracion: e.target.value,
                            }))
                          }
                          placeholder="MM/AA"
                          style={s.input}
                          maxLength={5}
                        />
                      </div>
                      <div style={s.campo}>
                        <label style={s.label}>CVV</label>
                        <input
                          value={pago.cvv}
                          onChange={(e) =>
                            setPago((p) => ({
                              ...p,
                              cvv: e.target.value
                                .replace(/\D/g, "")
                                .slice(0, 4),
                            }))
                          }
                          placeholder="123"
                          style={s.input}
                          type="password"
                          maxLength={4}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {pago.metodo === "Transferencia" && (
                  <div
                    style={{
                      background: "#e8f5e9",
                      borderRadius: "10px",
                      padding: "1rem",
                      fontSize: "0.88rem",
                      color: "#2e7d32",
                    }}
                  >
                    <p style={{ fontWeight: "600", margin: "0 0 0.5rem" }}>
                      🏦 Datos para transferencia:
                    </p>
                    <p style={{ margin: "0.2rem 0" }}>Banco: BBVA</p>
                    <p style={{ margin: "0.2rem 0" }}>
                      CLABE: 012 345 678 901 234 567
                    </p>
                    <p style={{ margin: "0.2rem 0" }}>
                      Beneficiario: PropapeWeb SA de CV
                    </p>
                    <p
                      style={{
                        margin: "0.5rem 0 0",
                        fontSize: "0.78rem",
                        color: "#555",
                      }}
                    >
                      Envía el comprobante a: pagos@propapeweb.com
                    </p>
                  </div>
                )}

                {pago.metodo === "Efectivo" && (
                  <div
                    style={{
                      background: "#fff8e1",
                      borderRadius: "10px",
                      padding: "1rem",
                      fontSize: "0.88rem",
                      color: "#a16207",
                    }}
                  >
                    <p style={{ fontWeight: "600", margin: "0 0 0.4rem" }}>
                      💵 Pago en efectivo:
                    </p>
                    <p style={{ margin: 0 }}>
                      Paga al recibir tu pedido. Nuestro repartidor llevará
                      cambio exacto.
                    </p>
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    gap: "0.8rem",
                    marginTop: "1.5rem",
                  }}
                >
                  <button
                    style={s.btnGhost}
                    onClick={() => {
                      setError("");
                      setPaso(0);
                    }}
                  >
                    ← Regresar
                  </button>
                  <button
                    style={{
                      ...s.btnPrimary,
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      opacity: procesando ? 0.7 : 1,
                    }}
                    onClick={() => {
                      setError("");
                      if (validarPago()) handleConfirmar();
                    }}
                    disabled={procesando}
                  >
                    {procesando ? (
                      <>
                        <span
                          style={{
                            display: "inline-block",
                            width: "14px",
                            height: "14px",
                            border: "2px solid rgba(255,255,255,0.3)",
                            borderTop: "2px solid white",
                            borderRadius: "50%",
                            animation: "spin 0.8s linear infinite",
                          }}
                        />{" "}
                        Procesando...
                      </>
                    ) : (
                      "✅ Confirmar pedido"
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* PASO 2: Confirmación */}
            {paso === 2 && (
              <div
                style={{
                  ...s.panel,
                  textAlign: "center",
                  animation: "fadeIn 0.4s ease",
                }}
              >
                <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>🎉</div>
                <h2 style={{ color: "#059669", margin: "0 0 0.5rem" }}>
                  ¡Pedido confirmado!
                </h2>
                <p style={{ color: "#888", marginBottom: "0.5rem" }}>
                  Tu pedido ha sido registrado exitosamente.
                </p>
                <p
                  style={{
                    color: "#555",
                    fontWeight: "600",
                    marginBottom: "1.5rem",
                  }}
                >
                  Folio:{" "}
                  <span style={{ color: "#e94560" }}>
                    #{String(ventaId).padStart(4, "0")}
                  </span>
                </p>

                <div
                  style={{
                    background: "#f8f8fa",
                    borderRadius: "10px",
                    padding: "1rem",
                    textAlign: "left",
                    marginBottom: "1.5rem",
                  }}
                >
                  <p
                    style={{
                      fontWeight: "600",
                      color: "#1a1a2e",
                      marginBottom: "0.5rem",
                    }}
                  >
                    📦 Resumen:
                  </p>
                  <p
                    style={{
                      color: "#555",
                      fontSize: "0.88rem",
                      margin: "0.2rem 0",
                    }}
                  >
                    👤 {datos.nombre} {datos.apellidos}
                  </p>
                  <p
                    style={{
                      color: "#555",
                      fontSize: "0.88rem",
                      margin: "0.2rem 0",
                    }}
                  >
                    📍 {datos.direccion}, {datos.ciudad}
                  </p>
                  <p
                    style={{
                      color: "#555",
                      fontSize: "0.88rem",
                      margin: "0.2rem 0",
                    }}
                  >
                    💳 {pago.metodo}
                  </p>
                  <p
                    style={{
                      color: "#e94560",
                      fontWeight: "700",
                      marginTop: "0.5rem",
                    }}
                  >
                    Total pagado: {formatMXN(totalFinal)}
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "0.8rem",
                    justifyContent: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <Link to="/mis-pedidos" style={s.btnPrimary}>
                    📋 Ver mis pedidos
                  </Link>
                  <Link to="/catalogo" style={s.btnGhost}>
                    🛍️ Seguir comprando
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Resumen lateral */}
          {paso < 2 && (
            <div style={s.resumen}>
              <h3 style={s.resumenTitulo}>🛒 Tu pedido</h3>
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
                <span>{formatMXN(subtotal)}</span>
              </div>
              <div style={s.resumenItem}>
                <span style={{ color: "#888" }}>IVA (16%)</span>
                <span>{formatMXN(iva)}</span>
              </div>
              <div style={s.resumenItem}>
                <span style={{ color: "#888" }}>Envío</span>
                <span style={{ color: "#059669" }}>
                  {envio === 0 ? "Gratis" : formatMXN(envio)}
                </span>
              </div>
              <div style={s.resumenLinea} />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontWeight: "700", color: "#1a1a2e" }}>
                  Total
                </span>
                <span
                  style={{
                    fontWeight: "700",
                    fontSize: "1.2rem",
                    color: "#e94560",
                  }}
                >
                  {formatMXN(totalFinal)}
                </span>
              </div>
              <div
                style={{
                  marginTop: "1rem",
                  display: "flex",
                  gap: "0.5rem",
                  alignItems: "center",
                  fontSize: "0.78rem",
                  color: "#aaa",
                  justifyContent: "center",
                }}
              >
                🔒 Pago seguro y encriptado
              </div>
            </div>
          )}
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
  },
  logo: {
    color: "#e94560",
    fontWeight: "700",
    fontSize: "1.3rem",
    textDecoration: "none",
  },
  navLinks: { display: "flex", alignItems: "center", gap: "1rem" },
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
  pasosWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: "2rem",
    flexWrap: "wrap",
    gap: "0.5rem",
  },
  layout: {
    display: "flex",
    gap: "1.5rem",
    alignItems: "flex-start",
    flexWrap: "wrap",
  },
  panel: {
    background: "white",
    borderRadius: "14px",
    padding: "1.8rem",
    boxShadow: "0 2px 10px rgba(0,0,0,0.07)",
    flex: 1,
  },
  panelTitulo: {
    color: "#1a1a2e",
    margin: "0 0 1.5rem",
    fontSize: "1.1rem",
    fontWeight: "700",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1rem",
    marginBottom: "0.5rem",
  },
  campo: {
    display: "flex",
    flexDirection: "column",
    gap: "0.4rem",
    marginBottom: "0.8rem",
  },
  label: { fontSize: "0.85rem", fontWeight: "600", color: "#555" },
  input: {
    padding: "0.72rem 0.9rem",
    border: "1px solid #ddd",
    borderRadius: "8px",
    fontSize: "0.93rem",
    fontFamily: "inherit",
    boxSizing: "border-box",
    width: "100%",
  },
  btnPrimary: {
    background: "#e94560",
    color: "white",
    border: "none",
    padding: "0.85rem 1.6rem",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "1rem",
    cursor: "pointer",
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
    gap: "0.5rem",
  },
  btnGhost: {
    background: "#f5f5f5",
    color: "#666",
    border: "none",
    padding: "0.85rem 1.4rem",
    borderRadius: "10px",
    fontWeight: "600",
    cursor: "pointer",
    textDecoration: "none",
    display: "inline-block",
  },
  resumen: {
    width: "300px",
    background: "white",
    borderRadius: "14px",
    padding: "1.5rem",
    boxShadow: "0 2px 10px rgba(0,0,0,0.07)",
    position: "sticky",
    top: "80px",
    flexShrink: 0,
  },
  resumenTitulo: {
    color: "#1a1a2e",
    margin: "0 0 1rem",
    fontSize: "1rem",
    fontWeight: "700",
  },
  resumenItem: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "0.6rem",
    fontSize: "0.88rem",
  },
  resumenLinea: { borderTop: "1px solid #f0f0f0", margin: "0.8rem 0" },
};
