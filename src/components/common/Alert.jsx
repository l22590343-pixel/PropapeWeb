export default function Alert({ tipo = "info", mensaje }) {
  const colores = {
    info: { bg: "#e8f4fd", border: "#2196f3", text: "#1565c0" },
    success: { bg: "#e8f5e9", border: "#4caf50", text: "#2e7d32" },
    warning: { bg: "#fff8e1", border: "#ff9800", text: "#e65100" },
    error: { bg: "#ffebee", border: "#f44336", text: "#c62828" },
  };
  const c = colores[tipo];

  return (
    <div
      style={{
        padding: "0.9rem 1.2rem",
        borderRadius: "8px",
        marginBottom: "1rem",
        background: c.bg,
        border: `1px solid ${c.border}`,
        color: c.text,
      }}
    >
      {mensaje}
    </div>
  );
}
