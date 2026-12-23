// NexORA — Discount Controller
const Discount = require('../models/Discount');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');


// Only these fields may be written by admin create/update — never
// timesUsed/usedByUsers (usage counters are server-owned).
const DISCOUNT_FIELDS = ['code', 'description', 'discountType', 'discountValue', 'minOrderAmount', 'maxDiscountAmount', 'usageLimit', 'expiryDate', 'isActive'];
const sanitizeDiscountBody = (input = {}) => {
  const body = {};
  for (const field of DISCOUNT_FIELDS) {
    if (input[field] !== undefined && input[field] !== '') {body[field] = input[field];}
  }
  for (const field of ['discountValue', 'minOrderAmount', 'maxDiscountAmount', 'usageLimit']) {
    if (body[field] !== undefined) {
      body[field] = Number(body[field]);
      if (!Number.isFinite(body[field]) || body[field] < 0) {
        throw ApiError.badRequest(`${field} must be a non-negative number`);
      }
    }
  }
  if (body.code !== undefined) {
    if (typeof body.code !== 'string' || !body.code.trim()) {
      throw ApiError.badRequest('Discount code is required');
    }
    body.code = body.code.trim().toUpperCase();
  }
  if (body.discountType === 'percentage' && body.discountValue > 100) {
    throw ApiError.badRequest('Percentage discount cannot exceed 100%');
  }
  return body;
};

// @desc   Get all discounts
// @route  GET /api/discounts
// @access Admin
const getAllDiscounts = asyncHandler(async (req, res) => {
  const discounts = await Discount.find().sort({ createdAt: -1 });
  sendResponse(res, 200, 'Discounts retrieved', discounts);
});

// @desc   Create discount
// @route  POST /api/discounts
// @access Admin
const createDiscount = asyncHandler(async (req, res) => {
  const body = sanitizeDiscountBody(req.body);
  const discount = await Discount.create(body);
  sendResponse(res, 201, 'Discount created', discount);
});

// @desc   Update discount
// @route  PUT /api/discounts/:id
// @access Admin
const updateDiscount = asyncHandler(async (req, res) => {
  const body = sanitizeDiscountBody(req.body);
  // Percentage cap must also hold when only the value (or only the type)
  // is being changed.
  const existing = await Discount.findById(req.params.id);
  if (!existing) {throw ApiError.notFound('Discount not found');}
  const nextType = body.discountType ?? existing.discountType;
  const nextValue = body.discountValue ?? existing.discountValue;
  if (nextType === 'percentage' && nextValue > 100) {
    throw ApiError.badRequest('Percentage discount cannot exceed 100%');
  }
  const discount = await Discount.findByIdAndUpdate(req.params.id, body, {
    new: true,
    runValidators: true,
  });
  sendResponse(res, 200, 'Discount updated', discount);
});

// @desc   Delete discount
// @route  DELETE /api/discounts/:id
// @access Admin
const deleteDiscount = asyncHandler(async (req, res) => {
  const discount = await Discount.findByIdAndDelete(req.params.id);
  if (!discount) {throw ApiError.notFound('Discount not found');}
  sendResponse(res, 200, 'Discount deleted');
});

// ─── Shared validation helper ──────────────────────────────────────────────
function computeDiscount(discount, orderAmount) {
  let amount = 0;
  if (discount.discountType === 'percentage') {
    amount = (orderAmount * discount.discountValue) / 100;
    if (discount.maxDiscountAmount) {amount = Math.min(amount, discount.maxDiscountAmount);}
  } else {
    amount = discount.discountValue;
  }
  if (amount > orderAmount) {amount = orderAmount;}
  return Math.round(amount * 100) / 100;
}

// @desc   Validate discount (public — customer use, no auth needed)
// @route  POST /api/discounts/validate
// @access Public
const validateDiscount = asyncHandler(async (req, res) => {
  const { code, orderAmount } = req.body;
  if (!code || typeof code !== 'string') {throw ApiError.badRequest('Discount code is required');}
  if (!Number.isFinite(Number(orderAmount)) || Number(orderAmount) <= 0) {throw ApiError.badRequest('Invalid order amount');}

  const discount = await Discount.findOne({ code: code.trim().toUpperCase() });
  if (!discount) {throw ApiError.notFound('Invalid discount code');}
  if (!discount.isActive) {throw ApiError.badRequest('This discount code is disabled');}

  // Inline expiry check (virtuals not reliable on lean docs)
  if (discount.expiryDate && new Date() > new Date(discount.expiryDate)) {
    throw ApiError.badRequest('This discount code has expired');
  }

  // Inline exhaustion check
  if (discount.usageLimit && discount.timesUsed >= discount.usageLimit) {
    throw ApiError.badRequest('This discount code has reached its usage limit');
  }

  // Minimum order check
  if (orderAmount < discount.minOrderAmount) {
    throw ApiError.badRequest(
      `Minimum order amount of ₹${discount.minOrderAmount.toLocaleString('en-IN')} required for this code`,
    );
  }

  // Per-user check (if authenticated)
  const userId = req.user?._id;
  if (userId && discount.usedByUsers?.some(id => id.toString() === userId.toString())) {
    throw ApiError.badRequest('You have already used this discount code');
  }

  const discountAmount = computeDiscount(discount, orderAmount);

  sendResponse(res, 200, 'Discount applied', {
    code: discount.code,
    discountType: discount.discountType,
    discountValue: discount.discountValue,
    discountAmount,
    finalAmount: Math.round((orderAmount - discountAmount) * 100) / 100,
    description: discount.description,
  });
});

module.exports = {
  getAllDiscounts,
  createDiscount,
  updateDiscount,
  deleteDiscount,
  validateDiscount,
  computeDiscount,
};
