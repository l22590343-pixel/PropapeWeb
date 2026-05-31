import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROLES } from "../../config/roles";

const linksAdmin = [
  { to: "/admin/dashboard", label: "📊 Dashboard" },
  { to: "/admin/productos", label: "📦 Productos" },
  { to: "/admin/categorias", label: "🏷️ Categorías" },
  { to: "/admin/empleados", label: "👷 Empleados" },
  { to: "/admin/ventas", label: "💰 Ventas" },
  { to: "/admin/reportes", label: "📈 Reportes" },
  { to: "/admin/configuracion", label: "⚙️ Configuración" },
];

const linksEmpleado = [
  { to: "/empleado/dashboard", label: "📊 Dashboard" },
  { to: "/empleado/ventas", label: "💰 Ventas" },
  { to: "/empleado/productos", label: "📦 Productos" },
];

export default function Sidebar() {
  const { user } = useAuth();
  const links = user?.rol_id === ROLES.ADMIN ? linksAdmin : linksEmpleado;

  return (
    <aside style={s.aside}>
      <div style={s.logo}>✏️ PropapeWeb</div>
      <nav>
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            style={({ isActive }) => ({
              ...s.link,
              background: isActive ? "#e94560" : "transparent",
              color: isActive ? "white" : "#ccc",
            })}
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

const s = {
  aside: {
    width: "240px",
    background: "#1a1a2e",
    minHeight: "100vh",
    padding: "1rem 0",
    display: "flex",
    flexDirection: "column",
  },
  logo: {
    color: "#e94560",
    fontWeight: "bold",
    fontSize: "1.3rem",
    padding: "1rem 1.5rem",
    marginBottom: "1rem",
  },
  link: {
    display: "block",
    padding: "0.8rem 1.5rem",
    textDecoration: "none",
    borderRadius: "8px",
    margin: "0.2rem 0.5rem",
    transition: "0.2s",
  },
};
