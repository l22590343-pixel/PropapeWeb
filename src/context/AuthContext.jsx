import { createContext, useState, useEffect } from 'react';
import { getUser, getToken, setUser, setToken, clearSession } from '../utils/storage';
import { getMe } from '../services/authService';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(getUser());
  const [loading, setLoading] = useState(true);

  // Verifica que el token siga válido al recargar
  useEffect(() => {
    const verificar = async () => {
      const token = getToken();
      if (token) {
        try {
          const data = await getMe();
          setUserState(data);
          setUser(data);
        } catch {
          clearSession();
          setUserState(null);
        }
      }
      setLoading(false);
    };
    verificar();
  }, []);

  const login = (token, userData) => {
    setToken(token);
    setUser(userData);
    setUserState(userData);
  };

  const logout = () => {
    clearSession();
    setUserState(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}