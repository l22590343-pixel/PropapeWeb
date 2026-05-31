export default function Input({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
  error,
}) {
  return (
    <div style={{ marginBottom: "1rem" }}>
      {label && (
        <label
          style={{
            display: "block",
            marginBottom: "0.4rem",
            fontWeight: "500",
            color: "#333",
          }}
        >
          {label}
        </label>
      )}
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        style={{
          width: "100%",
          padding: "0.75rem",
          border: `1px solid ${error ? "#dc3545" : "#ddd"}`,
          borderRadius: "8px",
          fontSize: "1rem",
          boxSizing: "border-box",
          outline: "none",
        }}
      />
      {error && (
        <p
          style={{ color: "#dc3545", fontSize: "0.82rem", marginTop: "0.3rem" }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
