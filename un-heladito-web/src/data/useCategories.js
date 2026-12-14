import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

export function useCategories() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    let active = true;
    const refresh = () => api.getCategories().then((rows) => { if (active) setCategories((rows || []).map((item) => typeof item === 'string' ? item : item.name)); }).catch(() => {});
    refresh();
    window.addEventListener('unheladito:categories-updated', refresh);
    return () => { active = false; window.removeEventListener('unheladito:categories-updated', refresh); };
  }, []);
  return categories;
}
