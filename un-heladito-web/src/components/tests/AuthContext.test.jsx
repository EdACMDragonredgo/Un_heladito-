import { act, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../../context/AuthContext.jsx';
import {
  loginRequest,
  logoutRequest,
  refreshSession,
  registerRequest,
} from '../../services/api.js';

vi.mock('../../services/api.js', () => ({
  loginRequest: vi.fn(),
  logoutRequest: vi.fn(),
  refreshSession: vi.fn(),
  registerRequest: vi.fn(),
}));

function AuthProbe() {
  const { user, loading, login, register, logout } = useAuth();
  const [message, setMessage] = useState('');

  return (
    <section>
      <output data-testid="loading">{String(loading)}</output>
      <output data-testid="user">{user?.name || 'Sin sesión'}</output>
      <output data-testid="role">{user?.role || 'Sin rol'}</output>
      <output data-testid="message">{message}</output>
      <button onClick={async () => {
        const result = await login('ana@example.cl', 'Clave123');
        setMessage(result.ok ? 'Inicio correcto' : result.message);
      }}>Iniciar sesión</button>
      <button onClick={async () => {
        const result = await register({ name: 'Ana', surname: 'Pérez', run: '12.345.678-5' });
        setMessage(result.ok ? 'Registro correcto' : result.message);
      }}>Registrarse</button>
      <button onClick={async () => { await logout(); setMessage('Sesión cerrada'); }}>Cerrar sesión</button>
    </section>
  );
}

function OutsideProvider() {
  useAuth();
  return null;
}

const userSession = { id: 7, name: 'Ana Pérez', role: 'Cliente' };

function renderAuth() {
  return render(<AuthProvider><AuthProbe /></AuthProvider>);
}

describe('AuthContext: gestión de sesión y autenticación', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(refreshSession).mockResolvedValue(null);
    vi.mocked(loginRequest).mockReset();
    vi.mocked(registerRequest).mockReset();
    vi.mocked(logoutRequest).mockResolvedValue(undefined);
  });

  it('mantiene el estado de carga mientras recupera la sesión inicial', async () => {
    let resolveRefresh;
    vi.mocked(refreshSession).mockImplementation(() => new Promise((resolve) => { resolveRefresh = resolve; }));
    renderAuth();

    expect(screen.getByTestId('loading')).toHaveTextContent('true');
    await act(async () => { resolveRefresh(userSession); });
    expect(screen.getByTestId('loading')).toHaveTextContent('false');
    expect(screen.getByTestId('user')).toHaveTextContent('Ana Pérez');
  });

  it('deja al usuario sin sesión cuando refresh no encuentra una sesión válida', async () => {
    renderAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    expect(screen.getByTestId('user')).toHaveTextContent('Sin sesión');
  });

  it('guarda en contexto al usuario cuando el inicio de sesión es exitoso', async () => {
    vi.mocked(loginRequest).mockResolvedValue(userSession);
    const user = userEvent.setup();
    renderAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(loginRequest).toHaveBeenCalledWith('ana@example.cl', 'Clave123');
    expect(await screen.findByTestId('user')).toHaveTextContent('Ana Pérez');
    expect(screen.getByTestId('message')).toHaveTextContent('Inicio correcto');
  });

  it('devuelve el mensaje de error cuando falla el inicio de sesión', async () => {
    vi.mocked(loginRequest).mockRejectedValue(new Error('Credenciales incorrectas'));
    const user = userEvent.setup();
    renderAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByTestId('message')).toHaveTextContent('Credenciales incorrectas');
    expect(screen.getByTestId('user')).toHaveTextContent('Sin sesión');
  });

  it('registra al usuario y actualiza la sesión con el usuario devuelto por la API', async () => {
    vi.mocked(registerRequest).mockResolvedValue(userSession);
    const user = userEvent.setup();
    renderAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await user.click(screen.getByRole('button', { name: 'Registrarse' }));

    expect(registerRequest).toHaveBeenCalledWith({ name: 'Ana', surname: 'Pérez', run: '12.345.678-5' });
    expect(await screen.findByTestId('user')).toHaveTextContent('Ana Pérez');
    expect(screen.getByTestId('message')).toHaveTextContent('Registro correcto');
  });

  it('devuelve el error del backend cuando falla el registro', async () => {
    vi.mocked(registerRequest).mockRejectedValue(new Error('RUN ya registrado'));
    const user = userEvent.setup();
    renderAuth();
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));

    await user.click(screen.getByRole('button', { name: 'Registrarse' }));

    expect(await screen.findByTestId('message')).toHaveTextContent('RUN ya registrado');
    expect(screen.getByTestId('user')).toHaveTextContent('Sin sesión');
  });

  it('cierra la sesión local después de llamar al servicio de logout', async () => {
    vi.mocked(refreshSession).mockResolvedValue(userSession);
    const user = userEvent.setup();
    renderAuth();
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('Ana Pérez'));

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(logoutRequest).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('user')).toHaveTextContent('Sin sesión');
    expect(screen.getByTestId('message')).toHaveTextContent('Sesión cerrada');
  });

  it('lanza un error claro si useAuth se utiliza fuera de AuthProvider', () => {
    expect(() => render(<OutsideProvider />)).toThrow('useAuth debe usarse dentro de AuthProvider.');
  });
});
