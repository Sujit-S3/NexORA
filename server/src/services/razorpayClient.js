// NexORA — Razorpay SDK Client
// Lazily instantiated so the app can boot with online payments disabled
// (COD-only) when RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET are not configured.

let client = null;

const isRazorpayConfigured = () =>
  /^rzp_(test|live)_[a-z\d_]+$/i.test(process.env.RAZORPAY_KEY_ID || '') &&
  Boolean(process.env.RAZORPAY_KEY_SECRET?.trim()) &&
  (process.env.NODE_ENV !== 'production' || Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim()));

const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    return null;
  }
  if (!client) {
    const Razorpay = require('razorpay');
    client = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return client;
};

module.exports = { getRazorpayClient, isRazorpayConfigured };
