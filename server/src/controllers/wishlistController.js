const User = require('../models/User');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');

// @desc    Get user wishlist
// @route   GET /api/wishlist
// @access  Auth
const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'wishlist.product',
    populate: { path: 'category', select: 'name slug' },
  });
  
  // Filter out products that were deleted from DB (populate returns null)
  const validWishlist = user.wishlist.filter(item => item && item.product);
  
  // Clean up if there were deleted products
  if (validWishlist.length !== user.wishlist.length) {
    user.wishlist = validWishlist.map(item => ({
      product: item.product._id,
      size: item.size,
      color: item.color,
    }));
    await user.save();
  }

  sendResponse(res, 200, 'Wishlist retrieved successfully', validWishlist);
});

const { eventBus, EVENTS } = require('../services/ai/utils/eventBus');

// @desc    Add to wishlist
// @route   POST /api/wishlist
// @access  Auth
const addToWishlist = asyncHandler(async (req, res) => {
  const { productId, size = '', color = '' } = req.body;
  if (!productId) {throw ApiError.badRequest('Product ID is required');}

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw ApiError.notFound('The selected product is unavailable');
  }

  // Validate the requested variant actually exists on this product.
  if (product.variants?.length && size) {
    const variant = product.variants.find((v) => v.size === size && (!color || v.color === color));
    if (!variant) {throw ApiError.badRequest('Selected size/color is not available for this product');}
  }

  const user = await User.findById(req.user._id);

  // Wishlist identity is product + size + color: different variants of the
  // same product are separate entries, never overwrites of each other.
  const existingItem = user.wishlist.find((item) => item.product.toString() === productId
    && (item.size || '') === (size || '') && (item.color || '') === (color || ''));
  if (!existingItem) {
    user.wishlist.push({ product: productId, size, color });
    await user.save();

    const sessionId = req.headers['x-session-id'];
    eventBus.emit(EVENTS.ADD_TO_WISHLIST, { userId: req.user._id, sessionId });
  }

  const updatedUser = await User.findById(req.user._id).populate({
    path: 'wishlist.product',
    populate: { path: 'category', select: 'name slug' },
  });
  sendResponse(res, 200, 'Added to wishlist', updatedUser.wishlist);
});

// @desc    Remove from wishlist
// @route   DELETE /api/wishlist/:productId
// @access  Auth
const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const user = await User.findById(req.user._id);
  const { itemId, size, color } = req.query;
  user.wishlist = user.wishlist.filter((item) => {
    if (item.product.toString() !== productId) {return true;}
    if (itemId) {return item.id !== itemId;}
    if (size !== undefined || color !== undefined) {
      return !((item.size || '') === (size || '') && (item.color || '') === (color || ''));
    }
    return false; // legacy product-level remove
  });
  await user.save();

  const updatedUser = await User.findById(req.user._id).populate({
    path: 'wishlist.product',
    populate: { path: 'category', select: 'name slug' },
  });
  sendResponse(res, 200, 'Removed from wishlist', updatedUser.wishlist);
});

// @desc    Clear wishlist
// @route   DELETE /api/wishlist
// @access  Auth
const clearWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.wishlist = [];
  await user.save();
  sendResponse(res, 200, 'Wishlist cleared', []);
});

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
};
