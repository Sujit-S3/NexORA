// NexORA — Reactive Currency Hook (synced to signed-in user's phone country code)

import { useSyncExternalStore } from 'react';
import { getActiveCurrency, subscribeCurrency } from '../utils/formatCurrency';

export const useCurrency = () =>
  useSyncExternalStore(subscribeCurrency, getActiveCurrency, () => 'INR');
