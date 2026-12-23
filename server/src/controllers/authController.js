// NexORA — Auth Controller
// Full implementation of Authentication endpoints.

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const UserPreference = require('../models/UserPreference');
const RefreshToken = require('../models/RefreshToken');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { sendTokenResponse, issueRefreshToken, revokeAllRefreshTokens, baseCookieOptions } = require('../utils/generateToken');
const { resolveCurrencyFromPhone, toPersistableCurrency } = require('../utils/currency');

const serializeAuthUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  mobile: user.mobile || '',
  countryCode: user.countryCode || '+91',
  currency: resolveCurrencyFromPhone(user.countryCode, user.mobile, user.currency),
});

const wishlistContains = (wishlist, productId) => wishlist.some(item =>
  String(item?.product || item) === String(productId),
);

const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : email);

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
// Guest cart/wishlist arrive from localStorage and are fully untrusted:
// cap counts, require real product IDs and whole-number quantities, and
// drop anything malformed instead of 500ing the login/register request.
const sanitizeGuestCart = (items) => (Array.isArray(items) ? items : [])
  .slice(0, 50)
  .map((item) => ({
    product: String(item?.product || item?._id || ''),
    quantity: item?.quantity,
    size: typeof item?.size === 'string' ? item.size.slice(0, 50) : '',
    color: typeof item?.color === 'string' ? item.color.slice(0, 50) : '',
  }))
  .filter((item) => OBJECT_ID_PATTERN.test(item.product)
    && Number.isSafeInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 99);

const sanitizeGuestWishlist = (items) => (Array.isArray(items) ? items : [])
  .slice(0, 100)
  .filter((item) => OBJECT_ID_PATTERN.test(String(item?._id || item?.product || item || '')));

const mergeGuestCart = async (user, rawGuestCart) => {
  const guestCart = sanitizeGuestCart(rawGuestCart);
  if (guestCart.length === 0) {return;}
  const Cart = require('../models/Cart');
  const Product = require('../models/Product');
  let cart = await Cart.findOne({ user: user._id });
  if (!cart) {
    cart = await Cart.create({ user: user._id, items: [] });
  }
  const productIds = [...new Set(guestCart.map((i) => i.product))];
  const products = await Product.find({ _id: { $in: productIds } });
  const productsById = new Map(products.map((prod) => [prod._id.toString(), prod]));
  for (const guestItem of guestCart) {
    const existing = cart.items.find((i) => i.product.toString() === guestItem.product
      && (i.size || '') === guestItem.size && (i.color || '') === guestItem.color);
    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + guestItem.quantity);
    } else {
      const product = productsById.get(guestItem.product);
      if (product && product.isActive) {
        cart.items.push({
          product: guestItem.product,
          quantity: guestItem.quantity,
          price: product.discountPrice !== null && product.discountPrice !== undefined ? product.discountPrice : product.price,
          size: guestItem.size,
          color: guestItem.color,
        });
      }
    }
  }
  await cart.save();
};

const mergeGuestWishlist = async (user, rawGuestWishlist = []) => {
  const guestWishlist = sanitizeGuestWishlist(rawGuestWishlist);
  let modified = false;
  for (const item of guestWishlist) {
    const productId = item?._id || item?.product || item;
    if (productId && !wishlistContains(user.wishlist, productId)) {
      user.wishlist.push({
        product: productId,
        size: item?.size || '',
        color: item?.color || '',
      });
      modified = true;
    }
  }
  if (modified) {await user.save();}
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, password, mobile, countryCode, currency } = req.body;
  const email = normalizeEmail(req.body.email);

  const userExists = await User.findOne({ email });
  if (userExists) {
    throw ApiError.badRequest('User already exists with this email');
  }

  const normalizedCountryCode = countryCode || '+91';
  const resolvedCurrency = toPersistableCurrency(
    resolveCurrencyFromPhone(normalizedCountryCode, mobile, currency || 'INR'),
  );

  const user = await User.create({
    name,
    email,
    password,
    mobile,
    countryCode: normalizedCountryCode,
    currency: resolvedCurrency,
  });

  sendTokenResponse(res, user);
  await issueRefreshToken(res, user);

  const sessionId = req.headers['x-session-id'] || req.body.sessionId;
  if (sessionId) {
    await mergeSessionPreferences(user._id, sessionId);
  }

  // Send welcome email (fire-and-forget — never block registration on email failure)
  const emailService = require('../services/emailService');
  emailService.sendWelcomeEmail(user.email, user.name).catch(err =>
    console.error('[Auth] Welcome email failed:', err.message),
  );

  await mergeGuestCart(user, req.body.guestCart);

  await mergeGuestWishlist(user, req.body.guestWishlist);

  sendResponse(res, 201, 'User registered successfully', {
    user: serializeAuthUser(user),
  });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const email = normalizeEmail(req.body.email);

  // 1. Check if user exists (and select password field since it is select: false)
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  // 2. Check if password matches
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  // 3. Check if active
  if (!user.isActive) {
    throw ApiError.forbidden('Your account has been deactivated');
  }

  sendTokenResponse(res, user);
  await issueRefreshToken(res, user);

  const sessionId = req.headers['x-session-id'] || req.body.sessionId;
  if (sessionId) {
    await mergeSessionPreferences(user._id, sessionId);
  }

  await mergeGuestCart(user, req.body.guestCart);

  await mergeGuestWishlist(user, req.body.guestWishlist);

  sendResponse(res, 200, 'Login successful', {
    user: serializeAuthUser(user),
  });
});

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Auth
const logout = asyncHandler(async (req, res) => {
  // Revoke the current refresh token so it can't be used after logout —
  // without this, a copied cookie would still mint new access tokens.
  const presentedRefreshToken = req.cookies?.nexora_refresh;
  if (presentedRefreshToken) {
    const tokenHash = crypto.createHash('sha256').update(presentedRefreshToken).digest('hex');
    await RefreshToken.updateOne({ tokenHash, revokedAt: null }, { revokedAt: new Date() });
  }

  // Must mirror the attributes the cookies were originally set with
  // (generateToken.js) — secure/sameSite affect whether the browser matches
  // this to the existing cookie to actually clear it.
  const clearOptions = { ...baseCookieOptions(), expires: new Date(Date.now() + 10 * 1000) };
  res.cookie('nexora_token', 'loggedout', clearOptions);
  res.cookie('nexora_refresh', 'loggedout', clearOptions);

  sendResponse(res, 200, 'Logout successful');
});

// @desc    Rotate the refresh token and issue a new access token
// @route   POST /api/auth/refresh
// @access  Public (authenticated via the nexora_refresh cookie itself)
const refreshAccessToken = asyncHandler(async (req, res) => {
  const presentedRefreshToken = req.cookies?.nexora_refresh;
  if (!presentedRefreshToken) {
    throw ApiError.unauthorized('No refresh token provided');
  }

  let decoded;
  try {
    decoded = jwt.verify(presentedRefreshToken, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const tokenHash = crypto.createHash('sha256').update(presentedRefreshToken).digest('hex');
  // Atomically claim the token: exactly one concurrent refresh can win the
  // rotation; the loser sees it as already-used instead of both succeeding.
  const stored = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null },
    { revokedAt: new Date() },
    { new: true },
  );

  if (!stored) {
    const existing = await RefreshToken.findOne({ tokenHash });
    if (existing?.revokedAt) {
      // This exact token was already rotated out (or logged out) and is being
      // presented again — that's a replay/theft signal, not a normal retry.
      // Burn every token for this user so a stolen cookie can't keep working.
      await revokeAllRefreshTokens(existing.user);
      throw ApiError.unauthorized('Refresh token already used — please log in again');
    }
    // Never issued (or already pruned by the TTL index) — treat as invalid.
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Account is no longer available');
  }
  if (user.changedPasswordAfter(decoded.iat)) {
    throw ApiError.unauthorized('Password was changed recently — please log in again');
  }

  // Rotate: this token is already claimed/revoked above; issue a new pair.
  sendTokenResponse(res, user);
  const newRefreshToken = await issueRefreshToken(res, user);
  const newTokenHash = crypto.createHash('sha256').update(newRefreshToken).digest('hex');
  stored.replacedByTokenHash = newTokenHash;
  await stored.save();

  sendResponse(res, 200, 'Session refreshed', {
    user: serializeAuthUser(user),
  });
});

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Auth
const getMe = asyncHandler(async (req, res) => {
  // req.user is set by the `protect` middleware
  const user = await User.findById(req.user._id)
    .select('-password -passwordResetToken -passwordResetExpires');
  const payload = user ? {
    ...user.toObject(),
    currency: resolveCurrencyFromPhone(user.countryCode, user.mobile, user.currency),
  } : user;

  sendResponse(res, 200, 'User profile retrieved', payload);
});

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Auth
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // Find user with password
  const user = await User.findById(req.user._id).select('+password');

  // Check current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw ApiError.unauthorized('Incorrect current password');
  }

  // Update password
  user.password = newPassword;
  await user.save();

  // A password change is a strong "log out everywhere" signal — revoke every
  // other session's refresh token, then issue a fresh pair for this one.
  await revokeAllRefreshTokens(user._id);
  sendTokenResponse(res, user);
  await issueRefreshToken(res, user);

  sendResponse(res, 200, 'Password changed successfully');
});

// Helper for session merging
const mergeSessionPreferences = async (userId, sessionId) => {
  if (!sessionId) {return;}
  const guestPref = await UserPreference.findOne({ sessionId, userId: null });
  if (!guestPref) {return;}

  const userPref = await UserPreference.findOne({ userId });
  if (!userPref) {
    guestPref.userId = userId;
    await guestPref.save();
    return;
  }

  const mergeIds = (a, b) => [...new Set([...(a || []).map(id => id.toString()), ...(b || []).map(id => id.toString())])];
  const mergeVals = (a, b) => [...new Set([...(a || []), ...(b || [])])];

  userPref.categoriesViewed = mergeIds(userPref.categoriesViewed, guestPref.categoriesViewed);
  userPref.productsViewed = mergeIds(userPref.productsViewed, guestPref.productsViewed);
  userPref.productsAddedToCart = mergeIds(userPref.productsAddedToCart, guestPref.productsAddedToCart);
  userPref.wishlisted = mergeIds(userPref.wishlisted, guestPref.wishlisted);
  userPref.checkoutStarted = mergeIds(userPref.checkoutStarted, guestPref.checkoutStarted);
  userPref.purchaseCompleted = mergeIds(userPref.purchaseCompleted, guestPref.purchaseCompleted);
  
  userPref.brandsViewed = mergeVals(userPref.brandsViewed, guestPref.brandsViewed);
  // budgets is now an object (V10.6 migration) — prefer user's value, fall back to guest's
  if (!userPref.budgets?.declared && guestPref.budgets?.declared) {
    userPref.budgets = { ...userPref.budgets, declared: guestPref.budgets.declared };
  }
  userPref.personalities = mergeVals(userPref.personalities, guestPref.personalities);
  userPref.giftRecipients = mergeVals(userPref.giftRecipients, guestPref.giftRecipients);
  userPref.conciergeIntents = mergeVals(userPref.conciergeIntents, guestPref.conciergeIntents);
  
  userPref.giftFinderUsage = (userPref.giftFinderUsage || 0) + (guestPref.giftFinderUsage || 0);
  userPref.lastActivity = Date.now();
  
  await userPref.save();
  await UserPreference.deleteOne({ _id: guestPref._id });
};

const resolveClientResetOrigin = (req) => {
  const configured = (process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map(origin => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const requestOrigin = req.headers.origin?.trim().replace(/\/+$/, '');
  if (requestOrigin && configured.includes(requestOrigin)) {
    return requestOrigin;
  }
  return configured[0] || 'http://localhost:5173';
};

// @desc    Forgot password — generate reset token
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {throw ApiError.badRequest('Email is required');}

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  // Always return 200 to prevent email enumeration
  if (!user) {
    return sendResponse(res, 200, 'If an account with that email exists, a reset link has been sent.');
  }

  // Generate raw token + store hashed version
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.passwordResetToken = hashedToken;
  user.passwordResetExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
  await user.save({ validateBeforeSave: false });

  // Send reset email only to the user's email address — never expose the token/link in HTTP responses.
  const emailService = require('../services/emailService');
  const resetUrl = `${resolveClientResetOrigin(req)}/reset-password/${rawToken}`;

  const delivery = await emailService.sendPasswordReset(user.email, resetUrl, user.name);
  if (!delivery?.success) {
    console.error(`[AUTH] Password reset email failed for ${user.email}: ${delivery?.error || 'unknown error'}`);
  }

  sendResponse(res, 200, 'If an account with that email exists, a reset link has been sent.');
});

// @desc    Reset password using token
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!token)    {throw ApiError.badRequest('Reset token is required');}
  if (!password || password.length < 6) {throw ApiError.badRequest('Password must be at least 6 characters');}

  // Hash incoming token and find matching user
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) {throw ApiError.badRequest('Reset token is invalid or has expired. Please request a new one.');}

  // Set new password and clear reset fields
  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // Same "log out everywhere" reasoning as changePassword — a reset implies
  // the old session(s) may not be trusted.
  await revokeAllRefreshTokens(user._id);

  // Log user in immediately
  sendTokenResponse(res, user);
  await issueRefreshToken(res, user);

  sendResponse(res, 200, 'Password reset successful. You are now logged in.', {
    user: serializeAuthUser(user),
  });
});

module.exports = { register, login, logout, refreshAccessToken, getMe, changePassword, forgotPassword, resetPassword };
