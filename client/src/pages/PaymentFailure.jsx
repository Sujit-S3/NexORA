import { Link, useSearchParams } from 'react-router-dom';

export default function PaymentFailure() {
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const reason = params.get('reason');
  return (
    <main className="section container-app flex justify-center items-center min-h-[70vh]">
      <section className="card p-8 max-w-xl text-center space-y-5">
        <h1 className="text-3xl font-display">Payment not confirmed</h1>
        {reason && <p role="status">{reason}</p>}
        <p>If your account was debited, check your order status before paying again.
          A gateway confirmation may still arrive. NexORA does not request bank transfers from this page.</p>
        <Link className="btn-primary" to={/^[a-f0-9]{24}$/i.test(orderId || '') ? '/orders/' + orderId : '/orders'}>
          Check order status
        </Link>
      </section>
    </main>
  );
}
