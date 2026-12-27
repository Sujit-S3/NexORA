import { Link, useLocation } from 'react-router-dom';
import { formatPrice } from '../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';

export default function GuestReceipt() {
  useCurrency();
  const { state } = useLocation();
  const confirmed = !!state?.reference && Number.isFinite(state.total);
  return <main className="section container-app">
    <h1 className="text-3xl font-display">{confirmed ? 'Your order was placed' : 'No order receipt available'}</h1>
    {confirmed && <p className="my-6">Save your order reference <strong>{state.reference}</strong>. Amount due on delivery: {formatPrice(state.total)}.</p>}
    <Link className="btn" to="/products">Continue shopping</Link>
  </main>;
}
