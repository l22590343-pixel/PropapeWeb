import api from './api';

export const login = async (correo, password) => {
  const { data } = await api.post('/auth/login', { correo, password });
  return data; // { token, user }
};

export const register = async (formData) => {
  const { data } = await api.post('/auth/register', formData);
  return data;
};

export const getMe = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};