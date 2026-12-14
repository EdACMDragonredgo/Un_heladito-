import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Register from '../../pages/Register';
import * as AuthContext from '../../context/AuthContext.jsx';

vi.mock('../../context/AuthContext.jsx', () => ({ useAuth: vi.fn() }));

describe('Página Register', () => {
  beforeEach(() => { vi.mocked(AuthContext.useAuth).mockReturnValue({ user: null, loading: false, register: vi.fn() }); });

  it('renderiza los campos personales obligatorios solicitados por la rúbrica', () => {
    render(<MemoryRouter><Register /></MemoryRouter>);
    expect(screen.getByLabelText(/nombres/i)).toBeRequired();
    expect(screen.getByLabelText(/apellidos/i)).toBeRequired();
    expect(screen.getByLabelText(/^run$/i)).toBeRequired();
    expect(screen.getByLabelText(/dirección/i)).toBeRequired();
  });

  it('actualiza los valores de nombre, apellidos y correo', async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><Register /></MemoryRouter>);
    await user.type(screen.getByLabelText(/nombres/i), 'Alex');
    await user.type(screen.getByLabelText(/apellidos/i), 'Soto');
    await user.type(screen.getByLabelText(/correo electrónico/i), 'alex@example.com');
    expect(screen.getByLabelText(/nombres/i)).toHaveValue('Alex');
    expect(screen.getByLabelText(/apellidos/i)).toHaveValue('Soto');
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveValue('alex@example.com');
  });

  it('rechaza contraseñas que no coinciden', async () => {
    const user = userEvent.setup();
    const register = vi.fn();
    vi.mocked(AuthContext.useAuth).mockReturnValue({ user: null, loading: false, register });
    render(<MemoryRouter><Register /></MemoryRouter>);
    await user.type(screen.getByLabelText(/nombres/i), 'Alex');
    await user.type(screen.getByLabelText(/apellidos/i), 'Soto');
    await user.type(screen.getByLabelText(/^run$/i), '12.345.678-5');
    await user.type(screen.getByLabelText(/dirección/i), 'Av. Central 123');
    await user.type(screen.getByLabelText(/correo electrónico/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^contraseña$/i), 'clave1234');
    await user.type(screen.getByLabelText(/confirmar contraseña/i), 'otra1234');
    await user.click(screen.getByRole('button', { name: /crear mi cuenta/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/las contraseñas no coinciden/i);
    expect(register).not.toHaveBeenCalled();
  });

  it('rechaza un RUN con dígito verificador incorrecto', async () => {
    const user = userEvent.setup();
    const register = vi.fn();
    vi.mocked(AuthContext.useAuth).mockReturnValue({ user: null, loading: false, register });
    render(<MemoryRouter><Register /></MemoryRouter>);
    await user.type(screen.getByLabelText(/nombres/i), 'Alex');
    await user.type(screen.getByLabelText(/apellidos/i), 'Soto');
    await user.type(screen.getByLabelText(/^run$/i), '12.345.678-9');
    await user.type(screen.getByLabelText(/dirección/i), 'Av. Central 123');
    await user.type(screen.getByLabelText(/correo electrónico/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^contraseña$/i), 'clave1234');
    await user.type(screen.getByLabelText(/confirmar contraseña/i), 'clave1234');
    await user.click(screen.getByRole('button', { name: /crear mi cuenta/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/run no es válido/i);
    expect(register).not.toHaveBeenCalled();
  });

  it('envía al backend todos los datos requeridos cuando el formulario es válido', async () => {
    const user = userEvent.setup();
    const register = vi.fn().mockResolvedValue({ ok: false, message: 'Prueba controlada' });
    vi.mocked(AuthContext.useAuth).mockReturnValue({ user: null, loading: false, register });
    render(<MemoryRouter><Register /></MemoryRouter>);
    await user.type(screen.getByLabelText(/nombres/i), 'Alex');
    await user.type(screen.getByLabelText(/apellidos/i), 'Soto');
    await user.type(screen.getByLabelText(/^run$/i), '12.345.678-5');
    await user.type(screen.getByLabelText(/dirección/i), 'Av. Central 123');
    await user.type(screen.getByLabelText(/correo electrónico/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^contraseña$/i), 'clave1234');
    await user.type(screen.getByLabelText(/confirmar contraseña/i), 'clave1234');
    await user.click(screen.getByRole('button', { name: /crear mi cuenta/i }));
    expect(register).toHaveBeenCalledWith({ name: 'Alex', surname: 'Soto', run: '12.345.678-5', address: 'Av. Central 123', email: 'alex@example.com', password: 'clave1234' });
    expect(await screen.findByRole('status')).toHaveTextContent('Prueba controlada');
  });
});
