import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, apiRequest, setAccessToken } from '../../services/api.js';

function response(status, data) {
  return { status, ok: status >= 200 && status < 300, text: async () => data == null ? '' : JSON.stringify(data) };
}

describe('Cliente de API REST', () => {
  beforeEach(() => { vi.restoreAllMocks(); setAccessToken(null); });
  afterEach(() => { vi.unstubAllGlobals(); setAccessToken(null); });

  it('consulta el catálogo público y envía credenciales para cookies', async () => {
    const products = [{ id: 'HT001', name: 'Chocolate', price: 4500, finalPrice: 3825 }];
    const fetchMock = vi.fn().mockResolvedValue(response(200, products));
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.getProducts()).resolves.toEqual(products);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8081/api/productos', expect.objectContaining({ credentials: 'include' }));
  });

  it('renueva la sesión y reintenta una petición que recibe 401', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(401, { message: 'Token vencido' }))
      .mockResolvedValueOnce(response(200, { accessToken: 'nuevo-token', user: { id: 1, name: 'Alex', role: 'Cliente' } }))
      .mockResolvedValueOnce(response(200, [{ id: 'HT001' }]));
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.getProducts()).resolves.toEqual([{ id: 'HT001' }]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2][1].headers.get('Authorization')).toBe('Bearer nuevo-token');
  });

  it('expone el mensaje entregado por el backend en errores HTTP', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(403, { mensaje: 'No tienes permisos.' })));
    await expect(apiRequest('/api/admin/usuarios')).rejects.toThrow('No tienes permisos.');
  });
});
