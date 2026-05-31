import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../../hooks/useAuth";
import {
  getVentas,
  crearVenta,
  cancelarVenta,
} from "../../services/ventaService";
import { getProductos } from "../../services/productoService";
import { formatMXN } from "../../utils/formatCurrency";
import { useReactToPrint } from "react-to-print";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";

const formatFecha = (f) =>
  new Date(f).toLocaleString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const hoy = () => new Date().toISOString().split("T")[0];
const METODOS_PAGO = ["Efectivo", "Tarjeta", "Transferencia", "Vale"];
const ITEMS_PAG = 8;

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

// ── Ticket imprimible ────────────────────────────────────
const TicketPrint = ({ venta }) => {
  if (!venta) return null;
  return (
    <div
      style={{
        fontFamily: "monospace",
        maxWidth: "300px",
        margin: "0 auto",
        padding: "1rem",
        fontSize: "11px",
      }}
    >
      <h2 style={{ textAlign: "center", margin: "0 0 4px" }}>✏️ PropapeWeb</h2>
      <p style={{ textAlign: "center", margin: 0, color: "#666" }}>
        Ticket de Venta
      </p>
      <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
      <p style={{ margin: "2px 0" }}>
        <b>Folio:</b> #{String(venta.id).padStart(4, "0")}
      </p>
      <p style={{ margin: "2px 0" }}>
        <b>Fecha:</b> {formatFecha(venta.fecha)}
      </p>
      <p style={{ margin: "2px 0" }}>
        <b>Cliente:</b> {venta.cliente_nombre || "Público en general"}
      </p>
      <p style={{ margin: "2px 0" }}>
        <b>Método:</b> {venta.metodo_pago || "—"}
      </p>
      <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
      <table style={{ width: "100%", fontSize: "10px" }}>
        <thead>
          <tr>
            <th style={{ textAlign: "left" }}>Prod.</th>
            <th>Cant</th>
            <th style={{ textAlign: "right" }}>Sub</th>
          </tr>
        </thead>
        <tbody>
          {(venta.detalles || []).map((d, i) => (
            <tr key={i}>
              <td>{d.nombre}</td>
              <td style={{ textAlign: "center" }}>{d.cantidad}</td>
              <td style={{ textAlign: "right" }}>
                ${Number(d.subtotal).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
      <p
        style={{
          textAlign: "center",
          fontWeight: "bold",
          fontSize: "13px",
          margin: 0,
        }}
      >
        TOTAL: ${Number(venta.total).toFixed(2)}
      </p>
      <p style={{ textAlign: "center", margin: "6px 0 0", fontSize: "10px" }}>
        ¡Gracias por su compra!
      </p>
    </div>
  );
};

// ── Modal nueva venta ────────────────────────────────────
const ModalVenta = ({ productos, empleadoNombre, onGuardado, onCerrar }) => {
  const [items, setItems] = useState([]);
  const [buscar, setBuscar] = useState("");
  const [showDrop, setShowDrop] = useState(false);
  const [cliente, setCliente] = useState("");
  const [metodo, setMetodo] = useState("Efectivo");
  const [notas, setNotas] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const inputRef = useRef(null);

  const filtrados = productos
    .filter((p) => p.activo !== false && p.stock > 0)
    .filter((p) => p.nombre.toLowerCase().includes(buscar.toLowerCase()))
    .slice(0, 6);

  const agregar = (prod) => {
    setError("");
    setItems((prev) => {
      const e = prev.find((i) => i.id === prod.id);
      if (e) {
        if (e.cantidad >= prod.stock) {
          setError(`Stock máximo: ${prod.stock}`);
          return prev;
        }
        return prev.map((i) =>
          i.id === prod.id ? { ...i, cantidad: i.cantidad + 1 } : i,
        );
      }
      return [...prev, { ...prod, cantidad: 1 }];
    });
    setBuscar("");
    setShowDrop(false);
    inputRef.current?.focus();
  };

  const cambiarCant = (id, cant) => {
    const prod = productos.find((p) => p.id === id);
    if (prod && cant > prod.stock) {
      setError(`Stock máximo: ${prod.stock}`);
      return;
    }
    setError("");
    if (cant <= 0) return setItems((prev) => prev.filter((i) => i.id !== id));
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, cantidad: cant } : i)),
    );
  };

  const total = items.reduce((a, i) => a + Number(i.precio) * i.cantidad, 0);

  const handleGuardar = async () => {
    if (items.length === 0) {
      setError("Agrega al menos un producto");
      return;
    }
    setGuardando(true);
    setError("");
    try {
      const payload = {
        items: items.map((i) => ({
          producto_id: i.id,
          cantidad: i.cantidad,
          precio_unitario: Number(i.precio),
        })),
        notas,
        metodo_pago: metodo,
        cliente_nombre: cliente || "Público en general",
        empleado_nombre: empleadoNombre,
      };
      let venta;
      try {
        const res = await crearVenta(payload);
        venta = {
          id: res.venta_id,
          fecha: new Date().toISOString(),
          cliente_nombre: cliente || "Público en general",
          empleado_nombre: empleadoNombre,
          total,
          metodo_pago: metodo,
          estado: "completada",
          notas,
          detalles: items.map((i) => ({
            nombre: i.nombre,
            cantidad: i.cantidad,
            precio_unitario: Number(i.precio),
            subtotal: Number(i.precio) * i.cantidad,
          })),
        };
      } catch {
        venta = {
          id: `temp_${Date.now()}`,
          fecha: new Date().toISOString(),
          cliente_nombre: cliente || "Público en general",
          empleado_nombre: empleadoNombre,
          total,
          metodo_pago: metodo,
          estado: "completada",
          notas,
          esTemporal: true,
          detalles: items.map((i) => ({
            nombre: i.nombre,
            cantidad: i.cantidad,
            precio_unitario: Number(i.precio),
            subtotal: Number(i.precio) * i.cantidad,
          })),
        };
      }
      onGuardado(venta);
    } catch (err) {
      setError(err.response?.data?.mensaje || "Error al registrar");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div style={s.overlay}>
      <div style={{ ...s.modal, maxWidth: "640px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1.2rem",
          }}
        >
          <h3 style={{ margin: 0, color: "#1a1a2e" }}>➕ Nueva venta</h3>
          <button style={s.btnX} onClick={onCerrar}>
            ✕
          </button>
        </div>

        {error && <div style={s.errorBox}>⚠️ {error}</div>}

        {/* Buscador */}
        <div style={{ marginBottom: "1rem", position: "relative" }}>
          <label style={s.label}>🔍 Buscar producto</label>
          <input
            ref={inputRef}
            value={buscar}
            onChange={(e) => {
              setBuscar(e.target.value);
              setShowDrop(true);
            }}
            onFocus={() => setShowDrop(true)}
            onBlur={() => setTimeout(() => setShowDrop(false), 180)}
            placeholder="Escribe el nombre..."
            style={{ ...s.input, fontSize: "1rem" }}
            autoComplete="off"
          />
          {showDrop && buscar && (
            <div style={s.dropdown}>
              {filtrados.length > 0 ? (
                filtrados.map((p) => (
                  <div
                    key={p.id}
                    style={s.dropItem}
                    onMouseDown={() => agregar(p)}
                  >
                    <div>
                      <span style={{ fontWeight: "600", color: "#1a1a2e" }}>
                        {p.nombre}
                      </span>
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: p.stock <= 5 ? "#e94560" : "#aaa",
                        }}
                      >
                        Stock: {p.stock}
                      </div>
                    </div>
                    <span style={{ fontWeight: "700", color: "#e94560" }}>
                      {formatMXN(p.precio)}
                    </span>
                  </div>
                ))
              ) : (
                <div
                  style={{
                    padding: "1rem",
                    color: "#aaa",
                    fontSize: "0.88rem",
                  }}
                >
                  Sin resultados
                </div>
              )}
            </div>
          )}
        </div>

        {/* Items */}
        {items.length > 0 ? (
          <div style={{ marginBottom: "1rem" }}>
            <div
              style={{
                border: "1px solid #f0f0f0",
                borderRadius: "10px",
                overflow: "hidden",
              }}
            >
              {items.map((item) => (
                <div key={item.id} style={s.itemRow}>
                  <div style={{ flex: 1 }}>
                    <p
                      style={{
                        margin: 0,
                        fontWeight: "600",
                        fontSize: "0.9rem",
                        color: "#1a1a2e",
                      }}
                    >
                      {item.nombre}
                    </p>
                    <p
                      style={{ margin: 0, fontSize: "0.75rem", color: "#888" }}
                    >
                      {formatMXN(item.precio)} c/u
                    </p>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <button
                      style={s.btnCant}
                      onClick={() => cambiarCant(item.id, item.cantidad - 1)}
                    >
                      −
                    </button>
                    <span
                      style={{
                        minWidth: "24px",
                        textAlign: "center",
                        fontWeight: "700",
                      }}
                    >
                      {item.cantidad}
                    </span>
                    <button
                      style={s.btnCant}
                      onClick={() => cambiarCant(item.id, item.cantidad + 1)}
                    >
                      +
                    </button>
                  </div>
                  <span
                    style={{
                      minWidth: "80px",
                      textAlign: "right",
                      color: "#e94560",
                      fontWeight: "700",
                    }}
                  >
                    {formatMXN(Number(item.precio) * item.cantidad)}
                  </span>
                  <button
                    onClick={() => {
                      setItems((p) => p.filter((i) => i.id !== item.id));
                      setError("");
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#ccc",
                      fontSize: "1rem",
                      padding: "0 4px",
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "0.8rem 1rem",
                background: "linear-gradient(135deg,#1a1a2e,#16213e)",
                borderRadius: "8px",
                marginTop: "0.5rem",
                color: "white",
              }}
            >
              <span style={{ opacity: 0.8 }}>
                {items.reduce((a, i) => a + i.cantidad, 0)} artículo(s)
              </span>
              <span
                style={{
                  fontWeight: "700",
                  fontSize: "1.1rem",
                  color: "#e94560",
                }}
              >
                {formatMXN(total)}
              </span>
            </div>
          </div>
        ) : (
          <div
            style={{
              textAlign: "center",
              padding: "1.2rem",
              background: "#fafafa",
              borderRadius: "10px",
              border: "2px dashed #e8e8e8",
              marginBottom: "1rem",
            }}
          >
            <p style={{ fontSize: "1.8rem", margin: 0 }}>🛒</p>
            <p
              style={{
                color: "#aaa",
                fontSize: "0.85rem",
                margin: "0.3rem 0 0",
              }}
            >
              Busca un producto para agregar
            </p>
          </div>
        )}

        {/* Datos */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "1rem",
            marginBottom: "1rem",
          }}
        >
          <div style={s.campo}>
            <label style={s.label}>👤 Cliente</label>
            <input
              value={cliente}
              onChange={(e) => setCliente(e.target.value)}
              placeholder="Nombre del cliente (opcional)"
              style={s.input}
            />
          </div>
          <div style={s.campo}>
            <label style={s.label}>💳 Método de pago</label>
            <select
              value={metodo}
              onChange={(e) => setMetodo(e.target.value)}
              style={s.select}
            >
              {METODOS_PAGO.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
          <div style={{ ...s.campo, gridColumn: "1/-1" }}>
            <label style={s.label}>📝 Notas</label>
            <input
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Observaciones..."
              style={s.input}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.8rem" }}>
          <button
            style={{
              ...s.btnPrimary,
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              opacity: guardando || items.length === 0 ? 0.6 : 1,
            }}
            onClick={handleGuardar}
            disabled={guardando || items.length === 0}
          >
            {guardando ? (
              <>
                <span style={s.spinner} /> Registrando...
              </>
            ) : (
              `✅ Registrar · ${formatMXN(total)}`
            )}
          </button>
          <button style={s.btnGhost} onClick={onCerrar} disabled={guardando}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Modal detalle ────────────────────────────────────────
const ModalDetalle = ({ venta, onCerrar, onCancelar }) => {
  const ticketRef = useRef(null);
  const imprimir = useReactToPrint({
    content: () => ticketRef.current,
    documentTitle: `Ticket-${venta?.id}`,
  });

  const exportPDF = () => {
    if (!venta) return;
    const doc = new jsPDF({ unit: "mm", format: "a5" });
    doc.setFillColor(26, 26, 46);
    doc.rect(0, 0, 148, 20, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text("PropapeWeb — Ticket", 12, 13);
    doc.setFontSize(9);
    doc.setTextColor(80);
    doc.text(
      `Folio: #${String(venta.id).padStart(4, "0")}  |  ${formatFecha(venta.fecha)}`,
      12,
      26,
    );
    doc.text(
      `Empleado: ${venta.empleado_nombre || "—"}  |  Método: ${venta.metodo_pago || "—"}`,
      12,
      32,
    );
    autoTable(doc, {
      startY: 38,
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

  if (!venta) return null;
  const est = estadoStyle[venta.estado] || estadoStyle.pendiente;

  return (
    <div style={s.overlay}>
      <div style={{ ...s.modal, maxWidth: "560px" }}>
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
              🧾 Venta #{String(venta.id).padStart(4, "0")}
            </h3>
            <p
              style={{
                margin: "0.2rem 0 0",
                color: "#888",
                fontSize: "0.82rem",
              }}
            >
              {formatFecha(venta.fecha)}
            </p>
          </div>
          <span
            style={{
              background: est.bg,
              color: est.color,
              padding: "0.3rem 0.9rem",
              borderRadius: "20px",
              fontWeight: "600",
              fontSize: "0.82rem",
            }}
          >
            {est.icono} {est.label}
          </span>
        </div>

        {/* Info */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "0.6rem",
            background: "#fafafa",
            borderRadius: "10px",
            padding: "1rem",
            marginBottom: "1rem",
          }}
        >
          {[
            {
              l: "👤 Cliente",
              v: venta.cliente_nombre || "Público en general",
            },
            { l: "💳 Método", v: venta.metodo_pago || "—" },
            { l: "📝 Notas", v: venta.notas || "—" },
          ].map((r) => (
            <div key={r.l}>
              <p
                style={{
                  margin: 0,
                  fontSize: "0.72rem",
                  color: "#aaa",
                  textTransform: "uppercase",
                  fontWeight: "600",
                }}
              >
                {r.l}
              </p>
              <p style={{ margin: 0, fontSize: "0.88rem", color: "#333" }}>
                {r.v}
              </p>
            </div>
          ))}
        </div>

        {/* Productos */}
        <p
          style={{ fontWeight: "600", color: "#1a1a2e", margin: "0 0 0.6rem" }}
        >
          📦 Productos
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
              {(venta.detalles || []).map((d, i) => (
                <tr key={i} style={{ borderTop: "1px solid #f8f8f8" }}>
                  <td style={{ padding: "0.65rem 0.8rem" }}>{d.nombre}</td>
                  <td
                    style={{ padding: "0.65rem 0.8rem", textAlign: "center" }}
                  >
                    {d.cantidad}
                  </td>
                  <td style={{ padding: "0.65rem 0.8rem" }}>
                    {formatMXN(d.precio_unitario)}
                  </td>
                  <td
                    style={{
                      padding: "0.65rem 0.8rem",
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
            fontSize: "1.15rem",
            color: "#e94560",
            marginBottom: "1.2rem",
          }}
        >
          TOTAL: {formatMXN(venta.total)}
        </div>

        <div style={{ display: "none" }}>
          <TicketPrint ref={ticketRef} venta={venta} />
        </div>

        <div style={{ display: "flex", gap: "0.7rem", flexWrap: "wrap" }}>
          <button style={s.btnPrimary} onClick={imprimir}>
            🖨️ Imprimir
          </button>
          <button style={s.btnOutline} onClick={exportPDF}>
            📄 PDF
          </button>
          {venta.estado === "completada" && !venta.esTemporal && (
            <button style={s.btnWarning} onClick={() => onCancelar(venta)}>
              ✕ Cancelar
            </button>
          )}
          <button
            style={{ ...s.btnGhost, marginLeft: "auto" }}
            onClick={onCerrar}
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Componente principal ─────────────────────────────────
export default function VentasEmpleado() {
  const { user } = useAuth();
  const [ventas, setVentas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alerta, setAlerta] = useState(null);
  const [modalNueva, setModalNueva] = useState(false);
  const [detalle, setDetalle] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [cancelando, setCancelando] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [pagina, setPagina] = useState(1);
  const cargadoRef = useRef(false);

  useEffect(() => {
    if (cargadoRef.current) return;
    cargadoRef.current = true;
    Promise.allSettled([getVentas(), getProductos()])
      .then(([vts, prods]) => {
        const misVentas = (vts.value || []).filter((v) =>
          (v.empleado_nombre || "")
            .toLowerCase()
            .includes((user?.nombre || "").toLowerCase()),
        );
        setVentas(
          misVentas.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)),
        );
        setProductos(prods.value || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const mostrarAlerta = (tipo, mensaje) => {
    setAlerta({ tipo, mensaje });
    setTimeout(() => setAlerta(null), 4000);
  };

  const filtradas = ventas.filter((v) => {
    const t = busqueda.toLowerCase();
    if (
      t &&
      !String(v.id).padStart(4, "0").includes(t) &&
      !(v.cliente_nombre || "").toLowerCase().includes(t)
    )
      return false;
    if (filtroEstado && v.estado !== filtroEstado) return false;
    return true;
  });

  const totalPags = Math.ceil(filtradas.length / ITEMS_PAG);
  const paginadas = filtradas.slice(
    (pagina - 1) * ITEMS_PAG,
    pagina * ITEMS_PAG,
  );

  const completadas = ventas.filter((v) => v.estado === "completada");
  const totalHoy = ventas
    .filter(
      (v) => v.estado === "completada" && v.fecha?.split("T")[0] === hoy(),
    )
    .reduce((a, v) => a + Number(v.total), 0);
  const totalHist = completadas.reduce((a, v) => a + Number(v.total), 0);

  const handleNuevaVenta = useCallback((nv) => {
    setVentas((prev) => [nv, ...prev]);
    setModalNueva(false);
    setDetalle(nv);
    mostrarAlerta(
      nv.esTemporal ? "warning" : "success",
      nv.esTemporal
        ? "⚠️ Venta guardada localmente"
        : `✅ Venta #${String(nv.id).padStart(4, "0")} registrada`,
    );
  }, []);

  const handleCancelar = async () => {
    if (!confirmCancel) return;
    setCancelando(true);
    try {
      await cancelarVenta(confirmCancel.id);
      setVentas((prev) =>
        prev.map((v) =>
          v.id === confirmCancel.id ? { ...v, estado: "cancelada" } : v,
        ),
      );
      if (detalle?.id === confirmCancel.id)
        setDetalle((prev) => ({ ...prev, estado: "cancelada" }));
      mostrarAlerta(
        "success",
        `✅ Venta #${String(confirmCancel.id).padStart(4, "0")} cancelada`,
      );
    } catch (err) {
      mostrarAlerta(
        "error",
        `❌ ${err.response?.data?.mensaje || "Error al cancelar"}`,
      );
    } finally {
      setCancelando(false);
      setConfirmCancel(null);
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <style>{`
        @keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin    { to { transform:rotate(360deg); } }
      `}</style>

      {/* Modal cancelar */}
      {confirmCancel && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={{ fontSize: "3rem", textAlign: "center" }}>⚠️</div>
            <h3 style={s.modalTitulo}>¿Cancelar venta?</h3>
            <p style={s.modalTexto}>
              Venta{" "}
              <strong>#{String(confirmCancel.id).padStart(4, "0")}</strong> por{" "}
              <strong style={{ color: "#e94560" }}>
                {formatMXN(confirmCancel.total)}
              </strong>
            </p>
            <div
              style={{
                background: "#fff8e1",
                border: "1px solid #fbbf24",
                borderRadius: "8px",
                padding: "0.8rem",
                margin: "1rem 0",
                fontSize: "0.85rem",
                color: "#a16207",
                textAlign: "left",
              }}
            >
              ⚠️ Esta acción no se puede deshacer.
              <br />✓ El stock será restaurado automáticamente.
            </div>
            <div
              style={{
                display: "flex",
                gap: "0.8rem",
                justifyContent: "center",
                marginTop: "1rem",
              }}
            >
              <button
                style={{
                  ...s.btnWarning,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
                onClick={handleCancelar}
                disabled={cancelando}
              >
                {cancelando ? (
                  <>
                    <span style={s.spinner} />
                    Cancelando...
                  </>
                ) : (
                  "✕ Sí, cancelar"
                )}
              </button>
              <button
                style={s.btnGhost}
                onClick={() => setConfirmCancel(null)}
                disabled={cancelando}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {detalle && (
        <ModalDetalle
          venta={detalle}
          onCerrar={() => setDetalle(null)}
          onCancelar={(v) => {
            setConfirmCancel(v);
            setDetalle(null);
          }}
        />
      )}
      {modalNueva && (
        <ModalVenta
          productos={productos}
          empleadoNombre={`${user?.nombre || ""} ${user?.apellidos || ""}`.trim()}
          onGuardado={handleNuevaVenta}
          onCerrar={() => setModalNueva(false)}
        />
      )}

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
          <h2 style={{ color: "#1a1a2e", margin: 0 }}>💰 Mis ventas</h2>
          <p
            style={{ color: "#888", fontSize: "0.88rem", margin: "0.3rem 0 0" }}
          >
            Historial y registro de tus transacciones
          </p>
        </div>
        <button style={s.btnPrimary} onClick={() => setModalNueva(true)}>
          + Nueva venta
        </button>
      </div>

      {alerta && <Alert tipo={alerta.tipo} mensaje={alerta.mensaje} />}

      {/* KPIs */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg,#1a1a2e,#16213e)",
            borderRadius: "14px",
            padding: "1.3rem",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            gridColumn: "span 2",
            boxShadow: "0 4px 16px rgba(26,26,46,0.2)",
          }}
        >
          <div
            style={{
              width: "50px",
              height: "50px",
              borderRadius: "12px",
              background: "rgba(255,255,255,0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.5rem",
            }}
          >
            💰
          </div>
          <div>
            <p
              style={{
                margin: 0,
                fontSize: "1.7rem",
                fontWeight: "700",
                color: "white",
              }}
            >
              {totalHoy > 0 ? formatMXN(totalHoy) : "Sin ventas hoy"}
            </p>
            <p
              style={{
                margin: 0,
                color: "rgba(255,255,255,0.6)",
                fontSize: "0.82rem",
              }}
            >
              Mis ventas hoy
            </p>
          </div>
        </div>
        {[
          {
            icon: "📈",
            label: "Total histórico",
            value: formatMXN(totalHist),
            color: "#4f46e5",
          },
          {
            icon: "✅",
            label: "Completadas",
            value: completadas.length,
            color: "#059669",
          },
          {
            icon: "✕",
            label: "Canceladas",
            value: ventas.filter((v) => v.estado === "cancelada").length,
            color: "#e94560",
          },
        ].map((t) => (
          <div
            key={t.label}
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "1.1rem",
              display: "flex",
              alignItems: "center",
              gap: "0.9rem",
              boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                background: t.color + "18",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.2rem",
                flexShrink: 0,
              }}
            >
              {t.icon}
            </div>
            <div>
              <p
                style={{
                  margin: 0,
                  fontWeight: "700",
                  color: "#1a1a2e",
                  fontSize: "1.15rem",
                }}
              >
                {t.value}
              </p>
              <p style={{ margin: 0, color: "#888", fontSize: "0.8rem" }}>
                {t.label}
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
          display: "flex",
          gap: "1rem",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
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
            onChange={(e) => {
              setBusqueda(e.target.value);
              setPagina(1);
            }}
            placeholder="Folio o cliente..."
            style={{
              border: "none",
              outline: "none",
              width: "100%",
              fontFamily: "inherit",
              fontSize: "0.92rem",
            }}
          />
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {[
            { v: "", l: "Todas" },
            { v: "completada", l: "✓ Completadas" },
            { v: "cancelada", l: "✕ Canceladas" },
            { v: "pendiente", l: "⏳ Pendientes" },
          ].map((f) => (
            <button
              key={f.v}
              onClick={() => {
                setFiltroEstado(f.v);
                setPagina(1);
              }}
              style={{
                padding: "0.4rem 0.9rem",
                borderRadius: "20px",
                border: "1px solid",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "0.83rem",
                transition: "all 0.15s",
                background: filtroEstado === f.v ? "#e94560" : "white",
                color: filtroEstado === f.v ? "white" : "#555",
                borderColor: filtroEstado === f.v ? "#e94560" : "#ddd",
              }}
            >
              {f.l}
            </button>
          ))}
        </div>
        {(busqueda || filtroEstado) && (
          <button
            style={{
              ...s.btnGhost,
              fontSize: "0.82rem",
              padding: "0.4rem 0.8rem",
            }}
            onClick={() => {
              setBusqueda("");
              setFiltroEstado("");
              setPagina(1);
            }}
          >
            ✕ Limpiar
          </button>
        )}
      </div>

      {/* Tabla */}
      {ventas.length === 0 ? (
        <div style={s.vacio}>
          <p style={{ fontSize: "3.5rem", margin: 0 }}>🧾</p>
          <h3 style={{ color: "#1a1a2e", margin: "0.8rem 0 0.4rem" }}>
            No tienes ventas registradas
          </h3>
          <p style={{ color: "#888", margin: "0 0 1.5rem" }}>
            Registra tu primera venta
          </p>
          <button style={s.btnPrimary} onClick={() => setModalNueva(true)}>
            + Nueva venta
          </button>
        </div>
      ) : filtradas.length === 0 ? (
        <div style={s.vacio}>
          <p style={{ fontSize: "2.5rem", margin: 0 }}>🔍</p>
          <p style={{ color: "#888", margin: "0.8rem 0 1rem" }}>
            Sin resultados con los filtros aplicados
          </p>
          <button
            style={s.btnOutline}
            onClick={() => {
              setBusqueda("");
              setFiltroEstado("");
            }}
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <>
          <div
            style={{
              background: "white",
              borderRadius: "12px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
              overflowX: "auto",
              animation: "fadeIn 0.3s ease",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr
                  style={{
                    borderBottom: "2px solid #f0f0f0",
                    background: "#fafafa",
                  }}
                >
                  {[
                    "#Folio",
                    "📅 Fecha",
                    "👤 Cliente",
                    "📦 Art.",
                    "💰 Total",
                    "💳 Método",
                    "Estado",
                    "Acciones",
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
                {paginadas.map((v) => {
                  const est = estadoStyle[v.estado] || estadoStyle.pendiente;
                  return (
                    <tr
                      key={v.id}
                      style={{ borderBottom: "1px solid #f8f8f8" }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background = "#f8f8ff")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "white")
                      }
                    >
                      <td style={{ padding: "0.9rem 1rem" }}>
                        <span
                          style={{
                            background: "#f0f0f8",
                            color: "#4f46e5",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "0.82rem",
                            fontWeight: "700",
                          }}
                        >
                          #{String(v.id).padStart(4, "0")}
                        </span>
                        {v.esTemporal && (
                          <span
                            style={{
                              marginLeft: "4px",
                              color: "#f59e0b",
                              fontSize: "0.72rem",
                            }}
                            title="Sin guardar"
                          >
                            ⚠
                          </span>
                        )}
                      </td>
                      <td
                        style={{
                          padding: "0.9rem 1rem",
                          fontSize: "0.83rem",
                          color: "#555",
                        }}
                      >
                        {formatFecha(v.fecha)}
                      </td>
                      <td
                        style={{
                          padding: "0.9rem 1rem",
                          fontSize: "0.88rem",
                          fontWeight: "500",
                        }}
                      >
                        {v.cliente_nombre || "Público"}
                      </td>
                      <td
                        style={{ padding: "0.9rem 1rem", textAlign: "center" }}
                      >
                        <span
                          style={{
                            background: "#f0f0f8",
                            color: "#4f46e5",
                            padding: "2px 8px",
                            borderRadius: "10px",
                            fontSize: "0.82rem",
                            fontWeight: "600",
                          }}
                        >
                          {(v.detalles || []).length}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "0.9rem 1rem",
                          fontWeight: "700",
                          color: v.estado === "cancelada" ? "#aaa" : "#1a1a2e",
                        }}
                      >
                        {v.estado === "cancelada" ? (
                          <s>{formatMXN(v.total)}</s>
                        ) : (
                          formatMXN(v.total)
                        )}
                      </td>
                      <td
                        style={{
                          padding: "0.9rem 1rem",
                          fontSize: "0.85rem",
                          color: "#666",
                        }}
                      >
                        {v.metodo_pago || "—"}
                      </td>
                      <td style={{ padding: "0.9rem 1rem" }}>
                        <span
                          style={{
                            background: est.bg,
                            color: est.color,
                            padding: "0.25rem 0.7rem",
                            borderRadius: "20px",
                            fontSize: "0.78rem",
                            fontWeight: "600",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {est.icono} {est.label}
                        </span>
                      </td>
                      <td style={{ padding: "0.9rem 1rem" }}>
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <button
                            style={{
                              background: "#f0f0f8",
                              color: "#4f46e5",
                              border: "none",
                              padding: "0.35rem 0.7rem",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontWeight: "600",
                              fontSize: "0.82rem",
                            }}
                            onClick={() => setDetalle(v)}
                          >
                            👁️ Ver
                          </button>
                          {v.estado === "completada" && !v.esTemporal && (
                            <button
                              style={{
                                background: "#fff0f0",
                                color: "#e94560",
                                border: "none",
                                padding: "0.35rem 0.6rem",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontWeight: "700",
                                fontSize: "0.82rem",
                              }}
                              onClick={() => setConfirmCancel(v)}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          {totalPags > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "1rem",
                padding: "0.8rem 1rem",
                background: "white",
                borderRadius: "10px",
                boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
              }}
            >
              <span style={{ fontSize: "0.85rem", color: "#888" }}>
                {(pagina - 1) * ITEMS_PAG + 1}–
                {Math.min(pagina * ITEMS_PAG, filtradas.length)} de{" "}
                {filtradas.length}
              </span>
              <div style={{ display: "flex", gap: "0.4rem" }}>
                {[
                  { l: "«", a: () => setPagina(1), dis: pagina === 1 },
                  {
                    l: "‹",
                    a: () => setPagina((p) => p - 1),
                    dis: pagina === 1,
                  },
                  {
                    l: "›",
                    a: () => setPagina((p) => p + 1),
                    dis: pagina === totalPags,
                  },
                  {
                    l: "»",
                    a: () => setPagina(totalPags),
                    dis: pagina === totalPags,
                  },
                ].map((b) => (
                  <button
                    key={b.l}
                    onClick={b.a}
                    disabled={b.dis}
                    style={{
                      width: "34px",
                      height: "34px",
                      background: "white",
                      border: "1px solid #ddd",
                      borderRadius: "6px",
                      cursor: b.dis ? "default" : "pointer",
                      fontWeight: "600",
                      fontSize: "0.88rem",
                      opacity: b.dis ? 0.4 : 1,
                    }}
                  >
                    {b.l}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const s = {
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
    maxWidth: "420px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
    maxHeight: "92vh",
    overflowY: "auto",
  },
  modalTitulo: {
    color: "#1a1a2e",
    textAlign: "center",
    margin: "0.8rem 0 0.4rem",
  },
  modalTexto: { color: "#555", textAlign: "center", fontSize: "0.95rem" },
  btnX: {
    background: "#f5f5f5",
    border: "none",
    borderRadius: "8px",
    width: "32px",
    height: "32px",
    cursor: "pointer",
    fontSize: "1rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  errorBox: {
    background: "#ffebee",
    color: "#c62828",
    padding: "0.7rem 1rem",
    borderRadius: "8px",
    marginBottom: "1rem",
    fontSize: "0.88rem",
  },
  dropdown: {
    position: "absolute",
    zIndex: 20,
    background: "white",
    border: "1px solid #eee",
    borderRadius: "10px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
    width: "100%",
    marginTop: "2px",
    overflow: "hidden",
  },
  dropItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0.8rem 1rem",
    cursor: "pointer",
    fontSize: "0.9rem",
    borderBottom: "1px solid #f8f8f8",
    transition: "background 0.15s",
  },
  itemRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.8rem",
    padding: "0.7rem 1rem",
    borderBottom: "1px solid #f8f8f8",
  },
  btnCant: {
    width: "28px",
    height: "28px",
    border: "1px solid #e0e0e0",
    borderRadius: "6px",
    cursor: "pointer",
    background: "white",
    fontWeight: "700",
    fontSize: "1rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  campo: { display: "flex", flexDirection: "column", gap: "0.4rem" },
  label: { fontSize: "0.85rem", fontWeight: "600", color: "#555" },
  input: {
    padding: "0.7rem 0.9rem",
    border: "1px solid #ddd",
    borderRadius: "8px",
    fontSize: "0.92rem",
    fontFamily: "inherit",
    boxSizing: "border-box",
    width: "100%",
  },
  select: {
    padding: "0.7rem 0.9rem",
    border: "1px solid #ddd",
    borderRadius: "8px",
    fontSize: "0.92rem",
    fontFamily: "inherit",
    background: "white",
    width: "100%",
  },
  btnPrimary: {
    background: "#e94560",
    color: "white",
    border: "none",
    padding: "0.75rem 1.4rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.95rem",
  },
  btnOutline: {
    background: "transparent",
    border: "1px solid #e94560",
    color: "#e94560",
    padding: "0.6rem 1rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.88rem",
  },
  btnWarning: {
    background: "#fff8e1",
    color: "#a16207",
    border: "1px solid #fbbf24",
    padding: "0.6rem 1.2rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  },
  btnGhost: {
    background: "#f5f5f5",
    color: "#666",
    border: "none",
    padding: "0.6rem 1rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "500",
  },
  spinner: {
    display: "inline-block",
    width: "14px",
    height: "14px",
    border: "2px solid rgba(255,255,255,0.3)",
    borderTop: "2px solid white",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  vacio: {
    background: "white",
    borderRadius: "12px",
    padding: "3rem",
    textAlign: "center",
    boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
  },
};
