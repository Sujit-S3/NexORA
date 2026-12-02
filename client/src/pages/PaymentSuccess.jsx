import { Navigate, useSearchParams } from 'react-router-dom';

// The order page loads the authenticated server record. A bookmarked URL
// or query parameter is not proof of payment.
export default function PaymentSuccess() {
  const [params] = useSearchParams();
  const id = params.get('orderId');
  return <Navigate replace to={/^[a-f0-9]{24}$/i.test(id || '') ? '/orders/' + id : '/orders'} />;
}
