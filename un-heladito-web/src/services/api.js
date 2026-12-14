const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8081').replace(/\/$/, '');
let accessToken = null;
let refreshPromise = null;

export function setAccessToken(token) { accessToken = token || null; }
export function getAccessToken() { return accessToken; }

async function parseResponse(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

export async function apiRequest(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  let response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers, credentials: 'include' });

  if (response.status === 401 && retry && !path.startsWith('/api/auth/')) {
    const refreshed = await refreshSession();
    if (refreshed) return apiRequest(path, options, false);
  }

  const data = await parseResponse(response);
  if (!response.ok) {
    const baseMessage = data?.mensaje || data?.message || data?.error || (typeof data === 'string' ? data : null) || `Error HTTP ${response.status}`;
    const fieldLabels = {
      name: 'Nombres',
      surname: 'Apellidos',
      run: 'RUN',
      address: 'Dirección',
      email: 'Correo electrónico',
      password: 'Contraseña',
    };
    const fieldErrors = data?.campos && typeof data.campos === 'object'
      ? Object.entries(data.campos)
          .filter(([, detail]) => typeof detail === 'string' && detail.trim())
          .map(([field, detail]) => `${fieldLabels[field] || field}: ${detail}`)
      : [];
    const message = fieldErrors.length
      ? `${baseMessage} ${fieldErrors.join(' ')}`
      : baseMessage;

    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    error.fields = data?.campos || {};
    throw error;
  }
  return data;
}

export async function loginRequest(email, password) {
  const result = await apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }, false);
  setAccessToken(result.accessToken);
  return result.user;
}

export async function registerRequest(payload) {
  const result = await apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }, false);
  setAccessToken(result.accessToken);
  return result.user;
}

export async function refreshSession() {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const result = await apiRequest('/api/auth/refresh', { method: 'POST' }, false);
      setAccessToken(result.accessToken);
      return result.user;
    } catch {
      setAccessToken(null);
      return null;
    }
  })();
  try { return await refreshPromise; }
  finally { refreshPromise = null; }
}

export async function logoutRequest() {
  try { await apiRequest('/api/auth/logout', { method: 'POST' }, false); }
  catch { /* La sesión local también debe cerrarse si el servidor no responde. */ }
  finally { setAccessToken(null); }
}

export const api = {
  getProducts: (params = {}) => {
    const query = new URLSearchParams();
    if (params.category) query.set('category', params.category);
    if (params.search) query.set('search', params.search);
    if (params.sort) query.set('sort', params.sort);
    return apiRequest(`/api/productos${query.size ? `?${query}` : ''}`);
  },
  getCategories: () => apiRequest('/api/categorias'),
  createOrder: (payload) => apiRequest('/api/pedidos', { method: 'POST', body: JSON.stringify(payload) }),
  getMyOrders: () => apiRequest('/api/pedidos/mis-pedidos'),
  getAllOrders: () => apiRequest('/api/pedidos'),
  createProduct: (payload) => apiRequest('/api/productos', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) => apiRequest(`/api/productos/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProduct: (id) => apiRequest(`/api/productos/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createCategory: (name) => apiRequest('/api/categorias', { method: 'POST', body: JSON.stringify({ name }) }),
  updateCategory: async (oldName, name) => { const rows = await apiRequest('/api/categorias'); const category = rows.find((row) => row.name === oldName); if (!category) throw new Error('No se encontró la categoría.'); return apiRequest(`/api/categorias/${category.id}`, { method: 'PUT', body: JSON.stringify({ name }) }); },
  deleteCategory: async (name) => { const rows = await apiRequest('/api/categorias'); const category = rows.find((row) => row.name === name); if (!category) throw new Error('No se encontró la categoría.'); return apiRequest(`/api/categorias/${category.id}`, { method: 'DELETE' }); },
  getUsers: () => apiRequest('/api/admin/usuarios'),
  updateUserRole: (id, role) => apiRequest(`/api/admin/usuarios/${id}/rol`, { method: 'PATCH', body: JSON.stringify({ role: role === 'Administrador' ? 'ADMINISTRADOR' : role === 'Vendedor' ? 'VENDEDOR' : 'CLIENTE' }) }),
  updateUserActive: (id, active) => apiRequest(`/api/admin/usuarios/${id}/estado`, { method: 'PATCH', body: JSON.stringify({ active }) }),
};
