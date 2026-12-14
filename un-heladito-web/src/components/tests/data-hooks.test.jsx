import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../services/api.js';
import { useProducts } from '../../data/useProducts.js';
import { useCategories } from '../../data/useCategories.js';

vi.mock('../../services/api.js', () => ({
  api: {
    getProducts: vi.fn(),
    getCategories: vi.fn(),
  },
}));

describe('Hooks de datos del catálogo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getProducts).mockResolvedValue([]);
    vi.mocked(api.getCategories).mockResolvedValue([]);
  });

  it('normaliza los precios de los productos y aplica el precio de oferta', async () => {
    vi.mocked(api.getProducts).mockResolvedValue([
      { id: 'HT001', name: 'Chocolate', price: '5000', finalPrice: '4250' },
    ]);

    const { result } = renderHook(() => useProducts());

    await waitFor(() => expect(result.current).toHaveLength(1));
    expect(result.current[0]).toMatchObject({ originalPrice: 5000, price: 4250 });
  });

  it('usa el precio normal cuando el producto no tiene precio final', async () => {
    vi.mocked(api.getProducts).mockResolvedValue([
      { id: 'HT002', name: 'Vainilla', price: '3500' },
    ]);

    const { result } = renderHook(() => useProducts());

    await waitFor(() => expect(result.current).toHaveLength(1));
    expect(result.current[0]).toMatchObject({ originalPrice: 3500, price: 3500 });
  });

  it('vuelve a consultar los productos cuando se emite el evento de actualización', async () => {
    vi.mocked(api.getProducts)
      .mockResolvedValueOnce([{ id: 'HT001', name: 'Chocolate', price: 1000 }])
      .mockResolvedValueOnce([{ id: 'HT001', name: 'Chocolate actualizado', price: 1200 }]);

    const { result } = renderHook(() => useProducts());
    await waitFor(() => expect(result.current[0]?.name).toBe('Chocolate'));

    await act(async () => { window.dispatchEvent(new Event('unheladito:products-updated')); });
    await waitFor(() => expect(result.current[0]?.name).toBe('Chocolate actualizado'));
    expect(api.getProducts).toHaveBeenCalledTimes(2);
  });

  it('convierte los resultados de categorías de texto u objetos en nombres', async () => {
    vi.mocked(api.getCategories).mockResolvedValue([
      'Frutales',
      { id: 2, name: 'Chocolate' },
    ]);

    const { result } = renderHook(() => useCategories());

    await waitFor(() => expect(result.current).toEqual(['Frutales', 'Chocolate']));
  });

  it('actualiza las categorías cuando se emite el evento correspondiente', async () => {
    vi.mocked(api.getCategories)
      .mockResolvedValueOnce([{ id: 1, name: 'Chocolate' }])
      .mockResolvedValueOnce([{ id: 1, name: 'Chocolate' }, { id: 2, name: 'Frutales' }]);

    const { result } = renderHook(() => useCategories());
    await waitFor(() => expect(result.current).toEqual(['Chocolate']));

    await act(async () => { window.dispatchEvent(new Event('unheladito:categories-updated')); });
    await waitFor(() => expect(result.current).toEqual(['Chocolate', 'Frutales']));
    expect(api.getCategories).toHaveBeenCalledTimes(2);
  });
});
