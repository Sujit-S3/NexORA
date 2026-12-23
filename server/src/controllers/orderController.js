// NexORA — Order Controller
const Order = require('../models/Order');
const mongoose = require('mongoose');
const { isRazorpayConfigured } = require('../services/razorpayClient');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Discount = require('../models/Discount');
const { computeDiscount } = require('./discountController');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { parsePagination } = require('../utils/pagination');
const { eventBus, EVENTS } = require('../services/ai/utils/eventBus');
const Setting = require('../models/Setting');

const DELIVERY_PRICES = { standard: 0, express: 25, priority: 50 };
const UNPAID_ONLINE_ORDER_TTL_MS = 30 * 60 * 1000;

// Restore stock (variant-aware) for an order being cancelled/expired.
// Caller owns the transaction/session.
const restoreOrderStock = async (order, session) => {
  for (const item of order.items) {
    if (item.size) {
      await Product.findOneAndUpdate(
        { _id: item.product, variants: { $elemMatch: item.variantId ? { _id: item.variantId } : { size: item.size } } },
        { $inc: { stock: item.quantity, 'variants.$.stock': item.quantity } },
        { session },
      );
    } else {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } }, { session });
    }
  }
};

// Release stock/discount held by abandoned unpaid online orders. Runs
// opportunistically (best-effort) so no cron infrastructure is required.
const releaseExpiredUnpaidOrders = async () => {
  const cutoff = new Date(Date.now() - UNPAID_ONLINE_ORDER_TTL_MS);
  const expired = await Order.find({
    status: 'pending',
    'paymentInfo.method': { $ne: 'cod' },
    'paymentInfo.status': 'pending',
    createdAt: { $lt: cutoff },
  }).limit(20);
  for (const stale of expired) {
    try {
      await mongoose.connection.transaction(async (session) => {
        const order = await Order.findById(stale._id).session(session);
        if (!order || order.status !== 'pending' || order.paymentInfo.status !== 'pending') {return;}
        await restoreOrderStock(order, session);
        if (order.discountCode) {
          await Discount.updateOne(
            { code: order.discountCode, timesUsed: { $gt: 0 } },
            { $inc: { timesUsed: -1 } },
            { session },
          );
        }
        order.status = 'cancelled';
        order.cancelledAt = new Date();
        order.cancellationReason = 'Payment not completed within 30 minutes';
        await order.save({ session });
      });
    } catch {
      // Best-effort sweep; a later call retries.
    }
  }
};

// @desc    Place a new order
// @route   POST /api/orders
// @access  Auth
const placeOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod, deliveryMethod = 'standard', discountCode, orderItems: clientItems, guestContact } = req.body;

  // Opportunistic expiry sweep (never blocks checkout on failure).
  releaseExpiredUnpaidOrders().catch(() => {});

  if (!shippingAddress || !paymentMethod) {
    throw ApiError.badRequest('Shipping address and payment method are required');
  }

  if (!Order.schema.path('paymentInfo.method').enumValues.includes(paymentMethod)) {
    throw ApiError.badRequest('Unsupported payment method');
  }
  if (paymentMethod !== 'cod' && (!req.user || !isRazorpayConfigured())) {
    throw ApiError.badRequest('Online payments require sign-in and an available gateway.');
  }
  if (!Object.prototype.hasOwnProperty.call(DELIVERY_PRICES, deliveryMethod)) {
    throw ApiError.badRequest('Unsupported delivery method');
  }
  if (discountCode !== undefined && typeof discountCode !== 'string') {
    throw ApiError.badRequest('Invalid discount code');
  }
  // Guest orders need a contact identity for delivery/support.
  let normalizedGuestContact;
  if (!req.user) {
    const name = typeof guestContact?.name === 'string' ? guestContact.name.trim() : '';
    const phone = typeof guestContact?.phone === 'string' ? guestContact.phone.trim() : '';
    const email = typeof guestContact?.email === 'string' ? guestContact.email.trim().toLowerCase() : '';
    if (name.length < 2 || phone.replace(/\D/g, '').length < 7) {
      throw ApiError.badRequest('Guest checkout requires your name and a valid phone number');
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw ApiError.badRequest('Guest contact email is invalid');
    }
    normalizedGuestContact = { name, phone, email };
  }

  const placedOrder = await mongoose.connection.transaction(async (session) => {
    let itemsToProcess = [];
    // Get user's cart or use client items for guest
    if (req.user) {
      const cart = await Cart.findOne({ user: req.user._id }).populate('items.product').session(session);
      if (!cart || cart.items.length === 0) {
        throw ApiError.badRequest('Cart is empty');
      }
      itemsToProcess = cart.items.map(item => ({
        product: item.product,
        quantity: item.quantity,
        size: item.size || null,
        color: item.color || '',
      }));
    } else {
      // Guest Checkout
      if (!Array.isArray(clientItems) || clientItems.length === 0) {
        throw ApiError.badRequest('Cart is empty');
      }
      for (const item of clientItems) {
        const dbProduct = await Product.findById(item.product || item._id).session(session);
        if (!dbProduct) {throw ApiError.badRequest(`The product "${item.name || 'Unknown'}" no longer exists.`);}
        itemsToProcess.push({ product: dbProduct, quantity: item.quantity, size: item.size || null, color: item.color || '' });
      }
    }

    // Prepare order items and validate stock
    const finalOrderItems = [];
    let itemsPrice = 0;

    for (const item of itemsToProcess) {
      const product = item.product;
      if (!product) {
        throw ApiError.badRequest('One or more products in your cart no longer exist.');
      }
      if (!product.isActive) {
        throw ApiError.badRequest(`The ${product.name} is currently inactive and cannot be purchased.`);
      }

      let availableStock = product.stock;
      if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {throw ApiError.badRequest('Quantity must be a positive whole number');}
      if (product.variants?.length) {
        const variant = product.variants.find(v => v.size === item.size && (!item.color || v.color === item.color));
        if (!variant) {throw ApiError.badRequest(`Invalid size ${item.size} for ${product.name}.`);}
        availableStock = variant.stock;
        item.color = variant.color || '';
        item.variantId = variant._id;
      }

      if (availableStock === 0) {
        throw ApiError.badRequest(`The ${product.name}${item.size ? ` (Size: ${item.size})` : ''} is out of stock.`);
      }
      if (availableStock < item.quantity) {
        throw ApiError.badRequest(`Insufficient stock for ${product.name}${item.size ? ` (Size: ${item.size})` : ''}. Only ${availableStock} available.`);
      }

      const price = product.discountPrice !== null && product.discountPrice !== undefined ? product.discountPrice : product.price;

      finalOrderItems.push({
        product: product._id,
        name: product.name,
        image: product.images?.[0]?.url || '',
        price, // Securely calculated from DB
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        variantId: item.variantId,
      });

      itemsPrice += price * item.quantity;
    }

    // Calculate pricing — tax rate is admin-configurable via Settings
    // (default 15%); shipping is the server-side delivery price table.
    // Client-sent totals are never trusted.
    const setting = await Setting.findOne().session(session);
    const taxRate = Number.isFinite(setting?.taxRate) ? setting.taxRate : 15;
    const taxPrice = Number(((taxRate / 100) * itemsPrice).toFixed(2));
    const shippingPrice = DELIVERY_PRICES[deliveryMethod];
    
    // Discount logic
    let discountPrice = 0;
    let appliedDiscount = null;

    if (discountCode) {
      const discount = await Discount.findOne({ code: discountCode.toUpperCase() }).session(session);
      if (!discount) {throw ApiError.badRequest('Invalid discount code');}
      if (!discount.isActive) {throw ApiError.badRequest('Discount code is disabled');}
      if (discount.expiryDate && new Date() > new Date(discount.expiryDate))
        {throw ApiError.badRequest('Discount code has expired');}
      if (discount.usageLimit && discount.timesUsed >= discount.usageLimit)
        {throw ApiError.badRequest('Discount code usage limit reached');}
      if (itemsPrice < discount.minOrderAmount)
        {throw ApiError.badRequest(`Minimum order amount of ₹${discount.minOrderAmount} required`);}

      // Per-user one-time check
      if (req.user && discount.usedByUsers?.some(id => id.toString() === req.user._id.toString())) {
        throw ApiError.badRequest('You have already used this discount code');
      }
      if (!req.user && normalizedGuestContact) {
        const priorGuestUse = await Order.exists({
          discountCode: discount.code,
          status: { $ne: 'cancelled' },
          $or: [
            ...(normalizedGuestContact.email ? [{ 'guestContact.email': normalizedGuestContact.email }] : []),
            { 'guestContact.phone': normalizedGuestContact.phone },
          ],
        }).session(session);
        if (priorGuestUse) {
          throw ApiError.badRequest('You have already used this discount code');
        }
      }

      discountPrice = computeDiscount(discount, itemsPrice);
      appliedDiscount = discount;
    }
    
    const totalPrice = Number((itemsPrice + taxPrice + shippingPrice - discountPrice).toFixed(2));

    // Prevent duplicate submissions (within 30 seconds)
    const duplicateQuery = {
      itemsPrice,
      totalPrice,
      createdAt: { $gt: new Date(Date.now() - 30 * 1000) },
    };
    if (req.user) {
      duplicateQuery.user = req.user._id;
    } else {
      duplicateQuery.user = null;
      duplicateQuery['shippingAddress.street'] = shippingAddress.street;
    }
    const recentOrder = await Order.findOne(duplicateQuery).session(session);
    if (recentOrder) {
      throw ApiError.badRequest('Duplicate order detected. Please wait before placing another order.');
    }

    // Create order
    const order = await Order.create([{
      user: req.user ? req.user._id : null,
      items: finalOrderItems,
      shippingAddress,
      ...(normalizedGuestContact ? { guestContact: normalizedGuestContact } : {}),
      paymentInfo: { method: paymentMethod },
      itemsPrice,
      taxPrice,
      shippingPrice,
      discountPrice,
      discountCode: appliedDiscount ? appliedDiscount.code : null,
      totalPrice,
    }], { session });

    // Decrease stock for products safely with concurrency check
    for (const item of itemsToProcess) {
      const productId = item.product._id || item.product;
      const dec = -item.quantity;
      if (item.variantId) {
        // Decrease both total stock and the specific variant's stock
        const updatedProduct = await Product.findOneAndUpdate(
          { 
            _id: productId, 
            stock: { $gte: item.quantity },
            variants: { $elemMatch: { _id: item.variantId, stock: { $gte: item.quantity } } },
          },
          { 
            $inc: { 
              stock: dec,
              'variants.$.stock': dec, 
            }, 
          },
          { session, new: true },
        );
        if (!updatedProduct) {
          throw ApiError.badRequest(`Failed to secure stock for ${item.product.name || 'product'}. It may have just sold out.`);
        }
      } else {
        const updatedProduct = await Product.findOneAndUpdate(
          { _id: productId, stock: { $gte: item.quantity } },
          {
            $inc: { stock: dec },
          }, 
          { session, new: true },
        );
        if (!updatedProduct) {
          throw ApiError.badRequest(`Failed to secure stock for ${item.product.name || 'product'}. It may have just sold out.`);
        }
      }
    }

    // Increment discount usage + track per-user
    if (appliedDiscount) {
      const updateOp = { $inc: { timesUsed: 1 } };
      if (req.user) {updateOp.$addToSet = { usedByUsers: req.user._id };}
      await Discount.findByIdAndUpdate(appliedDiscount._id, updateOp, { session });
    }

    // Clear user cart if authenticated
    if (req.user) {
      await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] }, { session });
    }

    return order[0];
  });
  const sessionId = req.headers['x-session-id'];
  try {
    eventBus.emit(EVENTS.ORDER_COMPLETED, { userId: req.user ? req.user._id : null, sessionId, order: placedOrder });
  } catch {
    // Analytics must never fail a committed checkout.
  }
  const confirmationEmail = req.user?.email || normalizedGuestContact?.email;
  if (confirmationEmail) {
    const emailService = require('../services/emailService');
    emailService.sendOrderConfirmation(
      confirmationEmail,
      placedOrder,
      req.user?.name || normalizedGuestContact?.name,
    ).catch((err) => console.error('[Orders] Confirmation email failed:', err.message));
  }
  sendResponse(res, 201, 'Order placed successfully', placedOrder);
});

// @desc    Get current user's orders
// @route   GET /api/orders/my
// @access  Auth
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  sendResponse(res, 200, 'Orders retrieved', orders);
});

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Auth
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  // Check permissions (Admin or owner of the order)
  // order.user is null for guest orders — guard against null reference
  const isOwner = order.user && order.user._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw ApiError.forbidden('Not authorized to view this order');
  }

  sendResponse(res, 200, 'Order retrieved', order);
});

const cancelOrder = asyncHandler(async (req, res) => {
  const mongoose = require('mongoose');
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const order = await Order.findById(req.params.id).session(session);
    
    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    // Guest orders (order.user === null) belong to no authenticated account,
    // so only an admin can cancel them via this API — never a guessed/matched isOwner.
    const isOwner = order.user && order.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      throw ApiError.forbidden('Not authorized to cancel this order');
    }

    if (order.status !== 'pending' && order.status !== 'processing') {
      throw ApiError.badRequest('Order cannot be cancelled at this stage');
    }
    if (order.paymentInfo.status === 'paid') {
      throw ApiError.badRequest('This order is already paid. It must be refunded before it can be cancelled.');
    }

    order.status = 'cancelled';
    order.cancelledAt = Date.now();
    order.cancellationReason = req.body.reason || 'User requested cancellation';
    
    await restoreOrderStock(order, session);

    await order.save({ session });
    await session.commitTransaction();
    session.endSession();

    sendResponse(res, 200, 'Order cancelled successfully', order);
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

// @desc    Get all orders (admin)
// @route   GET /api/orders
// @access  Admin
const getAllOrders = asyncHandler(async (req, res) => {
  const { pageNum, limitNum, skip } = parsePagination(req.query);

  const total = await Order.countDocuments();
  const orders = await Order.find()
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  sendResponse(res, 200, 'All orders retrieved', {
    orders,
    pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
  });
});

// Allowed forward transitions — 'delivered' and 'cancelled' are terminal.
const ALLOWED_STATUS_TRANSITIONS = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

// @desc    Update order status (admin)
// @route   PUT /api/orders/:id/status
// @access  Admin
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  if (status !== order.status && !ALLOWED_STATUS_TRANSITIONS[order.status]?.includes(status)) {
    throw ApiError.badRequest(`Cannot transition order from '${order.status}' to '${status}'`);
  }

  if (status === 'cancelled' && order.status !== 'cancelled') {
    if (order.paymentInfo.status === 'paid') {
      throw ApiError.badRequest('This order is already paid. Refund it before cancelling.');
    }
    await mongoose.connection.transaction(async (session) => {
      const fresh = await Order.findById(order._id).session(session);
      if (!fresh || fresh.status === 'cancelled') {return;}
      await restoreOrderStock(fresh, session);
      fresh.status = 'cancelled';
      fresh.cancelledAt = new Date();
      fresh.cancellationReason = req.body.reason || 'Cancelled by admin';
      await fresh.save({ session });
      order.status = 'cancelled';
      order.cancelledAt = fresh.cancelledAt;
      order.cancellationReason = fresh.cancellationReason;
    });
    return sendResponse(res, 200, 'Order status updated', order);
  }

  if (status === 'delivered') {
    // COD is genuinely paid on delivery. Any other method must already have
    // been verified paid (via Razorpay) — delivery never manufactures that.
    if (order.paymentInfo.method === 'cod' && order.paymentInfo.status !== 'paid') {
      order.paymentInfo.status = 'paid';
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, { $inc: { sold: item.quantity } });
      }
    } else if (order.paymentInfo.status !== 'paid') {
      throw ApiError.badRequest('Cannot mark an unpaid online-payment order as delivered');
    }
    order.deliveredAt = Date.now();
  }

  order.status = status;
  await order.save();
  sendResponse(res, 200, 'Order status updated', order);
});

module.exports = { placeOrder, getMyOrders, getOrderById, cancelOrder, getAllOrders, updateOrderStatus, releaseExpiredUnpaidOrders };
