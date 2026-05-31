import { useState, useEffect, useRef } from "react";
import {
  getVentasPorMes,
  getTopClientes,
  getDashboard,
} from "../../services/reporteService";
import { getVentas } from "../../services/ventaService";
import { getProductos } from "../../services/productoService";
import { formatMXN } from "../../utils/formatCurrency";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Loader from "../../components/common/Loader";

const hoy = () => new Date().toISOString().split("T")[0];
const inicioMes = () => {
  const d = new Date();
  d.setDate(1);
  return d.toISOString().split("T")[0];
};
const fechaDesde = (dias) => {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return d.toISOString().split("T")[0];
};
const formatFecha = (f) =>
  new Date(f).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
const formatMes = (f) =>
  new Date(f).toLocaleDateString("es-MX", { month: "long", year: "numeric" });

// ── Mini barra horizontal ────────────────────────────────
const Barra = ({ valor, max, color = "#e94560", label, sublabel }) => {
  const pct = max > 0 ? Math.round((valor / max) * 100) : 0;
  return (
    <div style={{ marginBottom: "0.9rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "4px",
        }}
      >
        <span style={{ fontSize: "0.88rem", fontWeight: "500", color: "#333" }}>
          {label}
        </span>
        <span style={{ fontSize: "0.85rem", color: "#888" }}>{sublabel}</span>
      </div>
      <div
        style={{
          background: "#f0f0f0",
          borderRadius: "99px",
          height: "10px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: color,
            borderRadius: "99px",
            transition: "width 0.6s ease",
          }}
        />
      </div>
    </div>
  );
};

// ── Tarjeta KPI ──────────────────────────────────────────
const KPI = ({
  icon,
  label,
  value,
  sub,
  color = "#e94560",
  grande = false,
}) => (
  <div
    style={{
      background: grande ? "linear-gradient(135deg,#1a1a2e,#16213e)" : "white",
      borderRadius: "14px",
      padding: "1.3rem",
      display: "flex",
      alignItems: "center",
      gap: "1rem",
      boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
      gridColumn: grande ? "span 2" : "span 1",
    }}
  >
    <div
      style={{
        width: "50px",
        height: "50px",
        borderRadius: "12px",
        flexShrink: 0,
        background: grande ? "rgba(255,255,255,0.1)" : color + "18",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "1.5rem",
      }}
    >
      {icon}
    </div>
    <div>
      <p
        style={{
          margin: 0,
          fontSize: grande ? "1.8rem" : "1.3rem",
          fontWeight: "700",
          color: grande ? "white" : "#1a1a2e",
        }}
      >
        {value}
      </p>
      <p
        style={{
          margin: 0,
          fontSize: "0.83rem",
          color: grande ? "rgba(255,255,255,0.7)" : "#666",
          marginTop: "2px",
        }}
      >
        {label}
      </p>
      {sub && (
        <p
          style={{
            margin: 0,
            fontSize: "0.75rem",
            color: grande ? "rgba(255,255,255,0.45)" : "#aaa",
          }}
        >
          {sub}
        </p>
      )}
    </div>
  </div>
);

// ── Gráfica de barras SVG ────────────────────────────────
const GraficaBarras = ({
  datos,
  titulo,
  colorBarra = "#e94560",
  formatVal = (v) => v,
}) => {
  if (!datos || datos.length === 0)
    return (
      <div style={{ textAlign: "center", padding: "2rem", color: "#aaa" }}>
        Sin datos disponibles
      </div>
    );
  const maxVal = Math.max(...datos.map((d) => d.valor), 1);
  const alto = 180;

  return (
    <div>
      {titulo && (
        <p
          style={{ fontWeight: "600", color: "#1a1a2e", marginBottom: "1rem" }}
        >
          {titulo}
        </p>
      )}
      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: "8px",
          height: `${alto}px`,
          padding: "0 4px",
        }}
      >
        {datos.map((d, i) => {
          const h = Math.max(4, Math.round((d.valor / maxVal) * (alto - 30)));
          const esMax = d.valor === maxVal;
          return (
            <div
              key={i}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
                cursor: "default",
              }}
              title={`${d.label}: ${formatVal(d.valor)}`}
            >
              <span
                style={{
                  fontSize: "10px",
                  color: esMax ? colorBarra : "#999",
                  fontWeight: esMax ? "700" : "400",
                }}
              >
                {formatVal(d.valor)}
              </span>
              <div
                style={{
                  width: "100%",
                  height: `${h}px`,
                  background: esMax ? colorBarra : colorBarra + "66",
                  borderRadius: "6px 6px 0 0",
                  transition: "height 0.5s ease",
                }}
              />
              <span
                style={{
                  fontSize: "10px",
                  color: "#aaa",
                  textAlign: "center",
                  lineHeight: 1.2,
                }}
              >
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ── Gráfica de dona SVG ──────────────────────────────────
const GraficaDona = ({ datos, titulo }) => {
  if (!datos || datos.length === 0)
    return (
      <div style={{ textAlign: "center", padding: "2rem", color: "#aaa" }}>
        Sin datos
      </div>
    );
  const total = datos.reduce((a, d) => a + d.valor, 0);
  const COLORES = [
    "#e94560",
    "#4f46e5",
    "#059669",
    "#d97706",
    "#0891b2",
    "#7c3aed",
  ];
  let angulo = -90;
  const radio = 60;
  const cx = 80,
    cy = 80;

  const sectores = datos.map((d, i) => {
    const pct = total > 0 ? d.valor / total : 0;
    const deg = pct * 360;
    const rad1 = (angulo * Math.PI) / 180;
    const rad2 = ((angulo + deg) * Math.PI) / 180;
    const x1 = cx + radio * Math.cos(rad1);
    const y1 = cy + radio * Math.sin(rad1);
    const x2 = cx + radio * Math.cos(rad2);
    const y2 = cy + radio * Math.sin(rad2);
    const largeArc = deg > 180 ? 1 : 0;
    const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radio} ${radio} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    angulo += deg;
    return {
      path,
      color: COLORES[i % COLORES.length],
      label: d.label,
      valor: d.valor,
      pct,
    };
  });

  return (
    <div>
      {titulo && (
        <p
          style={{ fontWeight: "600", color: "#1a1a2e", marginBottom: "1rem" }}
        >
          {titulo}
        </p>
      )}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        <svg width="160" height="160" viewBox="0 0 160 160">
          {sectores.map((sec, i) => (
            <path key={i} d={sec.path} fill={sec.color} opacity={0.9} />
          ))}
          <circle cx={cx} cy={cy} r={32} fill="white" />
          <text
            x={cx}
            y={cy - 4}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#1a1a2e"
          >
            {total}
          </text>
          <text x={cx} y={cy + 10} textAnchor="middle" fontSize="9" fill="#888">
            total
          </text>
        </svg>
        <div style={{ flex: 1 }}>
          {sectores.map((sec, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "6px",
              }}
            >
              <div
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "2px",
                  background: sec.color,
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: "0.82rem", color: "#444", flex: 1 }}>
                {sec.label}
              </span>
              <span
                style={{
                  fontSize: "0.82rem",
                  color: "#888",
                  fontWeight: "600",
                }}
              >
                {Math.round(sec.pct * 100)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Tabs ─────────────────────────────────────────────────
const TABS = [
  { id: "resumen", label: "📊 Resumen general" },
  { id: "ventas", label: "💰 Ventas" },
  { id: "productos", label: "📦 Productos" },
  { id: "clientes", label: "👥 Clientes" },
];

export default function Reportes() {
  const [tabActiva, setTabActiva] = useState("resumen");
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [ventas, setVentas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [topClientes, setTopClientes] = useState([]);
  const [ventasPorMes, setVentasPorMes] = useState([]);
  const [rango, setRango] = useState("mes");
  const cargadoRef = useRef(false);

  useEffect(() => {
    if (cargadoRef.current) return;
    cargadoRef.current = true;
    cargarTodo();
  }, []);

  const cargarTodo = async () => {
    setLoading(true);
    try {
      const [dash, vts, prods, topC, porMes] = await Promise.allSettled([
        getDashboard(),
        getVentas(),
        getProductos(),
        getTopClientes(),
        getVentasPorMes(),
      ]);
      if (dash.status === "fulfilled") setDashboard(dash.value);
      if (vts.status === "fulfilled") setVentas(vts.value);
      if (prods.status === "fulfilled") setProductos(prods.value);
      if (topC.status === "fulfilled") setTopClientes(topC.value);
      if (porMes.status === "fulfilled") setVentasPorMes(porMes.value);
    } finally {
      setLoading(false);
    }
  };

  // ── Cálculos ─────────────────────────────────────────────
  const ventasCompletadas = ventas.filter((v) => v.estado === "completada");
  const ventasCanceladas = ventas.filter((v) => v.estado === "cancelada");

  const ventasRango = ventasCompletadas.filter((v) => {
    const f = v.fecha?.split("T")[0] || "";
    if (rango === "hoy") return f === hoy();
    if (rango === "semana") return f >= fechaDesde(7);
    if (rango === "mes") return f >= inicioMes();
    if (rango === "3meses") return f >= fechaDesde(90);
    return true;
  });

  const totalRango = ventasRango.reduce((a, v) => a + Number(v.total), 0);
  const promedioVenta = ventasCompletadas.length
    ? ventasCompletadas.reduce((a, v) => a + Number(v.total), 0) /
      ventasCompletadas.length
    : 0;

  // Ventas por día (últimos 7 días)
  const ventasPorDia = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().split("T")[0];
    const dias = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    const total = ventasCompletadas
      .filter((v) => v.fecha?.split("T")[0] === key)
      .reduce((a, v) => a + Number(v.total), 0);
    return { label: dias[d.getDay()], valor: total, fecha: key };
  });

  // Por método de pago
  const porMetodo = ["Efectivo", "Tarjeta", "Transferencia", "Vale"]
    .map((m) => ({
      label: m,
      valor: ventasCompletadas.filter((v) => v.metodo_pago === m).length,
    }))
    .filter((d) => d.valor > 0);

  // Por estado
  const porEstado = [
    { label: "Completadas", valor: ventasCompletadas.length },
    { label: "Canceladas", valor: ventasCanceladas.length },
    {
      label: "Pendientes",
      valor: ventas.filter((v) => v.estado === "pendiente").length,
    },
  ].filter((d) => d.valor > 0);

  // Top productos más vendidos
  const topProductos = (() => {
    const c = {};
    ventasCompletadas.forEach((v) =>
      (v.detalles || []).forEach((d) => {
        if (!c[d.nombre]) c[d.nombre] = { cantidad: 0, ingresos: 0 };
        c[d.nombre].cantidad += d.cantidad;
        c[d.nombre].ingresos += Number(d.subtotal);
      }),
    );
    return Object.entries(c)
      .sort((a, b) => b[1].cantidad - a[1].cantidad)
      .slice(0, 8)
      .map(([nombre, data]) => ({
        label: nombre.length > 22 ? nombre.slice(0, 20) + "…" : nombre,
        ...data,
      }));
  })();

  // Productos con bajo stock
  const bajoStock = productos
    .filter((p) => p.activo && p.stock <= (p.stock_min || 5))
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 8);

  // Ventas por empleado
  const porEmpleado = (() => {
    const c = {};
    ventasCompletadas.forEach((v) => {
      const emp = v.empleado_nombre || "Sin asignar";
      if (!c[emp]) c[emp] = { ventas: 0, total: 0 };
      c[emp].ventas++;
      c[emp].total += Number(v.total);
    });
    return Object.entries(c)
      .sort((a, b) => b[1].total - a[1].total)
      .map(([nombre, d]) => ({
        label: nombre,
        valor: d.total,
        ventas: d.ventas,
      }));
  })();

  // ── Exportar PDF del reporte ─────────────────────────────
  const exportarPDF = () => {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    doc.setFillColor(26, 26, 46);
    doc.rect(0, 0, 210, 24, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.text("PropapeWeb — Reporte General", 14, 15);
    doc.setFontSize(9);
    doc.text(`Generado: ${new Date().toLocaleString("es-MX")}`, 140, 15);

    let y = 34;
    const seccion = (titulo) => {
      doc.setFontSize(11);
      doc.setTextColor(26, 26, 46);
      doc.text(titulo, 14, y);
      y += 6;
      doc.setDrawColor(233, 69, 96);
      doc.line(14, y, 196, y);
      y += 4;
    };

    // KPIs
    seccion("Resumen General");
    const kpis = [
      ["Clientes activos", dashboard?.total_clientes || "—"],
      ["Empleados", dashboard?.total_empleados || "—"],
      ["Productos activos", dashboard?.total_productos || "—"],
      ["Total ventas", ventas.length],
      ["Ventas completadas", ventasCompletadas.length],
      [
        "Total ingresos",
        formatMXN(ventasCompletadas.reduce((a, v) => a + Number(v.total), 0)),
      ],
      ["Promedio por venta", formatMXN(promedioVenta)],
      ["Canceladas", ventasCanceladas.length],
    ];
    autoTable(doc, {
      startY: y,
      body: kpis,
      styles: { fontSize: 9 },
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 80 },
        1: { cellWidth: 60 },
      },
      theme: "striped",
    });
    y = doc.lastAutoTable.finalY + 8;

    // Top productos
    if (topProductos.length > 0) {
      seccion("Top Productos Más Vendidos");
      autoTable(doc, {
        startY: y,
        head: [["Producto", "Unidades vendidas", "Ingresos generados"]],
        body: topProductos.map((p) => [
          p.label,
          p.cantidad,
          formatMXN(p.ingresos),
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [26, 26, 46] },
      });
      y = doc.lastAutoTable.finalY + 8;
    }

    // Por empleado
    if (porEmpleado.length > 0) {
      if (y > 220) {
        doc.addPage();
        y = 20;
      }
      seccion("Ventas por Empleado");
      autoTable(doc, {
        startY: y,
        head: [["Empleado", "N° Ventas", "Total generado"]],
        body: porEmpleado.map((e) => [e.label, e.ventas, formatMXN(e.valor)]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [26, 26, 46] },
      });
      y = doc.lastAutoTable.finalY + 8;
    }

    // Bajo stock
    if (bajoStock.length > 0) {
      if (y > 220) {
        doc.addPage();
        y = 20;
      }
      seccion("Productos con Bajo Stock ⚠️");
      autoTable(doc, {
        startY: y,
        head: [["Producto", "Stock actual", "Stock mínimo", "Estado"]],
        body: bajoStock.map((p) => [
          p.nombre,
          p.stock,
          p.stock_min || 5,
          p.stock === 0 ? "SIN STOCK" : "BAJO",
        ]),
        styles: { fontSize: 9 },
        headStyles: { fillColor: [200, 30, 30] },
      });
    }

    doc.save(`reporte-propapeweb-${hoy()}.pdf`);
  };

  // ── Exportar CSV ─────────────────────────────────────────
  const exportarCSV = () => {
    const filas = [
      ["=== VENTAS ==="],
      ["Folio", "Fecha", "Cliente", "Empleado", "Total", "Método", "Estado"],
      ...ventas.map((v) => [
        `#${String(v.id).padStart(4, "0")}`,
        formatFecha(v.fecha),
        v.cliente_nombre || "Público",
        v.empleado_nombre || "—",
        Number(v.total).toFixed(2),
        v.metodo_pago || "—",
        v.estado,
      ]),
      [],
      ["=== TOP PRODUCTOS ==="],
      ["Producto", "Unidades", "Ingresos"],
      ...topProductos.map((p) => [p.label, p.cantidad, p.ingresos.toFixed(2)]),
      [],
      ["=== STOCK BAJO ==="],
      ["Producto", "Stock", "Stock mínimo"],
      ...bajoStock.map((p) => [p.nombre, p.stock, p.stock_min || 5]),
    ];
    const csv = filas.map((r) => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reporte-${hoy()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <Loader />;

  return (
    <div>
      <style>{`@keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }`}</style>

      {/* ── Encabezado ── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <h2 style={{ color: "#1a1a2e", margin: 0 }}>📈 Reportes</h2>
          <p
            style={{ color: "#888", fontSize: "0.88rem", marginTop: "0.3rem" }}
          >
            Análisis completo del sistema —{" "}
            {new Date().toLocaleDateString("es-MX", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.6rem" }}>
          <button
            onClick={exportarCSV}
            style={{
              background: "white",
              color: "#555",
              border: "1px solid #ddd",
              padding: "0.6rem 1rem",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "500",
              fontSize: "0.88rem",
            }}
          >
            📥 Excel/CSV
          </button>
          <button
            onClick={exportarPDF}
            style={{
              background: "#e94560",
              color: "white",
              border: "none",
              padding: "0.6rem 1.2rem",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: "600",
              fontSize: "0.88rem",
            }}
          >
            📄 Exportar PDF
          </button>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div
        style={{
          display: "flex",
          gap: "0.4rem",
          marginBottom: "1.5rem",
          background: "white",
          padding: "0.4rem",
          borderRadius: "12px",
          boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
          flexWrap: "wrap",
        }}
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setTabActiva(tab.id)}
            style={{
              flex: 1,
              minWidth: "120px",
              padding: "0.65rem 1rem",
              borderRadius: "8px",
              border: "none",
              cursor: "pointer",
              fontWeight: "600",
              fontSize: "0.88rem",
              transition: "all 0.15s",
              background: tabActiva === tab.id ? "#1a1a2e" : "transparent",
              color: tabActiva === tab.id ? "white" : "#888",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════
          TAB: RESUMEN GENERAL
      ══════════════════════════════════════════ */}
      {tabActiva === "resumen" && (
        <div style={{ animation: "fadeIn 0.3s ease" }}>
          {/* KPIs principales */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <KPI
              icon="👥"
              label="Clientes activos"
              value={dashboard?.total_clientes || 0}
              sub="Registrados"
              color="#4f46e5"
              grande
            />
            <KPI
              icon="📦"
              label="Productos activos"
              value={
                dashboard?.total_productos ||
                productos.filter((p) => p.activo).length
              }
              sub="En catálogo"
              color="#059669"
            />
            <KPI
              icon="💰"
              label="Ventas completadas"
              value={ventasCompletadas.length}
              sub="Total histórico"
              color="#e94560"
            />
            <KPI
              icon="⚠️"
              label="Bajo stock"
              value={dashboard?.productos_bajo_stock || bajoStock.length}
              sub="Requieren atención"
              color="#d97706"
            />
            <KPI
              icon="📈"
              label="Ingresos totales"
              value={formatMXN(
                ventasCompletadas.reduce((a, v) => a + Number(v.total), 0),
              )}
              sub="Ventas completadas"
              color="#059669"
            />
            <KPI
              icon="🧾"
              label="Promedio por venta"
              value={formatMXN(promedioVenta)}
              sub="Ticket promedio"
              color="#0891b2"
            />
          </div>

          {/* Gráficas lado a lado */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 1fr",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            <div style={panel}>
              <GraficaBarras
                titulo="💰 Ventas diarias — últimos 7 días"
                datos={ventasPorDia}
                colorBarra="#e94560"
                formatVal={(v) => (v > 0 ? `$${(v / 1000).toFixed(1)}k` : "$0")}
              />
            </div>
            <div style={panel}>
              <GraficaDona datos={porEstado} titulo="📊 Estado de ventas" />
            </div>
          </div>

          {/* Método de pago + Empleado top */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
            }}
          >
            <div style={panel}>
              <GraficaDona datos={porMetodo} titulo="💳 Método de pago" />
            </div>
            <div style={panel}>
              <p style={tituloPanel}>👷 Rendimiento por empleado</p>
              {porEmpleado.length === 0 ? (
                <p style={{ color: "#aaa", fontSize: "0.88rem" }}>Sin datos</p>
              ) : (
                porEmpleado
                  .slice(0, 5)
                  .map((e, i) => (
                    <Barra
                      key={i}
                      label={e.label}
                      valor={e.valor}
                      max={porEmpleado[0]?.valor || 1}
                      sublabel={`${formatMXN(e.valor)} · ${e.ventas} venta${e.ventas !== 1 ? "s" : ""}`}
                      color={
                        ["#e94560", "#4f46e5", "#059669", "#d97706", "#0891b2"][
                          i
                        ]
                      }
                    />
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          TAB: VENTAS
      ══════════════════════════════════════════ */}
      {tabActiva === "ventas" && (
        <div style={{ animation: "fadeIn 0.3s ease" }}>
          {/* Selector de rango */}
          <div
            style={{
              display: "flex",
              gap: "0.5rem",
              marginBottom: "1.2rem",
              flexWrap: "wrap",
            }}
          >
            {[
              { v: "hoy", l: "Hoy" },
              { v: "semana", l: "7 días" },
              { v: "mes", l: "Este mes" },
              { v: "3meses", l: "3 meses" },
              { v: "todo", l: "Todo" },
            ].map((r) => (
              <button
                key={r.v}
                onClick={() => setRango(r.v)}
                style={{
                  padding: "0.4rem 1rem",
                  borderRadius: "20px",
                  border: "1px solid",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "0.83rem",
                  transition: "all 0.15s",
                  background: rango === r.v ? "#e94560" : "white",
                  color: rango === r.v ? "white" : "#666",
                  borderColor: rango === r.v ? "#e94560" : "#ddd",
                }}
              >
                {r.l}
              </button>
            ))}
            <div
              style={{
                marginLeft: "auto",
                background: "white",
                padding: "0.4rem 1rem",
                borderRadius: "20px",
                border: "1px solid #f0f0f0",
                fontSize: "0.85rem",
                color: "#4f46e5",
                fontWeight: "600",
              }}
            >
              {ventasRango.length} venta{ventasRango.length !== 1 ? "s" : ""} ·{" "}
              {formatMXN(totalRango)}
            </div>
          </div>

          {/* KPIs del rango */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <KPI
              icon="💰"
              label="Total del período"
              value={formatMXN(totalRango)}
              sub={`${ventasRango.length} transacciones`}
              color="#e94560"
              grande
            />
            <KPI
              icon="🧾"
              label="Ticket promedio"
              value={
                ventasRango.length
                  ? formatMXN(totalRango / ventasRango.length)
                  : "—"
              }
              sub="Por venta"
              color="#4f46e5"
            />
            <KPI
              icon="✅"
              label="Completadas"
              value={ventasRango.length}
              sub="En el período"
              color="#059669"
            />
            <KPI
              icon="✕"
              label="Canceladas"
              value={
                ventas.filter(
                  (v) =>
                    v.estado === "cancelada" &&
                    (rango === "todo" ||
                      v.fecha?.split("T")[0] >=
                        (rango === "hoy"
                          ? hoy()
                          : rango === "semana"
                            ? fechaDesde(7)
                            : rango === "mes"
                              ? inicioMes()
                              : fechaDesde(90))),
                ).length
              }
              sub="En el período"
              color="#e94560"
            />
          </div>

          {/* Gráfica por día */}
          <div style={{ ...panel, marginBottom: "1rem" }}>
            <GraficaBarras
              titulo="📅 Ventas por día — últimos 7 días"
              datos={ventasPorDia}
              colorBarra="#4f46e5"
              formatVal={(v) => (v > 0 ? `$${(v / 1000).toFixed(1)}k` : "—")}
            />
          </div>

          {/* Gráfica por mes (si hay datos del backend) */}
          {ventasPorMes.length > 0 && (
            <div style={{ ...panel, marginBottom: "1rem" }}>
              <GraficaBarras
                titulo="📈 Ingresos por mes"
                datos={ventasPorMes
                  .slice(0, 6)
                  .reverse()
                  .map((m) => ({
                    label: formatMes(m.mes).split(" ")[0].slice(0, 3),
                    valor: Number(m.total_ingresos),
                  }))}
                colorBarra="#059669"
                formatVal={(v) => `$${(v / 1000).toFixed(0)}k`}
              />
            </div>
          )}

          {/* Tabla de ventas recientes */}
          <div style={panel}>
            <p style={tituloPanel}>🧾 Ventas recientes del período</p>
            {ventasRango.length === 0 ? (
              <p
                style={{
                  color: "#aaa",
                  textAlign: "center",
                  padding: "1.5rem",
                }}
              >
                Sin ventas en este período
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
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
                        borderBottom: "2px solid #f0f0f0",
                        background: "#fafafa",
                      }}
                    >
                      {[
                        "Folio",
                        "Fecha",
                        "Cliente",
                        "Empleado",
                        "Total",
                        "Método",
                        "Estado",
                      ].map((h) => (
                        <th
                          key={h}
                          style={{
                            padding: "0.7rem 1rem",
                            textAlign: "left",
                            fontSize: "0.75rem",
                            color: "#888",
                            textTransform: "uppercase",
                            fontWeight: "600",
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ventasRango.slice(0, 10).map((v) => {
                      const est =
                        {
                          completada: { bg: "#e8f5e9", color: "#2e7d32" },
                          cancelada: { bg: "#ffebee", color: "#c62828" },
                          pendiente: { bg: "#fff8e1", color: "#a16207" },
                        }[v.estado] || {};
                      return (
                        <tr
                          key={v.id}
                          style={{ borderBottom: "1px solid #f8f8f8" }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.background = "#fafafa")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.background = "white")
                          }
                        >
                          <td style={{ padding: "0.75rem 1rem" }}>
                            <span
                              style={{
                                background: "#f0f0f8",
                                color: "#4f46e5",
                                padding: "2px 8px",
                                borderRadius: "6px",
                                fontSize: "0.8rem",
                                fontWeight: "700",
                              }}
                            >
                              #{String(v.id).padStart(4, "0")}
                            </span>
                          </td>
                          <td
                            style={{
                              padding: "0.75rem 1rem",
                              color: "#555",
                              fontSize: "0.83rem",
                            }}
                          >
                            {formatFecha(v.fecha)}
                          </td>
                          <td
                            style={{
                              padding: "0.75rem 1rem",
                              fontSize: "0.88rem",
                            }}
                          >
                            {v.cliente_nombre || "Público"}
                          </td>
                          <td
                            style={{
                              padding: "0.75rem 1rem",
                              color: "#666",
                              fontSize: "0.85rem",
                            }}
                          >
                            {v.empleado_nombre || "—"}
                          </td>
                          <td
                            style={{
                              padding: "0.75rem 1rem",
                              fontWeight: "700",
                            }}
                          >
                            {formatMXN(v.total)}
                          </td>
                          <td
                            style={{
                              padding: "0.75rem 1rem",
                              color: "#666",
                              fontSize: "0.85rem",
                            }}
                          >
                            {v.metodo_pago || "—"}
                          </td>
                          <td style={{ padding: "0.75rem 1rem" }}>
                            <span
                              style={{
                                background: est.bg,
                                color: est.color,
                                padding: "2px 8px",
                                borderRadius: "10px",
                                fontSize: "0.78rem",
                                fontWeight: "600",
                              }}
                            >
                              {v.estado}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {ventasRango.length > 10 && (
                  <p
                    style={{
                      textAlign: "center",
                      color: "#aaa",
                      fontSize: "0.82rem",
                      padding: "0.8rem",
                    }}
                  >
                    Mostrando 10 de {ventasRango.length} — exporta para ver
                    todos
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          TAB: PRODUCTOS
      ══════════════════════════════════════════ */}
      {tabActiva === "productos" && (
        <div style={{ animation: "fadeIn 0.3s ease" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <KPI
              icon="📦"
              label="Total productos"
              value={productos.length}
              sub="En sistema"
              color="#4f46e5"
              grande
            />
            <KPI
              icon="✅"
              label="Activos"
              value={productos.filter((p) => p.activo).length}
              sub="Disponibles"
              color="#059669"
            />
            <KPI
              icon="⚠️"
              label="Bajo stock"
              value={bajoStock.length}
              sub="Requieren atención"
              color="#d97706"
            />
            <KPI
              icon="❌"
              label="Sin stock"
              value={productos.filter((p) => p.stock === 0 && p.activo).length}
              sub="Agotados"
              color="#e94560"
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            {/* Top productos */}
            <div style={panel}>
              <p style={tituloPanel}>🔥 Top productos más vendidos</p>
              {topProductos.length === 0 ? (
                <p style={{ color: "#aaa", fontSize: "0.88rem" }}>
                  Sin ventas registradas
                </p>
              ) : (
                topProductos.map((p, i) => (
                  <Barra
                    key={i}
                    label={p.label}
                    valor={p.cantidad}
                    max={topProductos[0]?.cantidad || 1}
                    sublabel={`${p.cantidad} uds · ${formatMXN(p.ingresos)}`}
                    color={
                      [
                        "#e94560",
                        "#4f46e5",
                        "#059669",
                        "#d97706",
                        "#0891b2",
                        "#7c3aed",
                        "#db2777",
                        "#0f766e",
                      ][i]
                    }
                  />
                ))
              )}
            </div>

            {/* Bajo stock */}
            <div style={panel}>
              <p style={tituloPanel}>⚠️ Productos con bajo stock</p>
              {bajoStock.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "1.5rem",
                    color: "#059669",
                  }}
                >
                  <p style={{ fontSize: "2rem", margin: 0 }}>✅</p>
                  <p style={{ fontSize: "0.9rem", margin: "0.5rem 0 0" }}>
                    Todo el inventario está bien
                  </p>
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "0.85rem",
                    }}
                  >
                    <thead>
                      <tr style={{ borderBottom: "2px solid #f0f0f0" }}>
                        {["Producto", "Stock", "Mín", "Estado"].map((h) => (
                          <th
                            key={h}
                            style={{
                              padding: "0.6rem 0.8rem",
                              textAlign: "left",
                              fontSize: "0.75rem",
                              color: "#888",
                              fontWeight: "600",
                              textTransform: "uppercase",
                            }}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bajoStock.map((p) => (
                        <tr
                          key={p.id}
                          style={{ borderBottom: "1px solid #f8f8f8" }}
                        >
                          <td
                            style={{
                              padding: "0.65rem 0.8rem",
                              fontWeight: "500",
                            }}
                          >
                            {p.nombre}
                          </td>
                          <td
                            style={{
                              padding: "0.65rem 0.8rem",
                              fontWeight: "700",
                              color: p.stock === 0 ? "#e94560" : "#d97706",
                            }}
                          >
                            {p.stock}
                          </td>
                          <td
                            style={{ padding: "0.65rem 0.8rem", color: "#aaa" }}
                          >
                            {p.stock_min || 5}
                          </td>
                          <td style={{ padding: "0.65rem 0.8rem" }}>
                            <span
                              style={{
                                background:
                                  p.stock === 0 ? "#ffebee" : "#fff8e1",
                                color: p.stock === 0 ? "#c62828" : "#a16207",
                                padding: "2px 8px",
                                borderRadius: "10px",
                                fontSize: "0.75rem",
                                fontWeight: "600",
                              }}
                            >
                              {p.stock === 0 ? "SIN STOCK" : "BAJO"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Inventario por categoría */}
          <div style={panel}>
            <p style={tituloPanel}>🏷️ Inventario por categoría</p>
            {(() => {
              const cats = {};
              productos
                .filter((p) => p.activo)
                .forEach((p) => {
                  const cat = p.categoria_nombre || "Sin categoría";
                  if (!cats[cat]) cats[cat] = { count: 0, stock: 0 };
                  cats[cat].count++;
                  cats[cat].stock += p.stock;
                });
              const arr = Object.entries(cats).sort(
                (a, b) => b[1].stock - a[1].stock,
              );
              const maxStock = arr[0]?.[1]?.stock || 1;
              return arr.length === 0 ? (
                <p style={{ color: "#aaa" }}>Sin categorías</p>
              ) : (
                arr.map(([cat, d], i) => (
                  <Barra
                    key={cat}
                    label={cat}
                    valor={d.stock}
                    max={maxStock}
                    sublabel={`${d.count} producto${d.count !== 1 ? "s" : ""} · ${d.stock} uds`}
                    color={
                      [
                        "#4f46e5",
                        "#e94560",
                        "#059669",
                        "#d97706",
                        "#0891b2",
                        "#7c3aed",
                      ][i % 6]
                    }
                  />
                ))
              );
            })()}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          TAB: CLIENTES
      ══════════════════════════════════════════ */}
      {tabActiva === "clientes" && (
        <div style={{ animation: "fadeIn 0.3s ease" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <KPI
              icon="👥"
              label="Clientes registrados"
              value={dashboard?.total_clientes || 0}
              sub="En el sistema"
              color="#4f46e5"
              grande
            />
            <KPI
              icon="🛒"
              label="Clientes con compras"
              value={
                topClientes.length ||
                [
                  ...new Set(
                    ventasCompletadas
                      .map((v) => v.cliente_nombre)
                      .filter(Boolean),
                  ),
                ].length
              }
              sub="Han comprado"
              color="#059669"
            />
            <KPI
              icon="💰"
              label="Gasto promedio"
              value={
                topClientes.length
                  ? formatMXN(
                      topClientes.reduce(
                        (a, c) => a + Number(c.total_gastado || 0),
                        0,
                      ) / topClientes.length,
                    )
                  : "—"
              }
              sub="Por cliente"
              color="#e94560"
            />
          </div>

          {/* Top clientes del backend */}
          {topClientes.length > 0 && (
            <div style={{ ...panel, marginBottom: "1rem" }}>
              <p style={tituloPanel}>🏆 Top clientes — Mayor gasto</p>
              {topClientes.slice(0, 8).map((c, i) => (
                <Barra
                  key={i}
                  label={c.nombre_completo || c.nombre || `Cliente #${c.id}`}
                  valor={Number(c.total_gastado || 0)}
                  max={Number(topClientes[0]?.total_gastado || 1)}
                  sublabel={`${formatMXN(Number(c.total_gastado || 0))} · ${c.total_compras} compra${c.total_compras !== 1 ? "s" : ""}`}
                  color={
                    [
                      "#e94560",
                      "#4f46e5",
                      "#059669",
                      "#d97706",
                      "#0891b2",
                      "#7c3aed",
                      "#db2777",
                      "#0f766e",
                    ][i]
                  }
                />
              ))}
            </div>
          )}

          {/* Clientes por nombre desde ventas */}
          <div style={panel}>
            <p style={tituloPanel}>👤 Clientes frecuentes — desde ventas</p>
            {(() => {
              const c = {};
              ventasCompletadas.forEach((v) => {
                const nombre = v.cliente_nombre || "Público general";
                if (!c[nombre]) c[nombre] = { compras: 0, total: 0 };
                c[nombre].compras++;
                c[nombre].total += Number(v.total);
              });
              const arr = Object.entries(c)
                .sort((a, b) => b[1].total - a[1].total)
                .slice(0, 10);
              if (arr.length === 0)
                return (
                  <p
                    style={{
                      color: "#aaa",
                      textAlign: "center",
                      padding: "1rem",
                    }}
                  >
                    Sin ventas registradas
                  </p>
                );
              return (
                <div style={{ overflowX: "auto" }}>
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
                          borderBottom: "2px solid #f0f0f0",
                          background: "#fafafa",
                        }}
                      >
                        {[
                          "#",
                          "Cliente",
                          "Compras",
                          "Total gastado",
                          "Ticket promedio",
                        ].map((h) => (
                          <th
                            key={h}
                            style={{
                              padding: "0.7rem 1rem",
                              textAlign: "left",
                              fontSize: "0.75rem",
                              color: "#888",
                              fontWeight: "600",
                              textTransform: "uppercase",
                            }}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {arr.map(([nombre, d], i) => (
                        <tr
                          key={nombre}
                          style={{ borderBottom: "1px solid #f8f8f8" }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.background = "#fafafa")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.background = "white")
                          }
                        >
                          <td style={{ padding: "0.75rem 1rem" }}>
                            {i < 3 && (
                              <span style={{ fontSize: "1.1rem" }}>
                                {"🥇🥈🥉"[i]}
                              </span>
                            )}
                            {i >= 3 && (
                              <span
                                style={{ color: "#aaa", fontWeight: "600" }}
                              >
                                #{i + 1}
                              </span>
                            )}
                          </td>
                          <td
                            style={{
                              padding: "0.75rem 1rem",
                              fontWeight: "600",
                              color: "#1a1a2e",
                            }}
                          >
                            {nombre}
                          </td>
                          <td
                            style={{
                              padding: "0.75rem 1rem",
                              textAlign: "center",
                            }}
                          >
                            <span
                              style={{
                                background: "#f0f0f8",
                                color: "#4f46e5",
                                padding: "2px 10px",
                                borderRadius: "10px",
                                fontWeight: "700",
                                fontSize: "0.85rem",
                              }}
                            >
                              {d.compras}
                            </span>
                          </td>
                          <td
                            style={{
                              padding: "0.75rem 1rem",
                              fontWeight: "700",
                              color: "#e94560",
                            }}
                          >
                            {formatMXN(d.total)}
                          </td>
                          <td
                            style={{ padding: "0.75rem 1rem", color: "#666" }}
                          >
                            {formatMXN(d.total / d.compras)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Estilos reutilizables ────────────────────────────────
const panel = {
  background: "white",
  borderRadius: "12px",
  padding: "1.4rem",
  boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
  marginBottom: "0",
};
const tituloPanel = {
  fontWeight: "600",
  color: "#1a1a2e",
  marginBottom: "1rem",
  margin: "0 0 1rem",
};
