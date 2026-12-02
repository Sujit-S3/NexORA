// NexORA — Environment Variable Validation
// Validates all required env vars at startup so we fail fast.

const required = [
  'NODE_ENV',
  'PORT',
  'MONGO_URI',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'JWT_EXPIRES_IN',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'GEMINI_API_KEY',
  'CLIENT_ORIGIN',
];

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

  // An incomplete payment configuration disables that method, not the catalog or COD.
  if (!require('../services/razorpayClient').isRazorpayConfigured()) {
    console.warn('Online checkout disabled. Check the Razorpay key pair and production webhook settings.');
  }

  console.log('✅  Environment variables validated');
};

module.exports = validateEnv;
