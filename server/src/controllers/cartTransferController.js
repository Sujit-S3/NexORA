const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const User = require('../models/User');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendResponse } = require('../utils/ApiResponse');

module.exports = asyncHandler(async (req, res) => {
  const { destination, sourceId } = req.body;
  if (!mongoose.isObjectIdOrHexString(sourceId) || !['cart', 'wishlist'].includes(destination)) {
    throw ApiError.badRequest('A valid source item and destination are required');
  }
  await mongoose.connection.transaction(async session => {
    const user = await User.findById(req.user._id).select('wishlist').session(session);
    const cart = await Cart.findOne({ user: req.user._id }).session(session) || new Cart({ user: req.user._id });
    const source = (destination === 'wishlist' ? cart.items : user.wishlist).id(sourceId);
    if (!source) {throw new ApiError(409, 'This item is no longer in its original list. Refresh your lists.');}
    const product = await Product.findOne({ _id: source.product, isActive: true }).session(session);
    if (!product) {throw ApiError.badRequest('This product is no longer available');}
    let size = source.size || '';
    let color = source.color || '';
    if (destination === 'wishlist') {
      const entry = user.wishlist.find(item => item.product.equals(product._id) && item.size === size && item.color === color);
      if (!entry) {user.wishlist.push({ product: product._id, size, color });}
    } else {
      const variant = req.body.variantId ? product.variants.id(req.body.variantId) :
        product.variants.find(v => v.size === size && (!color || v.color === color));
      if (product.variants.length && (!variant || variant.availability === false)) {throw ApiError.badRequest('This variant is unavailable');}
      color = variant?.color || color;
      size = variant?.size || size;
      const entry = cart.findItem(product.id, size, color);
      if ((entry?.quantity || 0) + 1 > Math.min(product.stock, variant?.stock ?? product.stock)) {
        throw ApiError.badRequest('Insufficient stock for this item');
      }
      const price = product.discountPrice ?? product.price;
      if (entry) {entry.quantity++; entry.price = price;}
      else {cart.items.push({ product: product._id, size, color, variantId: variant?._id, sku: variant?.sku,
        image: variant?.image, price, quantity: 1 });}
    }
    source.deleteOne();
    await cart.save({ session });
    await user.save({ session });
  });
  sendResponse(res, 200, 'Item moved successfully');
});
