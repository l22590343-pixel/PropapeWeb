import { useState, useEffect } from 'react';
import { getProductos } from '../services/productoService';

export function useProductos(params = {}) {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    getProductos(params)
      .then(setProductos)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [JSON.stringify(params)]);

  return { productos, loading, error, setProductos };
}