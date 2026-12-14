import { describe, it, expect } from 'vitest';
import { validateRut } from '../../services/validation.js';

describe('Validación de RUN chileno', () => {
  it('acepta un RUN válido con puntos y guion', () => expect(validateRut('12.345.678-5')).toBe(true));
  it('acepta un RUN válido sin formato', () => expect(validateRut('123456785')).toBe(true));
  it('acepta K como dígito verificador cuando corresponde', () => expect(validateRut('1.000.005-K')).toBe(true));
  it('rechaza un dígito verificador incorrecto', () => expect(validateRut('12.345.678-9')).toBe(false));
  it('rechaza texto y valores vacíos', () => { expect(validateRut('')).toBe(false); expect(validateRut('abcdefgh')).toBe(false); });
});
