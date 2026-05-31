export default function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled = false,
  style = {},
}) {
  const variants = {
    primary: { background: "#e94560", color: "white", border: "none" },
    secondary: { background: "#1a1a2e", color: "white", border: "none" },
    outline: {
      background: "transparent",
      color: "#e94560",
      border: "1px solid #e94560",
    },
    danger: { background: "#dc3545", color: "white", border: "none" },
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: "0.7rem 1.4rem",
        borderRadius: "8px",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.6 : 1,
        fontSize: "0.95rem",
        fontWeight: "500",
        ...variants[variant],
        ...style,
      }}
    >
      {children}
    </button>
  );
}
