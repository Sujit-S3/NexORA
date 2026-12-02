// NexORA — Payment Controller
const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const paymentService = require('../services/paymentService');
const recordCapture = require('../services/recordCapture');
const { isRazorpayConfigured } = require('../services/razorpayClient');

const toCheckoutPayload = (payment, razorpayOrder) => ({
  _id: payment._id,
  razorpayOrderId: payment.razorpayOrderId || razorpayOrder?.id,
  razorpayKeyId: process.env.RAZORPAY_KEY_ID,
  amount: razorpayOrder?.amount || Math.round(payment.amount * 100),
  currency: razorpayOrder?.currency || payment.currency,
});

// @desc    Public payment capability (never exposes a secret or key ID)
// @route   GET /api/payments/config
// @access  Public
const getPaymentConfig = asyncHandler(async (_req, res) => {
  sendResponse(res, 200, 'Payment configuration retrieved', {
    onlinePaymentsAvailable: isRazorpayConfigured(),
    provider: isRazorpayConfigured() ? 'razorpay' : null,
  });
});


// @desc    Initiate a payment (creates a Razorpay order for online methods)
// @route   POST /api/payments/initiate
// @access  Auth
const initiatePayment = asyncHandler(async (req, res) => {
  const { orderId } = req.body;

  if (!orderId) {
    throw ApiError.badRequest('Order ID is required');
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  if (!order.user || order.user.toString() !== req.user._id.toString()) {
    throw ApiError.forbidden('Not authorized to pay for this order');
  }

  if (order.paymentInfo.status === 'paid') {
    throw ApiError.badRequest('Order is already paid');
  }
  if (order.status === 'cancelled' || order.paymentInfo.status === 'refunded') {
    throw ApiError.badRequest('This order can no longer accept payment');
  }

  const method = order.paymentInfo.method;

  if (method !== 'cod' && !isRazorpayConfigured()) {
    throw ApiError.badRequest('Online payments are currently unavailable. Please select Cash on Delivery.');
  }

  // A retry caused by a lost client response must reuse the already-created
  // Razorpay order instead of producing duplicate pending payment attempts.
  const { payment, existing } = await mongoose.connection.transaction(async session => {
    const current = await Order.findById(orderId).session(session);
    if (!current || ['paid', 'refunded'].includes(current.paymentInfo.status) || current.status === 'cancelled') {
      throw ApiError.badRequest('This order can no longer accept payment');
    }
    const previous = await Payment.findOne({ order: orderId, user: req.user._id,
      status: { $in: ['pending', 'failed'] }, ...(method === 'cod' ? {} : { razorpayOrderId: { $ne: null } }),
    }).sort({ createdAt: -1 }).session(session);
    if (previous) {return { payment: previous, existing: true };}
    const claimed = current.checkoutAttempt && await Payment.findById(current.checkoutAttempt).session(session);
    if (claimed?.status === 'pending' && Date.now() - claimed.createdAt.getTime() < 120000) {
      throw new ApiError(409, 'Payment is already starting. Check your order shortly.');
    }
    const [attempt] = await Payment.create([{ order: orderId, user: req.user._id,
      amount: current.totalPrice, method, status: 'pending' }], { session });
    current.checkoutAttempt = attempt._id;
    await current.save({ session });
    return { payment: attempt, existing: false };
  });

  if (existing) {
    if (method !== 'cod' && process.env.NODE_ENV !== 'test' && isRazorpayConfigured()) {
      await reconcilePaymentRecord(payment);
      const refreshed = await Payment.findById(payment._id);
      if (refreshed?.status === 'success') {
        throw ApiError.badRequest('This order has already been paid. Refresh your order page to view confirmation.');
      }
    }
    return sendResponse(res, 200, 'Payment already initiated', method === 'cod' ? payment : toCheckoutPayload(payment));
  }
  if (method === 'cod') {
    return sendResponse(res, 201, 'Payment initiated', payment);
  }

  try {
    const razorpayOrder = await paymentService.createRazorpayOrder({
      amount: order.totalPrice,
      currency: payment.currency,
      receipt: payment.transactionId,
    });

    await mongoose.connection.transaction(async session => {
      const owner = await Order.exists({ _id: orderId, checkoutAttempt: payment._id,
        status: { $ne: 'cancelled' }, 'paymentInfo.status': { $in: ['pending', 'failed'] } }).session(session);
      if (!owner) {throw ApiError.badRequest('This payment attempt has expired');}
      await Payment.updateOne({ _id: payment._id }, { razorpayOrderId: razorpayOrder.id }, { session });
    });

    return sendResponse(res, 201, 'Payment initiated', toCheckoutPayload(payment, razorpayOrder));
  } catch (error) {
    payment.status = 'failed';
    
    let failureReason = 'Razorpay order creation failed';
    let userMessage = 'The payment gateway could not start the payment. Please retry from your order page or use Cash on Delivery.';
    
    if (error?.statusCode === 400 && error?.error?.description?.includes('maximum amount')) {
      failureReason = 'Amount exceeds maximum online transaction limit';
      userMessage = 'The order exceeds the gateway limit. Contact the store through your order page.';
    }

    payment.failureReason = failureReason;
    payment.gatewayResponse = {
      failedAt: new Date(),
      providerStatusCode: error?.statusCode || null,
    };
    await payment.save();
    
    throw new ApiError(502, userMessage);
  }
});

// @desc    Verify a Razorpay payment via its checkout-callback signature
// @route   POST /api/payments/verify
// @access  Auth
const verifyPayment = asyncHandler(async (req, res) => {
  const { paymentId, razorpay_order_id: razorpayOrderId, razorpay_payment_id: razorpayPaymentId, razorpay_signature: razorpaySignature } = req.body;

  if (!paymentId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    throw ApiError.badRequest('Payment ID and Razorpay verification fields are required');
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw ApiError.notFound('Payment record not found');
  }

  if (payment.user.toString() !== req.user._id.toString()) {
    throw ApiError.forbidden('Not authorized to verify this payment');
  }

  if (payment.razorpayOrderId !== razorpayOrderId) {throw ApiError.badRequest('Order ID mismatch');}
  if (!paymentService.verifyPaymentSignature({
    orderId: payment.razorpayOrderId, paymentId: razorpayPaymentId, signature: razorpaySignature,
  })) {throw ApiError.badRequest('Payment verification failed');}

  if (payment.status === 'success' && payment.razorpayPaymentId === razorpayPaymentId) {
    return sendResponse(res, 200, 'Payment already verified', { payment, order: await Order.findById(payment.order) });
  }
  if (!['pending', 'failed'].includes(payment.status)) {throw ApiError.badRequest('Payment already processed');}
  let entity;
  try {
    entity = await paymentService.fetchPayment(razorpayPaymentId);
  } catch {
    throw new ApiError(503, 'Gateway confirmation is unavailable. Check order status before retrying.');
  }
  if (entity?.id !== razorpayPaymentId) {throw ApiError.badRequest('Payment ID mismatch');}
  const result = await recordCapture(payment._id, entity);
  return sendResponse(res, 200, 'Payment verified successfully', result);
});

// @desc    Refund a successful payment via Razorpay
// @route   POST /api/payments/:id/refund
// @access  Admin
const refundPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const payment = await Payment.findById(id);
  if (!payment) {
    throw ApiError.notFound('Payment not found');
  }

  if (payment.method === 'cod') {
    throw ApiError.badRequest('Cash on Delivery payments have no gateway transaction to reverse — refund manually.');
  }

  if (payment.status !== 'success') {
    throw ApiError.badRequest(`Only a successful payment can be refunded (current status: ${payment.status})`);
  }

  if (!payment.razorpayPaymentId) {
    throw ApiError.badRequest('Payment has no associated Razorpay payment ID');
  }

  let refund;
  try {
    refund = await paymentService.processRefund({
      razorpayPaymentId: payment.razorpayPaymentId,
      amount: payment.amount,
      notes: { reason: reason || 'Refund issued by admin', orderId: payment.order.toString() },
    });
  } catch (err) {
    const gatewayDesc = err?.error?.description || err?.message || 'Refund failed at payment gateway';
    if (/already refunded|fully refunded/i.test(gatewayDesc)) {
      const existingRefunds = await paymentService.fetchPaymentRefunds(payment.razorpayPaymentId).catch(() => null);
      const matchedRefund = (existingRefunds?.items || []).find((r) => r.status !== 'failed');
      if (matchedRefund) {
        const synced = await recordRefund(payment, matchedRefund, reason);
        return sendResponse(res, 200, 'Refund already recorded at gateway — status synced', synced);
      }
    }
    throw new ApiError(err?.statusCode || 502, gatewayDesc);
  }

  const result = await recordRefund(payment, refund, reason);
  return sendResponse(res, refund.status === 'processed' ? 200 : 202, 'Refund status received', result);
});

async function recordRefund(payment, refund, reason = '') {
  if (!refund || refund.status === 'failed') {
    throw ApiError.badRequest(refund?.error_description || 'Refund was declined by the payment gateway');
  }
  if (!['processed', 'pending'].includes(refund.status)) {
    throw ApiError.badRequest(`Unexpected refund status from gateway: ${refund.status}`);
  }

  return mongoose.connection.transaction(async session => {
    const current = await Payment.findById(payment._id).session(session);
    if (current.status === 'refunded') {
      if (current.gatewayResponse?.refund?.status !== refund.status) {
        current.gatewayResponse = {
          ...current.gatewayResponse,
          refund: { id: refund.id, status: refund.status, ...(reason ? { reason } : {}) },
        };
        await current.save({ session });
      }
      return current;
    }
    if (current.status !== 'success') {throw ApiError.badRequest('Payment no longer refundable');}
    current.refundId = refund.id;
    current.status = 'refunded';
    current.refundedAt = current.refundedAt || new Date();
    current.gatewayResponse = {
      ...current.gatewayResponse,
      refund: { id: refund.id, status: refund.status, ...(reason ? { reason } : {}) },
    };
    await Order.findByIdAndUpdate(current.order, { 'paymentInfo.status': 'refunded' }, { session });
    await current.save({ session });
    return current;
  });
}

// @desc    Razorpay webhook — server-to-server payment reconciliation
// @route   POST /api/payments/webhook
// @access  Public (authenticated via X-Razorpay-Signature, not JWT)
const handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];

  const isValidSignature = paymentService.verifyWebhookSignature({
    rawBody: req.rawBody,
    signature,
  });

  if (!isValidSignature) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
  }

  const event = req.body?.event;

  if (event === 'refund.processed' || event === 'refund.failed') {
    const refundEntity = req.body?.payload?.refund?.entity;
    if (refundEntity?.payment_id) {
      const payment = await Payment.findOne({ razorpayPaymentId: refundEntity.payment_id });
      if (payment && event === 'refund.processed' && ['success', 'refunded'].includes(payment.status) && refundEntity.amount === Math.round(payment.amount * 100)) {
        await recordRefund(payment, refundEntity);
      } else if (payment && event === 'refund.failed') {
        await Payment.updateOne(
          { _id: payment._id },
          {
            status: 'success',
            'gatewayResponse.refund': { id: refundEntity.id, status: 'failed', reason: refundEntity.error_description || 'Refund failed' },
          },
        );
        await Order.updateOne({ _id: payment.order, 'paymentInfo.status': 'refunded' }, { 'paymentInfo.status': 'paid' });
      }
    }
    return res.status(200).json({ success: true });
  }

  const paymentEntity = req.body?.payload?.payment?.entity;

  if (!paymentEntity?.order_id) {
    // Not a payment event we care about — acknowledge so Razorpay doesn't retry.
    return res.status(200).json({ success: true });
  }

  const payment = await Payment.findOne({ razorpayOrderId: paymentEntity.order_id });

  if (payment && event === 'payment.captured' && payment.status !== 'refunded') {
    await recordCapture(payment._id, paymentEntity);
  } else if (payment && event === 'payment.failed') {
    // A gateway order can have another attempt. Never overwrite a captured order.
    await mongoose.connection.transaction(async (session) => {
      const failed = await Payment.findOneAndUpdate(
        { _id: payment._id, status: 'pending' },
        { status: 'failed', failureReason: 'Payment failed (webhook)', razorpayPaymentId: paymentEntity.id },
        { session },
      );
      if (failed) {
        await Order.updateOne({ _id: payment.order, 'paymentInfo.status': 'pending' },
          { 'paymentInfo.status': 'failed' }, { session });
      }
    });
  }

  // Always acknowledge quickly — Razorpay retries aggressively on non-2xx.
  return res.status(200).json({ success: true });
});

async function reconcilePaymentRecord(payment) {
  if (!payment || payment.method === 'cod') {return;}

  try {
    // 1. Reconcile captured payments that never completed client verification or webhook callback
    if (['pending', 'failed'].includes(payment.status) && payment.razorpayOrderId) {
      const res = await paymentService.fetchOrderPayments(payment.razorpayOrderId);
      const captured = (res?.items || []).find((item) => item.status === 'captured');
      if (captured) {
        const expectedPaise = Math.round(payment.amount * 100);
        if (captured.amount === expectedPaise && captured.currency === payment.currency) {
          await recordCapture(payment._id, captured);
          if (captured.amount_refunded >= expectedPaise) {
            const refunds = await paymentService.fetchPaymentRefunds(captured.id);
            const activeRefund = (refunds?.items || []).find((r) => r.status !== 'failed');
            if (activeRefund) {
              const updated = await Payment.findById(payment._id);
              await recordRefund(updated, activeRefund);
            }
          }
        }
      }
    }

    // 2. Sync refunds created in the Razorpay dashboard or settled asynchronously after 'pending'
    if (payment.status === 'success' && payment.razorpayPaymentId) {
      const entity = await paymentService.fetchPayment(payment.razorpayPaymentId);
      if (entity?.amount_refunded >= Math.round(payment.amount * 100)) {
        const refunds = await paymentService.fetchPaymentRefunds(payment.razorpayPaymentId);
        const activeRefund = (refunds?.items || []).find((r) => r.status !== 'failed');
        if (activeRefund) {
          await recordRefund(payment, activeRefund);
        }
      }
    } else if (
      payment.status === 'refunded'
      && payment.razorpayPaymentId
      && payment.refundId
      && payment.gatewayResponse?.refund?.status === 'pending'
    ) {
      const latestRefund = await paymentService.fetchPaymentRefund(payment.razorpayPaymentId, payment.refundId);
      if (latestRefund && latestRefund.status !== 'pending') {
        if (latestRefund.status === 'failed') {
          await Payment.updateOne(
            { _id: payment._id },
            { status: 'success', 'gatewayResponse.refund': { id: latestRefund.id, status: 'failed' } },
          );
          await Order.updateOne({ _id: payment.order, 'paymentInfo.status': 'refunded' }, { 'paymentInfo.status': 'paid' });
        } else {
          await recordRefund(payment, latestRefund);
        }
      }
    }
  } catch {
    // Skip transient gateway errors or stale non-existent test order IDs so listing stays resilient.
  }
}

async function reconcilePaymentsList(payments) {
  if (process.env.NODE_ENV === 'test' || !isRazorpayConfigured() || !Array.isArray(payments)) {
    return;
  }
  const candidates = payments
    .filter((p) => (
      p.method !== 'cod'
      && (['pending', 'failed', 'success'].includes(p.status)
        || (p.status === 'refunded' && p.gatewayResponse?.refund?.status === 'pending'))
    ))
    .slice(0, 25);

  await Promise.all(candidates.map((p) => reconcilePaymentRecord(p)));
}

// @desc    Get current user's payment history
// @route   GET /api/payments/history
// @access  Auth
const getPaymentHistory = asyncHandler(async (req, res) => {
  const initial = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 });
  await reconcilePaymentsList(initial);
  const payments = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 });
  sendResponse(res, 200, 'Payment history retrieved', payments);
});

// @desc    Get all payments (admin)
// @route   GET /api/payments
// @access  Admin
const getAllPayments = asyncHandler(async (req, res) => {
  const initial = await Payment.find().sort({ createdAt: -1 });
  await reconcilePaymentsList(initial);
  const payments = await Payment.find().populate('user', 'name email').sort({ createdAt: -1 });
  sendResponse(res, 200, 'All payments retrieved', payments);
});

module.exports = { getPaymentConfig, initiatePayment, verifyPayment, refundPayment, handleWebhook, getPaymentHistory, getAllPayments };
