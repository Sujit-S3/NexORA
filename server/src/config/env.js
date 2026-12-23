// NexORA — Environment Variable Validation
// Validates all required env vars at startup so we fail fast.

// Core store requirements. AI (Gemini) and media (Cloudinary) are optional
// features: without their keys those features disable gracefully instead
// of taking the whole store down (same policy as Razorpay below).
const required = [
  'NODE_ENV',
  'MONGO_URI',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'CLIENT_ORIGIN',
];

const PLACEHOLDER_PATTERN = /your_|placeholder|change[-_ ]?me|example/i;

const validateEnv = () => {
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error(`❌  Missing required environment variables:\n  ${missing.join('\n  ')}`);
    process.exit(1);
  }

  // A short/weak secret makes JWT forgery via brute force feasible.
  const MIN_SECRET_LENGTH = 32;
  if (process.env.JWT_SECRET.length < MIN_SECRET_LENGTH) {
    console.error(`❌  JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters (got ${process.env.JWT_SECRET.length}).`);
    process.exit(1);
  }
  if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET.length < MIN_SECRET_LENGTH) {
    console.error(`❌  JWT_REFRESH_SECRET must be at least ${MIN_SECRET_LENGTH} characters (got ${process.env.JWT_REFRESH_SECRET.length}).`);
    process.exit(1);
  }

  for (const key of ['JWT_SECRET', 'JWT_REFRESH_SECRET']) {
    if (PLACEHOLDER_PATTERN.test(process.env[key])) {
      console.error(`❌  ${key} still contains a placeholder value from .env.example. Set a real random secret.`);
      process.exit(1);
    }
  }
  if (process.env.JWT_SECRET === process.env.JWT_REFRESH_SECRET) {
    console.error('❌  JWT_SECRET and JWT_REFRESH_SECRET must be different secrets.');
    process.exit(1);
  }
  if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_AI_KEY) {
    console.warn('AI Concierge disabled: GEMINI_API_KEY is not set. The store will run without AI features.');
  }
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    console.warn('Cloudinary uploads disabled: CLOUDINARY_* keys are incomplete. Product image uploads will be unavailable.');
  }

  // An incomplete payment configuration disables that method, not the catalog or COD.
  if (!require('../services/razorpayClient').isRazorpayConfigured()) {
    console.warn('Online checkout disabled. Check the Razorpay key pair and production webhook settings.');
  }

  console.log('✅  Environment variables validated');
};

module.exports = validateEnv;
