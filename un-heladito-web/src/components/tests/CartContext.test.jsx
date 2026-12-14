import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CartProvider, useCart } from '../../context/CartContext.jsx';

vi.mock('../../services/api.js', () => ({
  api: { getProducts: vi.fn().mockResolvedValue([]) },
}));

function CartProbe() {
  const { count, total, notice, addToCart, setQuantity, clearCart } = useCart();
  const product = { id: 'HT001', name: 'Chocolate', price: 1500, stock: 4, image: '/chocolate.jpg' };
  return (
    <div>
      <output aria-label="cantidad">{count}</output>
      <output aria-label="total">{total}</output>
      <p role="status">{notice}</p>
      <button onClick={() => addToCart(product, 2)}>Agregar</button>
      <button onClick={() => setQuantity('HT001', 3)}>Cambiar cantidad</button>
      <button onClick={clearCart}>Vaciar</button>
    </div>
  );
}

describe('Contexto del carrito', () => {
  beforeEach(() => localStorage.clear());

  it('agrega productos y calcula cantidad y total', async () => {
    const user = userEvent.setup();
    render(<CartProvider><CartProbe /></CartProvider>);

    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(screen.getByLabelText('cantidad')).toHaveTextContent('2');
    expect(screen.getByLabelText('total')).toHaveTextContent('3000');
    expect(screen.getByText('Chocolate se agregó al carrito.')).toBeInTheDocument();
  });

  it('actualiza cantidad y permite vaciar el carrito', async () => {
    const user = userEvent.setup();
    render(<CartProvider><CartProbe /></CartProvider>);

    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    await user.click(screen.getByRole('button', { name: 'Cambiar cantidad' }));
    expect(screen.getByLabelText('cantidad')).toHaveTextContent('3');
    expect(screen.getByLabelText('total')).toHaveTextContent('4500');

    await user.click(screen.getByRole('button', { name: 'Vaciar' }));
    expect(screen.getByLabelText('cantidad')).toHaveTextContent('0');
    expect(screen.getByLabelText('total')).toHaveTextContent('0');
  });
});
