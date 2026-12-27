import { Link, useSearchParams } from 'react-router-dom';

export default function PaymentFailure() {
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const reason = params.get('reason');
  return (
    <main className="container-app flex min-h-[70dvh] items-center justify-center bg-[#FCF3E6] pb-28 pt-32 dark:bg-[#17100D] lg:pb-20">
      <section className="tile-rose w-full max-w-xl space-y-5 rounded-[28px] border border-[#AC8870]/25 p-8 text-center dark:bg-[#211713] sm:p-12">
        <h1 className="font-playfair text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Payment not confirmed</h1>
        {reason && <p role="status" className="break-words text-[#500908] dark:text-[#DDBFA5]">{reason}</p>}
        <p className="leading-relaxed text-[#5C5B5A] dark:text-[#D8C7B4]">If your account was debited, check your order status before paying again.
          A gateway confirmation may still arrive. NexORA does not request bank transfers from this page.</p>
        <Link className="btn-primary w-full sm:w-auto" to={/^[a-f0-9]{24}$/i.test(orderId || '') ? '/orders/' + orderId : '/orders'}>
          Check order status
        </Link>
      </section>
    </main>
  );
}
