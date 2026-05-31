import api from './api';

export const getCategorias = async () => {
  const { data } = await api.get('/categorias');
  return data;
};

export const crearCategoria = async (cat) => {
  const { data } = await api.post('/categorias', cat);
  return data;
};

export const actualizarCategoria = async (id, cat) => {
  const { data } = await api.put(`/categorias/${id}`, cat);
  return data;
};

export const eliminarCategoria = async (id) => {
  const { data } = await api.delete(`/categorias/${id}`);
  return data;
};