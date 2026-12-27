import { Link, useLocation } from 'react-router-dom';
import { formatPrice } from '../utils/formatPrice';
import { useCurrency } from '@hooks/useCurrency';

export default function GuestReceipt() {
  useCurrency();
  const { state } = useLocation();
  const confirmed = !!state?.reference && Number.isFinite(state.total);
  return <main className="container-app flex min-h-[70dvh] items-center justify-center bg-[#FCF3E6] pb-28 pt-32 dark:bg-[#17100D] lg:pb-20"><section className="tile-cream w-full max-w-xl rounded-[28px] border border-[#AC8870]/25 p-8 text-center dark:bg-[#211713] sm:p-12">
    <h1 className="font-playfair text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">{confirmed ? 'Your order was placed' : 'No order receipt available'}</h1>
    {confirmed && <p className="my-6 leading-relaxed text-[#5C5B5A] dark:text-[#D8C7B4]">Save your order reference <strong className="break-all text-[#0E0605] dark:text-[#FCF3E6]">{state.reference}</strong>. Amount due on delivery: {formatPrice(state.total)}.</p>}
    <Link className="btn-primary mt-2 w-full sm:w-auto" to="/products">Continue shopping</Link></section>
  </main>;
}
