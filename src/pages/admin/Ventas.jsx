import { useState, useEffect, useRef, useCallback, forwardRef } from "react";
import {
  getVentas,
  crearVenta,
  cancelarVenta,
} from "../../services/ventaService";
import { getProductos } from "../../services/productoService";
import { getEmpleados } from "../../services/empleadoService";
import { formatMXN } from "../../utils/formatCurrency";
import { useReactToPrint } from "react-to-print";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Alert from "../../components/common/Alert";
import Loader from "../../components/common/Loader";

// ── Utilidades ───────────────────────────────────────────
// FIX 11: Parsear fecha como local (no UTC) para evitar desfase de zona horaria en México (UTC-6)
const parseFechaLocal = (f) => {
  if (!f) return new Date();
  // Si tiene hora, usamos directamente; si es solo fecha, la parseamos como local
  if (f.includes("T")) return new Date(f);
  const [y, m, d] = f.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const hoy = () => new Date().toISOString().split("T")[0];
const ayer = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
};
const fechaDesde = (dias) => {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return d.toISOString().split("T")[0];
};
const inicioMes = () => {
  const d = new Date();
  d.setDate(1);
  return d.toISOString().split("T")[0];
};

const formatFecha = (f) =>
  parseFechaLocal(f).toLocaleString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// FIX 13: Función para escapar campos CSV correctamente
const escaparCSV = (valor) => {
  const str = String(valor ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const METODOS_PAGO = ["Efectivo", "Tarjeta", "Transferencia", "Vale"];
const FILTROS_FECHA = [
  { value: "todo", label: "Todas las fechas" },
  { value: "hoy", label: "Hoy" },
  { value: "ayer", label: "Ayer" },
  { value: "semana", label: "Últimos 7 días" },
  { value: "mes", label: "Este mes" },
  { value: "30dias", label: "Últimos 30 días" },
];
const ITEMS_POR_PAGINA = 10;
const MAX_CARACTERES_CLIENTE = 80;
const MAX_CARACTERES_NOTAS = 200;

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
// FIX 1: Envolver en forwardRef para que useReactToPrint pueda acceder al DOM
const TicketImprimible = forwardRef(({ venta }, ref) => {
  if (!venta) return null;
  return (
    <div
      ref={ref}
      style={{
        fontFamily: "monospace",
        maxWidth: "320px",
        margin: "0 auto",
        padding: "1rem",
        fontSize: "12px",
      }}
    >
      <h2 style={{ textAlign: "center", margin: "0 0 0.3rem" }}>
        ✏️ PropapeWeb
      </h2>
      <p
        style={{
          textAlign: "center",
          margin: 0,
          fontSize: "11px",
          color: "#666",
        }}
      >
        Ticket de Venta
      </p>
      <div style={{ borderTop: "1px dashed #000", margin: "0.5rem 0" }} />
      <p>
        <b>Folio:</b> #{String(venta.id).padStart(4, "0")}
      </p>
      <p>
        <b>Fecha:</b> {formatFecha(venta.fecha)}
      </p>
      <p>
        <b>Cliente:</b> {venta.cliente_nombre || "Público en general"}
      </p>
      <p>
        <b>Empleado:</b> {venta.empleado_nombre || "—"}
      </p>
      <p>
        <b>Método:</b> {venta.metodo_pago || "—"}
      </p>
      <div style={{ borderTop: "1px dashed #000", margin: "0.5rem 0" }} />
      <table style={{ width: "100%", fontSize: "11px" }}>
        <thead>
          <tr>
            <th style={{ textAlign: "left" }}>Producto</th>
            <th style={{ textAlign: "center" }}>Cant</th>
            <th style={{ textAlign: "right" }}>Sub</th>
          </tr>
        </thead>
        <tbody>
          {(venta.detalles || []).map((d, i) => (
            <tr key={i}>
              <td>{d.nombre}</td>
              <td style={{ textAlign: "center" }}>
                {d.cantidad} x ${Number(d.precio_unitario).toFixed(2)}
              </td>
              <td style={{ textAlign: "right" }}>
                ${Number(d.subtotal).toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ borderTop: "1px dashed #000", margin: "0.5rem 0" }} />
      <p style={{ textAlign: "center", fontWeight: "bold", fontSize: "15px" }}>
        TOTAL: ${Number(venta.total).toFixed(2)} MXN
      </p>
      <div style={{ borderTop: "1px dashed #000", margin: "0.5rem 0" }} />
      <p style={{ textAlign: "center", fontSize: "11px" }}>
        ¡Gracias por su compra!
      </p>
    </div>
  );
});
TicketImprimible.displayName = "TicketImprimible";

// ── Modal detalle ────────────────────────────────────────
const ModalDetalle = ({ venta, onCerrar, onCancelar }) => {
  const ticketRef = useRef(null);

  // FIX 5: API moderna de useReactToPrint usa contentRef
  const imprimirTicket = useReactToPrint({
    contentRef: ticketRef,
    documentTitle: `Ticket-${venta?.id}`,
  });

  const exportarPDFVenta = () => {
    if (!venta) return;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    doc.setFillColor(26, 26, 46);
    doc.rect(0, 0, 210, 28, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text("✏️  PropapeWeb — Ticket de Venta", 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(100);
    const info = [
      [
        `Folio: #${String(venta.id).padStart(4, "0")}`,
        `Fecha: ${formatFecha(venta.fecha)}`,
      ],
      [
        `Cliente: ${venta.cliente_nombre || "Público en general"}`,
        `Empleado: ${venta.empleado_nombre || "—"}`,
      ],
      [
        `Método de pago: ${venta.metodo_pago || "—"}`,
        `Estado: ${venta.estado}`,
      ],
    ];
    let y = 36;
    info.forEach(([izq, der]) => {
      doc.text(izq, 14, y);
      doc.text(der, 110, y);
      y += 6;
    });
    autoTable(doc, {
      startY: y + 4,
      head: [["Producto", "Cantidad", "Precio unitario", "Subtotal"]],
      body: (venta.detalles || []).map((d) => [
        d.nombre,
        d.cantidad,
        formatMXN(d.precio_unitario),
        formatMXN(d.subtotal),
      ]),
      styles: { fontSize: 10 },
      headStyles: { fillColor: [26, 26, 46] },
      alternateRowStyles: { fillColor: [248, 248, 255] },
    });
    const finalY = doc.lastAutoTable.finalY + 8;
    doc.setFontSize(14);
    doc.setTextColor(233, 69, 96);
    doc.text(`TOTAL: ${formatMXN(venta.total)}`, 14, finalY);
    doc.save(`ticket-venta-${String(venta.id).padStart(4, "0")}.pdf`);
  };

  if (!venta) return null;
  const est = estadoStyle[venta.estado] || estadoStyle.pendiente;

  return (
    <div style={s.overlay}>
      <div style={{ ...s.modal, maxWidth: "600px" }}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "1.5rem",
          }}
        >
          <div>
            <h3 style={{ margin: 0, color: "#1a1a2e", fontSize: "1.2rem" }}>
              🧾 Venta #{String(venta.id).padStart(4, "0")}
              {venta.esTemporal && (
                <span
                  style={{
                    marginLeft: "8px",
                    fontSize: "0.7rem",
                    background: "#fff8e1",
                    color: "#a16207",
                    padding: "2px 8px",
                    borderRadius: "10px",
                  }}
                >
                  Sin guardar
                </span>
              )}
            </h3>
            <p
              style={{
                margin: "0.3rem 0 0",
                color: "#888",
                fontSize: "0.85rem",
              }}
            >
              {formatFecha(venta.fecha)}
            </p>
          </div>
          <span
            style={{
              background: est.bg,
              color: est.color,
              padding: "0.35rem 1rem",
              borderRadius: "20px",
              fontWeight: "600",
              fontSize: "0.85rem",
            }}
          >
            {est.icono} {est.label}
          </span>
        </div>

        {/* Info grid */}
        <div style={s.detalleGrid}>
          {[
            {
              label: "👤 Cliente",
              value: venta.cliente_nombre || "Público en general",
            },
            { label: "👷 Empleado", value: venta.empleado_nombre || "—" },
            { label: "💳 Método", value: venta.metodo_pago || "—" },
            { label: "📝 Notas", value: venta.notas || "—" },
          ].map((r) => (
            <div key={r.label} style={s.detalleItem}>
              <span style={s.detalleLabel}>{r.label}</span>
              <span style={s.detalleValor}>{r.value}</span>
            </div>
          ))}
        </div>

        {/* Productos */}
        <div style={{ marginTop: "1.2rem" }}>
          <p
            style={{
              fontWeight: "600",
              color: "#1a1a2e",
              marginBottom: "0.8rem",
            }}
          >
            📦 Productos vendidos
          </p>
          <div
            style={{
              border: "1px solid #f0f0f0",
              borderRadius: "10px",
              overflow: "hidden",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "0.88rem",
              }}
            >
              <thead>
                <tr
                  style={{
                    background: "#fafafa",
                    borderBottom: "2px solid #f0f0f0",
                  }}
                >
                  <th style={s.thDet}>Producto</th>
                  <th style={{ ...s.thDet, textAlign: "center" }}>Cant.</th>
                  <th style={{ ...s.thDet, textAlign: "right" }}>Precio</th>
                  <th style={{ ...s.thDet, textAlign: "right" }}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {(venta.detalles || []).map((d, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #f8f8f8" }}>
                    <td style={s.tdDet}>{d.nombre}</td>
                    <td style={{ ...s.tdDet, textAlign: "center" }}>
                      {d.cantidad}
                    </td>
                    <td style={{ ...s.tdDet, textAlign: "right" }}>
                      {formatMXN(d.precio_unitario)}
                    </td>
                    <td
                      style={{
                        ...s.tdDet,
                        textAlign: "right",
                        fontWeight: "600",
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
              marginTop: "0.8rem",
              paddingTop: "0.8rem",
              borderTop: "2px solid #f0f0f0",
            }}
          >
            <span
              style={{
                fontSize: "1.3rem",
                fontWeight: "700",
                color: "#e94560",
              }}
            >
              TOTAL: {formatMXN(venta.total)}
            </span>
          </div>
        </div>

        {/* Ticket oculto para impresión */}
        <div style={{ display: "none" }}>
          <TicketImprimible ref={ticketRef} venta={venta} />
        </div>

        {/* Botones */}
        <div
          style={{
            display: "flex",
            gap: "0.8rem",
            marginTop: "1.5rem",
            flexWrap: "wrap",
          }}
        >
          <button style={s.btnPrimary} onClick={imprimirTicket}>
            🖨️ Imprimir ticket
          </button>
          <button style={s.btnOutline} onClick={exportarPDFVenta}>
            📄 PDF
          </button>
          {venta.estado === "completada" && !venta.esTemporal && (
            <button style={s.btnWarning} onClick={() => onCancelar(venta)}>
              ✕ Cancelar venta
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

// ── Modal nueva venta ────────────────────────────────────
const ModalNuevaVenta = ({ productos, empleados, onGuardado, onCerrar }) => {
  const [items, setItems] = useState([]);
  const [buscarProd, setBuscarProd] = useState("");
  const [cliente, setCliente] = useState("");
  const [empleadoSel, setEmpleadoSel] = useState("");
  const [metodo, setMetodo] = useState("Efectivo");
  const [notas, setNotas] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [showDrop, setShowDrop] = useState(false);
  const inputRef = useRef(null);

  const prodsFiltrados = productos
    .filter(
      (p) =>
        p.nombre.toLowerCase().includes(buscarProd.toLowerCase()) &&
        p.activo !== false &&
        p.stock > 0,
    )
    .slice(0, 6);

  const agregarItem = (prod) => {
    setError("");
    setItems((prev) => {
      const existe = prev.find((i) => i.id === prod.id);
      if (existe) {
        if (existe.cantidad >= prod.stock) {
          setError(
            `Stock insuficiente para "${prod.nombre}" (máx: ${prod.stock})`,
          );
          return prev;
        }
        return prev.map((i) =>
          i.id === prod.id ? { ...i, cantidad: i.cantidad + 1 } : i,
        );
      }
      return [...prev, { ...prod, cantidad: 1 }];
    });
    setBuscarProd("");
    setShowDrop(false);
    inputRef.current?.focus();
  };

  const cambiarCantidad = (id, cantidad) => {
    const prod = productos.find((p) => p.id === id);
    if (prod && cantidad > prod.stock) {
      setError(`Stock insuficiente para "${prod.nombre}" (máx: ${prod.stock})`);
      return;
    }
    setError("");
    if (cantidad <= 0)
      return setItems((prev) => prev.filter((i) => i.id !== id));
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, cantidad } : i)));
  };

  const total = items.reduce(
    (acc, i) => acc + Number(i.precio) * i.cantidad,
    0,
  );

  const handleGuardar = async () => {
    if (items.length === 0) {
      setError("Agrega al menos un producto");
      return;
    }
    setGuardando(true);
    setError("");
    try {
      // FIX 6: Incluir empleado_id cuando esté disponible, además del nombre
      const empleadoObj = empleados.find(
        (e) => `${e.nombre} ${e.apellidos || ""}`.trim() === empleadoSel,
      );

      const payload = {
        items: items.map((i) => ({
          producto_id: i.id,
          cantidad: i.cantidad,
          precio_unitario: Number(i.precio),
        })),
        notas,
        metodo_pago: metodo,
        cliente_nombre: cliente.trim() || "Público en general",
        empleado_nombre: empleadoSel || "Admin",
        ...(empleadoObj?.id && { empleado_id: empleadoObj.id }),
      };

      let ventaCreada;
      try {
        const res = await crearVenta(payload);
        ventaCreada = {
          id: res.venta_id,
          fecha: new Date().toISOString(),
          cliente_nombre: cliente.trim() || "Público en general",
          empleado_nombre: empleadoSel || "Admin",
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
      } catch (backendErr) {
        const msg = backendErr.response?.data?.mensaje || "";
        if (msg.toLowerCase().includes("stock")) {
          setError(`❌ ${msg}`);
          setGuardando(false);
          return;
        }
        // Modo sin conexión: guardado temporal
        ventaCreada = {
          id: `temp_${Date.now()}`,
          fecha: new Date().toISOString(),
          cliente_nombre: cliente.trim() || "Público en general",
          empleado_nombre: empleadoSel || "Admin",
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
      onGuardado(ventaCreada);
    } catch (err) {
      setError(err.response?.data?.mensaje || "Error al registrar la venta");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div style={s.overlay}>
      <div style={{ ...s.modal, maxWidth: "680px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1.5rem",
          }}
        >
          <h3 style={{ margin: 0, color: "#1a1a2e" }}>➕ Nueva venta</h3>
          <button style={s.btnGhost} onClick={onCerrar}>
            ✕
          </button>
        </div>

        {error && (
          <div
            style={{
              background: "#ffebee",
              color: "#c62828",
              padding: "0.75rem 1rem",
              borderRadius: "8px",
              marginBottom: "1rem",
              fontSize: "0.88rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* Buscador de productos */}
        <div style={{ marginBottom: "1rem", position: "relative" }}>
          <label style={s.label}>🔍 Buscar y agregar producto</label>
          <input
            ref={inputRef}
            value={buscarProd}
            onChange={(e) => {
              setBuscarProd(e.target.value);
              setShowDrop(true);
            }}
            onFocus={() => setShowDrop(true)}
            onBlur={() => setTimeout(() => setShowDrop(false), 200)}
            placeholder="Escribe el nombre del producto..."
            style={{ ...s.input, fontSize: "1rem", padding: "0.85rem 1rem" }}
            autoComplete="off"
          />
          {showDrop && buscarProd && (
            <div style={s.dropdownProds}>
              {prodsFiltrados.length > 0 ? (
                prodsFiltrados.map((p) => (
                  <div
                    key={p.id}
                    style={s.dropdownItem}
                    onMouseDown={() => agregarItem(p)}
                  >
                    <div>
                      <span style={{ fontWeight: "600", color: "#1a1a2e" }}>
                        {p.nombre}
                      </span>
                      <div
                        style={{
                          fontSize: "0.78rem",
                          color: "#888",
                          marginTop: "2px",
                        }}
                      >
                        Stock disponible:{" "}
                        <b
                          style={{
                            color: p.stock <= 5 ? "#e94560" : "#059669",
                          }}
                        >
                          {p.stock}
                        </b>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div
                        style={{
                          fontWeight: "700",
                          color: "#e94560",
                          fontSize: "1rem",
                        }}
                      >
                        {formatMXN(p.precio)}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "#aaa" }}>
                        {p.categoria_nombre || ""}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div
                  style={{
                    padding: "1rem",
                    textAlign: "center",
                    color: "#aaa",
                  }}
                >
                  Sin resultados disponibles
                </div>
              )}
            </div>
          )}
        </div>

        {/* Items en carrito */}
        {items.length > 0 ? (
          <div style={{ marginBottom: "1.2rem" }}>
            <p
              style={{
                fontWeight: "600",
                color: "#1a1a2e",
                fontSize: "0.9rem",
                marginBottom: "0.6rem",
              }}
            >
              🛒 Productos en la venta ({items.length})
            </p>
            <div
              style={{
                border: "1px solid #f0f0f0",
                borderRadius: "10px",
                overflow: "hidden",
              }}
            >
              {items.map((item) => (
                <div key={item.id} style={s.itemVenta}>
                  <div style={{ flex: 1 }}>
                    <p
                      style={{
                        margin: 0,
                        fontWeight: "600",
                        fontSize: "0.92rem",
                        color: "#1a1a2e",
                      }}
                    >
                      {item.nombre}
                    </p>
                    <p
                      style={{ margin: 0, fontSize: "0.78rem", color: "#888" }}
                    >
                      {formatMXN(item.precio)} por unidad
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
                      onClick={() =>
                        cambiarCantidad(item.id, item.cantidad - 1)
                      }
                    >
                      −
                    </button>
                    <span
                      style={{
                        minWidth: "28px",
                        textAlign: "center",
                        fontWeight: "700",
                        fontSize: "1rem",
                      }}
                    >
                      {item.cantidad}
                    </span>
                    <button
                      style={s.btnCant}
                      onClick={() =>
                        cambiarCantidad(item.id, item.cantidad + 1)
                      }
                    >
                      +
                    </button>
                  </div>
                  <span
                    style={{
                      minWidth: "88px",
                      textAlign: "right",
                      color: "#e94560",
                      fontWeight: "700",
                    }}
                  >
                    {formatMXN(Number(item.precio) * item.cantidad)}
                  </span>
                  <button
                    onClick={() => {
                      setItems((prev) => prev.filter((i) => i.id !== item.id));
                      setError("");
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#ccc",
                      fontSize: "1.1rem",
                      padding: "0 4px",
                      lineHeight: 1,
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            {/* Total destacado */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "0.8rem",
                padding: "0.9rem 1rem",
                background: "linear-gradient(135deg, #1a1a2e, #16213e)",
                borderRadius: "10px",
                color: "white",
              }}
            >
              <span style={{ fontSize: "0.9rem", opacity: 0.8 }}>
                {items.reduce((a, i) => a + i.cantidad, 0)} artículo(s)
              </span>
              <span
                style={{
                  fontSize: "1.4rem",
                  fontWeight: "700",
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
              padding: "1.5rem",
              textAlign: "center",
              background: "#fafafa",
              borderRadius: "10px",
              marginBottom: "1rem",
              border: "2px dashed #e8e8e8",
            }}
          >
            <p style={{ fontSize: "2rem", margin: 0 }}>🛒</p>
            <p
              style={{
                color: "#aaa",
                fontSize: "0.88rem",
                margin: "0.3rem 0 0",
              }}
            >
              Busca un producto para agregarlo a la venta
            </p>
          </div>
        )}

        {/* Datos adicionales */}
        <div style={s.formGrid}>
          <div style={s.campo}>
            <label style={s.label}>
              👤 Cliente
              {/* FIX 12: Contador de caracteres para cliente */}
              <span
                style={{
                  marginLeft: "auto",
                  fontWeight: "400",
                  color:
                    cliente.length > MAX_CARACTERES_CLIENTE * 0.9
                      ? "#e94560"
                      : "#bbb",
                }}
              >
                {cliente.length}/{MAX_CARACTERES_CLIENTE}
              </span>
            </label>
            <input
              value={cliente}
              onChange={(e) =>
                setCliente(e.target.value.slice(0, MAX_CARACTERES_CLIENTE))
              }
              placeholder="Nombre del cliente (opcional)"
              style={s.input}
              maxLength={MAX_CARACTERES_CLIENTE}
            />
          </div>
          <div style={s.campo}>
            <label style={s.label}>👷 Empleado</label>
            <select
              value={empleadoSel}
              onChange={(e) => setEmpleadoSel(e.target.value)}
              style={s.select}
            >
              <option value="">Admin</option>
              {empleados.map((e) => (
                <option
                  key={e.id}
                  value={`${e.nombre} ${e.apellidos || ""}`.trim()}
                >
                  {e.nombre} {e.apellidos || ""}
                </option>
              ))}
            </select>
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
          <div style={s.campo}>
            <label
              style={{
                ...s.label,
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>📝 Notas</span>
              {/* FIX 12: Contador de caracteres para notas */}
              <span
                style={{
                  fontWeight: "400",
                  color:
                    notas.length > MAX_CARACTERES_NOTAS * 0.9
                      ? "#e94560"
                      : "#bbb",
                }}
              >
                {notas.length}/{MAX_CARACTERES_NOTAS}
              </span>
            </label>
            <input
              value={notas}
              onChange={(e) =>
                setNotas(e.target.value.slice(0, MAX_CARACTERES_NOTAS))
              }
              placeholder="Observaciones..."
              style={s.input}
              maxLength={MAX_CARACTERES_NOTAS}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.8rem", marginTop: "1.5rem" }}>
          <button
            style={{
              ...s.btnPrimary,
              flex: 1,
              opacity: guardando || items.length === 0 ? 0.6 : 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
            }}
            onClick={handleGuardar}
            disabled={guardando || items.length === 0}
          >
            {guardando ? (
              <>
                <span
                  style={{
                    display: "inline-block",
                    width: "16px",
                    height: "16px",
                    border: "2px solid rgba(255,255,255,0.3)",
                    borderTop: "2px solid white",
                    borderRadius: "50%",
                    animation: "spin 0.8s linear infinite",
                  }}
                />
                Registrando...
              </>
            ) : (
              `✅ Registrar venta · ${formatMXN(total)}`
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

// ── Componente principal ─────────────────────────────────
export default function VentasAdmin() {
  const [ventas, setVentas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [empleados, setEmpleados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alerta, setAlerta] = useState(null);
  const [ventaDetalle, setVentaDetalle] = useState(null);
  const [modalNueva, setModalNueva] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [cancelando, setCancelando] = useState(false);
  const [pagina, setPagina] = useState(1);

  // Filtros persistentes en localStorage
  const [busqueda, setBusqueda] = useState(
    () => localStorage.getItem("vf_busqueda") || "",
  );
  const [filtroFecha, setFiltroFecha] = useState(
    () => localStorage.getItem("vf_fecha") || "todo",
  );
  const [filtroEstado, setFiltroEstado] = useState(
    () => localStorage.getItem("vf_estado") || "",
  );
  const [filtroEmpleado, setFiltroEmpleado] = useState(
    () => localStorage.getItem("vf_empleado") || "",
  );

  // Persistir filtros
  useEffect(() => {
    localStorage.setItem("vf_busqueda", busqueda);
  }, [busqueda]);
  useEffect(() => {
    localStorage.setItem("vf_fecha", filtroFecha);
  }, [filtroFecha]);
  useEffect(() => {
    localStorage.setItem("vf_estado", filtroEstado);
  }, [filtroEstado]);
  useEffect(() => {
    localStorage.setItem("vf_empleado", filtroEmpleado);
  }, [filtroEmpleado]);

  // Reset paginación al filtrar
  useEffect(() => {
    setPagina(1);
  }, [busqueda, filtroFecha, filtroEstado, filtroEmpleado]);

  // FIX 9: Eliminado cargadoRef — permitir recarga correcta si el componente se remonta
  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [prods, emps] = await Promise.all([
        getProductos().catch(() => []),
        getEmpleados().catch(() => []),
      ]);
      setProductos(prods);
      setEmpleados(emps);
      try {
        const ventasData = await getVentas();
        setVentas(
          ventasData.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)),
        );
      } catch {
        setVentas([]);
      }
    } catch {
      mostrarAlerta("error", "Error al cargar los datos");
    } finally {
      setLoading(false);
    }
  };

  const mostrarAlerta = (tipo, mensaje) => {
    setAlerta({ tipo, mensaje });
    setTimeout(() => setAlerta(null), 4000);
  };

  const limpiarFiltros = () => {
    setBusqueda("");
    setFiltroFecha("todo");
    setFiltroEstado("");
    setFiltroEmpleado("");
  };

  // ── Filtrado ─────────────────────────────────────────────
  const ventasFiltradas = ventas.filter((v) => {
    const termino = busqueda.toLowerCase().trim();
    if (termino) {
      const id = String(v.id).padStart(4, "0");
      const cliente = (v.cliente_nombre || "").toLowerCase();
      // FIX 7: Búsqueda también por empleado y método de pago
      const empleado = (v.empleado_nombre || "").toLowerCase();
      const metodo = (v.metodo_pago || "").toLowerCase();
      if (
        !id.includes(termino) &&
        !cliente.includes(termino) &&
        !empleado.includes(termino) &&
        !metodo.includes(termino)
      )
        return false;
    }
    if (filtroEstado && v.estado !== filtroEstado) return false;
    if (
      filtroEmpleado &&
      !(v.empleado_nombre || "")
        .toLowerCase()
        .includes(filtroEmpleado.toLowerCase())
    )
      return false;
    if (filtroFecha !== "todo") {
      const fv = v.fecha.split("T")[0];
      if (filtroFecha === "hoy" && fv !== hoy()) return false;
      if (filtroFecha === "ayer" && fv !== ayer()) return false;
      // FIX 3: fechaDesde(6) para cubrir los últimos 7 días incluyendo hoy
      if (filtroFecha === "semana" && fv < fechaDesde(6)) return false;
      if (filtroFecha === "mes" && fv < inicioMes()) return false;
      if (filtroFecha === "30dias" && fv < fechaDesde(29)) return false;
    }
    return true;
  });

  // ── Paginación ───────────────────────────────────────────
  const totalPaginas = Math.ceil(ventasFiltradas.length / ITEMS_POR_PAGINA);
  const ventasPaginadas = ventasFiltradas.slice(
    (pagina - 1) * ITEMS_POR_PAGINA,
    pagina * ITEMS_POR_PAGINA,
  );

  // ── Estadísticas — FIX 8: excluir ventas temporales de los KPIs ──
  const completadas = ventas.filter(
    (v) => v.estado === "completada" && !v.esTemporal,
  );
  const ventasHoy = completadas.filter((v) => v.fecha.split("T")[0] === hoy());
  const totalHoy = ventasHoy.reduce((a, v) => a + Number(v.total), 0);
  const totalMes = completadas
    .filter((v) => v.fecha.split("T")[0] >= inicioMes())
    .reduce((a, v) => a + Number(v.total), 0);
  const promedio = completadas.length
    ? completadas.reduce((a, v) => a + Number(v.total), 0) / completadas.length
    : 0;
  const prodMasVendido = (() => {
    const c = {};
    // FIX 8: excluir temporales también en producto más vendido
    ventas
      .filter((v) => !v.esTemporal)
      .forEach((v) =>
        (v.detalles || []).forEach((d) => {
          c[d.nombre] = (c[d.nombre] || 0) + d.cantidad;
        }),
      );
    const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : null;
  })();

  // ── Cancelar ─────────────────────────────────────────────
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
      if (ventaDetalle?.id === confirmCancel.id)
        setVentaDetalle((prev) => ({ ...prev, estado: "cancelada" }));
      mostrarAlerta(
        "success",
        `✅ Venta #${String(confirmCancel.id).padStart(4, "0")} cancelada — stock restaurado`,
      );
      // FIX 10: Ajustar página si la cancelación deja la página actual vacía
      setPagina((p) => {
        const nuevasFiltradas = ventasFiltradas.filter(
          (v) => v.id !== confirmCancel.id || filtroEstado === "cancelada",
        );
        const nuevoTotal =
          Math.ceil(nuevasFiltradas.length / ITEMS_POR_PAGINA) || 1;
        return Math.min(p, nuevoTotal);
      });
    } catch (err) {
      mostrarAlerta(
        "error",
        `❌ ${err.response?.data?.mensaje || "Error al cancelar la venta en el servidor"}`,
      );
    } finally {
      setCancelando(false);
      setConfirmCancel(null);
    }
  };

  const handleNuevaVenta = useCallback((nv) => {
    setVentas((prev) => [nv, ...prev]);
    setModalNueva(false);
    setVentaDetalle(nv);
    mostrarAlerta(
      nv.esTemporal ? "warning" : "success",
      nv.esTemporal
        ? "⚠️ Venta guardada localmente (sin conexión al backend)"
        : `✅ Venta #${String(nv.id).padStart(4, "0")} registrada en la base de datos`,
    );
  }, []);

  // ── Exportar CSV — FIX 13: escapar campos correctamente ──
  const exportarCSV = () => {
    const cab = [
      "Folio",
      "Fecha",
      "Cliente",
      "Empleado",
      "Artículos",
      "Total",
      "Método",
      "Estado",
    ];
    const fils = ventasFiltradas.map((v) => [
      escaparCSV(`#${String(v.id).padStart(4, "0")}`),
      escaparCSV(formatFecha(v.fecha)),
      escaparCSV(v.cliente_nombre || "Público"),
      escaparCSV(v.empleado_nombre || "—"),
      escaparCSV((v.detalles || []).length),
      escaparCSV(Number(v.total).toFixed(2)),
      escaparCSV(v.metodo_pago || "—"),
      escaparCSV(v.estado),
    ]);
    const csv = [cab.map(escaparCSV), ...fils]
      .map((r) => r.join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ventas_${hoy()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Exportar PDF ─────────────────────────────────────────
  const exportarPDF = () => {
    const doc = new jsPDF({
      unit: "mm",
      format: "a4",
      orientation: "landscape",
    });
    doc.setFillColor(26, 26, 46);
    doc.rect(0, 0, 297, 22, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text("PropapeWeb — Reporte de Ventas", 14, 14);
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text(
      `Generado: ${new Date().toLocaleString("es-MX")} | Registros: ${ventasFiltradas.length}`,
      14,
      28,
    );
    const totalGen = ventasFiltradas
      .filter((v) => v.estado === "completada" && !v.esTemporal)
      .reduce((a, v) => a + Number(v.total), 0);
    doc.text(`Total general (completadas): ${formatMXN(totalGen)}`, 14, 33);
    autoTable(doc, {
      startY: 38,
      head: [
        [
          "Folio",
          "Fecha",
          "Cliente",
          "Empleado",
          "Art.",
          "Total",
          "Método",
          "Estado",
        ],
      ],
      body: ventasFiltradas.map((v) => [
        `#${String(v.id).padStart(4, "0")}`,
        formatFecha(v.fecha),
        v.cliente_nombre || "Público",
        v.empleado_nombre || "—",
        (v.detalles || []).length,
        formatMXN(v.total),
        v.metodo_pago || "—",
        v.estado,
      ]),
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [26, 26, 46] },
      alternateRowStyles: { fillColor: [248, 248, 255] },
      columnStyles: { 5: { fontStyle: "bold" } },
    });
    doc.save(`reporte-ventas-${hoy()}.pdf`);
  };

  if (loading) return <Loader />;

  const hayFiltros =
    busqueda || filtroFecha !== "todo" || filtroEstado || filtroEmpleado;
  const empleadosUnicos = [
    ...new Set(ventas.map((v) => v.empleado_nombre).filter(Boolean)),
  ];

  return (
    <div>
      <style>{`
        @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes fadeIn  { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      {/* ── Modal cancelar ── */}
      {confirmCancel && (
        <div style={s.overlay}>
          <div style={{ ...s.modal, maxWidth: "440px" }}>
            <div style={{ fontSize: "3rem", textAlign: "center" }}>⚠️</div>
            <h3 style={s.modalTitulo}>¿Cancelar esta venta?</h3>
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
                padding: "0.8rem 1rem",
                margin: "1rem 0",
                textAlign: "left",
              }}
            >
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#a16207" }}>
                ⚠️ <strong>Esta acción no se puede deshacer.</strong>
                <br />
                ✓ El stock de los productos será restaurado automáticamente.
                <br />✓ La venta quedará marcada como &quot;cancelada&quot;
                permanentemente.
              </p>
            </div>
            <div style={s.modalBtns}>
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
                    <span
                      style={{
                        display: "inline-block",
                        width: "14px",
                        height: "14px",
                        border: "2px solid rgba(160,102,7,0.3)",
                        borderTop: "2px solid #a16207",
                        borderRadius: "50%",
                        animation: "spin 0.8s linear infinite",
                      }}
                    />{" "}
                    Cancelando...
                  </>
                ) : (
                  "✕ Sí, cancelar venta"
                )}
              </button>
              <button
                style={s.btnGhost}
                onClick={() => setConfirmCancel(null)}
                disabled={cancelando}
              >
                No, mantener
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modales ── */}
      {ventaDetalle && (
        <ModalDetalle
          venta={ventaDetalle}
          onCerrar={() => setVentaDetalle(null)}
          onCancelar={(v) => {
            setConfirmCancel(v);
            setVentaDetalle(null);
          }}
        />
      )}
      {modalNueva && (
        <ModalNuevaVenta
          productos={productos}
          empleados={empleados}
          onGuardado={handleNuevaVenta}
          onCerrar={() => setModalNueva(false)}
        />
      )}

      {/* ── Encabezado ── */}
      <div style={s.header}>
        <div>
          <h2 style={s.titulo}>💰 Ventas</h2>
          <p style={s.subtitulo}>
            Historial, control y registro de transacciones
          </p>
        </div>
        <div
          style={{
            display: "flex",
            gap: "0.6rem",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <button
            style={s.btnSecundario}
            onClick={exportarCSV}
            title="Exportar a Excel/CSV"
          >
            📥 Excel/CSV
          </button>
          <button
            style={s.btnSecundario}
            onClick={exportarPDF}
            title="Exportar a PDF"
          >
            📄 PDF
          </button>
          <button
            style={{
              ...s.btnPrimary,
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.75rem 1.4rem",
            }}
            onClick={() => setModalNueva(true)}
          >
            ＋ Nueva venta
          </button>
        </div>
      </div>

      {alerta && <Alert tipo={alerta.tipo} mensaje={alerta.mensaje} />}

      {/* ── Tarjetas KPI — FIX 2: colores separados para kpiGrande (oscuro) y kpiSmall (claro) ── */}
      <div style={s.kpiGrid}>
        {/* Tarjeta grande: ventas hoy */}
        <div style={{ ...s.kpiGrande, gridColumn: "span 2" }}>
          <div
            style={{
              ...s.kpiIconDark,
              background: "#e9456028",
              width: "56px",
              height: "56px",
            }}
          >
            <span style={{ fontSize: "1.6rem" }}>💰</span>
          </div>
          <div>
            <p style={{ ...s.kpiValorDark, fontSize: "2rem" }}>
              {totalHoy > 0 ? (
                formatMXN(totalHoy)
              ) : (
                <span
                  style={{
                    color: "rgba(255,255,255,0.35)",
                    fontSize: "1.2rem",
                  }}
                >
                  Sin ventas hoy
                </span>
              )}
            </p>
            <p style={s.kpiLabelDark}>Ventas hoy</p>
            <p style={s.kpiSubDark}>
              {ventasHoy.length} transacción{ventasHoy.length !== 1 ? "es" : ""}
            </p>
          </div>
        </div>

        {/* KPIs pequeños sobre fondo blanco */}
        {[
          {
            label: "Este mes",
            value: totalMes > 0 ? formatMXN(totalMes) : "—",
            icon: "📈",
            sub: "Desde el 1° del mes",
            color: "#4f46e5",
          },
          {
            label: "Promedio/venta",
            value: promedio > 0 ? formatMXN(promedio) : "—",
            icon: "🧾",
            sub: `${completadas.length} completadas`,
            color: "#059669",
          },
          {
            label: "Más vendido",
            value: prodMasVendido || "—",
            icon: "🔥",
            sub: "Producto estrella",
            color: "#d97706",
          },
          {
            label: "Completadas",
            value: completadas.length,
            icon: "✅",
            sub: "Ventas exitosas",
            color: "#059669",
          },
          {
            label: "Canceladas",
            value: ventas.filter((v) => v.estado === "cancelada").length,
            icon: "✕",
            sub: "Ventas canceladas",
            color: "#e94560",
          },
        ].map((t) => (
          <div key={t.label} style={s.kpiSmall}>
            <div style={{ ...s.kpiIconLight, background: t.color + "18" }}>
              <span style={{ fontSize: "1.1rem" }}>{t.icon}</span>
            </div>
            <div>
              {/* FIX 2: usar colores oscuros para texto sobre fondo blanco */}
              <p
                style={{
                  ...s.kpiValorLight,
                  color: t.value === "—" ? "#ccc" : "#1a1a2e",
                }}
              >
                {t.value}
              </p>
              <p style={s.kpiLabelLight}>{t.label}</p>
              <p style={s.kpiSubLight}>{t.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filtros ── */}
      <div style={s.filtrosCard}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "1rem",
          }}
        >
          <p
            style={{
              margin: 0,
              fontWeight: "600",
              color: "#1a1a2e",
              fontSize: "0.9rem",
            }}
          >
            🔧 Filtros
          </p>
          {hayFiltros && (
            <button
              style={{
                ...s.btnGhost,
                fontSize: "0.82rem",
                padding: "0.3rem 0.8rem",
              }}
              onClick={limpiarFiltros}
            >
              ✕ Limpiar filtros
            </button>
          )}
        </div>

        {/* Filtros rápidos de fecha */}
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            marginBottom: "1rem",
          }}
        >
          {FILTROS_FECHA.map((f) => (
            <button
              key={f.value}
              onClick={() => setFiltroFecha(f.value)}
              style={{
                padding: "0.35rem 0.9rem",
                borderRadius: "20px",
                fontSize: "0.82rem",
                cursor: "pointer",
                fontWeight: "600",
                border: "1px solid",
                background: filtroFecha === f.value ? "#e94560" : "white",
                color: filtroFecha === f.value ? "white" : "#666",
                borderColor: filtroFecha === f.value ? "#e94560" : "#ddd",
                transition: "all 0.15s",
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={s.filtrosGrid}>
          <div style={s.campo}>
            <label style={s.label}>🔍 Buscar</label>
            {/* FIX 7: placeholder actualizado para reflejar campos adicionales */}
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Folio, cliente, empleado o método..."
              style={s.input}
            />
          </div>
          <div style={s.campo}>
            <label style={s.label}>📊 Estado</label>
            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              style={s.select}
            >
              <option value="">Todos los estados</option>
              <option value="completada">✓ Completada</option>
              <option value="cancelada">✕ Cancelada</option>
              <option value="pendiente">⏳ Pendiente</option>
            </select>
          </div>
          <div style={s.campo}>
            <label style={s.label}>👷 Empleado</label>
            <select
              value={filtroEmpleado}
              onChange={(e) => setFiltroEmpleado(e.target.value)}
              style={s.select}
            >
              <option value="">Todos los empleados</option>
              {empleadosUnicos.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>
          {hayFiltros && (
            <div style={{ ...s.campo, justifyContent: "flex-end" }}>
              <label style={{ ...s.label, visibility: "hidden" }}>.</label>
              <div
                style={{
                  background: "#f0f0f8",
                  padding: "0.65rem 1rem",
                  borderRadius: "8px",
                  fontSize: "0.85rem",
                  color: "#4f46e5",
                  fontWeight: "600",
                }}
              >
                {ventasFiltradas.length} resultado
                {ventasFiltradas.length !== 1 ? "s" : ""}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Tabla ── */}
      {ventas.length === 0 ? (
        <div style={s.vacio}>
          <p style={{ fontSize: "4rem", margin: 0 }}>🧾</p>
          <h3 style={{ color: "#1a1a2e", margin: "0.8rem 0 0.4rem" }}>
            No hay ventas registradas
          </h3>
          <p style={{ color: "#888", margin: "0 0 1.5rem" }}>
            Registra tu primera venta para comenzar
          </p>
          <button style={s.btnPrimary} onClick={() => setModalNueva(true)}>
            + Registrar primera venta
          </button>
        </div>
      ) : ventasFiltradas.length === 0 ? (
        <div style={s.vacio}>
          <p style={{ fontSize: "3rem", margin: 0 }}>🔍</p>
          <h3 style={{ color: "#1a1a2e", margin: "0.8rem 0 0.4rem" }}>
            Sin resultados
          </h3>
          <p style={{ color: "#888", margin: "0 0 1rem" }}>
            No hay ventas con los filtros aplicados
          </p>
          <button style={s.btnOutline} onClick={limpiarFiltros}>
            Limpiar filtros
          </button>
        </div>
      ) : (
        <>
          <div style={{ ...s.tableCard, animation: "fadeIn 0.3s ease" }}>
            <table style={s.table}>
              <thead>
                <tr style={s.thead}>
                  <th style={s.th}>#Folio</th>
                  <th style={s.th}>📅 Fecha</th>
                  <th style={s.th}>👤 Cliente</th>
                  <th style={s.th}>👷 Empleado</th>
                  <th style={{ ...s.th, textAlign: "center" }}>📦 Art.</th>
                  <th style={{ ...s.th, textAlign: "right" }}>💰 Total</th>
                  <th style={s.th}>💳 Método</th>
                  <th style={s.th}>Estado</th>
                  <th style={s.th}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {ventasPaginadas.map((v) => {
                  const est = estadoStyle[v.estado] || estadoStyle.pendiente;
                  return (
                    <tr
                      key={v.id}
                      style={s.tr}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.background = "#f8f8ff")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = "white")
                      }
                    >
                      <td style={s.td}>
                        <span style={s.folio}>
                          #{String(v.id).padStart(4, "0")}
                        </span>
                        {v.esTemporal && (
                          <span
                            title="Sin guardar en BD"
                            style={{
                              marginLeft: "4px",
                              color: "#f59e0b",
                              fontSize: "0.75rem",
                            }}
                          >
                            ⚠
                          </span>
                        )}
                      </td>
                      <td
                        style={{ ...s.td, fontSize: "0.83rem", color: "#555" }}
                      >
                        {formatFecha(v.fecha)}
                      </td>
                      <td
                        style={{
                          ...s.td,
                          fontSize: "0.88rem",
                          fontWeight: "500",
                        }}
                      >
                        {v.cliente_nombre || "Público general"}
                      </td>
                      <td
                        style={{ ...s.td, fontSize: "0.88rem", color: "#666" }}
                      >
                        {v.empleado_nombre || "—"}
                      </td>
                      <td style={{ ...s.td, textAlign: "center" }}>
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
                          ...s.td,
                          textAlign: "right",
                          fontWeight: "700",
                          fontSize: "1rem",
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
                        style={{ ...s.td, fontSize: "0.85rem", color: "#666" }}
                      >
                        {v.metodo_pago || "—"}
                      </td>
                      <td style={s.td}>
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
                      <td style={s.td}>
                        <div style={{ display: "flex", gap: "0.4rem" }}>
                          <button
                            style={s.btnVer}
                            onClick={() => setVentaDetalle(v)}
                          >
                            👁️ Ver
                          </button>
                          {v.estado === "completada" && !v.esTemporal && (
                            <button
                              style={s.btnCancelarSmall}
                              onClick={() => setConfirmCancel(v)}
                              title="Cancelar venta"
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

          {/* ── Paginación ── */}
          {totalPaginas > 1 && (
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
                Mostrando {(pagina - 1) * ITEMS_POR_PAGINA + 1}–
                {Math.min(pagina * ITEMS_POR_PAGINA, ventasFiltradas.length)} de{" "}
                {ventasFiltradas.length}
              </span>
              <div style={{ display: "flex", gap: "0.4rem" }}>
                <button
                  style={{ ...s.btnPag, opacity: pagina === 1 ? 0.4 : 1 }}
                  onClick={() => setPagina(1)}
                  disabled={pagina === 1}
                >
                  «
                </button>
                <button
                  style={{ ...s.btnPag, opacity: pagina === 1 ? 0.4 : 1 }}
                  onClick={() => setPagina((p) => p - 1)}
                  disabled={pagina === 1}
                >
                  ‹
                </button>
                {Array.from({ length: Math.min(totalPaginas, 5) }, (_, i) => {
                  const num =
                    Math.max(1, Math.min(pagina - 2, totalPaginas - 4)) + i;
                  return num <= totalPaginas ? (
                    <button
                      key={num}
                      style={{
                        ...s.btnPag,
                        background: num === pagina ? "#e94560" : "white",
                        color: num === pagina ? "white" : "#333",
                        borderColor: num === pagina ? "#e94560" : "#ddd",
                      }}
                      onClick={() => setPagina(num)}
                    >
                      {num}
                    </button>
                  ) : null;
                })}
                <button
                  style={{
                    ...s.btnPag,
                    opacity: pagina === totalPaginas ? 0.4 : 1,
                  }}
                  onClick={() => setPagina((p) => p + 1)}
                  disabled={pagina === totalPaginas}
                >
                  ›
                </button>
                <button
                  style={{
                    ...s.btnPag,
                    opacity: pagina === totalPaginas ? 0.4 : 1,
                  }}
                  onClick={() => setPagina(totalPaginas)}
                  disabled={pagina === totalPaginas}
                >
                  »
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Ventas por empleado ── */}
      {empleadosUnicos.length > 0 && (
        <div style={{ marginTop: "1.5rem" }}>
          <h3 style={{ color: "#1a1a2e", marginBottom: "1rem" }}>
            👷 Rendimiento por empleado
          </h3>
          <div style={s.kpiGrid}>
            {empleadosUnicos.slice(0, 6).map((emp) => {
              const vEmps = completadas.filter(
                (v) => v.empleado_nombre === emp,
              );
              const totEmp = vEmps.reduce((a, v) => a + Number(v.total), 0);
              return (
                <div key={emp} style={s.kpiSmall}>
                  <div style={{ ...s.kpiIconLight, background: "#4f46e518" }}>
                    <span style={{ fontSize: "1.1rem" }}>👷</span>
                  </div>
                  <div>
                    <p style={{ ...s.kpiValorLight, color: "#1a1a2e" }}>
                      {formatMXN(totEmp)}
                    </p>
                    <p style={s.kpiLabelLight}>{emp}</p>
                    <p style={s.kpiSubLight}>
                      {vEmps.length} venta{vEmps.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Estilos ──────────────────────────────────────────────
const s = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.55)",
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
    margin: "0.8rem 0 0.4rem",
    textAlign: "center",
    fontSize: "1.1rem",
  },
  modalTexto: {
    color: "#555",
    fontSize: "0.95rem",
    lineHeight: 1.5,
    textAlign: "center",
  },
  modalBtns: {
    display: "flex",
    gap: "0.8rem",
    justifyContent: "center",
    marginTop: "1.2rem",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "1.2rem",
  },
  titulo: { color: "#1a1a2e", margin: 0, fontSize: "1.5rem" },
  subtitulo: { color: "#888", fontSize: "0.88rem", marginTop: "0.3rem" },
  btnPrimary: {
    background: "#e94560",
    color: "white",
    border: "none",
    padding: "0.7rem 1.4rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.95rem",
    transition: "opacity 0.15s",
  },
  btnSecundario: {
    background: "white",
    color: "#555",
    border: "1px solid #ddd",
    padding: "0.6rem 1rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "500",
    fontSize: "0.88rem",
  },
  btnOutline: {
    background: "transparent",
    border: "1px solid #e94560",
    color: "#e94560",
    padding: "0.7rem 1.4rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  },
  btnWarning: {
    background: "#fff8e1",
    color: "#a16207",
    border: "1px solid #fbbf24",
    padding: "0.7rem 1.4rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  },
  btnGhost: {
    background: "#f5f5f5",
    color: "#666",
    border: "none",
    padding: "0.7rem 1.2rem",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "500",
  },

  // ── KPIs ─────────────────────────────────────────────────
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))",
    gap: "1rem",
    marginBottom: "1.5rem",
  },
  kpiGrande: {
    background: "linear-gradient(135deg, #1a1a2e, #16213e)",
    borderRadius: "14px",
    padding: "1.4rem",
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    boxShadow: "0 4px 16px rgba(26,26,46,0.2)",
    color: "white",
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
  // FIX 2: Íconos y textos separados para fondos oscuros y claros
  kpiIconDark: {
    width: "44px",
    height: "44px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  kpiIconLight: {
    width: "44px",
    height: "44px",
    borderRadius: "10px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  // Texto para kpiGrande (fondo oscuro → texto blanco)
  kpiValorDark: {
    fontSize: "1.3rem",
    fontWeight: "700",
    color: "white",
    margin: 0,
  },
  kpiLabelDark: {
    color: "rgba(255,255,255,0.7)",
    fontSize: "0.82rem",
    margin: "2px 0 0",
  },
  kpiSubDark: {
    color: "rgba(255,255,255,0.5)",
    fontSize: "0.72rem",
    margin: 0,
  },
  // Texto para kpiSmall (fondo blanco → texto oscuro)
  kpiValorLight: { fontSize: "1.15rem", fontWeight: "700", margin: 0 },
  kpiLabelLight: { color: "#555", fontSize: "0.82rem", margin: "2px 0 0" },
  kpiSubLight: { color: "#aaa", fontSize: "0.72rem", margin: 0 },

  // ── Filtros ───────────────────────────────────────────────
  filtrosCard: {
    background: "white",
    borderRadius: "12px",
    padding: "1.2rem",
    marginBottom: "1.5rem",
    boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
  },
  filtrosGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
    gap: "1rem",
  },
  campo: { display: "flex", flexDirection: "column", gap: "0.4rem" },
  label: {
    fontSize: "0.82rem",
    fontWeight: "600",
    color: "#666",
    display: "flex",
    justifyContent: "space-between",
  },
  input: {
    padding: "0.65rem 0.9rem",
    border: "1px solid #ddd",
    borderRadius: "8px",
    fontSize: "0.92rem",
    fontFamily: "inherit",
    boxSizing: "border-box",
    width: "100%",
  },
  select: {
    padding: "0.65rem 0.9rem",
    border: "1px solid #ddd",
    borderRadius: "8px",
    fontSize: "0.92rem",
    fontFamily: "inherit",
    background: "white",
    width: "100%",
  },

  // ── Tabla ────────────────────────────────────────────────
  tableCard: {
    background: "white",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
    overflowX: "auto",
  },
  table: { width: "100%", borderCollapse: "collapse" },
  thead: { borderBottom: "2px solid #f0f0f0", background: "#fafafa" },
  th: {
    padding: "0.9rem 1rem",
    textAlign: "left",
    fontSize: "0.75rem",
    color: "#888",
    textTransform: "uppercase",
    fontWeight: "600",
    letterSpacing: "0.04em",
  },
  tr: {
    borderBottom: "1px solid #f8f8f8",
    background: "white",
    transition: "background 0.15s",
  },
  td: { padding: "0.9rem 1rem", color: "#333", verticalAlign: "middle" },
  folio: {
    background: "#f0f0f8",
    color: "#4f46e5",
    padding: "0.25rem 0.6rem",
    borderRadius: "6px",
    fontSize: "0.82rem",
    fontWeight: "700",
  },
  btnVer: {
    background: "#f0f0f8",
    color: "#4f46e5",
    border: "none",
    padding: "0.35rem 0.8rem",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.82rem",
    transition: "background 0.15s",
  },
  btnCancelarSmall: {
    background: "#fff0f0",
    color: "#e94560",
    border: "none",
    padding: "0.35rem 0.7rem",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "0.85rem",
  },

  // ── Paginación ───────────────────────────────────────────
  btnPag: {
    background: "white",
    color: "#333",
    border: "1px solid #ddd",
    width: "34px",
    height: "34px",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "0.88rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.15s",
  },

  // ── Modal detalle ────────────────────────────────────────
  detalleGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "0.8rem",
    background: "#fafafa",
    borderRadius: "10px",
    padding: "1rem",
  },
  detalleItem: { display: "flex", flexDirection: "column", gap: "2px" },
  detalleLabel: {
    fontSize: "0.75rem",
    color: "#aaa",
    textTransform: "uppercase",
    fontWeight: "600",
  },
  detalleValor: { fontSize: "0.92rem", color: "#333", fontWeight: "500" },
  thDet: {
    padding: "0.6rem 0.8rem",
    textAlign: "left",
    fontWeight: "600",
    color: "#666",
    fontSize: "0.82rem",
  },
  tdDet: {
    padding: "0.7rem 0.8rem",
    color: "#333",
    borderBottom: "1px solid #f8f8f8",
  },

  // ── Modal nueva venta ────────────────────────────────────
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(220px,1fr))",
    gap: "1rem",
    marginTop: "1rem",
  },
  dropdownProds: {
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
  dropdownItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0.8rem 1rem",
    cursor: "pointer",
    fontSize: "0.9rem",
    transition: "background 0.15s",
    borderBottom: "1px solid #f8f8f8",
  },
  itemVenta: {
    display: "flex",
    alignItems: "center",
    gap: "0.8rem",
    padding: "0.75rem 1rem",
    borderBottom: "1px solid #f8f8f8",
    transition: "background 0.15s",
  },
  btnCant: {
    width: "30px",
    height: "30px",
    border: "1px solid #e0e0e0",
    borderRadius: "6px",
    cursor: "pointer",
    background: "white",
    fontWeight: "700",
    fontSize: "1rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.15s",
  },
  vacio: {
    background: "white",
    borderRadius: "12px",
    padding: "3rem",
    textAlign: "center",
    boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
  },
};
