import { describe, expect, it } from 'vitest';
import {
  calculateCartCount,
  calculateCartTotal,
  formatCLP,
  validateCheckoutForm,
} from '../../services/format.js';

const validCheckout = {
  name: 'Ana Pérez',
  email: 'ana@example.cl',
  street: 'Av. Central 123',
  region: 'Región Metropolitana',
  commune: 'Melipilla',
  delivery: 'Domicilio',
};

describe('format.js: casos adicionales de formato y validación', () => {
  it('formatea cero como moneda chilena', () => {
    expect(formatCLP(0)).toContain('$0');
  });

  it('formatea valores numéricos recibidos como texto', () => {
    expect(formatCLP('2500')).toContain('$2.500');
  });

  it('devuelve cero si el valor no puede convertirse a número', () => {
    expect(formatCLP('no-es-numero')).toContain('$0');
  });

  it('calcula cero elementos cuando las cantidades son cero o negativas', () => {
    expect(calculateCartCount([{ qty: 0 }, { qty: -2 }, { qty: 'no-numérico' }])).toBe(0);
  });

  it('suma cantidades decimales convertibles y mantiene las positivas', () => {
    expect(calculateCartCount([{ qty: '2' }, { qty: 1.5 }, { qty: -1 }])).toBe(3.5);
  });

  it('calcula el total ignorando precios o cantidades no numéricas', () => {
    expect(calculateCartTotal([
      { price: '1500', qty: '2' },
      { price: 'inválido', qty: 3 },
      { price: 1000, qty: 'inválido' },
    ])).toBe(3000);
  });

  it('no devuelve errores cuando todos los datos del despacho son válidos', () => {
    expect(validateCheckoutForm(validCheckout)).toEqual({});
  });

  it('rechaza nombre de una sola letra y campos que contienen solo espacios', () => {
    const errors = validateCheckoutForm({
      ...validCheckout,
      name: 'A',
      street: '   ',
      region: ' ',
      commune: '',
      delivery: '',
    });
    expect(errors.name).toBe('Ingresa tu nombre completo.');
    expect(errors.street).toBe('Ingresa la calle y el número.');
    expect(errors.region).toBe('Selecciona una región.');
    expect(errors.commune).toBe('Selecciona o escribe una comuna.');
    expect(errors.delivery).toBe('Selecciona una opción de entrega.');
  });

  it('rechaza correos con formato incorrecto', () => {
    const errors = validateCheckoutForm({ ...validCheckout, email: 'ana@' });
    expect(errors.email).toBe('Ingresa un correo válido.');
  });
});
