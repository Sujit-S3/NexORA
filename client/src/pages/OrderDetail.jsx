import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { orderService } from '@services/orderService';
import { paymentService } from '@services/paymentService';
import { useAuth } from '@context/AuthContext';
import { openRazorpayCheckout } from '../utils/razorpay';
import Spinner from '@components/common/Spinner';
import { useCurrency } from '@hooks/useCurrency';
import { formatPrice } from '../utils/formatPrice';

const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currency = useCurrency();
  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paymentError, setPaymentError] = useState('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const handleCancelOrder = async () => {
    if (!window.confirm('Cancel this order? Stock will be released.')) return;
    setCancelling(true);
    setCancelError('');
    try {
      const { data } = await orderService.cancel(id, 'Customer requested cancellation');
      setOrder(data.data);
    } catch (err) {
      setCancelError(err.response?.data?.message || 'Could not cancel this order.');
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await orderService.getById(id);
        setOrder(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch order details');
      } finally {
        setIsLoading(false);
      }
    };
    fetchOrder();
  }, [id]);

  const handleRetryPayment = async () => {
    setPaymentError('');
    setIsProcessingPayment(true);
    try {
      if (order?.paymentInfo?.method === 'cod') {
        // COD orders have nothing to verify with a gateway — never create
        // a payment record for them.
        setIsProcessingPayment(false);
        return;
      }
      const paymentRes = await paymentService.initiate({ orderId: id });
      const { _id: paymentId, razorpayOrderId, razorpayKeyId, amount, currency } = paymentRes.data.data;

      if (!razorpayOrderId) {
        setIsProcessingPayment(false);
        return;
      }

      const opened = await openRazorpayCheckout({
        razorpayKeyId,
        razorpayOrderId,
        amount,
        currency,
        prefill: { name: user?.name, email: user?.email },
        onSuccess: async (response) => {
          try {
            await paymentService.verify({
              paymentId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            navigate(`/order-success?orderId=${id}`);
          } catch {
            navigate(`/payment-failure?orderId=${id}&paymentId=${paymentId}`);
          }
        },
        onFailure: (reason) => {
          setIsProcessingPayment(false);
          navigate(`/payment-failure?orderId=${id}&paymentId=${paymentId}&reason=${encodeURIComponent(reason || 'Payment was not completed')}`);
        },
      });
      if (!opened) {
        setIsProcessingPayment(false);
      }
    } catch (err) {
      setPaymentError(err.response?.data?.message || 'Payment initiation failed');
      setIsProcessingPayment(false);
    }
  };

  if (isLoading) {
    return <div className="min-h-[50vh] flex justify-center items-center"><Spinner size="lg" /></div>;
  }

  if (error || !order) {
    return <div className="container-app pb-28 pt-32"><div role="alert" className="rounded-[20px] border border-red-500/25 bg-red-500/10 p-5 text-red-700 dark:text-red-300">{error || 'Order not found'}</div></div>;
  }

  return (
    <div className="container-app animate-fade-in bg-[#FCF3E6] pb-28 pt-28 dark:bg-[#17100D] md:pt-32 lg:pb-20">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-playfair text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] lg:text-5xl">Order Details</h1>
        <Link to="/orders" className="inline-flex min-h-[44px] items-center rounded-full border border-[#0E0605]/20 px-5 font-semibold text-[#500908] transition-colors hover:bg-[#F7EAD8] dark:border-[#DDBFA5]/30 dark:text-[#DDBFA5] dark:hover:bg-white/10">← Back to Orders</Link>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-8">
        {/* Left Side: Items & Details */}
        <div className="space-y-5 lg:col-span-2">
          
          {/* Status Header */}
          <div className="tile-sand flex flex-col items-start justify-between gap-5 rounded-[28px] border border-[#AC8870]/25 p-6 dark:bg-[#211713] sm:p-8 md:flex-row md:items-center">
            <div>
              <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Order Number</p>
              <p className="break-all font-mono text-lg font-bold text-[#0E0605] dark:text-[#FCF3E6]">{order.orderNumber}</p>
            </div>
            <div>
              <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Date Placed</p>
              <p className="font-medium text-[#0E0605] dark:text-[#FCF3E6]">{new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Status</p>
              <span className={`px-3 py-1 mt-1 inline-block text-sm rounded-full font-bold ${
                order.status === 'delivered' ? 'bg-[#EAD9C2] text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]' :
                order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                'bg-[#D8DEDD] text-[#0E0605] dark:bg-white/10 dark:text-[#FCF3E6]'
              }`}>
                {order.status.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Items List */}
          <div className="rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-8">
            <h2 className="font-playfair mb-6 text-3xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Items Ordered</h2>
            <div className="space-y-6">
              {order.items.map((item) => (
                <div key={item._id} className="flex flex-wrap items-center gap-4 border-b border-[#AC8870]/20 pb-6 last:border-0 last:pb-0 dark:border-[#DDBFA5]/15">
                  <div className="tile-cream h-20 w-20 shrink-0 overflow-hidden rounded-[20px] dark:bg-white/5">
                    {item.image ? (
                      <img src={item.image} alt={item.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#5C5B5A] dark:text-[#D8C7B4]">No Image</div>
                    )}
                  </div>
                  <div className="min-w-[10rem] flex-1">
                    <Link to={`/product/${item.product}`} className="inline-flex min-h-[44px] items-center font-playfair text-lg font-medium text-[#0E0605] transition-colors hover:text-[#500908] dark:text-[#FCF3E6] dark:hover:text-[#DDBFA5]">
                      {item.name}
                    </Link>
                    <p className="mt-1 text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">
                      Quantity: {item.quantity}
                      {item.size && ` • Size: ${item.size}`}
                      {item.color && ` • ${item.color}`}
                    </p>
                    
                    {/* Fit Intelligence Tags */}
                    {(item.fitType || item.fitWarning) && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {item.fitType && (
                          <span className="inline-flex items-center rounded-full border border-[#AC8870]/40 bg-[#F7EAD8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]">
                            Fit: {item.fitType}
                          </span>
                        )}
                        {item.confidence && (
                          <span className="inline-flex items-center rounded-full border border-[#AC8870]/30 bg-[#F7EAD8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#5C5B5A] dark:bg-white/10 dark:text-[#D8C7B4]">
                            {item.confidence}%
                          </span>
                        )}
                        {item.fitWarning && (
                          <span className="inline-flex items-center rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-red-600 dark:text-red-300">
                            {item.fitWarning}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="text-right font-bold text-[#0E0605] dark:text-[#FCF3E6]">
                    {formatPrice(item.price * item.quantity, currency)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Summary & Payment */}
        <div className="space-y-5">
          
          {/* Order Summary */}
          <div className="rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-8">
            <h2 className="font-playfair mb-6 text-3xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Summary</h2>
            <div className="mb-6 space-y-3 border-b border-[#AC8870]/20 pb-6 text-[#5C5B5A] dark:border-[#DDBFA5]/15 dark:text-[#D8C7B4]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-medium text-[#0E0605] dark:text-[#FCF3E6]">{formatPrice(order.itemsPrice, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-medium text-[#0E0605] dark:text-[#FCF3E6]">{formatPrice(order.shippingPrice, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Taxes</span>
                <span className="font-medium text-[#0E0605] dark:text-[#FCF3E6]">{formatPrice(order.taxPrice, currency)}</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-bold text-[#0E0605] dark:text-[#FCF3E6] text-lg">Total</span>
              <span className="text-2xl font-bold text-[#500908] dark:text-[#DDBFA5]">{formatPrice(order.totalPrice, currency)}</span>
            </div>
          </div>

          {/* Payment & Shipping Info */}
          <div className="space-y-6 rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-8">
            <div>
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-[#0E0605] dark:text-[#FCF3E6]">Payment Information</h3>
              <p className="text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Method: <span className="font-medium capitalize">{order.paymentInfo.method}</span></p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">
                Status: 
                <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                  order.paymentInfo.status === 'paid' ? 'bg-[#EAD9C2] text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]' : 'bg-[#F7EAD8] text-[#500908] dark:bg-white/10 dark:text-[#DDBFA5]'
                }`}>
                  {order.paymentInfo.status.toUpperCase()}
                </span>
              </p>
              
              {order.paymentInfo.method !== 'cod' && ['pending', 'failed'].includes(order.paymentInfo.status) && order.status !== 'cancelled' && (
                <>
                  <button 
                    onClick={handleRetryPayment}
                    disabled={isProcessingPayment}
                    className="btn-primary mt-4 w-full text-sm"
                  >
                    {isProcessingPayment ? 'Processing...' : 'Pay Now'}
                  </button>
                  {paymentError && (
                    <p role="alert" className="text-red-500 text-xs mt-2">{paymentError}</p>
                  )}
                </>
              )}
            </div>
            
            {['pending', 'processing'].includes(order.status) && order.paymentInfo.status !== 'paid' && (
              <div className="border-t border-[#AC8870]/20 pt-6 dark:border-[#DDBFA5]/15">
                <button
                  onClick={handleCancelOrder}
                  disabled={cancelling}
                  className="min-h-[48px] w-full rounded-full border border-red-400/60 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-500/10 disabled:opacity-50 dark:text-red-300"
                >
                  {cancelling ? 'Cancelling…' : 'Cancel Order'}
                </button>
                {cancelError && <p role="alert" className="text-red-500 text-xs mt-2">{cancelError}</p>}
              </div>
            )}

            <div className="border-t border-[#AC8870]/20 pt-6 dark:border-[#DDBFA5]/15">
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-[#0E0605] dark:text-[#FCF3E6]">Shipping Address</h3>
              <address className="space-y-1 break-words text-sm not-italic leading-relaxed text-[#5C5B5A] dark:text-[#D8C7B4]">
                <p>{order.shippingAddress.street}</p>
                <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zip}</p>
                <p>{order.shippingAddress.country}</p>
              </address>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default OrderDetail;
