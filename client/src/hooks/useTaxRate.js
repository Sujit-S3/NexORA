import { useEffect, useState } from 'react';
import api from '@services/api';

// Tax rate is admin-configurable server-side (Settings.taxRate, default
// 15%). Cart/checkout display must match the server's order calculation.
export const useTaxRate = () => {
  const [taxRate, setTaxRate] = useState(15);
  useEffect(() => {
    let cancelled = false;
    if (typeof api.get !== 'function') return undefined;
    api.get('/settings')
      .then(({ data }) => {
        const rate = data.data?.taxRate;
        if (!cancelled && Number.isFinite(rate)) setTaxRate(rate);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  return taxRate;
};

export default useTaxRate;
