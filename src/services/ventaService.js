import api from './api';

export const getVentas = async (params = {}) => {
  const { data } = await api.get('/ventas', { params });
  return data;
};

export const getVentaById = async (id) => {
  const { data } = await api.get(`/ventas/${id}`);
  return data;
};

export const crearVenta = async (venta) => {
  const { data } = await api.post('/ventas', venta);
  return data;
};

export const cancelarVenta = async (id) => {
  const { data } = await api.patch(`/ventas/${id}/cancelar`);
  return data;
};