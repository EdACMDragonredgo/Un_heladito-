import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Checkout from '../../pages/Checkout.jsx';
import * as CartContext from '../../context/CartContext.jsx';
import * as AuthContext from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';

vi.mock('../../context/CartContext.jsx', () => ({ useCart: vi.fn() }));
vi.mock('../../context/AuthContext.jsx', () => ({ useAuth: vi.fn() }));
vi.mock('../../services/api.js', () => ({ api: { createOrder: vi.fn() } }));

const clearCart = vi.fn();

function renderCheckout() {
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <Routes>
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/resultado-pago" element={<h1>Resultado del pedido</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function completeRequiredFields(user) {
  await user.selectOptions(screen.getByLabelText(/región/i), 'Región Metropolitana');
  await user.type(screen.getByLabelText(/^comuna$/i), 'Melipilla');
}

describe('Checkout y conservación del carrito', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(CartContext.useCart).mockReturnValue({
      items: [{ id: 'HT001', name: 'Chocolate', price: 1500, qty: 2 }],
      total: 3000,
      clearCart,
    });
    vi.mocked(AuthContext.useAuth).mockReturnValue({
      user: { id: 1, name: 'Ana', surname: 'Pérez', email: 'ana@example.cl', address: 'Av. Central 123', role: 'Cliente' },
      loading: false,
    });
  });

  it('conserva el carrito cuando el pago es rechazado', async () => {
    const user = userEvent.setup();
    vi.mocked(api.createOrder).mockResolvedValue({ id: 'PED001', status: 'Rechazado (simulado)' });
    renderCheckout();

    await completeRequiredFields(user);
    await user.click(screen.getByLabelText(/simular pago rechazado/i));
    await user.click(screen.getByRole('button', { name: /confirmar pedido/i }));

    expect(await screen.findByRole('heading', { name: 'Resultado del pedido' })).toBeInTheDocument();
    expect(api.createOrder).toHaveBeenCalledWith(expect.objectContaining({ payment: 'RECHAZADO_SIMULADO' }));
    expect(clearCart).not.toHaveBeenCalled();
  });

  it('vacía el carrito solamente cuando el pago queda aprobado', async () => {
    const user = userEvent.setup();
    vi.mocked(api.createOrder).mockResolvedValue({ id: 'PED002', status: 'Aprobado (simulado)' });
    renderCheckout();

    await completeRequiredFields(user);
    await user.click(screen.getByRole('button', { name: /confirmar pedido/i }));

    await waitFor(() => expect(clearCart).toHaveBeenCalledTimes(1));
    expect(api.createOrder).toHaveBeenCalledWith(expect.objectContaining({ payment: 'APROBADO_SIMULADO' }));
  });
});
