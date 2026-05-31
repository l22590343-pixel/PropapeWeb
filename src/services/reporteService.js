import api from './api';

export const getDashboard = async () => {
  const { data } = await api.get('/reportes/dashboard');
  return data;
};

export const getVentasPorMes = async () => {
  const { data } = await api.get('/reportes/ventas-por-mes');
  return data;
};

export const getTopClientes = async () => {
  const { data } = await api.get('/reportes/top-clientes');
  return data;
};