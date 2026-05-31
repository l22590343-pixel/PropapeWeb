import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function RoleRoute({ children, rolesPermitidos }) {
  const { user, loading } = useAuth();

  if (loading) return <div>Cargando...</div>;
  if (!user) return <Navigate to="/login" replace />;

  if (!rolesPermitidos.includes(Number(user.rol_id))) {
    return <Navigate to="/no-autorizado" replace />;
  }

  return children;
}
