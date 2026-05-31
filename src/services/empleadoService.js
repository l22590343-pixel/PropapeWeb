import api from './api';

export const getEmpleados = async () => {
  const { data } = await api.get('/usuarios?rol_id=2');
  return data;
};

export const getPermisosEmpleado = async (id) => {
  const { data } = await api.get(`/usuarios/${id}/permisos`);
  return data;
};

export const asignarPermisos = async (id, permisos) => {
  const { data } = await api.post(`/usuarios/${id}/permisos`, { permisos });
  return data;
};