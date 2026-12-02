// Shared helpers for admin product variant authoring (AddProduct / EditProduct).

export const createEmptyVariant = (globalStock, existingVariants = []) => {
  const parsedGlobal = Math.max(0, Math.floor(Number(globalStock) || 0));
  const defaultStock = existingVariants.length === 0
    ? (parsedGlobal > 0 ? parsedGlobal : 1)
    : Math.max(1, Math.floor(Number(existingVariants[existingVariants.length - 1]?.stock) || 1));

  return { size: '', color: '', sku: '', stock: defaultStock };
};

export const normalizeProductStockAndVariants = (variants = [], globalStock = 0) => {
  const parsedGlobal = Math.max(0, Math.floor(Number(globalStock) || 0));
  if (!Array.isArray(variants) || variants.length === 0) {
    return { stock: parsedGlobal, variants: [] };
  }

  const cleaned = variants.map((v) => ({
    ...v,
    size: String(v.size || '').trim(),
    stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
  }));

  const variantSum = cleaned.reduce((sum, v) => sum + v.stock, 0);
  if (variantSum === 0 && parsedGlobal > 0) {
    const count = cleaned.length;
    const base = Math.floor(parsedGlobal / count);
    const remainder = parsedGlobal % count;
    return {
      stock: parsedGlobal,
      variants: cleaned.map((v, idx) => ({
        ...v,
        stock: base + (idx < remainder ? 1 : 0),
      })),
    };
  }

  return {
    stock: variantSum > 0 ? variantSum : parsedGlobal,
    variants: cleaned,
  };
};
