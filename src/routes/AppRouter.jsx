import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

// Auth
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import RecuperarPassword from '../pages/auth/RecuperarPassword';

// Admin
import DashboardAdmin from '../pages/admin/Dashboard';
import ProductosAdmin from '../pages/admin/Productos';
import CategoriasAdmin from '../pages/admin/Categorias';
import EmpleadosAdmin from '../pages/admin/Empleados';
import VentasAdmin from '../pages/admin/Ventas';
import ReportesAdmin from '../pages/admin/Reportes';
import ConfiguracionAdmin from '../pages/admin/Configuracion';

// Empleado
import DashboardEmpleado from '../pages/empleado/Dashboard';
import VentasEmpleado from '../pages/empleado/Ventas';
import ProductosEmpleado from '../pages/empleado/Productos';

// Cliente
import Catalogo from '../pages/cliente/Catalogo';
import DetalleProducto from '../pages/cliente/DetalleProducto';
import Carrito from '../pages/cliente/Carrito';
import Checkout from '../pages/cliente/Checkout';
import MisPedidos from '../pages/cliente/MisPedidos';

// Shared
import Perfil from '../pages/shared/Perfil';
import NotFound from '../pages/shared/NotFound';

// Guards
import PrivateRoute from './PrivateRoute';
import RoleRoute from './RoleRoute';

// Layout
import LayoutAdmin from '../components/layout/LayoutAdmin';

export default function AppRouter() {
  const { user } = useAuth();

  // Redirige según rol al entrar
  const defaultRedirect = () => {
    if (!user) return '/login';
    if (user.rol_id === 1) return '/admin/dashboard';
    if (user.rol_id === 2) return '/empleado/dashboard';
    return '/catalogo';
  };

  return (
    <Routes>
      {/* Ruta raíz: redirige según rol */}
      <Route path="/" element={<Navigate to={defaultRedirect()} replace />} />

      {/* ── Públicas ── */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/recuperar-password" element={<RecuperarPassword />} />

      {/* ── Admin ── */}
      <Route path="/admin" element={
        <RoleRoute rolesPermitidos={[1]}>
          <LayoutAdmin />
        </RoleRoute>
      }>
        <Route path="dashboard"     element={<DashboardAdmin />} />
        <Route path="productos"     element={<ProductosAdmin />} />
        <Route path="categorias"    element={<CategoriasAdmin />} />
        <Route path="empleados"     element={<EmpleadosAdmin />} />
        <Route path="ventas"        element={<VentasAdmin />} />
        <Route path="reportes"      element={<ReportesAdmin />} />
        <Route path="configuracion" element={<ConfiguracionAdmin />} />
      </Route>

      {/* ── Empleado ── */}
      <Route path="/empleado" element={
        <RoleRoute rolesPermitidos={[1, 2]}>
          <LayoutAdmin />
        </RoleRoute>
      }>
        <Route path="dashboard" element={<DashboardEmpleado />} />
        <Route path="ventas"    element={<VentasEmpleado />} />
        <Route path="productos" element={<ProductosEmpleado />} />
      </Route>

      {/* ── Cliente ── */}
      <Route path="/catalogo"        element={<Catalogo />} />
      <Route path="/producto/:id"    element={<DetalleProducto />} />
      <Route path="/carrito"         element={<PrivateRoute><Carrito /></PrivateRoute>} />
      <Route path="/checkout"        element={<PrivateRoute><Checkout /></PrivateRoute>} />
      <Route path="/mis-pedidos"     element={<PrivateRoute><MisPedidos /></PrivateRoute>} />

      {/* ── Compartidas ── */}
      <Route path="/perfil"          element={<PrivateRoute><Perfil /></PrivateRoute>} />
      <Route path="*"                element={<NotFound />} />
    </Routes>
  );
}