import api from './api';

export const getUsuarios = async (params = {}) => {
  const { data } = await api.get('/usuarios', { params });
  return data;
};

export const crearUsuario = async (usuario) => {
  const { data } = await api.post('/usuarios', usuario);
  return data;
};

export const actualizarUsuario = async (id, usuario) => {
  const { data } = await api.put(`/usuarios/${id}`, usuario);
  return data;
};

export const toggleActivoUsuario = async (id) => {
  const { data } = await api.patch(`/usuarios/${id}/toggle-activo`);
  return data;
};