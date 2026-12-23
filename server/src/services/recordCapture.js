const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const Product = require('../models/Product');

// Called only with an authenticated gateway response or signed webhook.
async function recordCapture(paymentId, entity) {
  return mongoose.connection.transaction(async (session) => {
    const payment = await Payment.findById(paymentId).session(session);
    if (!payment || !entity?.id || entity.status !== 'captured' ||
        entity.order_id !== payment.razorpayOrderId || entity.currency !== payment.currency ||
        entity.amount !== Math.round(payment.amount * 100)) {
      throw new ApiError(409, 'A matching captured payment has not been confirmed. Check your order status before retrying.');
    }
    const order = await Order.findById(payment.order).session(session);
    if (!order) {throw ApiError.notFound('Order not found');}
    if (payment.status === 'success' && payment.razorpayPaymentId === entity.id) {return { payment, order };}
    if (!['pending', 'failed'].includes(payment.status)) {throw ApiError.badRequest('Payment already processed');}
    if (['paid', 'refunded'].includes(order.paymentInfo.status)) {
      throw new ApiError(409, 'This order already has a settled payment; reconciliation is required.');
    }
    payment.status = 'success';
    payment.razorpayPaymentId = entity.id;
    payment.failureReason = null;
    const capturedAfterCancel = order.status === 'cancelled';
    payment.gatewayResponse = {
      verifiedAt: new Date(),
      method: entity.method,
      status: entity.status,
      ...(capturedAfterCancel ? { requiresRefund: true, reason: 'captured_after_cancellation' } : {}),
    };
    // A capture landing after cancellation must not resurrect the order as
    // fulfilment-ready paid: flag it refund_pending for admin refund.
    order.paymentInfo.status = capturedAfterCancel ? 'refund_pending' : 'paid';
    order.paymentInfo.paidAt = new Date();
    order.paymentInfo.transactionId = payment.transactionId;
    if (order.status === 'pending') {order.status = 'processing';}
    if (!capturedAfterCancel) {
      for (const item of order.items || []) {
        await Product.findByIdAndUpdate(item.product, { $inc: { sold: item.quantity } }, { session });
      }
    }
    await payment.save({ session });
    await order.save({ session });
    return { payment, order };
  });
}

module.exports = recordCapture;
