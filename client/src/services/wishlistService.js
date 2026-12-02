import api from './api';

export const wishlistService = {
  getWishlist: () => api.get('/wishlist'),
  addToWishlist: (productId, size = '', color = '') => api.post('/wishlist/add', { productId, size, color }),
  removeFromWishlist: (productId, itemId) => api.delete(`/wishlist/${productId}`, { params: { itemId } }),
  clearWishlist: () => api.delete('/wishlist'),
};
