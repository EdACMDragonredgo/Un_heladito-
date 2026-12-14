import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CartProvider, useCart } from '../../context/CartContext.jsx';
import { api } from '../../services/api.js';

vi.mock('../../services/api.js', () => ({
  api: { getProducts: vi.fn() },
}));

const product = {
  id: 'HT001',
  name: 'Helado de chocolate',
  price: 1500,
  stock: 4,
  image: '/chocolate.jpg',
};

function CartProbe() {
  const cart = useCart();
  return (
    <section>
      <output data-testid="count">{cart.count}</output>
      <output data-testid="total">{cart.total}</output>
      <output data-testid="items">{JSON.stringify(cart.items)}</output>
      <p role="status">{cart.notice}</p>
      <button onClick={() => cart.addToCart(product, 1)}>Agregar uno</button>
      <button onClick={() => cart.addToCart(product, 3)}>Agregar tres</button>
      <button onClick={() => cart.addToCart({ ...product, stock: 0 }, 1)}>Agregar sin stock</button>
      <button onClick={() => cart.setQuantity('HT001', 9)}>Solicitar nueve</button>
      <button onClick={() => cart.setQuantity('HT001', 0)}>Quitar por cantidad cero</button>
      <button onClick={() => cart.removeFromCart('HT001')}>Eliminar producto</button>
      <button onClick={() => cart.dismissNotice()}>Cerrar aviso</button>
      <button onClick={() => cart.clearCart()}>Vaciar carrito</button>
    </section>
  );
}

function renderCart() {
  return render(<CartProvider><CartProbe /></CartProvider>);
}

describe('CartContext: reglas del carrito', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(api.getProducts).mockResolvedValue([]);
  });

  it('rechaza datos guardados corruptos y comienza con el carrito vacío', () => {
    localStorage.setItem('unheladito_cart', '{json-invalido');

    // Este caso solo prueba la lectura inicial del carrito. Dejamos pendiente
    // la petición del catálogo para evitar una actualización de estado ajena
    // a la prueba después de que render() haya terminado.
    vi.mocked(api.getProducts).mockReturnValue(new Promise(() => {}));

    renderCart();
    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByTestId('items')).toHaveTextContent('[]');
  });

  it('recupera y normaliza las cantidades y precios guardados en localStorage', async () => {
    localStorage.setItem('unheladito_cart', JSON.stringify([
      { id: 'HT001', name: 'Chocolate', price: '1500', qty: 0, stock: '4' },
      { name: 'Sin identificador', price: 1000, qty: 2 },
    ]));
    renderCart();

    await waitFor(() => expect(screen.getByTestId('items')).toHaveTextContent('"qty":1'));
    expect(screen.getByTestId('count')).toHaveTextContent('1');
    expect(screen.getByTestId('total')).toHaveTextContent('1500');
    expect(screen.getByTestId('items')).not.toHaveTextContent('Sin identificador');
  });

  it('no agrega un producto sin stock y muestra una advertencia', async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByRole('button', { name: 'Agregar sin stock' }));

    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByText('Este producto no tiene stock disponible.')).toBeInTheDocument();
  });

  it('rechaza una cantidad que supera el stock disponible', async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByRole('button', { name: 'Agregar tres' }));
    expect(screen.getByTestId('count')).toHaveTextContent('3');
    await user.click(screen.getByRole('button', { name: 'Agregar tres' }));

    expect(screen.getByTestId('count')).toHaveTextContent('3');
    expect(screen.getByText('Stock máximo disponible de Helado de chocolate: 4.')).toBeInTheDocument();
  });

  it('suma unidades del mismo producto y calcula el total', async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByRole('button', { name: 'Agregar uno' }));
    await user.click(screen.getByRole('button', { name: 'Agregar uno' }));

    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(screen.getByTestId('total')).toHaveTextContent('3000');
  });

  it('limita la cantidad solicitada al stock máximo del producto', async () => {
    const user = userEvent.setup();
    renderCart();
    await user.click(screen.getByRole('button', { name: 'Agregar uno' }));
    await user.click(screen.getByRole('button', { name: 'Solicitar nueve' }));

    expect(screen.getByTestId('count')).toHaveTextContent('4');
  });

  it('elimina el producto cuando la cantidad se establece en cero', async () => {
    const user = userEvent.setup();
    renderCart();
    await user.click(screen.getByRole('button', { name: 'Agregar uno' }));
    await user.click(screen.getByRole('button', { name: 'Quitar por cantidad cero' }));

    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByTestId('items')).toHaveTextContent('[]');
  });

  it('permite eliminar un producto y vaciar completamente el carrito', async () => {
    const user = userEvent.setup();
    renderCart();
    await user.click(screen.getByRole('button', { name: 'Agregar uno' }));
    await user.click(screen.getByRole('button', { name: 'Eliminar producto' }));
    expect(screen.getByTestId('count')).toHaveTextContent('0');

    await user.click(screen.getByRole('button', { name: 'Agregar uno' }));
    await user.click(screen.getByRole('button', { name: 'Vaciar carrito' }));
    expect(screen.getByTestId('items')).toHaveTextContent('[]');
  });

  it('permite cerrar el aviso mostrado al usuario', async () => {
    const user = userEvent.setup();
    renderCart();
    await user.click(screen.getByRole('button', { name: 'Agregar sin stock' }));
    expect(screen.getByText('Este producto no tiene stock disponible.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cerrar aviso' }));
    expect(screen.queryByText('Este producto no tiene stock disponible.')).not.toBeInTheDocument();
  });

  it('actualiza precio, nombre e inventario con los datos actuales del catálogo', async () => {
    localStorage.setItem('unheladito_cart', JSON.stringify([
      { ...product, qty: 2 },
    ]));
    vi.mocked(api.getProducts).mockResolvedValue([
      { id: 'HT001', name: 'Chocolate actualizado', price: 2000, finalPrice: 1700, image: '/nuevo.jpg', stock: 5 },
    ]);
    renderCart();

    await waitFor(() => expect(screen.getByTestId('items')).toHaveTextContent('Chocolate actualizado'));
    expect(screen.getByTestId('total')).toHaveTextContent('3400');
    expect(screen.getByTestId('items')).toHaveTextContent('"stock":5');
  });
});
