import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AdminDashboard from '../../pages/admin/AdminDashboard.jsx';
import * as AuthContext from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';

vi.mock('../../context/AuthContext.jsx', () => ({ useAuth: vi.fn() }));
vi.mock('../../data/useProducts.js', () => ({ useProducts: () => [] }));
vi.mock('../../data/useCategories.js', () => ({ useCategories: () => ['Helados tradicionales'] }));
vi.mock('../../services/api.js', () => ({
  api: {
    getAllOrders: vi.fn().mockResolvedValue([]),
    getUsers: vi.fn().mockResolvedValue([]),
  },
}));

describe('Panel de vendedor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(AuthContext.useAuth).mockReturnValue({
      user: { id: 7, name: 'Alex Vendedor', role: 'Vendedor' },
      loading: false,
    });
  });

  it('muestra inventario y pedidos, pero no expone gestión de usuarios ni categorías', async () => {
    render(
      <MemoryRouter initialEntries={['/vendedor']}>
        <Routes><Route path="/vendedor" element={<AdminDashboard />} /></Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Panel de vendedor' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Agregar producto' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Productos registrados' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pedidos registrados' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Categorías' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Usuarios registrados' })).not.toBeInTheDocument();

    await waitFor(() => expect(api.getAllOrders).toHaveBeenCalledTimes(1));
    expect(api.getUsers).not.toHaveBeenCalled();
  });
});
