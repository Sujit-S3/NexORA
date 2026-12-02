import { describe, it, expect, afterEach } from 'vitest';
import {
  formatCurrency,
  calcDiscountPercent,
  formatCompact,
  resolveCurrencyFromPhone,
  resolveUserCurrency,
  setActiveCurrency,
} from './formatCurrency';

describe('formatCurrency', () => {
  it('formats an INR amount with the rupee symbol', () => {
    expect(formatCurrency(1299, 'INR')).toContain('1,299');
  });

  it('converts to a different currency using the fixed exchange rate', () => {
    const usd = formatCurrency(1000, 'USD');
    expect(usd).toContain('12'); // 1000 * 0.012
  });

  it('returns an em dash for null/undefined amounts', () => {
    expect(formatCurrency(null)).toBe('—');
    expect(formatCurrency(undefined)).toBe('—');
  });
});

describe('calcDiscountPercent', () => {
  it('computes the percentage off', () => {
    expect(calcDiscountPercent(1000, 750)).toBe(25);
  });

  it('returns 0 when the discounted price is not actually lower', () => {
    expect(calcDiscountPercent(1000, 1000)).toBe(0);
    expect(calcDiscountPercent(1000, 1200)).toBe(0);
  });

  it('returns 0 for missing inputs', () => {
    expect(calcDiscountPercent(0, 100)).toBe(0);
    expect(calcDiscountPercent(100, 0)).toBe(0);
  });
});

describe('formatCompact', () => {
  it('abbreviates large numbers', () => {
    expect(formatCompact(1500)).toBe('1.5K');
  });

  it('returns "0" for null/undefined', () => {
    expect(formatCompact(null)).toBe('0');
    expect(formatCompact(undefined)).toBe('0');
  });
});

describe('phone-to-currency resolution', () => {
  afterEach(() => {
    setActiveCurrency('INR');
  });

  it('resolves Indian numbers (+91) to INR and non-Indian numbers to their country currency', () => {
    expect(resolveCurrencyFromPhone('+91', '9876543210')).toBe('INR');
    expect(resolveCurrencyFromPhone('+1', '4155550100')).toBe('USD');
    expect(resolveCurrencyFromPhone('+44', '7911123456')).toBe('GBP');
    expect(resolveCurrencyFromPhone('+49', '15123456789')).toBe('EUR');
    expect(resolveCurrencyFromPhone('+971', '501234567')).toBe('AED');
    expect(resolveCurrencyFromPhone('+81', '9012345678')).toBe('JPY');
    expect(resolveCurrencyFromPhone('+91', '+447911123456')).toBe('GBP');
    expect(resolveUserCurrency(null)).toBe('INR');
    expect(resolveUserCurrency({ countryCode: '+44', mobile: '7911123456', currency: 'INR' })).toBe('GBP');
  });

  it('uses active currency as default when formatting', () => {
    setActiveCurrency('USD');
    expect(formatCurrency(1000)).toContain('$');
    setActiveCurrency('INR');
    expect(formatCurrency(1000)).toContain('₹');
  });
});
