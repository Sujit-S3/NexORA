// NexORA — Newsletter Controller
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

// @desc    Subscribe to the newsletter (idempotent)
// @route   POST /api/newsletter
// @access  Public
const subscribe = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  if (!EMAIL_PATTERN.test(email)) {
    throw ApiError.badRequest('Please provide a valid email');
  }
  const existing = await NewsletterSubscriber.findOne({ email });
  if (existing) {
    if (!existing.isActive) {
      existing.isActive = true;
      existing.subscribedAt = new Date();
      existing.unsubscribedAt = null;
      await existing.save();
    }
    return sendResponse(res, 200, 'You are already subscribed to the NexORA newsletter.', { email });
  }
  await NewsletterSubscriber.create({ email });
  return sendResponse(res, 201, 'Subscribed to the NexORA newsletter.', { email });
});

// @desc    Unsubscribe from the newsletter
// @route   POST /api/newsletter/unsubscribe
// @access  Public
const unsubscribe = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  if (!EMAIL_PATTERN.test(email)) {
    throw ApiError.badRequest('Please provide a valid email');
  }
  await NewsletterSubscriber.updateOne(
    { email },
    { isActive: false, unsubscribedAt: new Date() },
  );
  sendResponse(res, 200, 'Unsubscribed from the NexORA newsletter.', { email });
});

// @desc    List subscribers
// @route   GET /api/newsletter
// @access  Admin
const listSubscribers = asyncHandler(async (req, res) => {
  const subscribers = await NewsletterSubscriber.find().sort({ createdAt: -1 }).limit(500);
  sendResponse(res, 200, 'Newsletter subscribers retrieved', subscribers);
});

module.exports = { subscribe, unsubscribe, listSubscribers };
