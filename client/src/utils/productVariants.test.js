import { describe, it, expect } from 'vitest';
import { createEmptyVariant, normalizeProductStockAndVariants } from './productVariants';

describe('productVariants stock helpers', () => {
  it('defaults the first added variant stock to global stock instead of 0', () => {
    expect(createEmptyVariant(100, [])).toEqual({ size: '', color: '', sku: '', stock: 100 });
    expect(createEmptyVariant(0, [])).toEqual({ size: '', color: '', sku: '', stock: 1 });
  });

  it('allocates global stock across zero-stock variants and syncs global stock from variant totals', () => {
    const allocated = normalizeProductStockAndVariants(
      [{ size: '10 cm', color: 'blue', stock: 0 }],
      100,
    );
    expect(allocated.stock).toBe(100);
    expect(allocated.variants[0].stock).toBe(100);

    const summed = normalizeProductStockAndVariants(
      [{ size: 'S', stock: 4 }, { size: 'M', stock: 6 }],
      1,
    );
    expect(summed.stock).toBe(10);
  });
});
