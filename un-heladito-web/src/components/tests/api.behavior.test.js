import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  api,
  apiRequest,
  getAccessToken,
  loginRequest,
  logoutRequest,
  refreshSession,
  registerRequest,
  setAccessToken,
} from '../../services/api.js';

function makeResponse(status, data, rawText) {
  const text = rawText !== undefined
    ? rawText
    : data == null ? '' : typeof data === 'string' ? data : JSON.stringify(data);
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => text,
  };
}

describe('api.js: autenticación, solicitudes y manejo de errores', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', vi.fn());
    setAccessToken(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setAccessToken(null);
  });

  it('guarda y elimina el access token en memoria', () => {
    setAccessToken('token-prueba');
    expect(getAccessToken()).toBe('token-prueba');
    setAccessToken(null);
    expect(getAccessToken()).toBe(null);
  });

  it('incluye Authorization y Content-Type cuando existe un token y un body JSON', async () => {
    setAccessToken('token-abc');
    vi.mocked(fetch).mockResolvedValue(makeResponse(200, { ok: true }));

    await apiRequest('/api/prueba', { method: 'POST', body: JSON.stringify({ nombre: 'Test' }) });

    const [, options] = fetch.mock.calls[0];
    expect(options.headers.get('Authorization')).toBe('Bearer token-abc');
    expect(options.headers.get('Content-Type')).toBe('application/json');
    expect(options.credentials).toBe('include');
  });

  it('devuelve null cuando el backend responde HTTP 204', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse(204, null));
    await expect(apiRequest('/api/recurso/1', { method: 'DELETE' })).resolves.toBeNull();
  });

  it('devuelve texto cuando la respuesta no contiene JSON', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse(200, null, 'Operación completada'));
    await expect(apiRequest('/api/mensaje')).resolves.toBe('Operación completada');
  });

  it('adjunta status y data al error cuando el backend responde con error', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse(422, { mensaje: 'Datos inválidos' }));
    const request = apiRequest('/api/registro', { method: 'POST' });
    await expect(request).rejects.toMatchObject({ message: 'Datos inválidos', status: 422, data: { mensaje: 'Datos inválidos' } });
  });

  it('usa un mensaje genérico cuando el backend no entrega detalle del error', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse(500, null));
    await expect(apiRequest('/api/error')).rejects.toThrow('Error HTTP 500');
  });

  it('inicia sesión, guarda el token y devuelve solamente los datos del usuario', async () => {
    const session = { accessToken: 'access-1', user: { id: 1, name: 'Ana' } };
    vi.mocked(fetch).mockResolvedValue(makeResponse(200, session));

    await expect(loginRequest('ana@example.cl', 'Clave123')).resolves.toEqual(session.user);
    expect(getAccessToken()).toBe('access-1');
    expect(fetch.mock.calls[0][0]).toBe('http://localhost:8081/api/auth/login');
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ email: 'ana@example.cl', password: 'Clave123' });
  });

  it('registra al usuario, guarda el token y devuelve el usuario', async () => {
    const payload = { name: 'Ana', surname: 'Pérez', run: '12.345.678-5', address: 'Av. Central 123' };
    const session = { accessToken: 'access-2', user: { id: 2, name: 'Ana Pérez' } };
    vi.mocked(fetch).mockResolvedValue(makeResponse(201, session));

    await expect(registerRequest(payload)).resolves.toEqual(session.user);
    expect(getAccessToken()).toBe('access-2');
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual(payload);
  });

  it('borra el token aunque el endpoint de logout no esté disponible', async () => {
    setAccessToken('token-vigente');
    vi.mocked(fetch).mockRejectedValue(new Error('Servidor desconectado'));

    await expect(logoutRequest()).resolves.toBeUndefined();
    expect(getAccessToken()).toBe(null);
  });

  it('limpia el token cuando no se puede recuperar la sesión', async () => {
    setAccessToken('token-vencido');
    vi.mocked(fetch).mockResolvedValue(makeResponse(401, { message: 'Refresh inválido' }));

    await expect(refreshSession()).resolves.toBe(null);
    expect(getAccessToken()).toBe(null);
  });

  it('renueva el token y reintenta una petición protegida que recibió 401', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeResponse(401, { message: 'Token vencido' }))
      .mockResolvedValueOnce(makeResponse(200, { accessToken: 'token-renovado', user: { id: 3, name: 'Luis' } }))
      .mockResolvedValueOnce(makeResponse(200, [{ id: 'HT001' }]));

    await expect(api.getProducts()).resolves.toEqual([{ id: 'HT001' }]);
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls[2][1].headers.get('Authorization')).toBe('Bearer token-renovado');
  });

  it('construye los filtros del catálogo como parámetros URL', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse(200, []));
    await api.getProducts({ category: 'Frutales', search: 'frutilla', sort: 'price-asc' });
    expect(fetch.mock.calls[0][0]).toBe('http://localhost:8081/api/productos?category=Frutales&search=frutilla&sort=price-asc');
  });

  it('actualiza una categoría buscando primero su identificador', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(makeResponse(200, [{ id: 8, name: 'Frutales' }]))
      .mockResolvedValueOnce(makeResponse(200, { id: 8, name: 'Frutas' }));

    await api.updateCategory('Frutales', 'Frutas');
    expect(fetch).toHaveBeenNthCalledWith(2, 'http://localhost:8081/api/categorias/8', expect.objectContaining({ method: 'PUT' }));
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ name: 'Frutas' });
  });

  it('muestra un error claro al intentar actualizar una categoría inexistente', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse(200, [{ id: 1, name: 'Chocolate' }]));
    await expect(api.updateCategory('Frutales', 'Frutas')).rejects.toThrow('No se encontró la categoría.');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('convierte el rol visible al código esperado por el backend', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse(200, { ok: true }));
    await api.updateUserRole(12, 'Vendedor');
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ role: 'VENDEDOR' });
    expect(fetch.mock.calls[0][0]).toBe('http://localhost:8081/api/admin/usuarios/12/rol');
  });
});
