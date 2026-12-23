// NexORA — Global Error Handler Middleware

const ApiError = require('../utils/ApiError');
const { captureIfUnexpected } = require('../config/sentry');

/**
 * Global error-handling middleware.
 * Must be registered LAST in the Express app (after all routes).
 *
 * Normalises known error types into a consistent ApiError shape and
 * hides internal details in production.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  // ── Mongoose: CastError (invalid ObjectId) ───────────────────────────
  if (err.name === 'CastError') {
    error = ApiError.badRequest(`Invalid ${err.path}: ${err.value}`);
  }

  // ── Mongoose: Duplicate key ──────────────────────────────────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    error = ApiError.conflict(`Duplicate value for field: ${field}`);
  }

  // ── Mongoose: Validation error ───────────────────────────────────────
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    error = ApiError.badRequest(errors.join('. ') || 'Validation failed', errors);
  }

  // ── JWT errors ───────────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    error = ApiError.unauthorized('Invalid token');
  }
  if (err.name === 'TokenExpiredError') {
    error = ApiError.unauthorized('Token expired');
  }

  // ── Upload / body-parser / CORS / AI errors ──────────────────────────
  if (err.name === 'MulterError') {
    error = err.code === 'LIMIT_FILE_SIZE'
      ? new ApiError(413, 'Uploaded file is too large')
      : ApiError.badRequest(err.message || 'File upload failed');
  }
  if (err.type === 'entity.too.large') {
    error = new ApiError(413, 'Request body is too large');
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    error = ApiError.badRequest('Request body is not valid JSON');
  }
  if (/CORS policy/.test(err.message || '')) {
    error = ApiError.forbidden('Origin is not allowed');
  }
  if (err.name === 'AIError' && err.httpStatus) {
    error = new ApiError(err.httpStatus, err.message);
  }

  // ── Final response ───────────────────────────────────────────────────
  const statusCode = error.statusCode || error.status || error.httpStatus || 500;
  const message = error.message || 'Internal Server Error';

  // Only unexpected (5xx) failures are worth an alert — a validation 400 or
  // an auth 401 is routine, not an incident.
  captureIfUnexpected(err, statusCode);

  const response = {
    success: false,
    message,
    errors: error.errors || [],
  };

  // Show stack trace only in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};

module.exports = errorHandler;
