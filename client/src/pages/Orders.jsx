import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderService } from '@services/orderService';
import Spinner from '@components/common/Spinner';
import { useCurrency } from '@hooks/useCurrency';
import { formatPrice } from '../utils/formatPrice';

const Orders = () => {
  const currency = useCurrency();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await orderService.getMyOrders();
        setOrders(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch orders');
      } finally {
        setIsLoading(false);
      }
    };
    fetchOrders();
  }, []);

  if (isLoading) {
    return <div className="min-h-[50vh] flex justify-center items-center bg-transparent"><Spinner size="lg" /></div>;
  }

  if (error) {
    return <div className="container-app pb-28 pt-32"><div role="alert" className="rounded-[20px] border border-red-500/25 bg-red-500/10 p-5 text-red-700 dark:text-red-300">{error}</div></div>;
  }

  return (
    <div className="min-h-screen bg-[#FCF3E6] pb-28 pt-28 dark:bg-[#17100D] md:pt-32 lg:pb-20">
      <div className="container-app max-w-5xl">
        <h1 className="font-playfair mb-8 text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] lg:text-5xl">My Orders</h1>

      {orders.length === 0 ? (
        <div className="tile-cream mx-auto max-w-lg rounded-[28px] border border-[#AC8870]/25 p-8 text-center dark:bg-[#211713] sm:p-12">
          <div className="text-5xl mb-4">📦</div>
          <h2 className="font-playfair mb-2 text-3xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">No orders yet</h2>
          <p className="text-[#5C5B5A] dark:text-[#D8C7B4] mb-8">Looks like you haven&apos;t made any purchases.</p>
          <Link to="/products" className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-[#0E0605] px-8 py-3 font-semibold text-[#FCF3E6] transition-colors hover:bg-[#500908]">Start Shopping</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order._id} className="flex flex-col items-start justify-between gap-5 rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-7 md:flex-row md:items-center">
              <div className="space-y-2">
                <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Order <span className="break-all font-mono font-medium text-[#0E0605] dark:text-[#FCF3E6]">{order.orderNumber}</span></p>
                <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Placed on: <span className="font-medium text-[#0E0605] dark:text-[#FCF3E6]">{new Date(order.createdAt).toLocaleDateString()}</span></p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                    order.status === 'delivered' ? 'bg-[#EAD9C2] text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]' :
                    order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                    'bg-[#D8DEDD] text-[#0E0605] dark:bg-white/10 dark:text-[#FCF3E6]'
                  }`}>
                    {order.status.toUpperCase()}
                  </span>
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                    order.paymentInfo.status === 'paid' ? 'bg-[#EAD9C2] text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]' : 'bg-[#F7EAD8] text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]'
                  }`}>
                    PAYMENT: {order.paymentInfo.status.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="text-left md:text-right w-full md:w-auto">
                <p className="text-[#5C5B5A] dark:text-[#D8C7B4] text-sm mb-1">Total</p>
                <p className="font-bold text-xl text-[#0E0605] dark:text-[#FCF3E6] mb-3">{formatPrice(order.totalPrice, currency)}</p>
                <Link to={`/orders/${order._id}`} className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#0E0605] px-6 py-2.5 text-sm font-semibold text-[#FCF3E6] transition-colors hover:bg-[#500908] md:w-auto">View Details</Link>
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
};

export default Orders;
