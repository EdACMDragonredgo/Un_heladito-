import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.getProducts().then((rows) => {
      if (active) setProducts((rows || []).map((product) => ({ ...product, originalPrice: Number(product.price), price: Number(product.finalPrice ?? product.price) })));
    }).catch((reason) => { if (active) setError(reason.message || 'No fue posible cargar el catálogo.'); })
      .finally(() => { if (active) setLoading(false); });
    const refresh = () => api.getProducts().then((rows) => { if (active) setProducts((rows || []).map((product) => ({ ...product, originalPrice: Number(product.price), price: Number(product.finalPrice ?? product.price) }))); }).catch(() => {});
    window.addEventListener('unheladito:products-updated', refresh);
    return () => { active = false; window.removeEventListener('unheladito:products-updated', refresh); };
  }, []);
  return products;
}
