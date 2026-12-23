// NexORA — Cart Controller
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const { eventBus, EVENTS } = require('../services/ai/utils/eventBus');

const CART_PRODUCT_FIELDS = 'name brand images primaryImage thumbnail galleryImages slug category stock variants price discountPrice isActive fitType';

// Helper to get or create a cart for the user
const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate('items.product', CART_PRODUCT_FIELDS);
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  } else {
    // Auto-clean any items whose product has been deleted from the database
    const originalLength = cart.items.length;
    cart.items = cart.items.filter(item => item.product !== null);
    if (cart.items.length !== originalLength) {
      await cart.save();
    }
  }
  return cart;
};

// @desc    Get user's cart
// @route   GET /api/cart
// @access  Auth
const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  
  // Re-sync cart items to ensure prices are up to date and stock is still valid
  // However, the instructions say "Store product snapshots/pricing correctly." 
  // Let's assume we return the cart as-is, maybe update stock dynamically in the UI? 
  // Or we update prices here to be fresh? A snapshot is taken at time of add.
  
  sendResponse(res, 200, 'Cart retrieved successfully', cart);
});

// @desc    Add item to cart
// @route   POST /api/cart/add
// @access  Auth
const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, size = '', color = '' } = req.body;

  if (!productId) {
    throw ApiError.badRequest('Product ID is required');
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
    throw ApiError.badRequest('Quantity must be a whole number between 1 and 99');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw ApiError.notFound('The selected product no longer exists.');
  }

  if (!product.isActive) {
    throw ApiError.badRequest(`The ${product.name} is currently inactive and cannot be added to cart.`);
  }

  let availableStock = product.stock;
  let variantDetails = {};
  if (product.variants && product.variants.length > 0) {
    if (!size) {
      throw ApiError.badRequest(`Please select a size for ${product.name}.`);
    }
    if (color) {
      const variant = product.variants.find(v => v.size === size && v.color === color);
      if (!variant) {
        throw ApiError.badRequest(`Selected size ${size} with color ${color} is invalid for ${product.name}.`);
      }
      availableStock = variant.stock;
      variantDetails = {
        variantId: variant._id,
        color: variant.color,
        sku: variant.sku,
        image: variant.image,
      };
    } else {
      const variant = product.variants.find(v => v.size === size);
      if (!variant) {
        throw ApiError.badRequest(`Selected size ${size} is invalid for ${product.name}.`);
      }
      availableStock = variant.stock;
      variantDetails = {
        variantId: variant._id,
        color: variant.color,
        sku: variant.sku,
        image: variant.image,
      };
    }
  }

  // Include Fit Intelligence properties in variant details
  variantDetails.fitType = product.fitType || '';
  variantDetails.recommendedSize = product.fitRecommendation?.recommendedSize || '';
  variantDetails.confidence = product.fitRecommendation?.confidence || 0;
  variantDetails.fitWarning = product.fitRecommendation?.fitWarnings?.[0] || '';

  if (availableStock === 0) {
    throw ApiError.badRequest(`The ${product.name}${size ? ` (Size: ${size})` : ''} is currently out of stock.`);
  }

  if (availableStock < quantity) {
    throw ApiError.badRequest(`Insufficient stock. Only ${availableStock} left.`);
  }

  const cart = await getOrCreateCart(req.user._id);

  const resolvedColor = variantDetails.color || color || '';
  const existingItem = cart.findItem(productId, size, resolvedColor);
  
  // Determine correct price snapshot
  const currentPrice = product.discountPrice !== null ? product.discountPrice : product.price;

  if (existingItem) {
    if (existingItem.quantity + quantity > availableStock) {
      throw ApiError.badRequest(`Cannot add ${quantity} more. Only ${availableStock - existingItem.quantity} more available.`);
    }
    existingItem.quantity += quantity;
    existingItem.price = currentPrice; // Update price snapshot
  } else {
    cart.items.push({
      product: productId,
      quantity,
      price: currentPrice,
      size,
      color: resolvedColor,
      ...variantDetails,
    });
  }

  await cart.save();

  // Emit journey event
  const sessionId = req.headers['x-session-id'];
  eventBus.emit(EVENTS.ADD_TO_CART, { userId: req.user._id, sessionId, product });

  const populatedCart = await cart.populate('items.product', CART_PRODUCT_FIELDS);

  sendResponse(res, 200, 'Item added to cart', populatedCart);
});

// @desc    Update item quantity
// @route   PUT /api/cart/update
// @access  Auth
const updateCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity, size = '', color = '' } = req.body;

  if (!productId || quantity === undefined) {
    throw ApiError.badRequest('Product ID and quantity are required');
  }

  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
    throw ApiError.badRequest('Quantity must be a whole number between 1 and 99. To remove, use remove endpoint.');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw ApiError.notFound('The selected product no longer exists.');
  }

  if (!product.isActive) {
    throw ApiError.badRequest(`The ${product.name} is currently inactive.`);
  }

  let availableStock = product.stock;
  if (product.variants && product.variants.length > 0) {
    if (!size) {
      throw ApiError.badRequest(`Please provide a size for ${product.name}.`);
    }
    const variant = product.variants.find(v =>
      v.size === size && (color ? v.color === color : true),
    );
    if (!variant) {
      throw ApiError.badRequest(`Selected size ${size} is invalid.`);
    }
    availableStock = variant.stock;
  }

  if (availableStock === 0) {
    throw ApiError.badRequest(`The ${product.name}${size ? ` (Size: ${size})` : ''} is currently out of stock.`);
  }

  if (availableStock < quantity) {
    throw ApiError.badRequest(`Cannot update quantity to ${quantity}. Only ${availableStock} left.`);
  }

  const cart = await getOrCreateCart(req.user._id);

  const existingItem = cart.findItem(productId, size, color);
  if (!existingItem) {
    throw ApiError.notFound('Item not found in cart');
  }

  existingItem.quantity = quantity;
  // Option: could also refresh price here
  existingItem.price = product.discountPrice !== null ? product.discountPrice : product.price;

  await cart.save();
  await cart.populate('items.product', CART_PRODUCT_FIELDS);

  sendResponse(res, 200, 'Cart updated', cart);
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/remove/:productId
// @access  Auth
const removeFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { size = '', color = '', cartItemId } = req.query;

  const cart = await getOrCreateCart(req.user._id);

  let removed = false;
  cart.items = cart.items.filter(item => {
    if (!item.product) {return false;}
    const sameProduct = item.product._id.toString() === productId.toString();
    const sameCartItem = cartItemId ? item._id.toString() === cartItemId : true;
    const sameVariant = (item.size || '') === size && (item.color || '') === color;
    // An explicit cartItemId identifies the exact line; variant fields are
    // only needed when removing by product+variant.
    const shouldRemove = cartItemId
      ? sameProduct && sameCartItem
      : sameProduct && sameVariant;
    if (shouldRemove) {removed = true;}
    return !shouldRemove;
  });

  if (!removed) {
    throw ApiError.notFound('Item not found in cart');
  }

  await cart.save();
  await cart.populate('items.product', CART_PRODUCT_FIELDS);

  sendResponse(res, 200, 'Item removed from cart', cart);
});

// @desc    Clear entire cart
// @route   DELETE /api/cart/clear
// @access  Auth
const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);

  cart.items = [];
  await cart.save();

  sendResponse(res, 200, 'Cart cleared', cart);
});

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
