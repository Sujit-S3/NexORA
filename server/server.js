// NexORA — Server Entry Point

require('dotenv').config();

const validateEnv = require('./src/config/env');
const connectDB = require('./src/config/db');
const { connectCloudinary } = require('./src/config/cloudinary');
const { initSentry, Sentry } = require('./src/config/sentry');
const app = require('./src/app');

// Initialize before anything else can throw, so startup failures are captured too.
initSentry();

// ── 1. Validate all environment variables ────────────────────────────────
validateEnv();

// ── 2. Connect to external services ─────────────────────────────────────
connectDB();
connectCloudinary();

// ── 3. Start HTTP server ─────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`\n🚀  NexORA API running on port ${PORT}`);
  console.log(`📌  Environment  : ${process.env.NODE_ENV}`);
  console.log(`🔗  API Base URL : http://localhost:${PORT}/api`);
  console.log(`💊  Health check : http://localhost:${PORT}/api/health\n`);
});

// ── Graceful shutdown (Render sends SIGTERM on deploy/restart) ───────────
const shutdown = (signal) => {
  console.log(`${signal} received — closing HTTP server`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// ── Unhandled rejections ─────────────────────────────────────────────────
process.on('unhandledRejection', (err) => {
  console.error(`❌  Unhandled Rejection: ${err.message}`);
  Sentry.captureException(err);
  server.close(() => process.exit(1));
});

// ── Uncaught exceptions ──────────────────────────────────────────────────
process.on('uncaughtException', (err) => {
  console.error(`❌  Uncaught Exception: ${err.message}`);
  Sentry.captureException(err);
  process.exit(1);
});
